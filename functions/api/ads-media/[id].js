import { currentUser } from "../_auth.js";
import { ensureAds } from "../_ads.js";

export async function onRequest({request,env,params}){
  if(request.method!=="GET")return new Response("Method not allowed",{status:405});
  const me=await currentUser(request,env);
  if(!me)return new Response("Unauthorized",{status:401});
  if(!env.DB||!env.MEDIA)return new Response("Storage unavailable",{status:503});
  await ensureAds(env.DB);
  const ad=await env.DB.prepare("SELECT user_id,media_key,media_type,status,payment_status,expires_at FROM ads WHERE id=?").bind(params.id).first();
  if(!ad?.media_key)return new Response("Not found",{status:404});
  const owner=ad.user_id===me.id;
  const publicActive=ad.status==="active"&&ad.payment_status==="paid"&&ad.expires_at&&ad.expires_at>new Date().toISOString();
  if(!owner&&!publicActive)return new Response("Not found",{status:404});
  const object=await env.MEDIA.get(ad.media_key);
  if(!object)return new Response("Not found",{status:404});
  const headers=new Headers();
  object.writeHttpMetadata(headers);
  headers.set("content-type",object.httpMetadata?.contentType||(ad.media_type==="video"?"video/mp4":"image/jpeg"));
  headers.set("cache-control","private, no-store");
  headers.set("x-content-type-options","nosniff");
  headers.set("content-length",String(object.size));
  return new Response(object.body,{headers});
}
