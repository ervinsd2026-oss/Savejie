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
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await db.prepare("CREATE INDEX IF NOT EXISTS user_admin_actions_created_idx ON user_admin_actions(created_at DESC)").run();
}

async function collectMediaKeys(db, userId) {
  const keys = new Set();
  const collect = async (sql, values = []) => {
    try {
      const result = await db.prepare(sql).bind(...values).all();
      for (const row of result.results || []) for (const value of Object.values(row)) {
        if (typeof value !== "string" || !value) continue;
        if (value.startsWith("[") && value.endsWith("]")) { try { for (const key of JSON.parse(value)) if (typeof key === "string") keys.add(key); } catch {} }
        else keys.add(value);
      }
    } catch (error) { if (!/no such table|no such column/i.test(String(error))) throw error; }
  };
  await collect("SELECT media_key FROM posts WHERE user_id=?", [userId]);
  await collect("SELECT media_key FROM stories WHERE user_id=?", [userId]);
  await collect("SELECT media_key FROM messages WHERE sender_id=?", [userId]);
  await collect("SELECT m.media_key FROM messages m JOIN conversation_members cm ON cm.conversation_id=m.conversation_id JOIN conversations c ON c.id=m.conversation_id WHERE cm.user_id=? AND c.is_group=0", [userId]);
  await collect("SELECT gd.cover_key FROM group_details gd JOIN conversations c ON c.id=gd.group_id WHERE c.created_by=?", [userId]);
  await collect("SELECT media_keys FROM marketplace_listings WHERE user_id=?", [userId]);
  await collect("SELECT media_key FROM ads WHERE user_id=?", [userId]);
  await collect("SELECT object_key FROM user_profile_banners WHERE user_id=?", [userId]);
  for (const ext of ["jpg","png","webp","gif"]) keys.add("profile-avatars/" + userId + "." + ext);
  keys.add("profile-banners/" + userId);
  return [...keys].filter(key => !key.startsWith("/api/"));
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
      const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
      if (q.length < 2) return json({ users: [], actions: [] });
      const like = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
      const result = await env.DB.prepare("SELECT id,email,username,display_name,avatar_url,created_at,subscription_plan,subscription_status,blocked_until FROM users WHERE email LIKE ? ESCAPE '\\' OR username LIKE ? ESCAPE '\\' OR display_name LIKE ? ESCAPE '\\' ORDER BY display_name LIMIT 30").bind(like, like, like).all();
      const actions = await env.DB.prepare("SELECT target_email,target_username,action,reason,blocked_until,created_at FROM user_admin_actions ORDER BY created_at DESC LIMIT 12").all();
      return json({ users: result.results || [], actions: actions.results || [] });
    }
    if (request.method !== "POST") return json({ error: "Nepareiza pieprasījuma metode." }, 405);
    const data = await request.json().catch(() => null);
    const targetId = String(data?.userId || "");
    const action = String(data?.action || "");
    const reason = String(data?.reason || "").trim().slice(0, 500);
    if (!targetId || !["block_30", "unblock", "delete"].includes(action)) return json({ error: "Izvēlies lietotāju un derīgu darbību." }, 400);
    if (reason.length < 5) return json({ error: "Norādi darbības iemeslu (vismaz 5 rakstzīmes)." }, 400);
    if (targetId === admin.id) return json({ error: "Administratora kontu šeit mainīt vai dzēst nevar." }, 403);
    const target = await env.DB.prepare("SELECT id,email,username,display_name FROM users WHERE id=?").bind(targetId).first();
    if (!target) return json({ error: "Lietotājs vairs nav atrasts." }, 404);
    if (isAdminUser(target)) return json({ error: "Šo administratora kontu nevar bloķēt vai dzēst." }, 403);

    if (action === "block_30") {
      const until = new Date(Date.now() + 30 * 86400000).toISOString();
      await env.DB.batch([
        env.DB.prepare("UPDATE users SET blocked_until=? WHERE id=?").bind(until, targetId),
        env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(targetId),
        env.DB.prepare("INSERT INTO user_admin_actions (id,actor_id,target_user_id,target_email,target_username,action,reason,blocked_until) VALUES (?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(), admin.id, target.id, target.email, target.username, action, reason, until)
      ]);
      return json({ success: true, action, blocked_until: until, message: "Lietotājs bloķēts uz 30 dienām. Aktīvās sesijas ir pārtrauktas." });
    }
    if (action === "unblock") {
      await env.DB.batch([
        env.DB.prepare("UPDATE users SET blocked_until=NULL WHERE id=?").bind(targetId),
        env.DB.prepare("INSERT INTO user_admin_actions (id,actor_id,target_user_id,target_email,target_username,action,reason) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(), admin.id, target.id, target.email, target.username, action, reason)
      ]);
      return json({ success: true, action, message: "Lietotāja bloķēšana atcelta." });
    }
    if (data?.confirmDelete !== true) return json({ error: "Konta dzēšanai nepieciešams papildu apstiprinājums." }, 400);

    const mediaKeys = await collectMediaKeys(env.DB, targetId);
    if (env.MEDIA) for (const key of mediaKeys) await env.MEDIA.delete(key).catch(error => console.error("admin user media cleanup", targetId, key, error));
    const direct = await env.DB.prepare("SELECT c.id FROM conversations c JOIN conversation_members cm ON cm.conversation_id=c.id WHERE cm.user_id=? AND c.is_group=0").bind(targetId).all();
    const directIds = (direct.results || []).map(row => row.id);
    for (const id of directIds) {
      await env.DB.prepare("DELETE FROM conversations WHERE id=?").bind(id).run();
    }
    await env.DB.prepare("DELETE FROM post_moderation_reviews WHERE user_id=?").bind(targetId).run().catch(() => {});
    const createdGroups = await env.DB.prepare("SELECT id FROM conversations WHERE created_by=? AND is_group=1").bind(targetId).all();
    for (const group of createdGroups.results || []) await env.DB.prepare("DELETE FROM conversations WHERE id=?").bind(group.id).run();
    await env.DB.prepare("DELETE FROM conversation_members WHERE user_id=?").bind(targetId).run();
    await env.DB.prepare("DELETE FROM messages WHERE sender_id=?").bind(targetId).run();
    await env.DB.prepare("INSERT INTO user_admin_actions (id,actor_id,target_user_id,target_email,target_username,action,reason) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(), admin.id, target.id, target.email, target.username, action, reason).run();
    await env.DB.prepare("DELETE FROM users WHERE id=?").bind(targetId).run();
    return json({ success: true, action, message: "Lietotāja konts ir neatgriezeniski izdzēsts." });
  } catch (error) {
    console.error("admin users API:", error);
    return json({ error: "Neizdevās izpildīt administratīvo darbību. Konta dati nav apstiprināti kā dzēsti." }, 500);
  }
}