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

async function expireCommunityRecipes(env){
 const table=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='community_recipes'").first();
 if(!table)return 0;
 const columns=await env.DB.prepare("PRAGMA table_info(notifications)").all();
 const names=new Set((columns.results||[]).map(c=>c.name));
 if(!names.has("community_recipe_id"))await env.DB.prepare("ALTER TABLE notifications ADD COLUMN community_recipe_id TEXT").run();
 if(!names.has("context_text"))await env.DB.prepare("ALTER TABLE notifications ADD COLUMN context_text TEXT").run();
 const now=new Date().toISOString();
 const expired=await env.DB.prepare("SELECT id,user_id,title,image_key FROM community_recipes WHERE expires_at<=? ORDER BY expires_at LIMIT 1000").bind(now).all();
 for(const recipe of expired.results||[]){
  await env.DB.batch([
   env.DB.prepare("INSERT OR IGNORE INTO notifications(id,recipient_id,actor_id,type,community_recipe_id,context_text) VALUES(?,?,?,'community_recipe_expired',?,?)").bind("community-recipe-expired-"+recipe.id,recipe.user_id,recipe.user_id,recipe.id,recipe.title),
   env.DB.prepare("DELETE FROM community_recipes WHERE id=? AND expires_at<=?").bind(recipe.id,now)
  ]);
  if(recipe.image_key)await env.MEDIA.delete(recipe.image_key).catch(error=>console.error("expired community recipe image cleanup",recipe.id,error));
 }
 if(expired.results?.length)console.log("Savējie expired community recipes",expired.results.length);
 return expired.results?.length||0;
}


async function expireCommunityHandmade(env){
 const table=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='community_handmade_ideas'").first();
 if(!table)return 0;
 const now=new Date().toISOString();
 const expired=await env.DB.prepare("SELECT id,image_key FROM community_handmade_ideas WHERE expires_at<=? ORDER BY expires_at LIMIT 1000").bind(now).all();
 for(const idea of expired.results||[]){
  await env.DB.prepare("DELETE FROM community_handmade_ideas WHERE id=? AND expires_at<=?").bind(idea.id,now).run();
  if(idea.image_key)await env.MEDIA.delete(idea.image_key).catch(error=>console.error("expired handmade idea image cleanup",idea.id,error));
 }
 if(expired.results?.length)console.log("Savējie expired community handmade ideas",expired.results.length);
 return expired.results?.length||0;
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



const enc=new TextEncoder();
function b64u(bytes){let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function fromB64u(s){const raw=atob(s.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((s.length+3)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
async function hmac(key,data){const k=await crypto.subtle.importKey("raw",key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);return new Uint8Array(await crypto.subtle.sign("HMAC",k,data))}
async function hkdf(ikm,salt,info,length){const prk=await hmac(salt,ikm);let out=new Uint8Array(0),last=new Uint8Array(0),counter=1;while(out.length<length){last=await hmac(prk,new Uint8Array([...last,...info,counter++]));out=new Uint8Array([...out,...last])}return out.slice(0,length)}
async function vapidToken(endpoint,privateJwk){const aud=new URL(endpoint).origin;const header=b64u(enc.encode(JSON.stringify({typ:"JWT",alg:"ES256"})));const claims=b64u(enc.encode(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+43200,sub:"mailto:savejie.id@gmail.com"})));const input=header+"."+claims;const key=await crypto.subtle.importKey("jwk",{...JSON.parse(privateJwk),ext:true,key_ops:["sign"]},{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);const sig=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,enc.encode(input)));return input+"."+b64u(sig)}
async function encryptPush(subscription,payload){const ua=fromB64u(subscription.p256dh),auth=fromB64u(subscription.auth);const uaKey=await crypto.subtle.importKey("raw",ua,{name:"ECDH",namedCurve:"P-256"},false,[]);const pair=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);const as=new Uint8Array(await crypto.subtle.exportKey("raw",pair.publicKey));const shared=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:uaKey},pair.privateKey,256));const ikm=await hkdf(shared,auth,new Uint8Array([...enc.encode("WebPush: info\0"),...ua,...as]),32);const salt=crypto.getRandomValues(new Uint8Array(16));const cek=await hkdf(ikm,salt,enc.encode("Content-Encoding: aes128gcm\0"),16);const nonce=await hkdf(ikm,salt,enc.encode("Content-Encoding: nonce\0"),12);const plain=new Uint8Array([...enc.encode(JSON.stringify(payload)),2]);const aes=await crypto.subtle.importKey("raw",cek,{name:"AES-GCM"},false,["encrypt"]);const cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,tagLength:128},aes,plain));const header=new Uint8Array(21+as.length);header.set(salt,0);new DataView(header.buffer).setUint32(16,4096);header[20]=as.length;header.set(as,21);return new Uint8Array([...header,...cipher])}
async function sendWebPush(sub,payload,keys){const host=new URL(sub.endpoint).hostname.toLowerCase();if(!(host==="fcm.googleapis.com"||host==="push.services.mozilla.com"||host.endsWith(".push.services.mozilla.com")||host.endsWith(".push.apple.com")||host.endsWith(".notify.windows.com")))throw new Error("Untrusted push endpoint");const body=await encryptPush(sub,payload);const token=await vapidToken(sub.endpoint,keys.private_jwk);return fetch(sub.endpoint,{method:"POST",headers:{"Authorization":"vapid t="+token+", k="+keys.public_key,"TTL":"86400","Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream"},body})}
function rigaDate(date){return new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Riga",year:"numeric",month:"2-digit",day:"2-digit"}).format(date)}

async function sendQueuedNotificationPush(env){
 const keys=await env.DB.prepare("SELECT public_key,private_jwk FROM push_vapid_keys WHERE id='primary'").first();
 if(!keys)return;
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS push_delivery_log(notification_id TEXT NOT NULL,subscription_id TEXT NOT NULL,PRIMARY KEY(notification_id,subscription_id))").run();
 const devices=await env.DB.prepare("SELECT id,user_id,endpoint,p256dh,auth,created_at FROM push_subscriptions").all();
 for(const device of devices.results||[]){
  const rows=await env.DB.prepare("SELECT n.id,n.type,n.post_id,n.context_text,u.display_name AS actor_name FROM notifications n JOIN users u ON u.id=n.actor_id WHERE n.recipient_id=? AND n.created_at>=? AND n.type<>'birthday_reminder' AND NOT EXISTS(SELECT 1 FROM push_delivery_log l WHERE l.notification_id=n.id AND l.subscription_id=?) ORDER BY n.created_at LIMIT 100").bind(device.user_id,device.created_at,device.id).all();
  for(const n of rows.results||[]){
   const labels={message_received:"💬 Jauna ziņa",friend_request:"👥 Drauga uzaicinājums",friend_accepted:"💜 Uzaicinājums pieņemts",post_comment:"💬 Jauns komentārs",post_like:"❤️ Patīk tavam ierakstam",comment_reply:"↩️ Jauna atbilde",group_invite:"👥 Ielūgums grupā",group_join_request:"👥 Grupas pieprasījums",birthday_gift:"🎁 Dzimšanas dienas dāvana",community_recipe_expired:"🍽️ Receptes termiņš beidzies"};
   const actor=n.actor_name||"Kāds no Savējiem";const descriptions={message_received:"tev nosūtīja jaunu ziņu.",friend_request:"nosūtīja tev drauga uzaicinājumu.",friend_accepted:"pieņēma tavu drauga uzaicinājumu.",post_comment:"komentēja tavu ierakstu.",post_like:"atzīmēja tavu ierakstu ar Patīk.",comment_reply:"atbildēja uz tavu komentāru.",group_invite:"uzaicina tevi grupā.",group_join_request:"vēlas pievienoties tavai grupai.",birthday_gift:"nosūtīja tev virtuālu dāvanu.",community_recipe_expired:"receptes “"+(n.context_text||"")+"” publicēšanas termiņš ir beidzies."};const body=n.type==="community_recipe_expired"?(descriptions[n.type]||"Tavas receptes publicēšanas termiņš ir beidzies."):actor+" "+(descriptions[n.type]||"tev ir jauns paziņojums.");
   let url="/?push=notifications";
   if(n.type==="message_received")url="/?push=messages";
   else if(n.type==="friend_request"||n.type==="friend_accepted")url="/?push=friends";
   else if(n.type==="group_invite"||n.type==="group_join_request")url="/?push=groups";
   else if(n.post_id)url="/?push=feed&post="+encodeURIComponent(n.post_id);
   try{
    const res=await sendWebPush(device,{title:labels[n.type]||"Savējie",body,url,tag:"savejie-"+n.id},keys);
    if(res.ok||res.status===201||res.status===202)await env.DB.prepare("INSERT OR IGNORE INTO push_delivery_log(notification_id,subscription_id) VALUES(?,?)").bind(n.id,device.id).run();
    else if(res.status===404||res.status===410)await env.DB.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(device.id).run();
   }catch(error){console.error("Push delivery error",error)}
  }
 }
}
async function sendBirthdayPush(env){await env.DB.prepare("CREATE TABLE IF NOT EXISTS push_vapid_keys(id TEXT PRIMARY KEY,public_key TEXT NOT NULL,private_jwk TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();const keys=await env.DB.prepare("SELECT public_key,private_jwk FROM push_vapid_keys WHERE id='primary'").first();if(!keys)return;await env.DB.prepare("CREATE TABLE IF NOT EXISTS push_notification_log(recipient_id TEXT NOT NULL,friend_id TEXT NOT NULL,event_date TEXT NOT NULL,sent_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),PRIMARY KEY(recipient_id,friend_id,event_date))").run();const today=rigaDate(new Date());const tomorrowDate=new Date(today+"T12:00:00Z");tomorrowDate.setUTCDate(tomorrowDate.getUTCDate()+1);const tomorrow=rigaDate(tomorrowDate);const subs=await env.DB.prepare("SELECT DISTINCT user_id FROM push_subscriptions").all();for(const recipient of subs.results||[]){const friends=await env.DB.prepare("SELECT u.id,u.display_name,u.birthday FROM friend_requests fr JOIN users u ON u.id=CASE WHEN fr.sender_id=? THEN fr.recipient_id ELSE fr.sender_id END WHERE fr.status='accepted' AND (fr.sender_id=? OR fr.recipient_id=?) AND u.birthday IS NOT NULL").bind(recipient.user_id,recipient.user_id,recipient.user_id).all();for(const friend of friends.results||[]){const md=String(friend.birthday).slice(5);const eventDate=md===today.slice(5)?today:md===tomorrow.slice(5)?tomorrow:null;if(!eventDate)continue;const claimed=await env.DB.prepare("INSERT OR IGNORE INTO push_notification_log(recipient_id,friend_id,event_date) VALUES(?,?,?)").bind(recipient.user_id,friend.id,eventDate).run();if(!(claimed.meta?.changes>0))continue;const devices=await env.DB.prepare("SELECT id,endpoint,p256dh,auth FROM push_subscriptions WHERE user_id=?").bind(recipient.user_id).all();let delivered=0;for(const device of devices.results||[]){try{const res=await sendWebPush(device,{title:eventDate===today?"🎂 Šodien dzimšanas diena!":"🎉 Dzimšanas diena tuvojas!",body:eventDate===today?friend.display_name+" šodien svin dzimšanas dienu. Apsveic savu draugu!":"Rīt "+friend.display_name+" būs dzimšanas diena. Neaizmirsti apsveikt!",url:"/?birthday=1",tag:"birthday-"+friend.id+"-"+eventDate},keys);if(res.ok||res.status===201||res.status===202)delivered++;else if(res.status===404||res.status===410)await env.DB.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(device.id).run();else console.error("Web Push rejected",res.status,await res.text().catch(()=>""));}catch(error){console.error("Web Push send failed",error)}}if(!delivered)await env.DB.prepare("DELETE FROM push_notification_log WHERE recipient_id=? AND friend_id=? AND event_date=?").bind(recipient.user_id,friend.id,eventDate).run()}}}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil((async()=>{await Promise.allSettled([expireCommunityRecipes(env),expireCommunityHandmade(env)]);await Promise.allSettled([cleanup(env),sendBirthdayPush(env),sendQueuedNotificationPush(env)])})());
  },
  async fetch() {
    return new Response("Savējie retention worker is active.");
  }
};
