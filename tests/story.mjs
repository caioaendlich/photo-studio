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

// Partes puras do editor, sem inicializar a interface nem baixar o modelo.
const fonteLite = await readFile(new URL('../video-lite.js',import.meta.url),'utf8');
const extrair = (ini,fim) => fonteLite.slice(fonteLite.indexOf(ini),fonteLite.indexOf(fim,fonteLite.indexOf(ini)));
const {pesoKW,indiceMotor,MOTORES} = Function('clamp',[
  extrair('const STOP_KW =','/* ---------- recorte da pessoa'),
  extrair('const MOTORES =','const ls ='),
  extrair('const indiceMotor =','const motorAtual ='),
  'return {pesoKW,indiceMotor,MOTORES};'
].join('\n'))((x,a,b)=>Math.min(b,Math.max(a,x)));
for (const n of [null,'3','4','999','-1','1.5','xyz']) assert.ok(MOTORES[indiceMotor(n)]);
assert.deepEqual(MOTORES[indiceMotor('3')],{motor:'v2',modelo:'tiny',palavra:false});
const foco = s => {const ws=palavras(s);return ws.map((w,i)=>[pesoKW(ws,i),w.w]).sort((a,b)=>b[0]-a[0])[0][1]};
assert.equal(foco('Eu vou devolver luz em pontos estratégicos.'),'luz');
assert.equal(foco('A textura da sua pele.'),'textura');
assert.equal(pesoKW(palavras('Luz. Sombras'),0),0);
assert.equal(pesoKW([{w:'luz',ate:1},{w:'rosto',de:2}],0),0);
assert.equal(pesoKW(palavras('a conta de luz'),3),0);
console.log('Story local, retomada e contexto OK');
const {medirFaixasStory,encaixeStory}=Function(extrair('function corDePele','async function posturaStory')+'return {medirFaixasStory,encaixeStory}')();
const pixels = new Uint8ClampedArray(144*256*4);
const base = medirFaixasStory(pixels,144,256);
assert.equal(encaixeStory([base]).kwCena,.21);
const mask = pixels.slice();mask.fill(255,0,144*256*4*.22);
const pessoa = medirFaixasStory(pixels,144,256,null,mask);
assert.ok(encaixeStory([base,pessoa,base]).kwCena>=.28);
const contraLuz = medirFaixasStory(mask,144,256,pixels);
assert.ok(encaixeStory([contraLuz]).kwCena>.2);
const mao = pixels.slice();
for(let i=144*166*4;i<144*194*4;i+=4) mao.set([195,119,92,255],i);
assert.notEqual(encaixeStory([base,medirFaixasStory(mao,144,256,pixels),base]).legY,.70);
assert.equal(encaixeStory([base],.66).legY,.66);
assert.equal(encaixeStory([medirFaixasStory(pixels,144,256,null,mask.fill(255))]).kwTopoOcupado,true);
console.log('Story: luz, movimento, oclusão, gesto e altura manual OK');

// Mesma fala com cortes e enquadramentos diferentes. Sem vídeo, rede ou modelo.
const dirigir = Function('P','layout','total','novoId','ehAD',[
 'const F_SIXCAPS=1;',
 extrair('const KW =','/* ---------- recorte da pessoa'),
 extrair('function corDePele','async function posturaStory'),
 extrair('const falaSensivel=', 'function duvidasFala('),
 extrair('const termosStory =','const diario = e =>'),
 'return {aplicarPalavrasChave,leiturasStory,candidatosStory,fixarDestaque};'
].join('\n'));
function cena(s,op={}) {
 const ws=typeof s==='string'?palavras(s):s;
 const planos=op.planos||[{c:{legY:.70},ini:0,d:8}];
 const p={palavras:ws,story:{kwEstilo:'cena',kwMax:-1,...op.story},textos:op.tx||[]};
 const e=dirigir(p,()=>planos,()=>planos.at(-1).ini+planos.at(-1).d,()=>1,c=>c.tipo==='ad');
 if(op.dados)e.leiturasStory.set(planos[0].c,{mascara:true,dados:op.dados});
 e.aplicarPalavrasChave();
 return p.textos;
}
const dito = (s,op)=>cena(s,op).map(t=>t.texto);
assert.deepEqual(dito('Não é volume, é textura.'),['textura']);
assert.deepEqual(dito('Sem laser e sem exagerado.'),[]);
assert.deepEqual(dito('Eu vou devolver os dois com poucos escratéticos. Obrigado!'),[]);
assert.deepEqual(dito('A conta de luz subiu.'),[]);
assert.deepEqual(dito('Eu viajo sexta. Para onde você vai? Para o meu casamento.'),['casamento']);
assert.deepEqual(dito('Light Touch. Luz.'),['Light Touch']);
assert.deepEqual(dito('Laser de CO₂.'),['Laser de CO₂']);
assert.deepEqual(dito('A qualidade da pele.'),['qualidade da pele']);
assert.deepEqual(dito('Light Touch.',{planos:[{c:{},ini:0,d:.4},{c:{},ini:.4,d:2}]}),[]);
assert.deepEqual(dito('Light Touch.',{planos:[{c:{tipo:'ad'},ini:0,d:4}]}),[]);
assert.deepEqual(dito('Light Touch.',{story:{kwMax:0}}),[]);
const manual={manual:true,de:.5,ate:2,texto:'Meu texto'};
assert.deepEqual(cena('Light Touch.',{tx:[manual]}),[manual]);
const planos=[{c:{},ini:0,d:2.2,ov:.3},{c:{},ini:1.9,d:4}];
assert.ok(cena('Light Touch.',{planos})[0].ate<=1.9+1e-9);
const cheio=medirFaixasStory(mao,144,256,null,mask);
for(const a of Object.values(cheio)){a.pele=1;a.pessoa=1}
const limpo=structuredClone(base);
limpo[.57].pessoa=.8;
const dados=[limpo,cheio];
assert.deepEqual(dito('Light Touch.',{dados:[cheio]}),[]);
assert.equal(cena('Light Touch.',{dados})[0].anim,'parede');
assert.equal(cena('Vou devolver luz.',{dados})[0].anim,'lampada');
assert.equal(cena('Vou devolver luz.',{dados:[base]})[0].anim,'lampada');
assert.equal(cena('O foco é exagerado.',{dados})[0].anim,'inflar');
assert.equal(cena('Light Touch.',{dados,story:{kwEstilo:'fino'}})[0].tam,112);
const cabelo=structuredClone(limpo);
cabelo[.21].pessoa=.14;
for(const y of [.23,.28,.34])cabelo[y].pessoa=.55;
assert.equal(cena('Light Touch.',{dados:[cabelo]})[0].y,.21);
const editado=cena('Light Touch.')[0];
dirigir({},null,null,null,null).fixarDestaque(editado);
editado.texto='Minha versão';
assert.deepEqual(dito('Light Touch.',{tx:[editado]}),['Minha versão']);
const duplo=cena([...palavras('Laser fracionado.'),...palavras('Vou devolver luz.').map(w=>({...w,de:w.de+5,ate:w.ate+5}))],{story:{kwMax:2}});
assert.deepEqual(duplo.map(t=>t.tam),[184,120]);
console.log('Story: expressão, negação, virada, hierarquia, corte, área livre e intervenção manual OK');
const {duvidaFala,duvidasFala,compararRoteiro,atualizarFala,corrigirTermos}=Function('novoId',[
 extrair('const limparTermo =','function candidatosStory'),
 extrair('const falaSensivel=', 'function conferirFala('),
 extrair('const TERMOS =','function dist('),
 'return {duvidaFala,duvidasFala,compararRoteiro,atualizarFala,corrigirTermos};'
].join('\n'))(()=>Math.random().toString(36));
const fala=palavras('Eu não disse cinco dias.');
fala[1].sinal=44;fala[3].sinal=25;
assert.deepEqual(duvidasFala(fala),[{a:1,b:3}]);
assert.equal(duvidasFala(fala,[{ini:1}]).length,2);
assert.deepEqual(compararRoteiro(fala,'Eu não disse cinco dias!'),[]);
assert.equal(compararRoteiro(fala,'Um assunto totalmente diferente'),null);
const alteracoes=compararRoteiro(fala,'Eu disse dois dias.');
assert.equal(alteracoes.length,2);
assert.equal(fala[1].w,'não');
const editada=atualizarFala(fala,alteracoes.map(f=>({...f,texto:f.opcao})));
assert.deepEqual(editada.map(t=>t.w),['Eu','disse','dois','dias.']);
assert.equal(editada[2].de,fala[3].de);
assert.equal(duvidaFala(editada[2]),false);
assert.deepEqual(compararRoteiro(palavras('Eu disse isso'),'Eu não disse isso'),[{a:1,b:1,opcao:'não disse'}]);
const nome=palavras('Light Touch.');nome[1].media=23;nome[1].sinal=23;
assert.equal(duvidasFala(corrigirTermos(nome)).length,0);
nome[1].sinal=8;
assert.equal(duvidasFala(corrigirTermos(nome)).length,1);
assert.equal(corrigirTermos(palavras('rejuvê -necer?'))[0].w,'rejuvenescer?');
assert.deepEqual(dito('Sem volume, quero preservar a expressão.'),['expressão']);
assert.deepEqual(dito('O foco é elegância. Eu busco elegância.'),['elegância']);
assert.deepEqual(dito([{de:0,ate:1,w:'Laser',sinal:7}]),[]);
assert.deepEqual(dito([{de:0,ate:1,w:'Laser',sinal:7,conferida:true}]),['Laser']);
const worker=await readFile(new URL('../celular/legenda-worker.js',import.meta.url),'utf8');
const medir=Function(worker.slice(worker.indexOf('function medirEscolhas'),worker.indexOf('self.onmessage'))+'return medirEscolhas')();
const sinais=medir({tokenizer:{decode:([i])=>['Luz','pele'][i]}});
for (const id of [0,1]) sinais.observar([{output_token_ids:[id],prev_model_outputs:{logits:{dims:[1,2],data:id?[0,-3]:[4,0]}}}]);
const sonda=palavras('Luz pele.');
sinais.alinhar(sonda);
assert.equal(duvidaFala(sonda[0]),false);
assert.equal(duvidaFala(sonda[1]),true);
console.log('Story: triagem da fala, alinhamento do roteiro, correção temporal e veto editorial OK');
const posicao=Function(extrair('function vaoStory(', 'function preferenciasStory(')+'return {lugarStory,vaoStory}')();
const postura=structuredClone(limpo);
postura.pose=[];
for(const [i,x,y] of [[11,.26,.37],[12,.78,.38],[13,.21,.65],[14,.84,.68],[15,.26,.58],[16,.75,.58],[19,.26,.55],[20,.75,.55]])postura.pose[i]={x,y};
const corpo=[postura,postura];
const exemplo=frase=>cena(frase,{dados:corpo})[0];
const luz=exemplo('Vou devolver luz.');
assert.equal(luz.direcao.plano,'torax');
assert.ok(luz.larg<.44&&luz.larg>.18);
for(const [palavra,anim] of Object.entries({aumentar:'Crescer',encolher:'Reduzir',esticar:'Alongar',grossura:'Espessar',entortar:'Curvar',furar:'Furar',rasgar:'Rasgar',sombra:'Sombra',alargar:'Alargar'})){
 const t=exemplo(palavra);assert.equal(t.anim,'corpo'+anim);
 assert.equal(t.y,luz.y);assert.equal(t.x,luz.x);
}
assert.equal(exemplo('Feixe de luz').anim,'corpoFeixe');
assert.equal(exemplo('Você quer aumentar? Quero diminuir.').direcao.funcao,'resposta');
assert.deepEqual(dito('Não quero aumentar.'),[]);
const fechado=structuredClone(postura);
fechado.pose[15].x=.6;
assert.equal(posicao.vaoStory([postura,fechado],.57),null);
assert.notEqual(cena('sombra',{dados:[fechado]})[0]?.direcao.plano,'torax');
assert.equal(cena('sombra',{dados:[base]})[0].anim,'corpoSombra');
console.log('Story: posição independente do efeito, gesto cruzado e resposta após pergunta OK');
const liga=(s,palavra,efeito)=>{
 const t=exemplo(s);assert.equal(t?.texto,palavra,s);assert.equal(t.anim,efeito,s);
 return t;
};
liga('Quero diminuir a sombra.', 'sombra','corpoReduzir');
liga('Não quero aumentar o volume, mas reduzir a sombra.', 'sombra','corpoReduzir');
liga('Aumentar a espessura.', 'espessura','corpoCrescer');
assert.ok(liga('A sombra diminui.', 'sombra','corpoReduzir').direcao.atraso>.25);
assert.deepEqual(dito('A minha maior dúvida é o preço.'),[]);
assert.deepEqual(dito('Não quero diminuir a sombra.'),[]);
assert.deepEqual(dito('O preço vai aumentar.'),[]);
for(const s of ['Exagerado','Feixe de luz','Light Touch','Textura da pele','Rasgar','O volume diminui.']){
 const t=exemplo(s);assert.ok(t,s);
 assert.ok(t.y-t.tam*.65/1920>=.145&&t.y+t.tam*.65/1920<=.82);
 assert.ok(t.x-t.larg/2>=.09-1e-5&&t.x+t.larg/2<=(t.y+.09>=.54?.82:.91)+1e-5);
}
const olhos=structuredClone(postura);olhos.pose[0]={x:.47,y:.57};
assert.notEqual(exemplo('Luz').y,cena('Luz',{dados:[olhos]})[0]?.y);
console.log('Story: ação aplicada ao conceito, leitura do verbo, rosto e áreas de Instagram OK');
assert.deepEqual(dito('A sombra não diminui.'),[]);
assert.deepEqual(dito('Diminuir a sombra.'.split(' ').map((w,i)=>({w,de:.4*i,ate:.4*i+.33,sinal:i===2?7:0}))),[]);
