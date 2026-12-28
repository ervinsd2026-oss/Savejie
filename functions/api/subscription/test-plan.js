import { currentUser, isAdminUser } from "../_auth.js";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
export async function onRequest({request,env}){
 if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai turpinātu, pieslēdzies savam kontam."},401);
 // This private testing switch is restricted to the project owner's account on the server.
 if(!isAdminUser(user))return json({error:"Šī administratīvā iespēja nav pieejama šim kontam."},403);
 let data;try{data=await request.json()}catch{return json({error:"Nepareizs pieprasījums."},400)}
 const plan=String(data.plan||"");
 if(!["free","premium","premium_plus"].includes(plan))return json({error:"Nezināms abonementa līmenis."},400);
 if(plan==="free"){
  await env.DB.prepare("UPDATE users SET subscription_plan='free',subscription_status='inactive',subscription_ends_at=NULL WHERE id=?").bind(user.id).run();
 }else{
  await env.DB.prepare("UPDATE users SET subscription_plan=?,subscription_status='active',subscription_ends_at=NULL WHERE id=?").bind(plan,user.id).run();
 }
 return json({ok:true,testMode:true,plan,status:plan==="free"?"inactive":"active",message:"Administratīvi nomainīts konta plāns. Maksājums nav veikts."});
}
