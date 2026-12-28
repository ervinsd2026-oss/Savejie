import { currentUser } from "./_auth.js";
import { ensureMessageExpiry, purgeExpiredMessages } from "./_retention.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function blocked(db,a,b){return !!(await db.prepare("SELECT 1 FROM message_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?) LIMIT 1").bind(a,b,b,a).first())}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 try{
  await ensureMessageExpiry(env.DB);
  await purgeExpiredMessages(env);
  if(request.method==="GET"){
   const url=new URL(request.url),q=(url.searchParams.get("q")||"").trim().slice(0,60);
   if(q){
    const people=await env.DB.prepare("SELECT u.id,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status,u.subscription_ends_at FROM users u WHERE u.id<>? AND (u.username LIKE ? OR u.display_name LIKE ?) AND NOT EXISTS(SELECT 1 FROM message_blocks b WHERE (b.blocker_id=u.id AND b.blocked_id=?) OR (b.blocker_id=? AND b.blocked_id=u.id)) ORDER BY u.display_name LIMIT 12").bind(me.id,"%"+q+"%","%"+q+"%",me.id,me.id).all();
    return json({people:people.results||[]});
   }
   const rows=await env.DB.prepare(`SELECT c.id AS conversation_id,u.id AS user_id,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status,u.subscription_ends_at,
    (SELECT m.body FROM messages m WHERE m.conversation_id=c.id AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?) ORDER BY m.created_at DESC LIMIT 1) AS last_message,
    (SELECT m.media_key FROM messages m WHERE m.conversation_id=c.id AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?) ORDER BY m.created_at DESC LIMIT 1) AS last_media,
    (SELECT m.created_at FROM messages m WHERE m.conversation_id=c.id AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?) ORDER BY m.created_at DESC LIMIT 1) AS last_at,
    (SELECT m.sender_id FROM messages m WHERE m.conversation_id=c.id AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?) ORDER BY m.created_at DESC LIMIT 1) AS last_sender_id,
    (SELECT u2.display_name FROM messages m JOIN users u2 ON u2.id=m.sender_id WHERE m.conversation_id=c.id AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?) ORDER BY m.created_at DESC LIMIT 1) AS last_sender_name,
    (SELECT COUNT(*) FROM messages m WHERE m.conversation_id=c.id AND m.sender_id<>? AND NOT EXISTS(SELECT 1 FROM message_reads r WHERE r.message_id=m.id AND r.user_id=?) AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?)) AS unread,
    EXISTS(SELECT 1 FROM message_blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?)) AS blocked
    FROM conversation_members mine JOIN conversations c ON c.id=mine.conversation_id
    JOIN conversation_members other ON other.conversation_id=c.id AND other.user_id<>?
    JOIN users u ON u.id=other.user_id
    WHERE mine.user_id=? AND c.is_group=0
    ORDER BY COALESCE(last_at,c.created_at) DESC LIMIT 100`).bind(me.id,me.id,me.id,me.id,me.id,me.id,me.id,me.id,me.id,me.id,me.id,me.id).all();
   return json({conversations:rows.results||[]});
  }
  if(request.method==="POST"){
   const body=await request.json().catch(()=>({})),recipientId=String(body.recipientId||"");
   if(!recipientId||recipientId===me.id)return json({error:"Izvēlies citu Savējie lietotāju."},400);
   const recipient=await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(recipientId).first();
   if(!recipient)return json({error:"Šāds lietotājs nav atrasts."},404);
   if(await blocked(env.DB,me.id,recipientId))return json({error:"Šim lietotājam ziņu nosūtīt nevar."},403);
   let existing=await env.DB.prepare("SELECT c.id FROM conversations c JOIN conversation_members a ON a.conversation_id=c.id AND a.user_id=? JOIN conversation_members b ON b.conversation_id=c.id AND b.user_id=? WHERE c.is_group=0 AND (SELECT COUNT(*) FROM conversation_members x WHERE x.conversation_id=c.id)=2 LIMIT 1").bind(me.id,recipientId).first();
   if(existing)return json({conversationId:existing.id,created:false});
   const id=crypto.randomUUID();
   await env.DB.batch([
    env.DB.prepare("INSERT INTO conversations (id,title,is_group,created_by) VALUES (?,NULL,0,?)").bind(id,me.id),
    env.DB.prepare("INSERT INTO conversation_members (conversation_id,user_id) VALUES (?,?)").bind(id,me.id),
    env.DB.prepare("INSERT INTO conversation_members (conversation_id,user_id) VALUES (?,?)").bind(id,recipientId)
   ]);
   return json({conversationId:id,created:true},201);
  }
  return json({error:"Nepareiza pieprasījuma metode."},405);
 }catch(e){console.error("messages API",e);return json({error:"Neizdevās ielādēt ziņas. Mēģini vēlreiz."},500)}
}
