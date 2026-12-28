const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function onRequest({request,env}){
 if(request.method!=="GET")return json({error:"Nepareiza pieprasījuma metode."},405);
 return json({stripeConfigured:typeof env.STRIPE_SECRET_KEY==="string"&&/^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY)&&!!env.STRIPE_WEBHOOK_SECRET,emailConfigured:!!env.RESEND_API_KEY||!!(env.EMAIL&&typeof env.EMAIL.send==="function")});
}
