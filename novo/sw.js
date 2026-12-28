// Código sempre fresco quando há rede; modelos e fontes ficam guardados e são os mesmos do app atual.
const C='msn-app-1', M='ps-modelos-1', FIXO=/\/(celular\/(modnet\.onnx|ort-wasm(-simd)?\.wasm|ort\.wasm\.min\.js|tf\/|tf2\/|mp\/)|fonts\/)/;
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 if(FIXO.test(u.pathname))return e.respondWith(caches.open(M).then(async c=>await c.match(r)||fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x})));
 e.respondWith(caches.open(C).then(async c=>{try{const x=await fetch(r,{cache:'no-cache'});if(x.ok)c.put(r,x.clone()).catch(()=>{});return x}catch(f){const s=await c.match(r);if(s)return s;throw f}}))});
