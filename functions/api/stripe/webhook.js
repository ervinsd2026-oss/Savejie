import { ensureAds, ensureGuestAds, activatePaidAd, activatePaidGuestAd } from "../_ads.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
function hex(bytes){return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function constantTimeEqual(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
async function verify(payload,signature,secret){
 const entries=String(signature||"").split(",").map(x=>{const i=x.indexOf("=");return [x.slice(0,i),x.slice(i+1)]});
 const timestamp=entries.find(x=>x[0]==="t")?.[1],signatures=entries.filter(x=>x[0]==="v1").map(x=>x[1]);
 if(!timestamp||!signatures.length||!/^\d+$/.test(timestamp)||Math.abs(Date.now()/1000-Number(timestamp))>300)return false;
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const digest=hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(timestamp+"."+payload)));
 return signatures.some(candidate=>constantTimeEqual(candidate,digest));
}
async function ensureEvents(db){await db.prepare("CREATE TABLE IF NOT EXISTS stripe_webhook_events (event_id TEXT PRIMARY KEY,event_type TEXT NOT NULL,processed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run()}
async function activateAdFromSession(env,session){
 if(session.payment_status!=="paid")return;
 const orderId=String(session.metadata?.order_id||session.client_reference_id||"");
 const type=String(session.metadata?.order_type||"");
 if(!orderId||!["user_ad","guest_ad"].includes(type))return;
 const table=type==="guest_ad"?"guest_ads":"ads";
 const ad=await env.DB.prepare("SELECT id,price_cents,status,payment_status,checkout_session_id FROM "+table+" WHERE id=?").bind(orderId).first();
 if(!ad)throw new Error("PAID_AD_ORDER_NOT_FOUND");
 if(Number(session.amount_total)!==Number(ad.price_cents)||String(session.currency||"").toLowerCase()!=="eur")throw new Error("PAID_AD_AMOUNT_MISMATCH");
 if(ad.checkout_session_id&&ad.checkout_session_id!==session.id)throw new Error("CHECKOUT_SESSION_MISMATCH");
 const reference=String(session.payment_intent||session.id);
 if(type==="guest_ad")await activatePaidGuestAd(env,orderId,reference);else await activatePaidAd(env,orderId,reference);
 await env.DB.prepare("UPDATE "+table+" SET checkout_session_id=NULL,checkout_url=NULL WHERE id=?").bind(orderId).run();
}
async function activateSubscription(env,session){
 if(session.payment_status!=="paid"&&session.payment_status!=="no_payment_required")return;
 const userId=String(session.metadata?.user_id||session.client_reference_id||"");
 const plan=String(session.metadata?.plan||"");
 if(!userId||!["premium","premium_plus"].includes(plan)||!session.subscription||!session.customer)return;
 await env.DB.prepare("UPDATE users SET subscription_plan=?,subscription_status='active',subscription_ends_at=NULL,stripe_customer_id=?,stripe_subscription_id=? WHERE id=?").bind(plan,session.customer,session.subscription,userId).run();
}
async function updateSubscription(env,subscription,deleted=false){
 const row=await env.DB.prepare("SELECT id FROM users WHERE stripe_subscription_id=?").bind(subscription.id).first();
 if(!row)return;
 const active=!deleted&&["active","trialing"].includes(subscription.status);
 const periodEnd=subscription.current_period_end?new Date(subscription.current_period_end*1000).toISOString():null;
 await env.DB.prepare("UPDATE users SET subscription_plan=?,subscription_status=?,subscription_ends_at=? WHERE id=?").bind(active?(subscription.metadata?.plan==="premium_plus"?"premium_plus":"premium"):"free",active?"active":"inactive",active?periodEnd:null,row.id).run();
}
async function handleEvent(env,event){
 const object=event.data?.object||{};
 if(event.type==="checkout.session.completed"||event.type==="checkout.session.async_payment_succeeded"){
  if(object.mode==="payment")await activateAdFromSession(env,object);
  if(object.mode==="subscription")await activateSubscription(env,object);
 }
 if(event.type==="customer.subscription.updated")await updateSubscription(env,object,false);
 if(event.type==="customer.subscription.deleted")await updateSubscription(env,object,true);
 if(event.type==="invoice.paid"&&object.subscription){
  const row=await env.DB.prepare("SELECT id FROM users WHERE stripe_subscription_id=?").bind(String(object.subscription)).first();
  if(row){const end=object.lines?.data?.[0]?.period?.end;await env.DB.prepare("UPDATE users SET subscription_status='active',subscription_ends_at=? WHERE id=?").bind(end?new Date(end*1000).toISOString():null,row.id).run()}
 }
 if(event.type==="invoice.payment_failed"&&object.subscription){
  const row=await env.DB.prepare("SELECT id FROM users WHERE stripe_subscription_id=?").bind(String(object.subscription)).first();
  if(row)await env.DB.prepare("UPDATE users SET subscription_status='inactive' WHERE id=?").bind(row.id).run();
 }
 if(event.type==="charge.refunded"||event.type==="charge.dispute.created"){
  const pi=String(object.payment_intent||"");
  if(pi){
   await env.DB.prepare("UPDATE ads SET status='expired',payment_status='refunded',checkout_session_id=NULL,checkout_url=NULL WHERE payment_reference=?").bind(pi).run();
   await env.DB.prepare("UPDATE guest_ads SET status='expired',payment_status='refunded',checkout_session_id=NULL,checkout_url=NULL WHERE payment_reference=?").bind(pi).run();
  }
  if(object.customer&&(event.type==="charge.dispute.created"||object.refunded===true)){
   await env.DB.prepare("UPDATE users SET subscription_plan='free',subscription_status='inactive',subscription_ends_at=NULL WHERE stripe_customer_id=?").bind(String(object.customer)).run();
  }
 }
 if(event.type==="radar.early_fraud_warning.created"){
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS stripe_risk_events (event_id TEXT PRIMARY KEY,event_type TEXT NOT NULL,object_id TEXT,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
  await env.DB.prepare("INSERT OR IGNORE INTO stripe_risk_events(event_id,event_type,object_id) VALUES(?,?,?)").bind(event.id,event.type,String(object.charge||object.id||"")).run();
 }
}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.DB||!env.STRIPE_WEBHOOK_SECRET)return json({error:"Webhook is not configured"},503);
 const payload=await request.text(),signature=request.headers.get("Stripe-Signature")||"";
 if(!(await verify(payload,signature,env.STRIPE_WEBHOOK_SECRET)))return json({error:"Invalid signature"},400);
 let event;try{event=JSON.parse(payload)}catch{return json({error:"Invalid event"},400)}
 if(!event.id||!event.type)return json({error:"Invalid event"},400);
 try{
  await ensureAds(env.DB);await ensureGuestAds(env.DB);await ensureEvents(env.DB);
  const inserted=await env.DB.prepare("INSERT OR IGNORE INTO stripe_webhook_events(event_id,event_type) VALUES(?,?)").bind(event.id,event.type).run();
  if(!inserted.meta?.changes)return json({received:true,duplicate:true});
  try{await handleEvent(env,event)}catch(error){
   await env.DB.prepare("DELETE FROM stripe_webhook_events WHERE event_id=?").bind(event.id).run();
   throw error;
  }
  return json({received:true});
 }catch(error){console.error("Savējie Stripe webhook processing error:",event.type,error.message);return json({error:"Webhook processing failed"},500)}
}
