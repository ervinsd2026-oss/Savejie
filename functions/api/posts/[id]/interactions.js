import { currentUser } from "../../_auth.js";
import { sendPushToUser } from "../../_push.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function ensureInteractionSchema(db){
 const ensureColumn=async(table,column,definition)=>{
  const info=await db.prepare("PRAGMA table_info("+table+")").all();
  if(!(info.results||[]).some(row=>row.name===column)){
   await db.prepare("ALTER TABLE "+table+" ADD COLUMN "+column+" "+definition).run();
  }
 };
 await db.prepare("CREATE TABLE IF NOT EXISTS post_reactions(post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,reaction_key TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),PRIMARY KEY(post_id,user_id))").run();
 const reactionSchema=await db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='post_reactions'").first();
 if(/CHECK\s*\(\s*reaction_key/i.test(reactionSchema?.sql||'')){
  await db.prepare("DROP INDEX IF EXISTS post_reactions_post_user_unique").run();
  await db.prepare("CREATE TABLE post_reactions_rebuilt(post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,reaction_key TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),PRIMARY KEY(post_id,user_id))").run();
  await db.prepare("INSERT OR REPLACE INTO post_reactions_rebuilt(post_id,user_id,reaction_key,created_at) SELECT post_id,user_id,reaction_key,created_at FROM post_reactions").run();
  await db.prepare("DROP TABLE post_reactions").run();
  await db.prepare("ALTER TABLE post_reactions_rebuilt RENAME TO post_reactions").run();
 }
 await ensureColumn("post_reactions","created_at","TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))");
 await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS post_reactions_post_user_unique ON post_reactions(post_id,user_id)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS post_comments(id TEXT PRIMARY KEY,post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS post_comment_replies(id TEXT PRIMARY KEY,comment_id TEXT NOT NULL REFERENCES post_comments(id) ON DELETE CASCADE,post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,type TEXT NOT NULL,post_id TEXT,comment_id TEXT,reply_id TEXT,read_at TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
 for(const [column,definition] of [["post_id","TEXT"],["comment_id","TEXT"],["reply_id","TEXT"],["read_at","TEXT"],["created_at","TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))"]]) await ensureColumn("notifications",column,definition);
 await ensureColumn("notifications","context_text","TEXT");
 await db.prepare("CREATE INDEX IF NOT EXISTS notifications_recipient_unread_idx ON notifications(recipient_id,read_at,created_at DESC)").run();
}
export async function onRequest({request,env,params}){
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 await ensureInteractionSchema(env.DB);
 await env.DB.prepare("UPDATE posts SET expires_at=strftime('%Y-%m-%dT%H:%M:%fZ',created_at,CASE WHEN post_type='world_window' THEN '+30 days' ELSE '+24 hours' END) WHERE id=? AND expires_at IS NULL AND marketplace_listing_id IS NULL AND COALESCE(moderation_status,'approved')='approved'").bind(params.id).run();
 const post=await env.DB.prepare("SELECT id,user_id,visibility,recipient_id,expires_at,moderation_status,post_type FROM posts WHERE id=?").bind(params.id).first();
 if(!post||post.moderation_status!=="approved"||(post.expires_at&&post.expires_at<=new Date().toISOString())||(post.visibility==="friend"&&post.user_id!==user.id&&post.recipient_id!==user.id))return json({error:"Šis ieraksts vairs nav pieejams."},404);
 if(request.method==="GET"){
  const [comments,replies,counts,reactions]=await Promise.all([
   env.DB.prepare("SELECT c.id,c.body,c.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? ORDER BY c.created_at ASC").bind(params.id).all(),
   env.DB.prepare("SELECT r.id,r.comment_id,r.body,r.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comment_replies r JOIN users u ON u.id=r.user_id WHERE r.post_id=? ORDER BY r.created_at ASC").bind(params.id).all(),
   env.DB.prepare("SELECT (SELECT COUNT(*) FROM post_likes WHERE post_id=?) AS likes,(SELECT COUNT(*) FROM post_likes WHERE post_id=? AND user_id=?) AS liked").bind(params.id,params.id,user.id).first(),
   env.DB.prepare("SELECT reaction_key,COUNT(*) AS total,SUM(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS mine FROM post_reactions WHERE post_id=? GROUP BY reaction_key").bind(user.id,params.id).all()
  ]);
  const byComment={};
  for(const reply of replies.results||[]){(byComment[reply.comment_id] ||= []).push(reply)}
  return json({comments:(comments.results||[]).map(c=>({...c,replies:byComment[c.id]||[]})),likes:counts?.likes||0,liked:!!counts?.liked,reactions:(reactions.results||[]).map(r=>({key:r.reaction_key,count:r.total,mine:!!r.mine}))});
 }
 if(request.method==="POST"){
  let data;try{data=await request.json()}catch{return json({error:"Nepareizs pieprasījums."},400)}
  if(data.action==="like"){
   const existing=await env.DB.prepare("SELECT 1 FROM post_likes WHERE post_id=? AND user_id=?").bind(params.id,user.id).first();
   if(existing)await env.DB.prepare("DELETE FROM post_likes WHERE post_id=? AND user_id=?").bind(params.id,user.id).run();
   else await env.DB.prepare("INSERT OR IGNORE INTO post_likes (post_id,user_id) VALUES (?,?)").bind(params.id,user.id).run();
   const counts=await env.DB.prepare("SELECT COUNT(*) AS likes FROM post_likes WHERE post_id=?").bind(params.id).first();
   if(!existing){const owner=await env.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(params.id).first();if(owner?.user_id&&owner.user_id!==user.id){await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type,post_id) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),owner.user_id,user.id,"post_like",params.id).run();await sendPushToUser(env,owner.user_id,{badgeSync:true});}}
   return json({liked:!existing,likes:counts?.likes||0});
  }
  if(data.action==="comment"){
   const body=String(data.body||"").trim();
   if(!body||body.length>500)return json({error:"Komentāram jābūt no 1 līdz 500 rakstzīmēm."},400);
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO post_comments (id,post_id,user_id,body) VALUES (?,?,?,?)").bind(id,params.id,user.id,body).run();
   const comment=await env.DB.prepare("SELECT c.id,c.body,c.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comments c JOIN users u ON u.id=c.user_id WHERE c.id=?").bind(id).first();
   const owner=await env.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(params.id).first();
   if(owner?.user_id&&owner.user_id!==user.id){await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type,post_id,comment_id) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),owner.user_id,user.id,"post_comment",params.id,id).run();await sendPushToUser(env,owner.user_id,{badgeSync:true});}
   return json({comment:{...comment,replies:[]}},201);
  }
  if(data.action==="reaction"){
   const key=String(data.reaction||"");
   const allowed=["grin","silly","thinking","crying","angry","surprised","sleepy","plus_cowboy","plus_dizzy","plus_mask","plus_hugging","melting","plus_nerd","pleading","plus_rolling_eyes","plus_shushing","plus_smiling_hearts","plus_smirk","heart_bloom","royal_heart","heart_fire","heart_wings","heart_spark","heart_blue","heart_purple","heart_gold","broken_heart","healing_heart","kiss","love_letter","golden_laugh","love_eyes","star_eyes","heart_smile","cool","mind_blown","party_face","cry_laugh","shy","wink","hug","fire_face","diamond","crown","sparkle","galaxy","lightning","magic_wand","crystal","comet","rainbow","sun","moon","fireworks","dragon","phoenix","butterfly","lion","tiger","wolf","fox","panda","cat","dog","unicorn","dolphin","owl","bee","celebration","confetti","gift","balloon","trophy","medal","champagne","cake","party_popper","clap","hands","fire","rose","sunflower","blossom","lotus","leaf","ocean","mountain","snowflake","rain","tornado","earth","star","strawberry","peach","cherry","pineapple","pizza","burger","sushi","donut","icecream","coffee","bubbletea","watermelon","football","basketball","racing","tennis","boxing","gaming","music","microphone","camera","rocket","car","plane","plus_celestial","plus_supernova","plus_cosmic_heart","plus_royal_crown","plus_golden_dragon","plus_ice_dragon","plus_ghost","plus_alien","plus_robot","plus_treasure","plus_diamond_ring","plus_magic_portal","plus_electric","plus_flame_heart","plus_fairy","plus_mermaid","plus_kraken","plus_wild_tiger","plus_black_cat","plus_swan","plus_universe","plus_meteor","plus_lunar","plus_sunburst","plus_rainbow_star","plus_crystal_ball","plus_lucky_clover","plus_fireworks_gold","plus_victory","plus_infinity","plus_angel","plus_injured","plus_cold","plus_drooling","plus_grimacing","plus_hot","plus_mind_blown","plus_nervous","plus_devil","plus_saluting","plus_fever","plus_zipper","hand_finger_heart","hand_index_up","hand_love_you","hand_ok","hand_raised_fist","hand_thumbs_up","hand_victory","hand_waving","hands_clapping","hands_folded","clay_cat","clay_dinosaur","clay_elephant","clay_fox","clay_frog","clay_koala","clay_lion","clay_panda","clay_penguin","clay_whale","plus_jelly_bunny","plus_jelly_duckling","plus_jelly_frog","plus_jelly_jellyfish","plus_jelly_kitten","plus_jelly_lamb","plus_jelly_octopus","plus_jelly_penguin","plus_jelly_piglet","plus_jelly_puppy","plus_jelly_snail","plus_jelly_whale","plus_inflatable_chat","plus_inflatable_cloud","plus_inflatable_crown","plus_inflatable_flower","plus_inflatable_heart","plus_inflatable_lightning","plus_inflatable_music","plus_inflatable_rainbow","plus_inflatable_rocket","plus_inflatable_star","wood_badger","wood_bear","wood_beaver","wood_bunny","wood_fox","wood_hedgehog","wood_mole","wood_owlet","wood_raccoon","wood_squirrel","food_avocado","food_bubble_tea","food_burger","food_coffee","food_donut","food_egg","food_icecream","food_pizza","food_ramen","food_strawberry","food_sushi","food_watermelon","plus_mecha_bear","plus_mecha_bunny","plus_mecha_duckling","plus_mecha_fox","plus_mecha_frog","plus_mecha_kitten","plus_mecha_panda","plus_mecha_penguin","plus_mecha_puppy","plus_mecha_whale","plus_sport_basketball","plus_sport_bicycle","plus_sport_boxing","plus_sport_dumbbell","plus_sport_medal","plus_sport_shoe","plus_sport_shuttlecock","plus_sport_skateboard","plus_sport_soccer","plus_sport_stopwatch","plus_sport_table_tennis","plus_sport_tennis","plus_love_chocolate","plus_love_rings","plus_love_double","plus_love_arrow","plus_love_balloon","plus_love_chat","plus_love_key","plus_love_lock","plus_love_letter","plus_love_potion","plus_love_rose","plus_love_teddy","jelly_bolt","jelly_bow","jelly_butterfly","jelly_cherries","jelly_crown","jelly_flower","jelly_heart","jelly_moon","jelly_rainbow","jelly_smiley","jelly_star","jelly_sun","jelly2_cloud","jelly2_diamond","jelly2_donut","jelly2_fish","jelly2_clover","jelly2_icecream","jelly2_mushroom","jelly2_planet","jelly2_raindrop","jelly2_seashell","jelly2_tulip","jelly2_candy","nature_butterfly","nature_feather","nature_flower","nature_clover","nature_leaf","nature_mountain","nature_mushroom","nature_wave","nature_pinecone","nature_seashell","nature_sprout","nature_tree","plus_space_alien","plus_space_asteroid","plus_space_helmet","plus_space_comet","plus_space_constellation","plus_space_saucer","plus_space_lander","plus_space_rover","plus_space_satellite","plus_space_capsule","plus_space_station","plus_space_galaxy","plus_comm_card","plus_comm_pigeon","plus_comm_mailbox","plus_comm_bottle","plus_comm_plane","plus_comm_tower","plus_comm_dish","plus_comm_phone","plus_comm_tincan","plus_comm_typing","plus_comm_walkie","plus_comm_webcam","pet_cat_glass","pet_cat_teaser","pet_dog_bone","pet_dog_glass","pet_dog_house","pet_fish_bone","pet_paw","pet_bowl","pet_carrier","plus_glass_giraffe","plus_glass_hippo","plus_glass_kangaroo","plus_glass_koala","plus_glass_lion","plus_glass_panda","plus_glass_polar_bear"];
   const plusOnly=["royal_heart","galaxy","lightning","magic_wand","crystal","comet","fireworks","phoenix","dragon","unicorn","trophy","medal","party_popper","tornado","earth","rocket","plus_celestial","plus_supernova","plus_cosmic_heart","plus_royal_crown","plus_golden_dragon","plus_ice_dragon","plus_ghost","plus_alien","plus_robot","plus_treasure","plus_diamond_ring","plus_magic_portal","plus_electric","plus_flame_heart","plus_fairy","plus_mermaid","plus_kraken","plus_wild_tiger","plus_black_cat","plus_swan","plus_universe","plus_meteor","plus_lunar","plus_sunburst","plus_rainbow_star","plus_crystal_ball","plus_lucky_clover","plus_fireworks_gold","plus_victory","plus_infinity","plus_angel","plus_injured","plus_cold","plus_drooling","plus_grimacing","plus_hot","plus_mind_blown","plus_nervous","plus_devil","plus_saluting","plus_fever","plus_zipper","plus_jelly_bunny","plus_jelly_duckling","plus_jelly_frog","plus_jelly_jellyfish","plus_jelly_kitten","plus_jelly_lamb","plus_jelly_octopus","plus_jelly_penguin","plus_jelly_piglet","plus_jelly_puppy","plus_jelly_snail","plus_jelly_whale","plus_inflatable_chat","plus_inflatable_cloud","plus_inflatable_crown","plus_inflatable_flower","plus_inflatable_heart","plus_inflatable_lightning","plus_inflatable_music","plus_inflatable_rainbow","plus_inflatable_rocket","plus_inflatable_star","plus_mecha_bear","plus_mecha_bunny","plus_mecha_duckling","plus_mecha_fox","plus_mecha_frog","plus_mecha_kitten","plus_mecha_panda","plus_mecha_penguin","plus_mecha_puppy","plus_mecha_whale","plus_sport_basketball","plus_sport_bicycle","plus_sport_boxing","plus_sport_dumbbell","plus_sport_medal","plus_sport_shoe","plus_sport_shuttlecock","plus_sport_skateboard","plus_sport_soccer","plus_sport_stopwatch","plus_sport_table_tennis","plus_sport_tennis","plus_love_chocolate","plus_love_rings","plus_love_double","plus_love_arrow","plus_love_balloon","plus_love_chat","plus_love_key","plus_love_lock","plus_love_letter","plus_love_potion","plus_love_rose","plus_love_teddy","plus_space_alien","plus_space_asteroid","plus_space_helmet","plus_space_comet","plus_space_constellation","plus_space_saucer","plus_space_lander","plus_space_rover","plus_space_satellite","plus_space_capsule","plus_space_station","plus_space_galaxy","plus_comm_card","plus_comm_pigeon","plus_comm_mailbox","plus_comm_bottle","plus_comm_plane","plus_comm_tower","plus_comm_dish","plus_comm_phone","plus_comm_tincan","plus_comm_typing","plus_comm_walkie","plus_comm_webcam","plus_glass_giraffe","plus_glass_hippo","plus_glass_kangaroo","plus_glass_koala","plus_glass_lion","plus_glass_panda","plus_glass_polar_bear"];
   const plan=await env.DB.prepare("SELECT subscription_plan,subscription_status,subscription_ends_at FROM users WHERE id=?").bind(user.id).first();
   const activePlan=(plan?.subscription_status==="active"&&(!plan.subscription_ends_at||plan.subscription_ends_at>new Date().toISOString()))?plan.subscription_plan:"free";
   const simpleEmoji=/\p{Extended_Pictographic}/u.test(key)&&key.length<=16;
   if(!allowed.includes(key)&&!/^flag-[A-Z]{2}$/.test(key)&&!simpleEmoji)return json({error:"Šī reakcija nav pieejama."},400);
   if(activePlan==="free"&&post.post_type!=="world_window"&&!simpleEmoji)return json({error:"Īpašās reakcijas pieejamas Premium abonentiem."},403);
   if(post.post_type!=="world_window"&&plusOnly.includes(key)&&activePlan!=="premium_plus")return json({error:"Šī ekskluzīvā reakcija pieejama tikai Premium Plus."},403);
   const existing=await env.DB.prepare("SELECT reaction_key FROM post_reactions WHERE post_id=? AND user_id=?").bind(params.id,user.id).first();
   if(existing?.reaction_key===key)await env.DB.prepare("DELETE FROM post_reactions WHERE post_id=? AND user_id=?").bind(params.id,user.id).run();
   else await env.DB.prepare("INSERT INTO post_reactions (post_id,user_id,reaction_key) VALUES (?,?,?) ON CONFLICT(post_id,user_id) DO UPDATE SET reaction_key=excluded.reaction_key,created_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')").bind(params.id,user.id,key).run();
   const rows=await env.DB.prepare("SELECT reaction_key,COUNT(*) AS total,SUM(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS mine FROM post_reactions WHERE post_id=? GROUP BY reaction_key").bind(user.id,params.id).all();
   const selected=existing?.reaction_key===key?null:key;
   if(selected){
    const owner=await env.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(params.id).first();
    if(owner?.user_id&&owner.user_id!==user.id){
     await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type,post_id,context_text) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),owner.user_id,user.id,"post_reaction",params.id,key).run();
     await sendPushToUser(env,owner.user_id,{badgeSync:true});
    }
   }
   return json({reactions:(rows.results||[]).map(r=>({key:r.reaction_key,count:r.total,mine:!!r.mine})),selected});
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
    await env.DB.prepare("INSERT INTO notifications (id,recipient_id,actor_id,type,post_id,comment_id,reply_id) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),parent.user_id,user.id,"comment_reply",params.id,commentId,id).run();await sendPushToUser(env,parent.user_id,{badgeSync:true});
   }
   const reply=await env.DB.prepare("SELECT r.id,r.comment_id,r.body,r.created_at,u.id AS user_id,u.display_name,u.username,u.avatar_url FROM post_comment_replies r JOIN users u ON u.id=r.user_id WHERE r.id=?").bind(id).first();
   return json({reply},201);
  }
  return json({error:"Nezināma darbība."},400);
 }
 return json({error:"Nepareiza pieprasījuma metode."},405);
}
