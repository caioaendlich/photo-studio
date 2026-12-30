// Escreve a fala. Whisper no próprio aparelho, uma janela curta por vez, sempre cortada no silêncio.
// Depois de ouvir tudo, confere: onde há voz e não há palavra, ouve de novo sozinho, em outro volume. O que ainda assim
// ficar sem texto volta marcado para a tela, nunca some calado.
import { janelas, audioDaJanela, semTexto, inventada, plausivel, repete, lim, faltasDeVerdade } from './voz.js';
const SR = 16000, mems = new Set();
try { const OM = WebAssembly.Memory; WebAssembly.Memory = function (d) { const m = new OM(d); mems.add(m); return m; }; WebAssembly.Memory.prototype = OM.prototype; } catch {}
const mb = () => { let t = 0; for (const m of mems) try { t += m.buffer.byteLength; } catch {} return Math.round(t / 1e6); };
const diz = (etapa, x = {}) => self.postMessage({ etapa, mb: mb(), ...x });
const nm = s => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

// Segurança de cada palavra segundo o próprio modelo. Só números ficam guardados, nunca o áudio.
function medidor(tr) { const L = [], V = [];
  return { ouvir(beams) { try { const b = beams[0], id = b.output_token_ids.at(-1), t = b.prev_model_outputs?.logits; if (!t) return; const c = nm(tr.tokenizer.decode([id], { skip_special_tokens: true })); if (!c) return;
      const z = t.data, i0 = z.length - t.dims.at(-1), v = z[i0 + id]; if (!Number.isFinite(v)) return; let s = 0; for (let j = i0; j < z.length; j++) if (z[j] > v - 20) s += Math.exp(z[j] - v); const n = Math.round(100 / s); for (const ch of c) { L.push(ch); V.push(n); } } catch {} },
    por(ws) { const t = L.join(''); let p = 0; for (const w of ws) { const x = nm(w.w); if (!x) continue; const i = t.indexOf(x, p); if (i < 0 || i > p + 14) continue; p = i + x.length; const v = V.slice(i, p); w.sinal = Math.min(...v); w.media = Math.round(v.reduce((a, b) => a + b, 0) / v.length); } } }; }

async function abrir({ motor, modelo, palavra, base }) {
  let ult = 0; const prog = p => { if (p.status === 'progress' && p.total && Date.now() - ult > 150) { ult = Date.now(); self.postMessage({ baixando: p.loaded / p.total, arquivo: p.file }); } };
  if (motor === 'v3') { const T = await import('../../celular/tf/transformers.min.js'); T.env.allowLocalModels = false; T.env.backends.onnx.wasm.numThreads = 1; T.env.backends.onnx.wasm.wasmPaths = { mjs: base + 'tf/ort-wasm-simd-threaded.mjs', wasm: base + 'tf/ort-wasm-simd-threaded.wasm' };
    return { tr: await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-' + modelo, { dtype: 'q8', device: 'wasm', session_options: { enableCpuMemArena: false, enableMemPattern: false }, progress_callback: prog }), palavra: false, mede: false }; }
  const T = await import('../../celular/tf2/transformers.min.js'); T.env.allowLocalModels = false; T.env.backends.onnx.wasm.numThreads = 1; T.env.backends.onnx.wasm.proxy = false; T.env.backends.onnx.wasm.wasmPaths = base + 'tf2/';
  const op = { quantized: true, session_options: { enableCpuMemArena: false, enableMemPattern: false }, progress_callback: prog }, id = 'Xenova/whisper-' + modelo;
  if (palavra) try { return { tr: await T.pipeline('automatic-speech-recognition', id, { ...op, revision: 'output_attentions' }), palavra: true, mede: true }; } catch (e) { diz('sem o modelo palavra a palavra: ' + (e.message || e)); }
  return { tr: await T.pipeline('automatic-speech-recognition', id, op), palavra: false, mede: true };
}

// Uma janela: tenta palavra a palavra; se vier vazio, inventado ou repetido, tenta por frase.
async function ouvir(M, j, audio, soFrase) {
  const { audio: a, de: t0, ate } = audioDaJanela(audio, j, SR), D = a.length / SR, base = { language: 'portuguese', task: 'transcribe' };
  const arruma = ws => ws.map(w => ({ ...w, de: t0 + w.de, ate: Math.min(ate, t0 + Math.max(w.ate, w.de + .08)) })).filter(w => w.de >= j.de - .45 && w.de <= j.ate + .35);
  if (M.palavra && !soFrase) try { const m = medidor(M.tr), r = await M.tr(a, { ...base, return_timestamps: 'word', callback_function: m.ouvir });
    const ws = (r.chunks || []).map(c => ({ w: c.text.trim(), de: c.timestamp[0] ?? 0, ate: c.timestamp[1] ?? (c.timestamp[0] ?? 0) + .3 })).filter(w => w.w); m.por(ws);
    if (plausivel(ws, D) && !inventada(ws, D)) return arruma(ws); } catch (e) { diz('palavra a palavra falhou em ' + j.de.toFixed(1) + ' s: ' + (e.message || e)); }
  const m = medidor(M.tr), r = await M.tr(a, { ...base, return_timestamps: true, ...(M.mede ? { callback_function: m.ouvir } : {}) }), ws = []; let ant = '';
  for (const c of r.chunks?.length ? r.chunks : [{ text: r.text || '', timestamp: [0, D] }]) { const tx = c.text.trim(); if (!tx || tx === ant) continue; ant = tx;
    const ps = tx.split(/\s+/), x = c.timestamp[0] || 0, y = Math.min(D, c.timestamp[1] ?? D), pes = ps.map(p => p.length + 2), s = pes.reduce((p, q) => p + q, 0); let q = 0;
    ps.forEach((p, i) => { const de = x + (y - x) * q / s; q += pes[i]; ws.push({ w: p, de, ate: x + (y - x) * q / s }); }); }
  if (M.mede) m.por(ws); if (repete(ws) >= 3 || inventada(ws, D) || !plausivel(ws, D)) return [];
  return naVoz(arruma(ws), j.vozes);
}
// Sem o tempo de cada palavra, elas se distribuem só onde existe voz, e não por cima das pausas.
function naVoz(ws, vozes) { if (!ws.length || !vozes.length) return ws; const T = vozes.reduce((s, [a, b]) => s + b - a, 0), pes = ws.map(w => w.w.length + 2), S = pes.reduce((a, b) => a + b, 0);
  const em = u => { let x = lim(u, 0, 1) * T; for (const [a, b] of vozes) { if (x <= b - a + 1e-6) return a + x; x -= b - a; } return vozes.at(-1)[1]; }; let q = 0; return ws.map((w, i) => { const de = em(q / S + 1e-4); q += pes[i]; return { ...w, de, ate: Math.max(de + .1, em(q / S - 1e-4)) }; }); }

self.onmessage = async ({ data: { audio, voz, prontas = [], cfg, base } }) => {
  try {
    const M = await abrir({ ...cfg, base }); diz('modelo ' + cfg.modelo + ' aberto');
    const ws = [...prontas], falta0 = prontas.length ? voz.filter(([a, b]) => !prontas.some(w => w.de >= a - .3 && w.de <= b)) : voz, J = janelas(falta0);
    for (const [k, j] of J.entries()) { self.postMessage({ ouvindo: k / J.length * .85, k, n: J.length }); const r = await ouvir(M, j, audio); ws.push(...r); self.postMessage({ parte: r, de: j.de, ate: j.ate }); diz(`janela ${k + 1} de ${J.length} (${j.de.toFixed(1)} a ${j.ate.toFixed(1)} s): ${r.length} palavras`); }
    // Conferência. Duas voltas: primeiro o trecho sozinho, depois por frase e com mais folga em volta.
    ws.sort((a, b) => a.de - b.de); let faltas = faltasDeVerdade(audio, semTexto(voz, ws), ws), salvas = 0; const n0 = faltas.length;
    for (let v = 0; v < 2 && faltas.length; v++) { const F = janelas(faltas, { max: v ? 6 : 9, pausa: v ? .3 : .6 });
      for (const [k, j] of F.entries()) { self.postMessage({ ouvindo: .85 + .15 * (v + k / F.length) / 2, conferindo: true, k, n: F.length });
        const r = (await ouvir(M, j, audio, v === 1)).filter(w => { const c = (w.de + w.ate) / 2; return faltas.some(([a, b]) => c >= a - .15 && c <= b + .15) && !ws.some(x => x.de < w.ate - .02 && x.ate > w.de + .02); }); if (r.length) { salvas += r.length; ws.push(...r); self.postMessage({ parte: r, de: j.de, ate: j.ate }); } }
      ws.sort((a, b) => a.de - b.de); faltas = faltasDeVerdade(audio, semTexto(voz, ws), ws); }
    if (n0) diz(`conferência: ${n0} trecho(s) com voz sem texto, ${salvas} palavra(s) recuperada(s), ${faltas.length} ainda sem texto`);
    ws.sort((a, b) => a.de - b.de); for (let i = 1; i < ws.length; i++) if (ws[i - 1].ate > ws[i].de) ws[i - 1].ate = Math.max(ws[i - 1].de + .05, ws[i].de);
    self.postMessage({ ok: true, ws, faltas, palavra: M.palavra, mb: mb() });
  } catch (e) { self.postMessage({ erro: String(e?.message || e), mb: mb() }); }
};
