// A prévia. Ocupa todo o espaço livre, cresce quando ele regula alguma coisa e aproxima na legenda quando ele digita.
import { P, W, H, st, clamp, selObj, camadas } from '../motor/estado.js';
import { hits, ES, pedirDesenho, pedirTinta } from '../motor/cena.js';
import { tocar, parar } from '../motor/som.js';
import { ui } from '../motor/ganchos.js';
import { commit } from '../projeto.js'; import { meu } from '../acoes.js'; import { soltarCena } from '../motor/roteiro.js';
import { $, assentar } from './pecas.js';

const palco = $('palco'), molde = $('molde'), tela = $('tela'), moldura = $('moldura');
let caixa = { x: 0, y: 0, k: 1 }, modoImagem = false, regulando = null, foco = null;
export const enquadrando = v => { modoImagem = v; };
export const focar = v => { foco = v; encaixar(); };
// Onde o vídeo fica: normal, ampliado durante um ajuste, ou aproximado na legenda com o teclado aberto.
function alvo() {
  const cw = palco.clientWidth, ch = palco.clientHeight; if (!cw || !ch) return null; const pr = palco.getBoundingClientRect();
  if (regulando) { const y0 = pr.top + 2, y1 = regulando.getBoundingClientRect().top - 8, h = y1 - y0, k = Math.min(cw / W, h / H); return { k, x: (cw - W * k) / 2, y: y0 - pr.top + (h - H * k) / 2 }; }
  if (foco != null) { const pt = parseFloat(getComputedStyle(palco).paddingTop) || 0, util = ch - pt, k = Math.max(Math.min(cw / W, util / H), Math.min(cw / W, 1)); if (H * k <= util) return { k, x: (cw - W * k) / 2, y: pt + (util - H * k) / 2 }; return { k, x: (cw - W * k) / 2, y: clamp(pt + util * .56 - foco * H * k, pt + util - H * k, pt) }; }
  return assentar(cw, ch, W, H);
}
export function encaixar() { const a = alvo(); if (!a) return; caixa = a; molde.style.width = W * a.k + 'px'; molde.style.height = H * a.k + 'px'; molde.style.transform = `translate(${a.x}px,${a.y}px)`; marcar(); }
export function animar(f) { document.body.classList.add('anda'); f(); clearTimeout(animar.t); animar.t = setTimeout(() => { document.body.classList.remove('anda'); marcar(); }, 260); }
export function crescer(liga, trilho) { regulando = liga ? trilho : null; document.body.classList.toggle('regulando', !!liga); animar(encaixar); }
// Moldura do que está selecionado: sempre uma só, desenhada por cima da imagem, sem esperar o quadro.
export function marcar() {
  // A legenda fica limpa, para ele julgar a leitura: a moldura só aparece enquanto o dedo a arrasta. No texto, ela some sozinha depois de um instante.
  const s = st.sel, h = !s || st.tocando || regulando ? null : s.tipo === 'texto' ? hits.find(h => h.id === s.id) : s.tipo === 'legenda' && g?.moveu && g.t === 'legenda' ? hits.find(h => h.id === 'legenda') : null, k = caixa.k;
  moldura.hidden = !h; $('soltarSel').hidden = !s || s.tipo === 'legenda' || !!regulando || st.tocando || document.body.classList.contains('digitando'); if (!h) return;
  const mx = h.id === 'legenda' ? 16 : 20, w = (h.w + 2 * mx) * k, a = (h.h + 24) * k; moldura.classList.toggle('legenda', h.id === 'legenda'); moldura.style.width = w + 'px'; moldura.style.height = a + 'px'; moldura.style.transform = `translate(${caixa.x + h.cx * k - w / 2}px,${caixa.y + h.cy * k - a / 2}px) rotate(${h.rot || 0}rad)`;
  const q = moldura.style.transform + moldura.style.width; if (q !== marcar.q) { marcar.q = q; acordar(); }
}
function acordar() { moldura.classList.remove('quieta'); clearTimeout(acordar.t); acordar.t = setTimeout(() => { if (dedos.size) return acordar(); moldura.classList.add('quieta'); }, 1500); }
const ponto = e => { const r = palco.getBoundingClientRect(); return [(e.clientX - r.left - caixa.x) / caixa.k, (e.clientY - r.top - caixa.y) / caixa.k]; };
// Área de toque generosa: letra pequena continua fácil de pegar. Quem está selecionado ganha do que está embaixo.
function achar(x, y) { const f = 26 / caixa.k / 2, L = [...hits].reverse(), dentro = (h, p) => { const c = Math.cos(-(h.rot || 0)), s = Math.sin(-(h.rot || 0)), dx = x - h.cx, dy = y - h.cy, u = dx * c - dy * s, v = dx * s + dy * c; return Math.abs(u) <= h.w / 2 + p && Math.abs(v) <= Math.max(h.h / 2, 0) + p; };
  const eu = st.sel && L.find(h => h.id === (st.sel.tipo === 'legenda' ? 'legenda' : st.sel.id)); if (eu && dentro(eu, f * 1.5)) return eu; return L.find(h => dentro(h, 4)) || L.find(h => dentro(h, f)); }

// As bolinhas dos cantos: puxar aumenta e diminui a partir do meio.
function canto(e) { if (moldura.hidden || moldura.classList.contains('legenda') || st.sel?.tipo !== 'texto') return null; const h = hits.find(h => h.id === st.sel.id), r = palco.getBoundingClientRect(), k = caixa.k; if (!h) return null; const cx = r.left + caixa.x + h.cx * k, cy = r.top + caixa.y + h.cy * k, mw = (h.w + 40) * k / 2, mh = (h.h + 24) * k / 2, c = Math.cos(h.rot || 0), s = Math.sin(h.rot || 0);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = a * mw, y = b * mh; if (Math.hypot(cx + x * c - y * s - e.clientX, cy + x * s + y * c - e.clientY) < 24) return { cx, cy, d: Math.max(12, Math.hypot(e.clientX - cx, e.clientY - cy)) }; } return null; }
const escala = (o, i, f) => { o.tam = clamp(i.tam * f, 20, 420); if (i.larg) { delete o.largAuto; o.larg = clamp(i.larg * f, .15, .96); } };
const dedos = new Map(); let g = null;
palco.addEventListener('pointerdown', e => { if (e.target.id === 'soltarSel' || document.body.classList.contains('regulando')) return; e.preventDefault(); acordar(); palco.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); const [x, y] = ponto(e);
  if (dedos.size === 1) { const cn = !st.tocando && canto(e); if (cn) { const o = selObj(); g = { t: 'canto', o, cn, cx: e.clientX, cy: e.clientY, moveu: false, ini: { x: o.x, y: o.y, tam: o.tam, larg: o.larg, rot: o.rot || 0 } }; return; } const h = st.tocando ? null : achar(x, y); let o = null, t = ''; if (h && h.id !== 'legenda') { o = P.textos.find(t => t.id === h.id); t = 'texto'; } else if (h) { o = P.leg; t = 'legenda'; } else if (st.sel?.tipo === 'texto' && selObj()) { t = 'solto'; }
    if (!o && modoImagem && !st.tocando) { o = ui.alvoImagem?.(); t = 'imagem'; } g = { t, o, h, x, y, cx: e.clientX, cy: e.clientY, t0: performance.now(), moveu: false, ini: o && { x: o.x, y: o.y, tam: o.tam, larg: o.larg, zoom: o.zoom, rot: o.rot || 0 } }; }
  else if (dedos.size === 2 && g) { let o = g.o; if (g.t === 'solto' || g.t === 'canto' || (!o && st.sel?.tipo === 'texto')) { o = selObj(); g.t = 'texto'; } if (!o && modoImagem) { o = ui.alvoImagem?.(); g.t = 'imagem'; } g.o = o; const [a, b] = [...dedos.values()]; g.pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, ini: o && { x: o.x, y: o.y, tam: o.tam, larg: o.larg, zoom: o.zoom, rot: o.rot || 0 } }; g.moveu = true; } });
palco.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId) || !g) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); const o = g.o;
  if (g.pinca && dedos.size === 2 && o) { const [a, b] = [...dedos.values()], q = g.pinca, i = q.ini, f = Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(20, q.d); let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) - q.a) * 180 / Math.PI; ang = ((ang + 540) % 360) - 180; const dx = ((a[0] + b[0]) / 2 - q.mx) / caixa.k / W, dy = ((a[1] + b[1]) / 2 - q.my) / caixa.k / H;
    if (g.t === 'legenda') { o.tam = clamp(i.tam * f, 30, 200); return tinta(); } let rot = i.rot + (Math.abs(ang) > 7 ? ang : 0); if (Math.abs(rot) < 4) rot = 0;
    if (g.t === 'texto') { mexer(o); escala(o, i, f); o.rot = rot; o.x = i.x + dx; o.y = i.y + dy; return tinta(); } o.zoom = clamp(i.zoom * f, .3, 5); o.rot = rot; o.x = i.x + dx; o.y = i.y + dy; return pedirDesenho(); }
  if (dedos.size !== 1 || g.pinca) return; if (!g.moveu) { if (Math.hypot(e.clientX - g.cx, e.clientY - g.cy) < 6) return; g.moveu = true; if (g.t === 'texto') selecionar({ tipo: 'texto', id: o.id }); else if (g.t === 'legenda' && st.sel?.tipo !== 'legenda') selecionar({ tipo: 'legenda' }); }
  if (g.t === 'canto') { meu(o); soltarCena(o); escala(o, g.ini, Math.hypot(e.clientX - g.cn.cx, e.clientY - g.cn.cy) / g.cn.d); return tinta(); }
  if (!o || !g.ini) return; const dx = (e.clientX - g.cx) / caixa.k / W, dy = (e.clientY - g.cy) / caixa.k / H;
  if (g.t === 'legenda') { o.y = clamp(g.ini.y + dy, .08, .94); o.yManual = true; st.verZonas = true; return tinta(); }
  let x = g.ini.x + dx, y = g.ini.y + dy; const c = g.t === 'imagem' ? 0 : .5, v = Math.abs(x - c) < .014, hz = Math.abs(y - c) < .009; if (v) x = c; if (hz) y = c; st.guias = v || hz ? { v, h: hz } : null; if (g.t === 'texto') mexer(o); o.x = x; o.y = y; g.t === 'texto' ? tinta() : pedirDesenho(); });
const mexer = o => { meu(o); soltarCena(o); delete o.ad; o.lugarMeu = true; st.verZonas = true; }, tinta = () => { st.sobTinta = true; pedirTinta(); };
function selecionar(s) { ui.selecionar?.(s); }
const fim = e => { if (!dedos.delete(e.pointerId) || !g) return; if (dedos.size) return; const G = g; g = null; if (G.t === 'legenda') marcar(); if (st.guias || st.verZonas) { st.guias = null; st.verZonas = false; pedirTinta(); }
  if (G.moveu) { if (G.o) { commit(); ui.ajustou?.(); } return; } if (e.type !== 'pointerup') return;
  if (G.t === 'canto') return; if (G.t === 'texto') return selecionar({ tipo: 'texto', id: G.o.id }, true); if (G.t === 'legenda') return ui.tocouLegenda?.(G.h.g);
  if (document.body.classList.contains('digitando')) return ui.fechaTeclado?.(); if (st.sel?.tipo === 'texto' || st.sel?.tipo === 'legenda' || st.sel?.tipo === 'broll') return selecionar(null); st.tocando ? parar() : tocar(); };
palco.addEventListener('pointerup', fim); palco.addEventListener('pointercancel', fim);
$('soltarSel').onclick = () => selecionar(null);
new ResizeObserver(() => { if (!document.body.classList.contains('regulando')) encaixar(); }).observe(palco);
ui.encaixar = encaixar; ui.mediu = marcar; ui.regulando = crescer;
export { tela, caixa };
