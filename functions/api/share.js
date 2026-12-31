const ORIGIN = "https://www.savējie.id.lv";
const IMAGE_HOSTS = new Set([
  "images.unsplash.com", "images.pexels.com", "cdn.pixabay.com",
  "upload.wikimedia.org", "commons.wikimedia.org", "static.wixstatic.com", "shuba.life", "snapcalorie-webflow-website.s3.us-east-2.amazonaws.com", "instamart-media-assets.swiggy.com", "media.hellofresh.com", "lirp.cdn-website.com", "cdn.shopify.com", "www.crennrecipes.com", "hqgelsonscom.blob.core.windows.net", "res.cloudinary.com", "assets.meillakotona.fi", "mealpractice.b-cdn.net", "thiswifecooks.com", "midias.agazeta.com.br", "assets.westfield.com", "www.arise-app.com", "img.24sata.hr", "vegancocotte.com",
  "www.lowcarbrezepte.de", "lowcarbrezepte.de", "files.logifoodcoach.com",
  "usa.fage", "www.savējie.id.lv", "savējie.id.lv",
  "www.xn--savjie-r3a.id.lv", "xn--savjie-r3a.id.lv"
]);
function json(data, status=200) {
  return new Response(JSON.stringify(data), {status, headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
}
function safeImage(value, requestUrl) {
  if (!value) return "";
  try {
    const url = new URL(value, ORIGIN);
    const host = url.hostname;
    const allowed = IMAGE_HOSTS.has(host) || host.endsWith(".r2.dev") || host.endsWith(".r2.cloudflarestorage.com");
    if (url.protocol !== "https:" || !allowed || url.username || url.password) return "";
    return url.toString();
  } catch { return ""; }
}
export async function onRequest({request, env}) {
  if (request.method !== "POST") return json({error:"Metode nav atļauta."},405);
  if (!env.DB) return json({error:"Kopīgošanas datubāze nav pievienota."},503);
  let body;
  try { body = await request.json(); } catch { return json({error:"Nederīgs pieprasījums."},400); }
  const section = String(body.section || "");
  const itemId = String(body.id || "").trim();
  const title = String(body.title || "").trim().slice(0,120);
  const description = String(body.description || "").trim().slice(0,300);
  const image = safeImage(body.image, new URL(request.url));
  const destinationPath = String(body.destinationPath || "");
  if (!["recipes","handmade","practical-tips"].includes(section) ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(itemId) || !title ||
      !destinationPath.startsWith("/") || destinationPath.startsWith("//")) {
    return json({error:"Trūkst nepieciešamās kopīgošanas informācijas."},400);
  }
  let destination;
  try { destination = new URL(destinationPath, ORIGIN); } catch { return json({error:"Nederīga satura adrese."},400); }
  const expectedParam = section === "recipes" ? "recipe" : section === "handmade" ? "handmade" : "tip";
  if (destination.origin !== new URL(ORIGIN).origin || destination.pathname !== "/" ||
      destination.searchParams.get("section") !== section ||
      destination.searchParams.get(expectedParam) !== itemId) {
    return json({error:"Nederīga satura adrese."},400);
  }
  const now = new Date();
  const expires = new Date(now.getTime() + 10 * 365 * 24 * 60 * 60 * 1000).toISOString();
  for (let attempt=0; attempt<3; attempt++) {
    const token = crypto.randomUUID().replace(/-/g,"").slice(0,12);
    try {
      await env.DB.prepare("INSERT INTO share_links (token, section, item_id, title, description, image_url, destination_path, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(token, section, itemId, title, description, image, destination.pathname + destination.search, expires).run();
      return json({url: ORIGIN + "/s/" + token, token});
    } catch (error) {
      if (attempt === 2) return json({error:"Neizdevās izveidot īso kopīgošanas saiti."},500);
    }
  }
  return json({error:"Neizdevās izveidot īso kopīgošanas saiti."},500);
}
