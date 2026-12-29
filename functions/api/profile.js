import { currentUser, isAdminUser } from "./_auth.js";
import { getPlan } from "./_premium.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
const cleanInterests = value => Array.isArray(value) ? [...new Set(value.map(x => String(x).trim()).filter(Boolean))].slice(0, 60) : [];

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const sessionUser = await currentUser(request, env);
  if (!sessionUser) return json({ error: "Lai turpinātu, pieslēdzies savam kontam." }, 401);

  if (request.method === "GET") {
    const url = new URL(request.url);
    const requestedId = (url.searchParams.get("userId") || sessionUser.id).trim();
    const user = await env.DB.prepare("SELECT id,username,display_name,avatar_url,bio,interests,country_code,subscription_plan,subscription_status,subscription_ends_at,profile_theme FROM users WHERE id=?").bind(requestedId).first();
    if (!user) return json({ error: "Lietotājs nav atrasts." }, 404);
    let interests = [];
    try { interests = JSON.parse(user.interests || "[]"); } catch {}
    const stats = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM posts WHERE user_id=?) AS posts,(SELECT COUNT(*) FROM friend_requests WHERE status='accepted' AND (sender_id=? OR recipient_id=?)) AS friends,(SELECT COUNT(*) FROM conversation_members cm JOIN conversations c ON c.id=cm.conversation_id WHERE cm.user_id=? AND c.is_group=1) AS groups").bind(user.id,user.id,user.id,user.id).first();
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS profile_views (profile_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), PRIMARY KEY(profile_id,viewer_id), CHECK(profile_id <> viewer_id))").run();
    await env.DB.prepare("CREATE INDEX IF NOT EXISTS profile_views_profile_idx ON profile_views(profile_id,viewed_at DESC)").run();
    if (requestedId !== sessionUser.id) await env.DB.prepare("INSERT INTO profile_views (profile_id,viewer_id) VALUES (?,?) ON CONFLICT(profile_id,viewer_id) DO UPDATE SET viewed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')").bind(requestedId,sessionUser.id).run();
    const friendship = requestedId === sessionUser.id ? true : !!(await env.DB.prepare("SELECT 1 FROM friend_requests WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?)) LIMIT 1").bind(sessionUser.id,requestedId,requestedId,sessionUser.id).first());
    const outgoing = requestedId === sessionUser.id ? null : await env.DB.prepare("SELECT id FROM friend_requests WHERE sender_id=? AND recipient_id=? AND status='pending' LIMIT 1").bind(sessionUser.id,requestedId).first();
    const incoming = requestedId === sessionUser.id ? null : await env.DB.prepare("SELECT id FROM friend_requests WHERE sender_id=? AND recipient_id=? AND status='pending' LIMIT 1").bind(requestedId,sessionUser.id).first();
    const relationshipStatus = requestedId === sessionUser.id ? 'self' : friendship ? 'friends' : outgoing ? 'sent' : incoming ? 'received' : 'none';
    return json({ user: { ...user, interests, is_admin: requestedId === sessionUser.id && isAdminUser(sessionUser) }, stats: stats || { posts: 0, friends: 0, groups: 0 }, isFriend: friendship, isSelf: requestedId === sessionUser.id, relationship_status: relationshipStatus, outgoing_request_id: outgoing?.id || null, incoming_request_id: incoming?.id || null });
  }

  if (request.method === "PUT") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Nepareizi ievadīti dati." }, 400); }
    // Vārds un uzvārds ir nemaināmi profila identitātes dati; lietotājs drīkst mainīt tikai lietotājvārdu.
    const displayName = sessionUser.display_name;
    const username = String(body.username ?? sessionUser.username).trim().toLowerCase();
    const bio = String(body.bio ?? sessionUser.bio ?? "").trim();
    const avatarUrl = String(body.avatarUrl ?? sessionUser.avatar_url ?? "").trim();
    const interests = cleanInterests(body.interests);
    if (!/^[a-z0-9_.]{3,24}$/.test(username)) return json({ error: "Lietotājvārdam jābūt 3–24 rakstzīmēm. Atļauti mazie burti, cipari, punkts un _." }, 400);
    const usernameTaken = await env.DB.prepare("SELECT id FROM users WHERE username=? COLLATE NOCASE AND id<>? LIMIT 1").bind(username,sessionUser.id).first();
    if (usernameTaken) return json({ error: "Šis lietotājvārds jau ir aizņemts. Izvēlies citu." }, 409);
    if (bio.length > 500) return json({ error: "Apraksts nedrīkst pārsniegt 500 rakstzīmes." }, 400);
    if (avatarUrl && (!(/^(https:\/\/|\/api\/avatar\/)/i.test(avatarUrl)) || avatarUrl.length > 1000)) return json({ error: "Profila attēla adrese nav derīga." }, 400);
    const plusThemes = ["aurora","sapphire","rose","obsidian"];
    const requestedTheme = ["default","gold","midnight",...plusThemes].includes(body.profileTheme) ? body.profileTheme : "default";
    // Abonements ir neatkarīgs no profila datiem: vārda, uzvārda, bio,
    // attēla vai interešu maiņa nekad nedrīkst mainīt subscription_* laukus.
    // Tiesības pārbaudām pēc aktuālā DB ieraksta, nevis vecas sesijas kopijas.
    const subscription = await env.DB.prepare("SELECT subscription_plan,subscription_status,subscription_ends_at FROM users WHERE id=?").bind(sessionUser.id).first();
    const activePlan = subscription?.subscription_status === "active" && ["premium","premium_plus"].includes(subscription.subscription_plan) && (!subscription.subscription_ends_at || subscription.subscription_ends_at > new Date().toISOString());
    if (!activePlan && requestedTheme !== "default") return json({ error: "Profila noformējuma tēmas pieejamas Premium abonentiem." }, 403);
    if (plusThemes.includes(requestedTheme) && sessionUser.subscription_plan !== "premium_plus") return json({ error: "Šī profila tēma pieejama tikai Premium Plus." }, 403);
    await env.DB.prepare("UPDATE users SET username=?, bio=?, avatar_url=?, interests=?, profile_theme=? WHERE id=?").bind(username, bio, avatarUrl || null, JSON.stringify(interests), requestedTheme, sessionUser.id).run();
    const updated = await env.DB.prepare("SELECT id,email,username,display_name,avatar_url,bio,interests,country_code,profile_theme,subscription_plan,subscription_status,subscription_ends_at FROM users WHERE id=?").bind(sessionUser.id).first();
    try { updated.interests = JSON.parse(updated.interests || "[]"); } catch { updated.interests = []; }
    return json({ user: updated });
  }
  return json({ error: "Nepareiza pieprasījuma metode." }, 405);
}
