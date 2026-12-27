import { currentUser } from "../_auth.js";
import { getPlan } from "../_premium.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}

export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 if(request.method!=="GET")return json({error:"Nepareiza pieprasījuma metode."},405);
 const plan=await getPlan(user.id,env);
 if(plan==="free")return json({error:"Pilna profila statistika pieejama Premium un Premium Plus abonentiem.",locked:true},403);
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS profile_views (profile_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), PRIMARY KEY(profile_id,viewer_id), CHECK(profile_id <> viewer_id))").run();
 await env.DB.prepare("CREATE INDEX IF NOT EXISTS profile_views_profile_idx ON profile_views(profile_id,viewed_at DESC)").run();
 const [visitors,posts,stories,friends,totals]=await Promise.all([
  env.DB.prepare("SELECT u.id AS user_id,u.username,u.display_name,u.avatar_url,v.viewed_at FROM profile_views v JOIN users u ON u.id=v.viewer_id WHERE v.profile_id=? ORDER BY v.viewed_at DESC LIMIT 200").bind(user.id).all(),
  env.DB.prepare("SELECT p.id,p.body,p.created_at,(SELECT COUNT(*) FROM post_views v WHERE v.post_id=p.id) AS views,(SELECT COUNT(*) FROM post_likes l WHERE l.post_id=p.id) AS likes,(SELECT COUNT(*) FROM post_comments c WHERE c.post_id=p.id) AS comments FROM posts p WHERE p.user_id=? AND COALESCE(p.moderation_status,'approved')='approved' ORDER BY p.created_at DESC LIMIT 100").bind(user.id).all(),
  env.DB.prepare("SELECT s.id,s.created_at,s.expires_at,(SELECT COUNT(*) FROM story_views v WHERE v.story_id=s.id) AS views,(SELECT COUNT(*) FROM story_likes l WHERE l.story_id=s.id) AS likes,(SELECT COUNT(*) FROM story_comments c WHERE c.story_id=s.id) AS comments FROM stories s WHERE s.user_id=? ORDER BY s.created_at DESC LIMIT 100").bind(user.id).all(),
  env.DB.prepare("SELECT u.id AS user_id,u.username,u.display_name,u.avatar_url,fr.created_at AS since FROM friend_requests fr JOIN users u ON u.id=CASE WHEN fr.sender_id=? THEN fr.recipient_id ELSE fr.sender_id END WHERE fr.status='accepted' AND (fr.sender_id=? OR fr.recipient_id=?) ORDER BY fr.created_at DESC LIMIT 200").bind(user.id,user.id,user.id).all(),
  env.DB.prepare("SELECT (SELECT COUNT(*) FROM profile_views WHERE profile_id=?) AS profile_visitors,(SELECT COUNT(*) FROM posts WHERE user_id=? AND COALESCE(moderation_status,'approved')='approved') AS posts,(SELECT COUNT(*) FROM post_views v JOIN posts p ON p.id=v.post_id WHERE p.user_id=?) AS post_views,(SELECT COUNT(*) FROM stories WHERE user_id=?) AS moments,(SELECT COUNT(*) FROM story_views v JOIN stories s ON s.id=v.story_id WHERE s.user_id=?) AS moment_views,(SELECT COUNT(*) FROM friend_requests WHERE status='accepted' AND (sender_id=? OR recipient_id=?)) AS friends").bind(user.id,user.id,user.id,user.id,user.id,user.id,user.id).first()
 ]);
 return json({plan,totals:totals||{},visitors:visitors.results||[],posts:posts.results||[],stories:stories.results||[],friends:friends.results||[]});
}