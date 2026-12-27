import { currentUser } from "./_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function isFriend(db,a,b){return !!(await db.prepare("SELECT 1 FROM friend_requests WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?)) LIMIT 1").bind(a,b,b,a).first())}
async function isMember(db,g,u){return !!(await db.prepare("SELECT 1 FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(g,u).first())}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 try{
  if(request.method==="GET"){
   const rows=await env.DB.prepare(`SELECT c.id,c.title,c.created_by,c.created_at,
    (SELECT COUNT(*) FROM conversation_members cm WHERE cm.conversation_id=c.id) AS member_count,
    (SELECT m.body FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
    (SELECT m.created_at FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_at
    FROM conversation_members mine JOIN conversations c ON c.id=mine.conversation_id
    WHERE mine.user_id=? AND c.is_group=1 ORDER BY COALESCE(last_at,c.created_at) DESC LIMIT 100`).bind(me.id).all();
   return json({groups:rows.results||[]});
  }
  if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
  const body=await request.json().catch(()=>({})),action=String(body.action||"create");
  if(action==="create"){
   const title=String(body.title||"").trim().slice(0,60),ids=[...new Set((Array.isArray(body.memberIds)?body.memberIds:[]).map(String).filter(x=>x&&x!==me.id))].slice(0,49);
   if(title.length<2)return json({error:"Grupas nosaukumam jābūt vismaz 2 rakstzīmēm."},400);
   for(const id of ids){if(!await isFriend(env.DB,me.id,id))return json({error:"Grupā drīkst pievienot tikai savus draugus."},403)}
   const id=crypto.randomUUID();
   const stmts=[env.DB.prepare("INSERT INTO conversations(id,title,is_group,created_by) VALUES(?,?,1,?)").bind(id,title,me.id),env.DB.prepare("INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(id,me.id),...ids.map(uid=>env.DB.prepare("INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(id,uid))];
   await env.DB.batch(stmts);return json({ok:true,groupId:id},201);
  }
  const groupId=String(body.groupId||"");
  const group=await env.DB.prepare("SELECT id,title,created_by FROM conversations WHERE id=? AND is_group=1").bind(groupId).first();
  if(!group||!await isMember(env.DB,groupId,me.id))return json({error:"Grupa nav atrasta."},404);
  if(action==="add"){
   if(group.created_by!==me.id)return json({error:"Dalībniekus var pievienot tikai grupas izveidotājs."},403);
   const uid=String(body.userId||"");if(!uid||uid===me.id)return json({error:"Izvēlies derīgu draugu."},400);
   if(!await isFriend(env.DB,me.id,uid))return json({error:"Grupai var pievienot tikai savus draugus."},403);
   await env.DB.prepare("INSERT OR IGNORE INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(groupId,uid).run();return json({ok:true});
  }
  if(action==="remove"){
   const uid=String(body.userId||"");
   if(uid!==me.id&&group.created_by!==me.id)return json({error:"Dalībniekus var noņemt tikai grupas izveidotājs."},403);
   if(uid===group.created_by&&uid!==me.id)return json({error:"Grupas izveidotāju nevar noņemt."},400);
   await env.DB.prepare("DELETE FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(groupId,uid).run();return json({ok:true});
  }
  if(action==="rename"){
   if(group.created_by!==me.id)return json({error:"Grupas nosaukumu var mainīt tikai tās izveidotājs."},403);
   const title=String(body.title||"").trim().slice(0,60);if(title.length<2)return json({error:"Nosaukumam jābūt vismaz 2 rakstzīmēm."},400);
   await env.DB.prepare("UPDATE conversations SET title=? WHERE id=?").bind(title,groupId).run();return json({ok:true,title});
  }
  return json({error:"Nezināma darbība."},400);
 }catch(e){console.error("groups API",e);return json({error:"Neizdevās apstrādāt grupu."},500)}
}