import { AD_PLANS, ensureGuestAds } from "../_ads.js";
import { validateVideoDuration } from "../_media.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
const images={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"},videos={"video/mp4":"mp4","video/webm":"webm"};
function validUrl(v){if(!v)return true;try{const u=new URL(v);return u.protocol==="https:"||u.protocol==="http"}catch{return false}}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.STRIPE_SECRET_KEY||!env.STRIPE_WEBHOOK_SECRET)return json({error:"Reklāmu maksājumi vēl nav pilnībā aktivizēti. Pasūtījums netika saglabāts."},503);
 if(!env.DB||!env.MEDIA)return json({error:"Reklāmas pasūtījuma sistēma īslaicīgi nav pieejama."},503);
 try{
  await ensureGuestAds(env.DB);
  if(!(request.headers.get("content-type")||"").includes("multipart/form-data"))return json({error:"Pievieno reklāmas informāciju un attēlu vai video."},400);
  const f=await request.formData(),planId=String(f.get("planId")||""),plan=AD_PLANS[planId];
  if(!plan)return json({error:"Izvēlies derīgu reklāmas plānu."},400);
  const email=String(f.get("contactEmail")||"").trim().toLowerCase();
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Ievadi derīgu e-pasta adresi pasūtījuma apstiprinājumam."},400);
  const business=String(f.get("business")||"").trim().slice(0,70),title=String(f.get("title")||"").trim().slice(0,90),category=String(f.get("category")||"").trim().slice(0,60),description=String(f.get("description")||"").trim().slice(0,500),website=String(f.get("website")||"").trim().slice(0,300),contact=String(f.get("contact")||"").trim().slice(0,120),cta=String(f.get("cta")||"Uzzināt vairāk").trim().slice(0,40),file=f.get("media");
  if(business.length<2||title.length<3||description.length<10)return json({error:"Pārbaudi uzņēmuma nosaukumu, virsrakstu un aprakstu."},400);
  if(!validUrl(website))return json({error:"Mājaslapas saitei jābūt derīgai HTTP vai HTTPS adresei."},400);
  if(!file||typeof file.arrayBuffer!=="function"||file.size<1)return json({error:"Pievieno reklāmas attēlu vai video."},400);
  const ext=images[file.type]||videos[file.type],video=!!videos[file.type];
  if(!ext)return json({error:"Atļauti JPG, PNG, WEBP, GIF, MP4 un WEBM faili."},400);
  if(file.size>(video?50:12)*1024*1024)return json({error:video?"Video nedrīkst pārsniegt 50 MB.":"Attēls nedrīkst pārsniegt 12 MB."},400);
  if(video){const durationCheck=await validateVideoDuration(file,60);if(!durationCheck.ok)return json({error:durationCheck.error},400)}
  const id=crypto.randomUUID(),key="guest-ads/"+id+"."+ext;
  await env.MEDIA.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type,cacheControl:"private, max-age=60"},customMetadata:{guestEmail:email,adId:id}});
  try{await env.DB.prepare("INSERT INTO guest_ads(id,guest_email,plan_id,plan_name,duration_days,price_cents,business,title,category,description,website,contact,cta,media_key,media_type,status,payment_status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_payment','unpaid')").bind(id,email,planId,plan.name,plan.days,plan.price_cents,business,title,category,description,website,contact,cta,key,video?"video":"image").run()}
  catch(e){await env.MEDIA.delete(key).catch(()=>{});throw e}
  return json({ok:true,ad:{id,plan_id:planId,plan_name:plan.name,duration_days:plan.days,price:(plan.price_cents/100).toFixed(2),status:"pending_payment",payment_status:"unpaid"},message:"Pasūtījums saglabāts. Maksājumu sistēma vēl nav pieslēgta; nekāda nauda nav iekasēta."},201);
 }catch(e){console.error("Guest ad order error",e);return json({error:"Neizdevās saglabāt reklāmas pasūtījumu."},500)}
}