import { currentUser } from "../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env,params}){
 if(request.method!=="DELETE")return json({error:"Nepareiza pieprasījuma metode."},405);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const post=await env.DB.prepare("SELECT id,user_id,media_key FROM posts WHERE id=?").bind(params.id).first();
 if(!post)return json({error:"Ieraksts vairs nav pieejams."},404);
 if(post.user_id!==user.id)return json({error:"Tu vari dzēst tikai savus ierakstus."},403);
 await env.DB.batch([
  env.DB.prepare("DELETE FROM notifications WHERE post_id=?").bind(params.id),
  env.DB.prepare("DELETE FROM post_comment_replies WHERE post_id=?").bind(params.id),
  env.DB.prepare("DELETE FROM post_comments WHERE post_id=?").bind(params.id),
  env.DB.prepare("DELETE FROM post_likes WHERE post_id=?").bind(params.id),
  env.DB.prepare("DELETE FROM post_reactions WHERE post_id=?").bind(params.id),
  env.DB.prepare("DELETE FROM post_views WHERE post_id=?").bind(params.id),
  env.DB.prepare("DELETE FROM post_moderation_reviews WHERE post_id=?").bind(params.id),
  env.DB.prepare("DELETE FROM posts WHERE id=? AND user_id=?").bind(params.id,user.id)
 ]);
 if(post.media_key&&env.MEDIA)await env.MEDIA.delete(post.media_key);
 return json({success:true,id:params.id});
}