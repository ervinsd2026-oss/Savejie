import { currentUser } from "../../_auth.js";
export async function onRequest({request,env,params}){
 const user=await currentUser(request,env);
 if(!user)return new Response("Unauthorized",{status:401});
 if(!env.DB||!env.MEDIA)return new Response("Storage unavailable",{status:503});
 const allowed=await env.DB.prepare("SELECT 1 FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(params.id,user.id).first();
 if(!allowed)return new Response("Not found",{status:404});
 const row=await env.DB.prepare("SELECT gd.cover_key FROM group_details gd JOIN conversations c ON c.id=gd.group_id WHERE gd.group_id=? AND c.is_group=1").bind(params.id).first();
 if(!row?.cover_key)return new Response("Not found",{status:404});
 const object=await env.MEDIA.get(row.cover_key);if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);headers.set("cache-control","private, max-age=300");headers.set("content-type",object.httpMetadata?.contentType||"image/jpeg");headers.set("x-content-type-options","nosniff");headers.set("content-length",String(object.size));
 return new Response(object.body,{headers});
}