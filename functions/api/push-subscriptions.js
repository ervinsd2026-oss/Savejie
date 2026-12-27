import { currentUser } from "./_auth.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
function publicVapidKey(jwk){
 const decode=value=>Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((value.length+3)%4)),ch=>ch.charCodeAt(0));
 const raw=Uint8Array.from([4,...decode(jwk.x),...decode(jwk.y)]);let binary="";for(const byte of raw)binary+=String.fromCharCode(byte);
 return btoa(binary).split("+").join("-").split("/").join("_").replace(/=+$/g,"");
}
async function ensure(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS push_subscriptions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,endpoint TEXT NOT NULL UNIQUE,p256dh TEXT NOT NULL,auth TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx ON push_subscriptions(user_id)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS push_vapid_keys(id TEXT PRIMARY KEY,public_key TEXT NOT NULL,private_jwk TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
 let keys=await db.prepare("SELECT public_key FROM push_vapid_keys WHERE id='primary'").first();
 if(!keys){
  const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);
  const jwk=await crypto.subtle.exportKey("jwk",pair.privateKey);
  const publicKey=publicVapidKey(jwk);
  const privateJwk=JSON.stringify({kty:jwk.kty,crv:jwk.crv,x:jwk.x,y:jwk.y,d:jwk.d});
  await db.prepare("INSERT OR IGNORE INTO push_vapid_keys(id,public_key,private_jwk) VALUES('primary',?,?)").bind(publicKey,privateJwk).run();
  keys=await db.prepare("SELECT public_key FROM push_vapid_keys WHERE id='primary'").first();
 }
 return keys;
}
export async function onRequest({request,env}){
 const user=await currentUser(request,env);if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const vapid=await ensure(env.DB);
 if(request.method==="GET")return json({publicKey:vapid.public_key,enabled:true});
 if(request.method==="POST"){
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