import { currentUser } from "./_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function ensureNotificationSchema(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,type TEXT NOT NULL,post_id TEXT,comment_id TEXT,reply_id TEXT,read_at TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
 const info=await db.prepare("PRAGMA table_info(notifications)").all();
 const names=new Set((info.results||[]).map(row=>row.name));
 for(const [column,definition] of [["post_id","TEXT"],["comment_id","TEXT"],["reply_id","TEXT"],["read_at","TEXT"],["created_at","TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))"]]){
  if(!names.has(column))await db.prepare("ALTER TABLE notifications ADD COLUMN "+column+" "+definition).run();
 }
 await db.prepare("CREATE INDEX IF NOT EXISTS notifications_recipient_unread_idx ON notifications(recipient_id,read_at,created_at DESC)").run();
}
export async function onRequest({request,env}){
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 await ensureNotificationSchema(env.DB);
 await env.DB.batch([
  env.DB.prepare(`CREATE TABLE IF NOT EXISTS group_details(group_id TEXT PRIMARY KEY REFERENCES conversations(id) ON DELETE CASCADE,description TEXT NOT NULL DEFAULT '',cover_key TEXT,updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`),
  env.DB.prepare(`CREATE TABLE IF NOT EXISTS group_invites(id TEXT PRIMARY KEY,group_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,inviter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,invitee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),responded_at TEXT,UNIQUE(group_id,invitee_id))`),
  env.DB.prepare("CREATE INDEX IF NOT EXISTS group_invites_user_idx ON group_invites(invitee_id,status,created_at DESC)"),
  env.DB.prepare(`CREATE TABLE IF NOT EXISTS group_join_requests(id TEXT PRIMARY KEY,group_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),responded_at TEXT,UNIQUE(group_id,user_id))`),
  env.DB.prepare("CREATE INDEX IF NOT EXISTS group_join_requests_group_idx ON group_join_requests(group_id,status,created_at DESC)")
 ]);
 try{await env.DB.prepare("ALTER TABLE notifications ADD COLUMN group_invite_id TEXT").run()}catch{}
 try{await env.DB.prepare("ALTER TABLE notifications ADD COLUMN group_join_request_id TEXT").run()}catch{}
 try{await env.DB.prepare("ALTER TABLE notifications ADD COLUMN conversation_id TEXT").run()}catch{}
 try{await env.DB.prepare("ALTER TABLE notifications ADD COLUMN community_recipe_id TEXT").run()}catch{}
 try{await env.DB.prepare("ALTER TABLE notifications ADD COLUMN context_text TEXT").run()}catch{}
 if(request.method==="GET"){
  // Create one birthday reminder per accepted friend and local calendar day (Riga).
  const localDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Riga",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const monthDay=localDay.slice(5);
  const birthdayFriends=await env.DB.prepare(`SELECT u.id FROM friend_requests fr JOIN users u ON u.id=CASE WHEN fr.sender_id=? THEN fr.recipient_id ELSE fr.sender_id END WHERE fr.status='accepted' AND (fr.sender_id=? OR fr.recipient_id=?) AND u.birthday IS NOT NULL AND substr(u.birthday,6,5)=?`).bind(user.id,user.id,user.id,monthDay).all();
  for(const friend of birthdayFriends.results||[]){
   const reminderId=`birthday-${user.id}-${friend.id}-${localDay}`;
   await env.DB.prepare("INSERT OR IGNORE INTO notifications(id,recipient_id,actor_id,type) VALUES(?,?,?,'birthday_reminder')").bind(reminderId,user.id,friend.id).run();
  }
  await env.DB.prepare("DELETE FROM notifications WHERE recipient_id=? AND created_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now','-12 hours') AND (type<>'group_invite' OR group_invite_id IN (SELECT id FROM group_invites WHERE status<>'pending')) AND (type<>'group_join_request' OR group_join_request_id IN (SELECT id FROM group_join_requests WHERE status<>'pending'))").bind(user.id).run();
  const [rows,count]=await Promise.all([
   env.DB.prepare("SELECT n.id,n.type,n.post_id,n.comment_id,n.reply_id,n.group_invite_id,n.conversation_id,n.community_recipe_id,n.context_text,conv.is_group AS conversation_is_group,conv.title AS conversation_title,fr.id AS friend_request_id,n.read_at,n.created_at,u.id AS user_id,u.display_name AS actor_name,u.display_name,u.username,u.avatar_url,COALESCE(r.body,c.body) AS reply_body,gi.id AS invite_id,gi.status AS invite_status,gi.group_id,cg.title AS group_title,gjr.id AS join_request_id,gjr.status AS join_request_status,gjr.group_id AS join_group_id,cgj.title AS join_group_title FROM notifications n JOIN users u ON u.id=n.actor_id LEFT JOIN post_comment_replies r ON r.id=n.reply_id LEFT JOIN post_comments c ON c.id=n.comment_id LEFT JOIN group_invites gi ON n.type='group_invite' AND gi.id=n.group_invite_id LEFT JOIN friend_requests fr ON n.type='friend_request' AND fr.sender_id=n.actor_id AND fr.recipient_id=n.recipient_id AND fr.status='pending' LEFT JOIN conversations conv ON conv.id=n.conversation_id LEFT JOIN conversations cg ON cg.id=gi.group_id LEFT JOIN group_join_requests gjr ON n.type='group_join_request' AND gjr.id=n.group_join_request_id LEFT JOIN conversations cgj ON cgj.id=gjr.group_id WHERE n.recipient_id=? AND n.read_at IS NULL AND n.type<>'message_received' ORDER BY n.created_at DESC LIMIT 50").bind(user.id).all(),
   env.DB.prepare("SELECT COUNT(*) AS unread FROM notifications WHERE recipient_id=? AND read_at IS NULL AND type<>'message_received'").bind(user.id).first()
  ]);
  return json({notifications:rows.results||[],unread:count?.unread||0});
 }
 if(request.method==="POST"){
  let data;try{data=await request.json()}catch{return json({error:"Nepareizs pieprasījums."},400)}
  if(data.action==="dismiss"){
   if(!data.id)return json({error:"Paziņojuma ID nav norādīts."},400);
   await env.DB.prepare("UPDATE notifications SET read_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND recipient_id=? AND type='birthday_reminder'").bind(data.id,user.id).run();
   await env.DB.prepare("DELETE FROM notifications WHERE id=? AND recipient_id=? AND type<>'birthday_reminder'").bind(data.id,user.id).run();
   return json({ok:true});
  }
  if(data.action==="read"){
   if(data.id)await env.DB.prepare("UPDATE notifications SET read_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND recipient_id=?").bind(data.id,user.id).run();
   else await env.DB.prepare("UPDATE notifications SET read_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE recipient_id=? AND read_at IS NULL AND type<>'group_invite'").bind(user.id).run();
   return json({ok:true});
  }
  return json({error:"Nezināma darbība."},400);
 }
 return json({error:"Nepareiza pieprasījuma metode."},405);
}