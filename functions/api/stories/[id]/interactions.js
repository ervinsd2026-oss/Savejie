import { currentUser } from "../../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env,params}){
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const story=await env.DB.prepare("SELECT id FROM stories WHERE id=? AND expires_at>?").bind(params.id,new Date().toISOString()).first();
 if(!story)return json({error:"Šis mirklis vairs nav pieejams."},404);
 if(request.method==="GET"){
  const [comments,like]=await Promise.all([
   env.DB.prepare("SELECT c.id,c.body,c.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM story_comments c JOIN users u ON u.id=c.user_id WHERE c.story_id=? ORDER BY c.created_at ASC LIMIT 100").bind(params.id).all(),
   env.DB.prepare("SELECT (SELECT COUNT(*) FROM story_likes WHERE story_id=?) AS likes,(SELECT COUNT(*) FROM story_likes WHERE story_id=? AND user_id=?) AS liked").bind(params.id,params.id,user.id).first()
  ]);
  return json({comments:comments.results||[],likes:like?.likes||0,liked:!!like?.liked});
 }
 if(request.method==="POST"){
  let data;try{data=await request.json()}catch{return json({error:"Nepareizs pieprasījums."},400)}
  if(data.action==="like"){
   const existing=await env.DB.prepare("SELECT 1 FROM story_likes WHERE story_id=? AND user_id=?").bind(params.id,user.id).first();
   if(existing)await env.DB.prepare("DELETE FROM story_likes WHERE story_id=? AND user_id=?").bind(params.id,user.id).run();
   else await env.DB.prepare("INSERT OR IGNORE INTO story_likes (story_id,user_id) VALUES (?,?)").bind(params.id,user.id).run();
   const counts=await env.DB.prepare("SELECT COUNT(*) AS likes FROM story_likes WHERE story_id=?").bind(params.id).first();
   return json({liked:!existing,likes:counts?.likes||0});
  }
  if(data.action==="comment"){
   const body=String(data.body||"").trim();
   if(!body||body.length>500)return json({error:"Komentāram jābūt no 1 līdz 500 rakstzīmēm."},400);
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO story_comments (id,story_id,user_id,body) VALUES (?,?,?,?)").bind(id,params.id,user.id,body).run();
   const comment=await env.DB.prepare("SELECT c.id,c.body,c.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM story_comments c JOIN users u ON u.id=c.user_id WHERE c.id=?").bind(id).first();
   return json({comment},201);
  }
  return json({error:"Nezināma darbība."},400);
 }
 return json({error:"Nepareiza pieprasījuma metode."},405);
}