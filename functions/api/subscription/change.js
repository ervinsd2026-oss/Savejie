import { currentUser } from "../_auth.js";

const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const key=env=>typeof env.STRIPE_SECRET_KEY==="string"?env.STRIPE_SECRET_KEY.trim():"";
const live=env=>/^(sk|rk)_live_/.test(key(env));
async function stripe(env,path,method="GET",params){
 const options={method,headers:{authorization:"Bearer "+key(env)}};
 if(params){options.headers["content-type"]="application/x-www-form-urlencoded";options.body=params.toString();}
 const response=await fetch("https://api.stripe.com/v1/"+path,{...options,signal:AbortSignal.timeout(15000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const e=data?.error||{};const error=new Error(e.message||"Stripe pieprasījums neizdevās.");error.status=response.status;error.code=e.code||e.type||"stripe_error";throw error;}
 return data;
}
async function targetPrice(env,product,plan){
 const amount=plan==="premium_plus"?499:299;
 const list=await stripe(env,"prices?product="+encodeURIComponent(product)+"&active=true&limit=100");
 const existing=(list.data||[]).find(p=>p.currency==="eur"&&p.unit_amount===amount&&p.recurring?.interval==="month"&&(p.recurring?.interval_count||1)===1);
 if(existing)return existing.id;
 const form=new URLSearchParams({product,currency:"eur",unit_amount:String(amount),"recurring[interval]":"month",nickname:plan==="premium_plus"?"Savējie Premium Plus":"Savējie Premium"});
 return (await stripe(env,"prices","POST",form)).id;
}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 try{
  const user=await currentUser(request,env);
  if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
  if(!live(env))return json({error:"Abonementa maiņai nepieciešams Stripe Live savienojums."},503);
  if(!user.stripe_customer_id||!user.stripe_subscription_id||user.subscription_status!=="active")return json({error:"Aktīvs Stripe abonements nav atrasts."},409);
  let body;try{body=await request.json();}catch{return json({error:"Nepareizs pieprasījums."},400);}
  const plan=body.plan==="premium_plus"?"premium_plus":body.plan==="premium"?"premium":null;
  if(!plan)return json({error:"Izvēlētais abonements nav derīgs."},400);
  if(plan===user.subscription_plan)return json({error:"Šis abonements tev jau ir aktīvs."},409);
  const subscription=await stripe(env,"subscriptions/"+encodeURIComponent(user.stripe_subscription_id));
  if(subscription.customer!==user.stripe_customer_id)return json({error:"Abonements neatbilst šim lietotāja kontam."},403);
  if(!["active","trialing"].includes(subscription.status))return json({error:"Šo abonementu pašlaik nevar mainīt."},409);
  if(subscription.pending_update)return json({error:"Iepriekšējā abonementa maksājuma izmaiņa vēl tiek apstrādāta. Pagaidi Stripe apstiprinājumu."},409);
  if(subscription.schedule)return json({error:"Šim abonementam jau ir ieplānota maiņa. Vispirms pārvaldi esošo izmaiņu."},409);
  const items=subscription.items?.data||[];
  if(items.length!==1)return json({error:"Abonementa plānu nevar droši mainīt, jo tajā ir vairākas pozīcijas."},409);
  const item=items[0],product=typeof item.price?.product==="string"?item.price.product:item.price?.product?.id;
  if(!item.id||!product||item.price?.recurring?.interval!=="month")return json({error:"Neizdevās noteikt pašreizējā mēneša abonementa produktu."},409);
  const priceId=await targetPrice(env,product,plan);
  if(plan==="premium_plus"){
   const form=new URLSearchParams();
   form.set("items[0][id]",item.id);form.set("items[0][price]",priceId);
   form.set("proration_behavior","always_invoice");form.set("payment_behavior","allow_incomplete");
   form.set("metadata[plan]",plan);form.set("metadata[user_id]",user.id);
   const updated=await stripe(env,"subscriptions/"+encodeURIComponent(subscription.id),"POST",form);
   if(updated.status!=="active"&&updated.latest_invoice){const invoiceId=typeof updated.latest_invoice==="string"?updated.latest_invoice:updated.latest_invoice.id;const invoice=await stripe(env,"invoices/"+encodeURIComponent(invoiceId));if(invoice.hosted_invoice_url)return json({ok:true,plan,paymentUrl:invoice.hosted_invoice_url,message:"Lai pabeigtu Premium Plus maiņu, apstiprini maksājumu Stripe lapā."});}const applied=["active","trialing"].includes(updated.status);return json({ok:true,plan,applied,pending:!applied,message:applied?"Premium Plus ir aktivizēts.":"Stripe vēl apstrādā jauninājuma maksājumu."});
  }
  const periodEnd=Number(item.current_period_end||subscription.current_period_end||0);
  if(!periodEnd||periodEnd<=Math.floor(Date.now()/1000))return json({error:"Neizdevās noteikt nākamā norēķinu perioda sākumu."},409);
  const schedule=await stripe(env,"subscription_schedules","POST",new URLSearchParams({from_subscription:subscription.id}));
  try{
   const first=schedule.phases?.[0];
   const start=Number(first?.start_date||schedule.current_phase?.start_date||subscription.start_date||0);
   if(!start)throw new Error("Neizdevās noteikt pašreizējā abonementa perioda sākumu.");
   const form=new URLSearchParams();
   form.set("end_behavior","release");
   form.set("proration_behavior","none");
   form.set("phases[0][start_date]",String(start));
   form.set("phases[0][end_date]",String(periodEnd));
   form.set("phases[0][items][0][price]",item.price.id);
   form.set("phases[0][items][0][quantity]",String(item.quantity||1));
   form.set("phases[1][start_date]",String(periodEnd));
   form.set("phases[1][items][0][price]",priceId);
   form.set("phases[1][items][0][quantity]",String(item.quantity||1));
   form.set("phases[1][metadata][plan]","premium");
   form.set("phases[1][metadata][user_id]",user.id);
   form.set("phases[1][proration_behavior]","none");
   await stripe(env,"subscription_schedules/"+encodeURIComponent(schedule.id),"POST",form);
  }catch(error){
   try{await stripe(env,"subscription_schedules/"+encodeURIComponent(schedule.id)+"/release","POST",new URLSearchParams());}catch{}
   throw error;
  }
  return json({ok:true,plan,scheduled:true,effectiveAt:new Date(periodEnd*1000).toISOString(),message:"Premium tiks aktivizēts nākamā norēķinu perioda sākumā. Līdz tam saglabājas Premium Plus."});
 }catch(error){
  console.error("Savējie subscription change error:",JSON.stringify({message:error?.message,status:error?.status,code:error?.code}));
  const status=error?.status===400||error?.status===401||error?.status===403||error?.status===404||error?.status===409?error.status:502;
  return json({error:error?.message||"Neizdevās mainīt abonementu.",stripeCode:error?.code||"unknown"},status);
 }
}
