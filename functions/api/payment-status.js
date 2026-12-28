const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function onRequest({request,env}){
 if(request.method!=="GET")return json({error:"Nepareiza pieprasījuma metode."},405);
 const stripeKey=typeof env.STRIPE_SECRET_KEY==="string"?env.STRIPE_SECRET_KEY:"";
 const webhookSecret=typeof env.STRIPE_WEBHOOK_SECRET==="string"?env.STRIPE_WEBHOOK_SECRET:"";
 const stripeKeyTrimmed=stripeKey.trim();
 const webhookSecretTrimmed=webhookSecret.trim();
 const stripeSecretPresent=stripeKey.length>0;
 const stripeSecretHasLivePrefix=/^(sk|rk)_live_/.test(stripeKey);
 const stripeSecretHasLivePrefixAfterTrim=/^(sk|rk)_live_/.test(stripeKeyTrimmed);
 const webhookSecretPresent=webhookSecret.length>0;
 const webhookSecretHasExpectedPrefix=/^whsec_/.test(webhookSecretTrimmed);
 return json({
  stripeConfigured:stripeSecretHasLivePrefix&&webhookSecretPresent,
  stripeSecretPresent,
  stripeSecretHasLivePrefix,
  stripeSecretHasLivePrefixAfterTrim,
  webhookSecretPresent,
  webhookSecretHasExpectedPrefix,
  emailConfigured:!!env.RESEND_API_KEY||!!(env.EMAIL&&typeof env.EMAIL.send==="function")
 });
}
