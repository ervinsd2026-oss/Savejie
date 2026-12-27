import { activatePaidAd, activatePaidGuestAd } from "../_ads.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}

export async function onRequest({request,env}){
  if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
  const secret=String(env.ADS_PAYMENT_SECRET||"");
  if(!secret)return json({error:"Maksājumu apstiprināšanas atslēga vēl nav konfigurēta."},503);
  const authorization=request.headers.get("authorization")||"";
  if(authorization!=="Bearer "+secret)return json({error:"Nav atļauts."},401);
  if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
  const body=await request.json().catch(()=>({}));
  const adId=String(body.adId||"").trim();
  const paymentReference=String(body.paymentReference||"").trim();
  if(!adId||!paymentReference)return json({error:"Trūkst reklāmas ID vai maksājuma atsauces."},400);
  try{
    let result;
    try{result=await activatePaidAd(env,adId,paymentReference)}catch(error){if(!String(error).includes("AD_NOT_FOUND"))throw error;result=await activatePaidGuestAd(env,adId,paymentReference)}
    return json({ok:true,ad:result});
  }catch(error){
    if(String(error).includes("AD_NOT_FOUND")||String(error).includes("GUEST_AD_NOT_FOUND"))return json({error:"Reklāmas pasūtījums nav atrasts."},404);
    if(String(error).includes("AD_NOT_PAYABLE"))return json({error:"Šis reklāmas pasūtījums vairs nav apmaksājams."},409);
    console.error("Ad payment confirmation failed",error);
    return json({error:"Neizdevās aktivizēt reklāmu."},500);
  }
}
