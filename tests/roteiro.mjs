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

// Ritmo v2. A entrada e a saída não consomem a permanência legível.
const takes=(...ds)=>{let ini=0;return ds.map(d=>{const p={d,ini,ov:0};ini+=d;return p})};
const curto=br.planejar('O gesto.',takes(4),true);
assert(Math.abs(curto.duracao-1.68)<.001);
const longo=br.planejar('O gesto. Um detalhe.',takes(4),true);
assert(Math.abs(longo.duracao-3.36)<.001);
assert(br.planejar('Você vê a luz.',takes(1.3,1.3),false).aviso.includes('cortes'));
assert(br.planejar('A luz muda. A pele muda. O olhar muda.',takes(4),false).aviso.includes('0,5 s'));
assert(br.planejar('a'.repeat(601),takes(5),true).aviso.includes('601'));
for(const ajustar of [true,false]){
  const pouco=br.planejar('Luz.',takes(5,5,5),ajustar);
  assert.equal(pouco.plano.eventos.length,1);
  assert.equal(pouco.plano.eventos[0].k,1);
  assert(pouco.livre>2);
  for(let n=1;n<18;n++)for(const ds of [[2,3,4],[4,5,5,6,9],[1,1,1],[4,1,3,1,3]]){
    const frase='Eu vejo a luz. '.repeat(n).trim();
    const sim=br.planejar(frase,takes(...ds),ajustar);
    if(!sim.plano){assert(sim.aviso);continue}
    const {planos,eventos}=sim.plano;
    assert.equal(eventos.map(e=>e.texto).join(' '),frase);
    eventos.forEach((e,i)=>{
      assert(e.ate-e.de-e.entrada-e.saida>=e.leitura-1e-6&&e.leitura>=1);
      assert(e.de>=planos[e.k].ini-1e-6&&e.ate<=planos[e.k].ini+planos[e.k].d+1e-6);
      assert(!i||e.de>=eventos[i-1].ate-1e-6);
    });
  }
}
const original=[{id:1,media:'a',ini:1,fim:7,de:2,ate:5,vel:2}];
const editado=[{c:{id:1,media:'a',ini:2,fim:5,vel:2}}];
assert.equal(br.fontes(editado,original)[0].d,3);
editado[0].c.ini=2.1;
assert.equal(br.fontes(editado,original),null);
const pista=[0,.05,.1,.15,.2,.25].map(x=>({obj:[.2+x,.47,.45+x,.72]}));
const trilha=br.trajeto(pista);
assert(trilha);
const dados={trilha,box:trilha[2]};
assert(br.deslocamento(dados,0,.1,.49,.44)<-.05);
assert.equal(br.deslocamento(dados,.4,1,.49,.44),0);
assert.equal(br.trajeto([pista[0],pista[5],pista[0],pista[4]]),null);
const luz=Array.from({length:15},(_,i)=>({lum:i<6?.1:.22}));
assert(Math.abs(br.instante(luz,3,.3,0,2,'lampada',.4)-.968)<.001);
assert.equal(br.instante(luz,3,.3,0,2,'corpoSombra',.4),.3);
console.log('Ritmo, pausas, tempo legível, limites, corte protegido, movimento e luz OK');
