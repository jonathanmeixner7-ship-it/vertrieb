/* Bei JEDEM Update V hochzählen. Alle Dateien wechseln gemeinsam, nie eine alte mit einer neuen gemischt. */
const V='ff-4',D=['./','config.js','daten.js','diktat.js','sprache.js','kontakte.js','manifest.webmanifest','schrift.woff2','icon-192.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(D.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ff-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(V),da=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});return da||fetch(e.request)})());
});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(d.titel||'Vertrieb',{body:d.text||'',icon:'icon-192.png',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
 const u=new URL(e.notification.data?.url||'./',self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));
  if(c){c.postMessage({url:u});return c.focus()}return clients.openWindow(u)}))});
