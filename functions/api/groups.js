import { currentUser } from "./_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function ensureGroupTables(db){
 await db.batch([
  db.prepare(`CREATE TABLE IF NOT EXISTS group_details(group_id TEXT PRIMARY KEY REFERENCES conversations(id) ON DELETE CASCADE,description TEXT NOT NULL DEFAULT '',cover_key TEXT,updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`),
  db.prepare(`CREATE TABLE IF NOT EXISTS group_invites(id TEXT PRIMARY KEY,group_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,inviter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,invitee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),responded_at TEXT,UNIQUE(group_id,invitee_id))`),
  db.prepare("CREATE INDEX IF NOT EXISTS group_invites_user_idx ON group_invites(invitee_id,status,created_at DESC)")
 ]);
 try{await db.prepare("ALTER TABLE notifications ADD COLUMN group_invite_id TEXT").run()}catch{}
}
async function isFriend(db,a,b){return !!(await db.prepare("SELECT 1 FROM friend_requests WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?)) LIMIT 1").bind(a,b,b,a).first())}
async function isMember(db,g,u){return !!(await db.prepare("SELECT 1 FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(g,u).first())}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 try{
  await ensureGroupTables(env.DB);
  if(request.method==="GET"){
   const rows=await env.DB.prepare(`SELECT c.id,c.title,c.created_by,c.created_at,gd.description,CASE WHEN gd.cover_key IS NOT NULL THEN '/api/group-media/'||c.id ELSE NULL END AS cover_url,
    (SELECT COUNT(*) FROM conversation_members cm WHERE cm.conversation_id=c.id) AS member_count,
    (SELECT m.body FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
    (SELECT m.created_at FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_at
    FROM conversation_members mine JOIN conversations c ON c.id=mine.conversation_id LEFT JOIN group_details gd ON gd.group_id=c.id
    WHERE mine.user_id=? AND c.is_group=1 ORDER BY COALESCE(last_at,c.created_at) DESC LIMIT 100`).bind(me.id).all();
   return json({groups:rows.results||[]});
  }
  if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
  const type=request.headers.get("content-type")||"";
  let body={},cover=null;
  if(type.includes("multipart/form-data")){
   const form=await request.formData();
   body={action:String(form.get("action")||"create"),groupId:String(form.get("groupId")||""),title:String(form.get("title")||""),description:String(form.get("description")||""),memberIds:JSON.parse(String(form.get("memberIds")||"[]"))};
   cover=form.get("cover");if(cover&&typeof cover.arrayBuffer!=="function")cover=null;
  }else body=await request.json().catch(()=>({}));
  const action=String(body.action||"create");
  if(action==="create"){
   const title=String(body.title||"").trim().slice(0,60),description=String(body.description||"").trim().slice(0,500),ids=[...new Set((Array.isArray(body.memberIds)?body.memberIds:[]).map(String).filter(x=>x&&x!==me.id))].slice(0,49);
   if(title.length<2)return json({error:"Grupas nosaukumam jābūt vismaz 2 rakstzīmēm."},400);
   for(const id of ids){if(!await isFriend(env.DB,me.id,id))return json({error:"Grupā drīkst uzaicināt tikai savus draugus."},403)}
   let coverKey=null;
   if(cover){
    const allowed={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};
    if(!allowed[cover.type]||cover.size<1||cover.size>5*1024*1024)return json({error:"Grupas attēlam izvēlies JPG, PNG, WEBP vai GIF līdz 5 MB."},400);
    if(!env.MEDIA)return json({error:"Attēlu krātuve nav pieslēgta."},503);
    coverKey="group-covers/"+crypto.randomUUID()+"."+allowed[cover.type];
   }
   const id=crypto.randomUUID(),stmts=[
    env.DB.prepare("INSERT INTO conversations(id,title,is_group,created_by) VALUES(?,?,1,?)").bind(id,title,me.id),
    env.DB.prepare("INSERT INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(id,me.id),
    env.DB.prepare("INSERT INTO group_details(group_id,description,cover_key) VALUES(?,?,?)").bind(id,description,coverKey)
   ];
   let inviteCount=0;
   for(const uid of ids){
    const existing=await env.DB.prepare("SELECT id,status FROM group_invites WHERE group_id=? AND invitee_id=?").bind(id,uid).first();
    const inviteId=existing?.id||crypto.randomUUID();
    stmts.push(env.DB.prepare(`INSERT INTO group_invites(id,group_id,inviter_id,invitee_id,status,created_at,responded_at) VALUES(?,?,?,?,'pending',strftime('%Y-%m-%dT%H:%M:%fZ','now'),NULL) ON CONFLICT(group_id,invitee_id) DO UPDATE SET id=excluded.id,inviter_id=excluded.inviter_id,status='pending',created_at=excluded.created_at,responded_at=NULL`).bind(inviteId,id,me.id,uid));
    stmts.push(env.DB.prepare("INSERT INTO notifications(id,recipient_id,actor_id,type,group_invite_id) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),uid,me.id,"group_invite",inviteId));
    inviteCount++;
   }
   try{
    if(coverKey)await env.MEDIA.put(coverKey,await cover.arrayBuffer(),{httpMetadata:{contentType:cover.type,cacheControl:"private, max-age=3600"}});
    await env.DB.batch(stmts);
   }catch(e){if(coverKey)await env.MEDIA.delete(coverKey).catch(()=>{});throw e}
   return json({ok:true,groupId:id,invitedCount:inviteCount},201);
  }
  if(action==="respond_invite"){
   const inviteId=String(body.inviteId||""),decision=String(body.decision||"");
   if(!inviteId||!["accept","decline"].includes(decision))return json({error:"Izvēlies, vai pieņemt vai noraidīt ielūgumu."},400);
   const invite=await env.DB.prepare("SELECT id,group_id,status FROM group_invites WHERE id=? AND invitee_id=?").bind(inviteId,me.id).first();
   if(!invite||invite.status!=="pending")return json({error:"Šis grupas ielūgums vairs nav aktīvs."},409);
   if(decision==="accept"){
    await env.DB.batch([
     env.DB.prepare("UPDATE group_invites SET status='accepted',responded_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND invitee_id=? AND status='pending'").bind(inviteId,me.id),
     env.DB.prepare("INSERT OR IGNORE INTO conversation_members(conversation_id,user_id) VALUES(?,?)").bind(invite.group_id,me.id),
     env.DB.prepare("UPDATE notifications SET read_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE recipient_id=? AND type='group_invite' AND group_invite_id=?").bind(me.id,inviteId)
    ]);
   }else{
    await env.DB.batch([
     env.DB.prepare("UPDATE group_invites SET status='declined',responded_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND invitee_id=? AND status='pending'").bind(inviteId,me.id),
     env.DB.prepare("UPDATE notifications SET read_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE recipient_id=? AND type='group_invite' AND group_invite_id=?").bind(me.id,inviteId)
    ]);
   }
   return json({ok:true,status:decision==="accept"?"accepted":"declined",groupId:invite.group_id});
  }
  const groupId=String(body.groupId||"");
  const group=await env.DB.prepare("SELECT id,title,created_by FROM conversations WHERE id=? AND is_group=1").bind(groupId).first();
  if(!group||!await isMember(env.DB,groupId,me.id))return json({error:"Grupa nav atrasta."},404);
  if(action==="add"){
   if(group.created_by!==me.id)return json({error:"Ielūgumus var nosūtīt tikai grupas izveidotājs."},403);
   const uid=String(body.userId||"");if(!uid||uid===me.id)return json({error:"Izvēlies derīgu draugu."},400);
   if(!await isFriend(env.DB,me.id,uid))return json({error:"Grupai var uzaicināt tikai savus draugus."},403);
   const existing=await env.DB.prepare("SELECT id,status FROM group_invites WHERE group_id=? AND invitee_id=?").bind(groupId,uid).first();
   if(existing?.status==="accepted"||await isMember(env.DB,groupId,uid))return json({error:"Šis lietotājs jau ir grupā."},409);
   const inviteId=existing?.id||crypto.randomUUID();
   await env.DB.batch([
    env.DB.prepare(`INSERT INTO group_invites(id,group_id,inviter_id,invitee_id,status) VALUES(?,?,?,?,'pending') ON CONFLICT(group_id,invitee_id) DO UPDATE SET inviter_id=excluded.inviter_id,status='pending',created_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),responded_at=NULL`).bind(inviteId,groupId,me.id,uid),
    env.DB.prepare("INSERT INTO notifications(id,recipient_id,actor_id,type,group_invite_id) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),uid,me.id,"group_invite",inviteId)
   ]);
   return json({ok:true,invited:true});
  }
  if(action==="delete"){
   if(group.created_by!==me.id)return json({error:"Visu grupu var izdzēst tikai tās izveidotājs."},403);
   const detail=await env.DB.prepare("SELECT cover_key FROM group_details WHERE group_id=?").bind(groupId).first();
   const inviteRows=await env.DB.prepare("SELECT id FROM group_invites WHERE group_id=?").bind(groupId).all();
   const inviteIds=(inviteRows.results||[]).map(x=>x.id);
   const statements=[
    env.DB.prepare("DELETE FROM notifications WHERE type='group_invite' AND group_invite_id IN (SELECT id FROM group_invites WHERE group_id=?)").bind(groupId),
    env.DB.prepare("DELETE FROM messages WHERE conversation_id=?").bind(groupId),
    env.DB.prepare("DELETE FROM conversation_members WHERE conversation_id=?").bind(groupId),
    env.DB.prepare("DELETE FROM group_invites WHERE group_id=?").bind(groupId),
    env.DB.prepare("DELETE FROM group_details WHERE group_id=?").bind(groupId),
    env.DB.prepare("DELETE FROM conversations WHERE id=? AND is_group=1 AND created_by=?").bind(groupId,me.id)
   ];
   await env.DB.batch(statements);
   if(detail?.cover_key&&env.MEDIA)await env.MEDIA.delete(detail.cover_key).catch(e=>console.error("group cover cleanup",e));
   return json({ok:true,deleted:true});
  }
  if(action==="remove"){
   const uid=String(body.userId||"");
   if(uid!==me.id&&group.created_by!==me.id)return json({error:"Dalībniekus var noņemt tikai grupas izveidotājs."},403);
   if(uid===group.created_by)return json({error:"Grupas izveidotājs nevar pamest savu grupu. Vari to izdzēst."},403);
   await env.DB.prepare("DELETE FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(groupId,uid).run();
   await env.DB.prepare("UPDATE group_invites SET status='declined',responded_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE group_id=? AND invitee_id=? AND status='accepted'").bind(groupId,uid).run();
   return json({ok:true});
  }
  if(action==="edit"){
   if(group.created_by!==me.id)return json({error:"Grupu var rediģēt tikai tās izveidotājs."},403);
   const title=String(body.title||"").trim().slice(0,60),description=String(body.description||"").trim().slice(0,500);
   if(title.length<2)return json({error:"Grupas nosaukumam jābūt vismaz 2 rakstzīmēm."},400);
   let coverKey=null;
   if(cover){const allowed={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};if(!allowed[cover.type]||cover.size<1||cover.size>5*1024*1024)return json({error:"Grupas attēlam izvēlies JPG, PNG, WEBP vai GIF līdz 5 MB."},400);if(!env.MEDIA)return json({error:"Attēlu krātuve nav pieslēgta."},503);coverKey="group-covers/"+crypto.randomUUID()+"."+allowed[cover.type];}
   const old=await env.DB.prepare("SELECT cover_key FROM group_details WHERE group_id=?").bind(groupId).first();
   if(coverKey)await env.MEDIA.put(coverKey,await cover.arrayBuffer(),{httpMetadata:{contentType:cover.type,cacheControl:"private, max-age=3600"}});
   try{await env.DB.batch([env.DB.prepare("UPDATE conversations SET title=? WHERE id=? AND created_by=?").bind(title,groupId,me.id),env.DB.prepare("UPDATE group_details SET description=?,cover_key=COALESCE(?,cover_key) WHERE group_id=?").bind(description,coverKey,groupId)]);}catch(e){if(coverKey)await env.MEDIA.delete(coverKey).catch(()=>{});throw e}
   if(coverKey&&old?.cover_key&&env.MEDIA)await env.MEDIA.delete(old.cover_key).catch(()=>{});
   return json({ok:true,title,description});
  }
  return json({error:"Nezināma darbība."},400);
 }catch(e){console.error("groups API",e);return json({error:"Neizdevās apstrādāt grupu."},500)}
}