/* با هر تغییر فایل‌ها، شماره را بالا ببر */
const V='mafia-app-3',F=["./", "index.html", "fx.js", "three.min.js", "manifest.webmanifest", "icon-192.png", "g-base.webp", "g-basez.png", "g-heads.webp", "g-headz.webp", "g-close.webp", "g-meta.json"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type=='opaque'){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});
