import { currentUser } from "../../_auth.js";
import { ensureMessageExpiry, removeExpiredMessage } from "../../_retention.js";
export async function onRequest({request,env,params}){
 if(request.method!=="GET")return new Response("Method not allowed",{status:405});
 const me=await currentUser(request,env);if(!me)return new Response("Unauthorized",{status:401});
 await ensureMessageExpiry(env.DB);
 const row=await env.DB.prepare("SELECT m.media_key,m.expires_at FROM messages m JOIN conversation_members cm ON cm.conversation_id=m.conversation_id WHERE m.id=? AND cm.user_id=?").bind(params.id,me.id).first();
 if(!row?.media_key||!env.MEDIA)return new Response("Not found",{status:404});
 if(!row.expires_at||new Date(row.expires_at).getTime()<=Date.now()){await removeExpiredMessage(env,params.id);return new Response("Not found",{status:404});}
 const key=String(row.media_key||"");
 const download=new URL(request.url).searchParams.get("download")==="1";
 if(download){
  const plan=await env.DB.prepare("SELECT subscription_plan,subscription_status FROM users WHERE id=?").bind(me.id).first();
  if(plan?.subscription_status!=="active"||!["premium","premium_plus"].includes(plan?.subscription_plan))return new Response("Lejupielāde pieejama Premium un Premium Plus abonentiem.",{status:403});
 }
 const object=await env.MEDIA.get(key);if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);
 if(/\/voice-[^/]+\.(webm|mp4)$/i.test(key)&&!String(headers.get("content-type")||"").startsWith("audio/"))headers.set("content-type",key.toLowerCase().endsWith(".mp4")?"audio/mp4":"audio/webm");
 else if(/\.(mp4|webm)$/i.test(key)&&!String(headers.get("content-type")||"").startsWith("video/")&&!String(headers.get("content-type")||"").startsWith("audio/"))headers.set("content-type",key.toLowerCase().endsWith(".mp4")?"video/mp4":"video/webm");
 else if(/\.(ogg|m4a|mp3|wav|aac|flac|3gp|3g2)$/i.test(key)&&!String(headers.get("content-type")||"").startsWith("audio/"))headers.set("content-type",key.toLowerCase().endsWith(".ogg")?"audio/ogg":key.toLowerCase().endsWith(".m4a")?"audio/mp4":key.toLowerCase().endsWith(".mp3")?"audio/mpeg":key.toLowerCase().endsWith(".wav")?"audio/wav":"audio/webm");
 if(download){
  const ext=(key.match(/\\.([a-z0-9]+)$/i)||[])[1]||"mp3";
  headers.set("content-disposition",`attachment; filename="savejie-audio.${ext}"`);
 }
 headers.set("cache-control","private, no-store");headers.set("etag",object.httpEtag);headers.set("x-content-type-options","nosniff");
 return new Response(object.body,{headers});
}