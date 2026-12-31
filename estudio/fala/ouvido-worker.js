// Escreve a fala com um modelo treinado em português do Brasil, no próprio aparelho.
// Base: NVIDIA Parakeet TDT 0.6B v3, ajustado para o português do Brasil (TAGARELA). Créditos e licença em CREDITOS-voz.txt.
// O iPhone derruba a página que usa memória demais. Por isso o modelo vem cortado em seis partes: abre uma, passa toda a fala
// por ela, fecha e abre a seguinte. Nunca há mais de uma parte na memória.
import * as ort from './ort/ort.wasm.min.mjs';
import { JsPreprocessor } from './mel.js';
import { janelas, audioDaJanela, semTexto, faltasDeVerdade, lim } from './voz.js'; import { PARTES, TAM, TOT, GUARDA, endereco, reserva } from './modelo.js';
const SR = 16000, PASSO = .08, VAZIO = 8192, aqui = n => new URL(n, import.meta.url).href;
const diz = (etapa, x = {}) => self.postMessage({ etapa, mb: 0, ...x });

// Cada parte é baixada uma vez e fica guardada. Se a internet cair no meio, na volta segue da parte em que parou.
async function guardadas() { try { return await caches.open(GUARDA); } catch { return null; } }
async function ler(k, aoBaixar) {
  const url = endereco(PARTES[k]), c = await guardadas(), g = await c?.match(url); if (g) return new Uint8Array(await g.arrayBuffer());
  let r = await fetch(url).catch(() => null); if (!r?.ok) r = await fetch(reserva(PARTES[k])); if (!r.ok) throw new Error('network ' + r.status); const n = +r.headers.get('content-length') || TAM[k] * 1e6; let d = null, o = 0;
  if (r.body?.getReader && !r.headers.get('content-encoding')) { d = new Uint8Array(n); const L = r.body.getReader(); for (;;) { const { done, value } = await L.read(); if (done) break; if (o + value.length > d.length) { const m = new Uint8Array(o + value.length); m.set(d.subarray(0, o)); d = m; } d.set(value, o); o += value.length; aoBaixar?.(o / n); } d = o === d.length ? d : d.slice(0, o); }
  else d = new Uint8Array(await r.arrayBuffer());
  if (d.length < TAM[k] * .9e6) throw new Error('network: parte incompleta'); if (c && !(await c.match(url))) await c.put(url, new Response(d.slice())).catch(() => {}); return d;
}
async function baixarTudo() {
  const c = await guardadas(), falta = []; for (const [k, p] of PARTES.entries()) if (!(await c?.match(endereco(p)))) falta.push(k); if (!falta.length) return;
  let feito = TOT - falta.reduce((s, k) => s + TAM[k], 0), ult = 0; const vai = p => { if (Date.now() - ult > 200 || p >= 1) { ult = Date.now(); self.postMessage({ baixando: Math.min(.999, p), total: Math.round(TOT) }); } };
  for (const k of falta) { await ler(k, p => vai((feito + TAM[k] * p) / TOT)); feito += TAM[k]; vai(feito / TOT); }
}
const abrir = d => ort.InferenceSession.create(d, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: false, enableMemPattern: false });
const solta = o => { for (const t of o) try { t?.dispose?.(); } catch {} };

let vocab = null;
async function lerVocab() { if (vocab) return; const r = await fetch(aqui('br-vocab.txt')); if (!r.ok) throw new Error('network: vocabulário ' + r.status); const t = await r.text(); vocab = []; for (const l of t.split('\n')) { const i = l.lastIndexOf(' '); if (i > 0) vocab[+l.slice(i + 1)] = l.slice(0, i); } }

// Da saída do modelo às palavras, com o instante e a segurança de cada uma.
async function decodificar(s, enc, T) {
  const D = enc.length / T, vai = new Float32Array(D), alvo = new Int32Array(1), ea = new ort.Tensor('float32', vai, [1, D, 1]), ta = new ort.Tensor('int32', alvo, [1, 1]), tl = new ort.Tensor('int32', new Int32Array([1]), [1]);
  let h = new ort.Tensor('float32', new Float32Array(2 * 640), [2, 1, 640]), c = new ort.Tensor('float32', new Float32Array(2 * 640), [2, 1, 640]), ant = VAZIO, t = 0, seg = 0; const L = [];
  while (t < T) {
    for (let i = 0; i < D; i++) vai[i] = enc[i * T + t]; alvo[0] = ant;
    const o = await s.run({ encoder_outputs: ea, targets: ta, target_length: tl, input_states_1: h, input_states_2: c }), z = o.outputs.data, V = VAZIO + 1;
    let k = 0; for (let i = 1; i < V; i++) if (z[i] > z[k]) k = i; let p = 0; for (let i = V + 1, m = V; i < z.length; i++) if (z[i] > z[m]) { m = i; p = i - V; }
    if (k !== VAZIO) { let q = 0; for (let i = 0; i < V; i++) { const d = z[i] - z[k]; if (d > -18) q += Math.exp(d); } L.push({ k, t, d: p, p: 1 / q }); h = o.output_states_1; c = o.output_states_2; ant = k; seg++; }
    if (p > 0) { t += p; seg = 0; } else if (k === VAZIO || seg >= 10) { t++; seg = 0; }
  }
  return L;
}
function palavras(L) {
  const W = []; let w = null;
  for (const x of L) { const v = vocab[x.k] || ''; if (/^<.*>$/.test(v)) continue; if (v.startsWith('▁') || !w) { w = { w: '', a: x.t, b: x.t, d: x.d, ps: [] }; W.push(w); } w.w += v.replace(/▁/g, ''); if (/[\p{L}\p{N}]/u.test(v)) { w.b = x.t; w.d = x.d; w.ps.push(x.p); } }
  const R = []; for (const x of W) { if (!x.w) continue; if (!/[\p{L}\p{N}]/u.test(x.w)) { if (R.length) R.at(-1).w += x.w; continue; } R.push({ w: x.w, de: x.a * PASSO, ate: (x.b + lim(x.d || 1, 1, 4)) * PASSO, sinal: Math.round(100 * Math.min(...x.ps, 1)), media: Math.round(100 * x.ps.reduce((a, b) => a + b, 0) / Math.max(1, x.ps.length)) }); }
  for (let i = 1; i < R.length; i++) if (R[i - 1].ate > R[i].de) R[i - 1].ate = Math.max(R[i - 1].de + .06, R[i].de); return R;
}

async function ouvirTudo(J, audio, anda) {
  const mel = new JsPreprocessor({ nMels: 128 }), E = J.map(j => { const a = audioDaJanela(audio, j, SR), { rawMel, nFrames, featuresLen } = mel.computeRawMel(a.audio), f = mel.normalizeFeatures(rawMel, nFrames, featuresLen), N = f.length / 128;
    return { j, t0: a.de, ate: a.ate, v: { audio_signal: new ort.Tensor('float32', f, [1, 128, N]), length: new ort.Tensor('int64', new BigInt64Array([BigInt(featuresLen)]), [1]) } }; });
  const n = PARTES.length - 1; let t0 = performance.now();
  for (let k = 0; k < n; k++) { let d = await ler(k), s = await abrir(d); d = null;
    for (const [i, e] of E.entries()) { const en = {}; for (const x of s.inputNames) en[x] = e.v[x]; const o = await s.run(en), some = Object.keys(e.v).filter(x => /norm_out|audio_signal/.test(x)); solta(some.map(x => e.v[x])); for (const x of some) delete e.v[x]; Object.assign(e.v, o); anda((k + (i + 1) / E.length) / (n + .7)); }
    await s.release(); }
  let d = await ler(n), s = await abrir(d); d = null; const S = [];
  for (const [i, e] of E.entries()) { const T = Number(e.v.encoded_lengths.data[0]), o = e.v.outputs, Q = o.dims[2], x = o.data; let enc = x; if (Q !== T) { enc = new Float32Array(1024 * T); for (let q = 0; q < 1024; q++) enc.set(x.subarray(q * Q, q * Q + T), q * T); }
    const ws = palavras(await decodificar(s, enc, T)).map(w => ({ ...w, de: e.t0 + w.de, ate: Math.min(e.ate, e.t0 + w.ate) })).filter(w => w.de <= e.j.ate + .6); solta(Object.values(e.v)); e.v = null; S.push(...ws); self.postMessage({ parte: ws, de: e.j.de, ate: e.j.ate }); anda((n + .7 * (i + 1) / E.length) / (n + .7)); }
  await s.release(); diz(`${J.length} janela(s) em ${((performance.now() - t0) / 1000).toFixed(1)} s`); return S;
}

self.onmessage = async ({ data: { audio, voz, soBaixar } }) => {
  try {
    ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.wasm.wasmPaths = aqui('ort/'); ort.env.logLevel = 'error';
    await lerVocab(); await baixarTudo(); if (soBaixar) return self.postMessage({ ok: true });
    self.postMessage({ ouvindo: .02 }); let ws = await ouvirTudo(janelas(voz, { max: 28, pausa: 2.5 }), audio, p => self.postMessage({ ouvindo: .02 + p * .9 }));
    ws.sort((a, b) => a.de - b.de); let faltas = faltasDeVerdade(audio, semTexto(voz, ws, { min: 1 }), ws);
    if (faltas.length) { const n0 = faltas.length, r = (await ouvirTudo(janelas(faltas, { max: 12, pausa: .5 }), audio, p => self.postMessage({ ouvindo: .92 + p * .08, conferindo: true }))).filter(w => { const c = (w.de + w.ate) / 2; return faltas.some(([a, b]) => c >= a - .15 && c <= b + .15) && !ws.some(x => x.de < w.ate - .02 && x.ate > w.de + .02); });
      ws.push(...r); ws.sort((a, b) => a.de - b.de); faltas = faltasDeVerdade(audio, semTexto(voz, ws, { min: 1 }), ws); diz(`conferência: ${n0} trecho(s) sem texto, ${r.length} palavra(s) recuperada(s), ${faltas.length} ainda sem texto`); }
    for (let i = 1; i < ws.length; i++) if (ws[i - 1].ate > ws[i].de) ws[i - 1].ate = Math.max(ws[i - 1].de + .05, ws[i].de);
    self.postMessage({ ok: true, ws, faltas, palavra: true, mb: 0 });
  } catch (e) { self.postMessage({ erro: String(e?.message || e), mb: 0 }); }
};
