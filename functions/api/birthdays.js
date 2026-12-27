import { currentUser } from "./_auth.js";
import { getPlan } from "./_premium.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const GIFTS=[
{id:"rose",name:"Sarkana roze",price:49,art:"https://img.mistjar.com/a/set938/icon-rose-1024.webp?v=82440aba8e",premiumFree:true,category:"free"},
{id:"bouquet",name:"Rožu pušķis",price:99,art:"https://img.mistjar.com/a/set1009/icon-flower-1024.webp?v=1fd4073df7",premiumFree:true,category:"free"},
{id:"chocolate",name:"Šokolādes konfektes",price:99,art:"https://img.mistjar.com/a/set938/icon-chocolate-box-1024.webp?v=0cd856d3f6",premiumFree:true,category:"free"},
{id:"teddy",name:"Lācītis ar sirdi",price:149,art:"https://img.mistjar.com/a/set938/icon-teddy-with-heart-1024.webp?v=b7a9d52370",premiumFree:true,category:"free"},
{id:"box",name:"Dāvanu kaste",price:249,art:"https://img.mistjar.com/a/set524/jelly-bow-icon-1024.webp?v=f0f3feeaaa",premiumFree:true,category:"free"},
{id:"luxury",name:"Zelta kronis",price:499,art:"https://img.mistjar.com/a/set524/jelly-crown-icon-1024.webp?v=d35d6da5d1",premiumFree:false,category:"premium"},
{id:"tulips",name:"Tulpju pušķis",price:99,art:"https://img.mistjar.com/a/set1009/icon-flower-1024.webp?v=1fd4073df7",premiumFree:true,category:"free"},
{id:"pinkrose",name:"Rozā roze",price:49,art:"https://img.mistjar.com/a/set938/icon-rose-1024.webp?v=82440aba8e",premiumFree:true,category:"free"},
{id:"sweetbox",name:"Saldumu izlase",price:149,art:"https://img.mistjar.com/a/set938/icon-chocolate-box-1024.webp?v=0cd856d3f6",premiumFree:true,category:"free"},
{id:"heartbear",name:"Mīļais lācītis",price:199,art:"https://img.mistjar.com/a/set938/icon-teddy-with-heart-1024.webp?v=b7a9d52370",premiumFree:true,category:"free"},
{id:"goldgift",name:"Zelta dāvanu lāde",price:699,art:"https://img.mistjar.com/a/set524/jelly-bow-icon-1024.webp?v=f0f3feeaaa",premiumFree:false,category:"premium"},
{id:"diamond",name:"Dimanta pārsteigums",price:999,art:"https://img.mistjar.com/a/set524/jelly-crown-icon-1024.webp?v=d35d6da5d1",premiumFree:false,category:"premium"},
{id:"royalbouquet",name:"Karaliskais ziedu pušķis",price:799,art:"https://img.mistjar.com/a/set1009/icon-flower-1024.webp?v=1fd4073df7",premiumFree:false,category:"premium"},
{id:"rubyheart",name:"Rubīna sirds",price:1299,art:"https://img.mistjar.com/a/set524/jelly-crown-icon-1024.webp?v=d35d6da5d1",premiumFree:false,category:"premium"},
{id:"goldenrose",name:"Zelta roze",price:899,art:"https://img.mistjar.com/a/set938/icon-rose-1024.webp?v=82440aba8e",premiumFree:false,category:"premium"}
];
async function prepare(db){
 try{await db.prepare("ALTER TABLE users ADD COLUMN birthday TEXT").run()}catch(e){if(!/duplicate column|already exists/i.test(String(e)))throw e}
 await db.prepare(`CREATE TABLE IF NOT EXISTS birthday_gifts(id TEXT PRIMARY KEY,sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,gift_id TEXT NOT NULL,visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','private')),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS birthday_gifts_recipient_idx ON birthday_gifts(recipient_id,created_at DESC)").run();
}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 try{
  await prepare(env.DB);
  if(request.method==="GET"){
   const own=await env.DB.prepare("SELECT birthday FROM users WHERE id=?").bind(me.id).first();
   const friends=await env.DB.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,u.birthday FROM friend_requests fr JOIN users u ON u.id=CASE WHEN fr.sender_id=? THEN fr.recipient_id ELSE fr.sender_id END WHERE fr.status='accepted' AND (fr.sender_id=? OR fr.recipient_id=?) ORDER BY u.display_name COLLATE NOCASE LIMIT 500`).bind(me.id,me.id,me.id).all();
   const gifts=await env.DB.prepare(`SELECT g.id,g.gift_id,g.visibility,g.created_at,g.sender_id,g.recipient_id,s.display_name AS sender_name,r.display_name AS recipient_name FROM birthday_gifts g JOIN users s ON s.id=g.sender_id JOIN users r ON r.id=g.recipient_id WHERE g.sender_id=? OR (g.recipient_id=? AND g.visibility='private') ORDER BY g.created_at DESC LIMIT 50`).bind(me.id,me.id).all();
   return json({birthday:own?.birthday||"",friends:friends.results||[],gifts:gifts.results||[],catalog:GIFTS,plan:await getPlan(me.id,env)});
  }
  if(request.method==="POST"){
   const body=await request.json().catch(()=>({}));
   if(body.action==="birthday"){
    const value=String(body.birthday||"").trim();
    if(value&&!/^\d{4}-\d{2}-\d{2}$/.test(value))return json({error:"Izvēlies derīgu dzimšanas datumu."},400);
    if(value&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)!==value)return json({error:"Izvēlies derīgu dzimšanas datumu."},400);
    await env.DB.prepare("UPDATE users SET birthday=? WHERE id=?").bind(value||null,me.id).run();
    return json({ok:true,birthday:value});
   }
   if(body.action==="send"){
    const gift=GIFTS.find(g=>g.id===String(body.giftId||""));const recipientId=String(body.recipientId||"");const visibility=body.visibility==="private"?"private":"public";
    if(!gift)return json({error:"Šāda dāvana nav atrasta."},404);
    if(!recipientId||recipientId===me.id)return json({error:"Izvēlies draugu, kuram nosūtīt dāvanu."},400);
    const friend=await env.DB.prepare("SELECT 1 FROM friend_requests WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?)) LIMIT 1").bind(me.id,recipientId,recipientId,me.id).first();
    if(!friend)return json({error:"Dāvanu var nosūtīt tikai apstiprinātam draugam."},403);
    const plan=await getPlan(me.id,env);
    const freeForPlan=plan==="premium_plus"||(plan==="premium"&&gift.premiumFree);
    if(!freeForPlan)return json({error:"Šai dāvanai nepieciešams maksājums. Maksājumu sistēma vēl nav pieslēgta, tāpēc nauda netiks iekasēta un dāvana netika nosūtīta."},402);
    const id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO birthday_gifts(id,sender_id,recipient_id,gift_id,visibility) VALUES(?,?,?,?,?)").bind(id,me.id,recipientId,gift.id,visibility).run();
    if(visibility==="public"){
     const sender=await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(me.id).first();
     const recipient=await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(recipientId).first();
     await env.DB.prepare("INSERT INTO posts(id,user_id,body) VALUES(?,?,?)").bind(crypto.randomUUID(),me.id,`🎁 ${sender?.display_name||"Draugs"} apsveica ${recipient?.display_name||"draugu"} un nosūtīja dāvanu: ${gift.name}.`).run();
    }
    await env.DB.prepare("INSERT INTO notifications(id,recipient_id,actor_id,type) VALUES(?,?,?,'birthday_gift')").bind(crypto.randomUUID(),recipientId,me.id).run().catch(()=>{});
    return json({ok:true,message:"Dāvana nosūtīta!"},201);
   }
  }
  return json({error:"Nepareiza pieprasījuma metode."},405);
 }catch(error){console.error("Savējie birthdays API:",error);return json({error:"Neizdevās ielādēt dzimšanas dienu sadaļu. Mēģini vēlreiz."},500)}
}