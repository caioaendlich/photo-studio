import { novoId } from './estado.js';

let db = null;
function abrirDB() { if (db) return db; db = new Promise((ok, no) => { const r = indexedDB.open('media-studio-video', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('Banco ocupado')); }); return db; }
async function dbPut(k, v) { const d = await abrirDB(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); }
// Evita duplicar o vídeo inteiro na RAM se o Safari recusar o File.
async function guardarArquivo(k, rec) {
  try { await dbPut(k, rec); return; }
  catch (erro) {
    if (!rec.file || erro?.name === 'QuotaExceededError' || erro?.name === 'SecurityError') throw erro;
    const f = rec.file, tipo = f.type || 'video/mp4';
    const dir = await navigator.storage?.getDirectory?.().catch(()=>null);
    if (dir) {
      const nome = 'ms-' + crypto.randomUUID();
      try {
        const h = await dir.getFileHandle(nome,{create:true});
        await f.stream().pipeTo(await h.createWritable());
        if ((await h.getFile()).size !== f.size) throw new Error('Cópia incompleta');
        await dbPut(k, {...rec, file:null, opfs:nome, tipo});
        return;
      } catch (e) {
        await dir.removeEntry(nome).catch(()=>{});
        if (e.name === 'QuotaExceededError') throw e;
      }
    }
    if (f.size > 32*1024*1024) throw erro;
    await dbPut(k,{...rec,file:null,bytes:await f.arrayBuffer(),tipo});
  }
}
async function lerMidia(k) {
  const rec = await dbGet(k);
  if (rec?.opfs) {
    try {
      const dir = await navigator.storage.getDirectory();
      rec.file = new File([await (await dir.getFileHandle(rec.opfs)).getFile()],rec.nome,{type:rec.tipo});
    } catch { return null; }
  }
  return midiaDoRegistro(rec);
}
async function apagarMidia(k) {
  const rec = await dbGet(k);
  if (rec?.opfs?.startsWith('ms-')) {
    const dir = await navigator.storage.getDirectory();
    await dir.removeEntry(rec.opfs).catch(()=>{});
  }
  await dbDel(k);
}
function midiaDoRegistro(r) { if (!r) return r; const nome = r.nome || 'video.mp4', tipo = r.tipo || r.file?.type || 'video/mp4';
  if (r.bytes) r.file = new File([r.bytes], nome, { type: tipo }); else if (r.file && !(r.file instanceof File) && typeof File === 'function') r.file = new File([r.file], nome, { type: tipo }); return r; }
async function dbGet(k) { const d = await abrirDB(); return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function dbDel(k) { const d = await abrirDB(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); }
async function lerLista() { try { return (await dbGet('projs')) || []; } catch { return []; } }
async function migrar() { // o projeto único das versões anteriores vira o primeiro da lista
  try { if ((await lerLista()).length) return; const s = await dbGet('projeto'); if (!s) return; const p = JSON.parse(s);
    if (p.clipes?.length || p.textos?.length) { const id = novoId('p'); p.nome = p.nome || 'Projeto anterior'; await dbPut('proj:' + id, JSON.stringify(p));
      await dbPut('projs', [{ id, nome: p.nome, atualizado: Date.now(), dur: 0, n: p.clipes.length, capa: '' }]); }
    await dbDel('projeto'); } catch (e) { console.warn(e); }
}

// Coisas que o app consegue refazer (cópia leve, fala já ouvida) ficam num banco à parte: não pesam na cópia de segurança.
let dbR = null; const abrirR = () => dbR ||= new Promise((ok, no) => { const r = indexedDB.open('media-studio-refaz', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => { dbR = null; no(r.error); }; });
const comR = async (modo, f) => { const d = await abrirR(); return new Promise((ok, no) => { const t = d.transaction('kv', modo), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q?.result); t.onabort = t.onerror = () => no(t.error); }); };
const refazPor = (k, v) => comR('readwrite', s => s.put(v, k)), refazLer = k => comR('readonly', s => s.get(k)), refazTirar = k => comR('readwrite', s => s.delete(k));
// Guarda no máximo 1,5 GB de cópias leves; sai primeiro a que está há mais tempo sem abrir.
async function guardarLeve(id, reg) { const idx = (await refazLer('leves')) || []; const L = [{ id, t: Date.now(), n: reg.blob.size }, ...idx.filter(x => x.id !== id)]; let soma = 0; const fica = []; for (const x of L) { soma += x.n; if (soma < 1.5e9 || x.id === id) fica.push(x); else await refazTirar('leve:' + x.id).catch(() => {}); } try { await refazPor('leve:' + id, reg); } catch (e) { if (reg.blob.size > 2e8) throw e; const { blob, ...r } = reg; await refazPor('leve:' + id, { ...r, bytes: await blob.arrayBuffer() }); }   // Safari que não guarda Blob aceita os bytes
  await refazPor('leves', fica); }
async function tirarRefaz(id) { await refazTirar('leve:' + id).catch(() => {}); await refazTirar('fala:' + id).catch(() => {}); const idx = (await refazLer('leves').catch(() => null)) || []; await refazPor('leves', idx.filter(x => x.id !== id)).catch(() => {}); }

export { db, abrirDB, dbPut, guardarArquivo, lerMidia, apagarMidia, midiaDoRegistro, dbGet, dbDel, lerLista, migrar, refazPor, refazLer, guardarLeve, tirarRefaz };
