import { currentUser, isAdminUser } from "./_auth.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
const DEFAULT_OPTIONS=[
 {days:7,price_cents:0},
 {days:30,price_cents:299},
 {days:60,price_cents:499},
 {days:180,price_cents:999}
];
async function ensureSchema(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS community_recipes (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
  prep_minutes INTEGER NOT NULL, servings INTEGER NOT NULL, kcal INTEGER NOT NULL,
  cost_cents INTEGER NOT NULL, ingredients_json TEXT NOT NULL, steps_json TEXT NOT NULL,
  image_key TEXT NOT NULL, image_type TEXT NOT NULL, visibility_days INTEGER NOT NULL DEFAULT 7,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )`).run();
 const columns=await db.prepare("PRAGMA table_info(community_recipes)").all();
 if(!(columns.results||[]).some(c=>c.name==="visibility_days"))await db.prepare("ALTER TABLE community_recipes ADD COLUMN visibility_days INTEGER NOT NULL DEFAULT 7").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS community_recipes_expiry_idx ON community_recipes(expires_at,created_at DESC)").run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS community_recipe_orders_live (
  id TEXT PRIMARY KEY, recipe_id TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payload_json TEXT NOT NULL, image_key TEXT NOT NULL, image_type TEXT NOT NULL,
  visibility_days INTEGER NOT NULL, amount_cents INTEGER NOT NULL,
  checkout_session_id TEXT, checkout_url TEXT, status TEXT NOT NULL DEFAULT 'pending',
  payment_reference TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), paid_at TEXT
 )`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS community_recipe_orders_live_user_idx ON community_recipe_orders_live(user_id,created_at DESC)").run();
 await db.prepare(`CREATE TABLE IF NOT EXISTS community_recipe_settings (
  id INTEGER PRIMARY KEY CHECK(id=1), options_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )`).run();
 await db.prepare("INSERT OR IGNORE INTO community_recipe_settings(id,options_json) VALUES(1,?)").bind(JSON.stringify(DEFAULT_OPTIONS)).run();
}
function expiryFor(days){const d=new Date();d.setDate(d.getDate()+days);return d.toISOString()}
function validOptions(value){
 if(!Array.isArray(value)||value.length<1||value.length>8)return null;
 const out=value.map(x=>({days:Number(x.days),price_cents:Number(x.price_cents)}));
 if(out.some(x=>!Number.isInteger(x.days)||x.days<1||x.days>3650||!Number.isInteger(x.price_cents)||x.price_cents<0||x.price_cents>1000000))return null;
 if(new Set(out.map(x=>x.days)).size!==out.length||out.filter(x=>x.price_cents===0).length!==1)return null;
 return out.sort((a,b)=>a.days-b.days);
}
async function getOptions(db){
 const row=await db.prepare("SELECT options_json FROM community_recipe_settings WHERE id=1").first();
 try{return validOptions(JSON.parse(row?.options_json||""))||DEFAULT_OPTIONS}catch{return DEFAULT_OPTIONS}
}
async function stripeRequest(path,secret,body,idempotencyKey){
 const response=await fetch("https://api.stripe.com"+path,{method:body?"POST":"GET",headers:{authorization:"Bearer "+secret.trim(),...(body?{"content-type":"application/x-www-form-urlencoded","idempotency-key":idempotencyKey}:{})},body:body?.toString(),signal:AbortSignal.timeout(15000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error?.message||"Stripe pieprasījums neizdevās.");
 return data;
}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai pievienotu vai apskatītu kopienas receptes, pieslēdzies savam kontam."},401);
 await ensureSchema(env.DB);
 const options=await getOptions(env.DB);
 if(request.method==="GET"){
  const rows=await env.DB.prepare("SELECT r.id,r.user_id,r.title,r.description,r.category,r.prep_minutes,r.servings,r.kcal,r.cost_cents,r.ingredients_json,r.steps_json,r.visibility_days,r.expires_at,r.created_at,u.display_name,u.username,u.avatar_url FROM community_recipes r JOIN users u ON u.id=r.user_id WHERE r.expires_at>? ORDER BY r.created_at DESC LIMIT 100").bind(new Date().toISOString()).all();
  return json({paymentsEnabled:/^sk_live_/.test(String(env.STRIPE_SECRET_KEY||"").trim())&&!!String(env.STRIPE_WEBHOOK_SECRET||"").trim(),isAdmin:isAdminUser(user),currentUserId:user.id,visibilityOptions:options,recipes:(rows.results||[]).map(r=>({...r,time:r.prep_minutes,ingredients:JSON.parse(r.ingredients_json||"[]").map(x=>[x.name,x.amount,""]),steps:JSON.parse(r.steps_json||"[]"),image:"/api/community-recipe-media/"+r.id,intro:r.description,protein:0,difficulty:"Kopienas recepte",tag:"Lietotāja recepte",cost:"~"+(r.cost_cents/100).toFixed(2).replace(".",",")+" €",image_url:"/api/community-recipe-media/"+r.id,community:true}))});
 }
 if(request.method==="PUT"){
  if(!isAdminUser(user))return json({error:"Šo iestatījumu var mainīt tikai administrators."},403);
  let body;try{body=await request.json()}catch{return json({error:"Nepareizs iestatījumu formāts."},400)}
  const next=validOptions(body.visibilityOptions);
  if(!next)return json({error:"Norādi 1–8 unikālus redzamības termiņus (1–3650 dienas), cenas un tieši vienu bezmaksas variantu."},400);
  await env.DB.prepare("UPDATE community_recipe_settings SET options_json=?,updated_at=? WHERE id=1").bind(JSON.stringify(next),new Date().toISOString()).run();
  return json({ok:true,visibilityOptions:next});
 }
 if(request.method==="DELETE"){
  const id=String(new URL(request.url).searchParams.get("id")||"").trim();
  if(!id)return json({error:"Nav norādīta recepte."},400);
  const recipe=await env.DB.prepare("SELECT id,user_id,image_key FROM community_recipes WHERE id=?").bind(id).first();
  if(!recipe)return json({error:"Recepte vairs nav pieejama."},404);
  if(recipe.user_id!==user.id&&!isAdminUser(user))return json({error:"Vari dzēst tikai savu recepti."},403);
  await env.DB.prepare("DELETE FROM community_recipes WHERE id=?").bind(id).run();
  await env.DB.prepare("DELETE FROM community_recipe_orders_live WHERE recipe_id=? AND status='pending'").bind(id).run();
  if(env.MEDIA&&recipe.image_key)await env.MEDIA.delete(recipe.image_key).catch(()=>{});
  return json({ok:true,id});
 }
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.MEDIA)return json({error:"Fotoattēlu krātuve nav pieslēgta."},503);
 let form;try{form=await request.formData()}catch{return json({error:"Neizdevās nolasīt receptes pieteikumu."},400)}
 const title=String(form.get("title")||"").trim(),description=String(form.get("description")||"").trim(),category=String(form.get("category")||"").trim();
 const prep=Number(form.get("prep_minutes")),servings=Number(form.get("servings")),kcal=Number(form.get("kcal")),cost=Number(form.get("cost")),days=Number(form.get("visibility_days"));
 let ingredients=[],steps=[];try{ingredients=JSON.parse(String(form.get("ingredients")||"[]"));steps=JSON.parse(String(form.get("steps")||"[]"))}catch{return json({error:"Pārbaudi sastāvdaļu un pagatavošanas soļu sarakstu."},400)}
 const image=form.get("image"),option=options.find(x=>x.days===days);
 if(title.length<3||title.length>90||description.length<10||description.length>500)return json({error:"Nosaukumam jābūt 3–90, bet aprakstam 10–500 rakstzīmēm."},400);
 if(!["Brokastis","Pusdienas","Vakariņas","Lēti","Veselīgi","Veģetāri"].includes(category))return json({error:"Izvēlies receptes kategoriju."},400);
 if(!Number.isInteger(prep)||prep<1||prep>600||!Number.isInteger(servings)||servings<1||servings>30||!Number.isInteger(kcal)||kcal<1||kcal>5000||!Number.isFinite(cost)||cost<0||cost>1000)return json({error:"Pārbaudi gatavošanas laiku, porciju skaitu, kalorijas un porcijas cenu."},400);
 if(!Array.isArray(ingredients)||ingredients.length<1||ingredients.length>40||ingredients.some(x=>!x||typeof x.name!=="string"||!x.name.trim()||typeof x.amount!=="string"||!x.amount.trim()))return json({error:"Norādi vismaz vienu sastāvdaļu un tās daudzumu."},400);
 if(!Array.isArray(steps)||steps.length<1||steps.length>30||steps.some(x=>typeof x!=="string"||x.trim().length<3))return json({error:"Norādi vismaz vienu pilnu pagatavošanas soli."},400);
 if(!option)return json({error:"Izvēlētais redzamības termiņš vairs nav pieejams. Atjauno lapu un izvēlies vēlreiz."},400);
 if(!image||typeof image.arrayBuffer!=="function"||!String(image.type||"").startsWith("image/")||image.size<1||image.size>8*1024*1024)return json({error:"Pievieno JPG, PNG vai WEBP fotoattēlu līdz 8 MB."},400);
 const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[image.type];if(!ext)return json({error:"Atbalstīti JPG, PNG un WEBP attēli."},400);
 const recipeId=crypto.randomUUID(),key="community-recipes/"+user.id+"/"+recipeId+"."+ext;
 const payload={title,description,category,prep_minutes:prep,servings,kcal,cost_cents:Math.round(cost*100),ingredients:ingredients.map(x=>({name:x.name.trim().slice(0,100),amount:x.amount.trim().slice(0,60)})),steps:steps.map(x=>x.trim().slice(0,500))};
 await env.MEDIA.put(key,await image.arrayBuffer(),{httpMetadata:{contentType:image.type,cacheControl:"public, max-age=3600"}});
 if(option.price_cents===0){
  try{
   const expires=expiryFor(days);
   await env.DB.prepare("INSERT INTO community_recipes (id,user_id,title,description,category,prep_minutes,servings,kcal,cost_cents,ingredients_json,steps_json,image_key,image_type,visibility_days,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(recipeId,user.id,payload.title,payload.description,payload.category,payload.prep_minutes,payload.servings,payload.kcal,payload.cost_cents,JSON.stringify(payload.ingredients),JSON.stringify(payload.steps),key,image.type,days,expires).run();
   return json({ok:true,id:recipeId,expires_at:expires,message:"Recepte publicēta! Tā būs redzama "+days+" dienas."},201);
  }catch(error){await env.MEDIA.delete(key).catch(()=>{});throw error}
 }
 const stripeSecret=String(env.STRIPE_SECRET_KEY||"").trim();
 if(!/^sk_live_/.test(stripeSecret)||!String(env.STRIPE_WEBHOOK_SECRET||"").trim()){await env.MEDIA.delete(key).catch(()=>{});return json({error:"Stripe Live maksājumi vēl nav pilnībā konfigurēti. Pārbaudi Live API un webhook atslēgas."},503)}
 const orderId=crypto.randomUUID(),amount=option.price_cents;
 try{
  await env.DB.prepare("INSERT INTO community_recipe_orders_live (id,recipe_id,user_id,payload_json,image_key,image_type,visibility_days,amount_cents) VALUES (?,?,?,?,?,?,?,?)").bind(orderId,recipeId,user.id,JSON.stringify(payload),key,image.type,days,amount).run();
  const origin=new URL(request.url).origin,checkout=new URLSearchParams();
  checkout.set("mode","payment");
  checkout.set("success_url",origin+"/?recipe_payment=success&session_id={CHECKOUT_SESSION_ID}");
  checkout.set("cancel_url",origin+"/?recipe_payment=cancelled");
  checkout.set("client_reference_id",orderId);
  checkout.set("line_items[0][quantity]","1");
  checkout.set("line_items[0][price_data][currency]","eur");
  checkout.set("line_items[0][price_data][unit_amount]",String(amount));
  checkout.set("line_items[0][price_data][product_data][name]","Savējie — receptes redzamība");
  checkout.set("line_items[0][price_data][product_data][description]",days+" dienas");
  checkout.set("metadata[order_type]","community_recipe_visibility");
  checkout.set("metadata[order_id]",orderId);
  checkout.set("metadata[recipe_id]",recipeId);
  checkout.set("metadata[user_id]",user.id);
  checkout.set("metadata[visibility_days]",String(days));
  checkout.set("payment_intent_data[metadata][order_id]",orderId);
  const session=await stripeRequest("/v1/checkout/sessions",stripeSecret,checkout,orderId);
  if(!session.id||!session.url)throw new Error("Stripe neatgrieza Checkout saiti.");
  await env.DB.prepare("UPDATE community_recipe_orders_live SET checkout_session_id=?,checkout_url=? WHERE id=? AND status='pending'").bind(session.id,session.url,orderId).run();
  return json({ok:true,checkout:true,url:session.url,amount_cents:amount},200);
 }catch(error){
  // Keep the pending order and its image: a network timeout can happen after Stripe
  // has created the live Checkout Session, in which case its webhook must still fulfill it.
  console.error("Community recipe Live checkout outcome requires webhook/retry reconciliation:",error.message);
  return json({error:"Neizdevās saņemt maksājuma saites apstiprinājumu. Ja maksājums tomēr tika izveidots, recepte tiks aktivizēta tikai pēc Stripe apstiprinājuma."},502);
 }
}
