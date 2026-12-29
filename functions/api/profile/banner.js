import { currentUser } from "../_auth.js";
import { storageAllowance, formatBytes } from "../_premium.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

async function ensureTable(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_profile_banners (user_id TEXT PRIMARY KEY, object_key TEXT NOT NULL, content_type TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
}

export async function onRequest({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);
  if (!env.DB || !env.MEDIA) return json({ error: "Profila banera krātuve nav pieslēgta." }, 503);
  await ensureTable(env);

  if (request.method === "GET") {
    const requestedId = new URL(request.url).searchParams.get("userId") || user.id;
    const record = await env.DB.prepare("SELECT object_key, content_type, updated_at FROM user_profile_banners WHERE user_id=?").bind(requestedId).first();
    if (!record) return json({ bannerUrl: "" });
    if (new URL(request.url).searchParams.get("meta") === "1") {
      return json({ bannerUrl: "/api/profile/banner?userId=" + encodeURIComponent(requestedId) + "&v=" + encodeURIComponent(record.updated_at), updatedAt: record.updated_at });
    }
    const object = await env.MEDIA.get(record.object_key);
    if (!object) return json({ error: "Banera attēls nav atrasts." }, 404);
    return new Response(object.body, { headers: { "content-type": record.content_type, "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } });
  }

  if (request.method === "POST") {
    let form;
    try { form = await request.formData(); } catch { return json({ error: "Neizdevās nolasīt banera failu." }, 400); }
    const file = form.get("banner");
    if (!file || typeof file.arrayBuffer !== "function") return json({ error: "Izvēlies banera attēlu no savas ierīces." }, 400);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return json({ error: "Banerim atļauti JPG, PNG vai WEBP attēli." }, 400);
    if (file.size > 8 * 1024 * 1024) return json({ error: "Banera attēls nedrīkst būt lielāks par 8 MB." }, 413);
    const key = `profile-banners/${user.id}`;
    const previous = await env.DB.prepare("SELECT object_key FROM user_profile_banners WHERE user_id=?").bind(user.id).first();
    const previousObject = previous?.object_key ? await env.MEDIA.head(previous.object_key) : null;
    const allowance = await storageAllowance(user.id, env);
    // Replacing an existing banner must credit its current size back to the available quota.
    const availableForReplacement = allowance.available + Number(previousObject?.size || 0);
    if (file.size > availableForReplacement) return json({ error: `Krātuves limits sasniegts. Tavs ${allowance.plan} plāns ļauj izmantot vēl ${formatBytes(availableForReplacement)}.` }, 413);
    await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type, cacheControl: "public, max-age=0, must-revalidate" } });
    const updatedAt = new Date().toISOString();
    await env.DB.prepare("INSERT INTO user_profile_banners (user_id, object_key, content_type, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET object_key=excluded.object_key, content_type=excluded.content_type, updated_at=excluded.updated_at").bind(user.id, key, file.type, updatedAt).run();
    if (previous?.object_key && previous.object_key !== key) await env.MEDIA.delete(previous.object_key);
    return json({ bannerUrl: "/api/profile/banner?userId=" + encodeURIComponent(user.id) + "&v=" + encodeURIComponent(updatedAt), updatedAt });
  }
  return json({ error: "Nepareiza pieprasījuma metode." }, 405);
}
