const encoder = new TextEncoder();
const json = (data, status=200) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const b64 = bytes => { let s=""; for(const b of bytes)s+=String.fromCharCode(b); return btoa(s); };
const hashToken = async token => b64(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(token))));

export async function ensureEmailVerificationSchema(DB) {
  const columns = await DB.prepare("PRAGMA table_info(users)").all();
  if (!(columns.results || []).some(column => column.name === "email_verified_at")) {
    await DB.prepare("ALTER TABLE users ADD COLUMN email_verified_at TEXT").run();
    // Existing accounts stay usable; only accounts created after this migration require verification.
    await DB.prepare("UPDATE users SET email_verified_at=COALESCE(created_at, strftime('%Y-%m-%dT%H:%M:%fZ','now')) WHERE email_verified_at IS NULL").run();
  }
  await DB.prepare(`CREATE TABLE IF NOT EXISTS email_verification_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  await DB.prepare("CREATE INDEX IF NOT EXISTS email_verification_user_idx ON email_verification_tokens(user_id,created_at)").run();
}

export async function sendVerificationEmail(DB, env, user) {
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY nav pieejama.");
  const recent = await DB.prepare("SELECT COUNT(*) AS n FROM email_verification_tokens WHERE user_id=? AND created_at>datetime('now','-15 minutes')").bind(user.id).first();
  if (Number(recent?.n || 0) >= 3) throw new Error("Pārsniegts apstiprinājuma e-pasta nosūtīšanas limits. Pamēģini pēc 15 minūtēm.");
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = b64(tokenBytes).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
  const tokenHash = await hashToken(token);
  const expiresAt = new Date(Date.now()+24*60*60*1000).toISOString();
  await DB.prepare("DELETE FROM email_verification_tokens WHERE expires_at<=?").bind(new Date().toISOString()).run();
  await DB.prepare("INSERT INTO email_verification_tokens(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(tokenHash,user.id,expiresAt).run();
  const link = "https://www.xn--savjie-r3a.id.lv/?verify="+encodeURIComponent(token);
  const from = env.SAVIEJIE_FROM_EMAIL || "Savējie <noreply@xn--savjie-r3a.id.lv>";
  const textBody = "Sveiks! Apstiprini savu Savējie e-pasta adresi, atverot šo saiti 24 stundu laikā: "+link+"\n\nJa tu neveidoji Savējie kontu, ignorē šo ziņojumu.";
  const htmlBody = '<div style="font-family:Arial,sans-serif;background:#171719;color:#f8f3ea;padding:28px;border-radius:16px"><h2 style="color:#ffd17d">Savējie — apstiprini savu e-pastu</h2><p>Paldies, ka pievienojies Savējiem! Lai pabeigtu reģistrāciju, apstiprini savu e-pasta adresi.</p><p><a href="'+link+'" style="display:inline-block;padding:13px 20px;background:#f6b94f;color:#241506;text-decoration:none;border-radius:9px;font-weight:bold">Apstiprināt e-pastu</a></p><p>Saite derīga 24 stundas un izmantojama tikai vienu reizi.</p><p>Ja tu neveidoji Savējie kontu, ignorē šo ziņojumu.</p></div>';
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method:"POST",
      headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({from,to:[user.email],subject:"Savējie — apstiprini savu e-pastu",text:textBody,html:htmlBody})
    });
    const result = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error("Resend HTTP " + response.status + ": " + (result.message || result.name || "E-pasta piegādātājs atteica pieprasījumu."));
    return {id:result.id || null};
  } catch (error) {
    await DB.prepare("DELETE FROM email_verification_tokens WHERE token_hash=?").bind(tokenHash).run();
    throw error;
  }
}

export async function confirmEmailVerification(DB, token) {
  if (!token || token.length < 30 || token.length > 200) return {ok:false,error:"Apstiprinājuma saite nav derīga vai tās termiņš ir beidzies."};
  const tokenHash = await hashToken(token);
  const row = await DB.prepare("SELECT user_id FROM email_verification_tokens WHERE token_hash=? AND expires_at>?").bind(tokenHash,new Date().toISOString()).first();
  if (!row) return {ok:false,error:"Apstiprinājuma saite nav derīga vai tās termiņš ir beidzies. Pieprasi jaunu saiti."};
  await DB.prepare("UPDATE users SET email_verified_at=? WHERE id=?").bind(new Date().toISOString(),row.user_id).run();
  await DB.prepare("DELETE FROM email_verification_tokens WHERE token_hash=?").bind(tokenHash).run();
  return {ok:true};
}
