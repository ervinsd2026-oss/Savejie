import { currentUser } from "../../_auth.js";
export async function onRequest({request,env,params}){
 if(request.method!=="GET")return new Response("Method not allowed",{status:405});
 const me=await currentUser(request,env);if(!me)return new Response("Unauthorized",{status:401});
 const row=await env.DB.prepare("SELECT m.media_key FROM messages m JOIN conversation_members cm ON cm.conversation_id=m.conversation_id WHERE m.id=? AND cm.user_id=?").bind(params.id,me.id).first();
 if(!row?.media_key||!env.MEDIA)return new Response("Not found",{status:404});
 const object=await env.MEDIA.get(row.media_key);if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);const key=String(row.media_key||"");if(/\.(mp4|webm)$/i.test(key)&&!String(headers.get("content-type")||"").startsWith("video/"))headers.set("content-type",key.toLowerCase().endsWith(".mp4")?"video/mp4":"video/webm");else if(/\.(ogg|m4a|mp3|wav|aac|flac|3gp|3g2)$/i.test(key)&&!String(headers.get("content-type")||"").startsWith("audio/"))headers.set("content-type",key.toLowerCase().endsWith(".ogg")?"audio/ogg":key.toLowerCase().endsWith(".m4a")?"audio/mp4":key.toLowerCase().endsWith(".mp3")?"audio/mpeg":key.toLowerCase().endsWith(".wav")?"audio/wav":"audio/webm");headers.set("cache-control","private, no-store");headers.set("etag",object.httpEtag);
 return new Response(object.body,{headers});
}
