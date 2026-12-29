import { currentUser, isAdminUser } from "./_auth.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
const CATEGORIES=["garden","plants","home","cleaning","organizing","diy","car","bike","preserving","yard","textile","saving","eco","safety"];
async function ensureSchema(db){
 await db.prepare(\`CREATE TABLE IF NOT EXISTS community_practical_tips (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  intro TEXT NOT NULL,
  category TEXT NOT NULL,
  materials_text TEXT NOT NULL,
  steps_json TEXT NOT NULL,
  note_text TEXT NOT NULL DEFAULT '',
  image_key TEXT NOT NULL,
  image_type TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )\`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS community_practical_tips_expiry_idx ON community_practical_tips(expires_at,created_at DESC)").run();
}
function expiryIn30Days(){const d=new Date();d.setDate(d.getDate()+30);return d.toISOString()}
async function purgeExpired(env){
 const now=new Date().toISOString();
 const expired=await env.DB.prepare("SELECT id,image_key FROM community_practical_tips WHERE expires_at<=? ORDER BY expires_at LIMIT 200").bind(now).all();
 for(const row of expired.results||[])if(row.image_key&&env.MEDIA)await env.MEDIA.delete(row.image_key).catch(error=>console.error("Expired practical tip image cleanup",row.id,error));
 if(expired.results?.length)await env.DB.batch(expired.results.map(row=>env.DB.prepare("DELETE FROM community_practical_tips WHERE id=? AND expires_at<=?").bind(row.id,now)));
}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai pievienotu vai apskatītu kopienas padomus, pieslēdzies savam kontam."},401);
 await ensureSchema(env.DB);
 if(request.method==="GET"){
  if(env.MEDIA)await purgeExpired(env);
  const rows=await env.DB.prepare("SELECT t.id,t.user_id,t.title,t.intro,t.category,t.materials_text,t.steps_json,t.note_text,t.expires_at,t.created_at,u.display_name,u.username,u.avatar_url FROM community_practical_tips t JOIN users u ON u.id=t.user_id WHERE t.expires_at>? ORDER BY t.created_at DESC LIMIT 100").bind(new Date().toISOString()).all();
  return json({currentUserId:user.id,isAdmin:isAdminUser(user),tips:(rows.results||[]).map(r=>({id:r.id,user_id:r.user_id,title:r.title,intro:r.intro,category:r.category,materials:String(r.materials_text||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean),steps:JSON.parse(r.steps_json||"[]"),note:r.note_text||"",image:"/api/community-practical-tip-media/"+r.id,gallery:[],community:true,expires_at:r.expires_at,created_at:r.created_at,author:{display_name:r.display_name,username:r.username,avatar_url:r.avatar_url}}))});
 }
 if(request.method==="DELETE"){
  const id=String(new URL(request.url).searchParams.get("id")||"").trim();
  if(!id)return json({error:"Nav norādīts padoms."},400);
  const tip=await env.DB.prepare("SELECT id,user_id,image_key FROM community_practical_tips WHERE id=?").bind(id).first();
  if(!tip)return json({error:"Padoms vairs nav pieejams."},404);
  if(tip.user_id!==user.id&&!isAdminUser(user))return json({error:"Vari dzēst tikai savu padomu."},403);
  await env.DB.prepare("DELETE FROM community_practical_tips WHERE id=?").bind(id).run();
  if(env.MEDIA&&tip.image_key)await env.MEDIA.delete(tip.image_key).catch(()=>{});
  return json({ok:true,id});
 }
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.MEDIA)return json({error:"Fotoattēlu krātuve nav pieslēgta."},503);
 let form;try{form=await request.formData()}catch{return json({error:"Neizdevās nolasīt padoma pieteikumu."},400)}
 const title=String(form.get("title")||"").trim(),intro=String(form.get("intro")||"").trim(),category=String(form.get("category")||"").trim(),materials=String(form.get("materials")||"").trim(),note=String(form.get("note")||"").trim();
 let steps=[];try{steps=JSON.parse(String(form.get("steps")||"[]"))}catch{return json({error:"Pārbaudi instrukcijas soļu sarakstu."},400)}
 const image=form.get("image");
 if(title.length<3||title.length>90||intro.length<10||intro.length>500)return json({error:"Nosaukumam jābūt 3–90, bet aprakstam 10–500 rakstzīmēm."},400);
 if(!CATEGORIES.includes(category))return json({error:"Izvēlies padoma kategoriju."},400);
 if(materials.length<3||materials.length>2000)return json({error:"Norādi nepieciešamos materiālus (3–2000 rakstzīmes)."},400);
 if(!Array.isArray(steps)||steps.length<1||steps.length>30||steps.some(x=>typeof x!=="string"||x.trim().length<3||x.length>700))return json({error:"Norādi vismaz vienu pilnu instrukcijas soli (ne vairāk kā 30)."},400);
 if(note.length>1000)return json({error:"Noderīgā piezīme ir pārāk gara."},400);
 if(!image||typeof image.arrayBuffer!=="function"||!String(image.type||"").startsWith("image/")||image.size<1||image.size>8*1024*1024)return json({error:"Pievieno JPG, PNG vai WEBP fotoattēlu līdz 8 MB."},400);
 const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[image.type];if(!ext)return json({error:"Atbalstīti JPG, PNG un WEBP attēli."},400);
 const id=crypto.randomUUID(),key="community-practical-tips/"+user.id+"/"+id+"."+ext,expires=expiryIn30Days();
 await env.MEDIA.put(key,await image.arrayBuffer(),{httpMetadata:{contentType:image.type,cacheControl:"public, max-age=3600"}});
 try{
  await env.DB.prepare("INSERT INTO community_practical_tips (id,user_id,title,intro,category,materials_text,steps_json,note_text,image_key,image_type,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
   .bind(id,user.id,title,intro,category,materials,JSON.stringify(steps.map(x=>x.trim())),note,key,image.type,expires).run();
  return json({ok:true,id,expires_at:expires,message:"Tavs praktiskais padoms ir publicēts! Tas būs redzams 30 dienas."},201);
 }catch(error){await env.MEDIA.delete(key).catch(()=>{});throw error}
}
