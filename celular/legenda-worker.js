// Legenda automática (Whisper) fora da tela principal. Claude, 02/12/2026, depois de o Safari do iPhone de Caio fechar a
// página ao carregar o modelo de fala dentro dela. Num worker a memória do modelo volta inteira quando ele é encerrado,
// e o áudio entra em trechos de até 29 s cortados no silêncio, um por vez, para o pico de memória não crescer com o vídeo.
const mems = new Set();
const guarda = r => { try { const i = r.instance || r; for (const v of Object.values(i.exports || {})) if (v instanceof WebAssembly.Memory) mems.add(v); } catch (e) {} return r; };
const oi = WebAssembly.instantiate.bind(WebAssembly), os = WebAssembly.instantiateStreaming && WebAssembly.instantiateStreaming.bind(WebAssembly);
WebAssembly.instantiate = async (...a) => guarda(await oi(...a));
if (os) WebAssembly.instantiateStreaming = async (...a) => guarda(await os(...a));
try { const OM = WebAssembly.Memory; WebAssembly.Memory = function (d) { const m = new OM(d); mems.add(m); return m; }; WebAssembly.Memory.prototype = OM.prototype; } catch (e) {}
const mb = () => { let t = 0; for (const m of mems) { try { t += m.buffer.byteLength; } catch (e) {} } return Math.round(t / 1e6); };
const norm = w => String(w.w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function repetidoEm(ws, i) { for (let n = 1; n <= 5; n++) { if (i - 2 * n < 0) continue; let ig = true; for (let k = 0; k < n; k++) if (norm(ws[i - n + k]) !== norm(ws[i - 2 * n + k]) || norm(ws[i - n + k]) !== norm(ws[i - 3 * n + k] || { w: '#' })) { ig = false; break; } if (ig) return true; } return false; }
function plausivel(ws, T) { if (!ws.length) return true; if (ws.length / Math.max(1, T) > 4.5) return false; if (ws.some(w => w.de > T + .5)) return false; let rep = 0; for (let i = 0; i < ws.length; i++) if (repetidoEm(ws, i)) rep++; return rep < 3; }
function cortes(a, sr) { // trechos de até 29 s, cortando no ponto mais silencioso dos últimos 5 s
  const out = [], MAX = 29 * sr, JAN = Math.round(.25 * sr); let ini = 0;
  while (ini < a.length) { let fim = Math.min(a.length, ini + MAX);
    if (fim < a.length) { let melhor = fim, menor = Infinity; for (let p = fim - 5 * sr; p + JAN <= fim; p += JAN >> 1) { let e = 0; for (let i = p; i < p + JAN; i += 4) e += a[i] * a[i]; if (e < menor) { menor = e; melhor = p + (JAN >> 1); } } fim = melhor; }
    out.push([ini, fim]); ini = fim; }
  return out;
}
// Sinal relativo do decodificador local. Só são guardados caracteres e margens,
// jamais tensores ou trechos de áudio. Outras versões podem não expor logits.
function medirEscolhas(tr) {
  const letras=[], valores=[];
  const normal=s=>s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'');
  function observar(beams) {
    try {
      const b=beams[0],id=b.output_token_ids.at(-1), tensor=b.prev_model_outputs?.logits;
      if(!tensor)return;
      const chars=normal(tr.tokenizer.decode([id],{skip_special_tokens:true}));
      if(!chars)return;
      const z=tensor.data,ini=z.length-tensor.dims.at(-1),v=z[ini+id];
      if(!Number.isFinite(v))return;
      let soma=0;
      for(let j=ini;j<z.length;j++)if(z[j]>v-20)soma+=Math.exp(z[j]-v);
      const nota=Math.round(100/soma);
      for(const ch of chars){letras.push(ch);valores.push(nota)}
    } catch {} // uma métrica opcional nunca pode interromper a legenda
  }
  function alinhar(ws) {
    const txt=letras.join('');let pos=0;
    for(const w of ws){
      const x=normal(w.w); if(!x)continue;
      const i=txt.indexOf(x,pos);
      if(i<0||i>pos+12)continue;
      pos=i+x.length;
      const v=valores.slice(i,pos);
      w.sinal=Math.min(...v);
      w.media=Math.round(v.reduce((a,b)=>a+b,0)/v.length);
    }
  }
  return {observar,alinhar};
}
self.onmessage = async ev => {
  const { audio, modelo, base, motor, semPalavra } = ev.data, sr = 16000, diz = (etapa, extra = {}) => self.postMessage({ etapa, mb: mb(), ...extra });
  try {
    // Motor: transformers.js 2.17 com onnxruntime 1.14 (wasm pequeno, sem Asyncify). O Safari 26.2+ (iOS 26) estoura a memória
    // ao compilar o wasm dos onnxruntime novos e o iPhone fecha a página (WebKit bug 304810, onnxruntime issue 26827).
    let tr, ultimo = 0, palavra = !semPalavra;
    const prog = p => { if (p.status === 'progress' && p.total && Date.now() - ultimo > 200) { ultimo = Date.now(); self.postMessage({ baixando: p.loaded / p.total }); } else if (p.status === 'done' && /onnx$/.test(p.file || '')) diz('baixado ' + String(p.file || '').split('/').pop()); };
    if (motor === 'v3') { const T = await import('./tf/transformers.min.js'); T.env.allowLocalModels = false; T.env.backends.onnx.wasm.numThreads = 1;
      T.env.backends.onnx.wasm.wasmPaths = { mjs: base + 'ort-wasm-simd-threaded.mjs', wasm: base + 'ort-wasm-simd-threaded.wasm' };
      diz('programa de fala aberto (v3, wasm simples)');
      tr = await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-' + modelo, { dtype: 'q8', device: 'wasm', session_options: { enableCpuMemArena: false, enableMemPattern: false }, progress_callback: prog });
    } else { const T = await import('./tf2/transformers.min.js'); T.env.allowLocalModels = false; T.env.backends.onnx.wasm.numThreads = 1; T.env.backends.onnx.wasm.proxy = false;
      T.env.backends.onnx.wasm.wasmPaths = base.replace(/tf\/$/, 'tf2/');
      diz('programa de fala aberto (v2)');
      const SO = { enableCpuMemArena: false, enableMemPattern: false };
      if (!palavra) tr = await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-' + modelo, { quantized: true, session_options: SO, progress_callback: prog });
      else try { tr = await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-' + modelo, { quantized: true, session_options: SO, revision: 'output_attentions', progress_callback: prog }); }
      catch (e) { diz('sem a versão palavra a palavra: ' + (e.message || e)); palavra = false; tr = await T.pipeline('automatic-speech-recognition', 'Xenova/whisper-' + modelo, { quantized: true, session_options: SO, progress_callback: prog }); } }
    diz('modelo ' + modelo + ' aberto');
    const op = { language: 'portuguese', task: 'transcribe' }, ws = [], cs = cortes(audio, sr);
    for (let k = 0; k < cs.length; k++) { const [a, b] = cs[k], t0 = a / sr, T1 = (b - a) / sr, tre = audio.subarray(a, b); let w = null, modo = 'palavra';
      self.postMessage({ ouvindo: k / cs.length, k, n: cs.length });
      const sinais=medirEscolhas(tr);
      const medir=motor==='v2'?{callback_function:sinais.observar}:{};
      if (palavra) try { const r = await tr(tre, { ...op, ...medir, return_timestamps: 'word' });
        w = (r.chunks || []).map(c => ({ w: c.text.trim(), de: c.timestamp[0] ?? 0, ate: c.timestamp[1] ?? ((c.timestamp[0] ?? 0) + .3) })).filter(x => x.w); } catch (e) { diz('trecho ' + (k + 1) + ': palavra a palavra falhou: ' + (e.message || e)); w = null; }
      if (!w || !plausivel(w, T1)) { modo = 'frase'; w = [];
        const outros=medirEscolhas(tr);
        const r = await tr(tre, { ...op, ...(motor==='v2'?{callback_function:outros.observar}:{}), return_timestamps: true }); let ant = '';
        for (const c of (r.chunks || [{ text: r.text, timestamp: [0, T1] }])) { const txt = c.text.trim(); if (!txt || txt === ant) continue; ant = txt;
          const ps = txt.split(/\s+/).filter(Boolean), x = c.timestamp[0] || 0, y = Math.min(T1, c.timestamp[1] ?? x + ps.length * .35), pes = ps.map(p => p.length + 2), tot = pes.reduce((p, q) => p + q, 0); let acc = 0;
          ps.forEach((p, i) => { const de = x + (y - x) * acc / tot; acc += pes[i]; w.push({ w: p, de, ate: x + (y - x) * acc / tot }); }); }
        outros.alinhar(w);
        if (!plausivel(w, T1)) w = w.filter((x, i) => !repetidoEm(w, i)); }
      else sinais.alinhar(w);
      for (const x of w) if (x.de < T1) ws.push({ ...x, de: t0 + x.de, ate: t0 + Math.min(T1, Math.max(x.ate, x.de + .08)) });
      diz('trecho ' + (k + 1) + ' de ' + cs.length + ' ouvido (' + modo + ', ' + w.length + ' palavras)'); }
    self.postMessage({ ok: true, ws, mb: mb() });
  } catch (e) { self.postMessage({ erro: (e && e.message) || String(e), mb: mb() }); }
};
