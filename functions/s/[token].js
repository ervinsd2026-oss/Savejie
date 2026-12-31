const ORIGIN = "https://www.savējie.id.lv";
const IMAGE_HOSTS = new Set([
  "images.unsplash.com", "images.pexels.com", "cdn.pixabay.com",
  "upload.wikimedia.org", "commons.wikimedia.org", "static.wixstatic.com",
  "shuba.life", "snapcalorie-webflow-website.s3.us-east-2.amazonaws.com",
  "instamart-media-assets.swiggy.com", "media.hellofresh.com", "lirp.cdn-website.com",
  "cdn.shopify.com", "www.crennrecipes.com", "hqgelsonscom.blob.core.windows.net",
  "res.cloudinary.com", "assets.meillakotona.fi", "mealpractice.b-cdn.net",
  "thiswifecooks.com", "midias.agazeta.com.br", "assets.westfield.com",
  "www.arise-app.com", "img.24sata.hr", "vegancocotte.com",
  "www.lowcarbrezepte.de", "lowcarbrezepte.de", "files.logifoodcoach.com",
  "usa.fage", "www.savējie.id.lv", "savējie.id.lv",
  "www.xn--savjie-r3a.id.lv", "xn--savjie-r3a.id.lv"
]);
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function safeImageUrl(value) {
  if (!value) return ORIGIN + "/icon.svg";
  try {
    const url = new URL(value);
    const allowed = IMAGE_HOSTS.has(url.hostname) || url.hostname.endsWith(".r2.dev") || url.hostname.endsWith(".r2.cloudflarestorage.com");
    if (url.protocol !== "https:" || !allowed || url.username || url.password) return ORIGIN + "/icon.svg";
    const proxy = new URL("/share-image", ORIGIN);
    proxy.searchParams.set("url", url.toString());
    return proxy.toString();
  } catch { return ORIGIN + "/icon.svg"; }
}
export async function onRequest({request, env, params}) {
  const token = String(params?.token || "").replace(/[^a-f0-9]/gi,"").slice(0,12);
  if (!token || !env.DB) return new Response("Kopīgošanas saite nav atrasta.", {status:404});
  const record = await env.DB.prepare("SELECT section, item_id, title, description, image_url, destination_path FROM share_links WHERE token = ? AND expires_at > ?")
    .bind(token, new Date().toISOString()).first();
  if (!record) return new Response("Šī kopīgošanas saite vairs nav pieejama.", {status:404,headers:{"content-type":"text/plain; charset=utf-8"}});
  const destination = new URL(record.destination_path, ORIGIN);
  if (destination.origin !== new URL(ORIGIN).origin || destination.pathname !== "/") return new Response("Nederīga saite.",{status:400});
  const userAgent = request.headers.get("user-agent") || "";
  const crawler = /facebookexternalhit|facebot|whatsapp|twitterbot|linkedinbot|pinterest|telegrambot|slackbot|discordbot|skypeuripreview|meta-externalagent/i.test(userAgent);
  if (!crawler) return Response.redirect(destination.toString(), 302);
  const title = escapeHtml(record.title);
  const description = escapeHtml(record.description || "Apskati šo saturu Savējos.");
  const image = escapeHtml(safeImageUrl(record.image_url));
  const canonical = escapeHtml(ORIGIN + "/s/" + token);
  const html = `<!doctype html><html lang="lv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="${canonical}"><meta property="og:type" content="article"><meta property="og:site_name" content="Savējie"><meta property="og:locale" content="lv_LV"><meta property="og:url" content="${canonical}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:image" content="${image}"><meta property="og:image:secure_url" content="${image}"><meta property="og:image:alt" content="${title}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${image}"></head><body><p><a href="${escapeHtml(destination.toString())}">Atvērt Savējos</a></p></body></html>`;
  return new Response(html, {headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store, no-cache, must-revalidate, max-age=0","vary":"User-Agent","x-content-type-options":"nosniff"}});
}
