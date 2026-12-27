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

// A mesma mão pode sustentar uma palavra neutra ou uma fonte de luz.
const gesto=vao=>{
  const p=[];
  for(const i of [0,1]){
    p[11+i]={x:.28+i*.44,y:.39};
    p[15+i]={x:.25+i*.5,y:.61};
    p[19+i]={x:.5+(i-.5)*vao,y:.60};
  }
  return {gesto:br.lerGesto(p),pose:[]};
};
const abrindo=[.10,.15,.29,.37,.42,.42].map(gesto);
assert(br.abertura(abrindo,1.6,0,.8,.3)>0);
assert.equal(br.abertura(abrindo.slice().reverse(),1.6,0,.8,.3),null);
assert.equal(br.entreMaos(abrindo.map(()=>gesto(.12)),.4,false),null);
assert.equal(br.entreMaos(abrindo.map(q=>({...q,pose:[{x:.5,y:.53}]})),.4,false),null);
const noTorax=br.entreMaos(abrindo,.4,false);
assert(Math.abs(noTorax.y-.531)<.001);
const px=new Uint8ClampedArray(w*h*4);
for(let i=0;i<px.length;i+=4)px.set([190,120,85,255],i);
br.recorteMaos(px,w,h,br.maosEm(noTorax.maos,1));
assert.equal(px[4*(97*w+22)+3],255);
assert.equal(px[4*(97*w+45)+3],0);
const par=()=>[
  {...noTorax,anim:'cineBroll',saida:'sumir',de:.09,ate:1.59,
   roteiro:{take:0,maos:noTorax.maos,entrada:.30,efeito:'lampada',direcao:true}},
  {x:.31,y:.32,larg:.35,anim:'cineBroll',saida:'sumir',de:1.77,ate:3.27,
   roteiro:{take:1,superficie:[.45,.43],entrada:.30,direcao:true}}
];
const dupla=par(),corte=1.68;
assert(br.emite(dupla[0])&&!br.emite(dupla[1]));
const ler=t=>t.ate-t.de-t.roteiro.entrada-(t.roteiro.saida||.14);
const antes=dupla.map(ler);
br.ligarCortes(dupla,takes(corte,corte));
assert(dupla[0].roteiro.chegada);
const ponto=dupla.map(t=>br.posicao(t,corte));
for(const k of ['x','y','escala'])assert(Math.abs(ponto[0][k]-ponto[1][k])<1e-6);
assert(dupla.every((t,i)=>Math.abs(ler(t)-antes[i])<1e-6));
for(const caso of ['transição','longe','rosto','silêncio']){
  const ps=takes(corte,corte),ts=par();
  if(caso==='transição')ps[0].ov=.1;
  if(caso==='longe')ts[1].roteiro.superficie=[.30];
  if(caso==='rosto')ts[0].roteiro.rostos=[[.5,.52]];
  if(caso==='silêncio')ts[1].de=2.1;
  br.ligarCortes(ts,ps);
  assert(!ts[0].roteiro.chegada&&!ts[1].roteiro.partida);
}
assert.equal(br.buscarPassagem(dupla[0],Array(8).fill({}),3,.09,1,1.68),null);
assert(br.buscarPassagem(dupla[0],Array(8).fill({superficie:.48}),3,.09,1,1.68)>0);
console.log('Gesto, recorte, emissão, corte compartilhado e salvaguardas OK');
const grade=ativa=>{
  const mapa=new Float32Array(24*32*3);
  for(let j=0;j<mapa.length;j+=3){
    const x=j/3%24;
    mapa[j+1]=ativa&&x>=8&&x<16?1:(x===12?1:0);
    mapa[j+2]=1;
  }
  return {mapa};
};
const futuro=br.eixo({y:.29,larg:.7},[grade(false),grade(false),grade(true)],.45,()=>({esq:.09,dir:.91}),true);
assert(Math.abs(futuro.x-.5)-futuro.larg/2>1/6);
assert.deepEqual(br.linhas('NA PELE',true),[['NA'],['PELE']]);
const lateral=par();
lateral[1].x=futuro.x;lateral[1].roteiro.estreito=true;
br.ligarCortes(lateral,takes(corte,corte));
assert(lateral[1].roteiro.partida);
console.log('Expansão tardia, margem e recomposição lateral OK');

// V4. Plano de fundo conhecido, recorte em repouso e trajetórias sem saltos.
const fundo0=new Uint8ClampedArray(w*h*4),fundo1=fundo0.slice();
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const n=(x*x*73+y*y*53+x*y*37+19*x+11*y)%251;
  fundo0[4*(y*w+x)+1]=n;
  if(x+2<w&&y>0)fundo1[4*((y-1)*w+x+2)+1]=n;
}
assert.deepEqual(br.movimentoFundo(fundo0,fundo1,w,h),[2/w,-1/h]);
assert.equal(br.movimentoFundo(fundo0,fundo1,w,h,null,[0,0,1,1]),null);
assert.equal(br.movimentoFundo(fundo0,new Uint8ClampedArray(fundo0.length),w,h),null);
const mov=Array.from({length:13},(_,i)=>({obj:[.17+i*.024,.44-i*.003,.43+i*.031,.69+i*.004],fundo:[-.012,0]}));
const cartao={texto:'O gesto.',de:.15,ate:1.9,tam:118,larg:.36,x:.5,y:.315,saida:'sumir',
  roteiro:{direcao:true,automatico:true,entrada:.30,trilha:br.trajeto(mov),box:mov[6].obj,amostras:mov.length}};
br.prepararPlano(cartao,mov,.015,1.8);
const pista4=cartao.roteiro.plano;
assert(pista4.recorte&&pista4.ate-pista4.de>=.9999);
assert.equal(br.volume(cartao,.9).passagem,0);
assert(br.volume(cartao,1.89).passagem>.9);
assert(br.posicao(cartao,.55).escala<br.posicao(cartao,1.60).escala);
assert(Math.abs(br.fasePlano(cartao,.15)-.015/1.8)<1e-6);
assert.deepEqual(br.posicao(cartao,.98),br.posicao(JSON.parse(JSON.stringify(cartao)),.98));
assert.equal(br.volume({...cartao,profundidade:0},.9),null);
const uma=Array.from({length:11},(_,i)=>{
 const p=[];p[11]={x:.27,y:.33};p[12]={x:.73,y:.33};
 p[15]={x:.17,y:.56};p[19]={x:.22+.1*Math.sin(i*.45),y:.54};
 return {ativa:br.lerMaoAtiva(p),pose:[]};
});
const ativa=br.maoAtiva(uma,.43);
assert.equal(ativa.maos[0].length,4);
assert.equal(br.maoAtiva(uma.map(q=>({...q,pose:[{x:.44,y:.46}]})),.43),null);
assert.equal(br.maoAtiva(uma.map(()=>uma[0]),.43),null);
assert.equal(br.maoAtiva(uma.map((q,i)=>i%2?q:{}),.43),null);
const individual={...cartao,...ativa,roteiro:{direcao:true,entrada:.3,automatico:true,maos:ativa.maos}};
br.prepararPlano(individual,uma,0,1.75);
for(let t=.15;t<1.9;t+=.015){
 const {x,y,escala}=br.posicao(individual,t);
 assert(x-individual.larg*escala/2>=.089&&x+individual.larg*escala/2<=.911&&y>.145&&y<.82);
}
console.log('Fundo, paralaxe, escala, gesto solo, leitura contínua e posição salva OK');
