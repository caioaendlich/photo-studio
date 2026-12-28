// Composição: onde a palavra mora. Procura no quadro, em vez de uma posição fixa:
// atrás da pessoa só se cada letra continuar legível; na frente só fora do rosto; sempre dentro das áreas livres do Instagram.
import { ZONA, direcao } from './direcoes.js';
const W = 1080, H = 1920, med = document.createElement('canvas').getContext('2d');
export const G = { w: 54, h: 96 };   // grade do recorte usada nas contas
export function lerPessoa(mascaras) { // média de alguns instantes do take
  if (!mascaras.length) return null; const n = G.w * G.h, m = new Float32Array(n); for (const k of mascaras) for (let i = 0; i < n; i++) m[i] += k[i] / mascaras.length;
  let area = 0; const larg = [], cen = []; for (let y = 0; y < G.h; y++) { let s = 0, c = 0; for (let x = 0; x < G.w; x++) { const a = m[y * G.w + x]; if (a > .45) { s++; c += x; } } larg.push(s); cen.push(s ? c / s : 0); area += s; }
  if (area / n < .02) return null;
  let topo = larg.findIndex((s, y) => s >= 3 && larg[y + 1] >= 3); if (topo < 0) return null;
  // cabeça: do topo até o ombro abrir
  let lc = 0, fim = topo; for (let y = topo; y < Math.min(G.h, topo + 34); y++) { if (y - topo > 5 && larg[y] > lc * 1.55 && lc > 4) { fim = y; break; } lc = Math.max(lc, y - topo < 12 ? larg[y] : lc); fim = y; }
  const meio = cen[Math.min(G.h - 1, topo + Math.round((fim - topo) * .45))] + .5, e = W / G.w, raio = Math.max(80, lc * e / 2);
  let alto = 0; for (let x = 0; x < G.w; x++) alto += m[x] > .35 || m[G.w + x] > .35 ? 1 : 0;
  return { m, area: area / n, close: area / n > .62 || alto > 7 || lc > G.w * .62, topo: topo * e, queixo: fim * e, cx: meio * e, cy: (topo + (fim - topo) * .5) * e, raio, cabeca: [meio * e - raio, topo * e, meio * e + raio, fim * e] };
}
// a mesma leitura com o quadro descido: abre espaço acima da cabeça para a palavra
export function descer(a, D) { if (!D) return a; const n = Math.round(D / (H / G.h)), f = (v, c) => { const o = new Float32Array(v.length); for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) o[y * G.w + x] = y < n ? c ?? v[x] : v[(y - n) * G.w + x]; return o; }, p = a.p; return { ...a, luz: f(a.luz), p: p && { ...p, m: f(p.m, 0), topo: p.topo + D, queixo: p.queixo + D, cy: p.cy + D, cabeca: [p.cabeca[0], p.cabeca[1] + D, p.cabeca[2], p.cabeca[3] + D] } }; }
const cobre = (p, x0, y0, x1, y1) => { if (!p) return 0; const e = W / G.w; let s = 0, n = 0; for (let y = Math.max(0, Math.floor(y0 / e)); y < Math.min(G.h, Math.ceil(y1 / e)); y++) for (let x = Math.max(0, Math.floor(x0 / e)); x < Math.min(G.w, Math.ceil(x1 / e)); x++) { s += p.m[y * G.w + x] > .5 ? 1 : 0; n++; } return n ? s / n : 0; };
const cruza = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
export function medir(txt, d, esp = 0) { med.font = `${d.peso === 750 ? 700 : d.peso} 200px '${d.fonte}'`; try { med.letterSpacing = esp * 200 + 'px'; } catch {} const m = med.measureText(txt); return { w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, l: m.actualBoundingBoxLeft, a: m.actualBoundingBoxAscent }; }
function linhas(txt, d) { // quebra que deixa as linhas mais parecidas; palavra única nunca quebra
  const ps = txt.trim().split(/\s+/); if (ps.length < 2 || (txt.length <= 9 && d.id !== 'limpo')) return [txt.trim()]; if (d.id === 'arco') return [txt.trim()];
  const max = Math.min(3, ps.length, Math.ceil(txt.length / (d.id === 'limpo' ? 22 : 8.5))); let melhor = [txt.trim()], nota = Infinity;
  const tenta = (i, L) => { if (i === ps.length) { if (L.length !== max) return; const c = L.map(x => x.join(' ').length), v = Math.max(...c) - Math.min(...c); if (v < nota) { nota = v; melhor = L.map(x => x.join(' ')); } return; } tenta(i + 1, [...L.slice(0, -1), [...L.at(-1), ps[i]]]); if (L.length < max) tenta(i + 1, [...L, [ps[i]]]); };
  tenta(1, [[ps[0]]]); return melhor;
}
// quanto a imagem muda atrás de um texto pequeno: serve para escolher o trecho mais calmo
const agito = (luz, r) => { if (!luz) return 0; const e = W / G.w; let s = 0, q = 0, n = 0; for (let y = Math.floor(r[1] / e); y < Math.min(G.h, r[3] / e); y++) for (let x = Math.max(0, Math.floor(r[0] / e)); x < Math.min(G.w, r[2] / e); x++) { const v = Math.sqrt(luz[y * G.w + x]); s += v; q += v * v; n++; } return n ? Math.sqrt(Math.max(0, q / n - (s / n) ** 2)) : 0; };
export function compor(mo, dirId, p, luz) {
  const d = direcao(dirId), txt = d.alta ? mo.titulo.toLocaleUpperCase('pt-BR') : mo.titulo, out = { d, blocos: [], plano: 'frente', p };
  const cheia = (ZONA.x1 - ZONA.x0) * d.cheia * (mo.escala || 1), cab = p?.cabeca; let tit = null;
  if (txt.trim()) {
    const L = linhas(txt, d), ms = L.map(txt => ({ txt, ...medir(txt, d) })), junto = d.id === 'limpo' || d.id === 'foco' || d.id === 'arco';
    const comum = Math.min(cheia / Math.max(...ms.map(m => m.w)), d.id === 'limpo' ? .56 : 9), vao = d.id === 'limpo' ? 16 : 24;
    const montar = (est, k = 1) => { let y = 0; const ls = ms.map(m => { let sx = (junto ? comum : cheia / m.w) * k; const teto = 430 / (m.h * est); sx = Math.min(sx, Math.max(teto, .35)); const b = { txt: m.txt, sx, sy: sx * est, w: m.w * sx, h: m.h * sx * est, y }; y += b.h + vao; return b; }); return { ls, h: y - vao, w: Math.max(...ls.map(b => b.w)) }; };
    const planos = mo.plano === 'tras' ? ['tras'] : mo.plano === 'frente' ? ['frente'] : d.plano === 'tras' && p ? ['tras', 'frente'] : ['frente'];
    let melhor = null;
    if (p?.close && mo.plano !== 'tras') { // rosto ou pele em primeiro plano: texto pequeno, numa linha, no trecho mais calmo de baixo
      const m = medir(txt, d), s = Math.min(96 / m.h, 800 / m.w) * (mo.escala || 1), blk = { ls: [{ txt, sx: s, sy: s, w: m.w * s, h: m.h * s, y: 0 }], w: m.w * s, h: m.h * s }; let v = 9; for (let y = 1130; y < 1500; y += 30) { const q = agito(luz, [W / 2 - blk.w / 2, y, W / 2 + blk.w / 2, y + blk.h]) - y / 5200; if (q < v) { v = q; melhor = { blk, y, plano: 'frente', cx: Math.min(W / 2, ZONA.botoesX - 14 - blk.w / 2), n: 9 }; } } }
    const avalia = (blk, y, plano, cx) => {
      const cx0 = cx - blk.w / 2, cx1 = cx + blk.w / 2; let n = 0, vis = 1, tot = 0, q = 0;
      if (y < ZONA.y0 + 6 || y + blk.h > ZONA.y1 - 6) return null;
      if (y + blk.h > ZONA.botoesY && cx1 > ZONA.botoesX) n -= 3;
      for (const b of blk.ls) { const N = b.txt.length, lw = b.w / N; for (let i = 0; i < N; i++) { if (b.txt[i] === ' ') continue; const x0 = cx - b.w / 2 + i * lw, c = cobre(p, x0, y + b.y, x0 + lw, y + b.y + b.h); vis = Math.min(vis, 1 - c); tot += c; q++; if (plano === 'tras' && cobre(p, x0 + lw * .15, y + b.y + b.h * .74, x0 + lw * .85, y + b.y + b.h) > .6) n -= .8; } } tot /= Math.max(1, q);
      if (plano === 'tras') { if (vis < .66) return null; n += 2.2 + Math.min(tot, .09) * 15 - Math.max(0, tot - .12) * 20; if (tot < .012) n -= .5; }
      else { const c = cab ? cruza([cx0, y, cx1, y + blk.h], cab) / ((cab[2] - cab[0]) * (cab[3] - cab[1])) : 0; if (c > .02) return null; n += .4; if (p && y > p.queixo) n += .5; if (!p) n += 1 - Math.abs((y + blk.h / 2) / H - .36) * 1.6; }
      n += blk.h / 330 + blk.w / 1900 - (p && y > p.queixo ? 0 : Math.abs(y - 300) / 1500); return n; };
    if (melhor) ; else if (d.plano === 'topo') { const b = montar(1), y = Math.max(ZONA.y0 + 14, Math.min(cab ? cab[1] - b.h - 74 : 420, 620)); melhor = { blk: b, y, plano: 'frente', cx: W / 2, n: 1 }; }
    else for (const est of d.estica > 1 ? [d.estica, (d.estica + 1) / 2, 1] : [1]) for (const k of [1, .84, .68]) { const blk = montar(est, k); for (const plano of planos) for (let y = ZONA.y0 + 10; y < ZONA.y1 - blk.h; y += 26) { let n = avalia(blk, y, plano, W / 2); if (n === null) continue; n -= (1 - k) * 2.2; if (!melhor || n > melhor.n) melhor = { blk, y, plano, cx: W / 2, n }; } }
    if (!melhor) { const blk = montar(1, .7); melhor = { blk, y: ZONA.y1 - blk.h - 190, plano: 'frente', cx: W / 2, n: 0 }; }
    let { blk, y, plano, cx } = melhor; if (mo.x !== undefined) { cx = mo.x * W; y = mo.y * H - blk.h / 2; }
    cx = Math.min(ZONA.x1 - blk.w / 2, Math.max(ZONA.x0 + blk.w / 2, cx)); y = Math.min(ZONA.y1 - blk.h, Math.max(ZONA.y0, y));
    tit = { x: cx - blk.w / 2, y, w: blk.w, h: blk.h, ls: blk.ls, cx, cor: '#f6f4ef' }; out.titulo = tit; out.plano = plano;
  }
  if (mo.apoio?.trim()) { // linha de apoio: sempre na frente, perto do título quando há espaço, nunca no rosto
    const fa = { fonte: 'General Sans', peso: 500 }, m = medir(mo.apoio, fa), t0 = 37, maxW = 790, uma = m.w * t0 / 200 <= maxW, ps = mo.apoio.trim().split(/\s+/); let L = [mo.apoio.trim()];
    if (!uma) { L = ['']; for (const w of ps) { const c = (L.at(-1) + ' ' + w).trim(); if (medir(c, fa).w * t0 / 200 > maxW) L.push(w); else L[L.length - 1] = c; } L = L.slice(0, 4); }
    const h = L.length * t0 * 1.34, w = Math.max(...L.map(l => medir(l, fa).w * t0 / 200)); const cands = []; if (tit) { cands.push(tit.y + tit.h + 30); if (tit.y - h - 26 > ZONA.y0) cands.push(tit.y - h - 26); } for (let y = 1610 - h; y > 700; y -= 45) cands.push(y); 
const livre = y => { const r = [W / 2 - w / 2, y, W / 2 + w / 2, y + h]; return y > ZONA.y0 && y + h < ZONA.y1 - 10 && (!cab || cruza(r, [cab[0] - 20, cab[1], cab[2] + 20, cab[3]]) < 1) && (!tit || cruza(r, [tit.x, tit.y - 10, tit.x + tit.w, tit.y + tit.h + 10]) < 1); };
    const nota = (y, i) => agito(luz, [W / 2 - w / 2, y, W / 2 + w / 2, y + h]) * 2.4 + Math.abs(y - 1500) / 2600 - (tit && i < 2 ? .42 : 0); let y = cands.map((y, i) => [y, livre(y) ? nota(y, i) : 99]).sort((a, b) => a[1] - b[1]).find(c => c[1] < 99)?.[0] ?? 1560;
    out.apoio = { L, y, h, w, tam: t0, cx: W / 2, cor: '#f6f4ef' };
  }
  return out;
}
// Altura da legenda da fala: o peito quando está livre, senão mais baixo. Vale para o trecho inteiro, para não ficar pulando.
export function alturaLegenda(p, comp) { const c = [.565, .60, .64, .69, .74, .79, .82]; for (const k of c) { const y = k * H; if (p && y < p.queixo + 60) continue; if (comp?.titulo && comp.plano === 'frente' && y > comp.titulo.y - 60 && y < comp.titulo.y + comp.titulo.h + 70) continue; if (comp?.apoio && y > comp.apoio.y - 60 && y < comp.apoio.y + comp.apoio.h + 60) continue; return k; } return .82; }
