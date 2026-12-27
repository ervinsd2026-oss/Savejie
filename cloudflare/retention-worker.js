async function ensureMessageExpiry(db) {
  const columns = await db.prepare("PRAGMA table_info(messages)").all();
  const names = new Set((columns.results || []).map(column => column.name));
  if (!names.has("expires_at")) await db.prepare("ALTER TABLE messages ADD COLUMN expires_at TEXT").run();
  await db.prepare("UPDATE messages SET expires_at=strftime('%Y-%m-%dT%H:%M:%fZ',created_at,'+24 hours') WHERE expires_at IS NULL").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS messages_expiry_idx ON messages(expires_at)").run();
}

async function ensureSpecialPostExpiry(db) {
  const columns = await db.prepare("PRAGMA table_info(posts)").all();
  const names = new Set((columns.results || []).map(column => column.name));
  for (const [column,definition] of [["post_type","TEXT NOT NULL DEFAULT 'standard'"],["visibility","TEXT NOT NULL DEFAULT 'public'"],["recipient_id","TEXT"],["expires_at","TEXT"],["marketplace_listing_id","TEXT"],["moderation_status","TEXT NOT NULL DEFAULT 'approved'"]]) {
    if (!names.has(column)) await db.prepare("ALTER TABLE posts ADD COLUMN "+column+" "+definition).run();
  }
  await db.prepare("CREATE INDEX IF NOT EXISTS posts_special_expiry_idx ON posts(expires_at)").run();
  await db.prepare("UPDATE posts SET expires_at=strftime('%Y-%m-%dT%H:%M:%fZ',created_at,'+24 hours') WHERE expires_at IS NULL AND marketplace_listing_id IS NULL AND COALESCE(moderation_status,'approved')='approved'").run();
}

async function ensureAds(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS ads (
    id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL,plan_name TEXT NOT NULL,duration_days INTEGER NOT NULL CHECK(duration_days IN (7,15,30)),
    price_cents INTEGER NOT NULL,business TEXT NOT NULL,title TEXT NOT NULL,category TEXT NOT NULL,
    description TEXT NOT NULL,website TEXT NOT NULL DEFAULT '',contact TEXT NOT NULL DEFAULT '',
    cta TEXT NOT NULL DEFAULT 'Uzzināt vairāk',media_key TEXT NOT NULL,media_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_payment' CHECK(status IN ('pending_payment','active','expired','cancelled')),
    payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','paid','refunded')),
    payment_reference TEXT,paid_at TEXT,expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await db.prepare("CREATE INDEX IF NOT EXISTS ads_status_expiry_idx ON ads(status,expires_at)").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS ads_user_created_idx ON ads(user_id,created_at DESC)").run();
  await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS ads_payment_reference_unique ON ads(payment_reference) WHERE payment_reference IS NOT NULL AND payment_reference<>''").run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS guest_ads (
    id TEXT PRIMARY KEY,guest_email TEXT NOT NULL,plan_id TEXT NOT NULL,plan_name TEXT NOT NULL,
    duration_days INTEGER NOT NULL CHECK(duration_days IN (7,15,30)),price_cents INTEGER NOT NULL,
    business TEXT NOT NULL,title TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,
    website TEXT NOT NULL DEFAULT '',contact TEXT NOT NULL DEFAULT '',cta TEXT NOT NULL DEFAULT 'Uzzināt vairāk',
    media_key TEXT NOT NULL,media_type TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending_payment',
    payment_status TEXT NOT NULL DEFAULT 'unpaid',payment_reference TEXT,paid_at TEXT,expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await db.prepare("CREATE INDEX IF NOT EXISTS guest_ads_status_expiry_idx ON guest_ads(status,expires_at)").run();
  await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS guest_ads_payment_reference_unique ON guest_ads(payment_reference) WHERE payment_reference IS NOT NULL AND payment_reference<>''").run();
}

async function cleanup(env) {
  const now = new Date().toISOString();
  await ensureMessageExpiry(env.DB);
  await ensureSpecialPostExpiry(env.DB);
  await ensureAds(env.DB);

  const expiringPosts = await env.DB.prepare("SELECT id,media_key FROM posts WHERE marketplace_listing_id IS NULL AND expires_at IS NOT NULL AND expires_at<=? ORDER BY expires_at LIMIT 1000").bind(now).all();
  for (const post of expiringPosts.results || []) if (post.media_key) await env.MEDIA.delete(post.media_key).catch(error => console.error("expired post media cleanup", post.id, error));
  for (const post of expiringPosts.results || []) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM notifications WHERE post_id=?").bind(post.id),
      env.DB.prepare("DELETE FROM post_comment_replies WHERE post_id=?").bind(post.id),
      env.DB.prepare("DELETE FROM post_comments WHERE post_id=?").bind(post.id),
      env.DB.prepare("DELETE FROM post_likes WHERE post_id=?").bind(post.id),
      env.DB.prepare("DELETE FROM post_reactions WHERE post_id=?").bind(post.id),
      env.DB.prepare("DELETE FROM post_views WHERE post_id=?").bind(post.id),
      env.DB.prepare("DELETE FROM posts WHERE id=? AND expires_at<=?").bind(post.id,now)
    ]);
  }

  const stories = await env.DB.prepare("SELECT id,media_key FROM stories WHERE expires_at<=?").bind(now).all();
  for (const story of stories.results || []) if (story.media_key) await env.MEDIA.delete(story.media_key).catch(error => console.error("story media cleanup", story.id, error));
  if (stories.results?.length) await env.DB.prepare("DELETE FROM stories WHERE expires_at<=?").bind(now).run();

  const messages = await env.DB.prepare("SELECT id,media_key FROM messages WHERE expires_at<=? ORDER BY expires_at LIMIT 1000").bind(now).all();
  for (const message of messages.results || []) if (message.media_key) await env.MEDIA.delete(message.media_key).catch(error => console.error("message media cleanup", message.id, error));
  if (messages.results?.length) await env.DB.batch(messages.results.map(message => env.DB.prepare("DELETE FROM messages WHERE id=? AND expires_at<=?").bind(message.id,now)));

  const listings = await env.DB.prepare("SELECT id,media_keys FROM marketplace_listings WHERE expires_at<=? OR status='removed'").bind(now).all();
  for (const listing of listings.results || []) {
    let keys=[];try{keys=JSON.parse(listing.media_keys||"[]")}catch{}
    for (const key of keys) await env.MEDIA.delete(key).catch(error => console.error("marketplace media cleanup", listing.id, error));
  }
  if (listings.results?.length) {
    await env.DB.prepare("DELETE FROM posts WHERE marketplace_listing_id IN (SELECT id FROM marketplace_listings WHERE expires_at<=? OR status='removed')").bind(now).run();
    await env.DB.prepare("DELETE FROM marketplace_listings WHERE expires_at<=? OR status='removed'").bind(now).run();
  }

  const guestAds=await env.DB.prepare("SELECT id,media_key FROM guest_ads WHERE status='active' AND payment_status='paid' AND expires_at IS NOT NULL AND expires_at<=?").bind(now).all();
  for(const ad of guestAds.results||[])if(ad.media_key)await env.MEDIA.delete(ad.media_key).catch(error=>console.error("guest ad media cleanup",ad.id,error));
  if(guestAds.results?.length)await env.DB.prepare("UPDATE guest_ads SET status='expired',media_key='' WHERE status='active' AND expires_at<=?").bind(now).run();
    const ads = await env.DB.prepare("SELECT id,media_key FROM ads WHERE status='active' AND payment_status='paid' AND expires_at IS NOT NULL AND expires_at<=?").bind(now).all();
  for (const ad of ads.results || []) if (ad.media_key) await env.MEDIA.delete(ad.media_key).catch(error => console.error("ad media cleanup", ad.id, error));
  if (ads.results?.length) await env.DB.prepare("UPDATE ads SET status='expired',media_key='' WHERE status='active' AND expires_at<=?").bind(now).run();

  console.log("Savējie retention cleanup", { specialPosts: expiringPosts.results?.length||0, stories: stories.results?.length||0, messages: messages.results?.length||0, listings: listings.results?.length||0, ads: ads.results?.length||0 });
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(cleanup(env));
  },
  async fetch() {
    return new Response("Savējie retention worker is active.");
  }
};
