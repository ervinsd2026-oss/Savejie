import { currentUser, isAdminUser } from "./_auth.js";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}

async function ensureReports(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS user_reports(
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reported_name TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewed','closed')),
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
 )`).run();
 await db.prepare("CREATE INDEX IF NOT EXISTS user_reports_status_created_idx ON user_reports(status,created_at DESC)").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS user_reports_target_idx ON user_reports(target_user_id,created_at DESC)").run();
}

export async function onRequest({request,env}){
 if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
 const user=await currentUser(request,env);
 if(!user)return json({error:"Lai nosūtītu sūdzību, pieslēdzies savam kontam."},401);
 try{
  await ensureReports(env.DB);
  if(request.method==="GET"){
   if(!isAdminUser(user))return json({error:"Sūdzības pieejamas tikai administratoram."},403);
   const result=await env.DB.prepare(`SELECT r.id,r.reported_name,r.description,r.status,r.created_at,r.reviewed_at,
    reporter.id AS reporter_id,reporter.display_name AS reporter_name,reporter.username AS reporter_username,reporter.email AS reporter_email,
    target.id AS target_user_id,target.display_name AS target_display_name,target.username AS target_username,target.email AS target_email
    FROM user_reports r
    JOIN users reporter ON reporter.id=r.reporter_id
    LEFT JOIN users target ON target.id=r.target_user_id
    ORDER BY CASE r.status WHEN 'pending' THEN 0 WHEN 'reviewed' THEN 1 ELSE 2 END,r.created_at DESC LIMIT 200`).all();
   return json({reports:result.results||[]});
  }
  if(request.method!=="POST")return json({error:"Nepareiza pieprasījuma metode."},405);
  const data=await request.json().catch(()=>null);
  if(isAdminUser(user)&&data?.action==="set_status"){
   const reportId=String(data.reportId||"");
   const status=String(data.status||"");
   if(!reportId||!["reviewed","closed","pending"].includes(status))return json({error:"Nederīgs sūdzības statuss."},400);
   const exists=await env.DB.prepare("SELECT id FROM user_reports WHERE id=?").bind(reportId).first();
   if(!exists)return json({error:"Sūdzība nav atrasta."},404);
   await env.DB.prepare("UPDATE user_reports SET status=?,reviewed_by=?,reviewed_at=? WHERE id=?").bind(status,user.id,status==="pending"?null:new Date().toISOString(),reportId).run();
   return json({success:true,message:status==="closed"?"Sūdzība atzīmēta kā atrisināta.":status==="reviewed"?"Sūdzība atzīmēta kā izskatīta.":"Sūdzība atgriezta neizskatīto sarakstā."});
  }
  const reportedName=String(data?.reportedName||"").trim().replace(/\s+/g," ").slice(0,120);
  const description=String(data?.description||"").trim().slice(0,3000);
  if(reportedName.length<2)return json({error:"Norādi lietotāja vārdu, uzvārdu vai lietotājvārdu."},400);
  if(description.length<10)return json({error:"Lūdzu, apraksti sūdzību vismaz 10 rakstzīmēs."},400);
  const recent=await env.DB.prepare("SELECT COUNT(*) AS total FROM user_reports WHERE reporter_id=? AND julianday(created_at)>=julianday('now','-1 hour')").bind(user.id).first();
  if(Number(recent?.total||0)>=5)return json({error:"Stundas laikā vari nosūtīt ne vairāk kā 5 sūdzības."},429);
  const lookup=reportedName.replace(/^@/,"");
  let target=await env.DB.prepare("SELECT id,username,display_name FROM users WHERE lower(username)=lower(?) LIMIT 1").bind(lookup).first();
  if(!target){
   const matches=await env.DB.prepare("SELECT id,username,display_name FROM users WHERE lower(display_name)=lower(?) LIMIT 2").bind(reportedName).all();
   const found=matches.results||[];
   target=found.length===1?found[0]:null;
  }
  if(target?.id===user.id)return json({error:"Par savu kontu sūdzību iesniegt nevar."},400);
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO user_reports(id,reporter_id,target_user_id,reported_name,description) VALUES(?,?,?,?,?)").bind(id,user.id,target?.id||null,reportedName,description).run();
  return json({success:true,matched:!!target,message:target?"Sūdzība nosūtīta administratoram.":"Sūdzība nosūtīta administratoram. Lietotāju administrators varēs atrast pēc norādītā vārda vai lietotājvārda."},201);
 }catch(error){console.error("Savējie user report error",String(error));return json({error:"Sūdzību pašlaik neizdevās nosūtīt. Mēģini vēlreiz."},500)}
}
