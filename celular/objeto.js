// Caio 01/12/2026: detecção de objeto pelo toque dentro do celular, sem o Mac. Um toque em qualquer objeto da foto e o
// modelo (SAM 2.1 tiny, em celular/objeto-worker.js) devolve o recorte dele. O worker é encerrado ao terminar, para
// devolver a memória ao aparelho. aoAvisar(texto) recebe as fases (carregando, procurando).
// Diário: cada etapa fica gravada no aparelho ANTES de acontecer. Se o Safari derrubar a página no meio (falta de
// memória), na próxima abertura o app sabe em que etapa parou e mostra isso, em vez de o erro sumir sem deixar rastro.
const CHAVE = 'ms-objeto-diario';
const gravar = d => { try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) {} };
export function diarioAnterior() { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; } }
export function limparDiario() { try { localStorage.removeItem(CHAVE); } catch (e) {} }
export function objetoNoPonto(blob, x, y, aoAvisar) {
  const t0 = Date.now(), d = { quando: new Date().toISOString(), etapa: 'começou', fim: null, aparelho: navigator.userAgent, memoriaGB: navigator.deviceMemory || null, fotoKB: Math.round((blob.size || 0) / 1024) };
  gravar(d);
  return new Promise((ok, falha) => {
    let w;
    try { w = new Worker(new URL('./objeto-worker.js', import.meta.url), { type: 'module' }); }
    catch (e) { d.fim = 'erro'; d.erro = 'não abriu o worker: ' + e.message; gravar(d); return falha(new Error('O detector não abriu neste aparelho: ' + e.message)); }
    const fim = (fn, v) => { try { w.terminate(); } catch (e) {} d.segundos = Math.round((Date.now() - t0) / 100) / 10; gravar(d); fn(v); };
    w.onerror = e => { d.fim = 'erro'; d.erro = e.message || 'erro no worker'; fim(falha, new Error('O detector de objetos parou na etapa "' + d.etapa + '": ' + (e.message || 'sem mensagem'))); };
    w.onmessage = ev => {
      const r = ev.data;
      if (r.etapa) { d.etapa = r.etapa; d.aos = Math.round((Date.now() - t0) / 100) / 10; gravar(d); }
      if (r.fase) { if (aoAvisar) aoAvisar(r.fase); }
      if (r.etapa || r.fase) return;
      if (r.erro) { d.fim = 'erro'; d.erro = r.erro; return fim(falha, new Error(r.erro)); }
      const cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h; const g = cv.getContext('2d'), im = g.createImageData(r.w, r.h), a = r.alfa;
      for (let i = 0; i < a.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = a[i]; }
      g.putImageData(im, 0, 0);
      d.fim = 'ok'; d.etapa = 'pronto';
      fim(ok, { name: 'Objeto tocado', kind: 'object', mask: cv.toDataURL('image/png'), picoMB: r.picoMB });
    };
    w.postMessage({ blob, x, y, base: new URL('./tf/', import.meta.url).href });
  });
}
