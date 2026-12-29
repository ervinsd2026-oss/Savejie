export async function onRequest({params,env}){
 if(!env.DB||!env.MEDIA)return new Response("Not found",{status:404});
 const row=await env.DB.prepare("SELECT image_key,image_type,expires_at FROM community_practical_tips WHERE id=?").bind(params.id).first();
 if(!row||row.expires_at<=new Date().toISOString())return new Response("Not found",{status:404});
 const object=await env.MEDIA.get(row.image_key);if(!object)return new Response("Not found",{status:404});
 return new Response(object.body,{headers:{"content-type":row.image_type||"image/jpeg","cache-control":"public, max-age=3600","x-content-type-options":"nosniff"}});
}
