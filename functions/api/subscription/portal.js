import { currentUser } from "../_auth.js";
function stripeKey(env){return typeof env.STRIPE_SECRET_KEY==="string"?env.STRIPE_SECRET_KEY.trim():""}
function hasLiveStripeKey(env){return /^(sk|rk)_live_/.test(stripeKey(env))}
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 try{
  const user=await currentUser(request,env);
  if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
  if(!hasLiveStripeKey(env))return json({error:"Abonementa pārvaldībai nepieciešams Stripe Live savienojums."},503);
  if(!user.stripe_customer_id||!user.stripe_subscription_id)return json({error:"Šim kontam vēl nav īsta Stripe abonementa, ko pārvaldīt. Izvēlies abonementu, lai sāktu maksājumu."},409);
  const form=new URLSearchParams({customer:user.stripe_customer_id,return_url:new URL(request.url).origin+"/?subscription=manage"});
  const response=await fetch("https://api.stripe.com/v1/billing_portal/sessions",{method:"POST",headers:{authorization:"Bearer "+stripeKey(env),"content-type":"application/x-www-form-urlencoded"},body:form,signal:AbortSignal.timeout(12000)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok){
   const stripeError=result?.error||{};
   console.error("Savējie subscription portal Stripe error:",JSON.stringify({status:response.status,type:stripeError.type,code:stripeError.code,request_id:response.headers.get("request-id")}));
   return json({error:stripeError.message||"Neizdevās atvērt abonementa pārvaldību.",stripeStatus:response.status,stripeCode:stripeError.code||stripeError.type||"unknown"},502);
  }
  if(!result.url)return json({error:"Stripe neatgrieza abonementa pārvaldības saiti."},502);
  return json({url:result.url});
 }catch(error){
  console.error("Savējie subscription portal error:",error?.message);
  return json({error:"Neizdevās sagatavot abonementa pārvaldību. Mēģini vēlreiz."},500);
 }
}
