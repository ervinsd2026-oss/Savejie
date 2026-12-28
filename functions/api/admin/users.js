import { currentUser, isAdminUser } from "../_auth.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

async function ensure(db) {
  const columns = await db.prepare("PRAGMA table_info(users)").all();
  if (!(columns.results || []).some(column => column.name === "blocked_until")) await db.prepare("ALTER TABLE users ADD COLUMN blocked_until TEXT").run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS user_admin_actions (
    id TEXT PRIMARY KEY, actor_id TEXT NOT NULL, target_user_id TEXT NOT NULL,
    target_email TEXT NOT NULL DEFAULT '', target_username TEXT NOT NULL DEFAULT '',
    action TEXT NOT NULL, reason TEXT NOT NULL, blocked_until TEXT,
    email_status TEXT NOT NULL DEFAULT 'not_applicable', email_message_id TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  const actionColumns = await db.prepare("PRAGMA table_info(user_admin_actions)").all();
  if (!(actionColumns.results || []).some(column => column.name === "email_status")) await db.prepare("ALTER TABLE user_admin_actions ADD COLUMN email_status TEXT NOT NULL DEFAULT 'not_applicable'").run();
  if (!(actionColumns.results || []).some(column => column.name === "email_message_id")) await db.prepare("ALTER TABLE user_admin_actions ADD COLUMN email_message_id TEXT").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS user_admin_actions_created_idx ON user_admin_actions(created_at DESC)").run();
}

async function collectMediaKeys(db, userId) {
  const keys = new Set();
  const addValue = value => {
    if (typeof value !== "string" || !value) return;
    if (value.startsWith("[") && value.endsWith("]")) {
      try { for (const item of JSON.parse(value)) if (typeof item === "string" && item) keys.add(item); } catch {}
    } else if (!/^https?:\/\//i.test(value) && !value.startsWith("/api/")) keys.add(value);
  };
  const tables = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  for (const {name: table} of tables.results || []) {
    if (!/^[A-Za-z0-9_]+$/.test(table) || table === "users") continue;
    const [columnsResult, fkResult] = await Promise.all([
      db.prepare('PRAGMA table_info("' + table + '")').all(),
      db.prepare('PRAGMA foreign_key_list("' + table + '")').all()
    ]);
    const mediaColumns = (columnsResult.results || []).map(c => c.name).filter(c => /^(media_key|media_keys|cover_key|object_key|file_key|attachment_key)$/i.test(c));
    const userColumns = (fkResult.results || []).filter(fk => String(fk.table).toLowerCase() === "users").map(fk => fk.from).filter(c => /^[A-Za-z0-9_]+$/.test(c));
    if (!mediaColumns.length || !userColumns.length) continue;
    for (const userColumn of userColumns) {
      const projection = mediaColumns.map(c => '"' + c + '"').join(",");
      const rows = await db.prepare('SELECT ' + projection + ' FROM "' + table + '" WHERE "' + userColumn + '"=?').bind(userId).all();
      for (const row of rows.results || []) for (const value of Object.values(row)) addValue(value);
    }
  }
  const directMessages = await db.prepare("SELECT m.media_key FROM messages m JOIN conversation_members cm ON cm.conversation_id=m.conversation_id JOIN conversations c ON c.id=m.conversation_id WHERE cm.user_id=? AND c.is_group=0").bind(userId).all();
  for (const row of directMessages.results || []) addValue(row.media_key);
  const groupCovers = await db.prepare("SELECT gd.cover_key FROM group_details gd JOIN conversations c ON c.id=gd.group_id WHERE c.created_by=?").bind(userId).all();
  for (const row of groupCovers.results || []) addValue(row.cover_key);
  for (const ext of ["jpg","jpeg","png","webp","gif"]) {
    keys.add("profile-avatars/" + userId + "." + ext);
    keys.add("avatars/" + userId + "." + ext);
  }
  keys.add("profile-banners/" + userId);
  return [...keys].filter(key => !key.startsWith("/") && !/^https?:\/\//i.test(key));
}

async function deleteUserMedia(env, userId, keys) {
  if (!env.MEDIA) throw new Error("Cloudflare R2 MEDIA piesaiste nav pieejama; konta faili nav dzēsti.");
  const allKeys = new Set(keys);
  for (const prefix of ["posts/" + userId + "/", "marketplace/" + userId + "/", "profile-avatars/" + userId, "avatars/" + userId, "profile-banners/" + userId]) {
    let cursor;
    do {
      const page = await env.MEDIA.list({prefix, cursor, limit: 1000});
      for (const object of page.objects || []) allKeys.add(object.key);
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  }
  for (const key of allKeys) {
    try { await env.MEDIA.delete(key); }
    catch (error) { throw new Error("Neizdevās izdzēst lietotāja mākoņa failu: " + key + ". " + String(error)); }
  }
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const admin = await currentUser(request, env);
  if (!admin) return json({ error: "Lai turpinātu, pieslēdzies administratora kontam." }, 401);
  if (!isAdminUser(admin)) return json({ error: "Lietotāju pārvaldība pieejama tikai administratoram." }, 403);
  try {
    await ensure(env.DB);
    if (request.method === "GET") {
      const url = new URL(request.url);
      const q = (url.searchParams.get("q") || "").trim().replace(/^@+/, "").slice(0, 80);
      if (q.length < 2) return json({ users: [], actions: [] });
      const like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
      const result = await env.DB.prepare("SELECT id,email,username,display_name,avatar_url,created_at,subscription_plan,subscription_status,blocked_until FROM users WHERE email LIKE ? ESCAPE '\\' OR username LIKE ? ESCAPE '\\' OR display_name LIKE ? ESCAPE '\\' ORDER BY CASE WHEN username=? COLLATE NOCASE THEN 0 WHEN display_name=? COLLATE NOCASE THEN 1 ELSE 2 END,display_name LIMIT 30").bind(like, like, like, q, q).all();
      const actions = await env.DB.prepare("SELECT target_email,target_username,action,reason,blocked_until,email_status,created_at FROM user_admin_actions ORDER BY created_at DESC LIMIT 12").all();
      return json({ users: result.results || [], actions: actions.results || [] });
    }
    if (request.method !== "POST") return json({ error: "Nepareiza pieprasījuma metode." }, 405);
    const data = await request.json().catch(() => null);
    const targetId = String(data?.userId || "");
    const action = String(data?.action || "");
    const reason = String(data?.reason || "").trim().slice(0, 500);
    if (!targetId || !["block", "block_30", "unblock", "delete"].includes(action)) return json({ error: "Izvēlies lietotāju un derīgu darbību." }, 400);
    const durationDays = action === "block" ? Number(data?.durationDays) : 30;
    if ((action === "block" || action === "block_30") && (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365)) return json({ error: "Bloķēšanas ilgumam jābūt no 1 līdz 365 dienām." }, 400);
    if ((action === "block" || action === "block_30") && reason.length < 5) return json({ error: "Bloķēšanai norādi darbības iemeslu (vismaz 5 rakstzīmes)." }, 400);
    if (targetId === admin.id) return json({ error: "Administratora kontu šeit mainīt vai dzēst nevar." }, 403);
    const target = await env.DB.prepare("SELECT id,email,username,display_name FROM users WHERE id=?").bind(targetId).first();
    if (!target) return json({ error: "Lietotājs vairs nav atrasts." }, 404);
    if (isAdminUser(target)) return json({ error: "Šo administratora kontu nevar bloķēt vai dzēst." }, 403);

    if (action === "block" || action === "block_30") {
      const until = new Date(Date.now() + durationDays * 86400000).toISOString();
      const actionId = crypto.randomUUID();
      const reportId = String(data?.reportId || "");
      const actionStatements = [
        env.DB.prepare("UPDATE users SET blocked_until=? WHERE id=?").bind(until, targetId),
        env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(targetId),
        env.DB.prepare("UPDATE user_reports SET status='closed',reviewed_by=?,reviewed_at=? WHERE target_user_id=? AND status='pending'").bind(admin.id, new Date().toISOString(), targetId),
        env.DB.prepare("INSERT INTO user_admin_actions (id,actor_id,target_user_id,target_email,target_username,action,reason,blocked_until,email_status) VALUES (?,?,?,?,?,?,?,?,?)").bind(actionId, admin.id, target.id, target.email, target.username, "block", reason, until, "pending")
      ];
      if (reportId) actionStatements.push(
        env.DB.prepare("UPDATE user_reports SET target_user_id=?,status='closed',reviewed_by=?,reviewed_at=? WHERE id=? AND (target_user_id IS NULL OR target_user_id=?)").bind(targetId, admin.id, new Date().toISOString(), reportId, targetId)
      );
      await env.DB.batch(actionStatements);

      let emailSent = false;
      let emailStatus = "not_configured";
      if ((env.RESEND_API_KEY || (env.EMAIL && env.SAVIEJIE_FROM_EMAIL)) && target.email) {
        const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
        const untilLabel = new Date(until).toLocaleString("lv-LV", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Riga" });
        const durationLabel = durationDays === 1 ? "1 dienu" : durationDays === 30 ? "30 dienas" : durationDays + " dienas";
        const safeReason = escapeHtml(reason);
        const safeName = escapeHtml(target.display_name || target.username);
        const html = "<div style='font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#202633;line-height:1.6'><div style='background:#111c2c;padding:22px 26px;color:#f4c778;font-size:22px;font-weight:bold'>Savējie</div><div style='padding:26px'><h2 style='margin-top:0'>Paziņojums par konta bloķēšanu</h2><p>Sveiki, " + safeName + "!</p><p>Pēc Savējie platformas noteikumu pārkāpuma izvērtēšanas jūsu kontam ir piemērota bloķēšana uz <b>" + durationLabel + "</b>.</p><p><b>Bloķēšana spēkā līdz:</b> " + escapeHtml(untilLabel) + "</p><p><b>Darbības iemesls:</b></p><div style='padding:14px 16px;background:#f3f0ea;border-left:3px solid #c59a54;border-radius:6px;white-space:pre-wrap'>" + safeReason + "</div><p>Bloķēšanas laikā nevarēsiet pieslēgties savam Savējie kontam. Ja uzskatāt, ka lēmums pieņemts kļūdaini, sazinieties ar Savējie administrāciju, izmantojot lietotnes palīdzības sadaļu.</p><p>Ar cieņu,<br><b>Savējie administrācija</b></p></div></div>";
        const plain = "Sveiki, " + (target.display_name || target.username) + "!\n\nPēc Savējie platformas noteikumu pārkāpuma izvērtēšanas jūsu kontam ir piemērota bloķēšana uz " + durationLabel + ".\n\nBloķēšana spēkā līdz: " + untilLabel + "\n\nDarbības iemesls:\n" + reason + "\n\nBloķēšanas laikā nevarēsiet pieslēgties savam Savējie kontam. Ja uzskatāt, ka lēmums pieņemts kļūdaini, sazinieties ar Savējie administrāciju, izmantojot lietotnes palīdzības sadaļu.\n\nAr cieņu,\nSavējie administrācija";
        try {
          let messageId = null;
          if (env.RESEND_API_KEY) {
            const from = env.SAVIEJIE_FROM_EMAIL || "Savējie <noreply@xn--savjie-r3a.id.lv>";
            const response = await fetch("https://api.resend.com/emails", {
              method: "POST",
              headers: { "Authorization": "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
              body: JSON.stringify({ from, to: [target.email], subject: "Savējie konta bloķēšanas paziņojums", text: plain, html })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.message || "Resend e-pasta nosūtīšana neizdevās.");
            messageId = result.id || null;
          } else {
            const sent = await env.EMAIL.send({
              from: { email: env.SAVIEJIE_FROM_EMAIL, name: "Savējie" },
              to: { email: target.email, name: target.display_name || target.username },
              subject: "Savējie konta bloķēšanas paziņojums",
              text: plain,
              html
            });
            messageId = sent?.messageId || null;
          }
          emailSent = true;
          emailStatus = "sent";
          await env.DB.prepare("UPDATE user_admin_actions SET email_status=?,email_message_id=? WHERE id=?").bind(emailStatus, messageId, actionId).run();
        } catch (mailError) {
          emailStatus = "failed";
          console.error("Savējie moderation email failed:", String(mailError));
          await env.DB.prepare("UPDATE user_admin_actions SET email_status=? WHERE id=?").bind(emailStatus, actionId).run();
        }
      } else {
        await env.DB.prepare("UPDATE user_admin_actions SET email_status=? WHERE id=?").bind(emailStatus, actionId).run();
      }

      const message = emailSent
        ? "Lietotājs bloķēts uz " + durationDays + " dienām. Paziņojuma e-pasts pieņemts nosūtīšanai uz " + target.email + "."
        : emailStatus === "failed"
          ? "Lietotājs bloķēts uz " + durationDays + " dienām, taču e-pastu neizdevās nosūtīt. Pārbaudi Savējie e-pasta sūtīšanas iestatījumus."
          : "Lietotājs bloķēts uz " + durationDays + " dienām. E-pasts nav nosūtīts, jo Savējie e-pasta sūtīšana vēl nav pieslēgta.";
      return json({ success: true, action: "block", blocked_until: until, email_sent: emailSent, email_status: emailStatus, message });
    }
    if (action === "unblock") {
      await env.DB.batch([
        env.DB.prepare("UPDATE users SET blocked_until=NULL WHERE id=?").bind(targetId),
        env.DB.prepare("INSERT INTO user_admin_actions (id,actor_id,target_user_id,target_email,target_username,action,reason) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(), admin.id, target.id, target.email, target.username, action, reason)
      ]);
      return json({ success: true, action, message: "Lietotāja bloķēšana atcelta." });
    }
    if (data?.confirmDelete !== true) return json({ error: "Konta dzēšanai nepieciešams papildu apstiprinājums." }, 400);

    const reportId = String(data?.reportId || "");
    await env.DB.prepare("UPDATE user_reports SET status='closed',reviewed_by=?,reviewed_at=?,reported_name='Dzēsts lietotājs' WHERE target_user_id=?").bind(admin.id, new Date().toISOString(), targetId).run();
    if (reportId) await env.DB.prepare("UPDATE user_reports SET target_user_id=?,status='closed',reviewed_by=?,reviewed_at=?,reported_name='Dzēsts lietotājs' WHERE id=? AND (target_user_id IS NULL OR target_user_id=?)").bind(targetId, admin.id, new Date().toISOString(), reportId, targetId).run();

    const mediaKeys = await collectMediaKeys(env.DB, targetId);
    await deleteUserMedia(env, targetId, mediaKeys);
    await env.DB.prepare("DELETE FROM conversations WHERE is_group=0 AND id IN (SELECT conversation_id FROM conversation_members WHERE user_id=?)").bind(targetId).run();

    // Remove legacy rows that were created without declared foreign keys.
    // Otherwise account deletion can leave orphaned gift orders, moderation
    // records, push logs or profile-banner metadata behind.
    const legacyCleanup = [
      "DELETE FROM birthday_gift_orders WHERE sender_id=? OR recipient_id=?",
      "DELETE FROM post_moderation_reviews WHERE user_id=?",
      "DELETE FROM push_notification_log WHERE recipient_id=? OR friend_id=?",
      "DELETE FROM user_profile_banners WHERE user_id=?"
    ];
    for (const sql of legacyCleanup) {
      const params = sql.includes(" OR ") ? [targetId, targetId] : [targetId];
      try { await env.DB.prepare(sql).bind(...params).run(); }
      catch (error) {
        if (!/no such table|no such column/i.test(String(error))) throw error;
      }
    }

    // Remove rows that directly reference this user before deleting the account.
    // This avoids a foreign-key failure leaving the admin action button unusable.
    const tableResult = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
    const tables = (tableResult.results || []).map(row => row.name).filter(name => /^[A-Za-z0-9_]+$/.test(name) && name !== "users");
    for (const table of tables) {
      const foreignKeys = await env.DB.prepare('PRAGMA foreign_key_list("' + table + '")').all();
      for (const fk of foreignKeys.results || []) {
        if (String(fk.table).toLowerCase() !== "users" || !fk.from) continue;
        const column = String(fk.from);
        if (!/^[A-Za-z0-9_]+$/.test(column)) continue;
        await env.DB.prepare('DELETE FROM "' + table + '" WHERE "' + column + '"=?').bind(targetId).run();
      }
    }
    await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(targetId).run().catch(() => {});
    const deleted = await env.DB.prepare("DELETE FROM users WHERE id=?").bind(targetId).run();
    if (!deleted.meta?.changes) return json({ error: "Konts netika dzēsts: lietotājs datubāzē vairs nav atrasts." }, 404);
    await env.DB.prepare("UPDATE user_admin_actions SET target_user_id=?,target_email='',target_username='dzēsts lietotājs',reason='Lietotāja konts neatgriezeniski dzēsts.' WHERE target_user_id=?").bind("deleted:" + targetId, targetId).run();
    await env.DB.prepare("INSERT INTO user_admin_actions (id,actor_id,target_user_id,target_email,target_username,action,reason) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(), admin.id, "deleted:" + targetId, "", "dzēsts lietotājs", action, "Lietotāja konts neatgriezeniski dzēsts.").run();
    return json({ success: true, action, message: "Lietotāja konts, ar to saistītie dati un mākoņa faili ir neatgriezeniski izdzēsti." });
  } catch (error) {
    console.error("admin users API:", error);
    return json({ error: "Neizdevās izpildīt administratīvo darbību. Konta dati nav apstiprināti kā dzēsti." }, 500);
  }
}