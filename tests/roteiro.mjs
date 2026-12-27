import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const codigo=await readFile(new URL('../video-roteiro.js',import.meta.url));
const br=await import('data:text/javascript;base64,'+codigo.toString('base64'));
const texto='Eu olho a pele.\nA luz natural muda tudo.\nLight Touch não é só volume.';
const frases=br.blocos(texto);
assert.equal(frases.map(f=>f.texto).join(' '),texto.replace(/\n/g,' '));
assert(frases.some(f=>f.texto.includes('Light Touch')));
assert.deepEqual(br.blocos('  '),[]);
assert.equal(br.montar(frases,[{ini:0,d:1}],true),null);
for(const cortar of [true,false]){
  const lista=[{ini:0,d:9,ov:0},{ini:9,d:7,ov:0}];
  const {eventos,planos}=br.montar(frases,lista,cortar);
  assert.equal(lista[0].d,9);
  assert.equal(eventos.length,frases.length);
  assert.equal(planos[0].d<9,cortar);
  eventos.forEach(({de,ate,k},i)=>{
    assert(de>=planos[k].ini&&ate<=planos[k].ini+planos[k].d);
    assert(ate-de>=.82&&(!i||de>=eventos[i-1].ate-1e-6));
  });
}
const trans=br.montar(frases,[{ini:0,d:7,ov:1},{ini:6,d:6,ov:0}],false);
assert(trans.eventos.every(e=>e.k?e.de>=6.5:e.ate<=6.5));
const w=90,h=160,d=new Uint8ClampedArray(w*h*4);
assert.equal(br.objeto(d,w,h),null);
for(let y=80;y<125;y++)for(let x=21;x<69;x++)d[(y*w+x)*4]=255;
const obj=br.objeto(d,w,h);
assert.equal(obj.indices.length,48*45);
assert.equal(br.objeto(d,w,h,new Uint8ClampedArray(d.length).fill(255)),null);
const alturas=[.21,.28,.34,.45,.57,.63,.7];
const palco=a=>br.palco(a,alturas,.7,y=>({esq:.09,dir:.82,topo:.145,base:.82}));
assert(palco([{obj:obj.box},{obj:obj.box}]).box);
assert(!palco([{obj:obj.box},{}]).box);
assert(Math.abs(palco([{pose:[{x:.5,y:.4}]}]).y-.4)>.11);
console.log('B-roll OK · preservação, leitura, cortes, transições, objetos, pessoas e posição');
const cena=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;
  if(y>=70+Math.round(Math.sin(x/16)*2))cena.fill(164,i,i+3);
  else if(x===45)cena[i]=248;
}
const sup=br.superficie(cena,w,h);
assert(Math.abs(sup.y-70/h)<.03);
assert.equal(br.superficie(new Uint8ClampedArray(w*h*4),w,h),null);
const amostra={superficie:sup.y,mapa:br.mapa(cena,w,h)};
const amostras=[amostra,amostra,amostra];
const g=palco(amostras);
assert(g.superficie&&g.y<sup.y);
const eixo=br.eixo(g,amostras,.28,()=>({esq:.09,dir:.91}));
assert(Math.abs(eixo.x-.5)>.1);
assert(eixo.x-eixo.larg/2>.09&&eixo.x+eixo.larg/2<.91);
console.log('Plano transversal e desvio do feixe OK');
