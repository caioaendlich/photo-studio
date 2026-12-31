// Media Studio, editor de vídeo. Entrada do app: liga o motor à tela e segue a ordem de uso, do vídeo escolhido ao arquivo pronto.
import './motor/silencio.js'; import * as PD from '../video-padrao.js'; import * as PL from '../celular/plataforma.js';
import { P, M, st, ls, total, projAtual, SB } from './motor/estado.js'; import { emPreparo } from './motor/midia.js'; import { tocar, parar, irPara, carregarSom } from './motor/som.js'; import { pedirTinta } from './motor/cena.js';
import { dbGet, migrar } from './motor/guarda.js'; import { ui, reg, VERSAO } from './motor/ganchos.js';
import { criarProjeto, abrirProjeto, limparEditor, salvarAgora, desfazer, refazer, commitDepois, commitJa, prepararImagens, receberVideos } from './projeto.js';
import * as F from './fluxo.js'; import { MOTORES, indice } from './fala/ouvir.js';
import { $, ic, espera, recado, avisar, escolherArquivo, fechaFolha } from './ui/pecas.js'; import * as palco from './ui/palco.js'; import * as linha from './ui/linha.js'; import * as leg from './ui/legendas.js'; import * as band from './ui/bandejas.js'; import * as inicio from './ui/inicio.js';
import { escolherTipo, folhaCortes, folhaCena } from './ui/folhas.js'; import { folhaExportar, fontesProntas } from './ui/saida.js';

addEventListener('error', e => reg('ERRO ' + (e?.message || e.error) + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', e => reg('PROMESSA ' + (e.reason?.message || e.reason)));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (st.tocando) parar(); commitJa(); if (projAtual && !st.exportando) salvarAgora().catch(() => {}); } });

/* ---------- o motor fala, a tela mostra ---------- */
let ouvido = '';
ui.status = (m, erro, ms) => recado(m, erro, ms ?? 3600);
// Tela acesa enquanto o app trabalha sozinho: se apagar, o iPhone congela a página no meio.
const acesa = v => { if (st.exportando || !!PL.telaAcesa.pedida === v) return; PL.telaAcesa.pedida = v; PL.telaAcesa(v); };
ui.progresso = (t, d, p) => { if (t === undefined) { ouvido = ''; acesa(false); return espera(); } acesa(true); espera(t, d, p, { parar: st.ouvindo || st.montando || st.exportando || /melhores|trecho|destaque/i.test(t) }); };
ui.ouvido = t => { ouvido = t; $('esperaO').textContent = t.slice(-110).replace(/^\S*\s/, t.length > 110 ? '' : '$&'); };
$('esperaX').onclick = () => { $('esperaD').textContent = 'Parando'; F.cancelar(); };
ui.aviso = (t, m, b) => avisar(t, m, b); ui.play = () => { $('tocar').innerHTML = ic(st.tocando ? 'pausa' : 'tocar'); $('tocar').setAttribute('aria-label', st.tocando ? 'Pausar' : 'Tocar'); if (!st.tocando) { leg.parouDeTocar(); setTimeout(leg.agulha, 0); } palco.marcar(); };
ui.historico = (a, b) => { $('desfazer').disabled = !a; $('refazer').disabled = !b; }; ui.tudo = soMarca => { preparo(); linha.pedir(); linha.relogio(); band.refazer(); if (!soMarca) palco.encaixar(); };
ui.commitDepois = commitDepois; ui.tocarTrecho = leg.ouvirTrecho; const linhaEm = ui.linhaEm; ui.linhaEm = t => { linhaEm(t); leg.andou(); }; const tempo = ui.tempo; ui.tempo = () => { tempo(); if (!st.tocando) { leg.agulha(); band.agulha(); } band.andou(); };
let avisouEspaco = false; ui.semEspaco = e => { if (avisouEspaco) return; avisouEspaco = true; avisar('O aparelho não guardou', 'Falta espaço para guardar este projeto. Você pode editar e exportar agora, mas ele não vai estar aqui depois de fechar.\n\nDetalhe: ' + (e?.message || e)); };
ui.avisoPreparo = q => { if (q === 'sem-guardar') ui.semEspaco(new Error('vídeo grande demais para o espaço livre')); preparo(); };
// Vídeo em 4K ganha uma cópia leve antes de ficar solto para editar. O anel na barra do tempo mostra quanto falta e avisa quando pode começar.
// Projeto reaberto com a cópia já guardada não mostra nada: está pronto.
const lote = new Set(); let fimPreparo = 0;
function preparo() {
  const ms = new Set([...P.clipes, ...(P.camadas || [])].map(c => M[c.media]).filter(Boolean)), falta = m => emPreparo(m) && m.thumbsPelaLeve, fila = [...ms].filter(falta), b = $('preparo'), diz = (t, ok) => { b.hidden = false; b.classList.toggle('ok', ok); b.lastElementChild.textContent = t; };
  for (const m of lote) if (!ms.has(m)) lote.delete(m); for (const m of fila) lote.add(m);
  if (fila.length) { clearTimeout(fimPreparo); fimPreparo = 0; const p = [...lote].reduce((s, m) => s + (falta(m) ? Math.min(.99, m._leveProg || 0) : 1), 0) / lote.size; if (b.hidden || b.classList.contains('ok')) b.setAttribute('aria-label', 'Preparando o vídeo'); b.querySelector('svg')?.remove(); b.firstElementChild.style.setProperty('--p', Math.max(.07, p)); diz('Preparando ' + Math.floor(p * 100) + '%', false); }
  else if (lote.size) { lote.clear(); b.setAttribute('aria-label', 'Pode editar'); if (!b.querySelector('svg')) b.lastElementChild.insertAdjacentHTML('beforebegin', ic('ok')); diz('Pode editar', true); fimPreparo = setTimeout(() => { fimPreparo = 0; b.hidden = true; }, 7000); }
  else if (!fimPreparo) b.hidden = true;
}
ui.pedirArquivo = async (t, m) => (await avisar(t, m, [['Escolher o vídeo', 'sim', true], ['Agora não', null]])) === 'sim' ? (await escolherArquivo('video/*', false))[0] : null;
ui.escreverLegenda = async deNovo => { const r = await F.legendar({ deNovo }); if (!r) return; leg.verFrase(null); irPara(P.palavras[0].de + .05); band.abrir('legenda'); recado(r.faltas ? r.faltas + (r.faltas > 1 ? ' trechos ficaram sem texto. Toque para ouvir.' : ' trecho ficou sem texto. Toque para ouvir.') : 'Fala inteira escrita.', false, 6000); };

/* ---------- telas ---------- */
function telaEditor() { $('inicio').hidden = true; $('editor').hidden = false; if (!history.state?.ed) history.pushState({ ed: 1 }, ''); ui.play(); ui.tudo(); }
async function telaInicio() { fechaFolha(); document.activeElement?.blur?.(); band.fechar(); parar(); commitJa(); await salvarAgora().catch(e => ui.semEspaco(e)); $('editor').hidden = true; $('inicio').hidden = false; limparEditor(); inicio.mostrar(); ui.trocaVersao?.(); }
addEventListener('popstate', () => { if ($('folha').open && !$('folha').dataset.presa) { fechaFolha(); return history.pushState({ ed: 1 }, ''); } if (!$('editor').hidden) { if (st.exportando || st.ouvindo || st.montando) return history.pushState({ ed: 1 }, ''); telaInicio(); } });
$('sair').innerHTML = ic('volta'); $('desfazer').innerHTML = ic('desfaz'); $('refazer').innerHTML = ic('refaz'); $('sair').onclick = () => { if (history.state?.ed) history.back(); else telaInicio(); };
$('tocar').onclick = () => { st.tocando ? parar() : tocar(); }; $('desfazer').onclick = desfazer; $('refazer').onclick = refazer; $('exportar').onclick = folhaExportar; $('lupa').innerHTML = ic('lupa'); $('lupa').onclick = linha.ciclarZoom;
ui.abrirProjeto = async id => { avisouEspaco = false; try { if (await abrirProjeto(id)) { telaEditor(); prepararImagens(); irPara(0); if (P.semTexto?.length) recado(P.semTexto.length + ' trecho(s) com voz sem legenda. Veja em Legenda.', false, 6000); } } catch (e) { espera(); reg('abrir: ' + (e?.message || e)); avisar('Não abriu', String(e?.message || e)); } };
$('novoVideo').onclick = async () => { const f = await escolherArquivo('video/*', true); if (f.length) comecar(f); };
async function comecar(files) {
  avisouEspaco = false; let ok = false; try { ok = await criarProjeto(files); } catch (e) { espera(); await avisar('Não abriu', String(e?.message || e)); } if (!ok) return; telaEditor(); irPara(0); const { tipo, op } = await escolherTipo(); reg('entrada: ' + tipo + ' ' + JSON.stringify(op));
  if (tipo === 'falado') { const r = await F.montarFalado(op); if (r) { leg.verFrase(null); if (P.palavras.length) irPara(Math.max(0, (P.palavras[0].de + P.palavras[0].ate) / 2)); if (op.legenda) band.abrir('legenda'); const L = [r.palavras ? r.palavras + ' palavras' : '', F.contarCortes(r.cortes), r.destaques ? r.destaques + (r.destaques > 1 ? ' destaques' : ' destaque') : '', r.faltas ? r.faltas + (r.faltas > 1 ? ' trechos para ouvir' : ' trecho para ouvir') : ''].filter(Boolean); if (L.length) recado(L.join(', '), false, 9000); } }
  else { prepararImagens(); if (tipo === 'rapido') { if (await folhaCortes({ entrada: true })) { band.abrirMusica(); recado('Montagem pronta. Falta só a música.', false, 7000); } } else if (tipo === 'cena') await folhaCena({ entrada: true }); else band.abrir('video'); } ui.tudo();
}

/* ---------- Prisma: roda na mesma origem e devolve o arquivo pronto ---------- */
let posPrisma = null; const abrirPrisma = pos => { posPrisma = pos ?? null; $('disco').showModal(); $('discoTela').src = '/antes-depois/?studio=disco'; }; ui.prisma = abrirPrisma; $('irPrisma').onclick = () => abrirPrisma(null); $('discoFecha').onclick = () => $('disco').close(); $('disco').addEventListener('close', () => $('discoTela').removeAttribute('src'));
addEventListener('message', async e => { if (!$('disco').open || e.source !== $('discoTela').contentWindow || e.origin !== location.origin || e.data?.type !== 'prisma:disco') return; const f = e.data.file; if (!(f instanceof File) || !f.size || !['video/mp4', 'video/webm'].includes(f.type)) return;
  try { if (posPrisma != null) { await receberVideos([f], posPrisma); prepararImagens(); } else if (await criarProjeto([f])) { telaEditor(); prepararImagens(); irPara(0); band.abrir('video'); } $('disco').close(); } catch (err) { avisar('Não consegui trazer a animação', 'Salve o arquivo no Prisma antes de fechar.\n\nDetalhe: ' + (err?.message || err)); } });

/* ---------- arranque ---------- */
document.addEventListener('keydown', e => { if ($('editor').hidden || /INPUT|TEXTAREA/.test(e.target.tagName) || $('folha').open || $('recadoGrande').open) return; if (e.code === 'Space') { e.preventDefault(); st.tocando ? parar() : tocar(); } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? refazer() : desfazer(); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); parar(); irPara(st.t + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 1 / 30)); } });
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault(), { passive: false }); document.addEventListener('dblclick', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest?.('.rolo,.fila,.bts,.looks,.cores,.fita,.sug,#folha,#recadoGrande,#disco,textarea')) e.preventDefault(); }, { passive: false });
band.montarDoca(); palco.encaixar(); PL.guardarDeVez(); fontesProntas().then(() => pedirTinta()); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
(async () => { for (const [id] of PD.SONS) { const f = await dbGet('som:' + id).catch(() => null); if (f) await carregarSom(id, f); } })();
// Versão nova publicada: com o app na tela inicial, troca na hora. No meio de uma edição, espera ele sair.
if ('serviceWorker' in navigator && location.protocol === 'https:') { const tinha = !!navigator.serviceWorker.controller; let nova = false; const troca = () => { if (nova && !$('inicio').hidden && !$('folha').open && !sessionStorage.getItem('ms-trocou-' + VERSAO)) { sessionStorage.setItem('ms-trocou-' + VERSAO, '1'); location.reload(); } }; navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) { nova = true; troca(); } }); ui.trocaVersao = troca; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {}); }
reg('abriu · ' + navigator.userAgent.replace(/Mozilla\/5.0 /, '')); history.replaceState(null, '');
await migrar(); await inicio.mostrar(); document.body.classList.remove('abrindo');
// Se o iPhone fechou a página no meio da legenda, volta ao projeto e segue de onde parou, com o motor mais leve.
try { const d = JSON.parse(ls('ms-video-etapa') || 'null'), m = ls('ms-video-leg'), proj = ls('ms-video-retomar'); ls('ms-video-etapa', null); ls('ms-video-leg', null); ls('ms-video-retomar', null);
  if (d || m !== null) { reg('QUEDA ANTERIOR ao ' + (d?.e || 'legendar') + (m !== null ? ' com o motor ' + m : '')); if (m !== null) { const q = m === '0' ? +(ls('ms-video-br-q') || 0) + 1 : 9; if (m === '0') ls('ms-video-br-q', String(q)); if (q > 1) ls('ms-video-motor-i', String(indice(Math.min(+m + 1, MOTORES.length - 1)))); } else if (/recorte|cena|pessoa/.test(d?.e || '')) ls('ms-video-sem-recorte', '1');
    const r = JSON.parse(ls('ms-video-retomadas') || '[]').filter(t => Date.now() - t < 6e5); if (proj && d && Date.now() - d.t < 6e5 && r.length < 3 && (await dbGet('proj:' + proj))) { ls('ms-video-retomadas', JSON.stringify([...r, Date.now()])); await ui.abrirProjeto(proj); const op = P.preparo || { legenda: true }; recado(m === '0' && ls('ms-video-motor-i') === '1' ? 'A transcrição nova não coube neste iPhone. Seguindo com a antiga.' : 'O iPhone fechou a página. Seguindo de onde parou.', false, 6000); if (await F.montarFalado({ cortar: false, destacar: false, ...op })) { band.abrir('legenda'); ui.tudo(); } } } } catch (e) { reg('ERRO na retomada: ' + (e?.message || e)); }
window.__ms = { VERSAO, st, get P() { return P; }, total };
