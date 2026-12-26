import { currentUser } from "../../_auth.js";
export async function onRequest({request,env,params}){
 if(request.method!=="GET")return new Response("Method not allowed",{status:405});
 const me=await currentUser(request,env);if(!me)return new Response("Unauthorized",{status:401});
 const row=await env.DB.prepare("SELECT m.media_key FROM messages m JOIN conversation_members cm ON cm.conversation_id=m.conversation_id WHERE m.id=? AND cm.user_id=?").bind(params.id,me.id).first();
 if(!row?.media_key||!env.MEDIA)return new Response("Not found",{status:404});
 const object=await env.MEDIA.get(row.media_key);if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);headers.set("cache-control","private, no-store");headers.set("etag",object.httpEtag);
 return new Response(object.body,{headers});
}
