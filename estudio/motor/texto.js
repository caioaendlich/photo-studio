import { grupos } from '../legenda.js';
import * as LT from '../../video-luz.js';
import * as TM from '../../titulos-motion.js';
import { tintaRelevo } from '../../posts-materia.js';
import * as BR from '../../video-roteiro.js';
import { FONTES, W, H, clamp, F_SIXCAPS, P, camadas, F_LEG, st } from './estado.js';
import { ctx, hits, luzTipografica, tela, previaLeve, ES } from './cena.js';
import { faixaInstagram } from './palavras.js';

const ANIM_IN = [...LT.entradas,...efeitosDePalavra(),['onda','Seletor com onda'], ['placar', 'Placar'], ['linhaViva', 'Linha viva'], ['nenhuma', 'Nenhuma'], ['aproximar', 'Aproximar e subir'], ['surgir', 'Surgir'], ['subir', 'Subir'], ['pop', 'Pop'], ['digitar', 'Digitar'], ['palavra', 'Palavra a palavra']];
function fonteCss(i, tam) { const [f, p] = FONTES[i] || FONTES[0]; return `${p} ${tam}px "${f}", "Helvetica Neue", Arial, sans-serif`; }
function quebrar(texto, max, g=ctx) {
  const linhas = [];
  for (const par of texto.split('\n')) { let l = '';
    for (const p of par.split(/\s+/).filter(Boolean)) { const tt = l ? l + ' ' + p : p; if (g.measureText(tt).width > max && l) { linhas.push(l); l = p; } else l = tt; }
    linhas.push(l); }
  return linhas;
}
function rr(x, y, w, h, r, g=ctx) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); } g.fill(); }
// Contorno no objeto: parte cheia atrás da pessoa, contorno oco por cima dela (o contorno é mascarado por quem chama).
function ocoTexto(tx, t, cheio, oco) {
  const texto = (tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto).replace(/\s*\n\s*/g, ' '), vertical = tx.vertical !== false;
  return TM.contorno({ cheio, oco, fonte: sz => tx.fonte == null ? TM.FONTE_TITULO(sz) : fonteCss(tx.fonte, sz), texto, x: tx.x * W, y: tx.y * H, size: tx.tam * 1.6, vertical, corCheio: tx.cor, corLinha: tx.cor2 || '#ffffff', s: Math.max(0, t - tx.de), max: (vertical ? H : W) * .94 });
}
// Versão Canvas do seletor da bandeja (motion/seletor_onda.py).
// O tempo é sempre derivado da linha do tempo, inclusive ao voltar ou exportar.
function nomesOnda(tx) {
  return tx.texto.split(/[;\n]/).map(s => s.trim()).filter(Boolean);
}
function tempoOnda(tx) {
  const dur = tx.ate - tx.de;
  return dur < 1.6 ? dur * .45 : clamp(tx.ondaToque ?? 1.15, .6, dur - 1);
}
function desenharOnda(ctx, tx, t) {
  const nomes = nomesOnda(tx);
  if (!nomes.length) return;
  const x = tx.x*W, y = tx.y*H, s = W/1080, inicio = tempoOnda(tx);
  const seg = t-tx.de-inicio, resto = tx.ate-t;
  const sat = v => clamp(v,0,1);
  const ss = v => { const a=sat(v); return a*a*(3-2*a); };
  const i = 88 + (seg < 0 ? 32*seg/Math.max(.001,inicio) : 30*seg);
  const alfa = ss((i-56)/15)*(tx.saida === 'sumir' ? ss(resto/Math.min(.4,(tx.ate-tx.de)*.28)) : 1);
  const passos = tx.ondaVoltas ?? 3, forca = tx.ondaForca ?? 1;
  const pos = passos*(1-(1-sat((i-58)/24))**1.7);
  const k = Math.round(pos), u = k-pos, escala = 1/(1+.75*u);
  const nome = nomes[(nomes.length-1+(k-passos)%nomes.length)%nomes.length];
  const fase = 9*(1-(1-sat((i-54)/36))**2) + (seg>0 ? .16*Math.exp(-5.5*seg)*Math.sin(24*seg) : 0);
  const foco = ss((i-75)/13), n = i-88, altura = Math.min(290*s,H*.2);
  const horizonte = y-altura;
  hits.push({id:tx.id,cx:x,cy:y,rot:(tx.rot||0)*Math.PI/180,w:W*tx.larg,h:tx.tam*1.25});
  if (alfa <= 0) return;
  ctx.save();
  ctx.translate(x,y); ctx.rotate((tx.rot||0)*Math.PI/180); ctx.translate(-x,-y);
  const fundo = ctx.createLinearGradient(0,horizonte-80*s,0,y+altura);
  fundo.addColorStop(0,'rgba(7,8,10,0)'); fundo.addColorStop(.48,'rgba(7,8,10,.54)');
  fundo.addColorStop(1,'rgba(7,8,10,0)');
  ctx.globalAlpha=alfa; ctx.fillStyle=fundo;
  ctx.fillRect(x-W,horizonte-80*s,2*W,2*altura+80*s);
  const cal=ss(n/16), pulso=n>0 ? .115*Math.exp(-n/13) : 0;
  ctx.fillStyle='#b6c7de';
  for(let row=0;row<64;row++) {
    const z=.62+2.98*row/63, proj=760*s/z, passo=3.8*(.55+.45*z)/149;
    const op=sat((3.6-z)/1.5)*sat((z-.62)/.22);
    ctx.globalAlpha=alfa*op*.58;
    ctx.beginPath();
    for(let col=0;col<150;col++) {
      const a=(col-74.5)*passo, px=x+proj*a;
      if(px < -4*s || px>W+4*s) continue;
      const r=Math.hypot(a,(z-1.02)*1.25)-n*.05;
      const onda=(.04+.05*(1-foco))*Math.sin(4.96*z-fase*2.1+.7*Math.sin(1.7*a))*(1-.72*cal)
        +.022*Math.sin(4.3*a+1.9*z+i*.11)*(1-.4*cal)
        +pulso*Math.sin(13*r)*Math.exp(-((r/.24)**2));
      const py=horizonte+proj*(.4-forca*onda), raio=s*clamp(2/z,.7,3);
      ctx.moveTo(px+raio,py); ctx.arc(px,py,raio,0,2*Math.PI);
    }
    ctx.fill();
  }
  const balanço=seg>=0 ? 10*s*forca*Math.exp(-seg*5)*Math.sin(24*seg) : 0;
  ctx.translate(x,horizonte+altura*escala+balanço);
  ctx.scale(escala,escala);
  ctx.font=fonteCss(tx.fonte,tx.tam);
  ctx.fillStyle=tx.cor; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.shadowBlur=tx.tam*.14; ctx.shadowColor='rgba(0,0,0,.78)'; ctx.shadowOffsetY=tx.tam*.08;
  ctx.globalAlpha=alfa*(k===passos ? .25+.75*foco : .25)*Math.exp(-((u/.37)**2));
  ctx.fillText(tx.caixaAlta ? nome.toUpperCase() : nome,0,0,W*tx.larg/Math.max(1,escala));
  ctx.restore();
}
// Efeito e posição são independentes. A animação depende do relógio do projeto,
// sem estado de quadro anterior, inclusive ao arrastar a agulha ou exportar.
function efeitosDePalavra(){
  return [['corpoCrescer','Crescer'],['corpoReduzir','Encolher'],['corpoAlargar','Alargar'],
    ['corpoAlongar','Esticar'],['corpoEspessar','Espessar'],['corpoCurvar','Curvar'],
    ['corpoSombra','Projetar sombra'],['corpoFeixe','Feixe de luz'],['corpoRasgar','Rasgar'],['corpoFurar','Perfurar']];
}
function tintaEmMovimento(g,tx,t,vis,x,y,tam){
  const atraso=tx.manual?0:Math.min(tx.direcao?.atraso||0,Math.max(0,tx.ate-tx.de-.6));
  const dur=tx.ate-tx.de-atraso, u=clamp((t-tx.de-atraso)/Math.max(.01,Math.min(.86,dur*.61)),0,1);
  const p=u*u*(3-2*u), peso=tx.anim, largura=g.measureText(vis).width;
  const centro=x+largura*(g.textAlign==='left'?.5:g.textAlign==='right'?-.5:0);
  const tinta=()=>tintaRelevo(g,vis,0,0,tam,tx.cor,luzTipografica,tx.estilo);
  g.save();g.translate(centro,y);g.textAlign='center';
  const w=largura/2,h=tam;
  if(peso==='corpoCrescer'||peso==='corpoReduzir'){
    const s=peso==='corpoCrescer'?.68+.32*p:1-.31*p;g.scale(s,s);tinta();
  }else if(peso==='corpoAlargar'||peso==='corpoAlongar'){
    if(peso==='corpoAlargar')g.scale(.62+.38*p,1);
    else g.scale(1.04-.04*p,.57+.55*p);
    tinta();
  }else if(peso==='corpoEspessar'){
    g.scale(1+.05*p,1+.02*p);tinta();
  }else if(peso==='corpoSombra'){
    g.save();g.shadowColor='rgba(2,4,8,.95)';g.shadowBlur=h*(.025+.067*p)*Math.abs(g.getTransform().a);
    g.fillStyle='rgba(4,6,10,.73)';g.fillText(vis,-p*h*.13,p*h*.19);g.restore();tinta();
  }else if(peso==='corpoCurvar'){
    const letras=Array.from(vis);let a=-w;
    for(const letra of letras){
      const av=g.measureText(letra).width,k=(a+av/2)/Math.max(w,1);
      g.save();g.translate(a+av/2,h*.17*p*(k*k-.5));g.rotate(Math.atan(.34*h*k*p/Math.max(1,w)));
      tintaRelevo(g,letra,0,0,h,tx.cor,luzTipografica,tx.estilo);g.restore();a+=av;
    }
  }else if(peso==='corpoFeixe'){
    const z=(2*p-1)*(w+h*.7),l=g.createLinearGradient(z-h*.56,0,z+h*.56,0);
    for(const [pos,cor] of [[0,'#d4d8dd'],[.37,'#dfe6ed'],[.5,'#ffffff'],[.68,'#e4e8ef'],[1,'#d4d8dd']])l.addColorStop(pos,cor);
    g.shadowColor='#000b';g.shadowBlur=h*.055*Math.abs(g.getTransform().a);g.fillStyle=l;g.fillText(vis,0,0);
    g.shadowColor='#fff';g.shadowBlur=h*.087*Math.abs(g.getTransform().a);
    g.beginPath();g.rect(z-.05*h,-h,.10*h,2*h);g.clip();g.fillStyle='#fff';g.fillText(vis,0,0);
  }else if(peso==='corpoRasgar'){
    for(const lado of [-1,1]){
      g.save();const abre=Math.min(1,Math.max(0,(p-.25)/.53)),a=abre*abre*(3-2*abre);
      g.translate(lado*.143*h*a,-lado*.092*h*a);g.rotate(-.049*a*lado);
      g.beginPath();g.moveTo(lado*(w+h),-h);
      for(let j=0;j<=36;j++){const v=j/18-1;g.lineTo(h*(.09-.38*v+.043*Math.sin(j*11)+.018*Math.sin(j*4)),h*v)}
      g.lineTo(lado*(w+h),h);g.closePath();g.clip();
      g.save();g.fillStyle='rgba(4,6,10,.56)';g.shadowColor='#0009';g.shadowBlur=h*.057*Math.abs(g.getTransform().a);
      g.fillText(vis,0,h*.065*a);g.restore();tinta();g.restore();
    }
  }else if(peso==='corpoFurar'){
    const cx=-w+g.measureText(Array.from(vis)[0]||'').width*.32;
    g.beginPath();g.rect(-w-h,-h,2*w+2*h,2*h);g.moveTo(cx+.074*h*p,0);g.arc(cx,0,.074*h*p,0,Math.PI*2);g.clip('evenodd');tinta();
  }else tinta();
  g.restore();
}
function desenharTexto(tx, t, i, ctx = tela.getContext("2d")) {
  if(tx.anim==='cineBroll'&&tx.roteiro&&!['oco','janela'].includes(tx.estilo)){
    hits.push(BR.desenhar(ctx,tx,t,W,H,fonteCss,tintaRelevo,luzTipografica));return;
  }
  if (LT.emissor(tx)){hits.push(LT.titulo(ctx,tx,t,W,H,fonteCss(tx.fonte,tx.tam)));return}
  if (tx.anim === 'onda') return desenharOnda(ctx,tx,t);
  if (tx.estilo === 'oco' || tx.estilo === 'janela') {   // títulos de movimento do Video Studio; saída suave pelo mesmo 'sumir'
    ctx.save(); if (tx.saida === 'sumir') ctx.globalAlpha = clamp((tx.ate - t) / .3, 0, 1);
    const b = tx.estilo === 'oco' ? ocoTexto(tx, t, ctx, null)
      : TM.janela(ctx, { W, H, fonte: sz => tx.fonte == null ? TM.FONTE_TITULO(sz) : fonteCss(tx.fonte, sz), texto: (tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto).replace(/\s*\n\s*/g, ' '), cor: tx.cor, lado: tx.x > .5 ? 'direita' : 'esquerda', frac: .4, s: Math.max(0, t - tx.de), escala: tx.tam / 96 });
    ctx.restore(); if (b) hits.push({ id: tx.id, cx: b.x, cy: b.y, rot: 0, w: b.w, h: b.h }); return;
  }
  if (tx.anim === 'placar' || tx.anim === 'linhaViva') {   // entradas do Video Studio (Placar e Linha viva), uma linha por quebra
    ctx.save(); if (tx.saida === 'sumir') ctx.globalAlpha = clamp((tx.ate - t) / .3, 0, 1);
    if (tx.estilo === 'sombra' || tx.estilo === 'suave') { ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = (previaLeve() ? ES : 1) * tx.tam * .2; ctx.shadowOffsetY = tx.tam * .03; }
    const linhas = (tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto).split('\n').filter(l => l.trim()), lh = tx.tam * 1.12, fonte = sz => fonteCss(tx.fonte, sz);
    let y0 = tx.y * H - (linhas.length - 1) * lh / 2, larg = 0;
    linhas.forEach((l, k) => { const s = Math.max(0, t - tx.de - k * .3);
      const b = tx.anim === 'placar' ? TM.placar(ctx, { texto: l, x: tx.x * W, y: y0 + k * lh + tx.tam * .36, size: tx.tam, fonte, cor: tx.cor, s, max: W * tx.larg, sombra: false })
        : TM.linhaViva(ctx, { texto: l, x: tx.x * W, y: y0 + k * lh, size: tx.tam, fonte, cor: tx.cor, s, max: W * tx.larg });
      if (b) larg = Math.max(larg, b.w); });
    ctx.restore(); hits.push({ id: tx.id, cx: tx.x * W, cy: tx.y * H, rot: 0, w: Math.max(larg, 40), h: linhas.length * lh }); return;
  }
  const viva = t - tx.de, resta = tx.ate - t, dA = 0.45;
  let alfa = 1, dy = 0, esc = 1, corte = Infinity, palavrasVis = Infinity;
  const p = clamp(viva / dA, 0, 1), e = 1 - Math.pow(1 - p, 3);
  if(tx.anim?.startsWith('corpo'))alfa=clamp(viva/.105,0,1);
  if (tx.anim === 'surgir') alfa = e; else if (tx.anim === 'subir') { alfa = e; dy = (1 - e) * 60; }
  else if (tx.anim === 'aproximar') { const q = clamp(viva / .6, 0, 1), eq = 1 - Math.pow(1 - q, 3); alfa = clamp(viva / .25, 0, 1); esc = .84 + .16 * eq; dy = (1 - eq) * tx.tam * .35; }
  else if (tx.anim === 'pop') { const q = clamp(viva / .35, 0, 1); esc = q < 1 ? .6 + .4 * (1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2)) : 1; alfa = clamp(viva / .12, 0, 1); }
  else if (tx.anim === 'digitar') corte = Math.floor(viva / Math.min(1.4, (tx.ate - tx.de) * .5) * tx.texto.length);
  else if (tx.anim === 'palavra') palavrasVis = Math.floor(viva / Math.min(1.8, (tx.ate - tx.de) * .5) * tx.texto.split(/\s+/).length) + 1;
  if (tx.saida === 'sumir') alfa *= clamp(resta / (tx.anim?.startsWith('corpo')?.19:.3), 0, 1);
  let texto = tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto;
  ctx.save(); let tam = tx.tam; ctx.font = fonteCss(tx.fonte, tam);
  if (tx.caber) { const maior = tx.direcao ? ctx.measureText(texto).width : Math.max(...texto.split(/\s+/).map(p => ctx.measureText(p).width)); if (maior > W * tx.larg) { tam = tam * W * tx.larg / maior; ctx.font = fonteCss(tx.fonte, tam); } }
  const linhas = tx.direcao&&!tx.manual&&tx.caber?[texto]:quebrar(texto, W * tx.larg, ctx), lh = tam * (tx.fonte === F_SIXCAPS ? 1.0 : 1.08);
  const larg = Math.max(1, ...linhas.map(l => ctx.measureText(l).width)), alt = linhas.length * lh;
  const cx = tx.x * W, cy = tx.y * H, rot = tx.rot * Math.PI / 180;
  hits.push({ id: tx.id, cx, cy, rot, w: larg, h: alt });
  ctx.translate(cx, cy + dy); ctx.rotate(rot); ctx.scale(esc, esc); ctx.globalAlpha = alfa;
  ctx.textBaseline = 'middle'; ctx.textAlign = tx.alinh;
  const ax = tx.alinh === 'left' ? -larg / 2 : tx.alinh === 'right' ? larg / 2 : 0;
  let conta = 0, contaP = 0;
  linhas.forEach((l, k) => {
    const y = -alt / 2 + lh * (k + .5), w = ctx.measureText(l).width;
    let vis = l; if (corte < Infinity) { vis = l.slice(0, Math.max(0, corte - conta)); conta += l.length + 1; }
    if (palavrasVis < Infinity) { const ps = l.split(' '); vis = ps.slice(0, Math.max(0, palavrasVis - contaP)).join(' '); contaP += ps.length; }
    if (!vis) return;
    const x0 = tx.alinh === 'left' ? -larg / 2 : tx.alinh === 'right' ? larg / 2 - w : -w / 2;
    if (tx.estilo.startsWith('caixa')) { ctx.fillStyle = tx.estilo === 'caixa' ? 'rgba(0,0,0,.62)' : tx.estilo === 'caixaClara' ? 'rgba(255,255,255,.92)' : tx.cor2;
      const pad = tx.tam * .28; rr(x0 - pad, y - lh / 2 + tx.tam * .04, w + pad * 2, lh - tx.tam * .02, tx.tam * .22, ctx); }
    ctx.fillStyle = tx.cor;
    if(tx.anim?.startsWith('corpo'))return tintaEmMovimento(ctx,tx,t,vis,ax,y,tam);
    if (tx.estilo === 'suave' || tx.estilo === 'sombra')
      return tintaRelevo(ctx,vis,ax,y,tam,tx.cor,luzTipografica,tx.estilo);
    if (tx.estilo === 'contorno') return tintaRelevo(ctx,vis,ax,y,tam,tx.cor,luzTipografica,'suave');
    ctx.fillText(vis, ax, y); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  });
  ctx.restore();
}
const LIGA = new Set('a o os as um uma uns umas e ou mas de do da dos das em no na nos nas num numa ao aos à às por pelo pela pelos pelas para pra pro com sem que se sob sobre entre até como'.split(' '));
// Nomes que não se separam na legenda (Caio, 07/12/2026 19:46: "Body" numa linha e "HD" na outra).
const JUNTOS = new Set(['body hd', 'hd plus', 'glute up', 'up plus', 'light touch', 'rennova club', 'neon light', 'dr caio', 'caio endlich', 'além da', 'da superfície', 'black friday', 'ácido hialurônico', 'toxina botulínica', 'laser de', 'de co2', 'de co₂']);
const limP = w => String(w?.w || '').toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]/gu, '');
const colado = (ant, w) => !!ant && JUNTOS.has(limP(ant) + ' ' + limP(w));
function desenharLegenda(t) {
  if (!P.palavras.length || P.leg.fora) return;
  const g = grupos().find(g => t >= g.de && t < g.ate); if (!g) return;
  if (P.leg.estilo === 'padrao') return legendaPadrao(g);
  const L = P.leg, ed = L.estilo === 'editorial', fi = ed ? 6 : L.fonte, tam = L.tam;
  ctx.save(); ctx.font = fonteCss(fi, tam); ctx.textBaseline = 'middle';
  const sep = ctx.measureText(' ').width + (L.estilo === 'reels' ? tam * .05 : L.estilo === 'karaoke' ? tam * .2 : L.estilo === 'caixa' ? tam * .3 : 0), palavras = g.ps.map(w => ({ ...w, s: L.caixaAlta ? w.w.toUpperCase() : w.w }));
  palavras.forEach(w => w.lw = ctx.measureText(w.s).width);
  const linhas = [[]]; let lw = 0; const max = W * .84;
  for (const w of palavras) { if (lw && lw + sep + w.lw > max) { linhas.push([]); lw = 0; } linhas[linhas.length - 1].push(w); lw += (lw ? sep : 0) + w.lw; }
  const lh = tam * 1.10, y0 = L.y * H - (linhas.length - 1) * lh / 2, entra = st.parado ? 1 : clamp((t - g.de) / .12, 0, 1);
  hits.push({ id: 'legenda', g: g.id, cx: W / 2, cy: L.y * H, rot: 0, w: Math.max(...linhas.map(ln => ln.reduce((s, w) => s + w.lw, 0) + sep * (ln.length - 1))), h: linhas.length * lh });
  ctx.translate(W / 2, y0); const esc = .9 + .1 * entra; ctx.scale(esc, esc); ctx.globalAlpha = entra;
  linhas.forEach((ln, k) => {
    // A palavra que cresce empurra as vizinhas, então o espaço entre elas fica sempre igual (31/12: "DE ATENDIMENTOS DESTE" colava).
    if (L.estilo === 'reels') for (const w of ln) { w.sc = 1 + .08 * clamp((t - w.de) / .09, 0, 1) * clamp((w.ate + .1 - t) / .1, 0, 1); w.lw *= w.sc; }
    const tot = ln.reduce((s, w) => s + w.lw, 0) + sep * (ln.length - 1); let x = -tot / 2; const y = k * lh;
    for (const w of ln) {
      const ativa = t >= w.de && t < w.ate + .02, dita = t >= w.de;
      ctx.save(); ctx.translate(x + w.lw / 2, y);
      if (L.estilo === 'reels') { if (w.sc !== 1) ctx.scale(w.sc, w.sc); ctx.textAlign='center'; tintaRelevo(ctx,w.s,0,0,tam,(ativa ? L.corAtiva : L.cor) || '#fff',luzTipografica,'legenda'); }
      else if (L.estilo === 'caixa') { ctx.textAlign = 'center'; if (ativa) { ctx.fillStyle = L.corAtiva; rr(-w.lw / 2 - tam * .18, -tam * .62, w.lw + tam * .36, tam * 1.2, tam * .2); }
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.fillStyle = ativa ? '#111' : L.cor; ctx.fillText(w.s, 0, 0); }
      else if (L.estilo === 'karaoke') { ctx.textAlign = 'center'; ctx.textAlign='center'; ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0; ctx.fillStyle = dita ? L.corAtiva : L.cor; ctx.fillText(w.s, 0, 0); }
      else { ctx.textAlign='center'; ctx.globalAlpha *= L.estilo === 'limpa' && !dita ? .45 : 1;
        tintaRelevo(ctx,w.s,0,0,tam,L.cor || '#fff',luzTipografica,'legenda'); }
      ctx.restore(); x += w.lw + sep;
    }
  });
  ctx.restore();
}
function legendaPadrao(g) { // padroes/legenda.json: Archivo Black 56 px em 1080, branca, sem sombra, uma linha
  const L = P.leg, k = W / 1080, texto = g.ps.map(w => L.caixaAlta ? w.w.toUpperCase() : w.w).join(' ');
  const c = camadas(g.de + .01)[0]?.c, y = (c && c.legY != null && !L.yManual ? c.legY : L.y) * H, sombra = c && c.legSombra;
  const legado=L.fonte===12 && L.tam===68;
  const familia=legado ? F_LEG : (L.fonte ?? F_LEG);
  let tam = (legado ? 56 : L.tam) * k; ctx.save(); ctx.font = fonteCss(familia, tam);
  const automatico=P.formato==='9:16'&&!L.yManual;
  const {esq,dir}=faixaInstagram(y/H,.04);
  const larguraMax=W*(automatico?Math.min(.7,dir-esq):.7);
  // Uma linha. Frase comprida encolhe até 62%; passou disso (letra maior, frase juntada), vira duas linhas equilibradas.
  let linhas = [texto]; const larg = ctx.measureText(texto).width;
  if (larg > larguraMax) { const cabe = larguraMax / larg, ps = texto.split(' ');
    if (cabe < .62 && ps.length > 1) { let m = null; for (let i = 1; i < ps.length; i++) { const L2 = [ps.slice(0, i).join(' '), ps.slice(i).join(' ')], w = Math.max(...L2.map(l => ctx.measureText(l).width)) + (LIGA.has(limP({ w: ps[i - 1] })) ? tam : 0); if (!m || w < m.w) m = { w, L2 }; } linhas = m.L2; }
    const w = Math.max(...linhas.map(l => ctx.measureText(l).width)); if (w > larguraMax) { tam *= larguraMax / w; ctx.font = fonteCss(familia, tam); } }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const wf = Math.max(...linhas.map(l => ctx.measureText(l).width)), lh = tam * 1.12;
  // Só deslocar legendas largas que invadiriam a coluna de botões.
  const cx = automatico ? Math.min(W / 2, dir * W - wf / 2) : W / 2;
  hits.push({ id: 'legenda', g: g.id, cx, cy: y, rot: 0, w: wf, h: lh * linhas.length });
  linhas.forEach((l, k) => tintaRelevo(ctx, l, cx, y + (k - (linhas.length - 1) / 2) * lh, tam, L.cor || '#fff', luzTipografica, 'legenda', sombra));
  ctx.restore();
}

export { ANIM_IN, fonteCss, quebrar, rr, ocoTexto, nomesOnda, tempoOnda, desenharOnda, efeitosDePalavra, tintaEmMovimento, desenharTexto, LIGA, JUNTOS, limP, colado, desenharLegenda, legendaPadrao };
