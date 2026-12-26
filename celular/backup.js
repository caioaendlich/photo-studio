// Cópia de segurança de tudo que o Media Studio guarda no aparelho (Foto e Vídeo), num arquivo só.
// Motivo (Caio, 24/11/2026): apagar o atalho da tela inicial apagou um projeto, porque o iPhone guarda os dados por
// atalho. Com a cópia, trocar de atalho, de aparelho ou passar para o app nativo não perde nada.
// Formato .mediastudio: "MSBK1\n" + tamanho do cabeçalho (4 bytes) + cabeçalho JSON + bytes das mídias em sequência.
// O cabeçalho guarda cada banco, cada loja e cada registro; Blob e File viram {__blob: n} e voltam iguais.
const BANCOS = ['media-studio-video', 'photo-studio'];
const MAGICO = 'MSBK1\n';

const abrir = nome => new Promise((ok, no) => { const r = indexedDB.open(nome); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onupgradeneeded = () => {}; });
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

async function incluirArquivo(v) {
  // O WebKit privado pode aceitar a mídia apenas em bytes no IndexedDB.
  // Na cópia ela volta a ser um arquivo real, fora do cabeçalho JSON.
  if (v?.bytes instanceof ArrayBuffer) {
    const {bytes, ...rec} = v;
    rec.file = new File([bytes],v.nome || 'video.mp4',{type:v.tipo || 'video/mp4'});
    return rec;
  }
  if (typeof v?.opfs !== 'string' || !v.opfs.startsWith('ms-')) return v;
  const dir = await navigator.storage.getDirectory();
  const h = await dir.getFileHandle(v.opfs);
  const {opfs, ...rec} = v;
  rec.file = new File([await h.getFile()],v.nome,{type:v.tipo});
  return rec;
}
function trocar(v, blobs) { // tira Blob e File do valor, guardando a ordem
  if (v instanceof Blob) { blobs.push(v); return { __blob: blobs.length - 1, type: v.type, name: v.name || null, mod: v.lastModified || null }; }
  if (Array.isArray(v)) return v.map(x => trocar(x, blobs));
  if (v && typeof v === 'object' && v.constructor === Object) { const o = {}; for (const k in v) o[k] = trocar(v[k], blobs); return o; }
  return v;
}
function devolver(v, pegar) {
  if (Array.isArray(v)) return v.map(x => devolver(x, pegar));
  if (v && typeof v === 'object') { if ('__blob' in v) return pegar(v); const o = {}; for (const k in v) o[k] = devolver(v[k], pegar); return o; }
  return v;
}

export async function gerarCopia(aoProgredir = () => {}) {
  const blobs = [], cab = { versao: 1, criado: new Date().toISOString(), bancos: [] };
  for (const nome of BANCOS) {
    let db; try { db = await abrir(nome); } catch { continue; }
    const lojas = [...db.objectStoreNames], b = { nome, versao: db.version, lojas: [] };
    for (const loja of lojas) {
      const t = db.transaction(loja), s = t.objectStore(loja), chaves = await req(s.getAllKeys()), valores = await req(s.getAll());
      if (nome === 'media-studio-video') {
        for (let i=0;i<valores.length;i++) valores[i] = await incluirArquivo(valores[i]);
      }
      b.lojas.push({ nome: loja, keyPath: s.keyPath, registros: valores.map((v, i) => ({ k: s.keyPath ? undefined : chaves[i], v: trocar(v, blobs) })) });
      aoProgredir(nome + ' · ' + loja);
    }
    db.close(); cab.bancos.push(b);
  }
  cab.blobs = blobs.map(b => b.size);
  const json = new TextEncoder().encode(JSON.stringify(cab)), tam = new Uint8Array(4); new DataView(tam.buffer).setUint32(0, json.length);
  const nRegs = cab.bancos.reduce((a, b) => a + b.lojas.reduce((x, l) => x + l.registros.length, 0), 0);
  return { arquivo: new File([MAGICO, tam, json, ...blobs], 'media-studio-' + new Date().toISOString().slice(0, 10) + '.mediastudio', { type: 'application/octet-stream' }),
    registros: nRegs, mb: blobs.reduce((a, b) => a + b.size, 0) / 1e6 };
}

// restaura sem apagar o que já existe: registro com a mesma chave é substituído pela versão da cópia
export async function restaurarCopia(arquivo, aoProgredir = () => {}) {
  const ini = new TextDecoder().decode(await arquivo.slice(0, MAGICO.length).arrayBuffer());
  if (ini !== MAGICO) throw new Error('Este arquivo não é uma cópia do Media Studio.');
  const n = new DataView(await arquivo.slice(MAGICO.length, MAGICO.length + 4).arrayBuffer()).getUint32(0);
  const base = MAGICO.length + 4, cab = JSON.parse(new TextDecoder().decode(await arquivo.slice(base, base + n).arrayBuffer()));
  const inicio = []; let p = base + n; for (const t of cab.blobs) { inicio.push(p); p += t; }
  const pegar = m => { const b = arquivo.slice(inicio[m.__blob], inicio[m.__blob] + cab.blobs[m.__blob], m.type || '');
    return m.name ? new File([b], m.name, { type: m.type || '', lastModified: m.mod || Date.now() }) : b; };
  if (cab.tipo === 'projeto') {
    const loja = cab.bancos?.[0]?.lojas?.[0], regs = loja?.registros || [];
    const registro = regs.find(r => r.k?.startsWith('proj:'));
    if (!registro || loja.nome !== 'kv' || cab.bancos[0].nome !== 'media-studio-video' || p !== arquivo.size)
      throw Error('Pacote de projeto incompleto.');
    const projeto = JSON.parse(registro.v), id = 'p'+crypto.randomUUID(), mapa = new Map(), midias = [];
    const refs = [...projeto.clipes, ...(projeto.camadas || []), projeto.musica].filter(Boolean);
    for (const obj of refs) for (const chave of ['media','depois']) {
      const antigo = obj[chave]; if (!antigo) continue;
      if (!mapa.has(antigo)) {
        const r = regs.find(x => x.k === 'midia:'+antigo);
        if (!r) throw Error('Falta uma mídia no projeto. Nenhum projeto foi alterado.');
        const valor = await materializar(devolver(r.v, pegar));
        if (!valor.file?.size) throw Error('Mídia vazia no projeto.');
        const novo = 'm'+crypto.randomUUID(); mapa.set(antigo, novo); midias.push([novo,valor]);
      }
      obj[chave] = mapa.get(antigo);
    }
    const db = await new Promise((ok,no) => {
      const r = indexedDB.open('media-studio-video',1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
    try {
      const inserir = () => new Promise((ok,no) => {
        const t = db.transaction('kv','readwrite'), s = t.objectStore('kv'), lista = s.get('projs');
        t.oncomplete = ok; t.onabort = () => no(t.error || Error('Falha ao importar o projeto.'));
        lista.onsuccess = () => {
          if (lista.result && !Array.isArray(lista.result)) return t.abort();
          for (const [k,v] of midias) s.add(v,'midia:'+k);
          s.add(JSON.stringify(projeto),'proj:'+id);
          let dur = 0, anterior = 0;
          for (const c of projeto.clipes) {
            const d = Math.max(.05,(c.fim-c.ini)/(c.vel || 1));
            dur += d-Math.min(anterior,d/2);
            anterior = c.tr && c.tr.tipo !== 'nenhuma' ? Math.min(c.tr.d,d/2) : 0;
          }
          s.put([{id,nome:projeto.nome || 'Projeto',dur,n:projeto.clipes.length,story:!!projeto.story,atualizado:Date.now(),capa:''},...(lista.result || [])],'projs');
        };
      });
      try { await inserir(); }
      catch (e) {
        // Só repetir após aborto da transação inteira. Limitar a cópia temporária em RAM.
        if (!/preparing Blob|Blob\/File|cannot store Blob/i.test(e.message) ||
            midias.reduce((s,[,v])=>s+v.file.size,0)>32*1024*1024) throw e;
        for (const [,v] of midias) {
          v.tipo=v.file.type; v.nome=v.nome || v.file.name;
          v.bytes=await v.file.arrayBuffer(); v.file=null;
        }
        await inserir();
      }
    } finally { db.close(); }
    return {registros:midias.length+1, criado:cab.criado, projeto:id};
  }
  let total = 0;
  for (const b of cab.bancos) {
    const db = await new Promise((ok, no) => { const r = indexedDB.open(b.nome, b.versao);
      r.onupgradeneeded = () => { for (const l of b.lojas) if (!r.result.objectStoreNames.contains(l.nome)) r.result.createObjectStore(l.nome, l.keyPath ? { keyPath: l.keyPath } : undefined); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    for (const l of b.lojas) {
      // Blob vindo de File.slice precisa virar dado real antes de entrar no banco (o iPhone não guarda referência ao arquivo)
      const regs = []; for (const r of l.registros) regs.push({ k: r.k, v: await materializar(devolver(r.v, pegar)) });
      await new Promise((ok, no) => { const t = db.transaction(l.nome, 'readwrite'), s = t.objectStore(l.nome);
        for (const r of regs) l.keyPath ? s.put(r.v) : s.put(r.v, r.k); t.oncomplete = ok; t.onerror = () => no(t.error); });
      total += regs.length; aoProgredir(b.nome + ' · ' + l.nome);
    }
    db.close();
  }
  return { registros: total, criado: cab.criado };
}
async function materializar(v) {
  if (v instanceof Blob) { const buf = await v.arrayBuffer(); return v instanceof File ? new File([buf], v.name, { type: v.type, lastModified: v.lastModified }) : new Blob([buf], { type: v.type }); }
  if (Array.isArray(v)) { const o = []; for (const x of v) o.push(await materializar(x)); return o; }
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = await materializar(v[k]); return o; }
  return v;
}

// Um projeto do Vídeo só, com as mídias dele, para abrir no Video Studio do Mac (importar_celular.py).
export async function gerarPacoteProjeto(id, nome) {
  const db = await abrir('media-studio-video'), s = db.transaction('kv').objectStore('kv'), blobs = [];
  const projS = await req(s.get('proj:' + id)); if (!projS) { db.close(); throw new Error('Projeto não encontrado.'); }
  const P = JSON.parse(projS), ids = new Set([...P.clipes.flatMap(c => [c.media, c.depois]), ...(P.camadas || []).map(b => b.media), P.musica?.media].filter(Boolean));
  const registros = [{ k: 'proj:' + id, v: projS }];
  for (const m of ids) { const v = await req(db.transaction('kv').objectStore('kv').get('midia:' + m)); if (v) registros.push({ k: 'midia:' + m, v: trocar(await incluirArquivo(v), blobs) }); }
  db.close();
  const cab = { versao: 1, tipo: 'projeto', criado: new Date().toISOString(), bancos: [{ nome: 'media-studio-video', versao: 1, lojas: [{ nome: 'kv', keyPath: null, registros }] }], blobs: blobs.map(b => b.size) };
  const json = new TextEncoder().encode(JSON.stringify(cab)), tam = new Uint8Array(4); new DataView(tam.buffer).setUint32(0, json.length);
  const limpo = String(nome || 'projeto').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'projeto';
  return { arquivo: new File([MAGICO, tam, json, ...blobs], limpo + '.mediastudio', { type: 'application/octet-stream' }), mb: blobs.reduce((a, b) => a + b.size, 0) / 1e6, faltaram: ids.size - (registros.length - 1) };
}
