import { currentUser } from "../../_auth.js";
import { getPlan } from "../../_premium.js";

function json(data,status=200){
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
}

async function ensureStoryViews(env){
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS story_views (story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), PRIMARY KEY(story_id,user_id))").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS story_views_story_idx ON story_views(story_id,viewed_at DESC)").run();
}

export async function onRequest({request,env,params}){
  if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
  const user=await currentUser(request,env);
  if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
  await ensureStoryViews(env);
  const story=await env.DB.prepare("SELECT id,user_id FROM stories WHERE id=? AND expires_at>?").bind(params.id,new Date().toISOString()).first();
  if(!story)return json({error:"Šis mirklis vairs nav pieejams."},404);

  if(request.method==="POST"){
    if(story.user_id!==user.id){
      await env.DB.prepare("INSERT OR IGNORE INTO story_views (story_id,user_id) VALUES (?,?)").bind(params.id,user.id).run();
      return json({recorded:true});
    }
    const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM story_views WHERE story_id=?").bind(params.id).first();
    return json({viewCount:count?.total||0});
  }

  if(request.method==="GET"){
    if(story.user_id!==user.id)return json({error:"Skatījumu informācija ir pieejama tikai Mirkļa autoram."},403);
    const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM story_views WHERE story_id=?").bind(params.id).first();
    const plan=await getPlan(user.id,env);
    if(plan==="free")return json({viewCount:count?.total||0,canViewList:false});
    const rows=await env.DB.prepare("SELECT u.id AS user_id,u.username,u.display_name,u.avatar_url,v.viewed_at FROM story_views v JOIN users u ON u.id=v.user_id WHERE v.story_id=? ORDER BY v.viewed_at DESC LIMIT 200").bind(params.id).all();
    return json({viewCount:count?.total||0,canViewList:true,viewers:rows.results||[]});
  }

  return json({error:"Nepareiza pieprasījuma metode."},405);
}