import { currentUser } from "../_auth.js";
export async function onRequest({request,env,params}){
 const user=await currentUser(request,env);
 if(!user)return new Response("Unauthorized",{status:401});
 if(!env.DB||!env.MEDIA)return new Response("Storage unavailable",{status:503});
 const row=await env.DB.prepare("SELECT media_keys,expires_at,status FROM marketplace_listings WHERE id=?").bind(params.id).first();
 if(!row||row.status==="removed"||row.expires_at<=new Date().toISOString())return new Response("Not found",{status:404});
 const keys=JSON.parse(row.media_keys||"[]"),index=Number(new URL(request.url).searchParams.get("image")||0),key=keys[index];
 if(!key)return new Response("Not found",{status:404});
 const object=await env.MEDIA.get(key);if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);headers.set("cache-control","private, max-age=300");headers.set("content-type",object.httpMetadata?.contentType||"image/jpeg");headers.set("x-content-type-options","nosniff");headers.set("content-length",String(object.size));
 return new Response(object.body,{headers});
}