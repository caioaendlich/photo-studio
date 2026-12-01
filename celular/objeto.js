// Caio 01/12/2026: detecção de objeto pelo toque dentro do celular, sem o Mac. Um toque em qualquer objeto da foto e o
// modelo (SAM 2.1 tiny, em celular/objeto-worker.js) devolve o recorte dele. O worker é encerrado ao terminar, para
// devolver a memória ao aparelho. aoAvisar(texto) recebe as fases (carregando, procurando).
export function objetoNoPonto(blob, x, y, aoAvisar) {
  return new Promise((ok, falha) => {
    const w = new Worker(new URL('./objeto-worker.js', import.meta.url), { type: 'module' });
    const fim = (fn, v) => { try { w.terminate(); } catch (e) {} fn(v); };
    w.onerror = e => fim(falha, new Error('O detector de objetos parou: ' + (e.message || 'falta de memória ou de internet')));
    w.onmessage = ev => {
      const r = ev.data;
      if (r.fase) { if (aoAvisar) aoAvisar(r.fase); return; }
      if (r.erro) return fim(falha, new Error(r.erro));
      const cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h; const g = cv.getContext('2d'), im = g.createImageData(r.w, r.h), a = r.alfa;
      for (let i = 0; i < a.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = a[i]; }
      g.putImageData(im, 0, 0);
      fim(ok, { name: 'Objeto tocado', kind: 'object', mask: cv.toDataURL('image/png'), picoMB: r.picoMB });
    };
    w.postMessage({ blob, x, y, base: new URL('./tf/', import.meta.url).href });
  });
}
