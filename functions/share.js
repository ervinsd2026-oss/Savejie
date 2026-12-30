function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]))}
function safeHttpUrl(value,base){try{const url=new URL(String(value||""),base);return url.protocol==="https:"?url:null}catch{return null}}
export async function onRequest({request}) {
  const requestUrl=new URL(request.url);
  const title=(requestUrl.searchParams.get("title")||"Savējie — recepte").trim().slice(0,120);
  const description=(requestUrl.searchParams.get("description")||"Apskati šo saturu Savējos.").trim().slice(0,300);
  const publicOrigin="https://www.savējie.id.lv";
  const destination=safeHttpUrl(requestUrl.searchParams.get("url"),publicOrigin);
  const image=safeHttpUrl(requestUrl.searchParams.get("image"),publicOrigin);
  const allowedHost=host=>host==="www.savējie.id.lv"||host==="savējie.id.lv"||host==="www.xn--savjie-r3a.id.lv"||host==="xn--savjie-r3a.id.lv"||host.endsWith(".savejie.pages.dev");
  if(!destination||!allowedHost(destination.hostname))return new Response("Nederīga kopīgošanas saite.",{status:400,headers:{"content-type":"text/plain; charset=utf-8"}});
  const refreshToken=(requestUrl.searchParams.get("refresh")||"").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,40);
  const imageProxyUrl=new URL("/share-image",publicOrigin);
  if(image){imageProxyUrl.searchParams.set("url",image.toString());if(refreshToken)imageProxyUrl.searchParams.set("v",refreshToken)}
  const imageUrl=image?imageProxyUrl.toString():new URL("/icon.svg",publicOrigin).toString();
  const shareUrl=requestUrl.toString();
  const userAgent=request.headers.get("user-agent")||"";
  const isSocialCrawler=/facebookexternalhit|facebot|whatsapp|twitterbot|linkedinbot|pinterest|telegrambot|slackbot|discordbot/i.test(userAgent);
  let imageMetaTags="";
  if(image&&isSocialCrawler){
    try{
      const metadataUrl=new URL(imageUrl);
      metadataUrl.searchParams.set("metadata","1");
      const metadataResponse=await fetch(metadataUrl.toString(),{headers:{"Accept":"image/jpeg,image/png,image/gif","User-Agent":"facebookexternalhit/1.1"}});
      if(metadataResponse.ok){
        const type=metadataResponse.headers.get("x-image-content-type")||"";
        const width=metadataResponse.headers.get("x-image-width")||"";
        const height=metadataResponse.headers.get("x-image-height")||"";
        if(/^image\/(jpeg|png|gif)$/.test(type))imageMetaTags+=`<meta property="og:image:type" content="${type}">`;
        if(/^\d{1,5}$/.test(width)&&/^\d{1,5}$/.test(height)){
          imageMetaTags+=`<meta property="og:image:width" content="${width}"><meta property="og:image:height" content="${height}">`;
        }
      }
      await metadataResponse.body?.cancel();
    }catch(error){/* Keep the explicit og:image tag even if optional metadata lookup fails. */}
  }
  const safeTitle=escapeHtml(title),safeDescription=escapeHtml(description),safeImage=escapeHtml(imageUrl),safeDestination=escapeHtml(destination.toString()),safeShare=escapeHtml(shareUrl);
  const redirectDestination=JSON.stringify(destination.toString()).replace(/</g,"\\u003c");
  const html=`<!doctype html><html lang="lv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle} — Savējie</title><meta name="description" content="${safeDescription}"><link rel="canonical" href="${safeShare}"><meta property="og:type" content="article"><meta property="og:site_name" content="Savējie"><meta property="og:locale" content="lv_LV"><meta property="og:title" content="${safeTitle}"><meta property="og:description" content="${safeDescription}"><meta property="og:image" content="${safeImage}"><meta property="og:image:url" content="${safeImage}"><meta property="og:image:secure_url" content="${safeImage}">${imageMetaTags}<meta property="og:image:alt" content="${safeTitle}"><meta property="og:url" content="${safeShare}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${safeTitle}"><meta name="twitter:description" content="${safeDescription}"><meta name="twitter:image" content="${safeImage}"><style>body{margin:0;background:#111112;color:#f4f0e8;font:16px system-ui,sans-serif;display:grid;min-height:100vh;place-items:center}.card{width:min(92vw,680px);overflow:hidden;border:1px solid #80683e;border-radius:20px;background:#1a1a1e}.card img{display:block;width:100%;max-height:430px;object-fit:cover}.copy{padding:24px}.copy h1{margin:0 0 10px;color:#e8c77e;font-size:clamp(22px,4vw,32px)}.copy p{line-height:1.6;color:#ddd5c5}.copy a{display:inline-block;margin-top:12px;padding:12px 20px;border-radius:10px;background:#d9ad5e;color:#17130d;text-decoration:none;font-weight:700}</style></head><body><main class="card"><img src="${safeImage}" alt="${safeTitle}"><div class="copy"><h1>${safeTitle}</h1><p>${safeDescription}</p><a href="${safeDestination}">Atvērt Savējos</a></div></main>${isSocialCrawler?"":"<script>window.location.replace("+redirectDestination+")</script>"}</body></html>`;
  return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store, no-cache, must-revalidate, max-age=0","x-content-type-options":"nosniff"}});
}