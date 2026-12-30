// A prévia da foto: ocupa o espaço livre, cresce durante um ajuste e aproxima no texto com o teclado aberto. Uma seleção só, desenhada por cima.
import { st, W, H, ganchos, render, cobrir, enquadramento, posicionarFoto, encaixarFoto } from './motor.js';
import { ativo } from '../../posts-fundo.js'; import { alvoAmpliacao } from '../../posts-editorial-effects.js';
import { ui } from '../motor/ganchos.js'; import { guardar } from './projeto.js'; import { porTam, medida, linhasGuia, sel, recolocar } from './acoes.js'; import { $ } from '../ui/pecas.js';
const palco = $('palco'), molde = $('molde'), tela = $('tela'), moldura = $('moldura'), mira = $('mira'), ctx = tela.getContext('2d'), cl = (v, a, b) => Math.max(a, Math.min(b, v));
let caixa = { x: 0, y: 0, k: 1 }, regulando = null, foco = null, quadro = 0, original = false;

/* ---------- desenho: no máximo um por quadro da tela ---------- */
export function agora() { if (quadro) cancelAnimationFrame(quadro); quadro = 0; if (!st.img) return; if (original) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W(), H()); cobrir(ctx, st.img); return marcar(); } render(ctx); linhasGuia(ctx); marcar(); }
export const pedir = () => { if (!quadro) quadro = requestAnimationFrame(agora); };
ganchos.pedir = pedir; ganchos.agora = agora;
export const verOriginal = v => { original = v; document.body.classList.toggle('original', v); pedir(); };

/* ---------- onde a foto fica ---------- */
export const focar = v => { foco = v; encaixar(); };
function alvo() { const cw = palco.clientWidth, ch = palco.clientHeight, w = W(), h = H(); if (!cw || !ch) return null; const pr = palco.getBoundingClientRect();
  if (regulando) { const y0 = Math.max(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--faixa')) || 8, 8), y1 = regulando.getBoundingClientRect().top - 8, a = y1 - y0, k = Math.min(cw / w, a / h); return { k, x: (cw - w * k) / 2, y: y0 - pr.top + (a - h * k) / 2 }; }
  if (foco != null) { const pt = parseFloat(getComputedStyle(palco).paddingTop) || 0, util = ch - pt, k = Math.max(Math.min(cw / w, util / h), Math.min(cw / w, 1)); if (h * k <= util) return { k, x: (cw - w * k) / 2, y: pt + (util - h * k) / 2 }; return { k, x: (cw - w * k) / 2, y: cl(pt + util * .5 - foco * h * k, pt + util - h * k, pt) }; }
  const m = 8, k = Math.min((cw - 2 * m) / w, (ch - 2 * m) / h); return { k, x: (cw - w * k) / 2, y: (ch - h * k) / 2 }; }
export function encaixar() { const a = alvo(); if (!a) return; caixa = a; molde.style.width = W() * a.k + 'px'; molde.style.height = H() * a.k + 'px'; molde.style.transform = `translate(${a.x}px,${a.y}px)`; const s = st.formato === 'story'; molde.classList.toggle('story', s); marcar(); }
export function animar(f) { document.body.classList.add('anda'); f(); clearTimeout(animar.t); animar.t = setTimeout(() => { document.body.classList.remove('anda'); marcar(); }, 260); }
export function crescer(liga, trilho) { regulando = liga ? trilho : null; document.body.classList.toggle('regulando', !!liga); animar(encaixar); }

/* ---------- moldura ---------- */
const temLados = L => L.tipo === 'forma' && !['receita', 'mapaFacial', 'fantasma', 'anelTexto', 'discoFosco', 'ampliacaoSuperficie', 'pilula', 'painelAnalise'].includes(L.forma) && L.w != null;
const folga = L => { const b = L._box, m = 46 / caixa.k; return { x: b.x, y: b.y, w: Math.max(b.w, m), h: Math.max(b.h, m), rot: b.rot || 0 }; };
export function marcar() { const L = sel(), some = !L?._box || L.oculto || regulando || original || st.motion.preview || st.rapidoVideo, k = caixa.k; moldura.hidden = some || L.forma === 'mapaFacial'; $('soltarSel').hidden = !L || !!regulando || st.motion.preview || document.body.classList.contains('digitando');
  const a = !some && alvoAmpliacao(L); mira.hidden = !a; if (a) { mira.style.width = Math.max(26, a.w * k) + 'px'; mira.style.height = Math.max(26, a.h * k) + 'px'; mira.style.borderRadius = a.redondo ? '50%' : '6px'; mira.style.transform = `translate(${caixa.x + a.x * k}px,${caixa.y + a.y * k}px) translate(-50%,-50%)`; }
  if (moldura.hidden) return; const b = folga(L), w = b.w * k, h = b.h * k; moldura.classList.toggle('lados', temLados(L)); moldura.style.width = w + 'px'; moldura.style.height = h + 'px'; moldura.style.transform = `translate(${caixa.x + b.x * k - w / 2}px,${caixa.y + b.y * k - h / 2}px) rotate(${b.rot}deg)`; }

/* ---------- dedos ---------- */
const ponto = e => { const r = palco.getBoundingClientRect(); return { x: (e.clientX - r.left - caixa.x) / caixa.k, y: (e.clientY - r.top - caixa.y) / caixa.k }; };
const paraCaixa = (b, p) => { const a = -(b.rot || 0) * Math.PI / 180, x = p.x - b.x, y = p.y - b.y; return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) }; };
const dentro = (b, p, f = 0) => { const q = paraCaixa(b, p); return Math.abs(q.x) <= b.w / 2 + f && Math.abs(q.y) <= b.h / 2 + f; };
// Efeito que cobre a foto inteira não rouba o toque: escolhe-se em Camadas.
const cobreTudo = L => L.tipo === 'forma' && L.forma !== 'imagem' && (L._box.w * L._box.h > W() * H() * .5 || ['sombraArquitetonica', 'desfoqueDifuso', 'degrade', 'mapaFacial', 'fantasma'].includes(L.forma));
function achar(p) { const S = sel(), f = 13 / caixa.k; if (S?._box && !S.oculto && dentro(folga(S), p, f)) return S; const C = [...st.camadas].reverse().filter(L => L._box && !L.oculto && !cobreTudo(L)); return C.find(L => dentro(L._box, p)) || C.find(L => dentro(L._box, p, f)) || null; }
function alca(p) { const L = sel(); if (!L?._box || moldura.hidden) return null; const b = folga(L), q = paraCaixa(b, p), r = 24 / caixa.k, x = b.w / 2, y = b.h / 2; const a = alvoAmpliacao(L); if (a && Math.hypot(p.x - a.x, p.y - a.y) < Math.max(r, a.w / 2)) if (!dentro(L._box, p)) return { t: 'mira', a }; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (Math.hypot(q.x - i * x, q.y - j * y) < r) return { t: 'canto', d: Math.max(12, Math.hypot(p.x - b.x, p.y - b.y)) };
  if (temLados(L)) { if (Math.hypot(q.x - x, q.y) < r) return { t: 'lado', q }; if (Math.hypot(q.x, q.y - y) < r) return { t: 'pe', q }; } return null; }
const K = ['x', 'y', 'rot', 'tam', 'larg', 'w', 'h', 'mx', 'dy', 'escala', 'tamLegenda', 'escalaFantasma', 'origemX', 'origemY', 'painelX', 'painelY', 'tamPedido'], cop = L => { const o = {}; for (const k of K) o[k] = L[k]; if (L.bruto !== undefined) o.larg = Math.max(L.larg || .84, medida(L).w / W() * 1.01); return o; };   // aumentar e diminuir não troca as linhas de lugar
function escalar(L, i, f) { if (L.tipo === 'texto') { if (L.bruto !== undefined) porTam(L, i.tam * f, (i.larg || .84) * f); else L.tam = Math.max(8, i.tam * f); return; } if (L.tipo === 'molde') { L.escala = cl((i.escala || 1) * f, .2, 3); return; } if (L.forma === 'fantasma') { L.escalaFantasma = cl((i.escalaFantasma || 1) * f, .3, 3); return; } if (L.forma === 'receita') { L.tam = cl(i.tam * f, 10, 700); if (i.w) { L.w = i.w * f; L.h = i.h * f; } return; }
  if (L.forma === 'anelTexto') { L.w = Math.max(80, i.w * f); L.tamLegenda = Math.max(8, (i.tamLegenda || 54) * f); return; } if (L.w == null) return; L.w = Math.max(12, i.w * f); L.h = Math.max(L.forma === 'linha' ? 1 : 12, i.h * f); if (i.tamLegenda) L.tamLegenda = i.tamLegenda * f; }
const mover = (L, i, dx, dy) => { if (L.forma === 'mapaFacial') return; if (L.tipo === 'molde') { L.mx = (i.mx || 0) + dx; L.dy = (i.dy || 0) + dy; } else { L.x = i.x + dx; L.y = i.y + dy; if (L.forma === 'painelAnalise') { L.painelX = i.painelX; L.painelY = i.painelY; } if (L.tipo === 'texto') { L.lugarMeu = true; zonas(true); } } };
const zonas = v => document.body.classList.toggle('zonas', v && st.formato === 'story');
function guias(v, h) { $('guiaV').hidden = !v; $('guiaH').hidden = !h; }
// Enquanto a foto anda, a cor e o ambiente já prontos andam junto: não pisca de volta para a foto crua.
function pegarFoto() { st.rapido = true; st.retrato = null; if (!ativo(st.fundo)) return; try { const c = pegarFoto.c ||= document.createElement('canvas'); c.width = W(); c.height = H(); const cs = st.camadas; st.camadas = []; st.rapido = false; try { render(c.getContext('2d'), { tempo: null }); } finally { st.camadas = cs; st.rapido = true; } st.retrato = { c, E: enquadramento() }; } catch {} }
function soltarFoto() { st.rapido = false; st.retrato = null; encaixarFoto(); recolocar(); }
const dedos = new Map(); let g = null, seg = 0, capta = null;
export const captarToque = f => { capta = f; document.body.classList.toggle('captando', !!f); };   // tocar no objeto, marcar os cantos
palco.addEventListener('pointerdown', e => { if (e.target.closest('button') || document.body.classList.contains('regulando') || !st.img) return; e.preventDefault(); palco.setPointerCapture(e.pointerId); dedos.set(e.pointerId, e); const p = ponto(e); ui.pararPrevia?.();
  if (capta) { g = { t: 'capta', p, cx: e.clientX, cy: e.clientY }; return; }
  if (dedos.size === 1) { const a = alca(p), S = sel(); if (a) g = { ...a, L: S, i: cop(S), p, cx: e.clientX, cy: e.clientY }; else { const L = achar(p); g = L ? { t: 'camada', L, i: cop(L), p, cx: e.clientX, cy: e.clientY } : { t: S ? 'fora' : 'foto', p, cx: e.clientX, cy: e.clientY, E: enquadramento() }; } g.moveu = false; clearTimeout(seg); seg = setTimeout(() => { if (g && !g.moveu && dedos.size === 1 && (g.t === 'foto' || g.t === 'fora')) { g.t = 'original'; verOriginal(true); } }, 420); }
  else if (dedos.size === 2 && g) { clearTimeout(seg); if (g.t === 'original') verOriginal(false); const L = g.t === 'camada' ? g.L : sel(), [a, b] = [...dedos.values()].map(ponto); if (L && L !== sel()) ui.selecionar?.(L); g = { t: 'pinca', L, i: L && cop(L), d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, E: enquadramento(), fz: st.q.fz || 1, moveu: true }; if (!L) pegarFoto(); } });
palco.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId) || !g) return; dedos.set(e.pointerId, e); const p = ponto(e);
  if (g.t === 'pinca') { if (dedos.size < 2) return; const [a, b] = [...dedos.values()].map(ponto), f = Math.hypot(a.x - b.x, a.y - b.y) / g.d, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; if (g.L) { let r = ((Math.atan2(b.y - a.y, b.x - a.x) - g.a) * 180 / Math.PI + 540) % 360 - 180; escalar(g.L, g.i, f); mover(g.L, g.i, m.x - g.m.x, m.y - g.m.y); if (g.i.rot !== undefined) { let v = (g.i.rot || 0) + (Math.abs(r) > 7 ? r : 0); for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(v - s) < 4) v = s; g.L.rot = Math.round(v); } }
    else { st.q.fz = cl(g.fz * f, .3, 5); const E = enquadramento(), r = E.dw / g.E.dw; posicionarFoto(m.x - (g.m.x - g.E.x) * r, m.y - (g.m.y - g.E.y) * r, E); } return pedir(); }
  if (dedos.size !== 1 || g.t === 'original' || g.t === 'capta') return; if (!g.moveu) { if (Math.hypot(e.clientX - g.cx, e.clientY - g.cy) < 6) return; g.moveu = true; clearTimeout(seg); if (g.t === 'camada' && g.L !== sel()) ui.selecionar?.(g.L); if (g.t === 'foto') { if (!ui.podeFoto?.()) g.t = 'nada'; else pegarFoto(); } }
  let dx = p.x - g.p.x, dy = p.y - g.p.y; const L = g.L;
  if (g.t === 'camada') { const b = L._box, cx = (g.b0 ||= { x: b.x, y: b.y }).x + dx, cy = g.b0.y + dy, lim = 9 / caixa.k, v = Math.abs(cx - W() / 2) < lim, h = Math.abs(cy - H() / 2) < lim; if (v) dx += W() / 2 - cx; if (h) dy += H() / 2 - cy; guias(v, h); mover(L, g.i, dx, dy); }
  else if (g.t === 'canto') { escalar(L, g.i, Math.hypot(p.x - g.b.x, p.y - g.b.y) / g.d); } else if (g.t === 'mira') { L.origemX = g.a.x + dx; L.origemY = g.a.y + dy; } else if (g.t === 'lado' || g.t === 'pe') { const q = paraCaixa({ x: L.x, y: L.y, rot: L.rot || 0 }, p), q0 = g.q; if (g.t === 'lado') L.w = Math.max(16, g.i.w + 2 * (q.x - q0.x)); else L.h = Math.max(16, g.i.h + 2 * (q.y - q0.y)); }
  else if (g.t === 'foto') { const lim = 9 / caixa.k; let x = g.E.x + dx, y = g.E.y + dy; const c = (W() - g.E.dw) / 2, d = (H() - g.E.dh) / 2, v = Math.abs(x - c) < lim, h = Math.abs(y - d) < lim; if (v) x = c; if (h) y = d; guias(v, h); posicionarFoto(x, y, g.E); } else return; pedir(); });
const fim = e => { if (!dedos.delete(e.pointerId) || !g) return; if (dedos.size && g.t !== 'pinca') return; if (g.t === 'pinca' && dedos.size === 1) { /* o dedo que ficou não arrasta nada */ } clearTimeout(seg); const G = g; g = null; if (G.t === 'pinca') dedos.clear(); guias(false, false); zonas(false);
  if (G.t === 'original') return verOriginal(false); if (G.t === 'capta') { if (e.type === 'pointerup') capta?.(G.p); return; }
  if ((G.t === 'pinca' && !G.L) || (G.t === 'foto' && G.moveu)) soltarFoto(); if (G.moveu) { if (G.t === 'fora' || G.t === 'nada') return; guardar(); agora(); ui.ajustou?.(); return; } if (e.type !== 'pointerup') return;
  if (G.t === 'camada') return ui.selecionar?.(G.L, true); if (['canto', 'lado', 'pe', 'mira'].includes(G.t)) return; if (document.body.classList.contains('digitando')) return ui.fechaTeclado?.(); if (sel()) ui.selecionar?.(null); };
// O canto mede a partir do meio da caixa no começo do gesto.
palco.addEventListener('pointerdown', () => { if (g?.t === 'canto') { const b = g.L._box; g.b = { x: b.x, y: b.y }; } });
palco.addEventListener('pointerup', fim); palco.addEventListener('pointercancel', fim); $('soltarSel').onclick = () => ui.selecionar?.(null);
palco.addEventListener('wheel', e => { if (!st.img || !(e.ctrlKey || e.altKey)) return; e.preventDefault(); const p = ponto(e), E0 = enquadramento(); st.q.fz = cl((st.q.fz || 1) * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), .3, 5); const E = enquadramento(), r = E.dw / E0.dw; posicionarFoto(p.x - (p.x - E0.x) * r, p.y - (p.y - E0.y) * r, E); pedir(); clearTimeout(palco._w); palco._w = setTimeout(() => { encaixarFoto(); guardar(); pedir(); }, 350); }, { passive: false });
new ResizeObserver(() => { if (!document.body.classList.contains('regulando')) encaixar(); }).observe(palco);
// Pontos do objeto marcado pelos cantos, por cima da arte.
export function pontos(L) { const box = $('pontos'); box.replaceChildren(...L.map(p => { const i = document.createElement('i'); i.style.left = p.x / W() * 100 + '%'; i.style.top = p.y / H() * 100 + '%'; return i; })); }
