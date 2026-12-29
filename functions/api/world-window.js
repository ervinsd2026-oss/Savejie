import { currentUser } from "./_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function ensureFields(db){
 for(const [column,definition] of [["world_location","TEXT NOT NULL DEFAULT ''"],["world_category","TEXT NOT NULL DEFAULT ''"]]){
  try{await db.prepare("ALTER TABLE posts ADD COLUMN "+column+" "+definition).run()}catch(e){if(!/duplicate column|already exists/i.test(String(e)))throw e}
 }
}
export async function onRequest({request,env}){
 if(request.method!=="GET")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai apskatītu Savējo logu uz pasauli, pieslēdzies savam kontam."},401);
 await ensureFields(env.DB);
 const now=new Date().toISOString();
 const rows=await env.DB.prepare(`SELECT p.id,p.user_id,p.body,p.media_type,p.world_location,p.world_category,p.created_at,p.expires_at,u.display_name,u.username,u.avatar_url,
 (SELECT COUNT(*) FROM post_comments c WHERE c.post_id=p.id) AS comments
 FROM posts p JOIN users u ON u.id=p.user_id
 WHERE p.post_type='world_window' AND p.visibility='public' AND p.moderation_status='approved' AND (p.expires_at IS NULL OR p.expires_at>?)
 ORDER BY p.created_at DESC LIMIT 80`).bind(now).all();
 const ids=(rows.results||[]).map(x=>x.id);
 let reactionRows=[];
 if(ids.length){
  const marks=ids.map(()=>"?").join(",");
  reactionRows=await env.DB.prepare(`SELECT post_id,reaction_key,COUNT(*) AS total,SUM(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS mine FROM post_reactions WHERE post_id IN (${marks}) GROUP BY post_id,reaction_key`).bind(user.id,...ids).all();
 }
 const reactionMap={};
 for(const r of reactionRows.results||[])(reactionMap[r.post_id]||=[]).push({key:r.reaction_key,count:r.total,mine:!!r.mine});
 return json({posts:(rows.results||[]).map(p=>({...p,media_url:"/api/post-media/"+p.id,reactions:reactionMap[p.id]||[]})),currentUserId:user.id});
}