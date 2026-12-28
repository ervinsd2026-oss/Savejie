import { currentUser } from "../../_auth.js";

function json(data,status=200){
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
}

export async function onRequest({request,env,params}){
  if(request.method!=="DELETE")return json({error:"Nepareiza pieprasījuma metode."},405);
  if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
  const user=await currentUser(request,env);
  if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
  const story=await env.DB.prepare("SELECT id,user_id,media_key FROM stories WHERE id=?").bind(params.id).first();
  if(!story)return json({error:"Šis mirklis vairs nav pieejams."},404);
  if(story.user_id!==user.id)return json({error:"Tu vari dzēst tikai savus Mirkļus."},403);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM story_comments WHERE story_id=?").bind(params.id),
    env.DB.prepare("DELETE FROM story_likes WHERE story_id=?").bind(params.id),
    env.DB.prepare("DELETE FROM story_views WHERE story_id=?").bind(params.id),
    env.DB.prepare("DELETE FROM stories WHERE id=? AND user_id=?").bind(params.id,user.id)
  ]);
  if(env.MEDIA&&story.media_key)await env.MEDIA.delete(story.media_key);
  return json({success:true,id:params.id});
}
