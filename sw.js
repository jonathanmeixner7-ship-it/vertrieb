const V='ff-1',D=['./','index.html','config.js','daten.js','diktat.js','manifest.webmanifest','schrift.woff2','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(D)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ff-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Immer erst das Neueste holen; ohne Empfang (oder nach 4 Sekunden) die gespeicherte Fassung
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{
  const c=await caches.open(V),alt=await c.match(e.request,{ignoreSearch:true});
  const neu=fetch(e.request).then(r=>{if(r.ok)c.put(u.origin+u.pathname,r.clone());return r});
  if(!alt)return neu;
  neu.catch(()=>{});
  return Promise.race([neu.then(r=>r.ok?r:alt).catch(()=>alt),new Promise(f=>setTimeout(()=>f(alt),4000))]);
 })());
});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(d.titel||'Vertrieb',{body:d.text||'',icon:'icon-192.png',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
 const u=new URL(e.notification.data?.url||'./',self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));
  if(c){c.postMessage({url:u});return c.focus()}return clients.openWindow(u)}))});
