export const AD_PLANS = {
  silver: { days: 7, price_cents: 599, name: "SILVER" },
  gold: { days: 15, price_cents: 999, name: "GOLD" },
  platinum: { days: 30, price_cents: 1799, name: "PLATINUM" }
};

export async function ensureAds(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS ads (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    duration_days INTEGER NOT NULL CHECK(duration_days IN (7,15,30)),
    price_cents INTEGER NOT NULL,
    business TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    website TEXT NOT NULL DEFAULT '',
    contact TEXT NOT NULL DEFAULT '',
    cta TEXT NOT NULL DEFAULT 'Uzzināt vairāk',
    media_key TEXT NOT NULL,
    media_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_payment' CHECK(status IN ('pending_payment','active','expired','cancelled')),
    payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','paid','refunded')),
    payment_reference TEXT,
    checkout_session_id TEXT,
    checkout_url TEXT,
    paid_at TEXT,
    expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await db.prepare("CREATE INDEX IF NOT EXISTS ads_status_expiry_idx ON ads(status,expires_at)").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS ads_user_created_idx ON ads(user_id,created_at DESC)").run();
  await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS ads_payment_reference_unique ON ads(payment_reference) WHERE payment_reference IS NOT NULL AND payment_reference<>''").run();
  const adColumns=await db.prepare("PRAGMA table_info(ads)").all();
  const adColumnNames=new Set((adColumns.results||[]).map(column=>column.name));
  if(!adColumnNames.has("checkout_session_id"))await db.prepare("ALTER TABLE ads ADD COLUMN checkout_session_id TEXT").run();
  if(!adColumnNames.has("checkout_url"))await db.prepare("ALTER TABLE ads ADD COLUMN checkout_url TEXT").run();
}

export async function expireAds(env) {
  const now = new Date().toISOString();
  await ensureGuestAds(env.DB);
  const rows = await env.DB.prepare("SELECT id,media_key FROM ads WHERE status='active' AND expires_at IS NOT NULL AND expires_at<=?").bind(now).all();
  const guestRows = await env.DB.prepare("SELECT id,media_key FROM guest_ads WHERE status='active' AND expires_at IS NOT NULL AND expires_at<=?").bind(now).all();
  for (const ad of rows.results || []) {
    if (env.MEDIA && ad.media_key) await env.MEDIA.delete(ad.media_key).catch(error => console.error("Expired ad media cleanup failed", ad.id, error));
  }
  if (rows.results?.length) await env.DB.prepare("UPDATE ads SET status='expired',media_key='' WHERE status='active' AND expires_at<=?").bind(now).run();
  for (const ad of guestRows.results || []) if(env.MEDIA&&ad.media_key) await env.MEDIA.delete(ad.media_key).catch(error=>console.error("Expired guest ad media cleanup failed",ad.id,error));
  if(guestRows.results?.length)await env.DB.prepare("UPDATE guest_ads SET status='expired',media_key='' WHERE status='active' AND expires_at<=?").bind(now).run();
  return (rows.results?.length||0)+(guestRows.results?.length||0);
}

export async function activatePaidAd(env, adId, paymentReference) {
  await ensureAds(env.DB);
  const ad = await env.DB.prepare("SELECT id,duration_days,status,payment_status FROM ads WHERE id=?").bind(adId).first();
  if (!ad) throw new Error("AD_NOT_FOUND");
  if (ad.payment_status === "paid" && ad.status === "active") return ad;
  if (ad.status !== "pending_payment" || ad.payment_status !== "unpaid") throw new Error("AD_NOT_PAYABLE");
  const paidAt = new Date();
  const expiresAt = new Date(paidAt.getTime() + Number(ad.duration_days) * 86400000).toISOString();
  await env.DB.prepare("UPDATE ads SET status='active',payment_status='paid',payment_reference=?,checkout_session_id=NULL,checkout_url=NULL,paid_at=?,expires_at=? WHERE id=? AND status='pending_payment' AND payment_status='unpaid'")
    .bind(String(paymentReference || "").slice(0,200),paidAt.toISOString(),expiresAt,adId).run();
  return { id: adId, status: "active", paid_at: paidAt.toISOString(), expires_at: expiresAt };
}


export async function ensureGuestAds(db) {
 await db.prepare(`CREATE TABLE IF NOT EXISTS guest_ads (
 id TEXT PRIMARY KEY,guest_email TEXT NOT NULL,plan_id TEXT NOT NULL,plan_name TEXT NOT NULL,
 duration_days INTEGER NOT NULL CHECK(duration_days IN (7,15,30)),price_cents INTEGER NOT NULL,
 business TEXT NOT NULL,title TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,
 website TEXT NOT NULL DEFAULT '',contact TEXT NOT NULL DEFAULT '',cta TEXT NOT NULL DEFAULT 'Uzzināt vairāk',
 media_key TEXT NOT NULL,media_type TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending_payment',
 payment_status TEXT NOT NULL DEFAULT 'unpaid',payment_reference TEXT,checkout_session_id TEXT,checkout_url TEXT,paid_at TEXT,expires_at TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS guest_ads_status_expiry_idx ON guest_ads(status,expires_at)").run();
 await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS guest_ads_payment_reference_unique ON guest_ads(payment_reference) WHERE payment_reference IS NOT NULL AND payment_reference<>''").run();
 const guestColumns=await db.prepare("PRAGMA table_info(guest_ads)").all();
 const guestColumnNames=new Set((guestColumns.results||[]).map(column=>column.name));
 if(!guestColumnNames.has("checkout_session_id"))await db.prepare("ALTER TABLE guest_ads ADD COLUMN checkout_session_id TEXT").run();
 if(!guestColumnNames.has("checkout_url"))await db.prepare("ALTER TABLE guest_ads ADD COLUMN checkout_url TEXT").run();
}
export async function activatePaidGuestAd(env,adId,paymentReference){
 await ensureGuestAds(env.DB);
 const ad=await env.DB.prepare("SELECT id,duration_days,status,payment_status FROM guest_ads WHERE id=?").bind(adId).first();
 if(!ad)throw new Error("GUEST_AD_NOT_FOUND");
 if(ad.payment_status==="paid"&&ad.status==="active")return ad;
 if(ad.status!=="pending_payment"||ad.payment_status!=="unpaid")throw new Error("AD_NOT_PAYABLE");
 const paidAt=new Date(),expiresAt=new Date(paidAt.getTime()+Number(ad.duration_days)*86400000).toISOString();
 await env.DB.prepare("UPDATE guest_ads SET status='active',payment_status='paid',payment_reference=?,checkout_session_id=NULL,checkout_url=NULL,paid_at=?,expires_at=? WHERE id=? AND status='pending_payment' AND payment_status='unpaid'").bind(String(paymentReference||"").slice(0,200),paidAt.toISOString(),expiresAt,adId).run();
 return {id:adId,status:"active",paid_at:paidAt.toISOString(),expires_at:expiresAt};
}
