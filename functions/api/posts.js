import { currentUser } from "./_auth.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);

  if (request.method === "GET") {
    const result = await env.DB.prepare(
      "SELECT p.id,p.body,p.media_key,p.media_type,p.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url FROM posts p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 50"
    ).all();
    const stats = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM posts WHERE user_id=?) AS posts, (SELECT COUNT(*) FROM friend_requests WHERE status='accepted' AND (sender_id=? OR recipient_id=?)) AS friends, (SELECT COUNT(*) FROM conversation_members cm JOIN conversations c ON c.id=cm.conversation_id WHERE cm.user_id=? AND c.is_group=1) AS groups").bind(user.id,user.id,user.id,user.id).first();
    return json({ posts: result.results || [], stats: stats || { posts: 0, friends: 0, groups: 0 } });
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Nepareizi ievadīti dati." }, 400); }
    const content = String(body.body || "").trim();
    if (!content || content.length > 2000) return json({ error: "Ierakstam jābūt 1–2000 rakstzīmes garam." }, 400);
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO posts (id,user_id,body) VALUES (?,?,?)").bind(id,user.id,content).run();
    const post = await env.DB.prepare(
      "SELECT p.id,p.body,p.media_key,p.media_type,p.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url FROM posts p JOIN users u ON u.id=p.user_id WHERE p.id=?"
    ).bind(id).first();
    return json({ post }, 201);
  }
  return json({ error: "Nepareiza pieprasījuma metode." }, 405);
}
