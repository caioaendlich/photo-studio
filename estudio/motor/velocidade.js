// Fala mais rápida ou mais lenta sem mudar o tom da voz.
// Caio, 12/12/2026: ouviu sete versões de 1,1x e escolheu a PSOLA, que recorta e junta os ciclos da própria voz. O atempo e o
// Rubber Band soaram metálicos, "caixa de som barata". Aqui é a mesma ideia, no aparelho: na vogal, junta ciclos inteiros; no
// "s", no sopro e no ruído, que não têm ciclo, junta pedaços curtos onde a onda encaixa melhor.
// Função pura: recebe os canais e devolve os canais novos. Só o trecho pedido é tratado.
const F_MIN = 70, F_MAX = 320, PASSO = .01;

// Tom da voz a cada 10 ms, em ciclos por segundo; 0 onde não há voz com tom.
export function tomDaVoz(x, sr) {
  const q = Math.max(1, Math.floor(sr / 8000)), n = Math.floor(x.length / q), d = new Float32Array(n), s8 = sr / q;
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < q; k++) s += x[i * q + k]; d[i] = s / q; }
  const L0 = Math.floor(s8 / F_MAX), L1 = Math.ceil(s8 / F_MIN), J = Math.round(s8 * .03), N = Math.floor(x.length / sr / PASSO), E = new Float32Array(N); let teto = 0;
  for (let h = 0; h < N; h++) { const c = Math.round(h * PASSO * s8); let e = 0; for (let i = Math.max(0, c - 120); i < Math.min(n, c + 120); i++) e += d[i] * d[i]; E[h] = Math.sqrt(e / 240); if (E[h] > teto) teto = E[h]; }
  // Cada instante tem alguns tons possíveis. Vale o caminho mais contínuo entre eles, para a voz não pular uma oitava.
  const F = new Float32Array(N), C = new Float32Array(L1 + 2), K = []; const mudo = [{ f: 0, v: .5 }];
  for (let h = 0; h < N; h++) {
    if (E[h] < teto * .02) { K.push(mudo); continue; }
    const a = Math.round(h * PASSO * s8) - (J >> 1) - (L1 >> 1); if (a < 0 || a + J + L1 + 1 >= n) { K.push(mudo); continue; }
    let e0 = 0; for (let i = 0; i < J; i++) e0 += d[a + i] * d[a + i]; if (!e0) { K.push(mudo); continue; } let el = 0; for (let i = 0; i < J; i++) el += d[a + L0 - 1 + i] ** 2;
    for (let L = L0 - 1; L <= L1 + 1; L++) { let s = 0; for (let i = 0; i < J; i++) s += d[a + i] * d[a + i + L]; C[L] = s / Math.sqrt(e0 * el + 1e-20); el += d[a + L + J] ** 2 - d[a + L] ** 2; }
    const c = [mudo[0]]; for (let L = L0; L <= L1; L++) if (C[L] > .3 && C[L] > C[L - 1] && C[L] >= C[L + 1]) { const u = C[L - 1], v = C[L], w = C[L + 1], p = L + (u - w) / (2 * (u - 2 * v + w) || 1); c.push({ f: s8 / p, v: v - .01 * Math.log2(L / L0) }); }
    K.push(c.length > 6 ? [c[0], ...c.slice(1).sort((x, y) => y.v - x.v).slice(0, 5)] : c);
  }
  let D = K[0]?.map(c => c.v) || []; const T = []; for (let h = 1; h < N; h++) { const t = [], n = K[h].map((c, i) => { let m = -Infinity, q = 0; K[h - 1].forEach((b, k) => { const v = D[k] - (!b.f !== !c.f ? .14 : b.f ? .35 * Math.abs(Math.log2(b.f / c.f)) : 0); if (v > m) { m = v; q = k; } }); t[i] = q; return m + c.v; }); T.push(t); D = n; }
  for (let h = N - 1, k = D.indexOf(Math.max(...D)); h >= 0; h--) { F[h] = K[h][k]?.f || 0; if (h) k = T[h - 1][k]; }
  // contorno liso: é ele que manda na distância entre os ciclos novos, e não o tremido da medida
  const R = new Float32Array(N); for (let h = 0; h < N; h++) { if (!F[h]) continue; const v = []; for (let k = -2; k <= 2; k++) { const g = h + k; if (g >= 0 && g < N && F[g] && Math.abs(F[g] / F[h] - 1) < .3) v.push(F[g]); } const o = [...v].sort((a, b) => a - b), md = o[o.length >> 1]; let s = 0, p = 0; for (const y of v) { const w = Math.abs(y / md - 1) < .08 ? 1 : .1; s += y * w; p += w; } R[h] = s / p; }
  return R;
}
// Uma marca por ciclo da voz, sempre no mesmo ponto da onda. Fora da voz não há marca.
function marcas(x, sr, F) {
  const M = [], N = F.length, em = i => F[Math.min(N - 1, Math.max(0, Math.round(i / sr / PASSO)))];
  const casa = (a, b, m) => { let s = 0, ea = 0, eb = 0; for (let i = -m; i < m; i += 2) { const u = x[a + i] || 0, v = x[b + i] || 0; s += u * v; ea += u * u; eb += v * v; } return s / Math.sqrt(ea * eb + 1e-20); };
  for (let h = 0; h < N;) {
    if (!F[h]) { h++; continue; } let g = h; while (g + 1 < N && F[g + 1]) g++; const i0 = Math.round(h * PASSO * sr), i1 = Math.min(x.length - 1, Math.round((g + 1) * PASSO * sr)); if (g - h < 2) { h = g + 1; continue; }
    // começa no pico mais forte do meio do trecho e anda para os dois lados, ciclo a ciclo
    let c = (i0 + i1) >> 1; const T0 = sr / em(c); let p = c, pv = -1; for (let i = Math.max(i0, Math.round(c - T0)); i < Math.min(i1, c + T0); i++) { const v = Math.abs(x[i]); if (v > pv) { pv = v; p = i; } }
    const lado = dir => { const R = []; let t = p; for (;;) { const T = sr / (em(t + dir * sr * .003) || em(t) || 150), a = Math.round(T * .82), b = Math.round(T * 1.22), m = Math.round(T * .5); let best = -2, bt = 0; for (let k = a; k <= b; k += 2) { const v = casa(t, t + dir * k, m) - .1 * Math.abs(k / T - 1); if (v > best) { best = v; bt = k; } } for (const k of [bt - 1, bt + 1]) { const v = casa(t, t + dir * k, m) - .1 * Math.abs(k / T - 1); if (v > best) { best = v; bt = k; } } t += dir * bt; if (t < i0 || t > i1) break; R.push(t); } return R; };
    M.push({ de: i0, ate: i1, ms: [...lado(-1).reverse(), p, ...lado(1)] }); h = g + 1;
  }
  return M;
}

export function esticar(canais, sr, vel) {
  const N = canais[0].length, S = Math.max(1, Math.round(N / vel)), mono = canais.length > 1 ? canais[0].map((v, i) => (v + canais[1][i]) / 2) : canais[0];
  const out = canais.map(() => new Float32Array(S)), peso = new Float32Array(S), F = tomDaVoz(mono, sr), G = marcas(mono, sr, F);
  const ciclo = i => { const p = i / sr / PASSO, h = Math.min(F.length - 1, Math.max(0, p | 0)), a = F[h], b = F[Math.min(F.length - 1, h + 1)]; return a && b ? sr / (a + (b - a) * (p - h)) : a || b ? sr / (a || b) : 0; };
  // soma um pedaço da origem, com subida até o meio e descida depois dele
  const poe = (c, e, d, em) => { for (let i = -e; i < d; i++) { const o = em + i, k = c + i; if (o < 0 || o >= S || k < 0 || k >= N) continue; const w = .5 + .5 * Math.cos(Math.PI * i / (i < 0 ? e : d)); peso[o] += w; for (let q = 0; q < out.length; q++) out[q][o] += canais[q][k] * w; } };
  const H = Math.round(sr * .01), B = Math.round(sr * .006); let to = 0, gi = 0, fimAnt = 0, Tant = 0;   // fimAnt: ponto da origem que continuaria naturalmente o último pedaço
  while (to < S) {
    const ts = to * vel; while (gi < G.length && G[gi].ate <= ts) gi++; const g = G[gi];
    if (g && ts >= g.de) {   // voz: o ciclo mais próximo, no lugar dele
      const m = g.ms; let k = 0, z = m.length - 1; while (k < z) { const h = (k + z) >> 1; m[h] < ts ? k = h + 1 : z = h; } if (k && ts - m[k - 1] < m[k] - ts) k--;
      const T = Math.max(8, k + 1 < m.length ? m[k + 1] - m[k] : k ? m[k] - m[k - 1] : H), e = k ? m[k] - m[k - 1] : T, Tn = Math.min(T * 1.5, Math.max(T * .6, ciclo(ts) || T)); poe(m[k], Tant ? Math.min(e, Math.ceil(Tant)) : e, Math.min(T, Math.ceil(Tn)), Math.round(to)); to += Tn; Tant = Tn; fimAnt = m[k] + Math.round(Tn);
    } else {   // sem tom: pedaço de 20 ms, encaixado onde a onda continua melhor a anterior
      let c = Math.round(ts); if (to && Math.abs(vel - 1) > .001) { let best = -Infinity, bc = c; const lim = Math.min(B, g ? Math.max(0, Math.round(g.de - c)) + B : B); for (let k = -B; k <= lim; k += 4) { let s = 0, en = 1e-9; for (let i = -H; i < H; i += 6) { const u = mono[fimAnt + i] || 0, v = mono[c + k + i] || 0; s += u * v; en += v * v; } const r = s / Math.sqrt(en); if (r > best) { best = r; bc = c + k; } } c = bc; }
      to = Math.round(to); poe(c, H, H, to); to += H; Tant = 0; fimAnt = c + H;
    }
  }
  for (let i = 0; i < S; i++) { const w = peso[i]; if (w > .05) for (const o of out) o[i] /= w; }
  return out;
}

// O tratamento quente que veio com a escolha da PSOLA: mais corpo em 140 Hz, menos lata em 3,4 kHz. No lugar.
export function aquecer(canais, sr) {
  for (const [f, q, db] of [[140, .8, 3], [3400, 1.2, -2.5]]) {
    const A = Math.pow(10, db / 40), w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al / A, b0 = (1 + al * A) / a0, b1 = -2 * c / a0, b2 = (1 - al * A) / a0, a1 = b1, a2 = (1 - al / A) / a0;
    for (const d of canais) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } }
  }
  return canais;
}
