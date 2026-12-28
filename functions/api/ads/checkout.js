import { currentUser } from "../_auth.js";
import { ensureAds, ensureGuestAds } from "../_ads.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
function integrationId(prefix){const alphabet="abcdefghijklmnopqrstuvwxyz";const bytes=crypto.getRandomValues(new Uint8Array(8));return prefix+"_"+Array.from(bytes,b=>alphabet[b%alphabet.length]).join("")}
function hasLiveStripeKey(env){return typeof env.STRIPE_SECRET_KEY==="string"&&/^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY.trim())}
async function stripeRequest(path,secret,body){
 const response=await fetch("https://api.stripe.com"+path,{method:body?"POST":"GET",headers:{authorization:"Bearer "+secret.trim(),...(body?{"content-type":"application/x-www-form-urlencoded"}:{})},body:body?.toString()});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error?.message||"Stripe pieprasījums neizdevās.");
 return data;
}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.DB||!hasLiveStripeKey(env)||!env.STRIPE_WEBHOOK_SECRET)return json({error:"Maksājumu sistēma nav pilnībā konfigurēta."},503);
 let body;try{body=await request.json()}catch{return json({error:"Nepareizs pieprasījums."},400)}
 const id=String(body.id||"").trim(),guest=body.guest===true,email=String(body.contactEmail||"").trim().toLowerCase();
 if(!id)return json({error:"Pasūtījums nav norādīts."},400);
 try{
  await ensureAds(env.DB);await ensureGuestAds(env.DB);
  const me=guest?null:await currentUser(request,env);
  if(!guest&&!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
  let ad;
  if(guest){
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Ievadi derīgu e-pasta adresi."},400);
   ad=await env.DB.prepare("SELECT id,guest_email,plan_name,duration_days,price_cents,status,payment_status,checkout_session_id,checkout_url FROM guest_ads WHERE id=?").bind(id).first();
   if(!ad||ad.guest_email.toLowerCase()!==email)return json({error:"Pasūtījums nav atrasts."},404);
  }else{
   ad=await env.DB.prepare("SELECT id,user_id,plan_name,duration_days,price_cents,status,payment_status,checkout_session_id,checkout_url FROM ads WHERE id=? AND user_id=?").bind(id,me.id).first();
   if(!ad)return json({error:"Pasūtījums nav atrasts."},404);
  }
  if(ad.status!=="pending_payment"||ad.payment_status!=="unpaid")return json({error:"Šis reklāmas pasūtījums vairs nav apmaksājams."},409);
  if(ad.checkout_session_id){
   try{
    const existing=await stripeRequest("/v1/checkout/sessions/"+encodeURIComponent(ad.checkout_session_id),env.STRIPE_SECRET_KEY);
    if(existing.status==="open"&&existing.url)return json({ok:true,url:existing.url});
    if(existing.status==="complete")return json({error:"Maksājums jau tiek apstrādāts. Pagaidi apstiprinājumu."},409);
   }catch(error){console.warn("Could not reuse existing Stripe Checkout session",error.message)}
  }
  const origin=new URL(request.url).origin;
  const form=new URLSearchParams();
  form.set("mode","payment");
  form.set("success_url",origin+"/reklama?payment=success&session_id={CHECKOUT_SESSION_ID}");
  form.set("cancel_url",origin+"/reklama?payment=cancelled");
  form.set("client_reference_id",id);
  form.set("line_items[0][quantity]","1");
  form.set("line_items[0][price_data][currency]","eur");
  form.set("line_items[0][price_data][unit_amount]",String(Number(ad.price_cents)));
  form.set("line_items[0][price_data][product_data][name]","Savējie reklāma — "+ad.plan_name);
  form.set("line_items[0][price_data][product_data][description]",Number(ad.duration_days)+" dienu reklāmas izvietošana");
  form.set("metadata[order_id]",id);
  form.set("metadata[order_type]",guest?"guest_ad":"user_ad");
  form.set("integration_identifier",integrationId("savejie_ads"));
  if(guest){form.set("customer_email",ad.guest_email);form.set("metadata[customer_type]","guest")}
  else{form.set("metadata[user_id]",me.id);if(me.stripe_customer_id)form.set("customer",me.stripe_customer_id);else form.set("customer_email",me.email)}
  const session=await stripeRequest("/v1/checkout/sessions",env.STRIPE_SECRET_KEY.trim(),form);
  if(!session.id||!session.url)throw new Error("Stripe neatgrieza Checkout saiti.");
  const table=guest?"guest_ads":"ads";
  await env.DB.prepare("UPDATE "+table+" SET checkout_session_id=?,checkout_url=? WHERE id=? AND status='pending_payment' AND payment_status='unpaid'").bind(session.id,session.url,id).run();
  return json({ok:true,url:session.url});
 }catch(error){console.error("Savējie ad checkout error:",error.message);return json({error:"Neizdevās sagatavot drošu maksājumu. Mēģini vēlreiz."},502)}
}
