import { currentUser } from "../../_auth.js";

export async function onRequest({ request, env, params }) {
  const user = await currentUser(request, env);
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!env.DB || !env.MEDIA) return new Response("Storage unavailable", { status: 503 });
  const story = await env.DB.prepare("SELECT media_key,media_type,expires_at FROM stories WHERE id=?").bind(params.id).first();
  if (!story || new Date(story.expires_at).getTime() <= Date.now()) {
    if (story?.media_key) {
      await env.MEDIA.delete(story.media_key);
      await env.DB.prepare("DELETE FROM stories WHERE id=?").bind(params.id).run();
    }
    return new Response("Not found", { status: 404 });
  }
  const object = await env.MEDIA.get(story.media_key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("cache-control", "private, max-age=60");
  headers.set("content-type", object.httpMetadata?.contentType || (story.media_type === "video" ? "video/mp4" : "image/jpeg"));
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-length", String(object.size));
  return new Response(object.body, { headers });
}
