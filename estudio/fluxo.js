// As montagens que o app faz sozinho: escrever a legenda, cortar pausas e erros, destacar palavras, cortes rápidos.
import * as PD from '../video-padrao.js';
import { P, M, st, layout, total, ls, projAtual, F_LEG, ehAD, novoId } from './motor/estado.js';
import { escreverFala, mapaDeVoz, midiasComFala, cancelarFala, temOuvido, motorAtual, OUVIDO_MB } from './fala/ouvir.js';
import { agendarAudio, prepararAudio, irPara, parar } from './motor/som.js'; import { adicionarMidia, emPreparo } from './motor/midia.js';
import { posicionarStory, aplicarPalavrasChave, diario, pesoKW, KIT } from './motor/palavras.js'; import { limparFalaAgora } from './motor/automatico.js';
import { commit, porFala, salvarAgora, prepararImagens, novoClipe } from './projeto.js'; import { ui, reg, progresso, status, aviso } from './motor/ganchos.js'; import { mexeu } from './legenda.js';

export const parou = () => st.cancelar;
export function cancelar() { st.cancelar = true; cancelarFala(); }

// Legenda. Devolve { palavras, faltas } ou null. Em erro, explica e deixa tudo como estava.
export async function legendar({ deNovo = false, titulo = 'Escrevendo a legenda' } = {}) {
  if (st.ouvindo) return null; parar(); let simples = false; if (deNovo) { ls('ms-video-motor-i', '0'); ls('ms-video-br-q', null); }   // pediu de novo: tenta outra vez a transcrição boa
  if (motorAtual() === 0 && !(await temOuvido())) { const q = await aviso('Transcrição nova, em português do Brasil', 'Ela acerta muito mais a sua fala. Precisa baixar ' + OUVIDO_MB + ' MB uma vez só e depois funciona até sem internet. Prefira o Wi-Fi e deixe o app aberto.', [['Baixar agora', 'sim', true], ['Usar a antiga desta vez', 'nao'], ['Cancelar', null]]); if (!q) return null; simples = q === 'nao'; }
  st.cancelar = false; st.ouvindo = true; let tx = '';
  ls('ms-video-retomar', projAtual); ls('ms-video-etapa', JSON.stringify({ e: 'escrever a legenda', t: Date.now() }));
  try {
    const r = await escreverFala(({ etapa, p, texto }) => { if (texto) { tx = (tx + ' ' + texto).trim(); ui.ouvido?.(tx); } if (etapa) progresso(titulo, etapa, p); }, { deNovo, simples });
    if (!r.fonte.length) { progresso(); await aviso('Não encontrei fala', 'O app ouviu o vídeo inteiro e não reconheceu palavras. Dá para escrever a legenda à mão ou seguir sem ela.'); return null; }
    porFala(r.fonte, r.faltas); commit(); reg('legenda pronta: ' + P.palavras.length + ' palavras, ' + r.faltas.length + ' trecho(s) para ouvir'); return { palavras: P.palavras.length, faltas: r.faltas.length };
  } catch (e) { progresso(); if (e.message === 'cancelado') { status('Legenda interrompida. O que já foi ouvido fica guardado.'); return null; }
    reg('legenda FALHOU: ' + e.message); if (e.message === 'som-mudo') await aviso('O vídeo chegou sem som', 'O app não conseguiu ler o som deste vídeo, então não há fala para escrever.\n\nDetalhe: ' + midiasComFala().map(m => m.somErro || (m.buf ? 'som sem volume' : 'faixa de som ausente')).join('; '));
    else if (e.message === 'baixa-parou') await aviso('O download parou no meio', 'O que já baixou fica guardado. Com a internet de volta, peça a legenda de novo e ele segue de onde parou.');
    else await aviso('A legenda não saiu', (navigator.onLine === false ? 'O aparelho está sem internet e o modelo de fala ainda não foi baixado.' : 'O modelo de fala não abriu neste aparelho.') + '\n\nDetalhe: ' + e.message); return null;
  } finally { st.ouvindo = false; ls('ms-video-retomar', null); diario(null); progresso(); prepararImagens(); }
}
// Volume da sequência a cada 10 ms. Onde há voz baixa ou trecho sem texto, o volume é tratado como fala: pausa não come palavra.
async function envelopeSeguro() {
  await prepararAudio(); const T = total(), OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, faz = async sr => { const oc = new OC(1, Math.ceil(T * sr) + 1, sr); agendarAudio(oc, 0, 0, oc.destination, { semMusica: true }); return (await oc.startRendering()).getChannelData(0); };
  let a; try { a = await faz(16000); } catch { const d = await faz(48000); a = new Float32Array(Math.floor(d.length / 3)); for (let i = 0; i < a.length; i++) a[i] = (d[i * 3] + d[i * 3 + 1] + d[i * 3 + 2]) / 3; }
  const env = PD.envelopeDe(a), sobe = (x, y) => { for (let k = Math.max(0, Math.floor(x / env.dt)); k < Math.min(env.r.length, Math.ceil(y / env.dt)); k++) env.r[k] = Math.max(env.r[k], env.lim * 1.3); };
  for (const l of layout()) { const c = l.c, m = M[c.media]; if (ehAD(c) || c.vol <= 0 || !m) continue; const V = await mapaDeVoz(m).catch(() => null), em = t => l.ini + (t - c.ini) / c.vel;
    for (const [s, e] of V?.trechos || []) { const x = em(Math.max(s, c.ini)), y = em(Math.min(e, c.fim)); if (y - x < .2) continue; let alto = 0, n = 0; for (let k = Math.floor(x / env.dt); k < y / env.dt && k < env.r.length; k++) { n++; if (env.r[k] >= env.lim) alto++; } if (n && alto / n < .4) sobe(x, y); }
    for (const f of P.semTexto || []) if (f.m === c.media && f.e > c.ini && f.s < c.fim) sobe(em(f.s), em(f.e)); }
  return env;
}
// O modelo às vezes marca a palavra um pouco dentro da pausa. Sem isto, ao cortar a pausa a palavra sumia da legenda com a fala ainda no vídeo.
// A ordem da fala nunca muda: palavras vizinhas na mesma pausa encostam na borda uma atrás da outra (30/12: "seu rosto" virava "rosto seu").
function tirarDaPausa(env) {
  const Q = PD.quietos(env, .3), W = P.palavras; let n = 0; const dur = w => Math.min(w.ate - w.de, .3), em = w => { const c = (w.de + w.ate) / 2; return Q.find(([a, b]) => c > a - .02 && c < b + .02); };
  for (let i = 0; i < W.length; i++) { const q = em(W[i]); if (!q) continue; let j = i; while (W[j + 1] && em(W[j + 1]) === q) j++; const G = W.slice(i, j + 1), E = G.filter(w => (w.de + w.ate) / 2 - q[0] < q[1] - (w.de + w.ate) / 2);
    let x = q[0] + .02; for (const w of [...E].reverse()) { const d = dur(w); w.ate = Math.max(.08, x); w.de = Math.max(0, x - d); x = w.de; } x = q[1] - .02; for (const w of G.slice(E.length)) { const d = dur(w); w.de = x; w.ate = x = x + d; } n += G.length; i = j; }
  if (n) { for (let i = 1; i < W.length; i++) { if (W[i].de < W[i - 1].de + .05) W[i].de = W[i - 1].de + .05; W[i - 1].ate = Math.max(W[i - 1].de + .05, Math.min(W[i - 1].ate, W[i].de)); if (W[i].ate < W[i].de + .05) W[i].ate = W[i].de + .05; } mexeu(); commit(); reg('legenda: ' + n + ' palavra(s) trazida(s) da pausa para a fala'); }
}
// Pausas saem pelo som, sem depender de texto nenhum. Erros de fala precisam da legenda, que diz o que foi repetido.
export async function cortarFala({ erros = true } = {}) {
  progresso(erros ? 'Cortando pausas e erros' : 'Cortando pausas', 'Vendo onde a fala para', .3); try { const env = await envelopeSeguro(); if (P.palavras.length) tirarDaPausa(env); const r = limparFalaAgora(env, { comErros: erros && !!P.palavras.length }); const n = await apararPontas(); if (n) { r.pausas = (r.pausas || 0) + n; commit(); } progresso(); return r; } finally { progresso(); }
}
// Ligar e desligar a câmera não é cena: antes da primeira palavra ficam 0,25 s e depois da última, 0,55 s (31/12: sobrava ele andando até o celular).
async function apararPontas() {
  let n = 0; const voz = async c => { const m = M[c.media]; if (!m || ehAD(c) || c.respiro || c.vol <= 0) return null; const V = await mapaDeVoz(m).catch(() => null); return V ? V.trechos.filter(([a, b]) => Math.min(b, c.fim) - Math.max(a, c.ini) > .12) : null; };
  for (const fim of [true, false]) for (let k = 0; k < 4 && P.clipes.length; k++) { const c = fim ? P.clipes.at(-1) : P.clipes[0], viz = fim ? P.clipes.at(-2) : P.clipes[1], T = await voz(c); if (!T) break; if (!T.length) { if (!viz || viz.media !== c.media) break; P.clipes.splice(P.clipes.indexOf(c), 1); n++; continue; }
    const x = fim ? Math.min(c.fim, T.at(-1)[1] + .55 * c.vel) : Math.max(c.ini, T[0][0] - .25 * c.vel); if (Math.abs(x - (fim ? c.fim : c.ini)) > .3) { c[fim ? 'fim' : 'ini'] = x; n++; } break; }
  return n;
}
export async function temVoz() { let s = 0; for (const m of midiasComFala()) s += ((await mapaDeVoz(m).catch(() => null))?.trechos || []).reduce((q, [a, b]) => q + b - a, 0); return s > 1; }
export const contarCortes = r => { const L = []; if (r?.pausas) L.push(r.pausas + (r.pausas > 1 ? ' pausas cortadas' : ' pausa cortada')); if (r?.erros) L.push(r.erros + (r.erros > 1 ? ' erros de fala cortados' : ' erro de fala cortado')); return L.join(' e '); };
// A cópia leve serve à leitura da cena, à prévia e à exportação. Vale esperar por ela uma vez só.
async function copiaPronta(titulo) { prepararImagens(); for (;;) { const m = P.clipes.map(c => M[c.media]).find(emPreparo); if (!m || st.cancelar) return; progresso(titulo, 'Preparando a imagem para editar', m._leveProg || 0); await new Promise(r => setTimeout(r, 150)); } }
export async function destacarPalavras() { // escolhe as palavras fortes e o lugar de cada uma na cena
  st.cancelar = false; await copiaPronta('Palavras em destaque'); if (st.cancelar) { progresso(); return 0; } st.montando = true; st.cancelar = false; try { P.story ||= { kwEstilo: 'cena', kwMax: -1 }; diario('ler a cena'); progresso('Palavras em destaque', 'Vendo a luz e o espaço de cada take', .5); await posicionarStory(); if (st.cancelar) return 0; const n = aplicarPalavrasChave(); commit(); return n; }
  finally { st.montando = false; diario(null); progresso(); }
}
// 1,1x em todos os takes com fala que ainda estão na velocidade normal. A legenda acompanha no commit.
function acelerar(v = 1.1) { for (const c of P.clipes) if (c.tipo !== 'ad' && !c.respiro && c.vol > 0 && (c.vel || 1) === 1) c.vel = v; commit(); }
// Vídeo falado do começo ao fim, com o que ele deixou ligado na entrada.
export async function montarFalado({ legenda = true, cortar = true, destacar = true, zoom = false, rapida = false } = {}) {
  let r = null, c = null, n = 0; P.preparo = { legenda, cortar, destacar, zoom, rapida };
  if (legenda || cortar || destacar || zoom) { r = await legendar({ titulo: 'Preparando o vídeo' }); if (!r) { c = cortar && !st.cancelar && await temVoz() ? await cortarFala({ erros: false }).catch(() => null) : null; if (rapida && !st.cancelar) acelerar(); delete P.preparo; commit(); irPara(0); ui.tudo?.(); prepararImagens(); return c ? { palavras: 0, faltas: 0, destaques: 0, cortes: c } : null; } }
  if (r && cortar) c = await cortarFala().catch(e => { reg('corte de pausas falhou: ' + e.message); return null; });
  if (rapida) acelerar();
  if (r && destacar) n = await destacarPalavras().catch(e => { reg('destaques falharam: ' + e.message); return 0; });
  if (r && zoom) PD.gerarRitmo(P, layout(), total(), pesoKW);
  if (r && !legenda) { P.leg.fora = true; commit(); } delete P.preparo; commit(); irPara(0); ui.tudo?.(); salvarAgora().catch(() => {}); prepararImagens(); return { ...r, cortes: c, destaques: n };
}
// Ritmo: zoom nas palavras fortes.
export function ritmo(liga) { if (liga && !P.ritmo?.eventos?.length) PD.gerarRitmo(P, layout(), total(), pesoKW); else if (P.ritmo) P.ritmo.ativo = liga; commit(); }
export const novoRitmo = () => { PD.gerarRitmo(P, layout(), total(), pesoKW); commit(); };
// Respiro: 1,2 s de B-roll com título, logo depois do primeiro take (padrão Black Friday 4).
export async function porRespiro(file) {
  const m = await adicionarMidia(file), ini = Math.min(1, Math.max(0, m.dur - 1.2)), velho = P.clipes.findIndex(c => c.respiro); if (velho >= 0) P.clipes.splice(velho, 1);
  const c = { ...novoClipe(m), respiro: true, vol: 0, ini, fim: Math.min(m.dur, ini + 1.2) }; P.clipes.splice(1, 0, c); PD.padrao(P).gancho.ativo = true; const l = layout().find(l => l.c.id === c.id); let t = P.textos.find(t => t.respiro);
  if (t) { t.de = l.ini; t.ate = l.ini + l.d; } else { const { nome, ...K } = KIT.titulo; t = { id: novoId('t'), texto: 'TÍTULO', cor: '#ffffff', cor2: '#000000', alinh: 'center', rot: 0, x: .5, ...K, kit: 'titulo', respiro: true, de: l.ini, ate: l.ini + l.d }; P.textos.push(t); }
  commit(); st.sel = { tipo: 'texto', id: t.id }; irPara(l.ini + .5); ui.tudo?.(); return t;
}
