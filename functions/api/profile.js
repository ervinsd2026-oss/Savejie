import { currentUser } from "./_auth.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);

  if (request.method === "GET") return json({ user });

  if (request.method === "PUT") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Nepareizi ievadīti dati." }, 400); }
    const displayName = String(body.displayName ?? user.display_name).trim();
    const bio = String(body.bio ?? user.bio ?? "").trim();
    const avatarUrl = String(body.avatarUrl ?? user.avatar_url ?? "").trim();
    if (displayName.length < 2 || displayName.length > 48) return json({ error: "Vārdam jābūt 2–48 rakstzīmes garam." }, 400);
    if (bio.length > 240) return json({ error: "Apraksts nedrīkst pārsniegt 240 rakstzīmes." }, 400);
    if (avatarUrl && (!/^https:\/\//i.test(avatarUrl) || avatarUrl.length > 1000)) return json({ error: "Profila attēla adrese nav derīga." }, 400);
    await env.DB.prepare("UPDATE users SET display_name=?, bio=?, avatar_url=? WHERE id=?").bind(displayName, bio, avatarUrl || null, user.id).run();
    const updated = await env.DB.prepare("SELECT id,email,username,display_name,avatar_url,bio FROM users WHERE id=?").bind(user.id).first();
    return json({ user: updated });
  }
  return json({ error: "Nepareiza pieprasījuma metode." }, 405);
}
