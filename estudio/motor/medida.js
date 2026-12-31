// Mede cada vídeo uma vez: quanto o rosto está claro, onde ele está, e que cor tem o branco da sala.
// A cor nova e a "Luz no rosto" partem desta medida, então o mesmo botão serve num rosto escuro e num já iluminado.
import { M, P, V, clamp, ehAD } from './estado.js'; import { abrirVideo, seekV } from './midia.js'; import { seg, segmentador, mascaraDe, rosto, detectorRosto, corDePele } from './recorte.js'; import { reg } from './ganchos.js';
const feitas = new Map();   // id da mídia → promessa
export const jaMedida = c => c?.medida || M[c?.media]?.medida || null;
export function medir(m) { if (m.medida) return Promise.resolve(m.medida); if (!feitas.has(m.id)) feitas.set(m.id, fazer(m).catch(e => { feitas.delete(m.id); reg('medida da luz falhou: ' + e.message); return null; })); return feitas.get(m.id); }
async function fazer(m) {
  const t0 = performance.now(); if (!m?.url || m.audio) return null; if (!seg) await segmentador().catch(() => null); if (!rosto) await detectorRosto().catch(() => null);
  const usados = P.clipes.concat(P.brolls || []).filter(c => c.media === m.id && c.fim > c.ini), a = usados.length ? Math.min(...usados.map(c => c.ini)) : 0, z = usados.length ? Math.max(...usados.map(c => c.fim)) : m.dur || 1;
  // O quadro que já está aberto na prévia responde na hora. Só quando não há rosto nele é que vale buscar outros.
  const aberto = Object.entries(V).find(([id, x]) => x._m === m.id && x.readyState >= 2 && x.videoWidth)?.[1];
  let v; for (const rapido of aberto ? [true, false] : [false]) try { v = rapido ? aberto : await abrirVideo(m.prox || m.url, m.nome); const vw = v.videoWidth, vh = v.videoHeight; if (!vw) return null; const k = 448 / Math.max(vw, vh), w = Math.round(vw * k), h = Math.round(vh * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }), mk = document.createElement('canvas'); mk.width = w; mk.height = h; const mg = mk.getContext('2d', { willReadFrequently: true }), L = [];
    for (const f of rapido ? [0] : [.12, .38, .62, .86]) { if (!rapido) await seekV(v, a + (z - a) * f); g.drawImage(v, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, r = seg ? mascaraDe(cv, w, h, true) : null; let al = null; if (r) { mg.clearRect(0, 0, w, h); mg.drawImage(r, 0, 0, w, h); al = mg.getImageData(0, 0, w, h).data; }
      const cx = acharRosto(cv, al, w, h); if (rapido && !cx) break; L.push(ler(d, al, w, h, cx)); }
    if (!L.length) continue;
    const med = f => { const x = L.map(f).filter(x => x != null).sort((p, q) => p - q); return x.length ? x[x.length >> 1] : null; };
    m.medida = { cena: +med(q => q.cena).toFixed(3), w: [0, 1, 2].map(i => +(med(q => q.branco?.[i]) ?? 1).toFixed(3)), rosto: med(q => q.rosto), x: med(q => q.x), y: med(q => q.y), pe: med(q => q.pe) }; for (const q of ['rosto', 'x', 'y', 'pe']) if (m.medida[q] != null) m.medida[q] = +m.medida[q].toFixed(3);
    reg('medida da luz: rosto ' + m.medida.rosto + ', cena ' + m.medida.cena + ', branco ' + m.medida.w.join('/') + ' em ' + Math.round(performance.now() - t0) + ' ms'); return m.medida;
  } finally { if (v && v !== aberto) { v.remove(); v.removeAttribute('src'); v.load(); } }
}
const rc = document.createElement('canvas');
function acharRosto(cv, al, w, h) { // quadro inteiro, depois a região da cabeça ampliada: de corpo inteiro o rosto é pequeno demais para o detector
  if (!rosto) return null; const tenta = (x, y, lw, lh) => { rc.width = 384; rc.height = Math.round(384 * lh * h / (lw * w)); rc.getContext('2d').drawImage(cv, x * w, y * h, lw * w, lh * h, 0, 0, rc.width, rc.height); const F = rosto.detect(rc).faceLandmarks || []; let m = null; for (const p of F) { const X = p.map(q => x + q.x * lw), Y = p.map(q => y + q.y * lh), b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; if (!m || b[2] - b[0] > m[2] - m[0]) m = b; } return m; };
  try { const r = tenta(0, 0, 1, 1); if (r || !al) return r; for (let j = 0; j < h; j++) { let s = 0, n = 0; for (let i = 0; i < w; i++) if (al[(j * w + i) * 4 + 3] > 140) { s += i; n++; } if (n > w * .03) { const lw = .5, lh = Math.min(1, lw * w / h * 1.2); return tenta(clamp(s / n / w - lw / 2, 0, 1 - lw), clamp(j / h - .04, 0, 1 - lh), lw, lh); } } } catch {} return null;
}
function ler(d, al, w, h, cx) {
  let s = 0, n = 0, R = 0, G = 0, B = 0, nb = 0, fr = 0, nf = 0, topo = -1, base = -1, tx = 0, nt = 0;
  for (let j = 0; j < h; j += 2) { let nl = 0; for (let i = 0; i < w; i += 2) { const p = (j * w + i) * 4, r = d[p], g = d[p + 1], b = d[p + 2], y = (.2126 * r + .7152 * g + .0722 * b) / 255, pes = al ? al[p + 3] > 140 : false; s += y; n++; if (pes) { nl++; if (topo < 0 || j < topo + h * .1) { tx += i; nt++; } }
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (!pes && y > .38 && y < .93 && mx - mn < mx * .34) { const q = y * y; R += r * q; G += g * q; B += b * q; nb += q; }
      if (cx && i > (cx[0] * .75 + cx[2] * .25) * w && i < (cx[0] * .25 + cx[2] * .75) * w && j > (cx[1] * .85 + cx[3] * .15) * h && j < (cx[1] * .3 + cx[3] * .7) * h && y > .06) { fr += y; nf++; } }
    if (nl > w * .015) { if (topo < 0) topo = j; base = j; } }
  if (!cx && al && topo >= 0) { let q = 0, m = 0; for (let j = topo; j < Math.min(h, topo + h * .22); j++) for (let i = 0; i < w; i += 2) { const p = (j * w + i) * 4; if (al[p + 3] > 140 && corDePele(d[p], d[p + 1], d[p + 2])) { q += (.2126 * d[p] + .7152 * d[p + 1] + .0722 * d[p + 2]) / 255; m++; } } if (m > 30) { fr = q; nf = m; } }
  const cor = nb > n * .02 ? [R / nb, G / nb, B / nb] : null, media = cor && (.2126 * cor[0] + .7152 * cor[1] + .0722 * cor[2]);
  return { cena: s / n, branco: cor && cor.map(x => x / media), rosto: nf ? fr / nf : null, x: cx ? (cx[0] + cx[2]) / 2 : nt ? tx / nt / w : null, y: cx ? (cx[1] + cx[3]) / 2 : topo >= 0 ? topo / h + .09 : null, pe: base >= 0 ? base / h : null };
}
// Correção de base das cores novas: 62% do desvio do branco e uma exposição discreta.
export function ganhoDaMedida(q, f = 1) { const e = clamp((.47 / Math.max(.05, q.cena)) ** .5, .93, 1.28), k = .62 * f, w = (q.w || [1, 1, 1]).map(x => clamp(1 / x, .8, 1.25) ** k), y = .2126 * w[0] + .7152 * w[1] + .0722 * w[2]; return w.map(x => x / y * e ** f); }
// Quanto a luz precisa subir no rosto para chegar num tom de pele bem exposto.
export const ganhoDoRosto = q => clamp(.53 / Math.max(.08, q?.rosto ?? .42) - 1, .16, 1.02);
// Posição do rosto e dos pés no quadro já enquadrado (0 a 1).
export function naTela(c, q, W, H, vw, vh) { const s = (c.modo === 'ajustar' ? Math.min(W / vw, H / vh) : Math.max(W / vw, H / vh)) * (c.zoom || 1); const X = x => .5 + (c.x || 0) + (x - .5) * vw * s / W, Y = y => .5 + (c.y || 0) + (y - .5) * vh * s / H; return { x: q?.x != null ? X(q.x) : .5, y: q?.y != null ? Y(q.y) : .32, pe: q?.pe != null && q.pe < .965 ? Y(q.pe) : 9 }; }
export async function medirClipes(cs) { let mudou = false; for (const id of new Set(cs.filter(c => c && !ehAD(c)).map(c => c.media))) { const m = M[id]; if (!m || m.imagem) continue; const q = await medir(m); if (q) for (const c of cs) if (c.media === id && !c.medida) { c.medida = q; mudou = true; } } return mudou; }
