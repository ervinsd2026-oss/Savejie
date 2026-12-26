export async function onRequest({ params, env }) {
  if (!env.DB || !env.MEDIA) return new Response("Not found", { status: 404 });
  const user = await env.DB.prepare("SELECT avatar_url FROM users WHERE id=?").bind(params.id).first();
  if (!user?.avatar_url?.startsWith("/api/avatar/")) return new Response("Not found", { status: 404 });
  const match = user.avatar_url.match(/\.(jpg|png|webp|gif)/);
  if (!match) {
    const keys = ["jpg", "png", "webp", "gif"];
    for (const ext of keys) {
      const obj = await env.MEDIA.get(`profile-avatars/${params.id}.${ext}`);
      if (obj) return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "public, max-age=3600", etag: obj.httpEtag } });
    }
    return new Response("Not found", { status: 404 });
  }
  const obj = await env.MEDIA.get(`profile-avatars/${params.id}.${match[0]}`);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "public, max-age=3600", etag: obj.httpEtag } });
}
