import { currentUser } from "../_auth.js";

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const encoder = new TextEncoder();
const toBase64 = bytes => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const fromBase64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
async function verifyPassword(password, stored) {
  try {
    const [kind, rounds, salt, expected] = String(stored || "").split("$");
    if (kind !== "pbkdf2" || rounds !== "100000" || !salt || !expected) return false;
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromBase64(salt), iterations: 100000 }, key, 256);
    const actual = new Uint8Array(bits);
    const expectedBytes = fromBase64(expected);
    if (actual.length !== expectedBytes.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expectedBytes[i];
    return diff === 0;
  } catch { return false; }
}

async function collectMediaKeys(db, userId) {
  const keys = new Set();
  const collect = async (sql, values = []) => {
    try {
      const result = await db.prepare(sql).bind(...values).all();
      for (const row of result.results || []) {
        for (const value of Object.values(row)) {
          if (typeof value !== "string" || !value) continue;
          if (value.startsWith("[") && value.endsWith("]")) {
            try { for (const key of JSON.parse(value)) if (typeof key === "string" && key) keys.add(key); } catch {}
          } else keys.add(value);
        }
      }
    } catch (error) {
      if (!/no such table|no such column/i.test(String(error))) throw error;
    }
  };
  await collect("SELECT media_key FROM posts WHERE user_id=?", [userId]);
  await collect("SELECT media_key FROM stories WHERE user_id=?", [userId]);
  await collect("SELECT media_key FROM messages WHERE sender_id=?", [userId]);
  await collect("SELECT m.media_key FROM messages m JOIN conversations c ON c.id=m.conversation_id WHERE c.created_by=?", [userId]);
  await collect("SELECT gd.cover_key FROM group_details gd JOIN conversations c ON c.id=gd.group_id WHERE c.created_by=?", [userId]);
  await collect("SELECT media_keys FROM marketplace_listings WHERE user_id=?", [userId]);
  await collect("SELECT media_key FROM ads WHERE user_id=?", [userId]);
  await collect("SELECT object_key FROM user_profile_banners WHERE user_id=?", [userId]);
  for (const ext of ["jpg", "png", "webp", "gif"]) keys.add("profile-avatars/" + userId + "." + ext);
  keys.add("profile-banners/" + userId);
  return [...keys].filter(key => !key.startsWith("/api/"));
}

async function handleAccountDeletion({ request, env }, setStage) {
  if (request.method !== "POST") return json({ error: "Nepareiza pieprasījuma metode." }, 405);
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Pieprasījums nav atļauts." }, 403);

  setStage("sesijas un autentifikācijas pārbaudē");
  const sessionUser = await currentUser(request, env, { allowBlocked: true });
  if (!sessionUser) return json({ error: "Tava sesija ir beigusies. Pieslēdzies vēlreiz." }, 401);

  const body = await request.json().catch(() => null);
  const password = String(body?.password || "");
  if (String(body?.confirmation || "").trim().toLocaleLowerCase("lv-LV") !== "dzēst" || !password || password.length > 128) {
    return json({ error: "Lai dzēstu profilu, apstiprini darbību un ievadi pašreizējo paroli." }, 400);
  }

  setStage("konta un paroles pārbaudē");
  const account = await env.DB.prepare("SELECT id,email,password_hash,stripe_subscription_id FROM users WHERE id=?").bind(sessionUser.id).first();
  if (!account || !(await verifyPassword(password, account.password_hash))) {
    return json({ error: "Ievadītā parole nav pareiza. Konts nav dzēsts." }, 401);
  }

  // Never leave an active recurring Stripe subscription behind an erased account.
  if (account.stripe_subscription_id) {
    setStage("Stripe abonementa atcelšanā");
    if (!env.STRIPE_SECRET_KEY) {
      return json({ error: "Kontam ir piesaistīts maksājumu abonements, bet Stripe atslēga nav konfigurēta. Konts nav dzēsts, lai neatstātu aktīvu maksājumu." }, 503);
    }
    const cancel = await fetch("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(account.stripe_subscription_id), {
      method: "DELETE",
      headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY }
    });
    if (!cancel.ok) {
      const detail = await cancel.json().catch(() => ({}));
      console.error("Savējie account deletion Stripe cancellation failed:", detail?.error?.message || cancel.status);
      return json({ error: "Neizdevās atcelt abonementu Stripe. Konts nav dzēsts; sazinies ar atbalstu." }, 502);
    }
  }

  try {
    setStage("profila failu saraksta sagatavošanā");
    const mediaKeys = await collectMediaKeys(env.DB, sessionUser.id);
    if (env.MEDIA && mediaKeys.length) {
      setStage("profila failu dzēšanā");
      for (let i = 0; i < mediaKeys.length; i += 100) {
        const batch = mediaKeys.slice(i, i + 100);
        const results = await Promise.allSettled(batch.map(key => env.MEDIA.delete(key)));
        if (results.some(result => result.status === "rejected")) {
          console.error("Savējie account deletion: one or more R2 objects could not be deleted", sessionUser.id);
          return json({ error: "Neizdevās pilnībā izdzēst profila failus. Konta datu dzēšana nav pabeigta; mēģini vēlreiz." }, 502);
        }
      }
    }

    setStage("datubāzes dzēšanas darbību sagatavošanā");
    const tableResult = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
    const tables = (tableResult.results || []).map(row => row.name)
      .filter(name => /^[A-Za-z0-9_]+$/.test(name) && name !== "users");
    const tableSet = new Set(tables);
    const statements = [];

    // Remove records without declared foreign keys and anonymize moderation audit history.
    if (tableSet.has("post_moderation_reviews")) {
      statements.push(env.DB.prepare("DELETE FROM post_moderation_reviews WHERE user_id=? OR post_id IN (SELECT id FROM posts WHERE user_id=?)").bind(sessionUser.id, sessionUser.id));
      statements.push(env.DB.prepare("UPDATE post_moderation_reviews SET reviewed_by=NULL WHERE reviewed_by=?").bind(sessionUser.id));
    }
    if (tableSet.has("birthday_gift_orders")) statements.push(env.DB.prepare("DELETE FROM birthday_gift_orders WHERE sender_id=? OR recipient_id=?").bind(sessionUser.id, sessionUser.id));
    if (tableSet.has("push_notification_log")) statements.push(env.DB.prepare("DELETE FROM push_notification_log WHERE recipient_id=? OR friend_id=?").bind(sessionUser.id, sessionUser.id));
    if (tableSet.has("user_profile_banners")) statements.push(env.DB.prepare("DELETE FROM user_profile_banners WHERE user_id=?").bind(sessionUser.id));
    if (tableSet.has("admin_emails")) { statements.push(env.DB.prepare("UPDATE admin_emails SET added_by='deleted-account' WHERE added_by=? COLLATE NOCASE").bind(account.email)); statements.push(env.DB.prepare("DELETE FROM admin_emails WHERE email=? COLLATE NOCASE").bind(account.email)); }
    if (tableSet.has("user_admin_actions")) statements.push(env.DB.prepare("UPDATE user_admin_actions SET actor_id=CASE WHEN actor_id=? THEN 'deleted-account' ELSE actor_id END,target_user_id=CASE WHEN target_user_id=? THEN 'deleted-account' ELSE target_user_id END,target_email=CASE WHEN target_user_id=? THEN '' ELSE target_email END,target_username=CASE WHEN target_user_id=? THEN 'Dzēsts lietotājs' ELSE target_username END WHERE actor_id=? OR target_user_id=?").bind(sessionUser.id, sessionUser.id, sessionUser.id, sessionUser.id, sessionUser.id, sessionUser.id));
    if (tableSet.has("push_delivery_log") && tableSet.has("notifications") && tableSet.has("push_subscriptions")) statements.push(env.DB.prepare("DELETE FROM push_delivery_log WHERE notification_id IN (SELECT id FROM notifications WHERE recipient_id=? OR actor_id=?) OR subscription_id IN (SELECT id FROM push_subscriptions WHERE user_id=?)").bind(sessionUser.id, sessionUser.id, sessionUser.id));

    for (const table of tables) {
      const foreignKeys = await env.DB.prepare('PRAGMA foreign_key_list("' + table + '")').all();
      for (const fk of foreignKeys.results || []) {
        if (String(fk.table).toLowerCase() !== "users" || !/^[A-Za-z0-9_]+$/.test(String(fk.from || ""))) continue;
        statements.push(env.DB.prepare('DELETE FROM "' + table + '" WHERE "' + fk.from + '"=?').bind(sessionUser.id));
      }
    }
    statements.push(env.DB.prepare("DELETE FROM users WHERE id=?").bind(sessionUser.id));
    setStage("konta datu dzēšanā no datubāzes");
    await env.DB.batch(statements);

    return json({ ok: true, message: "Konts un ar to saistītie dati ir izdzēsti." }, 200, {
      "set-cookie": "savejie_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"
    });
  } catch (error) {
    const errorId = crypto.randomUUID();
    console.error("Savējie account deletion failed:", { errorId, error: String(error), stack: error?.stack });
    return json({ error: "Konta dzēšana neizdevās datu apstrādes laikā. Kļūdas kods: " + errorId + ". Konts nav dzēsts." }, 500);
  }
}

export async function onRequest(context) {
  let stage = "sākotnējā pārbaudē";
  try {
    return await handleAccountDeletion(context, value => { stage = value; });
  } catch (error) {
    const errorId = crypto.randomUUID();
    console.error("Savējie account deletion request failed:", { errorId, stage, error: String(error), stack: error?.stack });
    return json({ error: "Konta dzēšana apstājās posmā: " + stage + ". Kļūdas kods: " + errorId + ". Konts nav dzēsts." }, 500);
  }
}
