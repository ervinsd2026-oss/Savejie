export async function onRequest({ env }) {
  if (!env.RESEND_API_KEY) {
    return new Response(JSON.stringify({ configured: false }), { headers: { "content-type": "application/json" } });
  }
  try {
    const response = await fetch("https://api.resend.com/domains", {
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY }
    });
    const data = await response.json().catch(() => ({}));
    const domain = (data.data || []).find(item => item.name === "xn--savjie-r3a.id.lv");
    return new Response(JSON.stringify({
      configured: true,
      apiStatus: response.status,
      targetDomainFound: !!domain,
      targetDomainStatus: domain?.status || null
    }), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  } catch {
    return new Response(JSON.stringify({ configured: true, requestFailed: true }), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  }
}