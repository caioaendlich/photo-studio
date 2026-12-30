const C='ps-app-20261230-estudio5', M='ps-modelos-1';
const MODELOS=/\/(celular\/(modnet\.onnx|ort-wasm(-simd)?\.wasm|ort\.wasm\.min\.js|tf\/|tf2\/|mp\/|mp4box\.all\.min\.js)|fonts\/|estudio\/(fala\/[^/]+\.onnx|fonte\/))/;
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ps-app-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 if(MODELOS.test(u.pathname)){e.respondWith(caches.open(M).then(c=>c.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x;}))));return;}
 const chave=/\/foto(-antiga)?\.html$/.test(u.pathname)?new URL(u.pathname,u.origin).href:r;
 e.respondWith(caches.open(C).then(async c=>{
   const salvo=await c.match(chave);
   if(salvo)return salvo;
   const x=await fetch(r,{cache:'no-cache'});
   if(x.ok)await c.put(chave,x.clone()).catch(()=>{});
   return x;
 }));});
