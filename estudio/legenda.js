// Legenda da fala. As frases são montadas uma vez e ficam guardadas em cada palavra (g = frase a que ela pertence).
// Corrigir, juntar ou partir uma frase não mexe nas outras: antes, cada letra digitada refazia a divisão inteira.
import { P, M, st, novoId, layout, total, clamp, ehAD } from './motor/estado.js';
import { LIGA, limP, colado } from './motor/texto.js';

let versao = 0, cache = null;
export const mexeu = () => { versao++; };
export const maxPalavras = () => clamp(Math.round(P.leg?.ppl || 5), 1, 9);

// Divide em frases curtas: até N palavras, quebra na pontuação e na pausa, sem deixar artigo ou preposição no fim.
export function linhar(ws, n = maxPalavras()) {
  const letras = n * 5.2 + (n < 3 ? 8 : 0), G = []; let g = null;
  ws.forEach((w, i) => { const ant = ws[i - 1], txt = g ? g.map(p => p.w).join(' ') + ' ' + w.w : w.w;
    const quebra = w.novaLinha || !g || !colado(ant, w) && (g.length >= n || txt.length > letras || w.de - ant.ate >= .25 || /[.!?…,;:]$/.test(ant.w));
    if (!quebra) return g.push(w);
    if (g && g.length > 1 && LIGA.has(limP(g.at(-1)))) { const soltas = []; while (g.length > 1 && LIGA.has(limP(g.at(-1)))) soltas.unshift(g.pop()); g = [...soltas, w]; } else g = [w]; G.push(g); });
  for (const x of G) { const id = novoId('g'); x.forEach(w => { w.g = id; delete w.novaLinha; }); }
  return ws;
}
// Projeto antigo ou legenda recém escrita: dá frase a quem ainda não tem.
export function garantirLinhas() { if (P.palavras.length && P.palavras.some(w => !w.g)) { linhar(P.palavras); mexeu(); return true; } return false; }
export function refazerLinhas() { linhar(P.palavras); mexeu(); }

// Frases com início e fim na tela. Troca seca, sem sobreposição; some na pausa longa.
export function grupos() {
  if (cache && cache.ws === P.palavras && cache.v === versao && cache.n === P.palavras.length) return cache.G;
  const G = []; let g = null;
  P.palavras.forEach((w, i) => { if (!g || !w.g || w.g !== g.id) { g = { id: w.g || 'i' + i, ps: [], i0: i }; G.push(g); } g.ps.push(w); });
  G.forEach((g, k) => { const prox = G[k + 1], fala = g.ps.at(-1).ate, p0 = prox ? prox.ps[0].de : Infinity; g.k = k; g.de = g.ps[0].de;
    g.ate = prox ? (p0 - fala > .6 ? fala + .2 : p0) : fala + .35; if (g.ate - g.de < .5) g.ate = Math.min(p0, g.de + .5); });
  cache = { ws: P.palavras, v: versao, n: P.palavras.length, G }; return G;
}
export const texto = g => g.ps.map(w => w.w).join(' ');
export const fraseEm = t => grupos().find(g => t >= g.de && t < g.ate) || null;
export const frasePerto = t => { const G = grupos(); return fraseEm(t) || G.reduce((m, g) => { const d = Math.min(Math.abs(g.de - t), Math.abs(g.ate - t)); return !m || d < m.d ? { d, g } : m; }, null)?.g || null; };
export const frasePor = id => grupos().find(g => g.id === id) || null;

// Aplica o texto digitado. As palavras que não mudaram guardam o tempo exato; só o miolo alterado divide o tempo que era dele.
export function escrever(id, novo) {
  const g = frasePor(id); if (!g) return false; const A = g.ps, T = novo.trim().split(/\s+/).filter(Boolean); if (!T.length) return false;
  if (T.length === A.length) { let mudou = false; A.forEach((w, i) => { if (w.w !== T[i]) { w.w = T[i]; w.conferida = true; delete w.sug; delete w.trocada; mudou = true; } }); if (mudou) mexeu(); return mudou; }
  let a = 0; while (a < A.length && a < T.length && A[a].w === T[a]) a++;
  let z = 0; while (z < A.length - a && z < T.length - a && A[A.length - 1 - z].w === T[T.length - 1 - z]) z++;
  let velho = A.slice(a, A.length - z), miolo = T.slice(a, T.length - z);
  if (!velho.length) { if (a) { a--; velho = [A[a]]; miolo = [T[a], ...miolo]; } else { velho = [A[0]]; miolo = [...miolo, T[T.length - z]]; z--; } }   // palavra acrescentada: divide o tempo da vizinha
  if (!miolo.length) { P.palavras.splice(g.i0 + a, velho.length); mexeu(); return true; }
  const de = velho[0].de, ate = velho.at(-1).ate, pes = miolo.map(p => p.length + 2), S = pes.reduce((x, y) => x + y, 0); let q = 0;
  const novas = miolo.map((w, i) => { const x = de + (ate - de) * q / S; q += pes[i]; const v = velho.find(o => o.w === w); return { id: velho[i]?.id || novoId('w'), g: id, w, de: x, ate: de + (ate - de) * q / S, conferida: true, ...(v ? {} : {}) }; });
  P.palavras.splice(g.i0 + a, velho.length, ...novas); mexeu(); return true;
}
export function partir(id, n) { // a frase vira duas depois da palavra n
  const g = frasePor(id); if (!g || n < 1 || n >= g.ps.length) return null; const novo = novoId('g'); g.ps.slice(n).forEach(w => { w.g = novo; }); mexeu(); return novo;
}
export function juntar(id) { // junta com a frase de trás
  const G = grupos(), k = G.findIndex(g => g.id === id); if (k < 1) return null; const antes = texto(G[k - 1]).length; G[k].ps.forEach(w => { w.g = G[k - 1].id; }); mexeu(); return { id: G[k - 1].id, cursor: antes };
}
export function apagarFrase(id) { const g = frasePor(id); if (!g) return; P.palavras.splice(g.i0, g.ps.length); mexeu(); }
export function novaFrase(de, ate, txt) {
  const T = txt.trim().split(/\s+/).filter(Boolean); if (!T.length) return null; const id = novoId('g'), pes = T.map(p => p.length + 2), S = pes.reduce((a, b) => a + b, 0); let q = 0;
  P.palavras.push(...T.map((w, i) => { const x = de + (ate - de) * q / S; q += pes[i]; return { id: novoId('w'), g: id, w, de: x, ate: de + (ate - de) * q / S, conferida: true }; })); P.palavras.sort((a, b) => a.de - b.de); mexeu(); return id;
}
// Trechos com voz que ficaram sem palavra, no tempo da sequência de agora.
export function faltasNaLinha() {
  const F = []; for (const f of P.semTexto || []) for (const l of layout()) { const c = l.c; if (ehAD(c) || c.media !== f.m || c.vol <= 0) continue; const a = Math.max(f.s, c.ini), b = Math.min(f.e, c.fim); if (b - a < .3) continue;
    F.push({ f, de: l.ini + (a - c.ini) / c.vel, ate: l.ini + (b - c.ini) / c.vel }); } return F.sort((a, b) => a.de - b.de);
}
export const tirarFalta = f => { P.semTexto = (P.semTexto || []).filter(x => x !== f && !(x.m === f.m && x.s === f.s)); };
