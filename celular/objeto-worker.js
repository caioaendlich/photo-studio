// Detector de objeto pelo toque, rodando fora da tela principal (Caio 01/12/2026).
// SAM 2.1 tiny (Apache-2.0) via transformers.js. Fica num worker para a página não travar e para a memória do modelo
// ser devolvida inteira quando o worker é encerrado (no iPhone a primeira versão, com SlimSAM na própria página, passava
// de 900 MB e o Safari recarregava a página).
const mems = new Set();
const guarda = r => { try { const i = r.instance || r; for (const v of Object.values(i.exports || {})) if (v instanceof WebAssembly.Memory) mems.add(v); } catch (e) {} return r; };
const oi = WebAssembly.instantiate.bind(WebAssembly), os = WebAssembly.instantiateStreaming && WebAssembly.instantiateStreaming.bind(WebAssembly);
WebAssembly.instantiate = async (...a) => guarda(await oi(...a));
if (os) WebAssembly.instantiateStreaming = async (...a) => guarda(await os(...a));
let pico = 0; const medir = () => { let t = 0; for (const m of mems) { try { t += m.buffer.byteLength; } catch (e) {} } if (t > pico) pico = t; return t; };
setInterval(medir, 25);

self.onmessage = async ev => {
  const { blob, x, y, base } = ev.data;
  try {
    const T = await import('./tf/transformers.min.js');
    T.env.allowLocalModels = false;
    // wasm simples (sem Asyncify): o "jsep" derruba a página no Safari 26.2+ (WebKit bug 304810)
    T.env.backends.onnx.wasm.wasmPaths = { mjs: base + 'ort-wasm-simd-threaded.mjs', wasm: base + 'ort-wasm-simd-threaded.wasm' };
    T.env.backends.onnx.wasm.numThreads = 1;
    const id = 'onnx-community/sam2.1-hiera-tiny-ONNX';
    self.postMessage({ etapa: 'programa aberto', fase: 'Carregando o detector de objetos… (na primeira vez baixa cerca de 50 MB)' });
    const model = await T.Sam2Model.from_pretrained(id, { dtype: 'q4', device: 'wasm', session_options: { enableCpuMemArena: false, enableMemPattern: false } });
    const processor = await T.AutoProcessor.from_pretrained(id);
    self.postMessage({ etapa: 'modelo aberto', fase: 'Procurando o objeto tocado…' });
    const img = await T.RawImage.fromBlob(blob), W = img.width, H = img.height;
    const inputs = await processor(img, { input_points: [[[[Math.round(x * W), Math.round(y * H)]]]], input_labels: [[[1]]] });
    self.postMessage({ etapa: 'foto preparada, calculando' });
    const out = await model(inputs);
    self.postMessage({ etapa: 'cálculo feito' });
    const masks = await processor.post_process_masks(out.pred_masks, inputs.original_sizes, inputs.reshaped_input_sizes);
    const m = masks[0], d = m.data, dims = m.dims, k = dims[dims.length - 3], h = dims[dims.length - 2], w = dims[dims.length - 1], n = w * h;
    const notas = Array.from(out.iou_scores.data).slice(0, k);
    // entre as propostas, a maior entre as de nota próxima da melhor: o objeto inteiro, não um pedaço dele
    const cands = [];
    for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < n; i++) if (d[c * n + i]) a++; if (a / n > .003 && a / n < .6) cands.push({ c, a, nota: notas[c] }); }
    if (!cands.length) throw new Error('Não achei um objeto nesse ponto. Toque no meio dele.');
    const melhor = Math.max(...cands.map(q => q.nota)), esc = cands.filter(q => q.nota >= melhor - .08).sort((p, q) => q.a - p.a)[0];
    const alfa = new Uint8Array(n); for (let i = 0; i < n; i++) alfa[i] = d[esc.c * n + i] ? 255 : 0;
    medir();
    self.postMessage({ ok: true, w, h, alfa, picoMB: Math.round(pico / 1e6), nota: esc.nota }, [alfa.buffer]);
  } catch (e) { self.postMessage({ erro: (e && e.message) || String(e) }); }
};
