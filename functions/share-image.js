const ALLOWED_IMAGE_HOSTS = new Set([
  "images.unsplash.com","images.pexels.com","cdn.pixabay.com","upload.wikimedia.org","commons.wikimedia.org",
  "vegancocotte.com","www.lowcarbrezepte.de","lowcarbrezepte.de","files.logifoodcoach.com","usa.fage",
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
export async function onRequest({ request }) {
  const requestUrl = new URL(request.url);
  const raw = requestUrl.searchParams.get("url");
  if (!raw) return new Response("Trūkst attēla adreses.", { status: 400 });
  let target = allowedImageUrl(raw, requestUrl);
  if (!target) return new Response("Attēla adrese nav atļauta.", { status: 400 });
  // Unsplash "auto=format" can negotiate AVIF/WebP for some clients. Social crawlers
  // are more reliable with a deterministic JPEG, so request JPEG explicitly.
  if (target.hostname === "images.unsplash.com") {
    target.searchParams.delete("auto");
    target.searchParams.set("fm", "jpg");
  }
  let upstream;
  for (let attempt = 0; attempt < 5; attempt++) {
    upstream = await fetch(target.toString(), {
      headers: { "Accept": "image/jpeg,image/png,image/gif;q=0.9,*/*;q=0.1", "User-Agent": "SavējieImageProxy/1.0" },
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
  if (!["image/jpeg","image/png","image/gif"].includes(contentType)) return new Response("Avots neatgrieza derīgu attēlu.", { status: 415 });
  const bytes = await upstream.arrayBuffer();
  if (!bytes.byteLength) return new Response("Attēls ir tukšs.", { status: 502 });
  if (bytes.byteLength > 10 * 1024 * 1024) return new Response("Attēls ir pārāk liels.", { status: 413 });
  return new Response(bytes, { status: 200, headers: {
    "Content-Type": contentType,
    "Content-Length": String(bytes.byteLength),
    "Cache-Control": "public, max-age=86400, s-maxage=604800",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
    "Cross-Origin-Resource-Policy": "cross-origin"
  }});
}