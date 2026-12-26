import { currentUser } from "./_auth.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

export async function onRequest({ request, env }) {
  if (request.method !== "GET") return json({ error: "Nepareiza pieprasījuma metode." }, 405);
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const viewer = await currentUser(request, env);
  if (!viewer) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);

  const own = await env.DB.prepare("SELECT interests FROM users WHERE id=?").bind(viewer.id).first();
  let ownInterests = [];
  try {
    ownInterests = JSON.parse(own?.interests || "[]");
  } catch {
    ownInterests = [];
  }
  if (!Array.isArray(ownInterests) || ownInterests.length === 0) return json({ people: [] });

  // Match saved profile interests case-insensitively across the full user table.
  const result = await env.DB.prepare(`
    SELECT
      u.id,
      u.username,
      u.display_name,
      u.avatar_url,
      u.bio,
      COUNT(DISTINCT lower(trim(other.value))) AS matchCount,
      json_group_array(DISTINCT trim(other.value)) AS sharedInterests
    FROM users AS u, json_each(u.interests) AS other
    WHERE u.id <> ?
      AND EXISTS (
        SELECT 1
        FROM json_each(?) AS mine
        WHERE lower(trim(mine.value)) = lower(trim(other.value))
      )
    GROUP BY u.id
    ORDER BY matchCount DESC, u.created_at DESC
    LIMIT 60
  `).bind(viewer.id, JSON.stringify(ownInterests)).all();

  const people = (result.results || []).map(person => {
    let sharedInterests = [];
    try { sharedInterests = JSON.parse(person.sharedInterests || "[]"); } catch {}
    return {
      id: person.id,
      username: person.username,
      display_name: person.display_name,
      avatar_url: person.avatar_url,
      bio: person.bio,
      sharedInterests,
      matchCount: Number(person.matchCount || 0)
    };
  });
  return json({ people });
}
