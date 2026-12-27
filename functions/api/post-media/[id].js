import { currentUser } from "../_auth.js";
export async function onRequest({request,env,params}){
 const user=await currentUser(request,env);
 if(!user)return new Response("Unauthorized",{status:401});
 if(!env.DB||!env.MEDIA)return new Response("Storage unavailable",{status:503});
 await env.DB.prepare("UPDATE posts SET expires_at=strftime('%Y-%m-%dT%H:%M:%fZ',created_at,'+24 hours') WHERE id=? AND expires_at IS NULL AND marketplace_listing_id IS NULL AND COALESCE(moderation_status,'approved')='approved'").bind(params.id).run();
 const post=await env.DB.prepare("SELECT media_key,media_type,moderation_status,user_id,visibility,recipient_id,expires_at,post_type FROM posts WHERE id=?").bind(params.id).first();
 if(!post)return new Response("Not found",{status:404});
 if(post.moderation_status==="pending_review"&&user.id!==post.user_id&&user.id!=="712bb99b-2db5-4cf1-8a2b-cd2b4bbee12f")return new Response("Not found",{status:404});
 if(post.moderation_status==="rejected"&&user.id!==post.user_id&&user.id!=="712bb99b-2db5-4cf1-8a2b-cd2b4bbee12f")return new Response("Not found",{status:404});
 if(post.expires_at&&post.expires_at<=new Date().toISOString())return new Response("Not found",{status:404});
 if(post.visibility==="friend"&&post.user_id!==user.id&&post.recipient_id!==user.id)return new Response("Not found",{status:404});
 if(!post?.media_key)return new Response("Not found",{status:404});
 const object=await env.MEDIA.get(post.media_key);
 if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);
 headers.set("cache-control","private, max-age=60");
 headers.set("content-type",object.httpMetadata?.contentType||(post.media_type==="video"?"video/mp4":"image/jpeg"));
 headers.set("x-content-type-options","nosniff");
 headers.set("content-length",String(object.size));
 return new Response(object.body,{headers});
}