const C='demrep-1',BIG=/\.(wasm|task)$|vision/;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('demrep-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(C);if(BIG.test(u.pathname)){const h=await c.match(e.request);if(h)return h}
  try{const r=await fetch(e.request,BIG.test(u.pathname)?{}:{cache:'no-cache'});if(r.ok)e.waitUntil(c.put(e.request,r.clone()));return r}catch(x){const h=await c.match(e.request);if(h)return h;throw x}})())});
