export async function onRequest({ request }) {
  const cf = request.cf || {};
  const countryCode = String(cf.country || request.headers.get('CF-IPCountry') || '').toUpperCase();
  const city = typeof cf.city === 'string' && cf.city.trim() ? cf.city.trim() : null;
  const latitude = Number(cf.latitude);
  const longitude = Number(cf.longitude);
  let country = countryCode;

  if (countryCode && /^[A-Z]{2}$/.test(countryCode)) {
    try {
      country = new Intl.DisplayNames(['lv'], { type: 'region' }).of(countryCode) || countryCode;
    } catch {
      country = countryCode;
    }
  }

  return new Response(JSON.stringify({
    city,
    country,
    countryCode: /^[A-Z]{2}$/.test(countryCode) ? countryCode : null,
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
    source: 'cloudflare-ip-geolocation'
  }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0'
    }
  });
}
