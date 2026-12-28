import { currentUser } from "../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env,params}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const conversationId=String(params.id||"");
 try{
  const members=await env.DB.prepare("SELECT u.id,u.display_name,u.username,u.avatar_url FROM conversation_members cm JOIN users u ON u.id=cm.user_id WHERE cm.conversation_id=? ORDER BY cm.joined_at LIMIT 3").bind(conversationId).all();
  const people=members.results||[];
  if(people.length!==2||!people.some(p=>p.id===me.id))return json({error:"Šī saruna nav pieejama zvaniem."},404);
  const other=people.find(p=>p.id!==me.id);
  if(request.method==="POST"){
   const body=await request.json().catch(()=>({}));
   const callId=String(body.callId||"");
   const signalType=String(body.signalType||"");
   const allowed=["offer","answer","ice","reject","hangup"];
   if(!/^[0-9a-f-]{36}$/i.test(callId)||!allowed.includes(signalType))return json({error:"Nederīgi zvana dati."},400);
   if(signalType==="offer"){
    const callerPlan=await env.DB.prepare("SELECT subscription_plan,subscription_status,subscription_ends_at FROM users WHERE id=?").bind(me.id).first();
    if(callerPlan?.subscription_status!=="active"||callerPlan?.subscription_plan!=="premium_plus"||(callerPlan.subscription_ends_at&&callerPlan.subscription_ends_at<=new Date().toISOString()))return json({error:"Sākt balss vai videozvanu var tikai aktīvs Premium Plus abonents."},403);
   }else{
    const offer=await env.DB.prepare("SELECT sender_id,recipient_id FROM call_signals WHERE call_id=? AND signal_type='offer' ORDER BY created_at LIMIT 1").bind(callId).first();
    if(!offer||!((offer.sender_id===me.id&&offer.recipient_id===other.id)||(offer.sender_id===other.id&&offer.recipient_id===me.id)))return json({error:"Zvana pieprasījums nav derīgs."},403);
    const callerPlan=await env.DB.prepare("SELECT subscription_plan,subscription_status,subscription_ends_at FROM users WHERE id=?").bind(offer.sender_id).first();
    if(callerPlan?.subscription_status!=="active"||callerPlan?.subscription_plan!=="premium_plus"||(callerPlan.subscription_ends_at&&callerPlan.subscription_ends_at<=new Date().toISOString()))return json({error:"Zvans pieejams tikai tad, ja to sāk aktīvs Premium Plus abonents."},403);
   }
   const payload=JSON.stringify(body.payload??{});
   if(payload.length>90000)return json({error:"Zvana signāls ir pārāk liels."},413);
   if(signalType==="offer"&&body.mode!=="audio"&&body.mode!=="video")return json({error:"Norādi zvana veidu."},400);
   if(signalType==="offer"){
    const active=await env.DB.prepare("SELECT 1 FROM call_signals s WHERE s.recipient_id=? AND s.signal_type='offer' AND s.created_at>datetime('now','-2 minutes') AND s.call_id<>? AND NOT EXISTS(SELECT 1 FROM call_signals x WHERE x.call_id=s.call_id AND x.signal_type IN ('reject','hangup')) LIMIT 1").bind(other.id,callId).first();
    if(active)return json({error:"Lietotājs jau saņem citu zvanu."},409);
   }
   await env.DB.prepare("INSERT INTO call_signals(id,call_id,sender_id,recipient_id,signal_type,payload) VALUES(?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),callId,me.id,other.id,signalType,payload).run();
   await env.DB.prepare("DELETE FROM call_signals WHERE created_at<datetime('now','-1 day')").run();
   return json({ok:true});
  }
  if(request.method==="GET"){
   const callId=String(new URL(request.url).searchParams.get("callId")||"");
   if(!/^[0-9a-f-]{36}$/i.test(callId))return json({error:"Nederīgs zvana ID."},400);
   const offer=await env.DB.prepare("SELECT sender_id,recipient_id FROM call_signals WHERE call_id=? AND signal_type='offer' ORDER BY created_at LIMIT 1").bind(callId).first();
   if(!offer||!((offer.sender_id===me.id&&offer.recipient_id===other.id)||(offer.sender_id===other.id&&offer.recipient_id===me.id)))return json({error:"Zvana pieprasījums nav derīgs."},404);
   const callerPlan=await env.DB.prepare("SELECT subscription_plan,subscription_status,subscription_ends_at FROM users WHERE id=?").bind(offer.sender_id).first();
   if(callerPlan?.subscription_status!=="active"||callerPlan?.subscription_plan!=="premium_plus"||(callerPlan.subscription_ends_at&&callerPlan.subscription_ends_at<=new Date().toISOString()))return json({error:"Zvani pieejami tikai tad, ja zvanu sāk aktīvs Premium Plus abonents."},403);
   const rows=await env.DB.prepare("SELECT id,signal_type,payload,created_at FROM call_signals WHERE call_id=? AND recipient_id=? ORDER BY created_at,id LIMIT 100").bind(callId,me.id).all();
   const signals=(rows.results||[]).map(x=>({...x,payload:JSON.parse(x.payload)}));
   if(rows.results?.length)await env.DB.prepare("DELETE FROM call_signals WHERE call_id=? AND recipient_id=? AND signal_type<>'offer'").bind(callId,me.id).run();
   return json({signals,other});
  }
  return json({error:"Nepareiza metode."},405);
 }catch(e){console.error("call signaling API",e);return json({error:"Neizdevās apstrādāt zvanu."},500)}
}
