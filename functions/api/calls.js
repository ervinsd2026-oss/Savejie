import { currentUser } from "./_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const me=await currentUser(request,env);if(!me)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 if(me.subscription_status!=="active"||me.subscription_plan!=="premium_plus")return json({calls:[]});
 if(request.method!=="GET")return json({error:"Nepareiza metode."},405);
 try{
  const rows=await env.DB.prepare(`SELECT s.call_id,s.sender_id,s.payload,s.created_at,c.id AS conversation_id,u.display_name,u.username,u.avatar_url
   FROM call_signals s
   JOIN users u ON u.id=s.sender_id
   JOIN conversation_members a ON a.user_id=s.sender_id
   JOIN conversation_members b ON b.user_id=s.recipient_id AND b.conversation_id=a.conversation_id
   JOIN conversations c ON c.id=a.conversation_id
   WHERE s.recipient_id=? AND s.signal_type='offer' AND julianday(s.created_at)>julianday('now','-2 minutes')
   AND EXISTS(SELECT 1 FROM users pu WHERE pu.id=s.sender_id AND pu.subscription_status='active' AND pu.subscription_plan='premium_plus')
   AND NOT EXISTS(SELECT 1 FROM call_signals x WHERE x.call_id=s.call_id AND x.signal_type IN ('answer','reject','hangup'))
   ORDER BY s.created_at DESC LIMIT 5`).bind(me.id).all();
  return json({calls:(rows.results||[]).map(x=>({...x,payload:JSON.parse(x.payload)}))});
 }catch(e){console.error("incoming calls API",e);return json({error:"Neizdevās pārbaudīt ienākošos zvanus."},500)}
}
