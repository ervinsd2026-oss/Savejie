const ALLOWED_IMAGE_HOSTS = new Set([
  "images.unsplash.com","images.pexels.com","cdn.pixabay.com","upload.wikimedia.org","commons.wikimedia.org",
  "static.wixstatic.com", "shuba.life", "snapcalorie-webflow-website.s3.us-east-2.amazonaws.com", "instamart-media-assets.swiggy.com", "media.hellofresh.com", "lirp.cdn-website.com", "cdn.shopify.com", "www.crennrecipes.com", "hqgelsonscom.blob.core.windows.net", "res.cloudinary.com", "assets.meillakotona.fi", "mealpractice.b-cdn.net", "thiswifecooks.com", "midias.agazeta.com.br", "assets.westfield.com", "www.arise-app.com", "img.24sata.hr", "vegancocotte.com","www.lowcarbrezepte.de","lowcarbrezepte.de","files.logifoodcoach.com","usa.fage",
  "www.savējie.id.lv","savējie.id.lv","www.xn--savjie-r3a.id.lv","xn--savjie-r3a.id.lv"
]);
function allowedImageUrl(value, base) {
  try {
    const url = new URL(value, base);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const hostAllowed = ALLOWED_IMAGE_HOSTS.has(url.hostname) || url.hostname.endsWith(".r2.dev") || url.hostname.endsWith(".r2.cloudflarestorage.com");
    if (!hostAllowed || url.hostname === new URL(base).hostname && url.pathname.startsWith("/share-image")) return null;
    return url;
  } catch { return null; }
}
function getImageDimensions(buffer, contentType) {
  const data = new Uint8Array(buffer);
  if (contentType === "image/png" && data.length >= 24 &&
      data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) {
    const view = new DataView(buffer);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (contentType === "image/gif" && data.length >= 10 &&
      data[0] === 0x47 && data[1] === 0x49 && data[2] === 0x46) {
    return { width: data[6] | (data[7] << 8), height: data[8] | (data[9] << 8) };
  }
  if (contentType === "image/jpeg" && data.length >= 4 && data[0] === 0xff && data[1] === 0xd8) {
    const startOfFrame = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
    let offset = 2;
    while (offset + 8 < data.length) {
      if (data[offset] !== 0xff) { offset++; continue; }
      while (data[offset] === 0xff) offset++;
      const marker = data[offset++];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (marker === 0xd9 || offset + 2 > data.length) break;
      const segmentLength = (data[offset] << 8) | data[offset + 1];
      if (segmentLength < 2 || offset + segmentLength > data.length) break;
      if (startOfFrame.has(marker) && segmentLength >= 7) {
        return { height: (data[offset + 3] << 8) | data[offset + 4], width: (data[offset + 5] << 8) | data[offset + 6] };
      }
      offset += segmentLength;
    }
  }
  return null;
}
export async function onRequest({ request }) {
  const requestUrl = new URL(request.url);
  const raw = requestUrl.searchParams.get("url");
  if (!raw) return new Response("Trūkst attēla adreses.", { status: 400 });
  let target = allowedImageUrl(raw, requestUrl);
  if (!target) return new Response("Attēla adrese nav atļauta.", { status: 400 });
  if (target.hostname === "images.unsplash.com") {
    target.searchParams.delete("auto");
    target.searchParams.set("fm", "jpg");
  }
  let upstream;
  for (let attempt = 0; attempt < 5; attempt++) {
    upstream = await fetch(target.toString(), {
      headers: { "Accept": "image/jpeg,image/png,image/webp,image/avif,image/gif;q=0.9,*/*;q=0.1", "User-Agent": "SavējieImageProxy/1.0" },
      redirect: "manual"
    });
    if (upstream.status < 300 || upstream.status >= 400) break;
    const location = upstream.headers.get("location");
    if (!location) return new Response("Attēla serveris neatgrieza attēlu.", { status: 502 });
    target = allowedImageUrl(new URL(location, target).toString(), requestUrl);
    if (!target) return new Response("Attēla pāradresācija nav atļauta.", { status: 502 });
  }
  if (!upstream || !upstream.ok) return new Response("Attēlu neizdevās ielādēt.", { status: 502 });
  const contentType = (upstream.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!["image/jpeg","image/png","image/webp","image/avif","image/gif"].includes(contentType)) return new Response("Avots neatgrieza derīgu attēlu.", { status: 415 });
  const bytes = await upstream.arrayBuffer();
  if (!bytes.byteLength) return new Response("Attēls ir tukšs.", { status: 502 });
  if (bytes.byteLength > 10 * 1024 * 1024) return new Response("Attēls ir pārāk liels.", { status: 413 });
  const dimensions = getImageDimensions(bytes, contentType);
  const metadataOnly = requestUrl.searchParams.get("metadata") === "1";
  const headers = {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=86400, s-maxage=604800",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Image-Content-Type": contentType
  };
  if (dimensions && dimensions.width > 0 && dimensions.height > 0) {
    headers["X-Image-Width"] = String(dimensions.width);
    headers["X-Image-Height"] = String(dimensions.height);
  }
  if (metadataOnly) return new Response(null, { status: 200, headers });
  headers["Content-Length"] = String(bytes.byteLength);
  return new Response(bytes, { status: 200, headers });
}