import { ensureEmailVerificationSchema, sendVerificationEmail, confirmEmailVerification } from "./_email-verification.js";
const COOKIE = "savejie_session";
const ADMIN_EMAIL = "daukstse2022@gmail.com";
export function isPrimaryAdmin(user) {
  return String(user?.email || "").trim().toLowerCase() === ADMIN_EMAIL;
}
export function isAdminUser(user) {
  return isPrimaryAdmin(user) || user?.is_admin === true;
}
let adminSchemaPromise;
async function ensureAdminSchema(db) {
  if (!adminSchemaPromise) adminSchemaPromise = db.prepare(`CREATE TABLE IF NOT EXISTS admin_emails (
    email TEXT PRIMARY KEY COLLATE NOCASE,
    added_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  )`).run();
  try { await adminSchemaPromise; } catch (error) { adminSchemaPromise = null; throw error; }
}
async function hasAdminEmail(email, db) {
  const normalized = String(email || "").trim().toLowerCase();
  if (normalized === ADMIN_EMAIL) return true;
  const row = await db.prepare("SELECT 1 AS yes FROM admin_emails WHERE email=? COLLATE NOCASE").bind(normalized).first();
  return !!row;
}
const SESSION_DAYS = 30;
const encoder = new TextEncoder();
let userModerationSchemaPromise;
async function ensureUserModerationSchema(db) {
  if (!userModerationSchemaPromise) userModerationSchemaPromise = (async () => {
    const columns = await db.prepare("PRAGMA table_info(users)").all();
    if (!(columns.results || []).some(column => column.name === "blocked_until")) await db.prepare("ALTER TABLE users ADD COLUMN blocked_until TEXT").run();
    if (!(columns.results || []).some(column => column.name === "welcome_dismissed_at")) await db.prepare("ALTER TABLE users ADD COLUMN welcome_dismissed_at TEXT").run();
    if (!(columns.results || []).some(column => column.name === "country_code")) await db.prepare("ALTER TABLE users ADD COLUMN country_code TEXT").run();
  })();
  try { await userModerationSchemaPromise; } catch (error) { userModerationSchemaPromise = null; throw error; }
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function cookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return null;
}
function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value) {
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toBase64(new Uint8Array(digest));
}
async function passwordHash(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return `pbkdf2$100000$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`;
}
async function verifyPassword(password, stored) {
  try {
    const [kind, rounds, salt, expected] = stored.split("$");
    if (kind !== "pbkdf2" || rounds !== "100000") return false;
    const actual = await passwordHash(password, fromBase64(salt));
    const actualBytes = fromBase64(actual.split("$")[3]);
    const expectedBytes = fromBase64(expected);
    if (actualBytes.length !== expectedBytes.length) return false;
    let diff = 0;
    for (let i = 0; i < actualBytes.length; i++) diff |= actualBytes[i] ^ expectedBytes[i];
    return diff === 0;
  } catch { return false; }
}
export async function createSession(userId, env) {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toBase64(tokenBytes).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)").bind(tokenHash,userId,expires).run();
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}
export async function currentUser(request, env, options = {}) {
  await ensureUserModerationSchema(env.DB);
  await ensureAdminSchema(env.DB);
  const token = cookieValue(request, COOKIE);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT u.id,u.email,u.username,u.display_name,u.avatar_url,u.bio,u.subscription_plan,u.subscription_status,u.subscription_ends_at,u.stripe_customer_id,u.stripe_subscription_id,u.blocked_until,u.created_at,u.welcome_dismissed_at,u.country_code FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?"
  ).bind(tokenHash,new Date().toISOString()).first();
  if (!options.allowBlocked && row?.blocked_until && row.blocked_until > new Date().toISOString()) return null;
  if (row) row.is_admin = await hasAdminEmail(row.email, env.DB);
  return row || null;
}
async function handleAuthInternal(request, env, action) {
  if (!env.DB) return json({ error: "Datubāze nav pieslēgta." }, 503);
  await ensureAdminSchema(env.DB);
  await ensureEmailVerificationSchema(env.DB);
  if (request.method !== "POST" && action !== "me") return json({ error: "Nepareiza metode." }, 405);
  if (action === "me") {
    const user = await currentUser(request, env);
    return json({ user });
  }
  if (action === "logout") {
    const token = cookieValue(request, COOKIE);
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: "Pārbaudi ievadītos datus." }, 400); }
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (action === "verify-email") {
    const result = await confirmEmailVerification(env.DB, String(body.token || ""));
    return result.ok ? json({ ok:true,returnPath:result.returnPath||null,message:"E-pasta adrese veiksmīgi apstiprināta. Tagad vari pieslēgties." }) : json({ error:result.error },400);
  }
  if (action === "resend-verification") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 128) return json({ error:"Ievadi derīgu e-pastu un paroli." },400);
    const user = await env.DB.prepare("SELECT id,email,password_hash,email_verified_at FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
    if (!user || user.email_verified_at || !(await verifyPassword(password,user.password_hash))) return json({ ok:true,message:"Ja kontam nepieciešams apstiprinājums, uz norādīto e-pastu tiks nosūtīta jauna saite." });
    try { await sendVerificationEmail(env.DB,env,user,body.returnPath); }
    catch (error) {
      console.error("Savējie verification resend failed:",error);
      return json({ error:String(error.message||"Neizdevās nosūtīt apstiprinājuma e-pastu.") },502);
    }
    return json({ ok:true,message:"Nosūtījām jaunu apstiprinājuma saiti. Pārbaudi savu e-pastu." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 128) {
    return json({ error: "Ievadi derīgu e-pastu un paroli ar vismaz 10 rakstzīmēm." }, 400);
  }
  if (action === "register") {
    const username = String(body.username || "").trim().toLowerCase();
    const emailConfirm = String(body.emailConfirm || "").trim().toLowerCase();
    if (emailConfirm !== email) return json({ error: "E-pasta adreses nesakrīt." }, 400);
    const firstName = String(body.firstName || "").trim();
    const lastName = String(body.lastName || "").trim();
    const displayName = `${firstName} ${lastName}`.trim();
    const phoneNumber = String(body.phoneNumber || "").trim();
    const countryCode = String(body.countryCode || "").trim().toUpperCase();
    const gender = String(body.gender || "");
    const dateOfBirth = `${String(body.birthYear||'')}-${String(body.birthMonth||'').padStart(2,'0')}-${String(body.birthDay||'').padStart(2,'0')}`;
    const termsAccepted = body.termsAccepted === true;
    const privacyAccepted = body.privacyAccepted === true;
    const dob = new Date(`${dateOfBirth}T00:00:00Z`);
    const now = new Date();
    let age = now.getUTCFullYear() - dob.getUTCFullYear();
    if (now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate())) age--;
    const validDate = !Number.isNaN(dob.getTime()) && dob.toISOString().slice(0,10) === dateOfBirth && dob <= new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
    if (!/^[a-z0-9_.]{3,24}$/.test(username) || firstName.length < 1 || firstName.length > 24 || lastName.length < 1 || lastName.length > 24 || displayName.length > 48) {
      return json({ error: "Pārbaudi vārdu, uzvārdu un lietotājvārdu. Lietotājvārdam jābūt 3–24 rakstzīmes." }, 400);
    }
    const europeanCountryCodes = new Set("AL AD AM AT AZ BY BE BA BG CZ DK FR GR GE HR EE IE IS IT KZ CY XK RU LV LI LT LU MT MD MC ME NL NO PL PT RO SM RS SK SI FI ES CH TR UA HU GB DE VA SE MK".split(" "));
    if (!europeanCountryCodes.has(countryCode)) return json({ error: "Izvēlies derīgu Eiropas valsti." }, 400);
    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber) || !['male','female'].includes(gender) || !validDate || age < 10) {
      return json({ error: "Ievadi derīgu starptautisko tālruņa numuru, dzimumu un dzimšanas datumu. Minimālais reģistrācijas vecums ir 10 gadi." }, 400);
    }
    if (!termsAccepted || !privacyAccepted) return json({ error: "Lai izveidotu kontu, jāpiekrīt Lietošanas noteikumiem un Privātuma politikai." }, 400);
    const columns = await env.DB.prepare("PRAGMA table_info(users)").all();
    const existing = new Set((columns.results || []).map(column => column.name));
    for (const [name,type] of [['phone_number','TEXT'],['gender','TEXT'],['date_of_birth','TEXT'],['birthday','TEXT'],['country_code','TEXT'],['terms_accepted_at','TEXT'],['privacy_accepted_at','TEXT']]) {
      if (!existing.has(name)) await env.DB.prepare(`ALTER TABLE users ADD COLUMN ${name} ${type}`).run();
    }
    // If a previous registration created the user but email delivery failed,
    // do not strand the address behind a UNIQUE constraint. Re-send verification
    // only when the unverified account's password matches.
    const pendingUser = await env.DB.prepare("SELECT id,email,password_hash,email_verified_at FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
    if (pendingUser) {
      if (pendingUser.email_verified_at || !(await verifyPassword(password,pendingUser.password_hash))) {
        return json({ error: "Šis e-pasts jau ir reģistrēts. Ja tas ir tavs konts, pieslēdzies vai atjauno paroli." }, 409);
      }
      try {
        await sendVerificationEmail(env.DB,env,pendingUser,body.returnPath);
      } catch (error) {
        console.error("Savējie pending verification resend failed:",error);
        return json({ error:"Konts jau ir izveidots, bet apstiprinājuma e-pastu neizdevās nosūtīt. " + String(error.message || "Pārbaudi e-pasta piegādes iestatījumus.") , code:"VERIFICATION_EMAIL_FAILED" },502);
      }
      return json({ verificationRequired:true,email,message:"Šis konts jau ir izveidots, bet e-pasts vēl nav apstiprināts. Nosūtījām jaunu apstiprinājuma vēstuli." },200);
    }

    const acceptedAt = new Date().toISOString();
    const passwordDigest = await passwordHash(password);
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare("INSERT INTO users (id,email,username,display_name,password_hash,phone_number,gender,date_of_birth,birthday,country_code,terms_accepted_at,privacy_accepted_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,email,username,displayName,passwordDigest,phoneNumber,gender,dateOfBirth,dateOfBirth,countryCode,acceptedAt,acceptedAt).run();
    } catch (error) {
      const message = String(error);
      if (message.includes("UNIQUE")) return json({ error: "Šis e-pasts vai lietotājvārds jau ir reģistrēts." }, 409);
      throw error;
    }
    try {
      await sendVerificationEmail(env.DB,env,{id,email},body.returnPath);
    } catch (error) {
      console.error("Savējie verification email failed:",error);
      return json({ error:"Konts ir izveidots, bet apstiprinājuma e-pastu neizdevās nosūtīt. " + String(error.message || "Pārbaudi e-pasta piegādes iestatījumus.") + " Pieslēgšanās logā vari pieprasīt jaunu vēstuli.", code:"VERIFICATION_EMAIL_FAILED" },502);
    }
    return json({ verificationRequired:true,email,message:"Konts izveidots. Pārbaudi savu e-pastu un apstiprini adresi, lai pieslēgtos." },201);
  }
  if (action === "login") {
    await ensureUserModerationSchema(env.DB);
    const user = await env.DB.prepare("SELECT id,email,username,display_name,password_hash,blocked_until,created_at,country_code,email_verified_at FROM users WHERE email=?").bind(email).first();
    if (!user || !(await verifyPassword(password,user.password_hash))) return json({ error: "E-pasts vai parole nav pareiza." }, 401);
    if (user.blocked_until && user.blocked_until > new Date().toISOString()) return json({ error: "Tavs Savējie konts ir īslaicīgi bloķēts līdz " + new Date(user.blocked_until).toLocaleString("lv-LV", { timeZone: "Europe/Riga" }) + ". Ja uzskati, ka tā ir kļūda, sazinies ar atbalstu." , blocked_until: user.blocked_until }, 403);
    if (!user.email_verified_at) return json({ error:"Pirms pieslēgšanās apstiprini savu e-pasta adresi. Ja vēstule nav saņemta, vari pieprasīt jaunu.", code:"EMAIL_NOT_VERIFIED" },403);
    return json({ user: { id:user.id,email:user.email,username:user.username,display_name:user.display_name,country_code:user.country_code||null,created_at:user.created_at,is_admin:await hasAdminEmail(user.email,env.DB) } }, 200, { "set-cookie": await createSession(user.id,env) });
  }
  return json({ error: "Neatrasta darbība." }, 404);
}


export async function handleAuth(request, env, action) {
  try {
    return await handleAuthInternal(request, env, action);
  } catch (error) {
    console.error("Savējie auth API error:", error);
    return json({ error: "Servera kļūda, apstrādājot pieprasījumu. Lūdzu, mēģini vēlreiz." }, 500);
  }
}
