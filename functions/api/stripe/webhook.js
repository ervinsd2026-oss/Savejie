function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json"}})}
function hex(bytes){return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function verify(payload,signature,secret){
 const parts=Object.fromEntries(signature.split(",").map(x=>{const i=x.indexOf("=");return [x.slice(0,i),x.slice(i+1)]}));
 const timestamp=parts.t;if(!timestamp||!parts.v1||Math.abs(Date.now()/1000-Number(timestamp))>300)return false;
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const digest=hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(timestamp+"."+payload)));
 return parts.v1.split(" ").some(candidate=>candidate===digest);
}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.STRIPE_WEBHOOK_SECRET)return json({error:"Webhook secret is not configured"},503);
 const payload=await request.text();const signature=request.headers.get("Stripe-Signature")||"";
 if(!(await verify(payload,signature,env.STRIPE_WEBHOOK_SECRET)))return json({error:"Invalid signature"},400);
 let event;try{event=JSON.parse(payload)}catch{return json({error:"Invalid event"},400)}
 const object=event.data?.object||{};
 if(event.type==="checkout.session.completed"&&object.mode==="subscription"){
  const userId=object.metadata?.user_id||object.client_reference_id;const plan=object.metadata?.plan;
  if(userId&&["premium","premium_plus"].includes(plan))await env.DB.prepare("UPDATE users SET subscription_plan=?,subscription_status='active',stripe_customer_id=COALESCE(?,stripe_customer_id),stripe_subscription_id=? WHERE id=?").bind(plan,object.customer||null,object.subscription||null,userId).run();
 }
 if(event.type==="customer.subscription.updated"||event.type==="customer.subscription.deleted"){
  const userId=object.metadata?.user_id;const plan=object.metadata?.plan;
  if(userId){
   const active=["active","trialing"].includes(object.status)&&event.type!=="customer.subscription.deleted";
   const ends=object.current_period_end?new Date(object.current_period_end*1000).toISOString():null;
   await env.DB.prepare("UPDATE users SET subscription_plan=?,subscription_status=?,subscription_ends_at=?,stripe_subscription_id=? WHERE id=?").bind(active&&["premium","premium_plus"].includes(plan)?plan:"free",active?"active":"inactive",active?ends:null,object.id||null,userId).run();
  }
 }
 return json({received:true});
}
