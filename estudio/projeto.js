// Projeto aberto: guardar, desfazer, abrir, criar e receber arquivos. Lê e grava no mesmo lugar do editor antigo.
import * as PD from '../video-padrao.js';
import { P, M, V, st, porP, projAtual, porProjeto, porFormato, novoProjeto, novoId, ZERO, F_LEG, layout, total, ls, ehAD, selObj, clamp } from './motor/estado.js';
import { adicionarMidia, adicionarImagem, iniciarImagem, bufDe, soltarVideo, limparVideos, sincronizarRotulos, filaMiniaturas } from './motor/midia.js';
import { ajustarTela, zerarTela } from './motor/cena.js';
import { parar, irPara, esParado } from './motor/som.js';
import { dbGet, dbPut, dbDel, lerLista, lerMidia, apagarMidia, guardarArquivo, tirarRefaz } from './motor/guarda.js';
import { referenciaBR, soltarCena } from './motor/roteiro.js';
import { ui, reg, status, progresso, aviso, pedirArquivo } from './motor/ganchos.js';
import { garantirLinhas, mexeu } from './legenda.js'; import * as PR from './padroes.js';

/* ---------- guardar e desfazer ---------- */
let hist = [], futuro = [], ultimo = '', legUltima, tSalvar = 0, tCommit = 0, guardando = null;
const historico = () => ui.historico?.(hist.length, futuro.length);
export function commit() {
  clearTimeout(tCommit); const planos = layout();
  for (const tx of P.textos || []) { const r = tx.roteiro, o = r?.plano?.origem; if (!o || o.valor === referenciaBR(tx, planos[o.i])) continue;
    soltarCena(tx); delete r.trilha; delete r.box; delete r.superficie; delete r.automatico; r.corpo = false; r.protecao = 0; r.direcao = false; }
  sincronizarRotulos(); legUltima = PD.sincronizarLegenda(P, planos, legUltima); mexeu();
  if (P.camadas?.length > 1) P.camadas.sort((a, b) => a.de - b.de);
  PR.notar(st.sel?.tipo === 'texto' ? st.sel.id : null); const s = JSON.stringify(P); if (s === ultimo) return false;
  if (ultimo) hist.push(ultimo); if (hist.length > 80) hist.shift(); futuro = []; ultimo = s; historico(); salvarDepois(); return true;
}
export const commitDepois = (ms = 500) => { clearTimeout(tCommit); tCommit = setTimeout(() => { commit(); }, ms); };
export const commitJa = () => { if (tCommit) { clearTimeout(tCommit); tCommit = 0; commit(); } };
function restaurar(s) { porP(JSON.parse(s)); PD.padrao(P); PR.desfez(); ultimo = s; legUltima = JSON.stringify(P.palavras || []); mexeu(); porFormato(P.formato); ajustarTela(esParado()); if (st.sel && !selObj()) st.sel = null; limparVideos(); irPara(st.t); ui.tudo?.(); salvarDepois(); historico(); }
export function desfazer() { commitJa(); if (!hist.length) return; parar(); futuro.push(ultimo); restaurar(hist.pop()); }
export function refazer() { if (!futuro.length) return; parar(); hist.push(ultimo); restaurar(futuro.pop()); }
// Troca a fala inteira do projeto: as palavras entram presas ao vídeo e aparecem onde o take estiver.
export function porFala(fonte, faltas) { P.falaFonte = fonte; P.palavras = []; P.semTexto = faltas; legUltima = '[]'; legUltima = PD.sincronizarLegenda(P, layout(), legUltima); mexeu(); garantirLinhas(); legUltima = JSON.stringify([]); }

export function salvarDepois() { clearTimeout(tSalvar); tSalvar = setTimeout(() => salvarAgora().catch(e => { reg('não guardou: ' + (e?.message || e)); ui.semEspaco?.(e); }), 700); }
export async function salvarAgora() {
  clearTimeout(tSalvar); if (!projAtual || !P.clipes.length) return; const id = projAtual, foto = JSON.stringify(P), m0 = M[P.clipes[0].media], dados = { nome: P.nome || 'Projeto', dur: total(), n: P.clipes.length, story: !!P.story };
  while (guardando) await guardando.catch(() => {}); return (guardando = (async () => { try {
    await dbPut('proj:' + id, foto); const lista = await lerLista(), i = lista.findIndex(p => p.id === id), capa = m0?.capa || lista[i]?.capa || m0?.thumbs?.[Math.min(1, m0.thumbs.length - 1)]?.src || '', meta = { id, ...dados, atualizado: Date.now(), capa };
    if (i >= 0) lista[i] = { ...lista[i], ...meta }; else lista.unshift(meta); lista.sort((a, b) => b.atualizado - a.atualizado); await dbPut('projs', lista); } finally { guardando = null; } })());
}

/* ---------- abrir, fechar e criar ---------- */
export function limparEditor() {
  clearTimeout(tCommit); clearTimeout(tSalvar); parar(); st.sel = null; st.t = 0; st.cancelar = false; for (const id in V) soltarVideo(id); filaMiniaturas.length = 0;
  for (const id in M) { try { URL.revokeObjectURL(M[id].url); M[id].prox && URL.revokeObjectURL(M[id].prox); } catch {} delete M[id]; }
  porP(novoProjeto()); PR.esquecer(); zerarTela(); hist = []; futuro = []; ultimo = ''; legUltima = undefined; porProjeto(null); mexeu(); historico();
}
function nomePadrao(ini = 'Vídeo') { const d = new Date(); return ini + ' ' + d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') + ', ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
export async function abrirProjeto(id) {
  const s = await dbGet('proj:' + id).catch(() => null); if (!s) { await aviso('Projeto não encontrado', 'Este projeto não está mais guardado neste aparelho.'); return false; }
  limparEditor(); const p = JSON.parse(s), n = p.clipes.length; st.somCerto = p.somCerto; await carregarMidias(p);
  if (n && !p.clipes.length) { limparEditor(); return false; }   // sem o vídeo, o projeto guardado fica intacto
  if (p.story?.retrato === true && p.story.foco === undefined && p.story.densidade === undefined) delete p.story.retrato;
  porP(p); PD.padrao(P); P.camadas ||= []; porProjeto(id); porFormato(P.formato); legUltima = JSON.stringify(P.palavras || []); garantirLinhas(); ajustarTela(esParado()); commit(); hist = []; historico();
  ls('ms-video-ultimo', id); return true;
}
async function carregarMidias(p) {
  const ids = [...new Set([...p.clipes.flatMap(c => [c.media, c.depois]), ...(p.camadas || []).map(b => b.media), p.musica?.media].filter(Boolean))]; let k = 0;
  for (const id of ids) { progresso('Abrindo o projeto', ids.length > 1 ? 'Vídeo ' + (k + 1) + ' de ' + ids.length : '', k++ / ids.length); const r = await lerMidia('midia:' + id).catch(() => null); if (!r?.file) continue;
    try { if (r.imagem) await adicionarImagem(r.file, false, id); else if (r.audio) { const m = { id, file: r.file, url: URL.createObjectURL(r.file), nome: r.nome, thumbs: [], buf: undefined, audio: true }; M[id] = m; await bufDe(m); m.dur = m.buf?.duration || 0; } else await adicionarMidia(r.file, false, id); } catch (e) { reg('mídia ' + id + ' não abriu: ' + (e?.message || e)); } }
  progresso();
  for (const id of ids) { if (M[id] || id === p.musica?.media) continue;   // vídeo que o aparelho não guardou: pedir de novo
    const f = await pedirArquivo('Falta um vídeo deste projeto', 'O iPhone não guardou o vídeo original (falta de espaço ou limpeza do Safari). Escolha o mesmo vídeo e a legenda, os textos e os cortes voltam como estavam.');
    if (!f) break; progresso('Abrindo o projeto', '', .5); try { await adicionarMidia(f, true, id); } catch (e) { await aviso('Não abriu', String(e?.message || e)); } progresso(); }
  p.clipes = p.clipes.filter(c => M[c.media]); p.camadas = (p.camadas || []).filter(b => M[b.media]); if (p.musica && !M[p.musica.media]) p.musica = null;
}
export const ehVideo = f => /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name);
export const novoClipe = m => ({ id: novoId('c'), media: m.id, ini: 0, fim: m.dur, vel: 1, vol: 1, fIn: 0, fOut: 0, modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0, adj: { ...ZERO }, look: 0, tr: { tipo: 'nenhuma', d: .5 } });
export async function criarProjeto(files) {
  limparEditor(); porProjeto(novoId('p')); P.nome = nomePadrao(); PD.padrao(P); P.leg = PR.legendaInicial(); PR.aplicarSom(); porFormato(P.formato); ajustarTela(esParado());
  const ok = await receberVideos(files); if (!ok) { limparEditor(); return false; } hist = []; historico(); salvarAgora().catch(e => ui.semEspaco?.(e)); return true;
}
export async function receberVideos(files, onde = P.clipes.length) {
  files = [...files].filter(ehVideo); if (!files.length) { await aviso('Nenhum vídeo', 'Escolha um ou mais vídeos da galeria.'); return 0; } let n = 0; const erros = [], pos0 = onde;
  for (const [k, f] of files.entries()) { progresso('Abrindo ' + (files.length > 1 ? 'os vídeos' : 'o vídeo'), files.length > 1 ? (k + 1) + ' de ' + files.length : '', k / files.length);
    try { const m = await adicionarMidia(f, true, undefined, true), c = novoClipe(m), viz = P.clipes[onde - 1] || P.clipes[0]; if (viz && !ehAD(viz) && ui.cenaEmTodos?.()) PR.vestirCena(viz, c); P.clipes.splice(onde++, 0, c); n++; } catch (e) { erros.push((f.name || 'vídeo') + ': ' + (e?.message || e)); reg('não abriu: ' + erros.at(-1)); } }
  progresso(); if (erros.length) await aviso(n ? 'Alguns vídeos não abriram' : 'O vídeo não abriu', erros.join('\n'));
  if (n) { commit(); irPara(layout()[pos0]?.ini || 0); ui.tudo?.(); } return n;
}
// Miniaturas e cópia leve começam depois da escolha do tipo, para não disputar memória com o modelo de fala.
export function prepararImagens() { for (const m of Object.values(M)) if (m.imagemPendente) iniciarImagem(m); }
export async function apagarProjeto(id) {
  const s = await dbGet('proj:' + id).catch(() => null), lista = (await lerLista()).filter(p => p.id !== id); await dbPut('projs', lista); await dbDel('proj:' + id); if (!s) return;
  const p = JSON.parse(s), meus = new Set([...p.clipes.flatMap(c => [c.media, c.depois]), ...(p.camadas || []).map(b => b.media), p.musica?.media].filter(Boolean));
  for (const o of lista) { const q = await dbGet('proj:' + o.id).catch(() => null); if (q) for (const m of [...meus]) if (q.includes(m)) meus.delete(m); }   // mídia usada em outro projeto fica
  for (const m of meus) { await apagarMidia('midia:' + m).catch(() => {}); await tirarRefaz(m); }
}
export async function duplicarProjeto(id) { const s = await dbGet('proj:' + id); if (!s) return; const p = JSON.parse(s), l = await lerLista(), o = l.find(x => x.id === id), n = novoId('p'); p.nome = (p.nome || 'Projeto') + ' (cópia)'; await dbPut('proj:' + n, JSON.stringify(p)); l.unshift({ ...o, id: n, nome: p.nome, atualizado: Date.now() }); await dbPut('projs', l); }
export async function renomearProjeto(id, nome) { const s = await dbGet('proj:' + id); if (!s) return; const p = JSON.parse(s); p.nome = nome; await dbPut('proj:' + id, JSON.stringify(p)); const l = await lerLista(), o = l.find(x => x.id === id); if (o) o.nome = nome; await dbPut('projs', l); }
export async function porMusica(f) {
  const id = novoId('m'), m = { id, file: f, url: URL.createObjectURL(f), nome: f.name || 'música', thumbs: [], buf: undefined, audio: true }; M[id] = m; await bufDe(m); if (!m.buf) { delete M[id]; throw new Error('Não consegui ler o som desse arquivo.'); }
  m.dur = m.buf.duration; guardarArquivo('midia:' + id, { file: f, nome: m.nome, audio: true }).catch(() => {}); P.musica = { media: id, de: 0, ini: 0, dur: Math.min(m.dur, Math.max(total(), 1)), ...PR.somInicial(), ...(P.musica ? { vol: P.musica.vol } : {}) }; commit();
}
ui.commit = commit; ui.salvarDepois = salvarDepois;
