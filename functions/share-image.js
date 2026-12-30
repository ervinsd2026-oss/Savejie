const ALLOWED_IMAGE_HOSTS = new Set([
  "images.unsplash.com",
  "images.pexels.com",
  "cdn.pixabay.com",
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "vegancocotte.com",
  "www.lowcarbrezepte.de",
  "lowcarbrezepte.de",
  "files.logifoodcoach.com",
  "usa.fage",
  "www.savējie.id.lv",
  "savējie.id.lv",
  "www.xn--savjie-r3a.id.lv",
  "xn--savjie-r3a.id.lv"
]);

function allowedImageUrl(value, requestUrl) {
  try {
    const url = new URL(value, requestUrl.origin);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (!ALLOWED_IMAGE_HOSTS.has(url.hostname)) return null;
    if (url.hostname === requestUrl.hostname && url.pathname.startsWith("/share-image")) return null;
    return url;
  } catch {
    return null;
  }
}

export async function onRequest({ request }) {
  const requestUrl = new URL(request.url);
  const raw = requestUrl.searchParams.get("url");
  if (!raw) return new Response("Trūkst attēla adreses.", { status: 400 });

  let target = allowedImageUrl(raw, requestUrl);
  if (!target) return new Response("Attēla adrese nav atļauta.", { status: 400 });

  let upstream;
  for (let attempt = 0; attempt < 4; attempt++) {
    upstream = await fetch(target.toString(), {
      method: "GET",
      headers: { "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8" },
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
  if (!contentType.startsWith("image/") || contentType === "image/svg+xml") {
    return new Response("Norādītā adrese neatgrieza atbalstītu attēlu.", { status: 415 });
  }
  const length = Number(upstream.headers.get("content-length") || 0);
  if (length > 10 * 1024 * 1024) return new Response("Attēls ir pārāk liels.", { status: 413 });

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*"
    }
  });
}
