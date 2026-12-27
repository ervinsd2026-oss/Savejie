import { currentUser } from "./_auth.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}

export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 const columns=await env.DB.prepare("PRAGMA table_info(users)").all();
 if(!(columns.results||[]).some(column=>column.name==="welcome_dismissed_at"))await env.DB.prepare("ALTER TABLE users ADD COLUMN welcome_dismissed_at TEXT").run();
 const dismissedAt=new Date().toISOString();
 await env.DB.prepare("UPDATE users SET welcome_dismissed_at=? WHERE id=?").bind(dismissedAt,user.id).run();
 return json({ok:true,welcome_dismissed_at:dismissedAt});
}
