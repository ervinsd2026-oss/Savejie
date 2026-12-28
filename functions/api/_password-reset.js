const encoder = new TextEncoder();
const json = (data, status=200) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const b64 = bytes => { let s=""; for(const b of bytes)s+=String.fromCharCode(b); return btoa(s); };
const tokenHash = async token => b64(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(token))));
const passwordHash = async password => {
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:100000},key,256);
  return `pbkdf2$100000$${b64(salt)}$${b64(new Uint8Array(bits))}`;
};
async function ensureTable(DB){
  await DB.prepare(`CREATE TABLE IF NOT EXISTS password_reset_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await DB.prepare("CREATE INDEX IF NOT EXISTS password_reset_user_idx ON password_reset_tokens(user_id,created_at)").run();
}
export async function requestPasswordReset(request,env){
  if(request.method!=="POST")return json({error:"Nepareiza metode."},405);
  if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
  let body;try{body=await request.json()}catch{return json({error:"Pārbaudi e-pasta adresi."},400)}
  const email=String(body.email||"").trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Ievadi derīgu e-pasta adresi."},400);
  if(!env.RESEND_API_KEY && (!env.EMAIL || typeof env.EMAIL.send!=="function"))return json({error:"Paroles atjaunošanas e-pasta pakalpojums vēl nav pieslēgts. Pievieno RESEND_API_KEY un SAVIEJIE_FROM_EMAIL vai aktivizē Cloudflare Email binding."},503);
  await ensureTable(env.DB);
  const user=await env.DB.prepare("SELECT id,email FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
  // Always return the same response for unknown addresses.
  if(!user)return json({ok:true,message:"Ja šī e-pasta adrese ir reģistrēta, uz to tiks nosūtīta paroles atjaunošanas saite."});
  const recent=await env.DB.prepare("SELECT COUNT(*) AS n FROM password_reset_tokens WHERE user_id=? AND created_at>datetime('now','-15 minutes')").bind(user.id).first();
  if(Number(recent?.n||0)>=3)return json({ok:true,message:"Ja šī e-pasta adrese ir reģistrēta, uz to tiks nosūtīta paroles atjaunošanas saite."});
  const bytes=crypto.getRandomValues(new Uint8Array(32));
  const token=b64(bytes).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
  const hash=await tokenHash(token);
  const expires=new Date(Date.now()+30*60*1000).toISOString();
  await env.DB.prepare("DELETE FROM password_reset_tokens WHERE user_id=?").bind(user.id).run();
  await env.DB.prepare("INSERT INTO password_reset_tokens(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(hash,user.id,expires).run();
  const link="https://www.xn--savjie-r3a.id.lv/?reset="+encodeURIComponent(token);
  const textBody="Saņēmām pieprasījumu nomainīt tavu Savējie konta paroli. Atver šo saiti 30 minūšu laikā: "+link+"\n\nJa tu šo nepieprasīji, ignorē šo ziņojumu.";
  const htmlBody='<div style="font-family:Arial,sans-serif;background:#171719;color:#f8f3ea;padding:28px;border-radius:16px"><h2 style="color:#ffd17d">Savējie — paroles atjaunošana</h2><p>Saņēmām pieprasījumu nomainīt tava konta paroli.</p><p><a href="'+link+'" style="display:inline-block;padding:13px 20px;background:#f6b94f;color:#241506;text-decoration:none;border-radius:9px;font-weight:bold">Atjaunot paroli</a></p><p>Saite derīga 30 minūtes un izmantojama tikai vienu reizi.</p><p>Ja tu šo nepieprasīji, ignorē šo ziņojumu.</p></div>';
  try{
    if(env.RESEND_API_KEY){
      const from=env.SAVIEJIE_FROM_EMAIL||"Savējie <noreply@xn--savjie-r3a.id.lv>";
      const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from,to:[user.email],subject:"Savējie — paroles atjaunošana",text:textBody,html:htmlBody})});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(result.message||"Resend e-pasta nosūtīšana neizdevās.");
    }else{
      const rawFrom=env.SAVIEJIE_FROM_EMAIL||"noreply@xn--savjie-r3a.id.lv";
      const fromEmail=rawFrom.match(/<([^>]+)>/)?.[1]||rawFrom;
      await env.EMAIL.send({from:{email:fromEmail,name:"Savējie"},to:user.email,subject:"Savējie — paroles atjaunošana",text:textBody,html:htmlBody});
    }
  }catch(error){
    console.error("Password reset email send failed:",error);
    await env.DB.prepare("DELETE FROM password_reset_tokens WHERE token_hash=?").bind(hash).run();
    return json({error:"Neizdevās nosūtīt e-pastu. Lūdzu, mēģini vēlāk."},502);
  }
  return json({ok:true,message:"Ja šī e-pasta adrese ir reģistrēta, uz to tiks nosūtīta paroles atjaunošanas saite."});
}
export async function confirmPasswordReset(request,env){
  if(request.method!=="POST")return json({error:"Nepareiza metode."},405);
  if(!env.DB)return json({error:"Datubāze nav pieslēgta."},503);
  let body;try{body=await request.json()}catch{return json({error:"Pārbaudi ievadītos datus."},400)}
  const token=String(body.token||"");
  const password=String(body.password||"");
  if(token.length<30||token.length>200)return json({error:"Paroles atjaunošanas saite nav derīga vai tās termiņš ir beidzies."},400);
  if(password.length<10||password.length>128)return json({error:"Parolei jābūt vismaz 10 rakstzīmēm."},400);
  await ensureTable(env.DB);
  const hash=await tokenHash(token);
  const row=await env.DB.prepare("SELECT user_id FROM password_reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>?").bind(hash,new Date().toISOString()).first();
  if(!row)return json({error:"Paroles atjaunošanas saite nav derīga vai tās termiņš ir beidzies. Pieprasi jaunu saiti."},400);
  const used=await env.DB.prepare("UPDATE password_reset_tokens SET used_at=? WHERE token_hash=? AND used_at IS NULL AND expires_at>?").bind(new Date().toISOString(),hash,new Date().toISOString()).run();
  if(Number(used.meta?.changes||0)!==1)return json({error:"Šī saite jau ir izmantota vai tās termiņš ir beidzies. Pieprasi jaunu saiti."},400);
  const digest=await passwordHash(password);
  await env.DB.prepare("UPDATE users SET password_hash=? WHERE id=?").bind(digest,row.user_id).run();
  await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(row.user_id).run();
  await env.DB.prepare("DELETE FROM password_reset_tokens WHERE user_id=?").bind(row.user_id).run();
  return json({ok:true,message:"Parole veiksmīgi nomainīta. Tagad vari pieslēgties ar jauno paroli."});
}
