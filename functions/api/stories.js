import { currentUser } from "./_auth.js";
import { storageAllowance, formatBytes } from "./_premium.js";
import { validateVideoDuration } from "./_media.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

async function ensureStoryViews(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS story_views (story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), PRIMARY KEY(story_id,user_id))").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS story_views_story_idx ON story_views(story_id,viewed_at DESC)").run();
}

async function cleanExpired(env) {
  const expired = await env.DB.prepare("SELECT id,media_key FROM stories WHERE expires_at <= ?").bind(new Date().toISOString()).all();
  for (const story of expired.results || []) {
    if (env.MEDIA && story.media_key) await env.MEDIA.delete(story.media_key);
    await env.DB.prepare("DELETE FROM stories WHERE id=? AND expires_at <= ?").bind(story.id,new Date().toISOString()).run();
  }
}

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);
  if (!env.MEDIA) return json({ error: "Failu krātuve nav pieslēgta." }, 503);

  await ensureStoryViews(env);
  await cleanExpired(env);

  if (request.method === "GET") {
    const rows = await env.DB.prepare(
      "SELECT s.id,s.user_id,s.media_key,s.media_type,s.expires_at,s.created_at,u.username,u.display_name,u.avatar_url,(SELECT COUNT(*) FROM story_likes l WHERE l.story_id=s.id) AS likes,(SELECT COUNT(*) FROM story_likes l WHERE l.story_id=s.id AND l.user_id=?) AS liked,(SELECT COUNT(*) FROM story_comments c WHERE c.story_id=s.id) AS comments,(SELECT COUNT(*) FROM story_views v WHERE v.story_id=s.id) AS view_count FROM stories s JOIN users u ON u.id=s.user_id WHERE s.expires_at > ? ORDER BY s.created_at DESC LIMIT 100"
    ).bind(user.id,new Date().toISOString()).all();
    const stories = await Promise.all((rows.results || []).map(async s => {
      const object = await env.MEDIA.head(s.media_key);
      return { ...s, title: object?.customMetadata?.title || "", description: object?.customMetadata?.description || "", liked:!!s.liked, media_url: "/api/story-media/" + s.id };
    }));
    return json({ stories });
  }

  if (request.method === "POST") {
    let form;
    try { form = await request.formData(); } catch { return json({ error: "Neizdevās nolasīt izvēlēto failu." }, 400); }
    const file = form.get("media");
    if (!file || typeof file.arrayBuffer !== "function") return json({ error: "Izvēlies fotoattēlu vai video." }, 400);

    const imageTypes = { "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "image/gif":"gif" };
    const videoTypes = { "video/mp4":"mp4", "video/webm":"webm", "video/quicktime":"mov" };
    const ext = imageTypes[file.type] || videoTypes[file.type];
    if (!ext) return json({ error: "Atļauti JPG, PNG, WEBP, GIF, MP4, WEBM vai MOV faili." }, 400);
    const isVideo = !!videoTypes[file.type];
    const maxBytes = isVideo ? 50 * 1024 * 1024 : 12 * 1024 * 1024;
    if (file.size > maxBytes) return json({ error: isVideo ? "Video nedrīkst būt lielāks par 50 MB." : "Attēls nedrīkst būt lielāks par 12 MB." }, 400);
    if (file.size === 0) return json({ error: "Izvēlētais fails ir tukšs." }, 400);
    if (isVideo) { const durationCheck = await validateVideoDuration(file, 60); if (!durationCheck.ok) return json({ error: durationCheck.error }, 400); }

    const allowance = await storageAllowance(user.id,env);
    if (file.size > allowance.available) return json({ error: `Krātuves limits sasniegts. Tavs ${allowance.plan} plāns ļauj izmantot vēl ${formatBytes(allowance.available)}. Apskati Premium plānus.` }, 413);
    const id = crypto.randomUUID();
    const key = `stories/${user.id}/${id}.${ext}`;
    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    await env.MEDIA.put(key, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type, cacheControl: "private, max-age=60" },
      customMetadata: { ownerId: user.id, expiresAt: expires.toISOString(), title: String(form.get("title") || "").trim().slice(0, 60), description: String(form.get("description") || "").trim().slice(0, 180) }
    });
    try {
      await env.DB.prepare("INSERT INTO stories (id,user_id,media_key,media_type,expires_at) VALUES (?,?,?,?,?)")
        .bind(id,user.id,key,isVideo ? "video" : "image",expires.toISOString()).run();
    } catch (error) {
      await env.MEDIA.delete(key);
      throw error;
    }
    return json({ story: { id, user_id:user.id, username:user.username, display_name:user.display_name, avatar_url:user.avatar_url, media_type:isVideo?"video":"image", title:String(form.get("title")||"").trim().slice(0,60), description:String(form.get("description")||"").trim().slice(0,180), media_url:"/api/story-media/"+id, view_count:0, expires_at:expires.toISOString(), created_at:now.toISOString() } }, 201);
  }
  return json({ error: "Nepareiza pieprasījuma metode." }, 405);
}