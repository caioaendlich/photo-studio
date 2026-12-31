const C='ps-app-20261231-estudio12', M='ps-modelos-1';
const MODELOS=/\/(celular\/(modnet\.onnx|ort-wasm(-simd)?\.wasm|ort\.wasm\.min\.js|tf\/|tf2\/|mp\/|mp4box\.all\.min\.js)|fonts\/|estudio\/(fala\/[^/]+\.onnx|fala\/ort\/|fonte\/))/;
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const velhas=(await caches.keys()).filter(k=>k.startsWith('ps-app-')&&k!==C);await Promise.all(velhas.map(k=>caches.delete(k)));await self.clients.claim();
 // O editor de antes de 30/12 não sabe trocar de versão sozinho e ficava na tela até a segunda abertura. Aqui ele recarrega já no novo.
 // Sem await no navigate: a tela nova só chega depois que esta ativação termina.
 if(velhas.some(k=>!k.includes('-estudio')))for(const c of await self.clients.matchAll({type:'window'}))if(/\/photo-studio\/(index\.html|video\.html)?$/.test(new URL(c.url).pathname))c.navigate(c.url).catch(()=>{});
})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 if(/\/fala\/br-[^/]+\.onnx$/.test(u.pathname))return; // 440 MB: quem guarda é o próprio ouvido, uma cópia só
 if(MODELOS.test(u.pathname)){e.respondWith(caches.open(M).then(c=>c.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x;}))));return;}
 const chave=/\/foto(-antiga)?\.html$/.test(u.pathname)?new URL(u.pathname,u.origin).href:r;
 e.respondWith(caches.open(C).then(async c=>{
   const salvo=await c.match(chave);
   if(salvo)return salvo;
   const x=await fetch(r,{cache:'no-cache'});
   if(x.ok)await c.put(chave,x.clone()).catch(()=>{});
   return x;
 }));});
