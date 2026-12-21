import { contorno, janela, placar, linhaViva, FONTE_TITULO } from './titulos-motion.js';   // C44 e C45 do Video Studio (Caio 03/12/2026)
// Estilos de palavra do Video Studio no Media Studio · Foto (Caio 24/11/2026 20:02: "todos os estilos transferidos").
// Porte em canvas das receitas de recipes.py (Mac), para rodar também no celular, sem servidor. Cada receita é uma camada
// forma:'receita' com progresso q (0..1) no tempo do clipe; na foto parada usa F.qParado (o estado já assentado).
// Parte de trás das receitas passa atrás da pessoa (recorte); a da frente fica por cima.
const ease = q => { q = Math.max(0, Math.min(1, q)); return 1 - (1 - q) ** 3; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
import { PAPEL, luzDaCena, comVolume, fioDeVidro, vidroFume, desfocada, hasteDeVidro, contaDeVidro, aroDeVidro, integrarAtras, relevo, palavraDeVidro, solido, entalhe, vidroLeitoso, sombrasDeLuz, naParede, fioSobreCorpo, corMedia, lugarDaPalavra, cabecaDaMascara, lapidar, tela as telaM } from './posts-materia.js';   // matéria e luz (Caio 20/12/2026 22:43)
const suave = u => { u = Math.max(0, Math.min(1, u)); return u * u * u * (10 + u * (-15 + 6 * u)); };   // entrada macia da linha Editorial
// Estilos refeitos com matéria e luz em 20/12/2026 (os demais seguem como estavam, um a um)
const ATRAS_COM_LUZ = new Set(['letreiro', 'fantasma', 'papel', 'palavras', 'palco']);
const COM_MATERIA = new Set(['anel', 'anelCabeca', 'cordinha', 'aba', 'letreiro', 'fantasma', 'pisca', 'papel', 'palavras', 'palco', 'janela', 'placar', 'linhaViva', 'contorno']);   // os estilos de objeto (rótulo, área tratada, destaque) ficam como estavam: Caio 20/12 22:49
function espacado(g, txt, x, y, esp, modo = 'fill') {   // texto centrado com espaço entre letras (ctx.letterSpacing não existe em todo iPhone)
  const ch = [...txt], ws = ch.map(c => g.measureText(c).width), total = ws.reduce((a, b) => a + b + esp, -esp); let px = x - total / 2; const al = g.textAlign; g.textAlign = 'left';
  ch.forEach((c, i) => { g.fillText(c, px, y); px += ws[i] + esp; }); g.textAlign = al; return total;
}
function centroDe(m, W, H) {   // centro e raio da máscara, guardados nela
  if (m._cr && m._cr.W === W) return m._cr; const a = m.alfa; let sx = 0, sy = 0, n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (a[(y * W + x) * 4 + 3] > 127) { sx += x; sy += y; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return m._cr = n ? { W, x: sx / n, y: sy / n, R: Math.max(x1 - x0, y1 - y0) / 2, x0, x1, y0, y1 } : null;
}
function larguraDoCorpo(m, W, H, y0, y1) {   // de onde até onde a pessoa vai, na horizontal, entre duas alturas
  const a = m.alfa; let x0 = W, x1 = -1; y0 = clamp(Math.round(y0), 0, H - 1); y1 = clamp(Math.round(y1), 0, H - 1);
  for (let y = y0; y <= y1; y += 4) { const r = y * W * 4; for (let x = 0; x < W; x += 4) if (a[r + x * 4 + 3] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; } }
  return x1 < 0 ? null : { x0, x1 };
}
function bordaPara(m, W, H, c0, dx, dy) {   // ponto da borda da máscara saindo do centro na direção (dx, dy)
  const a = m.alfa, n = Math.hypot(dx, dy) || 1; let x = c0.x, y = c0.y, ux = dx / n * 2, uy = dy / n * 2;
  for (let i = 0; i < 2000; i++) { const X = Math.round(x + ux), Y = Math.round(y + uy); if (X < 0 || Y < 0 || X >= W || Y >= H || a[(Y * W + X) * 4 + 3] < 127) break; x += ux; y += uy; }
  return { x, y };
}
try { const f = new FontFace('InstrSI', 'url(fonts/InstrumentSerif-Italic.ttf)', { style: 'italic' }); document.fonts.add(f); f.load().catch(() => {}); } catch (e) { }

export const RECEITAS = [
  { id: 'letreiro', nome: 'Letreiro alto', atras: true },
  { id: 'fantasma', nome: 'Palavra e fantasma', atras: true },
  { id: 'pisca', nome: 'Letreiro que pisca' },
  { id: 'anel', nome: 'Anel em volta', atras: true },
  { id: 'anelCabeca', nome: 'Anel na cabeça', atras: true },
  { id: 'papel', nome: 'Palavra repetida', atras: true },
  { id: 'palavras', nome: 'Palavras-chave', atras: true },
  { id: 'cordinha', nome: 'Palavra na cordinha' },
  { id: 'contorno', nome: 'Frase no contorno' },
  { id: 'aba', nome: 'Aba lateral' },
  { id: 'palco', nome: 'Palco', atras: true },
  { id: 'placar', nome: 'Placar' },
  { id: 'linhaViva', nome: 'Linha viva' },
  { id: 'contornoOco', nome: 'Contorno no objeto', atras: true },
  { id: 'janela', nome: 'Janela' },
  { id: 'rotulo', nome: 'Rótulo no objeto', objeto: true },
  { id: 'malha', nome: 'Triangulação', objeto: true },
  { id: 'cristal', nome: 'Área tratada', objeto: true },
  { id: 'destaque', nome: 'Objeto em destaque', objeto: true },
];
export const receitaPorId = id => RECEITAS.find(r => r.id === id);

// Camada nova com a geometria tirada da caixa da pessoa (bx) ou do objeto escolhido.
export function novaReceita(id, { W, H, bx, palavra = 'NATURAL', frase = '', obj = -1, pessoa = null, cabeca = null, cena = null }) {
  const S = W / 1080, R = receitaPorId(id), base = { tipo: 'forma', forma: 'receita', receita: id, nome: R?.nome || id, texto: palavra, sub: frase, rot: 0, opac: 1, atras: [],
    cor: '#ffffff', vel: 1, qParado: .7, inicio: 0, dur: 0, atrasPessoa: !!R?.atras, contorno: false, obj };
  const topo = bx.y - bx.h / 2, ombro = topo + bx.h * .28;
  const g = {
    letreiro: { x: W / 2, y: (Math.max(H * .06, 120 * S) + ombro) / 2, w: W * .92, h: Math.max(120 * S, ombro - Math.max(H * .06, 120 * S)) },
    fantasma: { x: bx.x, y: topo + bx.h * .42, w: W * .8, h: 320 * S, tam: 220 * S },
    pisca: { x: W / 2, y: H * .5, w: W * .86, h: 260 * S, tam: 230 * S },
    anel: { x: bx.x, y: topo + bx.h * .38, w: Math.min(W * .9, bx.w * 1.15), h: Math.min(W * .9, bx.w * 1.15) * .45, tam: 100 * S },
    anelCabeca: { x: bx.x, y: topo + bx.h * .1, w: Math.min(W * .7, bx.w * .7), h: Math.min(W * .7, bx.w * .7) * .4, tam: 70 * S },
    papel: { x: W * .5, y: Math.max(H * .12, topo * .7), w: 400 * S, h: 200 * S, tam: 225 * S },
    palavras: { x: W / 2, y: H / 2, w: W, h: H, tam: 104 * S },
    cordinha: { x: W / 2, y: H * .76, w: 500 * S, h: 200 * S, tam: 96 * S },
    contorno: { x: bx.x, y: bx.y, w: bx.w, h: bx.h, tam: 50 * S, margem: 40 * S },
    aba: { x: W * .18, y: H / 2, w: W * .36, h: H, tam: 210 * S, frac: .36, lado: 'esquerda' },
    palco: { x: W / 2, y: Math.max(H * .12, topo + bx.h * .02), w: W * .94, h: H * .3, tam: 300 * S },
    placar: { x: W / 2, y: H * .2, w: W * .8, h: 140 * S, tam: 120 * S },
    linhaViva: { x: W / 2, y: H * .8, w: W * .9, h: 120 * S, tam: 92 * S },
    contornoOco: { x: clamp(bx.x - bx.w * .22, W * .14, W * .86), y: H * .56, w: 250 * S, h: H * .8, tam: 240 * S, vertical: true, corCheio: '#0f1013', corLinha: '#ffffff' },
    janela: { x: W * .2, y: H / 2, w: W * .4, h: H, tam: 100 * S, frac: .4, cor: '#e7e8ea' },
    rotulo: { x: W / 2, y: H * .3, w: 360 * S, h: 120 * S, tam: 46 * S },
    malha: { x: W / 2, y: H / 2, w: 300 * S, h: 300 * S, tam: 46 * S },
    cristal: { x: W / 2, y: H / 2, w: 300 * S, h: 300 * S, tam: 46 * S },
    destaque: { x: W / 2, y: H / 2, w: 300 * S, h: 300 * S, tam: 46 * S },
  }[id] || { x: W / 2, y: H / 2, w: 400 * S, h: 200 * S, tam: 100 * S };
  if (id === 'rotulo') { base.ancora = 'top'; base.palavraAuto = true; }
  // Caio 20/12/2026 22:53 ("o círculo não obedece o diâmetro da pessoa, está cortando o braço"): o disco nasce medido pelo
  // corpo inteiro na altura em que ele passa, braços incluídos, com folga. Se o corpo ocupa o quadro todo, as pontas saem do quadro.
  if ((id === 'anel' || id === 'anelCabeca') && pessoa) { const prop = g.h / g.w; let w = g.w;
    for (let i = 0; i < 4; i++) { const e = larguraDoCorpo(pessoa, W, H, g.y - w * prop * .16, g.y + w * prop * .16); if (!e) break; const need = 2 * Math.max(g.x - e.x0, e.x1 - g.x) + 110 * S; if (need <= w) break; w = Math.min(need, W * 1.5); }
    g.w = w; g.h = w * prop; }
  // Contorno no objeto (Caio 21/12/2026 01:38): o lugar é lido na foto. A palavra nasce atravessando a borda do corpo, com
  // perto de metade na parede e metade sobre a pessoa, no maior tamanho que couber, deitada ou em pé, e fora da cabeça.
  if (id === 'contornoOco' && pessoa) { try {
    const mc = document.createElement('canvas').getContext('2d'); mc.font = FONTE_TITULO(100); const T = [...String(palavra || '').trim()], ws = T.map(ch => mc.measureText(ch).width - 3), w100 = ws.reduce((a, b) => a + b, 0), cortes = [0]; ws.forEach(w => cortes.push(cortes[cortes.length - 1] + w / (w100 || 1)));
    const story = H / W > 1.6, seguro = { x0: W * .06, x1: W * .94, y0: H * (story ? .13 : .06), y1: H * (story ? .82 : .94) };
    const lg = w100 > 0 && lugarDaPalavra(pessoa, W, H, { prop: w100 / 72, letras: T.length, cortes, cena, uniforme: .2, pesoCruzes: .25, alvo: [.15, .7], ideal: .4, cabeca: cabeca || cabecaDaMascara(pessoa, W, H), pontas: 0, ocultas: 99, seguro, preferH: 2.2 });
    if (lg) { g.x = lg.x; g.y = lg.y; g.vertical = lg.vertical; g.tam = lg.longo / w100 * 100; g.w = lg.vertical ? g.tam * 1.05 : lg.longo; g.h = lg.vertical ? lg.longo : g.tam * 1.05; }
  } catch (e) { } }
  return { ...base, ...g, tam: g.tam || 100 * S };
}

// ---------- utilidades ----------
function sombra(c, S, blur = 3, a = .47, d = 1) { c.shadowColor = `rgba(0,0,0,${a})`; c.shadowBlur = blur * S * 2; c.shadowOffsetX = d * S; c.shadowOffsetY = d * S; }
function tela(W, H) { const t = document.createElement('canvas'); t.width = W; t.height = H; return [t, t.getContext('2d')]; }
const POOL = [];
function rascunho(i, W, H) { let c = POOL[i]; if (!c || c.width !== W || c.height !== H) { c = POOL[i] = document.createElement('canvas'); c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowColor = 'transparent'; g.shadowBlur = 0; g.filter = 'none'; g.clearRect(0, 0, W, H); return [c, g]; }
function semPessoa(tc, env) { if (!env.pessoa) return; tc.save(); tc.globalCompositeOperation = 'destination-out'; tc.drawImage(env.pessoa.canvas, 0, 0); tc.restore(); }
function progresso(F, env) {
  if (F._t == null) return { q: F.qParado ?? .7, s: null, dur: 3 };
  const ini = +F.inicio || 0, dur = Math.max(.3, (+F.dur || 0) > 0 ? +F.dur : (env.dur || 6) - ini);
  return { q: clamp((F._t - ini) / dur, 0, 1), s: F._t - ini, dur };
}
function caberLargura(c, txt, fonte, tam, max) { c.font = fonte(tam); const w = c.measureText(txt).width; return w > max && w > 0 ? Math.max(8, tam * max / w) : tam; }
// ponto de ancoragem do maior pedaço de uma máscara (topo ou centro)
function ancora(m, W, H, where) {
  const a = m.alfa, passo = 3, xs = [], ys = [];
  for (let y = 0; y < H; y += passo) for (let x = 0; x < W; x += passo) if (a[(y * W + x) * 4 + 3] > 127) { xs.push(x); ys.push(y); }
  if (!xs.length) return null;
  if (where === 'top') { const so = [...ys].sort((p, q) => p - q), y8 = so[Math.floor(so.length * .08)], sel = []; for (let i = 0; i < ys.length; i++) if (ys[i] <= y8 + 6) sel.push(xs[i]); sel.sort((p, q) => p - q); return { x: sel[sel.length >> 1], y: y8 }; }
  let sx = 0, sy = 0; for (let i = 0; i < xs.length; i++) { sx += xs[i]; sy += ys[i]; } return { x: sx / xs.length, y: sy / ys.length };
}

// ---------- desenho ----------
export function desenharReceita(c, F, env) {
  const { W, H } = env, S = W / 1080, { q, s, dur } = progresso(F, env), mat = COM_MATERIA.has(F.receita);
  const cor = mat && (!F.cor || F.cor.toLowerCase() === '#ffffff') ? PAPEL : (F.cor || '#ffffff'), luz = mat ? luzDaCena(env.cena, W, H) : null;
  const [tt, tc] = rascunho(0, W, H), [ft, fc] = rascunho(1, W, H);   // trás e frente (telas reaproveitadas)
  const txt = String(F.texto || '').trim(), TXT = txt.toUpperCase();
  F._box = { x: F.x, y: F.y, w: F.w, h: F.h, rot: 0 };
  const fn = DESENHOS[F.receita]; if (fn) fn({ c, tc, fc, F, env, W, H, S, q, s, dur, cor, txt, TXT, luz });
  if (ATRAS_COM_LUZ.has(F.receita) && F.atrasPessoa !== false && env.pessoa) integrarAtras(tc, env.pessoa, W, H, S, luz);   // etapa Palavra, 21/12/2026
  if (F.atrasPessoa !== false) semPessoa(tc, env);
  c.save(); c.globalAlpha = F.opac ?? 1; c.drawImage(tt, 0, 0); c.drawImage(ft, 0, 0); c.restore();
}

const DESENHOS = {
  // Refeito em 21/12/2026: letra-caixa. A palavra tem espessura e projeta sombra na parede; depois recebe a luz da cena e a
  // sombra do corpo (integrarAtras). Fonte, tamanho e entrada letra a letra continuam iguais.
  letreiro({ tc, F, W, H, S, q, cor, TXT, luz }) {
    if (!TXT) return; const h = Math.max(40, F.h), base = F.y + F.h / 2; let size = h / .87; const ls = .035;
    const [fa, fg] = telaM('lt-f', W, H);
    const larg = sz => { fg.font = `${sz}px SixCaps`; return [...TXT].reduce((a, ch) => a + fg.measureText(ch).width, 0) + ls * sz * (TXT.length - 1); };
    let w = larg(size); if (w > F.w) { size *= F.w / w; w = larg(size); }
    fg.font = `${size}px SixCaps`; fg.textBaseline = 'alphabetic'; fg.fillStyle = cor;
    const dy = -18 * S * (q - .5); let x = F.x - w / 2; const n = TXT.length;
    [...TXT].forEach((ch, i) => { const k = clamp((q - .18 * i / Math.max(1, n - 1)) / .08, 0, 1); fg.globalAlpha = ease(k);
      if (k > 0) fg.fillText(ch, x, base + 28 * S * (1 - ease(k)) + dy); x += fg.measureText(ch).width + ls * size; });
    solido(tc, fa, W, H, S, luz, { prof: 7 });
    F._box = { x: F.x, y: F.y + dy, w: Math.max(w, 40), h: F.h, rot: 0 };
  },
  fantasma({ tc, fc, F, env, W, H, S, q, cor, TXT, luz }) {
    if (!TXT) return; const kmax = Math.max(120 * S, W * .08), k = kmax * ease(Math.min(1, q * 1.6)), d = F.h / 2;
    const fonte = t => `${t}px AntonF`; const size = caberLargura(tc, TXT, fonte, F.tam, W * .94 - 2 * kmax);
    for (const g of [tc, fc]) { g.font = fonte(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = cor; }
    tc.font = fonte(size); const tw = tc.measureText(TXT).width;   // as duas cópias cabem inteiras na tela, contando o afastamento
    const cx = tw + 2 * kmax < W * .94 ? clamp(F.x, tw / 2 + kmax + W * .03, W - tw / 2 - kmax - W * .03) : W / 2;
    comVolume(tc, S, luz, g => g.fillText(TXT, cx - k, F.y - d), { cor });
    palavraDeVidro(fc, env.cena, W, H, S, luz, g => { g.font = fonte(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TXT, cx + k, F.y + d); }, g => { g.font = fonte(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(TXT, cx + k, F.y + d); });
    tc.font = fonte(size); F._box = { x: F.x, y: F.y, w: tc.measureText(TXT).width + 2 * kmax, h: 2 * d + size, rot: 0 };
  },
  pisca({ fc, F, W, S, s, cor, TXT, luz }) {
    if (!TXT) return; if (s != null) { const u = ((s % 1.02) + 1.02) % 1.02; if (u < .08 || (u >= .16 && u < .24)) return; }
    const fonte = t => `700 ${t}px Neue, GenSans, sans-serif`, size = caberLargura(fc, TXT, fonte, F.tam, W * .86);
    fc.font = fonte(size); fc.textAlign = 'center'; fc.textBaseline = 'middle'; comVolume(fc, S, luz, g => g.fillText(TXT, F.x, F.y), { cor, altura: 1.3 });
    F._box = { x: F.x, y: F.y, w: fc.measureText(TXT).width, h: size, rot: 0 };
  },
  anel(o) { anelDesenho(o); },
  anelCabeca(o) { anelDesenho(o); },
  // Refeito em 21/12/2026: as cópias viram baixo-relevo na superfície da foto (entalhe) e a palavra acesa é a única em
  // papel, com sombra. Antes eram cópias brancas a 16% por cima de tudo. Posição e deslize iguais.
  papel({ tc, F, W, H, S, q, cor, TXT, luz }) {
    if (!TXT) return; const size = F.tam, gap = 40 * S; tc.font = `${size}px SpaceG`;
    const m = tc.measureText(TXT), wPal = m.width * .72, hPal = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || size * .72;
    const step = wPal + gap, lh = hPal / .92 * .98, drift = (q - .5) * step * .3;
    const linhaDe = r => r * step / 2 % step, [mk, mg] = telaM('pp-m', W, H); let aceso = null;
    mg.font = tc.font; mg.fillStyle = '#fff'; mg.textBaseline = 'middle'; mg.textAlign = 'center'; tc.textBaseline = 'middle'; tc.textAlign = 'center';
    const r0 = -Math.ceil(F.y / lh) - 1, r1 = Math.ceil((H - F.y) / lh) + 1;
    for (let r = r0; r <= r1; r++) {
      const desl = linhaDe(r) - linhaDe(0) + (r % 2 ? drift : -drift), y = F.y + r * lh;
      const k0 = Math.floor((-F.x + desl - step) / step) - 1, k1 = Math.ceil((W - F.x + desl + step) / step) + 1;
      for (let k = k0; k <= k1; k++) { const x = F.x + k * step - desl; if (r === 0 && k === 0) { aceso = [x, y]; continue; }
        mg.save(); mg.translate(x, y); mg.scale(.72, 1); mg.fillText(TXT, 0, 0); mg.restore(); }
    }
    entalhe(tc, mk, W, H, S, luz);
    if (aceso) comVolume(tc, S, luz, g => { g.save(); g.translate(aceso[0], aceso[1]); g.scale(.72, 1); g.fillText(TXT, 0, 0); g.restore(); }, { cor, altura: 1.2 });
    F._box = { x: F.x + drift, y: F.y, w: wPal, h: hPal, rot: 0 };
  },
  // Refeito em 21/12/2026: as linhas de palavras viram baixo-relevo na superfície (entalhe); uma linha a cada três fica
  // mais funda, que é o ritmo que antes vinha de duas transparências. Deslize igual.
  palavras({ tc, F, W, H, S, q, cor, TXT, luz }) {
    const extra = String(F.sub || '').split(/[\s,;·|]+/).filter(x => x.length > 2).map(x => x.toUpperCase());
    const ws = [TXT, ...extra].filter(Boolean); if (!ws.length) return;
    const size = F.tam, lh = size * 118 / 104, drift = q * 180 * S, [m1, g1] = telaM('pl-1', W, H), [m2, g2] = telaM('pl-2', W, H);
    for (const g of [g1, g2]) { g.font = `700 ${size}px Neue, GenSans, sans-serif`; g.textBaseline = 'top'; g.fillStyle = '#fff'; }
    for (let r = 0; r * lh < H + lh; r++) {
      const x = -((r * 260 * S) % (900 * S)) + (r % 2 ? drift : -drift) - 300 * S, linha = Array.from({ length: 14 }, (_, i) => ws[(r + i) % ws.length]).join('  ');
      (r % 3 ? g1 : g2).fillText(linha, x, r * lh);
    }
    entalhe(tc, m1, W, H, S, luz, { w: 2, forca: .8 }); entalhe(tc, m2, W, H, S, luz, { w: 3.2, forca: 1.25 });
    F._box = { x: W / 2, y: H / 2, w: W * .9, h: H * .9, rot: 0 };
  },
  // Refeito em 20/12/2026: a base é vidro fumê (a cena perde foco e escurece em degradê contínuo, sem faixa preta), a
  // cordinha é um fio fino que pega luz perto do nó, e a palavra tem sombra de contato e projetada no sentido da luz da cena.
  cordinha({ fc, F, env, W, H, S, q, cor, TXT, luz }) {
    const e = suave(q * 2.2), y = F.y + (1 - e) * 420 * S, x = F.x, yk = y + F.tam * .92;
    fc.save(); fc.globalAlpha = Math.min(1, e * 1.4); vidroFume(fc, env.cena, W, H, { y: H - 700 * S, h: 700 * S, vertical: true, escuro: .84, alfaEm: u => .95 * (1 - u) ** 1.6 }); fc.restore();
    fc.save(); fc.globalAlpha = Math.min(1, e * 1.6);
    hasteDeVidro(fc, S, luz, x, yk + 6 * S, H); contaDeVidro(fc, S, luz, x, yk, 7.5 * S);   // mesma matéria na conta e na haste
    fc.textAlign = 'center'; fc.textBaseline = 'alphabetic'; fc.font = `700 ${F.tam}px Neue, GenSans, sans-serif`;
    comVolume(fc, S, luz, g => g.fillText(TXT, x, y), { cor });
    if (F.sub) { fc.font = `500 ${F.tam * .27}px Neue, GenSans, sans-serif`; comVolume(fc, S, luz, g => espacado(g, String(F.sub).toUpperCase(), x, y + F.tam * .5, F.tam * .27 * .2), { cor: 'rgba(222,228,233,.94)', altura: .5 }); }
    fc.restore();
    fc.font = `700 ${F.tam}px Neue, GenSans, sans-serif`; F._box = { x, y: y - F.tam * .2, w: Math.max(fc.measureText(TXT).width, 80 * S), h: F.tam * 1.6, rot: 0 };
  },
  contorno({ fc, F, env, W, H, S, q, s: seg, cor, TXT, luz }) {
    const m = env.pessoa; if (!m) return; const a = m.alfa, x0 = Math.max(0, F.x - F.w / 2), x1 = Math.min(W - 1, F.x + F.w / 2); let pts = [];
    for (let x = x0; x <= x1; x += 4) { const xi = Math.round(x); let yy = -1; for (let y = 0; y < H; y += 2) if (a[(y * W + xi) * 4 + 3] > 100) { yy = y; break; } if (yy >= 0 && yy < H * .97) pts.push([xi, yy]); }
    if (pts.length < 4) return;
    // Caio 21/12/2026 00:58 ("toca na minha pele em alguns pontos, está dura em outros"): o caminho era o topo da silhueta
    // empurrado só para cima, então nas laterais do rosto ele encostava e nas quinas ele quebrava. Agora: pontos a cada 6 px
    // ao longo da linha, curva amaciada, afastamento medido para fora da pessoa (e não só para cima), garantia de folga
    // onde ainda ficar perto, e mais uma passada para a curva ficar contínua.
    const reamostrar = (P, d) => { const out = [P[0]]; let resto = d; for (let i = 1; i < P.length; i++) { let [ax, ay] = P[i - 1]; const [bx, by] = P[i]; let L = Math.hypot(bx - ax, by - ay);
      while (L >= resto) { const u = resto / L; ax += (bx - ax) * u; ay += (by - ay) * u; out.push([ax, ay]); L -= resto; resto = d; } resto -= L; } return out; };
    const amaciar = (P, r, n = 1) => { for (let k = 0; k < n; k++) P = P.map((p, i) => { let sx = 0, sy = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(P.length - 1, i + r); j++) { sx += P[j][0]; sy += P[j][1]; c++; } return [sx / c, sy / c]; }); return P; };
    const dentro = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 100; };
    pts = amaciar(reamostrar(pts, 6), 9, 2);
    const cxm = pts.reduce((t, p) => t + p[0], 0) / pts.length, cym = Math.max(...pts.map(p => p[1])), folga = (F.margem ?? 40 * S) + F.tam * .5;
    pts = pts.map((p, i) => { const p0 = pts[Math.max(0, i - 3)], p1 = pts[Math.min(pts.length - 1, i + 3)]; let tx = p1[0] - p0[0], ty = p1[1] - p0[1]; const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n;
      let nx = ty, ny = -tx; if (nx * (p[0] - cxm) + ny * (p[1] - cym) < 0) { nx = -nx; ny = -ny; }
      let x = p[0] + nx * folga, y = p[1] + ny * folga;
      for (let k = 0; k < 30; k++) { let perto = false; for (let ang = 0; ang < 6.28 && !perto; ang += .52) perto = dentro(x + Math.cos(ang) * folga * .8, y + Math.sin(ang) * folga * .8); if (!perto) break; x += nx * 5; y += ny * 5; }
      return [x, y]; });
    const sm = amaciar(reamostrar(amaciar(pts, 8, 2), 6), 5, 2);
    const sub = String(F.sub || '').toUpperCase(), unid = TXT + (sub ? '  ·  ' + sub : '') + '  ·  ';
    fc.font = `500 ${F.tam}px Neue, GenSans, sans-serif`; const esp = 3 * S, one = [...unid].reduce((acc, ch) => acc + fc.measureText(ch).width + esp, 0);
    const cum = [0]; for (let i = 1; i < sm.length; i++) cum.push(cum[i - 1] + Math.hypot(sm[i][0] - sm[i - 1][0], sm[i][1] - sm[i - 1][1]));
    const total = cum[cum.length - 1], texto = unid.repeat(Math.ceil(total / Math.max(1, one)) + 3);
    const larg = [...texto].reduce((acc, ch) => acc + fc.measureText(ch).width + esp, 0);
    // Caio 20/12/2026 22:08: a velocidade não depende da duração do clipe; parte da posição da foto parada e anda uma volta do texto a cada 5 s em Velocidade 1
    let acc = (total - larg) / 2 - ((seg == null ? q : (F.qParado ?? .7) + seg / 5) * one * (F.vel || 1)) % one;
    fc.textAlign = 'center'; fc.textBaseline = 'middle'; const papel = cor === PAPEL;   // 21/12/2026: sombra no sentido da luz e letra mais acesa do lado iluminado
    let k = 0;
    for (const ch of texto) {
      const w = fc.measureText(ch).width, pos = acc + w / 2; acc += w + esp; if (pos < 0 || pos > total) continue;
      while (k < cum.length - 1 && cum[k + 1] < pos) k++;
      const p0 = sm[Math.max(0, k - 3)], p1 = sm[Math.min(sm.length - 1, k + 4)], u = (pos - cum[k]) / Math.max(1e-6, (cum[k + 1] ?? cum[k]) - cum[k]);
      const P = sm[k], Q = sm[Math.min(sm.length - 1, k + 1)], X = P[0] + (Q[0] - P[0]) * u, Y = P[1] + (Q[1] - P[1]) * u;
      const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), lit = clamp(.5 + .5 * (Math.sin(ang) * luz.x - Math.cos(ang) * luz.y), 0, 1), v = Math.round(200 + 40 * lit);
      comVolume(fc, S, luz, g => { g.save(); g.translate(X, Y); g.rotate(ang); g.fillText(ch, 0, 0); g.restore(); }, { cor: papel ? `rgb(${v},${v + 3},${v + 6})` : cor, altura: .9 });
    }
  },
  // Palco (Video Studio): palavra enorme em duas linhas atrás da pessoa, letras virando como placar
  // Refeito em 21/12/2026: letra-caixa, como o Letreiro (espessura, sombra na parede, luz da cena e sombra do corpo).
  palco({ tc, F, W, H, S, s, luz }) {
    const ls = String(F.texto || '').toUpperCase().trim().split(/\s+/).filter(Boolean); if (!ls.length) return;
    const linhas = ls.length > 2 ? [ls.slice(0, Math.ceil(ls.length / 2)).join(' '), ls.slice(Math.ceil(ls.length / 2)).join(' ')] : ls;
    const fonte = sz => `900 ${sz}px -apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif`, [fa, fg] = telaM('pc-f', W, H);
    let y = F.y + F.tam * .72, larg = 0;
    linhas.forEach((l, k) => { const b = placar(fg, { texto: l, x: F.x, y, size: F.tam, fonte, cor: F.cor && F.cor.toLowerCase() !== '#ffffff' ? F.cor : PAPEL, s: s == null ? null : s - k * .22, max: W * .94 });
      if (b) larg = Math.max(larg, b.w); y += F.tam * .86; });
    solido(tc, fa, W, H, S, luz, { prof: 6 });
    F._box = { x: F.x, y: F.y + F.tam * .86 * linhas.length / 2, w: larg, h: F.tam * .86 * linhas.length, rot: 0 };
  },
  // Refeitos em 21/12/2026: a palavra é pintada à parte e ganha sombra projetada e de contato no sentido da luz da cena.
  // Placar (Caio 21/12/2026 00:58: "o efeito do placar fica legal, o desenho do placar em si eu não gosto; retira"): só a
  // palavra, com as letras virando na entrada, e a sombra no sentido da luz da cena. Sem plaquetas.
  placar({ fc, F, W, H, S, s, luz }) { const [fa, fg] = telaM('pk-f', W, H), b = placar(fg, { texto: String(F.texto || '').toUpperCase(), x: F.x, y: F.y + F.tam * .36, size: F.tam, cor: F.cor && F.cor.toLowerCase() !== '#ffffff' ? F.cor : PAPEL, s, max: W * .92, sombra: false });
    sombrasDeLuz(fc, fa, W, H, S, luz, { altura: 1.3 }); if (b) F._box = { ...b, rot: 0 }; },
  linhaViva({ fc, F, W, H, S, s, luz }) { const [fa, fg] = telaM('lv-f', W, H), b = linhaViva(fg, { texto: F.sub || F.texto, x: F.x, y: F.y, size: F.tam, cor: F.cor && F.cor.toLowerCase() !== '#ffffff' ? F.cor : PAPEL, s, max: W * .92 });
    sombrasDeLuz(fc, fa, W, H, S, luz, { altura: .9 }); if (b) F._box = { ...b, rot: 0 }; },
  // Refeito em 21/12/2026 (lote 3). Uma palavra só, que muda de estado na borda do corpo: na parede ela é sombra (ou luz, se
  // a parede for escura), com a textura e a penumbra da parede; sobre o corpo ela vira um fio de vidro que recebe a luz
  // da cena e faz sombra de contato. Os tons saem da foto: parede clara pede sombra, corpo escuro pede fio claro.
  // Fonte, entrada letra a letra e caixa continuam as do Video Studio (titulos-motion.js não mudou).
  contornoOco({ tc, fc, F, env, W, H, S, s, luz }) {
    luz = luz || luzDaCena(env.cena, W, H);
    const vert = F.vertical !== false, base = { texto: F.texto, x: F.x, y: F.y, size: F.tam, vertical: vert, s, max: (vert ? H : W) * .94 };
    const [mk, mg] = telaM('co-m', W, H), [ok, og] = telaM('co-o', W, H), proprio = c => c && !['#0f1013', '#ffffff'].includes(String(c).toLowerCase()) ? c : null;
    const cx = contorno({ ...base, cheio: mg, oco: null, corCheio: '#ffffff' });
    // o contorno sai da borda da própria palavra cheia (e não do traço da fonte, que deixava riscos por dentro do M)
    { const lw = Math.max(1.7 * S, (cx ? Math.min(cx.w, cx.h) / 1.05 : F.tam) * .0095); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; og.drawImage(mk, Math.cos(a) * lw, Math.sin(a) * lw); } og.globalCompositeOperation = 'destination-out'; for (let i = 0; i < (s == null ? 2 : 24); i++) og.drawImage(mk, 0, 0); og.globalCompositeOperation = 'source-over'; }   // na entrada as letras ainda estão meio transparentes: tira o miolo várias vezes para não sobrar um bloco cinza
    tc.drawImage(mk, 0, 0); naParede(tc, env.cena, F.atrasPessoa !== false ? env.pessoa : null, W, H, S, luz, { cor: proprio(F.corCheio), tom: 'rgb(20,20,24)', penumbra: .5 });   // Caio 21/12 02:12: preenchimento preto, não marrom
    if (env.pessoa) {
      const corpo = env.cena ? corMedia(env.cena, mk, W, H, { dentro: env.pessoa.canvas }) : { L: .2 };
      fioSobreCorpo(fc, env.cena, ok, mk, W, H, S, luz, { claro: corpo.L < .55, cor: proprio(F.corLinha || F.cor) });
      fc.save(); fc.globalCompositeOperation = 'destination-in'; fc.drawImage(env.pessoa.canvas, 0, 0); fc.restore();
    }
    if (cx) F._box = { ...cx, rot: 0 };
  },
  // Refeito em 21/12/2026: vidro leitoso. O painel não é mais um bloco cinza: é vidro fosco claro, a foto continua atrás
  // dele, e as letras são o vidro limpo, onde a foto aparece nítida. Entrada e posição iguais.
  janela({ fc, F, env, W, H, S, s, luz }) {
    const lado = F.x > W / 2 ? 'direita' : 'esquerda', [pm, pg] = telaM('jn-m', W, H);
    const cx = janela(pg, { W, H, texto: String(F.texto || '').toUpperCase(), cor: '#ffffff', lado, frac: F.frac ?? .4, s, escala: (F.tam || 100) / (100 * W / 1080) });
    vidroLeitoso(fc, env.cena, pm, W, H, S, luz, { cor: F.cor && F.cor.toLowerCase() !== '#ffffff' ? F.cor : '#eef1f4' });
    F._box = { ...cx, rot: 0 };
  },
  // Refeito em 20/12/2026: a aba é vidro fumê (a cena por baixo perde foco e escurece menos), sem bloco preto;
  // a palavra tem volume e a sombra cai no sentido da luz da cena.
  aba({ fc, F, env, W, H, S, q, cor, TXT, luz }) {
    const e = suave(q * 3), frac = F.frac ?? .36, wpx = Math.max(2, W * frac * e) * 1.25, dir = F.lado === 'direita';
    fc.save(); fc.globalAlpha = Math.min(1, e * 1.3); vidroFume(fc, env.cena, W, H, { x: dir ? W - wpx : 0, w: wpx, inverso: dir, escuro: .62, alfaEm: u => .97 * (.5 + .5 * Math.cos(Math.PI * u)) ** 1.35 }); fc.restore();
    if (!TXT) return; const y0 = 230 * S, y1 = H - 380 * S, base = wpx / 1.25; let size = F.tam; fc.font = `700 ${size}px Neue, GenSans, sans-serif`;
    let w = fc.measureText(TXT).width; if (w > y1 - y0) { size *= (y1 - y0) / w; fc.font = `700 ${size}px Neue, GenSans, sans-serif`; w = fc.measureText(TXT).width; }
    const xc = (dir ? W - base * (F.pos ?? .245) - size * .4 : base * (F.pos ?? .245) + size * .4);
    fc.save(); fc.globalAlpha = Math.min(1, e * 1.2); fc.textAlign = 'center'; fc.textBaseline = 'middle';
    comVolume(fc, S, luz, g => { g.save(); g.translate(xc, (y0 + y1) / 2); g.rotate(dir ? Math.PI / 2 : -Math.PI / 2); g.fillText(TXT, 0, 0); g.restore(); }, { cor, altura: 1.2 });
    fc.restore();
    F.x = xc; F.y = (y0 + y1) / 2; F._box = { x: xc, y: F.y, w: size * 1.1, h: w, rot: 0 };
  },
  rotulo(o) {
    const { fc, F, env, W, H, S, q, cor, TXT } = o; const m = env.objeto(F.obj); if (!m) return;
    const pt = ancora(m, W, H, F.ancora || 'top'); if (!pt) return;
    const side = pt.x > W * .55 ? -1 : 1;
    if (F.palavraAuto) { F.x = clamp(pt.x + side * 300 * S, 60 * S, W - 60 * S); F.y = clamp(pt.y - 180 * S, H * .12, H * .7); F.palavraAuto = false; }
    rotuloDesenho(fc, { x: pt.x, y: pt.y }, { x: F.x, y: F.y }, side, TXT, F.sub, F.tam, S, cor, ease(q * 3));
    fc.font = `700 ${F.tam}px Neue, GenSans, sans-serif`; const tw = fc.measureText(TXT).width;
    F._box = { x: F.x - side * 160 * S + side * tw / 2, y: F.y - F.tam * .3, w: tw + 20 * S, h: F.tam * 2.2, rot: 0 };
  },
  // Refeita em 21/12/2026 (etapa Objeto): lapidação. Poucos planos grandes com a luz da cena e arestas em fio fino, no lugar
  // dos pontos sorteados ligados por linhas brancas com brilho. A foto em volta não escurece mais.
  malha({ fc, F, env, W, H, S, q }) {
    const m = env.objeto(F.obj); if (!m) return; const luz = luzDaCena(env.cena, W, H), some = 1 - Math.max(0, (q - .86) / .14);
    const b = lapidar(fc, m, W, H, S, luz, { e: clamp(q / .3, 0, 1), fios: clamp((q - .15) / .35, 0, 1), alfa: some, evitar: env.ehPessoa && env.ehPessoa(F.obj) ? (env.cabeca || cabecaDaMascara(m, W, H)) : null }); if (b) F._box = { ...b, rot: 0 };
  },
  cristal(o) { realce(o, false); },
  destaque(o) { realce(o, true); },
};

function realce({ fc, F, env, W, H, S, q, cor, TXT, s }, abaixo) {
  const m = env.objeto(F.obj); if (!m) return;
  const e = s == null ? 1 : (abaixo ? Math.min(1, q / .15) * Math.min(1, (1 - q) / .12 + .1) : Math.min(1, q / .2) * Math.min(1, (1 - q) / .15 + .2));
  foco(fc, m, W, H, e, (abaixo ? 4 : 6) * S); contornoSuave(fc, m, W, H, (abaixo ? 90 : 70) / 255 * e, 2 * S);
  if (!TXT) return; const c0 = ancora(m, W, H, 'center'); if (!c0) return; const side = c0.x > W * .55 ? -1 : 1;
  if (F.palavraAuto !== false) { F.x = clamp(c0.x + side * 220 * S, 40 * S, W - 40 * S); F.y = abaixo ? Math.min(H - 420 * S, c0.y + 160 * S) : Math.max(260 * S, c0.y - 300 * S); F.palavraAuto = false; }
  rotuloDesenho(fc, c0, { x: F.x, y: F.y }, side, TXT, F.sub, F.tam, S, cor, 1);
  fc.font = `700 ${F.tam}px Neue, GenSans, sans-serif`; const tw = fc.measureText(TXT).width; F._box = { x: F.x - side * 160 * S + side * tw / 2, y: F.y - F.tam * .3, w: tw + 20 * S, h: F.tam * 2.2, rot: 0 };
}
// escurece o resto em degradê (mais escuro embaixo) e deixa o objeto intacto
function foco(c, m, W, H, e, blur) {
  const [t, g] = tela(W, H), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(0,0,0,${.30 * e})`); gr.addColorStop(1, `rgba(0,0,0,${.55 * e})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; g.filter = `blur(${blur}px)`; g.drawImage(m.canvas, 0, 0); c.drawImage(t, 0, 0);
}
function contornoSuave(c, m, W, H, alfa, lw) {
  const [t, g] = tela(W, H); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) g.drawImage(m.canvas, dx * lw, dy * lw);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; g.drawImage(m.canvas, 0, 0);
  c.save(); c.globalAlpha = alfa; c.drawImage(t, 0, 0); c.restore();
}
function bordaPontos(m, W, H, n) {
  const a = m.alfa, out = [], den = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 127;
  for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) if (den(x, y) && (!den(x - 6, y) || !den(x + 6, y) || !den(x, y - 6) || !den(x, y + 6))) out.push([x, y]);
  if (out.length <= n) return out; const st = out.length / n; return Array.from({ length: n }, (_, i) => out[Math.floor(i * st)]);
}
// C1, refeito em 20/12/2026 no desenho da etiqueta Editorial do Codex (fx_video.py): ponto pequeno com aro fino, fio de
// 2 px que dobra e corre por baixo da palavra, palavra em peso médio e explicação mais leve. Com sombra no sentido da luz.
function rotuloDesenho(c, pt, end, side, word, sub, wsize, S, cor, e) {
  const elbow = { x: end.x - side * 160 * S, y: end.y }, p = { x: elbow.x + (pt.x - elbow.x) * e, y: elbow.y + (pt.y - elbow.y) * e }, dot = 10 * S;
  c.save(); sombra(c, S, 9, .84, 3); c.strokeStyle = 'rgba(255,255,255,.59)'; c.lineWidth = 2 * S; c.beginPath(); c.arc(p.x, p.y, dot + 8 * S, 0, 7); c.stroke();
  c.fillStyle = cor; c.beginPath(); c.arc(p.x, p.y, dot, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.94)'; c.lineWidth = 3 * S; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(elbow.x, elbow.y); c.lineTo(end.x, end.y); c.stroke();
  c.textAlign = side > 0 ? 'left' : 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = cor; c.font = `700 ${wsize}px Neue, GenSans, sans-serif`; c.fillText(String(word || '').toUpperCase(), elbow.x, end.y - 16 * S);
  if (sub) { c.font = `500 ${wsize * .74}px Neue, GenSans, sans-serif`; c.fillStyle = '#f0f0f2'; c.fillText(sub, elbow.x, end.y + 46 * S); }
  c.restore();
}
// A1, A1b, B2: anel em perspectiva com a palavra (Space Grotesk) e a frase (Instrument Serif itálico) presas ao disco;
// ao chegar na ponta as letras estreitam, dobram e alargam do outro lado. Metade de cima atrás da pessoa.
function anelDesenho({ tc, fc, F, env, S, q, cor, TXT, luz }) {
  // Refeito em 20/12/2026. Caio 22:53: o fio de 1,5 px ficou fino demais, a letra tem de ser a do consultório e o anel tem de
  // obedecer o diâmetro da pessoa. Caio 23:01: "eu gosto do disco ser um anel, não uma coisa larga; fininho mesmo".
  // Então: um aro fino de vidro (4 px, como o anel original), com corpo, brilho em cima e sombra, a metade da frente
  // sombreando o corpo, e as letras em pé presas a ele em Neue Montreal (palavra Bold, frase Medium caixa alta espaçada).
  const cx = F.x, cy = F.y, rx = Math.max(20, F.w / 2), ry = Math.max(8, F.h / 2), fs = F.tam, two = 2 * Math.PI, W = fc.canvas.width, H = fc.canvas.height;
  // Caio 20/12/2026 22:08: a velocidade do giro não depende da duração do clipe (26° por segundo em Velocidade 1).
  const vel = clamp(+F.vel || 1, 0, 20), run = ((F.qParado ?? .7) - .5) * .12 * Math.PI * vel + (F._t == null ? 0 : Math.max(0, F._t - (+F.inicio || 0)) * .144 * Math.PI * vel);
  const arco = a0 => (g, dy = 0) => { g.beginPath(); g.ellipse(cx, cy + dy, rx, ry, 0, a0, a0 + Math.PI); };
  aroDeVidro(tc, S, luz, arco(Math.PI), { cx, cy, lw: 3.4, alfa: .78, sombra: false });
  if (env?.pessoa) { const [sh, tg] = telaM('anel-s', W, H), far = 3 * W; tg.shadowColor = 'rgba(5,7,12,.7)'; tg.shadowBlur = 10 * S; tg.shadowOffsetX = far - luz.x * 8 * S; tg.shadowOffsetY = -luz.y * 6 * S + 12 * S;
    tg.strokeStyle = '#000'; tg.lineWidth = 6 * S; tg.beginPath(); tg.ellipse(cx - far, cy, rx, ry, 0, 0, Math.PI); tg.stroke(); tg.shadowColor = 'transparent';
    tg.globalCompositeOperation = 'destination-in'; tg.drawImage(env.pessoa.canvas, 0, 0); fc.save(); fc.globalAlpha = .6; fc.drawImage(sh, 0, 0); fc.restore(); }
  aroDeVidro(fc, S, luz, arco(0), { cx, cy, lw: 4 });
  const temFrase = !!String(F.sub || '').trim(), frente = temFrase ? String(F.sub).toUpperCase() : TXT, papel = cor === PAPEL, t2 = temFrase ? fs * .4 : fs;
  const forte = z => `700 ${z}px Neue, GenSans, sans-serif`, leve = z => `500 ${z}px Neue, GenSans, sans-serif`;
  const palavras = [[TXT, forte(fs), fs, fs * .07, 1.5 * Math.PI], [frente, temFrase ? leve(t2) : forte(t2), t2, temFrase ? t2 * .24 : fs * .07, .5 * Math.PI]];
  // Caio 20/12/2026 23:07 e 23:12: perto das laterais a palavra passava por cima da linha e saía de sincronia com o giro.
  // Agora cada letra fica presa a um ponto do anel e anda só com ele. A palavra de trás vive na metade de trás (apoiada em
  // cima da linha) e a frase na metade da frente (pendurada embaixo), sempre do mesmo lado da linha. Ao chegar na ponta a
  // letra some aos poucos e reaparece na outra ponta, na ordem de leitura; nada é reposicionado no meio do caminho.
  for (const [txt, fonte, tam, spc, home] of palavras) {
    if (!txt) continue; tc.font = fonte; const back = Math.sin(home) < 0, g = back ? tc : fc, d = back ? 1 : -1, base = back ? Math.PI : 0;
    const ws = [...txt].map(ch => tc.measureText(ch).width), total = ws.reduce((a, b) => a + b + spc, 0) - spc, aperto = Math.min(1, 2.5 * rx / Math.max(1, total)); let acc = -total / 2;
    [...txt].forEach((ch, i) => { const o = acc + ws[i] / 2; acc += ws[i] + spc; if (!ch.trim()) return;
      const th = base + (((home - run + d * o * aperto / rx - base) % Math.PI) + Math.PI) % Math.PI, sn = Math.sin(th), cs = Math.cos(th), some = suave(Math.abs(sn) / .34); if (some < .01) return;
      const depth = 1 + .1 * sn, k = ry / rx, dir = back ? -1 : 1, vx = dir * sn, vy = -dir * k * cs, pe = (back ? -tam * .5 : tam * .66) * depth;
      // luz: a face da letra recebe mais luz quando o lado dela no anel está virado para a fonte; atrás fica mais apagada
      const lit = clamp(.5 + .5 * (cs * luz.x + sn * luz.y), 0, 1), v = Math.round((back ? 180 : 212) + 28 * lit), tom = papel ? `rgb(${v},${v + 3},${v + 6})` : cor;
      g.save(); g.font = fonte; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = some * (papel ? 1 : (back ? .74 : .88) + .12 * lit);
      comVolume(g, S, luz, gg => { gg.save(); gg.translate(cx + rx * cs, cy + ry * sn + pe); gg.transform(vx * depth * aperto, vy * depth, 0, depth, 0, 0); gg.fillText(ch, 0, 0); gg.restore(); }, { cor: tom, altura: back ? .4 : .8, forca: back ? .6 : 1 });
      g.restore(); });
  }
  F._box = { x: cx, y: cy, w: 2 * rx + fs, h: 2 * ry + fs * 1.6, rot: 0 };
}

// Entrada e movimento dos textos comuns no clipe (letreiros do Video Studio: fade, subir, letras subindo, deriva, varredura).
export const ENTRADAS = [['', 'Sem entrada'], ['fade', 'Aparecer (fade)'], ['rise', 'Subir'], ['letras', 'Letras subindo'], ['pop', 'Surgir maior'], ['drift', 'Deriva lenta para cima'], ['sweep', 'Varredura lateral']];
export function aplicarEntrada(A, tempo, W, dur) {
  if (!A.entrada || tempo == null) return A; const S = W / 1080, ini = +A.inicio || 0, p = clamp((tempo - ini) / Math.max(.1, +A.durEntrada || .6), 0, 1), e = ease(p), B = { ...A };
  if (tempo < ini) { B.opac = 0; return B; }
  if (A.entrada === 'fade') B.opac = (A.opac ?? 1) * e;
  else if (A.entrada === 'rise') { B.opac = (A.opac ?? 1) * e; B.y = A.y + (1 - e) * 60 * S; }
  else if (A.entrada === 'letras') { B.opac = (A.opac ?? 1) * e; B.y = A.y + (1 - e) * 40 * S; B.esp = (A.esp || 0) + (1 - e) * .08; }
  else if (A.entrada === 'pop') { B.opac = (A.opac ?? 1) * e; B.sx = (A.sx ?? 1) * (1.15 - .15 * e); B.sy = (A.sy ?? 1) * (1.15 - .15 * e); }
  else if (A.entrada === 'drift') { B.opac = (A.opac ?? 1) * e; B.y = A.y - 18 * S * ((tempo - ini) / Math.max(.5, dur - ini) - .5) * 2; }
  else if (A.entrada === 'sweep') { B.opac = (A.opac ?? 1) * e; B.x = A.x + 40 * S * (1 - 2 * clamp((tempo - ini) / Math.max(.5, dur - ini), 0, 1)); }
  return B;
}
