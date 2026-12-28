const enc=new TextEncoder();
const b64u=bytes=>{let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")};
const unb64u=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((s.length+3)%4)),c=>c.charCodeAt(0));
const concat=(...parts)=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out};
async function hmac(key,data){const k=await crypto.subtle.importKey("raw",key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);return new Uint8Array(await crypto.subtle.sign("HMAC",k,data))}
async function expand(prk,info,length){let out=new Uint8Array(),last=new Uint8Array(),i=1;while(out.length<length){last=await hmac(prk,concat(last,info,new Uint8Array([i++])));out=concat(out,last)}return out.slice(0,length)}
async function jwt(privateJwk,publicKey,audience){const header=b64u(enc.encode(JSON.stringify({typ:"JWT",alg:"ES256"})));const payload=b64u(enc.encode(JSON.stringify({aud:audience,exp:Math.floor(Date.now()/1000)+43200,sub:"mailto:savejie.id@gmail.com"})));const input=enc.encode(header+"."+payload);const key=await crypto.subtle.importKey("jwk",privateJwk,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);const sig=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,input));return header+"."+payload+"."+b64u(sig)}
async function encryptPayload(subscription,payload){const ua=unb64u(subscription.p256dh),auth=unb64u(subscription.auth);const uaKey=await crypto.subtle.importKey("raw",ua,{name:"ECDH",namedCurve:"P-256"},false,[]);const server=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);const serverPub=new Uint8Array(await crypto.subtle.exportKey("raw",server.publicKey));const shared=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:uaKey},server.privateKey,256));const authPrk=await hmac(auth,shared);const ikm=await expand(authPrk,concat(enc.encode("WebPush: info\0"),ua,serverPub),32);const salt=crypto.getRandomValues(new Uint8Array(16));const prk=await hmac(salt,ikm);const cek=await expand(prk,enc.encode("Content-Encoding: aes128gcm\0"),16);const nonce=await expand(prk,enc.encode("Content-Encoding: nonce\0"),12);const plain=concat(enc.encode(JSON.stringify(payload)),new Uint8Array([2]));const aes=await crypto.subtle.importKey("raw",cek,{name:"AES-GCM"},false,["encrypt"]);const cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,tagLength:128},aes,plain));const header=new Uint8Array(21+serverPub.length);header.set(salt,0);new DataView(header.buffer).setUint32(16,4096);header[20]=serverPub.length;header.set(serverPub,21);return concat(header,cipher)}
export async function sendPushToUser(env,userId,payload={}) {
 try {
  const [key,rows,counts] = await Promise.all([
   env.DB.prepare("SELECT public_key,private_jwk FROM push_vapid_keys WHERE id='primary'").first(),
   env.DB.prepare("SELECT endpoint,p256dh,auth FROM push_subscriptions WHERE user_id=?").bind(userId).all(),
   env.DB.prepare("SELECT (SELECT COUNT(*) FROM notifications WHERE recipient_id=? AND read_at IS NULL AND type<>'message_received') AS notices,(SELECT COUNT(*) FROM messages m JOIN conversation_members cm ON cm.conversation_id=m.conversation_id AND cm.user_id=? WHERE m.sender_id<>? AND NOT EXISTS(SELECT 1 FROM message_reads r WHERE r.message_id=m.id AND r.user_id=?) AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?)) AS messages").bind(userId,userId,userId,userId,userId).first()
  ]);
  if (!key || !rows.results?.length) return;
  const privateJwk=JSON.parse(key.private_jwk);
  const badgeCount=Number(counts?.notices||0)+Number(counts?.messages||0);
  const badgePayload={badgeCount};
  await Promise.all(rows.results.map(async sub=>{
   try {
    const endpoint=new URL(sub.endpoint);
    const token=await jwt(privateJwk,key.public_key,endpoint.origin);
    const body=await encryptPayload(sub,badgePayload);
    const response=await fetch(sub.endpoint,{method:"POST",headers:{"Authorization":"vapid t="+token+", k="+key.public_key,"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream","TTL":"86400","Urgency":"normal"},body});
    if(response.status===404||response.status===410) await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint=?").bind(sub.endpoint).run();
   } catch(error) { console.error("Savējie push delivery failed:",String(error)); }
  }));
 } catch(error) { console.error("Savējie push setup failed:",String(error)); }
}