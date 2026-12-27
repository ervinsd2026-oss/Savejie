import { currentUser, isAdminUser } from "../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function ensure(db){
 try{await db.prepare("ALTER TABLE posts ADD COLUMN moderation_status TEXT NOT NULL DEFAULT 'approved'").run()}catch(e){}
 await db.prepare(`CREATE TABLE IF NOT EXISTS post_moderation_reviews(
  id TEXT PRIMARY KEY,post_id TEXT NOT NULL UNIQUE,user_id TEXT NOT NULL,confidence REAL NOT NULL,
  reason TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',
  decision TEXT,reviewed_by TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),reviewed_at TEXT
 )`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS post_moderation_pending_idx ON post_moderation_reviews(status,created_at DESC)").run();
}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 if(!isAdminUser(user))return json({error:"Šī sadaļa pieejama tikai administratoram."},403);
 try{
  await ensure(env.DB);
  if(request.method==="GET"){
   const rows=await env.DB.prepare("SELECT r.id AS review_id,r.post_id,r.confidence,r.reason,r.created_at AS submitted_at,p.body,p.media_type,p.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_moderation_reviews r JOIN posts p ON p.id=r.post_id JOIN users u ON u.id=r.user_id WHERE r.status='pending' AND p.moderation_status='pending_review' ORDER BY r.created_at ASC LIMIT 100").all();
   return json({reviews:(rows.results||[]).map(row=>({...row,media_url:row.media_type?"/api/post-media/"+row.post_id:null}))});
  }
  if(request.method==="POST"){
   const data=await request.json().catch(()=>null);
   const id=String(data?.postId||"");
   const decision=String(data?.decision||"");
   if(!id||!["approve","reject"].includes(decision))return json({error:"Izvēlies derīgu pārbaudes lēmumu."},400);
   const review=await env.DB.prepare("SELECT r.id,r.post_id,p.media_key,p.moderation_status FROM post_moderation_reviews r JOIN posts p ON p.id=r.post_id WHERE r.post_id=? AND r.status='pending'").bind(id).first();
   if(!review||review.moderation_status!=="pending_review")return json({error:"Šis ieraksts jau ir pārbaudīts vai vairs nav pieejams."},404);
   const status=decision==="approve"?"approved":"rejected";
   await env.DB.batch([
    env.DB.prepare("UPDATE posts SET moderation_status=?,expires_at=CASE WHEN post_type IN ('daily_answer','greeting') AND ?='approved' THEN strftime('%Y-%m-%dT%H:%M:%fZ','now','+24 hours') ELSE expires_at END WHERE id=? AND moderation_status='pending_review'").bind(status,status,id),
    env.DB.prepare("UPDATE post_moderation_reviews SET status=?,decision=?,reviewed_by=?,reviewed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE post_id=? AND status='pending'").bind(decision==="approve"?"approved":"rejected",decision,user.id,id)
   ]);
   if(decision==="reject"&&review.media_key&&env.MEDIA){
    await env.MEDIA.delete(review.media_key);
    await env.DB.prepare("UPDATE posts SET media_key=NULL,media_type=NULL WHERE id=?").bind(id).run();
   }
   return json({success:true,postId:id,decision});
  }
  return json({error:"Nepareiza pieprasījuma metode."},405);
 }catch(error){console.error("admin moderation API:",error);return json({error:"Neizdevās apstrādāt administratīvo pārbaudi."},500)}
}