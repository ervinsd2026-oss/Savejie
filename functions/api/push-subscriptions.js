import { currentUser } from "./_auth.js";
const VAPID_PUBLIC_KEY="BZnpNzPATDrK8djrVmfFeEFyFqoQEsms7UVOGeVUlq7sxz8cYfpCtITKIHyXF5g5XvGoZfWZ62ncctDOPh41doM";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
async function ensure(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS push_subscriptions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx ON push_subscriptions(user_id)").run();
}
export async function onRequest({request,env}){
 const user=await currentUser(request,env);if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 await ensure(env.DB);
 if(request.method==="GET")return json({publicKey:VAPID_PUBLIC_KEY,enabled:true});
 if(request.method==="POST"){
  if(!VAPID_PUBLIC_KEY)return json({error:"Telefona paziņojumi vēl nav konfigurēti."},503);
  const body=await request.json().catch(()=>({}));const sub=body.subscription||{};
  const endpoint=String(sub.endpoint||"");const p256dh=String(sub.keys?.p256dh||"");const auth=String(sub.keys?.auth||"");
  let host="";try{host=new URL(endpoint).hostname.toLowerCase()}catch{}const allowed=host==="fcm.googleapis.com"||host.endsWith(".push.services.mozilla.com")||host==="push.services.mozilla.com"||host.endsWith(".push.apple.com")||host.endsWith(".notify.windows.com");
  if(!endpoint.startsWith("https://")||!allowed||endpoint.length>2048||!p256dh||!auth)return json({error:"Paziņojumu abonementa dati nav derīgi."},400);
  await env.DB.prepare("INSERT INTO push_subscriptions(id,user_id,endpoint,p256dh,auth) VALUES(?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth").bind(crypto.randomUUID(),user.id,endpoint,p256dh,auth).run();
  return json({ok:true});
 }
 if(request.method==="DELETE"){
  const body=await request.json().catch(()=>({}));const endpoint=String(body.endpoint||"");
  await env.DB.prepare("DELETE FROM push_subscriptions WHERE user_id=? AND endpoint=?").bind(user.id,endpoint).run();
  return json({ok:true});
 }
 return json({error:"Nepareiza metode."},405);
}