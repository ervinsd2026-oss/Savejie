import { currentUser } from "./_auth.js";
import { getPlan, storageAllowance, formatBytes } from "./_premium.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
const imageTypes={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
const categories=["Elektronika","Auto un transports","Māja un dārzs","Apģērbs un apavi","Bērniem","Sports un atpūta","Skaistums un veselība","Mājdzīvnieki","Pakalpojumi","Cits"];
async function ensureMarketplacePostLink(db){try{await db.prepare("ALTER TABLE posts ADD COLUMN marketplace_listing_id TEXT").run()}catch(e){}await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS posts_marketplace_listing_unique ON posts(marketplace_listing_id) WHERE marketplace_listing_id IS NOT NULL").run()}
async function ensure(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS marketplace_listings(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,title TEXT NOT NULL,description TEXT NOT NULL,category TEXT NOT NULL,price REAL,price_type TEXT NOT NULL DEFAULT 'fixed',condition TEXT NOT NULL,brand TEXT NOT NULL DEFAULT '',location TEXT NOT NULL DEFAULT '',delivery TEXT NOT NULL DEFAULT 'agreement',phone TEXT NOT NULL DEFAULT '',media_keys TEXT NOT NULL DEFAULT '[]',created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),expires_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','sold','removed')))`).run();
 try{await db.prepare("ALTER TABLE marketplace_listings ADD COLUMN phone TEXT NOT NULL DEFAULT ''").run();}catch(e){}
 await db.prepare("CREATE INDEX IF NOT EXISTS marketplace_active_idx ON marketplace_listings(status,expires_at,created_at DESC)").run();
 await ensureMarketplacePostLink(db);
}
async function cleanup(env){
 const expired=await env.DB.prepare("SELECT id,media_keys FROM marketplace_listings WHERE expires_at<=? OR status='removed'").bind(new Date().toISOString()).all();
 for(const row of expired.results||[]){for(const key of JSON.parse(row.media_keys||"[]"))if(env.MEDIA)await env.MEDIA.delete(key).catch(()=>{});}
 await env.DB.prepare("DELETE FROM posts WHERE marketplace_listing_id IN (SELECT id FROM marketplace_listings WHERE expires_at<=? OR status='removed')").bind(new Date().toISOString()).run();
 await env.DB.prepare("DELETE FROM marketplace_listings WHERE expires_at<=? OR status='removed'").bind(new Date().toISOString()).run();
}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 try{
  await ensure(env.DB);
  if(request.method==="GET"){
   await cleanup(env);
   const url=new URL(request.url),category=url.searchParams.get("category")||"",q=(url.searchParams.get("q")||"").trim().slice(0,80);
   const rows=await env.DB.prepare(`SELECT l.id,l.user_id,l.title,l.description,l.category,l.price,l.price_type,l.condition,l.brand,l.location,l.delivery,l.phone,l.media_keys,l.created_at,l.expires_at,l.status,u.username,u.display_name,u.avatar_url,u.subscription_plan,u.subscription_status FROM marketplace_listings l JOIN users u ON u.id=l.user_id WHERE l.status IN ('active','sold') AND l.expires_at>? AND (?='' OR l.category=?) AND (?='' OR l.title LIKE '%'||?||'%' OR l.description LIKE '%'||?||'%' OR l.brand LIKE '%'||?||'%' OR l.location LIKE '%'||?||'%') ORDER BY CASE WHEN l.status='active' THEN 0 ELSE 1 END,l.created_at DESC LIMIT 100`).bind(new Date().toISOString(),category,category,q,q,q,q,q).all();
   return json({listings:(rows.results||[]).map(x=>({...x,images:JSON.parse(x.media_keys||"[]").map((_,i)=>"/api/marketplace-media/"+x.id+"?image="+i),media_keys:undefined})) ,categories});
  }
  if(request.method==="POST"){
   const type=request.headers.get("content-type")||"";if(!type.includes("multipart/form-data"))return json({error:"Pievieno sludinājumu ar attēliem un informāciju."},400);
   const form=await request.formData(),title=String(form.get("title")||"").trim().slice(0,100),description=String(form.get("description")||"").trim().slice(0,3000),category=String(form.get("category")||""),condition=String(form.get("condition")||""),brand=String(form.get("brand")||"").trim().slice(0,60),location=String(form.get("location")||"").trim().slice(0,100),delivery=String(form.get("delivery")||"agreement"),phone=String(form.get("phone")||"").trim().slice(0,30),priceType=String(form.get("price_type")||"fixed"),priceRaw=String(form.get("price")||"").trim();
   if(title.length<3||description.length<10)return json({error:"Norādi nosaukumu un pilnāku aprakstu (vismaz 10 rakstzīmes)."},400);
   if(!categories.includes(category))return json({error:"Izvēlies sludinājuma kategoriju."},400);
   if(!["Jauns","Lietots — teicamā stāvoklī","Lietots — labā stāvoklī","Lietots — ar defektiem"].includes(condition))return json({error:"Norādi preces stāvokli."},400);
   if(!["fixed","negotiable","free"].includes(priceType))return json({error:"Norādi derīgu cenu."},400);
   const price=priceType==="free"?0:Number(priceRaw);if(priceType!=="free"&&(!Number.isFinite(price)||price<0||price>100000000))return json({error:"Ievadi derīgu cenu eiro."},400);
   if(!location)return json({error:"Norādi pilsētu vai atrašanās vietu."},400);
   if(!phone||!/[0-9]{5,}/.test(phone.replace(/\D/g,"")))return json({error:"Norādi derīgu telefona numuru."},400);
   if(!["agreement","pickup","delivery"].includes(delivery))return json({error:"Izvēlies saņemšanas veidu."},400);
   const files=form.getAll("images").filter(f=>f&&typeof f.arrayBuffer==="function"&&f.size>0);
   if(files.length>5)return json({error:"Pievieno ne vairāk kā 5 produkta fotogrāfijas."},400);
   if(files.length&&!env.MEDIA)return json({error:"Attēlu krātuve nav pieslēgta."},503);
   const allowance=await storageAllowance(me.id,env),plan=allowance.plan,duration=plan==="premium_plus"?30:plan==="premium"?7:1,totalSize=files.reduce((sum,f)=>sum+f.size,0);if(totalSize>allowance.available)return json({error:"Krātuves limits sasniegts. Tavs "+plan+" plāns ļauj izmantot vēl "+formatBytes(allowance.available)+". Apskati Premium plānus."},413);
   const keys=[];
   for(const file of files){const ext=imageTypes[file.type];if(!ext||file.size>8*1024*1024)return json({error:"Katram attēlam jābūt JPG, PNG vai WEBP formātā un līdz 8 MB."},400);}
   const id=crypto.randomUUID();
   try{
    for(let i=0;i<files.length;i++){const file=files[i],key="marketplace/"+me.id+"/"+id+"/"+i+"."+imageTypes[file.type];await env.MEDIA.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type,cacheControl:"private, max-age=300"}});keys.push(key);}
    const now=new Date(),expires=new Date(now.getTime()+duration*86400000).toISOString();
    await env.DB.prepare("INSERT INTO marketplace_listings(id,user_id,title,description,category,price,price_type,condition,brand,location,delivery,phone,media_keys,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,me.id,title,description,category,price,priceType,condition,brand,location,delivery,phone,JSON.stringify(keys),expires).run();
    const feedPostId=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO posts (id,user_id,body,media_key,media_type,marketplace_listing_id) VALUES (?,?,?,NULL,NULL,?)").bind(feedPostId,me.id,"Jauns sludinājums Savējo tirgū: "+title,id).run();
   }catch(e){await env.DB.prepare("DELETE FROM posts WHERE marketplace_listing_id=?").bind(id).run().catch(()=>{});await env.DB.prepare("DELETE FROM marketplace_listings WHERE id=? AND user_id=?").bind(id,me.id).run().catch(()=>{});for(const key of keys)if(env.MEDIA)await env.MEDIA.delete(key).catch(()=>{});throw e;}
   return json({ok:true,id,expires_at:new Date(Date.now()+duration*86400000).toISOString(),duration,plan},201);
  }
  if(request.method==="PUT"){
   const form=await request.formData(),id=String(form.get("id")||"");
   const old=await env.DB.prepare("SELECT id,media_keys FROM marketplace_listings WHERE id=? AND user_id=?").bind(id,me.id).first();
   if(!old)return json({error:"Sludinājums nav atrasts."},404);
   const title=String(form.get("title")||"").trim().slice(0,100),description=String(form.get("description")||"").trim().slice(0,3000),category=String(form.get("category")||""),condition=String(form.get("condition")||""),brand=String(form.get("brand")||"").trim().slice(0,60),location=String(form.get("location")||"").trim().slice(0,100),delivery=String(form.get("delivery")||"agreement"),phone=String(form.get("phone")||"").trim().slice(0,30),priceType=String(form.get("price_type")||"fixed"),priceRaw=String(form.get("price")||"").trim();
   if(title.length<3||description.length<10)return json({error:"Norādi nosaukumu un pilnāku aprakstu."},400);
   if(!categories.includes(category))return json({error:"Izvēlies sludinājuma kategoriju."},400);
   if(!["Jauns","Lietots — teicamā stāvoklī","Lietots — labā stāvoklī","Lietots — ar defektiem"].includes(condition))return json({error:"Norādi preces stāvokli."},400);
   if(!["fixed","negotiable","free"].includes(priceType))return json({error:"Norādi derīgu cenu."},400);
   const price=priceType==="free"?0:Number(priceRaw);if(priceType!=="free"&&(!Number.isFinite(price)||price<0||price>100000000))return json({error:"Ievadi derīgu cenu eiro."},400);
   if(!location)return json({error:"Norādi pilsētu vai atrašanās vietu."},400);
   if(!phone||!/[0-9]{5,}/.test(phone.replace(/\D/g,"")))return json({error:"Norādi derīgu telefona numuru."},400);
   if(!["agreement","pickup","delivery"].includes(delivery))return json({error:"Izvēlies saņemšanas veidu."},400);
   let keys=JSON.parse(old.media_keys||"[]");
   const files=form.getAll("images").filter(file=>file&&typeof file.arrayBuffer==="function"&&file.size>0);
   if(files.length>5)return json({error:"Pievieno ne vairāk kā 5 fotogrāfijas."},400);
   if(files.length){
    if(!env.MEDIA)return json({error:"Attēlu krātuve nav pieslēgta."},503);
    for(const file of files)if(!imageTypes[file.type]||file.size>8*1024*1024)return json({error:"Katram attēlam jābūt JPG, PNG vai WEBP formātā un līdz 8 MB."},400);
    const allowance=await storageAllowance(me.id,env),oldBytes=await Promise.all(keys.map(async key=>(await env.MEDIA.head(key))?.size||0)),newBytes=files.reduce((sum,file)=>sum+file.size,0);
    if(newBytes>allowance.available+oldBytes.reduce((sum,n)=>sum+n,0))return json({error:"Krātuves limits sasniegts. Apskati Premium plānus."},413);
    const newKeys=[];
    try{for(let i=0;i<files.length;i++){const file=files[i],key="marketplace/"+me.id+"/"+id+"/"+crypto.randomUUID()+"-"+i+"."+imageTypes[file.type];await env.MEDIA.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type,cacheControl:"private, max-age=300"}});newKeys.push(key);}}
    catch(e){for(const key of newKeys)await env.MEDIA.delete(key).catch(()=>{});throw e;}
    for(const key of keys)await env.MEDIA.delete(key).catch(()=>{});
    keys=newKeys;
   }
   await env.DB.prepare("UPDATE marketplace_listings SET title=?,description=?,category=?,price=?,price_type=?,condition=?,brand=?,location=?,delivery=?,phone=?,media_keys=? WHERE id=? AND user_id=?").bind(title,description,category,price,priceType,condition,brand,location,delivery,phone,JSON.stringify(keys),id,me.id).run();
   await env.DB.prepare("UPDATE posts SET body=? WHERE marketplace_listing_id=? AND user_id=?").bind("Jauns sludinājums Savējo tirgū: "+title,id,me.id).run();
   return json({ok:true});
  }
  if(request.method==="DELETE"){
   const data=await request.json().catch(()=>({})),id=String(data.id||"");
   const row=await env.DB.prepare("SELECT id,media_keys FROM marketplace_listings WHERE id=? AND user_id=?").bind(id,me.id).first();
   if(!row)return json({error:"Sludinājums nav atrasts."},404);
   for(const key of JSON.parse(row.media_keys||"[]"))if(env.MEDIA)await env.MEDIA.delete(key).catch(()=>{});
   await env.DB.prepare("DELETE FROM posts WHERE marketplace_listing_id=?").bind(id).run();
   await env.DB.prepare("DELETE FROM marketplace_listings WHERE id=? AND user_id=?").bind(id,me.id).run();
   return json({ok:true});
  }
  if(request.method==="PATCH"){
   const data=await request.json().catch(()=>({})),id=String(data.id||""),status=String(data.status||"");
   if(status!=="sold")return json({error:"Neatbalstīts statuss."},400);
   const result=await env.DB.prepare("UPDATE marketplace_listings SET status='sold' WHERE id=? AND user_id=? AND status='active'").bind(id,me.id).run();
   if(!result.meta?.changes)return json({error:"Aktīvs sludinājums nav atrasts."},404);
   return json({ok:true});
  }
  return json({error:"Nepareiza pieprasījuma metode."},405);
 }catch(e){console.error("marketplace API",e);return json({error:"Neizdevās apstrādāt sludinājumu."},500)}
}