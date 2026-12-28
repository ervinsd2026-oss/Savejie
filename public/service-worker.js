self.addEventListener('push', event => {
 let data = {};
 try { data = event.data ? event.data.json() : {}; } catch {}
 event.waitUntil((async () => {
  const count = Math.max(0, Number(data.badgeCount) || 0);
  if (count > 0 && self.registration.setAppBadge) await self.registration.setAppBadge(count);
  else if (self.registration.clearAppBadge) await self.registration.clearAppBadge();
 })());
});
self.addEventListener('message', event => {
 const data = event.data || {};
 if (data.type !== 'SAVEJIE_BADGE') return;
 event.waitUntil((async () => {
  const count = Math.max(0, Number(data.count) || 0);
  if (count > 0 && self.registration.setAppBadge) await self.registration.setAppBadge(count);
  else if (self.registration.clearAppBadge) await self.registration.clearAppBadge();
 })());
});