// node tests/story.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const codigo = await readFile(new URL('../video-padrao.js',import.meta.url));
const {limparFala, envelopeDe, errosDaFala, cortarPausas} =
  await import('data:text/javascript;base64,'+codigo.toString('base64'));
const palavras = s => s.split(' ').map((w,i)=>({w,de:i*.4,ate:i*.4+.3}));
const projeto = () => ({story:{},clipes:[{id:'c',media:'m',ini:0,fim:6,vel:1,vol:1}],palavras:[]});
const P = projeto();
const layout = () => {
  let ini = 0;
  return P.clipes.map((c,i)=>{const d=c.fim-c.ini, l={c,i,ini,d,ov:0}; ini+=d; return l});
};
const audio = new Float32Array(6*16000).fill(.2);
audio.fill(0,16000,24000);
audio.fill(0,48000,65000);
const env = envelopeDe(audio);
P.palavras = palavras('Hoje mostramos Hoje mostramos resultados');
P.palavras.slice(2).forEach(w=>{w.de+=.8;w.ate+=.8});
const r=limparFala(P,layout,env);
assert.equal(r.erros,1);
assert.equal(r.pausas,1);
assert.deepEqual(P.palavras.map(w=>w.w),['Hoje','mostramos','resultados']);
assert.ok(P.clipes.every(c=>c.fim>c.ini));
assert.equal(errosDaFala({palavras:palavras('Laser melhora textura. Laser não melhora textura.')}).length,0);
assert.equal(errosDaFala({palavras:palavras('Aplicamos laser por 15 minutos. Aplicamos laser por 30 minutos.')}).length,0);
assert.equal(cortarPausas(P,layout(),{env:envelopeDe(new Float32Array(96000).fill(.2))}),0);
console.log('Story: retomada, silêncio, voz contínua, negações e números OK');
const {zoomManual}=await import('data:text/javascript;base64,'+codigo.toString('base64'));
const l={ini:3,c:{ini:2,vel:2,enfases:[{ini:3,fim:6}]}};
assert.equal(zoomManual(l,3),1);
assert.equal(zoomManual(l,4),1.18);
assert.equal(zoomManual(l,5),1);
console.log('Zoom pontual com velocidade e início deslocados OK');
