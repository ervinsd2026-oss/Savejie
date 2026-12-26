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
  try { ownInterests = JSON.parse(own?.interests || "[]"); } catch {}
  if (!ownInterests.length) return json({ people: [] });
  const result = await env.DB.prepare("SELECT id,username,display_name,avatar_url,bio,interests FROM users WHERE id<>? ORDER BY created_at DESC LIMIT 200").bind(viewer.id).all();
  const wanted = new Set(ownInterests);
  const people = (result.results || []).map(person => {
    let interests = [];
    try { interests = JSON.parse(person.interests || "[]"); } catch {}
    const sharedInterests = interests.filter(x => wanted.has(x));
    return { id: person.id, username: person.username, display_name: person.display_name, avatar_url: person.avatar_url, bio: person.bio, sharedInterests, matchCount: sharedInterests.length };
  }).filter(person => person.matchCount > 0).sort((a,b) => b.matchCount-a.matchCount).slice(0, 60);
  return json({ people });
}
