const CACHE_NAME='savejie-shell-v1';
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('push',event=>{
 let payload={title:'Savējie',body:'Tev ir jauns paziņojums.',url:'/?push=notifications'};
 try{if(event.data)payload={...payload,...event.data.json()}}catch{}
 event.waitUntil((async()=>{
  try{if(typeof self.registration.setAppBadge==='function')await self.registration.setAppBadge(1)}catch{}
  await self.registration.showNotification(payload.title||'Savējie',{body:payload.body||'Tev ir jauns paziņojums.',icon:'/icon.svg',badge:'/icon.svg',tag:payload.tag||'savejie-notification',data:{url:payload.url||'/?push=notifications'},silent:true,renotify:false});
 })());
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||'/?push=notifications',self.location.origin).href;
 event.waitUntil((async()=>{const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of list){if(new URL(client.url).origin===self.location.origin){await client.focus();if('navigate' in client)await client.navigate(target);return}}await self.clients.openWindow(target)})());
});