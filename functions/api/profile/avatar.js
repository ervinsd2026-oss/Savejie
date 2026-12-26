import { currentUser } from "../_auth.js";
import { storageAllowance, formatBytes } from "../_premium.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

export async function onRequest({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);
  if (request.method !== "POST") return json({ error: "Nepareiza pieprasījuma metode." }, 405);
  if (!env.MEDIA) return json({ error: "Attēlu krātuve nav pieslēgta." }, 503);
  let form;
  try { form = await request.formData(); } catch { return json({ error: "Neizdevās nolasīt attēla failu." }, 400); }
  const file = form.get("avatar");
  if (!file || typeof file.arrayBuffer !== "function") return json({ error: "Izvēlies attēlu no savas ierīces." }, 400);
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) return json({ error: "Atļauti JPG, PNG, WEBP vai GIF attēli." }, 400);
  if (file.size > 5 * 1024 * 1024) return json({ error: "Attēls nedrīkst būt lielāks par 5 MB." }, 400);
  const allowance = await storageAllowance(user.id,env);
  if (file.size > allowance.available) return json({ error: `Krātuves limits sasniegts. Tavs ${allowance.plan} plāns ļauj izmantot vēl ${formatBytes(allowance.available)}. Apskati Premium plānus.` }, 413);
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" })[file.type];
  const key = `profile-avatars/${user.id}.${ext}`;
  const previous = await env.DB.prepare("SELECT avatar_url FROM users WHERE id=?").bind(user.id).first();
  await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type, cacheControl: "public, max-age=3600" } });
  const avatarUrl = `/api/avatar/${user.id}?v=${Date.now()}`;
  await env.DB.prepare("UPDATE users SET avatar_url=? WHERE id=?").bind(avatarUrl, user.id).run();
  if (previous?.avatar_url?.startsWith("/api/avatar/")) {
    const oldExt = previous.avatar_url.match(/\.(jpg|png|webp|gif)/)?.[1];
    if (oldExt && oldExt !== ext) await env.MEDIA.delete(`profile-avatars/${user.id}.${oldExt}`);
  }
  return json({ avatarUrl });
}
