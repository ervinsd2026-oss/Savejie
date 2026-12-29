import { currentUser, isAdminUser } from "./_auth.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
const CATEGORIES=["Dekori","Kartītes","Rotas","Foto dāvanas","Šūšana","Iesaiņošana","Papīra darbi","Augi","Virtuve","Pašaprūpe"];
async function ensureSchema(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS community_handmade_ideas (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  cost_text TEXT NOT NULL DEFAULT '',
  materials_text TEXT NOT NULL,
  steps_json TEXT NOT NULL,
  image_key TEXT NOT NULL,
  image_type TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS community_handmade_expiry_idx ON community_handmade_ideas(expires_at,created_at DESC)").run();
}
function expiryIn30Days(){const d=new Date();d.setDate(d.getDate()+30);return d.toISOString()}
async function purgeExpired(env){
 const now=new Date().toISOString();
 const expired=await env.DB.prepare("SELECT id,image_key FROM community_handmade_ideas WHERE expires_at<=? ORDER BY expires_at LIMIT 200").bind(now).all();
 for(const row of expired.results||[])if(row.image_key)await env.MEDIA.delete(row.image_key).catch(error=>console.error("Expired handmade image cleanup",row.id,error));
 if(expired.results?.length)await env.DB.batch(expired.results.map(row=>env.DB.prepare("DELETE FROM community_handmade_ideas WHERE id=? AND expires_at<=?").bind(row.id,now)));
}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai pievienotu vai apskatītu kopienas idejas, pieslēdzies savam kontam."},401);
 await ensureSchema(env.DB);
 if(request.method==="GET"){
  if(env.MEDIA)await purgeExpired(env);
  const rows=await env.DB.prepare("SELECT i.id,i.user_id,i.title,i.description,i.category,i.cost_text,i.materials_text,i.steps_json,i.expires_at,i.created_at,u.display_name,u.username,u.avatar_url FROM community_handmade_ideas i JOIN users u ON u.id=i.user_id WHERE i.expires_at>? ORDER BY i.created_at DESC LIMIT 100").bind(new Date().toISOString()).all();
  return json({currentUserId:user.id,isAdmin:isAdminUser(user),ideas:(rows.results||[]).map(r=>({id:r.id,user_id:r.user_id,title:r.title,description:r.description,category:r.category,cost:r.cost_text||"Nav norādītas",materials:r.materials_text,steps:JSON.parse(r.steps_json||"[]"),images:["/api/community-handmade-media/"+r.id],image:"/api/community-handmade-media/"+r.id,community:true,expires_at:r.expires_at,created_at:r.created_at,author:{display_name:r.display_name,username:r.username,avatar_url:r.avatar_url}}))});
 }
 if(request.method==="DELETE"){
  const id=String(new URL(request.url).searchParams.get("id")||"").trim();
  if(!id)return json({error:"Nav norādīta ideja."},400);
  const idea=await env.DB.prepare("SELECT id,user_id,image_key FROM community_handmade_ideas WHERE id=?").bind(id).first();
  if(!idea)return json({error:"Ideja vairs nav pieejama."},404);
  if(idea.user_id!==user.id&&!isAdminUser(user))return json({error:"Vari dzēst tikai savu ideju."},403);
  await env.DB.prepare("DELETE FROM community_handmade_ideas WHERE id=?").bind(id).run();
  if(env.MEDIA&&idea.image_key)await env.MEDIA.delete(idea.image_key).catch(()=>{});
  return json({ok:true,id});
 }
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.MEDIA)return json({error:"Fotoattēlu krātuve nav pieslēgta."},503);
 let form;try{form=await request.formData()}catch{return json({error:"Neizdevās nolasīt idejas pieteikumu."},400)}
 const title=String(form.get("title")||"").trim(),description=String(form.get("description")||"").trim(),category=String(form.get("category")||"").trim(),cost=String(form.get("cost")||"").trim(),materials=String(form.get("materials")||"").trim();
 let steps=[];try{steps=JSON.parse(String(form.get("steps")||"[]"))}catch{return json({error:"Pārbaudi pagatavošanas soļu sarakstu."},400)}
 const image=form.get("image");
 if(title.length<3||title.length>90||description.length<10||description.length>500)return json({error:"Nosaukumam jābūt 3–90, bet aprakstam 10–500 rakstzīmēm."},400);
 if(!CATEGORIES.includes(category))return json({error:"Izvēlies idejas kategoriju."},400);
 if(materials.length<3||materials.length>2000)return json({error:"Norādi nepieciešamos materiālus (3–2000 rakstzīmes)."},400);
 if(!Array.isArray(steps)||steps.length<1||steps.length>25||steps.some(x=>typeof x!=="string"||x.trim().length<3||x.length>700))return json({error:"Norādi vismaz vienu pilnu pagatavošanas soli (ne vairāk kā 25)."},400);
 if(cost.length>60)return json({error:"Izmaksu apraksts ir pārāk garš."},400);
 if(!image||typeof image.arrayBuffer!=="function"||!String(image.type||"").startsWith("image/")||image.size<1||image.size>8*1024*1024)return json({error:"Pievieno JPG, PNG vai WEBP fotoattēlu līdz 8 MB."},400);
 const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[image.type];if(!ext)return json({error:"Atbalstīti JPG, PNG un WEBP attēli."},400);
 const id=crypto.randomUUID(),key="community-handmade/"+user.id+"/"+id+"."+ext,expires=expiryIn30Days();
 await env.MEDIA.put(key,await image.arrayBuffer(),{httpMetadata:{contentType:image.type,cacheControl:"public, max-age=3600"}});
 try{
  await env.DB.prepare("INSERT INTO community_handmade_ideas (id,user_id,title,description,category,cost_text,materials_text,steps_json,image_key,image_type,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
   .bind(id,user.id,title,description,category,cost,materials,JSON.stringify(steps.map(x=>x.trim())),key,image.type,expires).run();
  return json({ok:true,id,expires_at:expires,message:"Tava ideja ir publicēta! Tā būs redzama 30 dienas."},201);
 }catch(error){await env.MEDIA.delete(key).catch(()=>{});throw error}
}
