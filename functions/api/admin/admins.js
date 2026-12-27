import { currentUser, isAdminUser } from "../_auth.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

async function ensure(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS admin_emails (
    email TEXT PRIMARY KEY COLLATE NOCASE,
    added_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const actor = await currentUser(request, env);
  if (!actor) return json({ error: "Lai turpinātu, pieslēdzies." }, 401);
  if (!isAdminUser(actor)) return json({ error: "Administratoru piekļuves var pārvaldīt tikai administrators." }, 403);
  try {
    await ensure(env.DB);
    if (request.method === "GET") {
      const result = await env.DB.prepare(`SELECT ae.email,ae.created_at,u.id AS user_id,u.username,u.display_name
        FROM admin_emails ae LEFT JOIN users u ON lower(u.email)=lower(ae.email)
        ORDER BY ae.created_at ASC`).all();
      const admins = [{ email: "daukstse2022@gmail.com", is_owner: true, registered: true }, ...(result.results || []).map(row => ({
        email: row.email, created_at: row.created_at, user_id: row.user_id || null,
        username: row.username || null, display_name: row.display_name || null, registered: !!row.user_id, is_owner: false
      }))];
      return json({ admins });
    }
    if (request.method !== "POST") return json({ error: "Nepareiza metode." }, 405);
    const data = await request.json().catch(() => null);
    const email = String(data?.email || "").trim().toLowerCase();
    const action = String(data?.action || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "Ievadi derīgu e-pasta adresi." }, 400);
    if (email === "daukstse2022@gmail.com") return json({ error: "Galveno administratoru nevar pievienot vai noņemt no šī saraksta." }, 400);
    if (action === "add") {
      const account = await env.DB.prepare("SELECT id,email FROM users WHERE lower(email)=lower(?) LIMIT 1").bind(email).first();
      if (!account) return json({ error: "Šim e-pastam Savējos vēl nav reģistrēta konta. Vispirms personai jāizveido konts, un tikai pēc tam to varēsi pievienot administratoriem." }, 404);
      const existing = await env.DB.prepare("SELECT email FROM admin_emails WHERE email=? COLLATE NOCASE").bind(email).first();
      if (existing) return json({ error: "Šis e-pasts jau ir administratoru sarakstā." }, 409);
      await env.DB.prepare("INSERT INTO admin_emails (email,added_by) VALUES (?,?)").bind(account.email, actor.id).run();
      return json({ success: true, message: "Reģistrētais Savējie konts ir pievienots administratoriem. Pilnā administratora piekļuve ir aktivizēta." }, 201);
    }
    if (action === "remove") {
      const result = await env.DB.prepare("DELETE FROM admin_emails WHERE email=? COLLATE NOCASE").bind(email).run();
      if (!result.meta?.changes) return json({ error: "Šis e-pasts administratoru sarakstā nav atrasts." }, 404);
      return json({ success: true, message: "Administratora piekļuve noņemta. Tā tiks pārtraukta nākamajā lietotāja pieprasījumā." });
    }
    return json({ error: "Nezināma darbība." }, 400);
  } catch (error) {
    console.error("Savējie admin access API error:", error);
    return json({ error: "Neizdevās pārvaldīt administratoru piekļuves." }, 500);
  }
}
