import { currentUser } from "./_auth.js";
import { getPlan } from "./_premium.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
async function ensureSchema(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS community_recipes (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
  prep_minutes INTEGER NOT NULL, servings INTEGER NOT NULL, kcal INTEGER NOT NULL,
  cost_cents INTEGER NOT NULL, ingredients_json TEXT NOT NULL, steps_json TEXT NOT NULL,
  image_key TEXT NOT NULL, image_type TEXT NOT NULL, expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS community_recipes_expiry_idx ON community_recipes(expires_at,created_at DESC)").run();
}
function expiryFor(days){const d=new Date();if(days===7)d.setDate(d.getDate()+7);else if(days===30)d.setMonth(d.getMonth()+1);else if(days===60)d.setMonth(d.getMonth()+2);return d.toISOString()}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai pievienotu vai apskatītu kopienas receptes, pieslēdzies savam kontam."},401);
 await ensureSchema(env.DB);
 if(request.method==="GET"){
  await env.DB.prepare("DELETE FROM community_recipes WHERE expires_at<=?").bind(new Date().toISOString()).run();
  const rows=await env.DB.prepare("SELECT r.id,r.user_id,r.title,r.description,r.category,r.prep_minutes,r.servings,r.kcal,r.cost_cents,r.ingredients_json,r.steps_json,r.expires_at,r.created_at,u.display_name,u.username,u.avatar_url FROM community_recipes r JOIN users u ON u.id=r.user_id WHERE r.expires_at>? ORDER BY r.created_at DESC LIMIT 100").bind(new Date().toISOString()).all();
  return json({plan:await getPlan(user.id,env),recipes:(rows.results||[]).map(r=>({...r,time:r.prep_minutes,ingredients:JSON.parse(r.ingredients_json||"[]").map(x=>[x.name,x.amount,""]),steps:JSON.parse(r.steps_json||"[]"),image:r.image_url||("/api/community-recipe-media/"+r.id),intro:r.description,protein:0,difficulty:"Kopienas recepte",tag:"Lietotāja recepte",cost:"~"+(r.cost_cents/100).toFixed(2).replace(".",",")+" €",image_url:"/api/community-recipe-media/"+r.id,community:true}))});
 }
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.MEDIA)return json({error:"Fotoattēlu krātuve nav pieslēgta."},503);
 const plan=await getPlan(user.id,env);
 let form;try{form=await request.formData()}catch{return json({error:"Neizdevās nolasīt receptes pieteikumu."},400)}
 const title=String(form.get("title")||"").trim(),description=String(form.get("description")||"").trim(),category=String(form.get("category")||"").trim();
 const prep=Number(form.get("prep_minutes")),servings=Number(form.get("servings")),kcal=Number(form.get("kcal")),cost=Number(form.get("cost")),days=Number(form.get("visibility_days"));
 let ingredients=[],steps=[];try{ingredients=JSON.parse(String(form.get("ingredients")||"[]"));steps=JSON.parse(String(form.get("steps")||"[]"))}catch{return json({error:"Pārbaudi sastāvdaļu un pagatavošanas soļu sarakstu."},400)}
 const image=form.get("image");
 if(title.length<3||title.length>90||description.length<10||description.length>500)return json({error:"Nosaukumam jābūt 3–90, bet aprakstam 10–500 rakstzīmēm."},400);
 if(!["Brokastis","Pusdienas","Vakariņas","Lēti","Veselīgi","Veģetāri"].includes(category))return json({error:"Izvēlies receptes kategoriju."},400);
 if(!Number.isInteger(prep)||prep<1||prep>600||!Number.isInteger(servings)||servings<1||servings>30||!Number.isInteger(kcal)||kcal<1||kcal>5000||!Number.isFinite(cost)||cost<0||cost>1000)return json({error:"Pārbaudi gatavošanas laiku, porciju skaitu, kalorijas un porcijas cenu."},400);
 if(!Array.isArray(ingredients)||ingredients.length<1||ingredients.length>40||ingredients.some(x=>!x||typeof x.name!=="string"||!x.name.trim()||typeof x.amount!=="string"||!x.amount.trim()))return json({error:"Norādi vismaz vienu sastāvdaļu un tās daudzumu."},400);
 if(!Array.isArray(steps)||steps.length<1||steps.length>30||steps.some(x=>typeof x!=="string"||x.trim().length<3))return json({error:"Norādi vismaz vienu pilnu pagatavošanas soli."},400);
 const allowed=plan==="premium_plus"?[7,30,60]:plan==="premium"?[7,30]:[7];
 if(!allowed.includes(days))return json({error:plan==="free"?"Free plānā recepte var būt redzama 7 dienas. Premium vai Premium Plus plānā pieejams ilgāks publicēšanas laiks.": "Izvēlētais publicēšanas ilgums nav pieejams tavam abonementam."},403);
 if(!image||typeof image.arrayBuffer!=="function"||!String(image.type||"").startsWith("image/")||image.size<1||image.size>8*1024*1024)return json({error:"Pievieno JPG, PNG vai WEBP fotoattēlu līdz 8 MB."},400);
 const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[image.type];if(!ext)return json({error:"Atbalstīti JPG, PNG un WEBP attēli."},400);
 const id=crypto.randomUUID(),key="community-recipes/"+user.id+"/"+id+"."+ext;
 await env.MEDIA.put(key,await image.arrayBuffer(),{httpMetadata:{contentType:image.type,cacheControl:"public, max-age=3600"}});
 try{
  await env.DB.prepare("INSERT INTO community_recipes (id,user_id,title,description,category,prep_minutes,servings,kcal,cost_cents,ingredients_json,steps_json,image_key,image_type,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
   .bind(id,user.id,title,description,category,prep,servings,kcal,Math.round(cost*100),JSON.stringify(ingredients.map(x=>({name:x.name.trim().slice(0,100),amount:x.amount.trim().slice(0,60)}))),JSON.stringify(steps.map(x=>x.trim().slice(0,500))),key,image.type,expiryFor(days)).run();
 }catch(error){await env.MEDIA.delete(key);throw error}
 return json({ok:true,id,expires_at:expiryFor(days),message:"Recepte veiksmīgi publicēta!"},201);
}
