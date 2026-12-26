import { currentUser } from "../../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env,params}){
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const post=await env.DB.prepare("SELECT id FROM posts WHERE id=?").bind(params.id).first();
 if(!post)return json({error:"Šis ieraksts vairs nav pieejams."},404);
 if(request.method==="GET"){
  const [comments,replies,counts]=await Promise.all([
   env.DB.prepare("SELECT c.id,c.body,c.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? ORDER BY c.created_at ASC").bind(params.id).all(),
   env.DB.prepare("SELECT r.id,r.comment_id,r.body,r.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comment_replies r JOIN users u ON u.id=r.user_id WHERE r.post_id=? ORDER BY r.created_at ASC").bind(params.id).all(),
   env.DB.prepare("SELECT (SELECT COUNT(*) FROM post_likes WHERE post_id=?) AS likes,(SELECT COUNT(*) FROM post_likes WHERE post_id=? AND user_id=?) AS liked").bind(params.id,params.id,user.id).first()
  ]);
  const byComment={};
  for(const reply of replies.results||[]){(byComment[reply.comment_id] ||= []).push(reply)}
  return json({comments:(comments.results||[]).map(c=>({...c,replies:byComment[c.id]||[]})),likes:counts?.likes||0,liked:!!counts?.liked});
 }
 if(request.method==="POST"){
  let data;try{data=await request.json()}catch{return json({error:"Nepareizs pieprasījums."},400)}
  if(data.action==="like"){
   const existing=await env.DB.prepare("SELECT 1 FROM post_likes WHERE post_id=? AND user_id=?").bind(params.id,user.id).first();
   if(existing)await env.DB.prepare("DELETE FROM post_likes WHERE post_id=? AND user_id=?").bind(params.id,user.id).run();
   else await env.DB.prepare("INSERT OR IGNORE INTO post_likes (post_id,user_id) VALUES (?,?)").bind(params.id,user.id).run();
   const counts=await env.DB.prepare("SELECT COUNT(*) AS likes FROM post_likes WHERE post_id=?").bind(params.id).first();
   return json({liked:!existing,likes:counts?.likes||0});
  }
  if(data.action==="comment"){
   const body=String(data.body||"").trim();
   if(!body||body.length>500)return json({error:"Komentāram jābūt no 1 līdz 500 rakstzīmēm."},400);
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO post_comments (id,post_id,user_id,body) VALUES (?,?,?,?)").bind(id,params.id,user.id,body).run();
   const comment=await env.DB.prepare("SELECT c.id,c.body,c.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comments c JOIN users u ON u.id=c.user_id WHERE c.id=?").bind(id).first();
   return json({comment:{...comment,replies:[]}},201);
  }
  if(data.action==="reply"){
   const commentId=String(data.commentId||"");
   const body=String(data.body||"").trim();
   if(!commentId||!body||body.length>500)return json({error:"Atbildei jābūt no 1 līdz 500 rakstzīmēm."},400);
   const parent=await env.DB.prepare("SELECT id,user_id FROM post_comments WHERE id=? AND post_id=?").bind(commentId,params.id).first();
   if(!parent)return json({error:"Komentārs vairs nav pieejams."},404);
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO post_comment_replies (id,comment_id,post_id,user_id,body) VALUES (?,?,?,?,?)").bind(id,commentId,params.id,user.id,body).run();
   if(parent.user_id!==user.id){
    await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type,post_id,comment_id,reply_id) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),parent.user_id,user.id,"comment_reply",params.id,commentId,id).run();
   }
   const reply=await env.DB.prepare("SELECT r.id,r.comment_id,r.body,r.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comment_replies r JOIN users u ON u.id=r.user_id WHERE r.id=?").bind(id).first();
   return json({reply},201);
  }
  return json({error:"Nezināma darbība."},400);
 }
 return json({error:"Nepareiza pieprasījuma metode."},405);
}
