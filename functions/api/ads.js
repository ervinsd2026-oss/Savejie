import { currentUser } from "./_auth.js";
import { storageAllowance, formatBytes } from "./_premium.js";
import { AD_PLANS, ensureAds, expireAds } from "./_ads.js";
import { validateVideoDuration } from "./_media.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
const imageTypes={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};
const videoTypes={"video/mp4":"mp4","video/webm":"webm"};

function validHttpUrl(value){
  if(!value)return true;
  try{const url=new URL(value);return url.protocol==="https:"||url.protocol==="http:"}catch{return false}
}

export async function onRequest({request,env}){
  if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
  let stage="autorizācijas pārbaude";
  try{
    const me=await currentUser(request,env);
    if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
    stage="reklāmas datu sagatavošana";
    await ensureAds(env.DB);
    await expireAds(env);
    if(request.method==="GET"){
      const [active,guestActive,own]=await Promise.all([
        env.DB.prepare("SELECT a.id,a.plan_id,a.plan_name,a.duration_days,a.business,a.title,a.category,a.description,a.website,a.contact,a.cta,a.media_type,a.created_at,a.expires_at,u.display_name,u.username,u.avatar_url,0 AS is_guest FROM ads a JOIN users u ON u.id=a.user_id WHERE a.status='active' AND a.payment_status='paid' AND a.expires_at>? ORDER BY a.created_at DESC LIMIT 100").bind(new Date().toISOString()).all(),
        env.DB.prepare("SELECT id,plan_id,plan_name,duration_days,business,title,category,description,website,contact,cta,media_type,created_at,expires_at,business AS display_name,'' AS username,'' AS avatar_url,1 AS is_guest FROM guest_ads WHERE status='active' AND payment_status='paid' AND expires_at>? ORDER BY created_at DESC LIMIT 100").bind(new Date().toISOString()).all(),
        env.DB.prepare("SELECT id,plan_id,plan_name,duration_days,price_cents,business,title,category,description,website,contact,cta,media_type,status,payment_status,paid_at,expires_at,created_at FROM ads WHERE user_id=? ORDER BY created_at DESC LIMIT 30").bind(me.id).all()
      ]);
      const publicAds=[...(active.results||[]),...(guestActive.results||[])].sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,100);
      return json({
        ads:publicAds.map(ad=>({...ad,media_url:"/api/ads-media/"+ad.id})),
        my_ads:(own.results||[]).map(ad=>({...ad,price:(ad.price_cents/100).toFixed(2),media_url:ad.status==="active"?"/api/ads-media/"+ad.id:null}))
      });
    }
    if(request.method==="POST"){
      if(!(typeof env.STRIPE_SECRET_KEY==="string"&&/^(sk|rk)_live_/.test(env.STRIPE_SECRET_KEY.trim()))||!env.STRIPE_WEBHOOK_SECRET)return json({error:"Reklāmu maksājumiem nepieciešams Stripe Live savienojums. Pasūtījums netika saglabāts."},503);
      if(!(request.headers.get("content-type")||"").includes("multipart/form-data"))return json({error:"Pievieno reklāmas informāciju un attēlu vai video."},400);
      const form=await request.formData();
      const planId=String(form.get("planId")||"");
      const plan=AD_PLANS[planId];
      if(!plan)return json({error:"Izvēlies derīgu reklāmas plānu."},400);
      const business=String(form.get("business")||"").trim().slice(0,70);
      const title=String(form.get("title")||"").trim().slice(0,90);
      const category=String(form.get("category")||"").trim().slice(0,60);
      const description=String(form.get("description")||"").trim().slice(0,500);
      const website=String(form.get("website")||"").trim().slice(0,300);
      const contact=String(form.get("contact")||"").trim().slice(0,120);
      const cta=String(form.get("cta")||"Uzzināt vairāk").trim().slice(0,40);
      const file=form.get("media");
      if(business.length<2||title.length<3||description.length<10)return json({error:"Pārbaudi uzņēmuma nosaukumu, reklāmas virsrakstu un aprakstu."},400);
      if(!validHttpUrl(website))return json({error:"Mājaslapas saitei jābūt derīgai HTTP vai HTTPS adresei."},400);
      if(!file||typeof file.arrayBuffer!=="function"||file.size<1)return json({error:"Pievieno reklāmas attēlu vai video."},400);
      const ext=imageTypes[file.type]||videoTypes[file.type];
      const isVideo=!!videoTypes[file.type];
      if(!ext)return json({error:"Atļauti JPG, PNG, WEBP, GIF, MP4 un WEBM faili."},400);
      if(file.size>(isVideo?50:12)*1024*1024)return json({error:isVideo?"Video nedrīkst pārsniegt 50 MB.":"Attēls nedrīkst pārsniegt 12 MB."},400);
      if(isVideo){const durationCheck=await validateVideoDuration(file,60);if(!durationCheck.ok)return json({error:durationCheck.error},400)}
      if(!env.MEDIA)return json({error:"Failu krātuve nav pieslēgta."},503);
      stage="lietotāja krātuves limita pārbaude";
      const allowance=await storageAllowance(me.id,env);
      if(file.size>allowance.available)return json({error:"Krātuves limits sasniegts. Tavs "+allowance.plan+" plāns ļauj izmantot vēl "+formatBytes(allowance.available)+". Apskati Premium plānus."},413);
      const id=crypto.randomUUID();
      const key="ads/"+me.id+"/"+id+"."+ext;
      stage="reklāmas faila saglabāšana";
      await env.MEDIA.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type,cacheControl:"private, max-age=60"},customMetadata:{ownerId:me.id,adId:id}});
      stage="reklāmas pasūtījuma saglabāšana";
      try{
        await env.DB.prepare("INSERT INTO ads(id,user_id,plan_id,plan_name,duration_days,price_cents,business,title,category,description,website,contact,cta,media_key,media_type,status,payment_status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_payment','unpaid')")
          .bind(id,me.id,planId,plan.name,plan.days,plan.price_cents,business,title,category,description,website,contact,cta,key,isVideo?"video":"image").run();
      }catch(error){await env.MEDIA.delete(key).catch(()=>{});throw error}
      return json({ok:true,ad:{id,plan_id:planId,plan_name:plan.name,duration_days:plan.days,price:(plan.price_cents/100).toFixed(2),status:"pending_payment",payment_status:"unpaid"}},201);
    }
    if(request.method==="DELETE"){
      const body=await request.json().catch(()=>({}));
      const id=String(body.id||"");
      const ad=await env.DB.prepare("SELECT id,media_key FROM ads WHERE id=? AND user_id=? AND status='pending_payment' AND payment_status='unpaid'").bind(id,me.id).first();
      if(!ad)return json({error:"Šo reklāmas pasūtījumu vairs nevar atcelt."},404);
      if(env.MEDIA&&ad.media_key)await env.MEDIA.delete(ad.media_key).catch(()=>{});
      await env.DB.prepare("UPDATE ads SET status='cancelled',media_key='' WHERE id=? AND user_id=?").bind(id,me.id).run();
      return json({ok:true});
    }
    return json({error:"Nepareiza pieprasījuma metode."},405);
  }catch(error){
    console.error("Savējie ads API error:",error);
    return json({error:"Neizdevās apstrādāt reklāmas pasūtījumu.",stage},500);
  }
}
