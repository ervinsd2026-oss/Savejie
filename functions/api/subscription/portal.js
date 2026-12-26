import { currentUser } from "../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 const user=await currentUser(request,env);if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 if(!env.STRIPE_SECRET_KEY)return json({error:"Maksājumu sistēma vēl nav konfigurēta."},503);
 if(!user.stripe_customer_id)return json({error:"Šim kontam vēl nav aktīva maksājumu profila."},409);
 const form=new URLSearchParams({customer:user.stripe_customer_id,return_url:new URL(request.url).origin+"/?subscription=manage"});
 const response=await fetch("https://api.stripe.com/v1/billing_portal/sessions",{method:"POST",headers:{authorization:"Bearer "+env.STRIPE_SECRET_KEY,"content-type":"application/x-www-form-urlencoded"},body:form});
 const result=await response.json();if(!response.ok)return json({error:result?.error?.message||"Neizdevās atvērt abonementa pārvaldību."},502);
 return json({url:result.url});
}
