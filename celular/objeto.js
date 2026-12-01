// Caio 01/12/2026: detecção de objeto pelo toque dentro do celular, sem o Mac.
// Um toque no objeto e o modelo SAM (SlimSAM, Apache-2.0, via transformers.js) devolve o recorte dele.
// O modelo é baixado do Hugging Face na primeira vez (cerca de 15 MB) e fica guardado no aparelho.
let pronto = null;
async function carregar() {
  if (!pronto) pronto = (async () => {
    const T = await import('./tf/transformers.min.js');
    T.env.allowLocalModels = false;
    T.env.backends.onnx.wasm.wasmPaths = new URL('./tf/', import.meta.url).href;
    T.env.backends.onnx.wasm.numThreads = 1;
    const id = 'Xenova/slimsam-77-uniform';
    const [model, processor] = await Promise.all([T.SamModel.from_pretrained(id, { dtype: 'q8', device: 'wasm' }), T.AutoProcessor.from_pretrained(id)]);
    return { T, model, processor };
  })().catch(e => { pronto = null; throw new Error('Não consegui carregar o detector de objetos (precisa de internet na primeira vez): ' + (e.message || e)); });
  return pronto;
}
export async function objetoNoPonto(blob, x, y) {
  const { T, model, processor } = await carregar();
  const img = await T.RawImage.fromBlob(blob), W = img.width, H = img.height;
  const inputs = await processor(img, { input_points: [[[Math.round(x * W), Math.round(y * H)]]] });
  const out = await model(inputs);
  const masks = await processor.post_process_masks(out.pred_masks, inputs.original_sizes, inputs.reshaped_input_sizes);
  const m = masks[0], d = m.data, dims = m.dims, k = dims[dims.length - 3], h = dims[dims.length - 2], w = dims[dims.length - 1], n = w * h;
  const notas = Array.from(out.iou_scores.data).slice(0, k);
  // entre as propostas, a maior entre as de nota próxima da melhor: pega o objeto inteiro (moldura e papel), não um pedaço
  const cands = [];
  for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < n; i++) if (d[c * n + i]) a++; if (a / n > .003 && a / n < .6) cands.push({ c, a, nota: notas[c] }); }
  if (!cands.length) throw new Error('Não achei um objeto nesse ponto. Toque no meio dele.');
  const melhor = Math.max(...cands.map(q => q.nota)), esc = cands.filter(q => q.nota >= melhor - .08).sort((p, q) => q.a - p.a)[0];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h);
  for (let i = 0; i < n; i++) { const v = d[esc.c * n + i] ? 255 : 0; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = v; }
  g.putImageData(im, 0, 0);
  return { name: 'Objeto tocado', kind: 'object', mask: cv.toDataURL('image/png') };
}
