import { currentUser } from "./_auth.js";
import { sendPushToUser } from "./_push.js";
import { storageAllowance, formatBytes } from "./_premium.js";
import { validateVideoDuration } from "./_media.js";
async function ensureMarketplaceLink(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS marketplace_listings(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,title TEXT NOT NULL,description TEXT NOT NULL,category TEXT NOT NULL,price REAL,price_type TEXT NOT NULL DEFAULT 'fixed',condition TEXT NOT NULL,brand TEXT NOT NULL DEFAULT '',location TEXT NOT NULL DEFAULT '',delivery TEXT NOT NULL DEFAULT 'agreement',phone TEXT NOT NULL DEFAULT '',media_keys TEXT NOT NULL DEFAULT '[]',created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),expires_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','sold','removed')))`).run();
 try{await db.prepare("ALTER TABLE marketplace_listings ADD COLUMN phone TEXT NOT NULL DEFAULT ''").run()}catch(e){}
 try{await db.prepare("ALTER TABLE posts ADD COLUMN marketplace_listing_id TEXT").run()}catch(e){}
 await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS posts_marketplace_listing_unique ON posts(marketplace_listing_id) WHERE marketplace_listing_id IS NOT NULL").run()
}
async function ensureBirthdayGiftFields(db){
 for(const [column,definition] of [["gift_image_url","TEXT"],["gift_name","TEXT"],["gift_category","TEXT"],["gift_recipient_name","TEXT"],["gift_message","TEXT"]]){
  try{await db.prepare("ALTER TABLE posts ADD COLUMN "+column+" "+definition).run()}catch(e){if(!/duplicate column|already exists/i.test(String(e)))throw e}
 }
}
async function ensureSpecialPostFields(db){
 for(const [column,definition] of [["world_location","TEXT NOT NULL DEFAULT ''"],["world_category","TEXT NOT NULL DEFAULT ''"]]){try{await db.prepare("ALTER TABLE posts ADD COLUMN "+column+" "+definition).run()}catch(e){if(!/duplicate column|already exists/i.test(String(e)))throw e}}
 for(const [column,definition] of [["post_type","TEXT NOT NULL DEFAULT 'standard'"],["visibility","TEXT NOT NULL DEFAULT 'public'"],["recipient_id","TEXT"],["expires_at","TEXT"]]){
  try{await db.prepare("ALTER TABLE posts ADD COLUMN "+column+" "+definition).run()}catch(e){if(!/duplicate column|already exists/i.test(String(e)))throw e}
 }
 await db.prepare("CREATE INDEX IF NOT EXISTS posts_special_expiry_idx ON posts(expires_at)").run();
 // Existing approved feed posts receive a one-time 24-hour deadline measured from their original publication time.
 await db.prepare("UPDATE posts SET expires_at=strftime('%Y-%m-%dT%H:%M:%fZ',created_at,'+24 hours') WHERE expires_at IS NULL AND marketplace_listing_id IS NULL AND COALESCE(moderation_status,'approved')='approved'").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS posts_recipient_idx ON posts(recipient_id,created_at DESC)").run();
}
async function ensurePostViews(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS post_views (post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), PRIMARY KEY(post_id,user_id))").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS post_views_post_idx ON post_views(post_id,viewed_at DESC)").run();
}
async function ensureModeration(db){
 try{await db.prepare("ALTER TABLE posts ADD COLUMN moderation_status TEXT NOT NULL DEFAULT 'approved'").run()}catch(e){}
 await db.prepare("CREATE INDEX IF NOT EXISTS posts_moderation_status_idx ON posts(moderation_status,created_at DESC)").run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS post_moderation_reviews(
  id TEXT PRIMARY KEY,post_id TEXT NOT NULL UNIQUE,user_id TEXT NOT NULL,confidence REAL NOT NULL,
  reason TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',
  decision TEXT,reviewed_by TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),reviewed_at TEXT
 )`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS post_moderation_pending_idx ON post_moderation_reviews(status,created_at DESC)").run();
}

function bytesToBase64(buffer){
 const bytes=new Uint8Array(buffer);let binary="";
 for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return btoa(binary);
}
async function classifyCommercialContent(env,body,media,moderationFiles){
 if(!env.AI)throw new Error("AI_BINDING_MISSING");
 let images=[];
 if(moderationFiles.length){
  images=await Promise.all(moderationFiles.slice(0,3).map(async file=>{
   if(!file.type.startsWith("image/")||file.size>1024*1024)throw new Error("INVALID_MODERATION_IMAGE");
   return "data:"+file.type+";base64,"+bytesToBase64(await file.arrayBuffer());
  }));
 }else if(media?.type?.startsWith("image/")){
  images=["data:"+media.type+";base64,"+bytesToBase64(await media.arrayBuffer())];
 }else if(media?.type?.startsWith("video/")){
  throw new Error("VIDEO_FRAME_MISSING");
 }
 const state="Analyze this Savējie social-network post for commercial advertising intent. Text: "+(body||"[No caption text]")+
  ". Distinguish genuine personal sharing, reviews, conversations, news, hobbies and ordinary mentions from content primarily intended to promote a business, product, service, sale, discount, booking, paid offer, customer acquisition or commercial website. A business name or product mention alone is NOT enough. Only answer yes when the overall post is clearly promotional.";
 const result=await env.AI.run("@cf/cloudflare/clef-flash",{
  model:"clef-flash",
  state,
  ...(images.length?{images}:{}),
  questions:{
   commercial_ad:{
    type:"noul",
    instructions:"Is this post primarily a commercial advertisement or sales promotion rather than ordinary personal/social content? Consider the text and all supplied images together. Answer yes only when clear promotional intent is present."
   }
  }
 });
 const answer=result?.answers?.commercial_ad?.noul??result?.result?.answers?.commercial_ad?.noul;
 const probability=typeof answer==="number"?answer:Number(answer?.probability??answer?.score??answer);
 if(!Number.isFinite(probability))throw new Error("AI_RESPONSE_INVALID");
 return Math.max(0,Math.min(1,probability));
}

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
const images={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};
const videos={"video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov"};
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 await ensureMarketplaceLink(env.DB);
 await ensureBirthdayGiftFields(env.DB);
 await ensureModeration(env.DB);
 await ensureSpecialPostFields(env.DB);
 await ensurePostViews(env.DB);
 if(request.method==="GET"){
  const url=new URL(request.url);
  const profileUserId=(url.searchParams.get("userId")||"").trim();
  const requestedPostId=(url.searchParams.get("postId")||"").trim();
  if(profileUserId&&!await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(profileUserId).first())return json({error:"Lietotājs nav atrasts."},404);
  const targetId=profileUserId||null;
  const result=await env.DB.prepare("SELECT p.id,p.body,p.media_key,p.media_type,p.gift_image_url,p.gift_name,p.gift_category,p.gift_recipient_name,p.gift_message,p.post_type,p.visibility,p.recipient_id,p.expires_at,p.marketplace_listing_id,p.moderation_status,p.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status,ml.title AS marketplace_title,ml.description AS marketplace_description,ml.category AS marketplace_category,ml.price AS marketplace_price,ml.price_type AS marketplace_price_type,ml.status AS marketplace_status,ml.media_keys AS marketplace_media_keys,(SELECT COUNT(*) FROM post_likes l WHERE l.post_id=p.id) AS likes,(SELECT COUNT(*) FROM post_likes l WHERE l.post_id=p.id AND l.user_id=?) AS liked,(SELECT COUNT(*) FROM post_comments c WHERE c.post_id=p.id) AS comments,(SELECT COUNT(*) FROM post_views v WHERE v.post_id=p.id) AS view_count FROM posts p JOIN users u ON u.id=p.user_id LEFT JOIN marketplace_listings ml ON ml.id=p.marketplace_listing_id AND ml.expires_at>? WHERE ((? IS NULL AND (COALESCE(p.visibility,'public')='public' OR p.user_id=? OR p.recipient_id=?)) OR (? IS NOT NULL AND ((p.user_id=? AND (COALESCE(p.visibility,'public')='public' OR p.user_id=? OR p.recipient_id=?)) OR (p.recipient_id=? AND (p.user_id=? OR p.recipient_id=?))))) AND (p.expires_at IS NULL OR p.expires_at>?) AND COALESCE(p.moderation_status,'approved')='approved' AND (p.marketplace_listing_id IS NULL OR ml.id IS NOT NULL) AND (? IS NULL OR p.id=?) ORDER BY p.created_at DESC LIMIT 50").bind(user.id,new Date().toISOString(),targetId,user.id,user.id,targetId,targetId,user.id,user.id,targetId,user.id,user.id,new Date().toISOString(),requestedPostId||null,requestedPostId||null).all();
  const reactionRows=await env.DB.prepare("SELECT r.post_id,r.reaction_key,COUNT(*) AS total,SUM(CASE WHEN r.user_id=? THEN 1 ELSE 0 END) AS mine FROM post_reactions r JOIN posts p ON p.id=r.post_id WHERE (? IS NULL OR p.user_id=?) AND p.id IN (SELECT id FROM posts WHERE (? IS NULL OR user_id=?) ORDER BY created_at DESC LIMIT 50) GROUP BY r.post_id,r.reaction_key").bind(user.id,targetId,targetId,targetId,targetId).all();
  const reactionMap={};for(const r of reactionRows.results||[]){(reactionMap[r.post_id]||=[]).push({key:r.reaction_key,count:r.total,mine:!!r.mine})}
  const posts=(result.results||[]).map(p=>{let keys=[];try{keys=JSON.parse(p.marketplace_media_keys||"[]")}catch{}return {...p,marketplace_image_url:p.marketplace_listing_id&&keys.length?"/api/marketplace-media/"+p.marketplace_listing_id+"?image=0":null,marketplace_media_keys:undefined,reactions:reactionMap[p.id]||[],media_url:p.media_key?"/api/post-media/"+p.id:null}});
  const stats=await env.DB.prepare("SELECT (SELECT COUNT(*) FROM posts WHERE user_id=? AND COALESCE(moderation_status,'approved')='approved') AS posts,(SELECT COUNT(*) FROM friend_requests WHERE status='accepted' AND (sender_id=? OR recipient_id=?)) AS friends,(SELECT COUNT(*) FROM conversation_members cm JOIN conversations c ON c.id=cm.conversation_id WHERE cm.user_id=? AND c.is_group=1) AS groups").bind(targetId||user.id,targetId||user.id,targetId||user.id,targetId||user.id).first();
  return json({posts,stats:stats||{posts:0,friends:0,groups:0}});
 }
 if(request.method==="POST"){
  let body="",file=null,moderationFiles=[],postType='standard',visibility='public',recipientId=null,worldLocation='',worldCategory='';
  const type=request.headers.get("content-type")||"";
  if(type.includes("multipart/form-data")){
   let form;try{form=await request.formData()}catch{return json({error:"Neizdevās nolasīt ierakstu."},400)}
   body=String(form.get("body")||"").trim();file=form.get("media");
   if(file&&typeof file.arrayBuffer!=="function")file=null;
   moderationFiles=form.getAll("moderation_images").filter(item=>item&&typeof item.arrayBuffer==="function"&&item.size>0);
   postType=String(form.get('post_type')||'standard');visibility=String(form.get('visibility')||'public');recipientId=String(form.get('recipient_id')||'').trim()||null;worldLocation=String(form.get('world_location')||'').trim();worldCategory=String(form.get('world_category')||'').trim();
  }else{let data;try{data=await request.json()}catch{return json({error:"Nepareizi ievadīti dati."},400)}body=String(data.body||"").trim();postType=String(data.post_type||'standard');visibility=String(data.visibility||'public');recipientId=String(data.recipient_id||'').trim()||null;worldLocation=String(data.world_location||'').trim();worldCategory=String(data.world_category||'').trim()}
  if(!body&&!file)return json({error:"Pievieno tekstu vai foto/video."},400);
  if(!['standard','daily_answer','greeting','world_window'].includes(postType))return json({error:"Nepareizs ieraksta veids."},400);
  if(postType==='standard'&&(visibility!=='public'||recipientId))return json({error:"Nepareizi ieraksta redzamības iestatījumi."},400);
  if(postType==='world_window'&&(visibility!=='public'||recipientId||!file||!['Fotoattēls','Video','Vieta','Ikdiena','Tradīcijas'].includes(worldCategory)||worldLocation.length>100))return json({error:"Pievieno foto vai video, izvēlies kategoriju un pārbaudi vietas nosaukumu."},400);
  if(postType!=='standard'){
   if(visibility!=='public'&&visibility!=='friend')return json({error:"Izvēlies, kurš redzēs šo ierakstu."},400);
   if(postType==='daily_answer'&&(visibility!=='public'||recipientId))return json({error:"Dienas jautājuma atbilde tiek publicēta kopējā plūsmā."},400);
   if(postType==='greeting'&&visibility==='friend'){
    if(!recipientId||recipientId===user.id)return json({error:"Izvēlies draugu, kuram nosūtīt sveicienu."},400);
    const accepted=await env.DB.prepare("SELECT 1 AS yes FROM friend_requests WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?)) LIMIT 1").bind(user.id,recipientId,recipientId,user.id).first();
    if(!accepted)return json({error:"Sveicienu privāti var nosūtīt tikai apstiprinātam draugam."},403);
   }else recipientId=null;
  }

  if(body.length>2000)return json({error:"Ieraksts nedrīkst pārsniegt 2000 rakstzīmes."},400);
  if(file&&String(file.type||"").startsWith("video/")){const durationCheck=await validateVideoDuration(file,60);if(!durationCheck.ok)return json({error:durationCheck.error},400)}
  let commercialProbability=0;
  try{
   commercialProbability=await classifyCommercialContent(env,body,file,moderationFiles);
  }catch(error){
   console.error("Savējie content safety check failed:",String(error));
   const message=String(error).includes("AI_BINDING_MISSING")?"Automātiskā satura pārbaude vēl nav pieslēgta. Ieraksts netika publicēts.":String(error).includes("VIDEO_FRAME_MISSING")?"Neizdevās sagatavot video drošības pārbaudei. Lūdzu, mēģini vēlreiz.":"Automātiskā satura pārbaude pašlaik nav pieejama. Ieraksts netika publicēts; mēģini vēlāk.";
   return json({error:message,code:"CONTENT_CHECK_UNAVAILABLE"},503);
  }
  if(commercialProbability>=0.82){
   return json({error:"Savējie AI atpazina skaidras komerciālas reklāmas pazīmes. Šādam saturam izmanto sadaļu “Reklāmas” un izvēlies atbilstošu plānu.",code:"COMMERCIAL_CONTENT_DETECTED",confidence:commercialProbability},422);
  }
  const needsAdminReview=commercialProbability>=0.45;
  let key=null,mediaType=null;
  if(file){
   if(!env.MEDIA)return json({error:"Failu krātuve nav pieslēgta."},503);
   const ext=images[file.type]||videos[file.type];
   if(!ext)return json({error:"Šo foto vai video formātu nevar pievienot."},400);
   const isVideo=!!videos[file.type];
   if(file.size===0||file.size>(isVideo?50:12)*1024*1024)return json({error:"Izvēlētais fails ir tukšs vai pārāk liels."},400);
   const allowance=await storageAllowance(user.id,env);
   if(file.size>allowance.available)return json({error:`Krātuves limits sasniegts. Tavs ${allowance.plan} plāns ļauj izmantot vēl ${formatBytes(allowance.available)}. Apskati Premium plānus.`},413);
   const id=crypto.randomUUID();key="posts/"+user.id+"/"+id+"."+ext;mediaType=isVideo?"video":"image";
   await env.MEDIA.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type,cacheControl:"private, max-age=60"}});
  }
  const id=crypto.randomUUID();
  try{
   const specialExpiry=needsAdminReview?null:new Date(Date.now()+(postType==='world_window'?30:1)*24*60*60*1000).toISOString();
   await env.DB.prepare("INSERT INTO posts (id,user_id,body,media_key,media_type,moderation_status,post_type,visibility,recipient_id,expires_at,world_location,world_category) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,user.id,body,key,mediaType,needsAdminReview?"pending_review":"approved",postType,visibility,recipientId,specialExpiry,worldLocation,worldCategory).run();
   if(needsAdminReview){
    await env.DB.prepare("INSERT INTO post_moderation_reviews (id,post_id,user_id,confidence,reason) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),id,user.id,commercialProbability,"AI konstatēja iespējamas komerciālas reklāmas pazīmes, bet pārliecība nav pietiekama automātiskam lēmumam.").run();
    return json({review_pending:true,confidence:commercialProbability,message:"Ieraksts nosūtīts administratoram papildu pārbaudei. Tas kļūs redzams plūsmā pēc izvērtēšanas."},202);
   }
  }catch(error){await env.DB.prepare("DELETE FROM posts WHERE id=?").bind(id).run().catch(()=>{});if(key)await env.MEDIA.delete(key);throw error}
  const post=await env.DB.prepare("SELECT p.id,p.body,p.media_key,p.media_type,p.post_type,p.visibility,p.recipient_id,p.expires_at,p.world_location,p.world_category,p.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url FROM posts p JOIN users u ON u.id=p.user_id WHERE p.id=?").bind(id).first();
  if(post?.post_type==="world_window"&&post.visibility==="public"){
   const audience=await env.DB.prepare("SELECT id FROM users WHERE id<>?").bind(user.id).all();
   for(const recipient of audience.results||[]){await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type,post_id) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),recipient.id,user.id,"world_window_post",post.id).run().catch(()=>{});}
  }
  if(post?.post_type==="standard"&&post.visibility==="public"){
   const friends=await env.DB.prepare("SELECT CASE WHEN sender_id=? THEN recipient_id ELSE sender_id END AS user_id FROM friend_requests WHERE status='accepted' AND (sender_id=? OR recipient_id=?)").bind(user.id,user.id,user.id).all();
   if(friends.results?.length){
    await env.DB.batch(friends.results.map(friend=>env.DB.prepare("INSERT INTO notifications(id,recipient_id,actor_id,type,post_id) VALUES(?,?,?,'friend_post',?)").bind(crypto.randomUUID(),friend.user_id,user.id,id)));
    const preview=body?body.slice(0,110):(mediaType==="video"?"Publicēts jauns video.":"Publicēts jauns fotoattēls.");
    await Promise.all(friends.results.map(friend=>sendPushToUser(env,friend.user_id,{title:(user.display_name||"Tavs draugs")+" publicēja jaunu ierakstu",body:preview,url:"/?push=feed&post="+encodeURIComponent(id),tag:"savejie-friend-post-"+id})));
   }
  }
  return json({post:{...post,media_url:key?"/api/post-media/"+id:null}},201);
 }
 return json({error:"Nepareiza pieprasījuma metode."},405);
}