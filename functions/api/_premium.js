const PLAN_LIMITS = { free: 512 * 1024 * 1024, premium: 2 * 1024 * 1024 * 1024, premium_plus: 5 * 1024 * 1024 * 1024 };
export async function getPlan(userId, env) {
  const row = await env.DB.prepare("SELECT subscription_plan,subscription_status,subscription_ends_at FROM users WHERE id=?").bind(userId).first();
  const valid = row?.subscription_status === "active" && (!row.subscription_ends_at || row.subscription_ends_at > new Date().toISOString());
  return valid && ["premium","premium_plus"].includes(row.subscription_plan) ? row.subscription_plan : "free";
}
export async function getStorageUsage(userId, env) {
  if (!env.MEDIA) return 0;
  let total = 0;
  for (const prefix of [`posts/${userId}/`,`stories/${userId}/`,`marketplace/${userId}/`,`profile-avatars/${userId}.`,`profile-banners/${userId}`]) {
    let cursor;
    for (let page=0; page<20; page++) {
      const result = await env.MEDIA.list({ prefix, limit: 1000, cursor });
      for (const object of result.objects || []) total += Number(object.size || 0);
      if (!result.truncated || !result.cursor) break;
      cursor = result.cursor;
    }
  }
  return total;
}
export async function storageAllowance(userId, env) {
  const plan = await getPlan(userId, env);
  const used = await getStorageUsage(userId, env);
  const limit = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  return { plan, used, limit, available: Math.max(0, limit-used), allowed: used < limit };
}
export function formatBytes(bytes) {
  if (bytes < 1024*1024) return Math.round(bytes/1024) + " KB";
  if (bytes < 1024*1024*1024) return (bytes/(1024*1024)).toFixed(1) + " MB";
  return (bytes/(1024*1024*1024)).toFixed(2) + " GB";
}
