// Legenda: um campo só, uma frase por vez, a imagem respondendo a cada letra. Nada de lista refeita enquanto ele digita.
import { P, st, clamp, total, EST_LEG, FONTES, F_LEG, CORES, fmt } from '../motor/estado.js';
import { pedirTinta, ajustarTela, desenhar } from '../motor/cena.js'; import { irPara, tocar, parar, esParado } from '../motor/som.js';
import { aprender, duvidaFala } from '../motor/vocabulario.js'; import { ui, status } from '../motor/ganchos.js';
import { commit, commitDepois, commitJa } from '../projeto.js';
import { grupos, texto, fraseEm, frasePerto, frasePor, escrever, partir, juntar, apagarFrase, novaFrase, faltasNaLinha, tirarFalta, refazerLinhas, maxPalavras } from '../legenda.js';
import { destacar } from '../acoes.js'; import { focar, animar, encaixar } from './palco.js';
import { $, el, ic, esc, chips, cores, regua, botoes, folha, fechaFolha, cabeca, avisar, escolherArquivo } from './pecas.js';

let id = null, falta = null, campo = null, antes = '', aba = 'frases', pararEm = null; const digitando = () => document.body.classList.contains('digitando');
const semRoubar = e => e.preventDefault();   // o botão não tira o foco do campo: o teclado fica aberto entre uma frase e outra

/* ---------- teclado ---------- */
function tela() { const v = window.visualViewport, e = $('editor'); if (!v) return; if (digitando()) { e.style.height = v.height + 'px'; e.style.bottom = 'auto'; e.style.transform = v.offsetTop ? `translateY(${v.offsetTop}px)` : ''; } else { e.style.height = e.style.bottom = e.style.transform = ''; } }
window.visualViewport?.addEventListener('resize', () => { tela(); if (digitando()) encaixar(); }); window.visualViewport?.addEventListener('scroll', tela);
export function comecarDigitar(y) { if (!digitando()) { parar(); document.body.classList.add('digitando'); ajustarTela(1); desenhar(); } tela(); animar(() => focar(clamp(y, 0, 1))); }
export function pararDigitar() { if (!digitando()) return; document.body.classList.remove('digitando'); tela(); animar(() => focar(null)); ajustarTela(esParado()); desenhar(); commitJa(); }
ui.fechaTeclado = () => document.activeElement?.blur?.();

/* ---------- frase ---------- */
const yDe = () => P.leg.y;
function guardarAprendizado() { const g = id && frasePor(id); if (g && antes && texto(g) !== antes) aprender(antes, texto(g)); antes = g ? texto(g) : ''; }
function mostrar(g, { ir = false } = {}) { if (g?.id !== id) guardarAprendizado(); falta = null; id = g?.id || null; antes = g ? texto(g) : ''; if (campo) { campo.value = antes; campo.placeholder = ''; altura(); } if (g && ir) irPara(clamp((g.de + Math.min(g.ate, g.ps.at(-1).ate)) / 2, g.de + .01, g.ate - .01)); extras(); }
function altura() { if (!campo) return; campo.style.height = '46px'; const h = Math.min(92, campo.scrollHeight); if (h > 48) campo.style.height = h + 'px'; }
function vizinha(d) { const G = grupos(); if (!G.length) return; let k = G.findIndex(g => g.id === id); if (k < 0) k = G.indexOf(frasePerto(st.t)); mostrar(G[clamp(k + d, 0, G.length - 1)], { ir: true }); st.sel = { tipo: 'legenda' }; if (digitando()) campo.setSelectionRange(campo.value.length, campo.value.length); }
function digitou() {
  if (falta) { const v = campo.value.trim(); if (!v) return; const nova = falta.nova; if (nova) escrever(nova, campo.value); else { falta.nova = novaFrase(falta.de + .05, falta.ate - .05, campo.value); id = falta.nova; } pedirTinta(); altura(); return commitDepois(700); }
  if (!id) return; if (!campo.value.trim()) return; if (escrever(id, campo.value)) { pedirTinta(); commitDepois(700); } altura();
}
function tecla(e) {
  const p = campo.selectionStart, v = campo.value; if (e.key === 'Enter') { e.preventDefault(); if (falta) return campo.blur(); if (!v.slice(0, p).trim() || !v.slice(p).trim()) return vizinha(1); return partirAqui(p); }
  if (e.key === 'Backspace' && p === 0 && campo.selectionEnd === 0 && !falta) { e.preventDefault(); juntarAtras(); } }
function partirAqui(p = campo.selectionStart) { const v = campo.value, n = v.slice(0, p).trim() ? v.slice(0, p).trim().split(/\s+/).length : 0, g = frasePor(id); if (!g || g.ps.length < 2) return status('Uma palavra só não se divide.', true); const meio = n > 0 && n < g.ps.length ? n : Math.ceil(g.ps.length / 2), novo = partir(id, meio); commit(); mostrar(digitando() ? frasePor(novo) : frasePor(id), { ir: true }); if (digitando()) campo.setSelectionRange(0, 0); }
function juntarAtras() { const r = juntar(id); if (!r) return status('Esta já é a primeira frase.'); commit(); mostrar(frasePor(r.id), { ir: true }); if (digitando()) campo.setSelectionRange(r.cursor + 1, r.cursor + 1); }
export async function ouvirTrecho(a, b) { if (st.tocando) { parar(); pararEm = null; return; } const alvo = Math.min(total(), b + .12); irPara(Math.max(0, a - .12)); pararEm = alvo; await tocar(); }
export function andou() { if (pararEm != null && st.tocando && st.t >= pararEm) { const t = pararEm; pararEm = null; parar(); irPara(Math.max(0, t - .3)); } if (aba === 'frases' && campo && st.tocando && !digitando() && !falta) { const g = fraseEm(st.t); if (g && g.id !== id) { id = g.id; antes = texto(g); campo.value = antes; altura(); } } }
export const parouDeTocar = () => { pararEm = null; };
export const agulha = () => { if (campo && !digitando() && !falta && aba === 'frases') { const g = fraseEm(st.t); if (g && g.id !== id) mostrar(g); } };
function irFalta() { const F = faltasNaLinha(); if (!F.length) return; const q = F.find(f => f.de > st.t + .1) || F[0]; id = null; falta = { ...q }; campo.value = ''; campo.placeholder = 'Escreva o que foi dito aqui'; altura(); irPara(q.de + .05); extras(); ouvirTrecho(q.de, q.ate); }

/* ---------- bandeja ---------- */
let linhaExtra = null;
function extras() { // palavras em dúvida e trechos sem texto, só quando existem
  if (!linhaExtra) return; const L = []; const F = faltasNaLinha(), g = id && frasePor(id);
  if (falta) L.push(el('button', { className: 'chip', html: ic('ouvir') + 'Ouvir', onpointerdown: semRoubar, onclick: () => ouvirTrecho(falta.de, falta.ate) }), el('button', { className: 'chip', textContent: 'Não é fala', onclick: () => { tirarFalta(falta.f); commit(); falta = null; mostrar(frasePerto(st.t)); } }));
  else { for (const w of g?.ps || []) if (w.sug && w.sug !== w.w) L.push(el('button', { className: 'chip', html: `${esc(w.w)} <span class="mais">trocar por</span> ${esc(w.sug)}`, onpointerdown: semRoubar, onclick: () => { const v = P.palavras.find(x => x.id === w.id); if (v) { aprender(v.w, v.sug); v.w = v.sug; delete v.sug; v.conferida = true; commit(); pedirTinta(); mostrar(frasePor(id)); } } }));
    if (F.length) L.push(el('button', { className: 'chip', style: 'color:#f3c3ad', html: ic('ouvir') + (F.length > 1 ? F.length + ' trechos sem texto' : '1 trecho sem texto'), onpointerdown: semRoubar, onclick: irFalta })); }
  linhaExtra.replaceChildren(...L); linhaExtra.hidden = !L.length; encaixar();
}
export function montar(d) { // d: bandeja. Monta uma vez por aba.
  campo = null; linhaExtra = null; const novo = !P.palavras.length && !(P.semTexto || []).length;
  if (novo) { d.replaceChildren(el('p', { className: 'nota', style: 'padding-top:4px', textContent: 'O app ouve o vídeo no próprio aparelho, escreve no tempo da fala e confere no fim se ficou algum trecho sem texto.' }), el('div', { className: 'linha2' }, el('button', { className: 'perola cheia', textContent: 'Escrever a legenda', onclick: () => ui.escreverLegenda?.() })), el('div', { className: 'linha2' }, el('button', { className: 'vazado', textContent: 'Escrever à mão', onclick: aMao }))); return; }
  const titulo = el('div', { className: 'titulo-b some-digitando' }, chips([['frases', 'Frases'], ['estilo', 'Estilo'], ['fonte', 'Fonte'], ['cor', 'Cor'], ['lugar', 'Tamanho e lugar']], aba, v => { aba = v; montar(d); }), el('button', { className: 'so-icone', 'aria-label': 'Mais da legenda', html: ic('pontos'), onclick: mais })); titulo.firstChild.style.flex = '1';
  const L = P.leg, muda = (depois = true) => { pedirTinta(); if (depois) commit(); };
  if (aba === 'frases') {
    const g = frasePor(id) || frasePerto(st.t); id = g?.id || null; antes = g ? texto(g) : '';
    campo = el('textarea', { rows: 1, value: antes, 'aria-label': 'Texto da frase', autocapitalize: 'none', autocomplete: 'off', spellcheck: true, enterKeyHint: 'next', oninput: digitou, onkeydown: tecla, onfocus: () => { const q = frasePor(id); if (q && (st.t < q.de || st.t >= q.ate)) irPara((q.de + q.ate) / 2); st.sel = { tipo: 'legenda' }; comecarDigitar(yDe()); feito.hidden = false; }, onblur: () => { guardarAprendizado(); feito.hidden = true; pararDigitar(); if (falta?.nova) { tirarFalta(falta.f); falta = null; commit(); extras(); } } });
    const feito = el('button', { className: 'texto', textContent: 'Pronto', hidden: true, style: 'min-height:46px', onclick: () => campo.blur() });
    const bt = (i, n, f) => el('button', { html: ic(i) + `<span>${n}</span>`, onpointerdown: semRoubar, onclick: f });
    linhaExtra = el('div', { className: 'sug', hidden: true });
    d.replaceChildren(titulo, linhaExtra, el('div', { className: 'frase' }, el('button', { className: 'so-icone', html: ic('ant'), 'aria-label': 'Frase anterior', onpointerdown: semRoubar, onclick: () => vizinha(-1) }), el('div', { className: 'campo' }, campo), el('button', { className: 'so-icone', html: ic('prox'), 'aria-label': 'Próxima frase', onpointerdown: semRoubar, onclick: () => vizinha(1) }), feito),
      el('div', { className: 'bts' }, bt('ouvir', 'Ouvir', () => { const g = falta || frasePor(id); if (g) ouvirTrecho(g.de, falta ? g.ate : g.ps.at(-1).ate); }), bt('partir', 'Dividir', () => partirAqui()), bt('juntar', 'Juntar', juntarAtras), bt('destacar', 'Destacar', () => { const g = frasePor(id); if (!g) return; const n = campo.value.slice(0, campo.selectionStart).trim().split(/\s+/).filter(Boolean).length, w = digitando() ? g.ps[clamp(n - (/\s$/.test(campo.value.slice(0, campo.selectionStart)) ? 0 : 1), 0, g.ps.length - 1)] : g.ps.find(w => st.t < w.ate) || g.ps.at(-1); campo.blur(); destacar(w); ui.selecionar?.(st.sel); }), bt('apagar', 'Apagar', () => { const G = grupos(), k = G.findIndex(g => g.id === id); if (k < 0) return; apagarFrase(id); commit(); const g = grupos()[Math.min(k, grupos().length - 1)]; pedirTinta(); if (!g) return montar(d); mostrar(g, { ir: true }); }), bt('lista', 'Ver todas', verTodas))); extras(); return requestAnimationFrame(altura);
  }
  if (aba === 'estilo') return d.replaceChildren(titulo, chips(EST_LEG, L.estilo, v => { L.estilo = v; if (v === 'padrao') { L.fonte = F_LEG; L.tam = 56; L.caixaAlta = false; } muda(); }), chips([[false, 'Como falado'], [true, 'TUDO MAIÚSCULO']], !!L.caixaAlta, v => { L.caixaAlta = v; muda(); }));
  if (aba === 'fonte') return d.replaceChildren(titulo, fontes(L.fonte ?? F_LEG, v => { L.fonte = v; muda(); }), ...(L.estilo === 'editorial' ? [el('p', { className: 'nota', textContent: 'O estilo Editorial usa sempre a Jost.' })] : []));
  if (aba === 'cor') { const temAtiva = ['reels', 'caixa', 'karaoke'].includes(L.estilo), f = k => (v, fim) => { L[k] = v; muda(fim); }; return d.replaceChildren(titulo, cores(CORES, L.cor, f('cor')), ...(temAtiva ? [el('p', { className: 'nota', textContent: 'Palavra sendo falada' }), cores(CORES, L.corAtiva, f('corAtiva'))] : [])); }
  const r = regua([{ n: 'Tamanho', min: 30, max: 160, passo: 1, padrao: 56, pega: () => L.tam, poe: v => { L.tam = v; pedirTinta(); }, fmt: v => Math.round(v) }, { n: 'Altura', min: .1, max: .92, passo: .005, padrao: .7, pega: () => L.y, poe: v => { L.y = v; L.yManual = true; pedirTinta(); }, fmt: v => Math.round((1 - v) * 100) + '%' }, { n: 'Palavras', min: 1, max: 8, passo: 1, padrao: 5, pega: maxPalavras, poe: v => { L.ppl = v; refazerLinhas(); pedirTinta(); }, fmt: v => v }], { aoSoltar: () => commit() }); d.replaceChildren(titulo, ...r.els.filter(Boolean));
}
export const fontes = (v, f) => { const box = el('div', { className: 'fila' }, FONTES.map((ft, i) => el('button', { className: 'fonte' + (i === v ? ' on' : ''), style: `font:${ft[1]} 19px "${ft[0]}"`, textContent: ft[2], onclick: ev => { for (const b of box.children) b.classList.toggle('on', b === ev.currentTarget); f(i); } }))); requestAnimationFrame(() => { const a = box.querySelector('.on'); if (a) box.scrollLeft = a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2; }); return box; };
function aMao() { const de = st.t, ate = Math.min(total(), de + 2); if (ate - de < .3) return status('Volte um pouco a agulha.', true); id = novaFrase(de, ate, 'Escreva aqui'); commit(); ui.abrir?.('legenda'); campo?.focus(); campo?.select(); }
export function tocouLegenda(g) { aba = 'frases'; const q = g && frasePor(g) || frasePerto(st.t); id = q?.id || null; ui.selecionar?.({ tipo: 'legenda' }); if (q && (st.t < q.de || st.t >= q.ate)) irPara((q.de + q.ate) / 2); }
export const verFrase = gid => { aba = 'frases'; id = gid; };
function verTodas() { const F = faltasNaLinha().map(f => ({ de: f.de, falta: f })), L = [...grupos(), ...F].sort((a, b) => a.de - b.de), lista = el('div', { className: 'lista-frases' }, L.map(g => el('button', { className: g.id === id ? 'on' : '', html: `<small>${fmt(g.de)} s</small><span${g.falta ? ' class="falta"' : ''}>${g.falta ? 'Trecho sem texto. Toque para ouvir.' : g.ps.map(w => duvidaFala(w) ? `<u class="incerta">${esc(w.w)}</u>` : esc(w.w)).join(' ')}</span>`, onclick: () => { fechaFolha(); if (g.falta) { irPara(g.de); return irFalta(); } mostrar(g, { ir: true }); } })));
  folha(cabeca('Legenda inteira'), P.palavras.some(duvidaFala) ? el('p', { className: 'resumo', textContent: 'As pontilhadas são as que o app ouviu com menos certeza.' }) : null, lista); requestAnimationFrame(() => lista.querySelector('.on')?.scrollIntoView({ block: 'center' })); }
function mais() { folha(cabeca('Legenda'), el('div', { className: 'menu' }, el('button', { html: ic('lista') + 'Ver todas as frases', onclick: verTodas }), el('button', { html: ic('fala') + 'Ouvir de novo e reescrever', onclick: async () => { fechaFolha(); if (await avisar('Reescrever a legenda?', 'O app ouve o vídeo outra vez e as correções feitas à mão saem. Desfazer volta.', [['Reescrever', 'sim', true], ['Cancelar', null]]) === 'sim') ui.escreverLegenda?.(true); } }), el('button', { html: ic('mais') + 'Frase nova na agulha', onclick: () => { fechaFolha(); aMao(); } }), el('button', { html: ic('legenda') + (P.leg.fora ? 'Mostrar a legenda no vídeo' : 'Esconder a legenda do vídeo'), onclick: () => { fechaFolha(); P.leg.fora = !P.leg.fora; commit(); pedirTinta(); ui.tudo?.(); } }), el('button', { className: 'perigo', html: ic('apagar') + 'Apagar a legenda', onclick: () => { fechaFolha(); P.palavras = []; P.falaFonte = []; P.semTexto = []; id = null; commit(); st.sel = null; pedirTinta(); ui.tudo?.(); status('Legenda apagada. Desfazer volta.'); } }))); }
ui.tocouLegenda = tocouLegenda;
