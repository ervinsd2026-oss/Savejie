import { currentUser, isAdminUser } from "../_auth.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

async function tableExists(db, name) {
  const row = await db.prepare("SELECT 1 AS yes FROM sqlite_master WHERE type='table' AND name=? LIMIT 1").bind(name).first();
  return !!row;
}

export async function onRequest({ request, env }) {
  if (request.method !== "GET") return json({ error: "Nepareiza metode." }, 405);
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  const admin = await currentUser(request, env);
  if (!admin) return json({ error: "Lai turpinātu, pieslēdzies administratora kontam." }, 401);
  if (!isAdminUser(admin)) return json({ error: "Platformas statistika pieejama tikai administratoriem." }, 403);

  try {
    const [hasMarketplace, hasAds, hasGuestAds] = await Promise.all([
      tableExists(env.DB, "marketplace_listings"),
      tableExists(env.DB, "ads"),
      tableExists(env.DB, "guest_ads")
    ]);
    const queries = [
      env.DB.prepare("SELECT COUNT(*) AS total FROM users").first(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM posts").first(),
      hasMarketplace ? env.DB.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN status='active' AND expires_at>? THEN 1 ELSE 0 END) AS active FROM marketplace_listings").bind(new Date().toISOString()).first() : Promise.resolve({ total: 0, active: 0 }),
      hasAds ? env.DB.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN status='active' AND (expires_at IS NULL OR expires_at>?) THEN 1 ELSE 0 END) AS active FROM ads").bind(new Date().toISOString()).first() : Promise.resolve({ total: 0, active: 0 }),
      hasGuestAds ? env.DB.prepare("SELECT COUNT(*) AS total FROM guest_ads").first() : Promise.resolve({ total: 0 }),
      env.DB.prepare("SELECT substr(created_at,1,10) AS date,COUNT(*) AS total FROM users WHERE created_at>=date('now','-29 days') GROUP BY substr(created_at,1,10)").all(),
      env.DB.prepare("SELECT substr(created_at,1,10) AS date,COUNT(*) AS total FROM posts WHERE created_at>=date('now','-29 days') GROUP BY substr(created_at,1,10)").all(),
      hasMarketplace ? env.DB.prepare("SELECT substr(created_at,1,10) AS date,COUNT(*) AS total FROM marketplace_listings WHERE created_at>=date('now','-29 days') GROUP BY substr(created_at,1,10)").all() : Promise.resolve({ results: [] }),
      hasAds ? env.DB.prepare("SELECT substr(created_at,1,10) AS date,COUNT(*) AS total FROM ads WHERE created_at>=date('now','-29 days') GROUP BY substr(created_at,1,10)").all() : Promise.resolve({ results: [] })
    ];
    const [users, posts, marketplace, ads, guestAds, dailyUsers, dailyPosts, dailyMarketplace, dailyAds] = await Promise.all(queries);
    const mapRows = result => new Map((result.results || []).map(row => [row.date, Number(row.total || 0)]));
    const userMap = mapRows(dailyUsers), postMap = mapRows(dailyPosts), marketMap = mapRows(dailyMarketplace), adMap = mapRows(dailyAds);
    const daily = [];
    const today = new Date();
    for (let offset = 29; offset >= 0; offset--) {
      const day = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset)).toISOString().slice(0, 10);
      daily.push({ date: day, users: userMap.get(day) || 0, posts: postMap.get(day) || 0, marketplace: marketMap.get(day) || 0, ads: adMap.get(day) || 0 });
    }
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayRow = daily.find(row => row.date === todayKey) || { users: 0, posts: 0, marketplace: 0, ads: 0 };
    return json({
      totals: {
        users: Number(users?.total || 0),
        posts: Number(posts?.total || 0),
        marketplace: Number(marketplace?.total || 0),
        marketplace_active: Number(marketplace?.active || 0),
        ads: Number(ads?.total || 0) + Number(guestAds?.total || 0),
        ads_active: Number(ads?.active || 0)
      },
      today: todayRow,
      daily
    });
  } catch (error) {
    console.error("Savējie admin statistics error:", error);
    return json({ error: "Neizdevās ielādēt platformas statistiku." }, 500);
  }
}
