import { currentUser } from "../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
function stripeKey(env){return typeof env.STRIPE_SECRET_KEY==="string"?env.STRIPE_SECRET_KEY.trim():""}
function hasLiveStripeKey(env){return /^(sk|rk)_live_/.test(stripeKey(env))}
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
 try{response=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{authorization:"Bearer "+stripeKey(env),"content-type":"application/x-www-form-urlencoded"},body:form,signal:AbortSignal.timeout(12000)});result=await response.json().catch(()=>({}));}
 catch(error){console.error("Savējie subscription checkout network error:",error?.message);return json({error:"Neizdevās savienoties ar Stripe. Pārbaudi interneta savienojumu un mēģini vēlreiz."},502)}
 if(!response.ok){const stripeError=result?.error||{};console.error("Savējie subscription Stripe checkout error:",JSON.stringify({status:response.status,type:stripeError.type,code:stripeError.code,decline_code:stripeError.decline_code,request_id:response.headers.get("request-id")}));const status=[400,401,403,404,409,422,429].includes(response.status)?response.status:502;return json({error:stripeError.message||"Stripe noraidīja pieprasījumu.",stripeStatus:response.status,stripeCode:stripeError.code||stripeError.type||"unknown"},status)}
 if(result.customer)await env.DB.prepare("UPDATE users SET stripe_customer_id=? WHERE id=?").bind(result.customer,user.id).run();
 return json({url:result.url});
}
