// Voz do Light Touch: o som da fala como no filme aprovado em 28/12/2026 (monta5.py: highpass=f=70, loudnorm I=-15 TP=-1.8 LRA=8).
// Não muda o timbre. Tira o ronco abaixo de 70 Hz, leva a fala a -15 LUFS, segura a variação de volume dentro de 4 LU para
// cada lado e limita o pico em -1,8 dB. A conta é a do loudnorm dinâmico do FFmpeg, feita sobre a sequência montada.
// Tudo aqui é função pura: a prévia e a exportação usam a mesma curva de ganho.
export const ALVO = -15, VARIA = 8, PICO = Math.pow(10, -1.8 / 20), CORTE = 70, GANHO_MAX = 32;
const SR = 48000, PASSO = 4800, SUB = 120;   // 100 ms por leitura de volume, 2,5 ms por ponto da curva
export const DT = SUB / SR;

// Biquads em 48 kHz: ponderação K da norma BS.1770 e o corta-graves de 70 Hz (Q 0,707)
const passaAlta = (f, q) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), a = Math.sin(w) / (2 * q), n = 1 + a; return [(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, -2 * c / n, (1 - a) / n]; };
const K1 = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585], K2 = [1, -2, 1, -1.99004745483398, .99007225036621];
// passa o bloco pelo filtro, no lugar; z guarda o estado entre um bloco e outro
const passa = (d, [b0, b1, b2, a1, a2], z) => { let [x1, x2, y1, y2] = z; for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } if (Math.abs(y1) < 1e-20) y1 = y2 = 0; z[0] = x1; z[1] = x2; z[2] = y1; z[3] = y2; };
const LU = e => e > 0 ? 10 * Math.log10(e) - .691 : -200;
const PESOS = (() => { const w = Array.from({ length: 21 }, (_, i) => Math.exp(-((i - 10) ** 2) / (2 * 3.5 ** 2))), s = w.reduce((a, b) => a + b); return w.map(x => x / s); })();

// Limitador: quanto baixar em cada ponto para o pico não passar do teto. Antecipa 10 ms e solta em 100 ms.
function limites(pico, teto, nivel) {
  const S = pico.length, lim = new Float64Array(S + 1).fill(1), solta = Math.exp(-DT / .1);
  for (let q = 0; q < S; q++) { const p = pico[q] * Math.max(nivel(q), nivel(q + 1)); if (p > teto) { const g = teto / p; if (g < lim[q]) lim[q] = g; if (g < lim[q + 1]) lim[q + 1] = g; } }
  for (let q = S - 1; q >= 0; q--) lim[q] = Math.min(lim[q], 1 - (1 - lim[q + 1]) * .62);
  for (let q = 1; q <= S; q++) lim[q] = Math.min(lim[q], 1 - (1 - lim[q - 1]) * solta);
  return lim;
}
// Som final da exportação (voz, música e efeitos somados): como no filme, nada passa de 0,94. Muda as amostras no lugar.
export function segurarPico(canais, teto = .94) {
  const N = canais[0].length, S = Math.ceil(N / SUB), pico = new Float32Array(S); let maior = 0;
  for (const d of canais) for (let q = 0; q < S; q++) { let p = pico[q]; for (let i = q * SUB, z = Math.min(N, i + SUB); i < z; i++) { const v = Math.abs(d[i]); if (v > p) p = v; } pico[q] = p; if (p > maior) maior = p; }
  if (maior <= teto) return maior; const lim = limites(pico, teto, () => 1);
  for (const d of canais) for (let q = 0; q < S; q++) { const a = lim[q], b = lim[q + 1]; if (a === 1 && b === 1) continue; for (let i = q * SUB, k = 0, z = Math.min(N, i + SUB); i < z; i++, k++) d[i] *= a + (b - a) * k / SUB; }
  return maior;
}

// itens: { ini, d, de, vel, vol, fIn, fOut, sr, ch: [Float32Array, ...] } · T em segundos → { curva, dt, antes, medido } ou null se não há fala
export function curvaDaVoz(itens, T) {
  itens = itens.filter(x => x.ch?.length && x.vol > 0 && x.d > 0); if (!itens.length || !(T > .4)) return null;
  const est = itens.some(x => x.ch.length > 1) ? 2 : 1, N = Math.ceil(T * SR), H = Math.ceil(N / PASSO), S = Math.ceil(N / SUB);
  const energia = new Float64Array(H), vale = new Uint8Array(H), pico = new Float32Array(S), A = [], B = []; for (let c = 0; c < est; c++) { A.push(new Float64Array(PASSO)); B.push(new Float64Array(PASSO)); }
  const HP = passaAlta(CORTE, Math.SQRT1_2), Z = Array.from({ length: est * 4 }, () => [0, 0, 0, 0]);
  for (let h = 0; h < H; h++) {
    const n0 = h * PASSO, t0 = n0 / SR, t1 = t0 + PASSO / SR; for (let c = 0; c < est; c++) { A[c].fill(0); B[c].fill(0); }
    for (const x of itens) { if (x.ini >= t1 || x.ini + x.d <= t0) continue;
      const i0 = Math.max(0, Math.ceil((x.ini - t0) * SR)), i1 = Math.min(PASSO, Math.floor((x.ini + x.d - t0) * SR)), r = x.vel * x.sr / SR; if (i1 - i0 > PASSO / 2) vale[h] = 1;
      for (let c = 0; c < est; c++) { const d = x.ch[Math.min(c, x.ch.length - 1)], a = A[c], b = B[c];
        if (r === 1 && !x.fIn && !x.fOut) { const k0 = Math.round(x.de * x.sr + n0 - x.ini * SR), v = x.vol; for (let i = Math.max(i0, -k0), z = Math.min(i1, d.length - k0); i < z; i++) { const y = d[k0 + i]; a[i] += y; b[i] += y * v; } continue; }
        for (let i = i0; i < i1; i++) { const tr = (n0 + i) / SR - x.ini, p = x.de * x.sr + tr * SR * r, k = p | 0; if (k < 0 || k + 1 >= d.length) continue;
          const e = (x.fIn ? Math.min(1, tr / x.fIn) : 1) * (x.fOut ? Math.min(1, (x.d - tr) / x.fOut) : 1), v = (d[k] + (d[k + 1] - d[k]) * (p - k)) * Math.max(0, e); a[i] += v; b[i] += v * x.vol; } } }
    let s = 0; for (let c = 0; c < est; c++) { const a = A[c], b = B[c]; passa(a, HP, Z[c * 4]); passa(a, K1, Z[c * 4 + 1]); passa(a, K2, Z[c * 4 + 2]); passa(b, HP, Z[c * 4 + 3]);
      for (let i = 0; i < PASSO; i++) s += a[i] * a[i]; const q0 = h * (PASSO / SUB); for (let q = 0; q < PASSO / SUB && q0 + q < S; q++) { let p = pico[q0 + q]; for (let i = q * SUB, z = i + SUB; i < z; i++) { const v = Math.abs(b[i]); if (v > p) p = v; } pico[q0 + q] = p; } }
    energia[h] = s / PASSO * (est === 1 ? 2 : 1);   // voz em um canal toca igual nos dois lados
  }
  // volume em janelas de 0,4 s (integrado, com as duas portas da norma) e de 3 s
  // só conta onde há take com som: trecho mudo (B-roll, respiro) não puxa o volume da fala vizinha para cima
  const media = (a, b, min) => { let s = 0, n = 0; for (let i = a; i < b; i++) if (vale[i]) { s += energia[i]; n++; } return n < min ? 0 : s / n; };
  const blocos = [], integrado = () => { if (!blocos.length) return null; const m = blocos.reduce((a, b) => a + b, 0) / blocos.length, lim = m * .1; let s = 0, n = 0; for (const e of blocos) if (e >= lim) { s += e; n++; } return { global: LU(s / n), porta: LU(lim) }; };
  const poe = h => { if (h < 4) return; const e = media(h - 4, h, 4); if (LU(e) > -70) blocos.push(e); };
  const teto = Math.pow(10, GANHO_MAX / 20), J = Math.max(1, H - 29), D = new Float64Array(J).fill(NaN); let ult = NaN;
  if (H < 30) { for (let h = 4; h <= H; h++) poe(h); const g = integrado(); if (!g) return null; D[0] = Math.min(teto, Math.pow(10, (ALVO - g.global) / 20)); }
  else { for (let h = 4; h < 30; h++) poe(h);
    for (let j = 0; j < J; j++) { poe(30 + j); const curto = LU(media(j, j + 30, 8)), g = integrado();
      if (g && curto > -70 && curto >= g.porta) { const fora = ult === ult ? Math.max(-VARIA / 2, Math.min(VARIA / 2, curto - g.global)) : 0; ult = Math.min(teto, Math.pow(10, (ALVO - curto + fora) / 20)); }
      D[j] = ult; } }
  const prim = D.findIndex(x => x === x); if (prim < 0) return null; for (let j = 0; j < prim; j++) D[j] = D[prim];   // começo sem fala: já nasce no volume da primeira fala
  const em = j => D[Math.max(0, Math.min(J - 1, j))], G = new Float64Array(H + 2);
  for (let k = 0; k < G.length; k++) { let s = 0; for (let i = 0; i < 21; i++) s += em(k - 30 + i) * PESOS[i]; G[k] = s; }
  // curva final: ganho suave vezes o limitador
  const nivel = q => { const x = q * SUB / PASSO, k = Math.min(H, x | 0); return G[k] + (G[k + 1] - G[k]) * Math.min(1, x - k); }, lim = limites(pico, PICO, nivel);
  const curva = new Float32Array(S + 1); for (let q = 0; q <= S; q++) curva[q] = nivel(q) * lim[q];
  const g = integrado(); return { curva, dt: DT, medido: g ? g.global : null };
}
