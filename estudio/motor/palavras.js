import { assuntoDaMascara, encaixar as encaixarRegra, REGRAS as REGRAS_COMP } from '../../composicao.js';
import * as BR from '../../video-roteiro.js';
import { F_SIXCAPS, M, W, H, st, durC, P, ls, ehAD, total, layout, novoId, F_LEG } from './estado.js';
import { abrirVideo, seekV } from './midia.js';
import { seg, segmentador, mascaraDe, rosto, detectorRosto, corDePele } from './recorte.js';
import { pedirDesenho } from './cena.js';
import { status, reg, commit, atualizarTudo } from './ganchos.js';
import { duvidaFala } from './vocabulario.js'; import { candidatosGerais } from './enfase.js';
import { MODELOS, letraDe, mudei } from '../padroes.js';

// Kit editorial do Video Studio (padroes/kit.json) como estilos de texto comuns: o texto continua texto, editável (Caio, 03/12/2026)
const KIT = {
  titulo: { nome: 'Título', fonte: 3, tam: 190, caixaAlta: true, larg: .86, estilo: 'suave', anim: 'palavra', saida: 'sumir', y: .42 },
  destaque_central: { nome: 'Destaque central', fonte: 1, tam: 120, caixaAlta: true, larg: .84, estilo: 'suave', anim: 'aproximar', saida: 'sumir', y: .53 },
  nome: { nome: 'Nome de pessoa', fonte: 2, tam: 62, caixaAlta: false, larg: .8, estilo: 'sombra', anim: 'surgir', saida: 'sumir', y: .2 },
  etiqueta: { nome: 'Etiqueta de procedimento', fonte: 5, tam: 52, caixaAlta: true, larg: .8, estilo: 'suave', anim: 'surgir', saida: 'sumir', y: .16 },
  chamada: { nome: 'Chamada final', fonte: 1, tam: 110, caixaAlta: true, larg: .84, estilo: 'suave', anim: 'aproximar', saida: 'nenhuma', y: .5 }
};
const KW = {
  cena:{nome:'Em cena',fonte:3,tam:166,caixaAlta:true,larg:.82,estilo:'suave'},
 // estilos de palavra-chave (mesma família dos destaques do Video Studio)
  letreiro: { nome: 'Letreiro', fonte: F_SIXCAPS, tam: 330, caixaAlta: true, larg: .9, estilo: 'suave' },
  destaque: { nome: 'Destaque', fonte: 3, tam: 118, caixaAlta: true, larg: .84, estilo: 'suave' },
  fino: { nome: 'Fino', fonte: 5, tam: 112, caixaAlta: true, larg: .84, estilo: 'suave' }
};
const STOP_KW = new Set('a o os as um uma e de do da dos das em no na nos nas que para pra por com se eu voce ele ela isso este esta aqui ali ja mais muito so gente'.split(' '));
const FRACA_KW = new Set('maravilhoso maravilhosa incrivel lindo linda otimo otima bom boa legal demais super primeiro primeira segundo segunda ultimo ultima estou estava estamos esta estao sou somos foi foram vou vai vamos tem tenho temos ter fazer faz fiz feito fica ficou pode podem posso quero queria acho achei sabe saber muito tambem todo toda todos todas mundo hoje amanha agora logo depois antes sempre ainda entao porque quando onde como essa esse esses essas aquele aquela coisa coisas dia dias'.split(' '));
const BONUS_KW = new Set('nao nunca sempre importante atencao resultado diferenca pele colageno textura cicatrizacao avaliacao laser'.split(' '));
// A relação com a fala vale mais que o comprimento da palavra. Respeitar fim de frase e pausa.
const CONTEXTO_KW = {
  luz: /\b(devolv\w*|pontos|sombra\w*|ilumin\w*|apaga\w*|rosto|reflet\w*|incid\w*)\b/,
  textura: /\b(pele|melhor\w*|suav\w*|poros)\b/,
  neon: /\b(laser|co2|tratamento|pele|sessoes|tecnica)\b/,
  laser: /\b(fracionado|profund\w*|sessoes|cicatrizes)\b/,
  colageno: /\b(estimul\w*|produ\w*|fibras)\b/,
};
function destaqueNaFrase(ws, i, termo) {
  const regra = Object.hasOwn(CONTEXTO_KW, termo) && CONTEXTO_KW[termo];
  if (!regra) return false;
  for (const passo of [-1, 1]) {
    for (let j = i + passo; ws[j] && Math.abs(i - j) <= 5; j += passo) {
      const k = Math.min(j, j - passo);
      if (/[.!?…]$/.test(ws[k].w) || ws[k+1].de - ws[k].ate > .7) break;
      if (regra.test(String(ws[j].w).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''))) return true;
    }
  }
  return false;
}
function pesoKW(ws, i) { // hierarquia, não proibição (regra de Caio 12/11): nome próprio, número e termo técnico ganham
  const raw = String(ws[i].w || '').replace(/[^\p{L}\p{N}]/gu, ''), lim = raw.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!lim || STOP_KW.has(lim)) return 0; if (FRACA_KW.has(lim)) return 1;
  const prop = /^\p{Lu}/u.test(raw) && i > 0 && !/[.!?]$/.test(ws[i - 1].w), dig = /\d/.test(lim);
  if (destaqueNaFrase(ws, i, lim)) return 22;
  if (lim.length < 4 && !prop && !dig) return 0;
  let v = Math.min(lim.length, 10) + (BONUS_KW.has(lim) ? 6 : 0) + (dig ? 6 : 0) + (prop ? 9 : 0);
  if (/(ndo|ar|er|ir)$/.test(lim) && !prop && !BONUS_KW.has(lim)) v -= 5;
  return v;
}
// Encaixe por regra de composição (Caio 13/12/2026, C63): acha a pessoa (e os olhos, quando há rosto) no meio do take
// e ajusta zoom e posição para o foco cair no ponto da regra, sem faixa vazia e sem cortar a pessoa.
async function composicaoClipe(o, regra) {
  const m = M[o.media]; if (!m) return; status('Encaixando na regra…', false, 0);
  let v; try { v = await abrirVideo(m.prox || m.url, m.nome); } catch { return status('Não consegui abrir o take.', true); }
  const fim = o.fim ?? (o.ini + (o.ate - o.de) * (o.vel || 1)); await seekV(v, o.ini + Math.max(0, fim - o.ini) / 2);
  const vw = v.videoWidth, vh = v.videoHeight; if (!vw) return status('Não consegui ler o quadro do take.', true);
  const k = 384 / Math.max(vw, vh), cw = Math.round(vw * k), ch = Math.round(vh * k), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; cv.getContext('2d').drawImage(v, 0, 0, cw, ch);
  if (!seg) await segmentador(); const mk = seg ? mascaraDe(cv, cw, ch, true) : null;
  let a = mk ? assuntoDaMascara(mk, true) : null;
  try { if (!rosto) await detectorRosto(); const f = rosto?.detect(cv).faceLandmarks?.[0];
    if (f) { const e = f[33], d = f[263]; a = { ...(a || { x0: 1, y0: 1, x1: 0, y1: 0 }), fx: (e.x + d.x) / 2, fy: (e.y + d.y) / 2, pessoa: true };
      const xs = f.map(p => p.x), ys = f.map(p => p.y); a.x0 = Math.min(a.x0, ...xs); a.x1 = Math.max(a.x1, ...xs); a.y0 = Math.min(a.y0, ...ys); a.y1 = Math.max(a.y1, ...ys); } } catch {}
  if (!a) return status('Não achei a pessoa nesse take para encaixar.', true);
  const r = encaixarRegra(regra, a, vw, vh, W, H, o.modo === 'preencher' ? o.zoom : 1, 4);
  o.modo = 'preencher'; o.rot = 0; o.zoom = r.zoom; o.x = (r.cx - W / 2) / W; o.y = (r.cy - H / 2) / H;
  st.compGuia = { regra, alvo: r.alvo, ate: Date.now() + 1800 }; setTimeout(pedirDesenho, 1850);
  status('Encaixado: ' + (REGRAS_COMP.find(x => x[0] === regra)?.[1] || regra)); reg('composição ' + regra + ' zoom ' + r.zoom.toFixed(2));
  commit(); atualizarTudo(); pedirDesenho();
}
// Cada medição usa a área ocupada pelo texto. O pior quadro importa quando a mão
// atravessa a faixa por um instante. Um só encaixe por take evita texto saltando.
// Limites de composição em 9:16, estimados nos três prints do Caio (Story, feed e Reels).
// O recorte central do feed desloca o cabeçalho. A coluna de ações só ocupa a parte inferior.
function faixaInstagram(y,meiaAltura=0){
  return {esq:.09,dir:y+meiaAltura>=.54?.82:.91,topo:.145,base:.82};
}
const ALTURAS_STORY = [.21, .23, .28, .34, .45, .57, .63, .70, .76];
function medirFaixasStory(d, w, h, anterior, alfa) {
  const resultado = {};
  for (const y of ALTURAS_STORY) {
    let pele=0, luz=0, claro=0, bordas=0, movimento=0, pessoa=0, n=0;
    let centro=0, tomCentro=0, gesto=0, corPessoa=0;
    const meia = y < .34 ? .054 : .043;
    for (let j=Math.round((y-meia)*h); j<Math.round((y+meia)*h); j++) {
      for (let x=Math.round(w*.10); x<w*.90; x++) {
        const i=(j*w+x)*4, r=d[i], g=d[i+1], b=d[i+2];
        const l=(.2126*r+.7152*g+.0722*b)/255;
        const cutis=corDePele(r,g,b), opacidade=alfa?alfa[i+3]/255:1;
        luz+=l; claro+=l>.78; pele+=cutis;
        corPessoa+=cutis*opacidade;
        if(x>=w*.36&&x<w*.64){centro++;tomCentro+=l;gesto+=cutis*opacidade}
        bordas+=Math.abs(g-d[i-3])+Math.abs(g-d[i-w*4+1])>57;
        if (anterior) movimento+=Math.abs(g-anterior[i+1])>32;
        if (alfa) pessoa+=alfa[i+3]/255;
        n++;
      }
    }
    resultado[y]={tomCentro:tomCentro/centro,gesto:gesto/centro,corPessoa:corPessoa/n,pele:pele/n,luz:luz/n,claro:claro/n,bordas:bordas/n,movimento:movimento/n,pessoa:pessoa/n};
  }
  return resultado;
}
function encaixeStory(amostras, yManual) {
  if (!amostras.length) return {legY:yManual??.70,legSombra:true,kwY:.23,kwCena:.21};
  const R={};
  for(const y of ALTURAS_STORY) {
    const ys=amostras.map(a=>a[y]), pico=k=>Math.max(...ys.map(a=>a[k]));
    const media=k=>ys.reduce((n,a)=>n+a[k],0)/ys.length;
    const pele=pico('pele'), pessoa=pico('pessoa'), claro=pico('claro');
    const ruido=.42*media('luz')+.48*claro+1.2*media('bordas')+.65*pico('movimento');
    const corPessoa=pico('corPessoa');
    R[y]={frente:ruido+4.5*pele, fundo:ruido+1.8*pessoa+2*corPessoa, pele,pessoa,corPessoa,
      sombra:pico('luz')>.63||claro>.20||media('bordas')>.15||pele>.1};
  }
  function melhor(opcoes, custo) {
    return opcoes.reduce((a,b)=>custo(b)<custo(a)?b:a);
  }
  const legY=yManual ?? melhor([.70,.63,.76,.57,.34],y=>R[y].frente+2*Math.abs(y-.7)+
    (amostras.some(a=>naCara(a,y,.035))?10:0));
  const livres=opcoes=>opcoes.filter(y=>Math.abs(y-legY)>.125);
  const riscoRosto=y=>amostras.some(a=>naCara(a,y))?10:0;
  const kwY=melhor(livres([.23,.28,.34,.45,.57]),y=>R[y].frente+Math.abs(y-.23)*.8+riscoRosto(y));
  const topo=livres([.21,.23,.28,.34]);
  const kwCena=topo.length?melhor(topo,y=>R[y].fundo+Math.abs(y-.21)*1.3+riscoRosto(y)):null;
  // Se a silhueta engolir o título, só usar um plano frontal onde o gesto fica livre.
  return {legY,legSombra:R[legY]?.sombra??true,kwY,kwCena,
    kwTopoOcupado:kwCena===null||R[kwCena].pessoa>.48||R[kwCena].corPessoa>.24,
    kwFrenteOcupada:R[kwY].pele>.24};
}
// Pontos efêmeros, processados no aparelho. Só o modelo é baixado.
async function posturaStory(){
  const url='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
  try {
    const cache=await globalThis.caches?.open('ms-postura-1').catch(()=>null);
    let r=await cache?.match(url);
    if(!r){
      const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),9000);
      try{
        const resp=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
        if(!resp.ok)return null;
        const bin=await resp.arrayBuffer();
        if(bin.byteLength!==5777746)return null;
        r=new Response(bin);await cache?.put(url,r.clone()).catch(()=>{});
      } finally {clearTimeout(timer)}
    }
    const {FilesetResolver,PoseLandmarker}=await import('../../celular/mp/vision_bundle.mjs');
    const fs=await FilesetResolver.forVisionTasks(new URL('../../celular/mp',import.meta.url).href);
    return await PoseLandmarker.createFromOptions(fs,{baseOptions:{modelAssetBuffer:new Uint8Array(await r.arrayBuffer()),delegate:'CPU'},runningMode:'IMAGE',numPoses:1});
  }catch {reg('Story: usando faixas sem pontos do corpo');return null}
}
// Onde está o rosto, com o detector que já vem no app (funciona sem internet). A caixa vai da testa ao queixo.
const caraC=document.createElement('canvas');
function acharCara(v,desenha,w,h,alfa) {
  if(!rosto)return null; const L=384, g=caraC.getContext('2d',{willReadFrequently:true}), tenta=(x0,y0,lw,lh)=>{ // recorte em frações do quadro
    caraC.width=L;caraC.height=Math.round(L*(lh*h)/(lw*w)); const k=L/(lw*w); g.save();g.scale(k,k);g.translate(-x0*w,-y0*h);desenha(g);g.restore();
    const F=rosto.detect(caraC).faceLandmarks||[]; if(!F.length)return null;
    const cx=F.map(ps=>{const X=ps.map(p=>x0+p.x*lw),Y=ps.map(p=>y0+p.y*lh);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]}); return cx.sort((a,b)=>(b[2]-b[0])*(b[3]-b[1])-(a[2]-a[0])*(a[3]-a[1]))[0]; };
  try{ let r=tenta(0,0,1,1); if(r)return r;
    if(alfa){ let y=0,x=0,n=0; for(let j=0;j<h&&!n;j++){let s=0,q=0;for(let i=0;i<w;i++)if(alfa[(j*w+i)*4+3]>140){s+=i;q++}if(q>w*.03){y=j/h;x=s/q/w;n=1}}
      if(n){const lw=.5,lh=lw*w/h*1.2;r=tenta(Math.min(1-lw,Math.max(0,x-lw/2)),Math.min(1-lh,Math.max(0,y-.04)),lw,lh);if(r)return r} }
    return tenta(.2,.12,.6,.42);
  }catch{return null}
}
const naCara=(a,y,folga=.045)=>a.cara?a.cara[2]>.04&&a.cara[0]<.96&&y>a.cara[1]-folga&&y<a.cara[3]+folga:!!a.pose?.slice(0,11).some(p=>p&&p.x>.04&&p.x<.96&&Math.abs(p.y-y)<.097);
async function analisarClipe(c, usarMascara, postura, broll=false) {
  const m=M[c.media], amostras=[];
  if (!m?.url) return amostras;
  const w=144,h=256, cv=document.createElement('canvas'), mask=document.createElement('canvas');
  cv.width=mask.width=w; cv.height=mask.height=h;
  const g=cv.getContext('2d',{willReadFrequently:true}), mg=mask.getContext('2d',{willReadFrequently:true});
  let v,anterior;
  try {
    v=await abrirVideo(m.prox||m.url,m.nome);   // a cópia leve busca o quadro na hora; no 4K do iPhone cada busca custa meio segundo
    const vw=v.videoWidth,vh=v.videoHeight;
    if(!vw||!vh) return amostras;
    const s=(c.modo==='ajustar'?Math.min:Math.max)(w/vw,h/vh)*(c.zoom||1);
    const n=broll==='busca'?Math.min(22,Math.max(6,Math.ceil(durC(c)*5))):broll?Math.min(40,Math.max(6,Math.ceil(durC(c)*7))):postura?Math.min(36,Math.max(3,Math.ceil((c.fim-c.ini)*3))):c.fim-c.ini<1?2:c.fim-c.ini<6?5:7;
    const passoCara=Math.max(1,Math.ceil(n/8));
    for(let j=0;j<n&&!st.cancelar;j++) {
      await seekV(v,c.ini+(c.fim-c.ini)*(j+.5)/n);
      const desenha=g=>{g.fillStyle='#000'; g.fillRect(0,0,w,h); g.save();
        g.translate((.5+(c.x||0))*w,(.5+(c.y||0))*h);
        g.rotate((c.rot||0)*Math.PI/180);
        g.drawImage(v,-vw*s/2,-vh*s/2,vw*s,vh*s); g.restore();};
      desenha(g);
      const d=g.getImageData(0,0,w,h).data;
      const mk=usarMascara && mascaraDe(cv,w,h,true);
      if(mk) {mg.clearRect(0,0,w,h);mg.drawImage(mk,0,0,w,h);}
      const alfa=mk?mg.getImageData(0,0,w,h).data:null;
      const leitura=medirFaixasStory(d,w,h,anterior,alfa);
      amostras.push(leitura);
      if(!broll){const antes=amostras[j-1]?.cara;leitura.cara=j%passoCara&&antes?antes:acharCara(v,desenha,w,h,alfa);}
      if(broll){
        leitura.lum=ALTURAS_STORY.reduce((s,y)=>s+leitura[y].luz,0)/ALTURAS_STORY.length;
        leitura.agitacao=ALTURAS_STORY.reduce((s,y)=>s+leitura[y].movimento,0)/ALTURAS_STORY.length;
        if(broll!=='busca')leitura.mapa=BR.mapa(d,w,h,alfa);
        leitura.obj=BR.objeto(d,w,h,alfa)?.box;
        leitura.superficie=BR.superficie(d,w,h,alfa)?.y;
        if(postura&&broll!=='busca')leitura.fundo=BR.movimentoFundo(anterior,d,w,h,alfa,leitura.obj);
        if(usarMascara&&rosto)try{
          leitura.pose=rosto.detect(cv).faceLandmarks.flatMap(ps=>[ps[10],ps[33],ps[263],ps[1],ps[152]]);
        }catch{}
      }
      if(broll&&postura){
        const candidato=leitura.pose?.length||leitura[.45].pessoa>.12||
          (leitura[.28].pele>.04&&leitura[.57].pele>.018);
        if(candidato&&!postura.tentou&&!st.cancelar){
          postura.tentou=true;postura.modelo=await posturaStory();
        }
        if(postura.modelo)try{
          const ps=postura.modelo.detect(cv).landmarks[0];
          if(ps){
            const pontos=ps.slice(0,23).map(p=>(p.visibility??1)>.45?{x:p.x,y:p.y}:null);
            leitura.gesto=BR.lerGesto(pontos);
            if(broll!=='busca')leitura.ativa=BR.lerMaoAtiva(pontos);
            if(!leitura.pose?.length&&(leitura.gesto||leitura.ativa?.some(Boolean)))leitura.pose=pontos.slice(0,11).filter(Boolean);
          }
        }catch{}
      }else if(postura)try{
        const ps=postura.detect(cv).landmarks[0];
        if(ps)amostras.at(-1).pose=ps.slice(0,23).map((p,i)=>(p.visibility??1)>.45?{x:p.x,y:p.y}:null);
      }catch{}
      anterior=d;
    }
  } catch {reg('Story: leitura parcial do enquadramento');}
  finally {if(v){v.remove();v.removeAttribute('src');v.load();}}
  return amostras;
}
async function posicionarStory() {
  const cena=P.story?.kwEstilo==='cena' && P.story.kwMax!==0 && P.palavras.length>0;
  let usarMascara=false;
  if (cena && ls('ms-video-sem-recorte')!=='1') {
    if(st.montando) diario('analisar o recorte da pessoa');
    usarMascara=!!(seg||await segmentador());
  }
  const postura=usarMascara&&!st.cancelar&&P.clipes.some(c=>!ehAD(c))?await posturaStory():null;
  if(!rosto&&!st.cancelar)await detectorRosto();
  try{
  // Uma gravação cortada em vários takes tem uma altura só de legenda: antes cada pedaço escolhia a sua e o texto pulava no corte.
  const lidos=new Map(),altura=new Map();
  for (const c of P.clipes) { if(st.cancelar) break; lidos.set(c,await analisarClipe(c,usarMascara,ehAD(c)?null:postura)); }
  for (const c of P.clipes) { if(altura.has(c.media)||!lidos.has(c))continue; const irmaos=P.clipes.filter(x=>x.media===c.media&&lidos.has(x)); altura.set(c.media,irmaos.length>1?encaixeStory(irmaos.flatMap(x=>lidos.get(x)),P.leg.yManual?P.leg.y:null).legY:null); }
  for (const c of P.clipes) {
    if(!lidos.has(c)) break;
    const dados=lidos.get(c);
    if(postura)reg("story: postura em "+dados.filter(a=>a.pose).length+" de "+dados.length+" amostras");    Object.assign(c,encaixeStory(dados,P.leg.yManual?P.leg.y:altura.get(c.media)));
    c.kwMascara=usarMascara&&dados.some(a=>ALTURAS_STORY.some(y=>a[y].pessoa>.03));
    leiturasStory.set(c,{dados,mascara:c.kwMascara});
    if(cena&&!usarMascara)c.kwTopoOcupado=true;
  }}finally{postura?.close()}
}
// A fala define candidatos; o espaço no quadro pode vetar até o de maior peso.
// Sem reescrever a transcrição. As expressões nunca atravessam cortes ou pausas.
const termosStory = new Map();
function registrarTermos(peso, lista) {
  for (const termo of lista.split('|')) termosStory.set(termo,peso);
}
registrarTermos(9,'light touch|neon|bar hd|barra hd|body hd|co2|laser de co2|laser fracionado|ultraformer');
registrarTermos(8,'qualidade da pele|textura da pele|tempo de recuperacao|expressao facial|producao de colageno|estimulo de colageno|acido hialuronico|toxina botulinica|luz natural|luz lateral|sao paulo|rio de janeiro');
registrarTermos(7,'textura|colageno|cicatrizes|poros|flacidez|naturalidade|exagerado|exagerada|profundidade|cicatrizacao|recuperacao|proporcao|epiderme|derme|olheiras|laser|melasma|bioestimulador|contraste|contorno|firmeza|assimetria');
registrarTermos(5,'volume|sombra|movimento|expressao|sorriso|pele|resultado|diferenca|avaliacao|detalhe|casamento|sexta|viagem|vitoria|reflexo');
const motivosStory={
 corpoCrescer:'tamanho|crescer|cresce|crescendo|aumentar|aumenta|aumento|aumentando|maior',
 corpoReduzir:'encolher|encolhe|encolhendo|diminuir|diminui|diminuindo|reduzir|reduz|menor',
 corpoAlargar:'alargar|alarga|largura|mais largo|mais larga|alargando',
 corpoAlongar:'esticar|estica|esticando|estiramento|comprimento|alongar|alonga|alongamento',
 corpoEspessar:'espessura|grossura|engordar|engorda|engordando|espessar|mais grosso|mais grossa',
 corpoCurvar:'entortar|entorta|curvar|curva|curvatura|entortando',
 corpoFeixe:'feixe de luz|feixes de luz|raio de luz|raios de luz',
 corpoSombra:'sombra|sombras|penumbra|escurecer|escurece',
 corpoRasgar:'rasgar|rasga|rasgando|rasgo',
 corpoFurar:'furar|fura|furando|perfurar|perfura|perfuracao',
 lampada:'iluminar|ilumina|iluminacao|brilho|acender|acende|luminosidade'
};
const efeitosStory=new Map();
for(const [anim,lista] of Object.entries(motivosStory)){
  registrarTermos(9,lista);
  for(const t of lista.split('|'))efeitosStory.set(t,anim);
}
function ideiaStory(termo){
  if(['luz','luz natural','luz lateral'].includes(termo))return 'lampada';
  if(/^exagerad[oa]$/.test(termo))return 'inflar';
  if(['light touch','bar hd','body hd','barra hd','neon'].includes(termo))return 'parede';
  return efeitosStory.get(termo)||'neutro';
}
// O sentido é da oração. Ligar a ação ao conceito pronunciado sem gerar texto novo.
const alvosStory=new Set(('volume|luz|sombra|sombras|brilho|textura|profundidade|poros|linhas|marcas|espessura|largura|comprimento|contorno|movimento|contraste|firmeza|flacidez|cicatrizes|olheiras|proporcao|expressao|pele|curvatura|tamanho|qualidade da pele|textura da pele|expressao facial|luz natural|luz lateral|tempo de recuperacao|producao de colageno').split('|'));
function relacaoStory(frase,i,n,termo){
  if(!alvosStory.has(termo))return;
  const verbos=/^(cresce(r|ndo)?|aument(a|ar|ando)|encolh(e|er|endo)|diminu(i|ir|indo)|reduz(ir)?|alarg(a|ar|ando)|estic(a|ar|ando)|along(a|ar)|espessar|engord(a|ar|ando)|entort(a|ar|ando)|curvar|rasg(a|ar|ando)|fur(a|ar|ando)|perfur(a|ar)|ilumin(a|ar)|acend(e|er))$/;
  // Só conectores curtos, na mesma oração. Negação, vírgula ou outro objeto desfazem a ligação.
  for(const passo of [-1,1]){
    for(let j=passo<0?i-1:i+n;j>=0&&j<frase.length&&Math.abs(j-(passo<0?i:i+n-1))<=5;j+=passo){
      const v=frase[j];
      if(/[,.:;!?]$/.test(frase[passo<0?j:j-1].w)||duvidaFala(v))break;
      if(verbos.test(v.k)&&efeitosStory.has(v.k)){
        if(passo>0&&/^(a|o|as|os|um|uma)$/.test(frase[j+1]?.k))break;
        return {acao:v.k,efeito:efeitosStory.get(v.k),indice:j};
      }
      if(!/^(o|a|os|as|um|uma|pouco|essa|esse|esta|este|seu|sua|de|da|do|vai|pode|mais|muito|bem|levemente)$/.test(v.k))break;
    }
  }
}
const limparTermo = w=>String(w).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'');
function candidatosStory(ws, planos) {
  const lista=[], ocorrencias=new Map();
  for(const w of ws){
    const k=limparTermo(w.w);
    if(!duvidaFala(w)&&k.length>=5)ocorrencias.set(k,(ocorrencias.get(k)||0)+1);
  }
  let perguntaAte=-Infinity;
  for(const {c,ini,d,ov=0} of planos) {
    if(ehAD(c)||c.respiro){perguntaAte=-Infinity;continue}
    const fim=ini+d-ov;
    const fala=ws.filter(w=>w.de>=ini&&w.de<fim).map(w=>({...w,k:limparTermo(w.w)}));
    for(let a=0,b;a<fala.length;a=b) {
      b=a+1;
      while(b<fala.length&&!/[.!?…;]["”»)]*$/.test(fala[b-1].w)&&fala[b].de-fala[b-1].ate<=.7) b++;
      const frase=fala.slice(a,b), chaves=frase.map(w=>w.k);
      const ligacoes=new Map(), ligados=new Set();
      for(let j=0;j<frase.length;j++){
        for(let m=Math.min(frase.length-j,4);m>=1;m--){
          const termo=chaves.slice(j,j+m).join(' ');
          if(!alvosStory.has(termo)||frase.slice(j,j+m-1).some(p=>/[,;:]$/.test(p.w)))continue;
          const rel=relacaoStory(frase,j,m,termo);
          if(rel&&!ligados.has(rel.indice)){
            ligados.add(rel.indice);ligacoes.set(j,{...rel,m,termo});
          }
          j+=m-1;break;
        }
      }
      const pergunta=/\?["”»)]*$/.test(frase.at(-1).w);
      const resposta=!pergunta&&frase[0].de-perguntaAte<1.8;
      perguntaAte=pergunta?frase.at(-1).ate:-Infinity;
      let negado=false, contraste=false;
      for(let i=0;i<frase.length;i++){
        const w=frase[i], k=w.k;
        if(['mas','porem','sim'].includes(k)|| (i&&/[,;]$/.test(frase[i-1].w)&&k==='e'&&/^é$/i.test(w.w))){
          contraste=negado||k!=='e';negado=false;
        }
        if(['nao','nunca','nem','sem','jamais','evitar','evite'].includes(k)){negado=true;continue}
        if(negado&&/^(quero|prefiro|busco|preservar|manter|melhorar|recuperar)$/.test(k)&&/[,]$/.test(frase[i-1]?.w)&&!['nao','nem','nunca'].includes(chaves[i-1])){negado=false;contraste=true}
        if(!k||negado||ligados.has(i))continue;
        const rel=ligacoes.get(i);
        let n=Math.min(4,frase.length-i),termo;
        for(;n;n--){
          termo=chaves.slice(i,i+n).join(' ');
          if(termosStory.has(termo)&&!frase.slice(i,i+n-1).some(p=>/[,;:]$/.test(p.w)))break;
        }
        if(rel){n=rel.m;termo=rel.termo}
        const perto=chaves.slice(Math.max(0,i-5),i+6).join(' ');
        const relacionado=Object.hasOwn(CONTEXTO_KW,k)&&CONTEXTO_KW[k].test(perto);
        if(/^(maior|menor|aumentar|aumento|crescer|reduzir|diminuir|tamanho|comprimento)$/.test(k)&&
           /\b(preco|custo|valor|desconto|prazo|fila|agenda|horario|duvida|medo|erro|parte|idade|conta|atraso)\b/.test(perto))continue;
        if(k==='luz'&&/\b(conta|pagamento|pagar|cortaram)\b/.test(perto))continue;
        const virada=resposta||(k==='casamento'&&/\b(meu|minha|casar)\b/.test(perto));
        // Também reconhecer conceitos fora do vocabulário quando a fala os define e repete.
        const definido=/\b(segredo|foco|objetivo|diferenca|chama) (e |o |a ){0,2}$/.test(chaves.slice(0,i).join(' ')+' ');
        if(!n){
          if(k!=='luz'&&!relacionado&&!(definido&&ocorrencias.get(k)>=2&&!FRACA_KW.has(k)&&!/^\p{Lu}/u.test(w.w)&&!/[0-9]/.test(k))) continue;
          n=1;termo=k;
        }
        const parte=frase.slice(i,i+n), ultimo=parte.at(-1);
        if(!/[,;:]$/.test(ultimo.w)&&/^(nao|nunca|jamais)$/.test(chaves[i+n])){i+=n-1;continue}
        // Não ampliar uma palavra que o próprio reconhecedor marcou para conferir.
        if(parte.some(duvidaFala)){i+=n-1;continue}
        const texto=parte.map(p=>p.w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'')).join(' ');
        const foco=/\b(para|pra|quero|busco|preservar|manter|melhorar|recuperar|devolver|valorizar|mostrar)\b/.test(chaves.slice(Math.max(0,i-3),i).join(' '));
        const funcao=pergunta?'pergunta':virada?'resposta':contraste?'contraste':foco||definido?'objetivo':'apoio';
        const peso=(rel?9:0)+(foco?2:0)+(termosStory.get(termo)??(termo==='luz'&&!relacionado?9:7))+(relacionado?4:0)+(virada?9:0)+(contraste?5:0)+(definido?3:0)-(pergunta?2:0);
        const limite=Math.min(fim,fala[b]?.de??fim);
        const acao=rel?frase[rel.indice]:null;
        const de=Math.max(ini,frase[0].de-.18,Math.min(w.de-.08,Math.max(w.de-.48,limite-1.25)));
        const ritmo=pergunta?-.20:virada||contraste?.31:0;
        const ate=Math.min(limite,Math.max(ultimo.ate+.65,(acao?.ate??0)+.44,de+Math.min(2.6,1.46+ritmo+texto.length*.05)));
        if(ate-de>=Math.min(1.38,.62+.016*texto.length)-.001&&ultimo.ate<=fim+.15)
          lista.push({c,ini,d,de,ate,texto,termo,peso,pergunta,relacionado,virada,funcao,efeito:rel?.efeito,acao:rel?.acao,instante:acao?.de});
        i+=n-1;
      }
    }
  }
  return lista.sort((a,b)=>b.peso-a.peso||a.de-b.de);
}
// Reaproveita as medições, sem guardar imagens nem chamar o segmentador outra vez.
const leiturasStory=new WeakMap();
// A faixa precisa caber durante o gesto, não só no instante mais aberto.
function vaoStory(amostras,y){
  let esq=.09,dir=.91,n=0,gestos=0;
  for(const a of amostras){
    const p=a.pose;
    if(!p||!p[11]||!p[12])continue;
    const [l,r]=[11,12].sort((i,j)=>p[i].x-p[j].x);
    const meio=(p[l].x+p[r].x)/2,larg=p[r].x-p[l].x;
    if(larg<.14||y<Math.max(p[l].y,p[r].y)+.009||y>Math.min(p[l].y,p[r].y)+.35)return null;
    n++;esq=Math.max(esq,meio-larg*.49);dir=Math.min(dir,meio+larg*.49);
    for(const i of [l,r]){
      for(const [u,v] of [[i,i+2],[i+2,i+4],[i+4,i+6],[i+4,i+8],[i+4,i+10]]){
        const a=p[u],b=p[v];if(!a||!b)continue;
        if(Math.min(a.y,b.y)>y+.058||Math.max(a.y,b.y)<y-.058)continue;
        const q=Math.min(1,Math.max(0,(y-a.y)/(b.y-a.y||.001)));
        const x=a.x+(b.x-a.x)*q;
        if(u>=15)gestos++;
        const margem=u>=15?.056:.037;
        if(i===l)esq=Math.max(esq,x+margem);
        else dir=Math.min(dir,x-margem);
      }
    }
  }
  if(!n)return;
  return dir-esq<.18?null:{x:(dir+esq)/2,larg:dir-esq,gestos};
}
// Quando nenhum lugar é ideal, o melhor dos possíveis: longe da legenda, nunca em cima do rosto, de preferência no alto.
// Antes a palavra simplesmente não aparecia (Caio, 31/12/2026: "não detectou nenhuma oportunidade em nenhum momento").
function lugarPossivel(trecho,legY){
  const media=(y,k)=>trecho.length?trecho.reduce((s,a)=>s+(a[y]?.[k]??0),0)/trecho.length:0;
  const sabe=trecho.some(a=>a.cara||a.pose?.length), cara=y=>trecho.some(a=>naCara(a,y,.05));
  const op=ALTURAS_STORY.filter(y=>Math.abs(y-legY)>.105&&y<=.76&&!cara(y)).map(y=>({y,custo:4*media(y,'pele')+1.2*media(y,'claro')+1.6*media(y,'bordas')+.5*media(y,'movimento')+.6*Math.abs(y-.21)}));
  // Sem os pontos do corpo não dá para garantir onde está o rosto: a pele em quantidade veta a faixa.
  const vale=op.filter(o=>sabe||media(o.y,'pele')<.22).sort((a,b)=>a.custo-b.custo)[0];
  return vale&&{plano:'livre',atras:false,x:.5,y:vale.y,nota:0};
}
function lugarStory(trecho,mapa,legY,mascara,letras,preferencia){
  const livre=y=>Math.abs(y-legY)>.125;
  const max=(y,k)=>Math.max(0,...trecho.map(a=>a[y]?.[k]??0));
  const costas=mascara&&!mapa.kwTopoOcupado;
  const y=Math.max(.21,mapa.kwCena??.21);
  const rosto=h=>trecho.some(a=>naCara(a,h));
  const op=[];
  if(costas&&livre(y)&&!rosto(y)&&max(y,'pessoa')<=(letras<6?.09:.21))
    op.push({plano:'fundo',atras:true,x:.5,y,nota:3-max(y,'movimento')});
  if(mascara&&trecho.length)for(const h of [.57,.45]){
    if(!livre(h)||rosto(h)||max(h,'gesto')>=.30||max(h,'pele')>=.25||max(h,'pessoa')<=.23||
       max(h,'movimento')>=.55||max(h,'claro')>=.36||max(h,'luz')>=.69)continue;
    const vao=vaoStory(trecho,h);
    if(vao===null)continue;
    const larg=vao?.larg??.42;
    if(larg<Math.max(.185,letras*.045))continue;
    const nota=(vao?.gestos?4.9:3.45)+(h===.57?.18:0)-max(h,'movimento')*.45;
    op.push({plano:'torax',atras:false,x:vao?.x??.5,y:h,larg,nota});
  }
  const frente=mapa.kwY??.23;
  const abertura=frente>=.45?vaoStory(trecho,frente):undefined;
  if(livre(frente)&&!rosto(frente)&&!mapa.kwFrenteOcupada&&abertura!==null&&
      (!abertura||abertura.larg>=Math.max(.18,letras*.029)))
    op.push({plano:'livre',atras:false,x:abertura?.x??.5,y:frente,larg:abertura?.larg,nota:1});
  const nota=o=>o.nota+(preferencia===o.plano?6:0);
  return op.sort((a,b)=>nota(b)-nota(a))[0];
}
function preferenciasStory(){
  try{return JSON.parse(localStorage.getItem('ms-direcao-1')||'{}')||{}}catch{return {}}
}
function comporDestaque(f,est,pico,reserva=false) {
  const {c,ini,d,de,ate,termo,texto,peso,pergunta}=f;
  const leitura=leiturasStory.get(c),dados=leitura?.dados||[];
  const trecho=dados.filter((_,i)=>ini+i*d/dados.length<ate&&ini+(i+1)*d/dados.length>de);
  const mapa=trecho.length?encaixeStory(trecho,c.legY):c;
  const cena=est===KW.cena||est.cena, mascara=!!(leitura?.mascara??c.kwMascara);
  const maior=cena&&pico&&!pergunta&&peso>=9;
  const motivo=f.efeito||ideiaStory(termo);
  const pref=maior?preferenciasStory()[motivo]:null;
  const legY=P.leg.fora?-1:c.legY??P.leg.y??.70;
  const lugar=reserva?lugarPossivel(trecho,legY):lugarStory(trecho,mapa,legY,cena&&mascara,texto.length,pref?.plano);
  if(!lugar)return null;
  const {atras,x,y,plano}=lugar; let yFim=y;
  const max=k=>Math.max(0,...trecho.map(a=>a[y]?.[k]??0));
  const proposto=typeof pref?.anim==='string'?pref.anim:motivo;
  let anim=pergunta?'surgir':'aproximar',tam=(cena?(maior?184:120):est.tam)*(est.escala||1);
  if(maior&&ate-de>=.84){
    if(proposto==='lampada'&&mascara){anim='lampada';tam=205}
    else if(proposto==='parede'&&atras&&max('claro')<.32){anim='parede';tam=138}
    else if(proposto==='inflar'&&ate-de>=1.7)anim='inflar';
    else if(proposto.startsWith('corpo')||['aproximar','surgir','nenhuma'].includes(proposto))anim=proposto;
  }
  // Conservar o centro escolhido pela postura. Reservar a excursão do efeito nos extremos.
  const faixa=faixaInstagram(y,.09);
  const extra=anim==='corpoRasgar'?.21:anim==='corpoSombra'?.15:anim.startsWith('corpo')?.055:0;
  const limite=Math.min(lugar.larg??est.larg,est.larg,2*Math.min(x-faixa.esq,faixa.dir-x));
  tam=Math.min(tam,Math.floor(1920*Math.min(y-faixa.topo,faixa.base-y)/(anim==='corpoCurvar'?.89:.65)));
  const larg=limite-2*extra*tam/1080;
  if(larg<.13||tam<55||larg*1080<texto.length*19)return null;
  // Palavra na frente e acima do rosto não encosta no cabelo: sobe o que der e, no fim, diminui.
  const cabeca=Math.min(1,...trecho.filter(a=>a.cara).map(a=>a.cara[1]-(a.cara[3]-a.cara[1])*.38)), meia=t=>Math.min(t,larg*1080/(.36*texto.length))*.40/1920;
  if(!atras&&y<cabeca+.09&&y+meia(tam)>cabeca-.008&&trecho.some(a=>a.cara&&a.cara[1]>y)){yFim=Math.max(.15+meia(tam),cabeca-.008-meia(tam));if(yFim+meia(tam)>cabeca+.012)tam=Math.max(70,Math.min(tam,(cabeca-.15)*1920/.8));yFim=Math.max(.15+meia(tam),Math.min(y,cabeca-.008-meia(tam)))}
  if(plano==='torax')tam=Math.min(tam,Math.floor(1080*larg/(.408*texto.length)));
  return {kw:true,atras,texto,fonte:anim==='parede'?1:est.fonte,tam,cor:est.cor||'#ffffff',cor2:'#000000',
    estilo:est.estilo,alinh:'center',caixaAlta:anim==='parede'?false:est.caixaAlta,caber:true,larg,
    x,y:yFim,sombraPlano:'fundo',rot:0,anim,fundoClaro:max('tomCentro')>.44,potencia:.54,saida:'sumir',de,ate,
    direcao:{motivo,plano,funcao:f.funcao,pico:maior,acao:f.acao,
      atraso:f.acao?Math.max(0,Math.min(ate-de-.68,f.instante-de)):0}};
}
function aplicarPalavrasChave() {
  P.textos=P.textos.filter(t=>!t.kw||t.manual);
  let est=KW[P.story?.kwEstilo]||KW.letreiro; const naCena=est===KW.cena;
  // O destaque que o app escolhe sozinho sai com a letra que Caio usa nos dele.
  if(naCena&&mudei('destaque')){const l=letraDe('destaque');est={...est,cena:true,fonte:l.fonte,cor:l.cor,caixaAlta:l.caixaAlta,estilo:['oco','janela'].includes(l.estilo)?est.estilo:l.estilo,escala:Math.max(.4,Math.min(1.5,l.tam/MODELOS.destaque.tam))}}
  const auto=!(P.story?.kwMax>=0);
  const maxN=auto?Math.ceil(total()/(naCena?8:5)):P.story.kwMax;
  const conta=st.destaques={fortes:0,semLugar:0,postos:0};
  if(!maxN||!P.palavras.length)return 0;
  const escolhas=[], usados=new Set(), planos=layout();
  // O termo clínico continua na frente. A fala comum entra com o peso que a voz e o sentido dão a ela.
  const clinicos=candidatosStory(P.palavras,planos).filter(f=>!auto||f.peso>=7).map(f=>({...f,ordem:f.peso+1}));
  const L=planos.filter(l=>!ehAD(l.c)&&!l.c.respiro).map(l=>({...l,fim:l.ini+l.d-(l.ov||0)}));
  const gerais=candidatosGerais(P.palavras,L,{energia:w=>forcaDaPalavra(w,L),duvida:duvidaFala}).filter((f,i)=>f.valor>=(auto?4.4:2.4)||i<2&&f.valor>=2).map(f=>({...f,peso:Math.min(8,f.valor),pergunta:false,funcao:'apoio',ordem:f.valor}));
  const fila=[...clinicos,...gerais].sort((a,b)=>b.ordem-a.ordem||a.de-b.de);
  conta.fortes=fila.length;
  for(const reserva of [false,true]) for(const f of fila) {
    if(escolhas.length>=maxN)break;
    if(usados.has(f.termo)||[...usados].some(u=>u.split(' ').some(k=>k.length>3&&f.termo.split(' ').includes(k))))continue;
    if(auto&&(P.camadas||[]).some(l=>l.de<f.ate&&l.ate>f.de))continue;
    if(P.textos.some(x=>x.de<f.ate&&x.ate>f.de))continue;
    if(escolhas.some(t=>t.de<f.ate+.3&&t.ate>f.de-.3||Math.abs(t.de-f.de)<(auto?2.8:1.5)))continue;
    const tx=comporDestaque(f,est,!escolhas.length&&!reserva,reserva);
    if(!tx){if(reserva)conta.semLugar++;continue}
    usados.add(f.termo);escolhas.push(tx);
  }
  for(const tx of escolhas.sort((a,b)=>a.de-b.de))P.textos.push({...tx,id:novoId('t')});
  conta.postos=escolhas.length; reg('destaques: '+conta.postos+' de '+conta.fortes+' candidatos, '+conta.semLugar+' sem lugar');
  return escolhas.length;
}
// Volume da palavra no próprio vídeo, para saber quais ele disse com mais força.
function forcaDaPalavra(w,L) {
  const l=L.find(l=>w.de>=l.ini-.01&&w.de<l.fim), b=l&&M[l.c.media]?.buf; if(!b)return 0;
  const x=b.getChannelData(0), sr=b.sampleRate, v=l.c.vel||1, a=Math.max(0,Math.floor((l.c.ini+(w.de-l.ini)*v)*sr)), z=Math.min(x.length,Math.ceil((l.c.ini+(w.ate-l.ini)*v)*sr)); let s=0,n=0;
  for(let i=a;i<z;i+=4){s+=x[i]*x[i];n++} return n?Math.sqrt(s/n):0;
}
// O que dizer quando nada entrou: cada motivo pede uma ação diferente dele.
export const motivoSemDestaque = () => { const c=st.destaques; return P.story?.kwMax===0?'Destaques desligados em "Quantas".':!c||!c.fortes?'Fala curta demais para destacar uma palavra. Toque em Texto para escolher você.':P.textos.some(t=>!t.kw||t.manual)&&!c.semLugar?'Os textos que você já pôs ocupam a tela nesses momentos.':'O rosto ocupa o quadro todo nesses momentos. Suba ou diminua a legenda, ou escolha a palavra em Texto.'; };
const diario = e => { reg(e ? 'etapa: ' + e : 'story terminou'); try { e ? localStorage.setItem('ms-video-etapa', JSON.stringify({ e, t: Date.now() })) : localStorage.removeItem('ms-video-etapa'); } catch {} };

export { KIT, KW, STOP_KW, FRACA_KW, BONUS_KW, CONTEXTO_KW, destaqueNaFrase, pesoKW, composicaoClipe, faixaInstagram, ALTURAS_STORY, medirFaixasStory, encaixeStory, posturaStory, analisarClipe, posicionarStory, termosStory, registrarTermos, motivosStory, efeitosStory, ideiaStory, alvosStory, relacaoStory, limparTermo, candidatosStory, leiturasStory, vaoStory, lugarStory, preferenciasStory, comporDestaque, aplicarPalavrasChave, diario };
