// Contas sobre o mapa de voz. Funções puras: rodam no aparelho e nos testes.
export const lim = (v, a, b) => Math.min(b, Math.max(a, v));

// Trechos com voz, em segundos, a partir da probabilidade por quadro. Entra com .5, sai com .32: não pica sílaba fraca.
export function trechosDeVoz(prob, passo, dur, { entra = .5, sai = .32, folga = .12, junta = .3, minimo = .2 } = {}) {
  const T = []; let a = -1;
  for (let k = 0; k <= prob.length; k++) { const p = k < prob.length ? prob[k] : 0;
    if (a < 0) { if (p >= entra) a = k; } else if (p < sai) { T.push([a * passo, k * passo]); a = -1; } }
  const J = [];
  for (const [x, y] of T) { if (y - x < minimo) continue; const de = Math.max(0, x - folga), ate = Math.min(dur, y + folga), u = J.at(-1);
    if (u && de - u[1] < junta) u[1] = ate; else J.push([de, ate]); }
  return J;
}

// Reserva quando o detector não abre: voz pelo volume, com o piso de ruído medido no próprio áudio.
export function vozPeloVolume(audio, sr = 16000) {
  const N = Math.round(sr * .096), n = Math.ceil(audio.length / N), r = new Float32Array(n);
  for (let k = 0; k < n; k++) { let e = 0, m = 0; for (let i = k * N; i < Math.min(audio.length, (k + 1) * N); i += 2) { e += audio[i] * audio[i]; m++; } r[k] = Math.sqrt(e / Math.max(1, m)); }
  const o = Float32Array.from(r).sort(), piso = o[Math.floor(n * .15)] || 0, alto = o[Math.floor(n * .92)] || 0, L = piso + Math.max(.0008, (alto - piso) * .1);
  return { prob: r.map(v => lim((v - piso) / (L - piso || 1) * .5, 0, 1)), passo: N / sr };
}

// Janelas para o modelo de fala. Sempre cortadas no silêncio, nunca no meio de uma frase.
// Curtas de propósito: em janela longa o modelo para depois da primeira pausa e o resto da fala some.
export function janelas(voz, { max = 13, pausa = .9 } = {}) {
  const J = []; let g = null;
  for (const [a, b] of voz.flatMap(([a, b]) => fatiar(a, b, 24))) {
    if (g && b - g.de <= max && a - g.ate < pausa) { g.ate = b; g.vozes.push([a, b]); } else { g = { de: a, ate: b, vozes: [[a, b]] }; J.push(g); } }
  return J;
}
const fatiar = (a, b, m) => { const n = Math.ceil((b - a) / m); return Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); };

// Áudio de uma janela com cada fala levada ao mesmo volume. O silêncio entre elas não é amplificado.
export function audioDaJanela(audio, j, sr = 16000, { antes = .3, depois = .5 } = {}) {
  const i0 = Math.max(0, Math.round((j.de - antes) * sr)), i1 = Math.min(audio.length, Math.round((j.ate + depois) * sr)), out = audio.slice(i0, i1);
  const G = j.vozes.map(([a, b]) => { const x = Math.max(0, Math.round(a * sr)), y = Math.min(audio.length, Math.round(b * sr)), J = 800, es = []; let pico = 0;
    for (let i = x; i + J <= y; i += J) { let e = 0; for (let k = i; k < i + J; k += 2) { e += audio[k] * audio[k]; const v = Math.abs(audio[k]); if (v > pico) pico = v; } es.push(e / (J / 2)); }
    es.sort((p, q) => q - p); const m = es.slice(0, Math.max(1, Math.ceil(es.length * .6))), r = Math.sqrt(m.reduce((s, v) => s + v, 0) / m.length) || .001;
    return { x, y, g: lim(Math.min(.12 / r, .92 / (pico || 1)), .5, 24) }; });
  const R = Math.round(.06 * sr); let k = 0;
  for (let i = 0; i < out.length; i++) { const p = i + i0; while (k < G.length - 1 && p > (G[k].y + G[k + 1].x) / 2) k++;
    const v = G[k], d = p < v.x ? v.x - p : p > v.y ? p - v.y : 0, base = Math.min(v.g, 1.5), g = d >= R ? base : v.g + (base - v.g) * d / R; out[i] = Math.max(-1, Math.min(1, out[i] * g)); }
  return { audio: out, de: i0 / sr, ate: i1 / sr };
}

// O que tem voz e ficou sem nenhuma palavra. É esta conta que faltava: antes o app dava a legenda como pronta sem olhar.
export function semTexto(voz, palavras, { min = .75, borda = .22 } = {}) {
  const ws = [...palavras].sort((a, b) => a.de - b.de), F = [];
  for (const [a, b] of voz) { let x = a;
    for (const w of ws) { const p = w.de - borda, q = Math.max(w.ate, w.de + .12) + borda; if (q <= x) continue; if (p >= b) break; if (p - x >= min) F.push([x, Math.min(b, p)]); x = Math.max(x, q); }
    if (b - x >= min) F.push([x, b]); }
  return F;
}

// Cobertura da fala: segundos de voz que têm palavra em cima.
export function cobertura(voz, palavras) { const t = voz.reduce((s, [a, b]) => s + b - a, 0); if (!t) return 1; return 1 - semTexto(voz, palavras, { min: .35 }).reduce((s, [a, b]) => s + b - a, 0) / t; }

const nm = w => String(w).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
// Frases que o modelo inventa em cima de música e silêncio, aprendidas com legendas de vídeo da internet.
const INVENTA = /^(legendas? (pela|por|de)|legendad[oa]|amaraorg|transcricao e legendas|obrigad[oa] por assistir|ate o proximo video|inscrevase no canal|se inscreva|e isso ai|tchau tchau|musica|aplausos)/;
export function inventada(ws, dur) { const t = nm(ws.map(w => w.w).join(' ')); return !t || INVENTA.test(t) || (/^(obrigad[oa]|tchau|e|oi|ah|hum)$/.test(t) && dur > 2.2); }
export function repete(ws) { const n = ws.map(w => nm(w.w)); let r = 0; for (let i = 3; i < n.length; i++) for (let k = 1; k <= 5; k++) { if (i - 3 * k + 1 < 0) break; let ig = true; for (let j = 0; j < k; j++) if (n[i - j] !== n[i - j - k] || n[i - j] !== n[i - j - 2 * k]) { ig = false; break; } if (ig) { r++; break; } } return r; }
export function plausivel(ws, dur) { return ws.length > 0 && ws.length / Math.max(.6, dur) < 6.5 && repete(ws) < 3; }

// Um trecho sem palavra só é cobrado se soar tão forte quanto a fala em volta. Música de fundo engana o detector de voz.
const nivel = (audio, a, b, sr) => { const x = Math.max(1, Math.round(a * sr)), y = Math.min(audio.length, Math.round(b * sr)), J = 1600, L = []; for (let i = x; i + J <= y; i += J) { let e = 0; for (let k = i; k < i + J; k += 2) { const d = audio[k] - .9 * audio[k - 1]; e += d * d; } L.push(Math.sqrt(e / (J / 2))); } L.sort((p, q) => p - q); return L[Math.floor(L.length * .7)] || 0; };
export function faltasDeVerdade(audio, faltas, palavras, sr = 16000) {
  if (!palavras.length) return faltas; const L = []; for (let i = 0; i < palavras.length; i += 6) L.push(nivel(audio, palavras[i].de, Math.max(palavras[Math.min(palavras.length - 1, i + 5)].ate, palavras[i].de + .3), sr));
  L.sort((p, q) => p - q); const fala = L[Math.floor(L.length * .35)] || 0; return faltas.filter(([a, b]) => nivel(audio, a, b, sr) > fala * .5);
}
