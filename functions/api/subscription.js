import { currentUser } from "./_auth.js";
import { storageAllowance, formatBytes } from "./_premium.js";
function hasLiveStripeKey(env){return typeof env.STRIPE_SECRET_KEY==="string"&&/^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY)}
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env}){
 if(request.method!=="GET")return json({error:"Nepareiza pieprasījuma metode."},405);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const allowance=await storageAllowance(user.id,env);
 return json({plan:allowance.plan,usedBytes:allowance.used,limitBytes:allowance.limit,availableBytes:allowance.available,usedLabel:formatBytes(allowance.used),limitLabel:formatBytes(allowance.limit),availableLabel:formatBytes(allowance.available),usagePercent:Math.min(100,Math.round(allowance.used/allowance.limit*100)),paymentReady:hasLiveStripeKey(env)&&!!env.STRIPE_WEBHOOK_SECRET,isActive:user.subscription_status==='active',canManage:!!user.stripe_customer_id&&!!user.stripe_subscription_id&&hasLiveStripeKey(env),hasStripeSubscription:!!user.stripe_subscription_id});
}
