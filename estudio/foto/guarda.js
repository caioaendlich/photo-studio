// Projetos de foto no aparelho. Mesmo banco e mesmo formato do editor anterior: o que já existia continua abrindo.
let db = null;
const abrir = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('photo-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('projetos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; });
const tx = async (modo, f) => { const d = await abrir(); return new Promise((ok, no) => { const t = d.transaction('projetos', modo), r = f(t.objectStore('projetos')); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error || new Error('O aparelho não guardou')); }); };
export const ler = id => tx('readonly', s => s.get(id)), gravar = v => tx('readwrite', s => s.put(v)), apagar = id => tx('readwrite', s => s.delete(id));
export const novoId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function listar() { const d = await abrir(); return new Promise((ok, no) => { const L = [], t = d.transaction('projetos'), q = t.objectStore('projetos').openCursor(); t.onabort = t.onerror = () => no(t.error); t.oncomplete = () => ok(L); q.onsuccess = () => { const c = q.result; if (!c) return; const { id, nome, formato, criado, atualizado, capa } = c.value; L.push({ id, nome, formato, criado, atualizado, capa }); c.continue(); }; }); }
export async function renomear(id, nome) { const p = await ler(id); if (!p) return; p.nome = String(nome).slice(0, 120); await gravar(p); }
export async function duplicar(id) { const p = await ler(id); if (!p) return; const t = Date.now() / 1000; await gravar({ ...p, id: novoId(), nome: (p.nome + ' (cópia)').slice(0, 120), criado: t, atualizado: t }); }
// A foto escolhida no início atravessa para o editor por aqui (bytes, porque o iPhone nem sempre guarda o arquivo).
export async function deixarNaPorta(files) { const L = []; for (const f of files) L.push({ nome: f.name, tipo: f.type, bytes: await f.arrayBuffer() }); await gravar({ id: '_porta', nome: '', atualizado: 0, itens: L }); }
export async function pegarNaPorta() { const p = await ler('_porta'); if (!p) return []; await apagar('_porta'); return p.itens.map(i => new File([i.bytes], i.nome || 'foto.jpg', { type: i.tipo || 'image/jpeg' })); }
