import { currentUser } from "../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
function hasLiveStripeKey(env){return typeof env.STRIPE_SECRET_KEY==="string"&&/^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY)}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 const user=await currentUser(request,env);if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 if(!hasLiveStripeKey(env)||!env.STRIPE_WEBHOOK_SECRET)return json({error:"Maksājumu sistēma nav pilnībā konfigurēta. Abonementu iegāde pašlaik nav pieejama."},503);
 if(user.subscription_status==="active"&&user.stripe_subscription_id)return json({error:"Tev jau ir aktīvs Stripe abonements. Izmanto abonementa pārvaldību, lai to mainītu."},409);
 let body;try{body=await request.json()}catch{return json({error:"Nepareizs pieprasījums."},400)}
 const plan=body.plan==="premium_plus"?"premium_plus":body.plan==="premium"?"premium":null;
 if(!plan)return json({error:"Izvēlētais abonements nav derīgs."},400);
 const price=plan==="premium_plus"?499:299;
 const name=plan==="premium_plus"?"Savējie Premium Plus":"Savējie Premium";
 const origin=new URL(request.url).origin;
 const form=new URLSearchParams();
 form.set("mode","subscription");
 const integrationSuffix=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>"abcdefghijklmnopqrstuvwxyz"[b%26]).join("");
 form.set("integration_identifier","savejie_sub_"+integrationSuffix);
 form.set("success_url",origin+"/?subscription=success");
 form.set("cancel_url",origin+"/?subscription=cancelled");
 form.set("client_reference_id",user.id);
 form.set("line_items[0][quantity]","1");
 form.set("line_items[0][price_data][currency]","eur");
 form.set("line_items[0][price_data][unit_amount]",String(price));
 form.set("line_items[0][price_data][recurring][interval]","month");
 form.set("line_items[0][price_data][product_data][name]",name);
 form.set("metadata[user_id]",user.id);form.set("metadata[plan]",plan);
 form.set("subscription_data[metadata][user_id]",user.id);form.set("subscription_data[metadata][plan]",plan);
 if(user.stripe_customer_id)form.set("customer",user.stripe_customer_id);else form.set("customer_email",user.email);
 let response,result;
 try{response=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{authorization:"Bearer "+env.STRIPE_SECRET_KEY,"content-type":"application/x-www-form-urlencoded"},body:form});result=await response.json().catch(()=>({}));}
 catch(error){console.error("Savējie subscription checkout network error:",error?.message);return json({error:"Neizdevās savienoties ar Stripe. Pārbaudi interneta savienojumu un mēģini vēlreiz."},502)}
 if(!response.ok)return json({error:result?.error?.message||"Neizdevās izveidot maksājumu."},502);
 if(result.customer)await env.DB.prepare("UPDATE users SET stripe_customer_id=? WHERE id=?").bind(result.customer,user.id).run();
 return json({url:result.url});
}
