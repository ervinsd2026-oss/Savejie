function isLsmHost(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (url.hostname === 'lsm.lv' || url.hostname.endsWith('.lsm.lv'));
  } catch { return false; }
}

export async function onRequestGet({ request }) {
  const requestUrl = new URL(request.url);
  const src = requestUrl.searchParams.get('src') || '';
  const page = requestUrl.searchParams.get('page') || 'https://www.lsm.lv/';
  if (!isLsmHost(src) || !isLsmHost(page)) return new Response('Invalid image source', { status: 400 });
  const cache = caches.default;
  try {
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch {}
  try {
    const upstream = await fetch(src, {
      headers: {
        accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        referer: page,
        'user-agent': 'Mozilla/5.0 (compatible; SavejieNewsReader/1.1)'
      },
      cf: { cacheTtl: 86400, cacheEverything: true }
    });
    if (!upstream.ok) return new Response('Image unavailable', { status: upstream.status === 404 ? 404 : 502 });
    const contentType = upstream.headers.get('content-type') || '';
    if (!contentType.toLowerCase().startsWith('image/')) return new Response('Invalid image response', { status: 415 });
    const response = new Response(upstream.body, {
      headers: {
        'content-type': contentType,
        'cache-control': 'public, max-age=86400, s-maxage=604800',
        'x-content-type-options': 'nosniff',
        'cross-origin-resource-policy': 'same-origin'
      }
    });
    try { await cache.put(request, response.clone()); } catch {}
    return response;
  } catch {
    return new Response('Image fetch failed', { status: 502 });
  }
}
