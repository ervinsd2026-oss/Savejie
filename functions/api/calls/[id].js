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
  const plans=await env.DB.prepare("SELECT id,subscription_plan,subscription_status FROM users WHERE id IN (?,?)").bind(me.id,other.id).all();
  const eligible=new Set((plans.results||[]).filter(p=>p.subscription_status==="active"&&p.subscription_plan==="premium_plus").map(p=>p.id));
  const bothPremiumPlus=eligible.has(me.id)&&eligible.has(other.id);
  if(request.method==="POST"){
   const body=await request.json().catch(()=>({}));
   const callId=String(body.callId||"");
   const signalType=String(body.signalType||"");
   const allowed=["offer","answer","ice","reject","hangup"];
   if(!/^[0-9a-f-]{36}$/i.test(callId)||!allowed.includes(signalType))return json({error:"Nederīgi zvana dati."},400);
   if(["offer","answer","ice"].includes(signalType)&&!bothPremiumPlus)return json({error:"Balss zvani un videozvani pieejami tikai lietotājiem ar aktīvu Premium Plus abonementu."},403);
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
   if(!bothPremiumPlus)return json({error:"Zvani pieejami tikai Premium Plus abonentiem."},403);
   const callId=String(new URL(request.url).searchParams.get("callId")||"");
   if(!/^[0-9a-f-]{36}$/i.test(callId))return json({error:"Nederīgs zvana ID."},400);
   const rows=await env.DB.prepare("SELECT id,signal_type,payload,created_at FROM call_signals WHERE call_id=? AND recipient_id=? ORDER BY created_at,id LIMIT 100").bind(callId,me.id).all();
   const signals=(rows.results||[]).map(x=>({...x,payload:JSON.parse(x.payload)}));
   if(rows.results?.length)await env.DB.prepare("DELETE FROM call_signals WHERE call_id=? AND recipient_id=?").bind(callId,me.id).run();
   return json({signals,other});
  }
  return json({error:"Nepareiza metode."},405);
 }catch(e){console.error("call signaling API",e);return json({error:"Neizdevās apstrādāt zvanu."},500)}
}
