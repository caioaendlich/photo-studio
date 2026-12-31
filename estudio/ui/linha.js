// Linha do tempo. Um desenho só, da parte visível: rolar e cortar não criam nem apagam elementos da página.
import * as PD from '../../video-padrao.js';
import { P, M, st, clamp, layout, total, ehAD, selObj, fmtT } from '../motor/estado.js';
import { irPara, raspar, parar } from '../motor/som.js'; import { rotulosAD } from '../motor/midia.js';
import { ui } from '../motor/ganchos.js'; import { commit } from '../projeto.js'; import { grupos, faltasNaLinha } from '../legenda.js';
import { meu } from '../acoes.js'; import { soltarCena } from '../motor/roteiro.js'; import { $ } from './pecas.js';

const cv = $('linhaTela'), g = cv.getContext('2d'); let pps = 46, larg = 0, alt = 0, fina = false, faixas = [], pend = 0;
export const pequena = v => { if (fina === v) return; fina = v; desenhar(); };
// Miniaturas numa folha só, já recortadas no tamanho em que aparecem. Desenhar daqui não custa nada; abrir uma imagem por quadro engasgava a rolagem.
const CW = 60, CH = 96, COL = 24, lugar = new WeakMap(); let folha = null, vaga = COL;
function figura(th) {
  const l = lugar.get(th); if (l) return l.ok ? l : null; if (vaga === COL) { folha = document.createElement('canvas'); folha.width = CW * COL; folha.height = CH; vaga = 0; }
  const n = { c: folha, x: vaga++ * CW, ok: false }, i = new Image(); lugar.set(th, n); i.onload = () => { const q = Math.max(CW / i.naturalWidth, CH / i.naturalHeight), sw = CW / q, sh = CH / q; n.c.getContext('2d').drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) / 2, sw, sh, n.x, 0, CW, CH); n.ok = true; pedir(); }; i.src = th.src; return null;
}
export const pedir = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; desenhar(); }); };
const X = t => larg / 2 + (t - st.t) * pps, T = x => st.t + (x - larg / 2) / pps;
const caixa = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, Math.max(1, w), h, r); else g.rect(x, y, w, h); };
function montar() { // só as faixas que existem
  const F = []; let y = fina ? 3 : 5; if (!fina) { if (P.textos.some(t => t.ate > 0)) { F.push({ t: 'texto', y, h: 15 }); y += 18; } if (P.palavras.length && !P.leg.fora || P.semTexto?.length) { F.push({ t: 'legenda', y, h: 15 }); y += 18; } if (P.camadas?.length) { F.push({ t: 'broll', y, h: 20 }); y += 23; } }
  F.push({ t: 'clipe', y, h: fina ? 30 : 48 }); y += (fina ? 30 : 48) + 3; if (!fina && P.musica) { F.push({ t: 'musica', y, h: 16 }); y += 19; } return { F, h: y + 1 };
}
export function desenhar() {
  const cx = $('linha').clientWidth; if (!cx) return; const { F, h } = montar(), D = Math.min(2, devicePixelRatio || 1); faixas = F;
  if (cx !== larg || h !== alt || cv.width !== Math.round(cx * D)) { larg = cx; alt = h; cv.width = Math.round(cx * D); cv.height = Math.round(h * D); cv.style.height = h + 'px'; }
  g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, larg, alt); const a = T(-40), b = T(larg + 40), s = st.sel; g.textBaseline = 'middle'; g.font = '500 10.5px Figtree,system-ui';
  for (const f of F) {
    if (f.t === 'clipe') { const L = layout(); for (const l of L) { if (l.ini + l.d < a || l.ini > b) continue; const x = X(l.ini) + .75, w = l.d * pps - 1.5, m = M[l.c.media], on = s?.tipo === 'clipe' && s.id === l.c.id;
        g.save(); caixa(x, f.y, w, f.h, 8); g.fillStyle = '#2b2d33'; g.fill(); g.clip(); const lw = f.h * .62; if (ehAD(l.c)) { for (const [i, id] of [l.c.media, l.c.depois].entries()) { const im = M[id]?.img; if (im) { const q = Math.max(w / 2 / im.naturalWidth, f.h / im.naturalHeight); g.save(); g.beginPath(); g.rect(x + i * w / 2, f.y, w / 2, f.h); g.clip(); g.drawImage(im, x + i * w / 2 + (w / 2 - im.naturalWidth * q) / 2, f.y + (f.h - im.naturalHeight * q) / 2, im.naturalWidth * q, im.naturalHeight * q); g.restore(); } } }
        else if (m?.thumbs?.length) { for (let px = Math.max(x, x + Math.floor((-60 - x) / lw) * lw); px < Math.min(x + w, larg + 60); px += lw) { const tt = l.c.ini + (px - x + lw / 2) / pps * l.c.vel; let best = m.thumbs[0]; for (const th of m.thumbs) if (Math.abs(th.t - tt) < Math.abs(best.t - tt)) best = th; const im = figura(best); if (im) g.drawImage(im.c, im.x, 0, CW, CH, px, f.y, lw + .5, f.h); } }
        for (const z of l.c.enfases || []) { const zx = X(l.ini + (z.ini - l.c.ini) / l.c.vel); g.fillStyle = '#ffffffcc'; g.fillRect(zx, f.y + f.h - 3, (z.fim - z.ini) / l.c.vel * pps, 3); }
        if (w > 44 && !fina) { const tx = (l.c.vel !== 1 ? l.c.vel.toFixed(2).replace(/0$/, '').replace('.', ',') + 'x ' : '') + (l.c.vol <= 0 && !ehAD(l.c) ? 'mudo' : ''); if (tx) { g.fillStyle = '#000a'; g.fillRect(x, f.y + f.h - 14, g.measureText(tx).width + 10, 14); g.fillStyle = '#fff'; g.fillText(tx, x + 5, f.y + f.h - 7); } } g.restore();
        if (l.ov) { g.fillStyle = '#ffffff40'; g.fillRect(X(l.ini + l.d - l.ov), f.y, l.ov * pps, f.h); } if (on) alca(x, f.y, w, f.h); } }
    else if (f.t === 'texto') for (const t of P.textos) { if (t.ate < a || t.de > b || t.ate <= 0) continue; barra(f, X(t.de), (t.ate - t.de) * pps, t.kw ? '#5b5f86' : '#6d74b8', t.texto, s?.tipo === 'texto' && s.id === t.id); }
    else if (f.t === 'legenda') { if (!P.leg.fora) for (const q of grupos()) { if (q.ate < a || q.de > b) continue; barra(f, X(q.de), (q.ate - q.de) * pps, '#3d434c', q.ps.map(w => w.w).join(' '), s?.tipo === 'legenda' && st.t >= q.de && st.t < q.ate, true); } for (const q of faltasNaLinha()) barra(f, X(q.de), (q.ate - q.de) * pps, '#8a5a47', 'ouvir', false); }
    else if (f.t === 'broll') for (const c of P.camadas) { if (c.ate < a || c.de > b) continue; barra(f, X(c.de), (c.ate - c.de) * pps, '#3f7480', 'B-roll', s?.tipo === 'broll' && s.id === c.id); }
    else if (f.t === 'musica') barra(f, X(P.musica.de), P.musica.dur * pps, '#4c6b52', M[P.musica.media]?.nome || 'Música', s?.tipo === 'musica'); }
  if (P.ritmo?.ativo && !fina) { const f = F.find(f => f.t === 'clipe'); g.fillStyle = '#ffffffb0'; for (const e of P.ritmo.eventos) if (e.t > a && e.t < b) { g.beginPath(); g.arc(X(e.t), f.y + f.h - 6, 2.2, 0, 7); g.fill(); } }
  if (PD.padrao(P).gancho.ativo && P.clipes.length && !ehAD(P.clipes[0])) { const f = F.find(f => f.t === 'clipe'), x0 = X(0), x1 = X(PD.fimGancho(P, layout())); if (x1 > 0) { g.fillStyle = '#ffffffd0'; g.beginPath(); g.moveTo(x0, f.y + f.h); g.lineTo(x1, f.y + f.h); g.lineTo(x1, f.y + f.h * .68); g.closePath(); g.fill(); } }
  g.fillStyle = '#0008'; g.fillRect(larg / 2 - 2, 0, 4, alt); g.fillStyle = '#fff'; caixa(larg / 2 - 1, 0, 2, alt, 1); g.fill();
}
function barra(f, x, w, cor, txt, on, claro) { x += .5; w = Math.max(3, w - 1); g.save(); caixa(x, f.y, w, f.h, 5); g.fillStyle = cor; g.fill(); if (w > 16) { g.clip(); g.fillStyle = claro ? '#dfe3ea' : '#fff'; g.fillText(txt, Math.max(x + 6, 6), f.y + f.h / 2 + .5); } g.restore(); if (on) alca(x, f.y, w, f.h, true); }
function alca(x, y, w, h, leve) { g.strokeStyle = '#fff'; g.lineWidth = 2; caixa(x, y, w, h, leve ? 5 : 8); g.stroke(); if (st.sel?.tipo === 'legenda') return; g.fillStyle = '#fff'; const lw = leve ? 6 : 11; for (const px of [x - (leve ? 3 : 1), x + w - lw + (leve ? 3 : 1)]) { caixa(px, y, lw, h, 4); g.fill(); g.fillStyle = '#333'; g.fillRect(px + lw / 2 - .75, y + h * .3, 1.5, h * .4); g.fillStyle = '#fff'; } }

/* ---------- toques ---------- */
const faixaEm = y => faixas.find(f => y >= f.y - 2 && y <= f.y + f.h + 2) || faixas.reduce((m, f) => Math.abs(y - f.y - f.h / 2) < Math.abs(y - m.y - m.h / 2) ? f : m, faixas[0]);
function achar(x, y) { const f = faixaEm(y), t = T(x), fg = 5 / pps; if (f.t === 'clipe') { const l = layout().find(l => t >= l.ini && t < l.ini + l.d); return l && { tipo: 'clipe', id: l.c.id }; } if (f.t === 'texto') { const o = P.textos.filter(o => t >= o.de - fg && t <= o.ate + fg); const q = o.find(o => o.id === st.sel?.id) || o.at(-1); return q && { tipo: 'texto', id: q.id }; } if (f.t === 'broll') { const o = P.camadas.find(o => t >= o.de - fg && t <= o.ate + fg); return o && { tipo: 'broll', id: o.id }; } if (f.t === 'musica') return t >= P.musica.de && t <= P.musica.de + P.musica.dur ? { tipo: 'musica' } : null; if (f.t === 'legenda') return { tipo: 'legenda' }; }
function limites() { const s = st.sel, o = s?.tipo === 'musica' ? P.musica : selObj(); if (!o) return null; if (s.tipo === 'clipe') { const l = layout().find(l => l.c === o); return l && { o, a: l.ini, b: l.ini + l.d, f: 'clipe' }; } if (s.tipo === 'musica') return { o, a: o.de, b: o.de + o.dur, f: 'musica' }; return { o, a: o.de, b: o.ate, f: s.tipo }; }
// Um dedo rola, dois aproximam. O primeiro dedo sempre começa do zero: se o iPhone perder o aviso de que um dedo saiu
// (acontece com o app ocupado), a linha não fica achando que ainda há dois dedos na tela, que era o que a travava.
const ds = new Map(), MAX = 180; let q = null, vel = 0, inercia = 0, pinca = null, quer = 0, passo = 0;
const parada = () => { cancelAnimationFrame(inercia); inercia = 0; }, ir = t => { quer = t; if (!passo) passo = requestAnimationFrame(() => { passo = 0; raspar(quer); }); };
const zera = () => { ds.clear(); pinca = null; if (q) { q = null; st.arrastando = false; } };
addEventListener('blur', zera); document.addEventListener('visibilitychange', zera);
cv.addEventListener('pointerdown', e => { e.preventDefault(); if (e.isPrimary) zera(); try { cv.setPointerCapture(e.pointerId); } catch {} parada(); ds.set(e.pointerId, e.clientX); if (st.tocando) parar(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (ds.size === 2) { const [a, b] = [...ds.values()]; pinca = { d: Math.abs(a - b) || 1, pps }; q = null; st.arrastando = false; return; } const f = faixaEm(y), L = limites(); let modo = 'rolar', firme = false;
  if (L && L.f === f?.t) { const xa = X(L.a), xb = X(L.b), curto = Math.max(0, 30 - (xb - xa)) / 2; if (x > xa - 20 - curto && x < xa + 15 - curto) { modo = 'ini'; firme = x > xa - 9 - curto; } else if (x < xb + 20 + curto && x > xb - 15 + curto) { modo = 'fim'; firme = x < xb + 9 + curto; } else if (x > xa && x < xb && L.f !== 'clipe') { modo = 'mover'; firme = true; } }
  q = { x: e.clientX, x0: x, y0: y, t: st.t, modo, firme, L, ult: e.clientX, tu: performance.now(), t0: performance.now(), moveu: false, ini: L && JSON.parse(JSON.stringify(L.o)) }; vel = 0; });
cv.addEventListener('pointermove', e => { if (!ds.has(e.pointerId)) return; ds.set(e.pointerId, e.clientX); if (pinca && ds.size === 2) { const [a, b] = [...ds.values()]; pps = clamp(pinca.pps * Math.abs(a - b) / pinca.d, 8, MAX); return pedir(); } if (!q) return;
  if (!q.moveu) { if (Math.abs(e.clientX - q.x) < 5) return; const ag = performance.now(); q.moveu = true;
    // Aparar é gesto de quem pousa o dedo na alça e puxa. Arrasto que já chega correndo é para rolar, mesmo que comece em cima dela.
    if (q.modo !== 'rolar' && ag - q.t0 < (q.firme ? 60 : 150)) q.modo = 'rolar'; q.x = e.clientX; q.ult = e.clientX; q.tu = ag; if (q.modo === 'ini' || q.modo === 'fim') st.arrastando = true; return; }
  const d = e.clientX - q.x; if (q.modo === 'rolar') { const ag = performance.now(), v = (e.clientX - q.ult) / Math.max(1, ag - q.tu); vel = vel * .6 + v * .4; q.ult = e.clientX; q.tu = ag; return ir(clamp(q.t - d / pps, 0, total())); } aparar(d / pps); });
function aparar(dt) { const { L, ini, modo } = q, o = L.o, f = L.f;
  if (f === 'clipe') { const md = ehAD(o) ? 12 : M[o.media]?.dur || o.fim, dv = dt * o.vel; if (ehAD(o)) { o.fim = clamp(modo === 'fim' ? ini.fim + dv : ini.fim - dv, 1, 12); rotulosAD(o, false); } else if (modo === 'ini') o.ini = clamp(ini.ini + dv, 0, o.fim - .15 * o.vel); else o.fim = clamp(ini.fim + dv, o.ini + .15 * o.vel, md); const l = layout().find(l => l.c === o); return ir(modo === 'ini' ? l.ini + .001 : l.ini + l.d - .02); }
  if (f === 'musica') { const md = M[o.media]?.dur || o.dur; if (modo === 'mover') o.de = Math.max(0, ini.de + dt); else if (modo === 'ini') { const k = clamp(dt, -Math.min(ini.ini, ini.de), ini.dur - .5); o.de = ini.de + k; o.ini = ini.ini + k; o.dur = ini.dur - k; } else o.dur = clamp(ini.dur + dt, .5, md - o.ini); return pedir(); }
  const T1 = total(); if (f === 'texto') { meu(o); soltarCena(o); delete o.ad; delete o.respiro; } if (modo === 'mover') { const d = ini.ate - ini.de; o.de = clamp(ini.de + dt, 0, Math.max(0, T1 - .2)); o.ate = o.de + d; }
  else if (f === 'broll') { const md = M[o.media]?.dur || 60, v = o.vel || 1; if (modo === 'ini') { const k = clamp(dt, -Math.min(ini.ini / v, ini.de), ini.ate - ini.de - .2); o.de = ini.de + k; o.ini = ini.ini + k * v; } else o.ate = clamp(ini.ate + dt, o.de + .2, Math.min(T1, o.de + (md - o.ini) / v)); }
  else if (modo === 'ini') o.de = clamp(ini.de + dt, 0, o.ate - .2); else o.ate = clamp(ini.ate + dt, o.de + .2, T1);
  if (modo === 'mover') pedir(); else ir(clamp(modo === 'ini' ? o.de + .01 : o.ate - .03, 0, T1)); }
const fim = e => { if (!ds.delete(e.pointerId)) return; if (pinca) { if (!ds.size) pinca = null; return; } const Q = q; q = null; if (!Q) return; st.arrastando = false;
  if (Q.moveu) { if (Q.modo !== 'rolar') { commit(); ui.tudo?.(); return irPara(clamp(st.t, 0, total())); } if (Math.abs(vel) > .2 && performance.now() - Q.tu < 70) { let v = clamp(vel, -9, 9), ant = performance.now(); const anda = ag => { const dt = clamp(ag - ant, 1, 40); ant = ag; v *= Math.pow(.9972, dt); const t = clamp(st.t - v * dt / pps, 0, total()); if (Math.abs(v) > .02 && t > 0 && t < total()) { raspar(t); inercia = requestAnimationFrame(anda); } else { inercia = 0; irPara(t); } }; inercia = requestAnimationFrame(anda); } return; }
  if (e.type !== 'pointerup') return; const a = achar(Q.x0, Q.y0), t = clamp(T(Q.x0), 0, total()); if (!a) { ui.selecionar?.(null); return ir(t); }
  if (a.tipo === 'legenda') { irPara(t); return ui.tocouLegenda?.(); } if (a.tipo === 'texto' || a.tipo === 'broll') { const o = (a.tipo === 'texto' ? P.textos : P.camadas).find(o => o.id === a.id); if (st.t < o.de || st.t >= o.ate) irPara(clamp(t, o.de + .02, o.ate - .05)); return ui.selecionar?.(a); } irPara(t); const igual = st.sel?.tipo === 'clipe' && st.sel.id === a.id; ui.selecionar?.(igual ? null : a); };
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, fim);
cv.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) { pps = clamp(pps * (1 - e.deltaY * .01), 8, MAX); return pedir(); } irPara(clamp(st.t + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / pps, 0, total())); }, { passive: false });
export function ciclarZoom() { const n = [24, 46, 92, 170], i = n.findIndex(v => v > pps * 1.05); pps = i < 0 ? n[0] : n[i]; pedir(); }
new ResizeObserver(pedir).observe($('linha')); ui.linha = pedir; ui.linhaEm = desenhar;
let hora = ''; export const relogio = () => { const h = `<b>${fmtT(st.t)}</b> / ${fmtT(total())}`; if (h !== hora) $('relogio').innerHTML = hora = h; }; ui.tempo = () => { relogio(); if (!st.tocando && !st.raspando) pedir(); };
$('relogio').onclick = () => { parada(); parar(); irPara(0); };
