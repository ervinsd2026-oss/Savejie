import { currentUser } from "../_auth.js";
import { ensureMessageExpiry, purgeExpiredMessages } from "../_retention.js";
import { sendPushToUser } from "../_push.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function member(db,id,userId){return db.prepare("SELECT 1 FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(id,userId).first()}
function mediaType(key){if(!key)return null;if(/\/voice-[^/]+\.(webm|mp4)$/i.test(key))return "audio";if(/\.(webm|mp4)$/i.test(key))return "video";if(/\.(ogg|m4a|mp3|wav|aac|flac|3gp|3g2)$/i.test(key))return "audio";return "image"}
export async function onRequest({request,env,params}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const id=String(params.id||"");
  try{await env.DB.prepare("ALTER TABLE notifications ADD COLUMN conversation_id TEXT").run()}catch{}
 try{
  await ensureMessageExpiry(env.DB);
  await purgeExpiredMessages(env);
  if(!await member(env.DB,id,me.id))return json({error:"Šī saruna nav pieejama."},404);
  const conversation=await env.DB.prepare("SELECT c.id,c.title,c.is_group,c.created_by,gd.description,CASE WHEN gd.cover_key IS NOT NULL THEN '/api/group-media/'||c.id ELSE NULL END AS cover_url FROM conversations c LEFT JOIN group_details gd ON gd.group_id=c.id WHERE c.id=?").bind(id).first();
  if(!conversation)return json({error:"Saruna nav atrasta."},404);
  const isGroup=!!conversation.is_group;
  const other=isGroup?null:await env.DB.prepare("SELECT u.id,u.username,u.display_name,u.avatar_url FROM conversation_members cm JOIN users u ON u.id=cm.user_id WHERE cm.conversation_id=? AND cm.user_id<>? LIMIT 1").bind(id,me.id).first();
  if(!isGroup&&!other)return json({error:"Sarunas dalībnieks nav atrasts."},404);
  if(request.method==="GET"){
   await env.DB.prepare("INSERT OR IGNORE INTO message_reads(message_id,user_id) SELECT m.id,? FROM messages m WHERE m.conversation_id=? AND m.sender_id<>? AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?)").bind(me.id,id,me.id,me.id).run();
   const [list,typing,blocked,members]=await Promise.all([
    env.DB.prepare("SELECT m.id,m.body,m.media_key,m.created_at,m.expires_at,m.sender_id,u.display_name,u.username,u.avatar_url,EXISTS(SELECT 1 FROM message_reads r WHERE r.message_id=m.id AND r.user_id<>m.sender_id) AS is_read FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?) ORDER BY m.created_at DESC LIMIT 100").bind(id,me.id).all(),
    env.DB.prepare("SELECT u.id,u.display_name FROM message_typing t JOIN users u ON u.id=t.user_id WHERE t.conversation_id=? AND t.user_id<>? AND t.expires_at>?").bind(id,me.id,new Date().toISOString()).all(),
    isGroup?Promise.resolve(null):env.DB.prepare("SELECT 1 FROM message_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?) LIMIT 1").bind(me.id,other.id,other.id,me.id).first(),
    isGroup?env.DB.prepare("SELECT u.id,u.username,u.display_name,u.avatar_url FROM conversation_members cm JOIN users u ON u.id=cm.user_id WHERE cm.conversation_id=? ORDER BY cm.joined_at").bind(id).all():Promise.resolve({results:[]})
   ]);
   return json({conversation:{id,other,group:isGroup,title:conversation.title,created_by:conversation.created_by,members:members.results||[],blocked:!!blocked},messages:(list.results||[]).reverse().map(m=>({...m,media_url:m.media_key?"/api/messages/media/"+m.id:null,media_type:mediaType(m.media_key)})),typing:typing.results||[]});
  }
  if(request.method==="POST"){
   const type=request.headers.get("content-type")||"";
   let body={},file=null;
   if(type.includes("multipart/form-data")){const form=await request.formData();body={action:String(form.get("action")||"send"),body:String(form.get("body")||"")};file=form.get("media");if(file&&typeof file.arrayBuffer!=="function")file=null}
   else body=await request.json().catch(()=>({}));
   if(body.action==="typing"){
    await env.DB.prepare("INSERT INTO message_typing(conversation_id,user_id,expires_at) VALUES(?,?,?) ON CONFLICT(conversation_id,user_id) DO UPDATE SET expires_at=excluded.expires_at").bind(id,me.id,new Date(Date.now()+6500).toISOString()).run();
    return json({ok:true});
   }
   if(body.action==="block"||body.action==="unblock"){
    if(isGroup)return json({error:"Grupas saraksti netiek bloķēti kā individuālas sarunas."},400);
    if(body.action==="block")await env.DB.prepare("INSERT OR IGNORE INTO message_blocks(blocker_id,blocked_id) VALUES(?,?)").bind(me.id,other.id).run();
    else await env.DB.prepare("DELETE FROM message_blocks WHERE blocker_id=? AND blocked_id=?").bind(me.id,other.id).run();
    return json({ok:true,blocked:body.action==="block"});
   }
   if(body.action==="delete"){
    const messageId=String(body.messageId||"");
    const result=await env.DB.prepare("DELETE FROM messages WHERE id=? AND conversation_id=? AND sender_id=?").bind(messageId,id,me.id).run();
    if(!result.meta?.changes)return json({error:"Ziņu nevar izdzēst."},404);
    return json({ok:true});
   }
   if(body.action!=="send")return json({error:"Nezināma darbība."},400);
   const text=String(body.body||"").trim();
   if(!text&&!file)return json({error:"Ieraksti ziņu vai pievieno attēlu."},400);
   if(text.length>2000)return json({error:"Ziņa nedrīkst pārsniegt 2000 rakstzīmes."},400);
   if(!isGroup){
    const blocked=await env.DB.prepare("SELECT 1 FROM message_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?) LIMIT 1").bind(me.id,other.id,other.id,me.id).first();
    if(blocked)return json({error:"Ziņu nosūtīšana šajā sarunā ir bloķēta."},403);
   }
   let key=null;
   if(file){
    if(!env.MEDIA)return json({error:"Failu krātuve nav pieslēgta."},503);
    const mime=(file.type||"").split(";")[0].trim().toLowerCase();
    const isAudio=mime.startsWith("audio/")&&["audio/webm","audio/ogg","audio/mp4","audio/mpeg","audio/mp3","audio/wav","audio/x-m4a","audio/aac","audio/3gpp","audio/3gpp2","audio/flac"].includes(mime);
    const isImage=["image/jpeg","image/png","image/webp","image/gif"].includes(mime);
    const isVideo=["video/mp4","video/webm"].includes(mime);
    const maxSize=isVideo?50*1024*1024:isAudio?10*1024*1024:12*1024*1024;
    if((!isAudio&&!isImage&&!isVideo)||file.size<1||file.size>maxSize)return json({error:"Pievieno JPG, PNG, WEBP, GIF, MP4 vai WEBM failu atļautajā izmērā."},400);
    const ext=isVideo?(mime==="video/mp4"?"mp4":"webm"):isAudio?(mime.includes("ogg")?"ogg":mime.includes("mp4")||mime.includes("m4a")?"m4a":mime.includes("mpeg")?"mp3":mime.includes("wav")?"wav":mime.includes("aac")?"aac":mime.includes("flac")?"flac":mime.includes("3gpp2")?"3g2":mime.includes("3gpp")?"3gp":"webm"):"";
    key="messages/"+id+"/"+(isAudio?"voice-":"")+crypto.randomUUID()+(ext?"."+ext:"");
    await env.MEDIA.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:isAudio?mime:file.type,cacheControl:"private, max-age=60"}});
   }
   const messageId=crypto.randomUUID();
   const createdAt=new Date(),expiresAt=new Date(createdAt.getTime()+24*60*60*1000).toISOString();
   try{await env.DB.prepare("INSERT INTO messages(id,conversation_id,sender_id,body,media_key,expires_at) VALUES(?,?,?,?,?,?)").bind(messageId,id,me.id,text,key,expiresAt).run()}
   catch(e){if(key)await env.MEDIA.delete(key);throw e}
   await env.DB.prepare("DELETE FROM message_typing WHERE conversation_id=? AND user_id=?").bind(id,me.id).run();
   const recipients=await env.DB.prepare("SELECT user_id FROM conversation_members WHERE conversation_id=? AND user_id<>?").bind(id,me.id).all();
   if(recipients.results?.length){await env.DB.batch(recipients.results.map(row=>env.DB.prepare("INSERT INTO notifications(id,recipient_id,actor_id,type,conversation_id) VALUES(?,?,?,'message_received',?)").bind(crypto.randomUUID(),row.user_id,me.id,id)));const pushUrl=isGroup?"/?push=groups&group="+encodeURIComponent(id):"/?push=messages&conversation="+encodeURIComponent(id);const pushTitle=isGroup?conversation.title:(me.display_name||"Jauna ziņa");const pushBody=text||"Tev nosūtīts pielikums.";await Promise.all(recipients.results.map(row=>sendPushToUser(env,row.user_id,{title:pushTitle,body:(isGroup?(me.display_name||"Grupas dalībnieks")+": ":"")+pushBody,url:pushUrl,tag:"savejie-message-"+id})));}

   const message=await env.DB.prepare("SELECT m.id,m.body,m.media_key,m.created_at,m.expires_at,m.sender_id,u.display_name,u.username,u.avatar_url,0 AS is_read FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.id=?").bind(messageId).first();
   return json({message:{...message,media_url:key?"/api/messages/media/"+messageId:null,media_type:mediaType(key)}},201);
  }
  return json({error:"Nepareiza pieprasījuma metode."},405);
 }catch(e){console.error("conversation API",e);return json({error:"Neizdevās apstrādāt sarunu."},500)}
}
