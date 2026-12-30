// O que cada botão faz com o projeto. Sem tela aqui: cada ação muda o projeto, guarda e avisa.
import * as PD from '../video-padrao.js'; import * as LT from '../video-luz.js';
import { P, M, st, novoId, layout, total, clamp, ehAD, selObj, camadas, porFormato, brollsEm } from './motor/estado.js';
import { limparVideos, rotulosAD } from './motor/midia.js';
import { ajustarTela, luzDoTake } from './motor/cena.js'; import { parar, irPara, esParado } from './motor/som.js';
import { soltarCena, intencaoBR } from './motor/roteiro.js'; import { palavraNoPonto } from './motor/automatico.js';
import { colado } from './motor/texto.js'; import { comporDestaque, limparTermo, KW } from './motor/palavras.js'; import * as PR from './padroes.js';
import { ui, status } from './motor/ganchos.js'; import { commit } from './projeto.js'; import { frasePor } from './legenda.js';

const copia = o => JSON.parse(JSON.stringify(o)); const pronto = (ir = st.t) => { commit(); irPara(ir); ui.tudo?.(); };
// O take embaixo da agulha é sempre o alvo, sem precisar selecionar antes.
export function takeAtual() { const s = selObj(); if (s && st.sel.tipo === 'clipe') return s; const cs = camadas(st.t); return (cs.trans?.p >= .5 ? cs[1] : cs[0])?.c || P.clipes.at(-1) || null; }
export const alvoImagem = () => st.sel?.tipo === 'broll' ? selObj() : takeAtual();
export const linhaDe = c => layout().find(l => l.c.id === c.id);

export function dividir() {
  const c = takeAtual(), l = c && linhaDe(c); if (!l) return; const r = st.t - l.ini; if (ehAD(c)) return status('O antes e depois não se divide.', true); if (r < .1 || r > l.d - .1) return status('Leve a agulha para dentro do take, longe da borda.', true);
  parar(); const s = c.ini + r * c.vel, n = copia(c); n.id = novoId('c'); n.ini = s; c.fim = s; n.fIn = 0; c.fOut = 0; n.tr = c.tr; c.tr = { tipo: 'nenhuma', d: .5 }; P.clipes.splice(P.clipes.indexOf(c) + 1, 0, n); st.sel = { tipo: 'clipe', id: n.id }; pronto();
}
export function apagar() {
  parar(); const s = st.sel, o = selObj();
  if (s?.tipo === 'texto' && o) P.textos.splice(P.textos.indexOf(o), 1); else if (s?.tipo === 'broll' && o) P.camadas.splice(P.camadas.indexOf(o), 1);
  else { const c = takeAtual(); if (!c) return; if (P.clipes.length < 2) return status('Este é o único take do vídeo.', true); const l = linhaDe(c); P.clipes.splice(P.clipes.indexOf(c), 1); st.sel = null; limparVideos(); return pronto(Math.max(0, Math.min(l.ini + .01, total()))); }
  st.sel = null; limparVideos(); pronto();
}
export function duplicar() {
  parar(); const s = st.sel, o = selObj();
  if (s?.tipo === 'texto' && o) { const n = copia(o); n.id = novoId('t'); delete n.ad; delete n.kw; n.y = clamp(n.y + .07, .05, .95); P.textos.push(n); st.sel = { tipo: 'texto', id: n.id }; return pronto(); }
  if (s?.tipo === 'broll' && o) { const n = copia(o), d = o.ate - o.de; n.id = novoId('b'); n.de = o.ate; n.ate = o.ate + d; P.camadas.push(n); st.sel = { tipo: 'broll', id: n.id }; return pronto(n.de + .02); }
  const c = takeAtual(); if (!c) return; const n = copia(c); n.id = novoId('c'); P.clipes.splice(P.clipes.indexOf(c) + 1, 0, n); if (ehAD(n)) rotulosAD(n, true); st.sel = { tipo: 'clipe', id: n.id }; commit(); pronto(linhaDe(n).ini + .02);
}
export function mover(passo) { const c = takeAtual(), i = P.clipes.indexOf(c), j = i + passo; if (j < 0 || j >= P.clipes.length) return status(passo < 0 ? 'Já é o primeiro.' : 'Já é o último.'); parar(); [P.clipes[i], P.clipes[j]] = [P.clipes[j], P.clipes[i]]; st.sel = { tipo: 'clipe', id: c.id }; commit(); pronto(linhaDe(c).ini + .02); }
export function zoomAqui() {
  parar(); const c = takeAtual(), l = c && linhaDe(c); if (!l || ehAD(c)) return; const local = c.ini + (st.t - l.ini) * c.vel, zs = c.enfases ||= [], i = zs.findIndex(z => local >= z.ini && local < z.fim);
  if (i >= 0) { zs.splice(i, 1); pronto(); return status('Zoom retirado'); } const ini = Math.max(c.ini, Math.min(local, c.fim - c.vel)); zs.push({ ini, fim: Math.min(c.fim, ini + 1.5 * c.vel) }); pronto(Math.min(l.ini + l.d - .02, st.t + .25)); status('Zoom de 1,5 s aqui. Toque de novo para tirar.');
}
export function formato(f) { P.formato = f; porFormato(f); ajustarTela(esParado()); pronto(); }

/* ---------- textos ---------- */
const limpa = w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%°]+$/gu, ''), norma = s => String(s).toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]|[^\p{L}\p{N} ]/gu, '');
// Cria um texto com o modelo pedido: a letra é a do último que ele ajustou, e o lugar é o que ele escolheu ou o vão livre da cena.
export function criarTexto(id, texto, de, ate) {
  parar(); const tx = { id: novoId('t'), manual: true, texto, de, ate, cor2: '#000000', modelo: id, ...PR.letraDe(id), ...PR.lugarDe(id) };
  if (!PR.lugarMeu(id)) naCena(tx, id); P.textos.push(tx); return tx;
}
// Põe no vão livre deste take, longe do rosto. Sem leitura da cena, fica no lugar do modelo.
function naCena(tx, id) { if (PR.LUZES.includes(id)) return; const l = layout().find(l => tx.de >= l.ini - .01 && tx.de < l.ini + l.d), r = l && !ehAD(l.c) && comporDestaque({ c: l.c, ini: l.ini, d: l.d, de: tx.de, ate: tx.ate, termo: limparTermo(tx.texto), texto: tx.texto, peso: 1, pergunta: false }, KW.cena, false);
  if (!r) return; Object.assign(tx, { x: r.x, y: r.y, atras: r.atras, fundoClaro: r.fundoClaro }); if (r.larg < tx.larg) tx.larg = tx.largAuto = r.larg; if (r.atras) tx.sombraPlano = 'fundo'; }
const maiuscula = s => s.charAt(0).toLocaleUpperCase('pt-BR') + s.slice(1);
export function novoTexto(id = PR.modeloAtual()) {
  const T = total(), de = Math.min(st.t, Math.max(0, T - .6)), tx = criarTexto(id, PR.MODELOS[id].livre || 'Seu texto', de, Math.min(T, de + (PR.duracaoDe(id) || 3)));
  st.sel = { tipo: 'texto', id: tx.id }; commit(); irPara(Math.min(tx.de + .7, (tx.de + tx.ate) / 2)); return tx;
}
// O texto na tela que mostra esta palavra falada, se houver.
export const destaqueDe = w => { const n = norma(w.w).trim(); return !n ? null : P.textos.find(t => !t.ad && t.ate > 0 && (t.pals ? t.pals.includes(w.id) : w.de > t.de - .3 && w.de < t.ate + .05 && norma(t.texto).split(/\s+/).includes(n))) || null; };
// Um toque na palavra: ela vai para a tela no tempo da fala. Nome composto (Light Touch, Body HD) vai inteiro.
export function destacar(w = palavraNoPonto(), { abrir = false } = {}) {
  if (!w) return status('Leve a agulha até a palavra falada.', true); const Q = P.palavras, k = Q.findIndex(x => x.id === w.id), ps = [w]; let i = k, j = k;
  while (i > 0 && colado(Q[i - 1], Q[i])) ps.unshift(Q[--i]); while (Q[j + 1] && colado(Q[j], Q[j + 1])) ps.push(Q[++j]);
  const id = PR.modeloAtual(), T = total(), de = clamp(ps[0].de - .06, 0, Math.max(0, T - 1)), l = layout().find(l => de >= l.ini - .01 && de < l.ini + l.d), fimTake = l ? l.ini + l.d : T, quer = Math.max(ps.at(-1).ate + .5, de + (PR.duracaoDe(id) || 1.5)); let ate = Math.min(T, fimTake - de >= 1 ? Math.min(quer, fimTake) : quer);
  P.textos = P.textos.filter(t => !(t.kw && t.de < ate && t.ate > de)); const vizinhos = P.textos.filter(t => t.manual && !t.ad && t.modelo === id && t.ate > de && t.de < ate);   // dois destaques nunca ficam um em cima do outro
  for (const t of vizinhos) { if (t.de < de && de - t.de >= .7) t.ate = de - .02; else if (t.de > de && t.de - de >= .7) ate = Math.min(ate, t.de - .02); }
  const dito = ps.map(p => limpa(p.w)).join(' '), tx = criarTexto(id, PR.letraDe(id).caixaAlta ? dito : maiuscula(dito), de, ate); tx.pals = ps.map(p => p.id); st.sel = abrir ? { tipo: 'texto', id: tx.id } : null; pronto(Math.min(ate - .05, de + .68)); return tx;
}
export function tirarTexto(tx) { parar(); P.textos = P.textos.filter(t => t !== tx); if (st.sel?.id === tx.id) st.sel = null; pronto(); }
// Junta com o destaque da palavra vizinha: "menos" + "produto" viram uma peça só.
export function vizinhoDe(tx) { const Q = P.palavras, ks = (tx.pals || []).map(id => Q.findIndex(w => w.id === id)).filter(k => k >= 0); if (!ks.length) return null; const a = Q[Math.min(...ks) - 1], b = Q[Math.max(...ks) + 1], A = a && destaqueDe(a), B = b && destaqueDe(b); return A && A !== tx ? { tx: A, antes: true } : B && B !== tx ? { tx: B, antes: false } : null; }
export function juntarTextos(tx, v) { const [a, b] = v.antes ? [v.tx, tx] : [tx, v.tx]; a.texto += ' ' + b.texto; a.ate = Math.max(a.ate, b.ate); a.pals = [...(a.pals || []), ...(b.pals || [])]; delete a.largAuto; a.larg = Math.max(a.larg, .7); a.manual = true; delete a.kw; P.textos = P.textos.filter(t => t !== b); pronto(Math.min(a.ate - .05, a.de + .8)); return a; }
export function porModelo(tx, id) { meu(tx); const antes = PR.LUZES.includes(tx.modelo), luz = PR.LUZES.includes(id); soltarCena(tx); PR.vestir(tx, id); delete tx.largAuto; if ((antes || luz) && !tx.lugarMeu) { Object.assign(tx, PR.lugarDe(id)); if (!PR.lugarMeu(id)) naCena(tx, id); } if (!tx.caixaAlta) tx.texto = maiuscula(tx.texto); if (luz && tx.ate - tx.de < 2) tx.ate = Math.min(total(), tx.de + PR.duracaoDe(id)); PR.escolherModelo(id); }
// A letra deste vai para todos os outros textos do vídeo. Cada um continua no seu lugar e no seu tempo.
export function igualarTextos(tx) { const L = PR.letraDe(PR.qualModelo(tx)); let n = 0; for (const t of P.textos) { if (t === tx || t.ad || !(t.ate > 0) || PR.LUZES.includes(t.anim) !== PR.LUZES.includes(tx.anim)) continue; const larg = t.larg; meu(t); PR.vestir(t, PR.qualModelo(tx)); for (const k of ['fonte', 'tam', 'cor', 'cor2', 'estilo', 'alinh', 'caixaAlta', 'anim', 'saida']) t[k] = tx[k] ?? L[k]; if (t.largAuto) t.larg = larg; n++; } return n; }
// Palavra-chave automática que ele toca vira texto dele: refazer os destaques não apaga mais.
export function meu(tx) { if (tx?.kw) { delete tx.kw; tx.manual = true; } return tx; }
export function textoMudou(tx, v) { meu(tx); tx.texto = v; if (tx.roteiro) { Object.assign(tx.roteiro, intencaoBR(v)); delete tx.roteiro.plano; delete tx.profundidade; } }
export function porPlano(tx, plano, pontos) { tx.lugarMeu = true; soltarCena(tx); if (tx.roteiro) { for (const k of ['trilha', 'automatico', 'box', 'superficie']) delete tx.roteiro[k]; tx.roteiro.dir = 1; } meu(tx); tx.atras = plano === 'pessoa'; if (plano === 'objeto') tx.poligono = pontos; else delete tx.poligono; if (tx.estilo === 'oco' && !tx.atras) tx.estilo = 'suave'; pronto(); }
export function porEstilo(o, v) { meu(o); if (['oco', 'janela'].includes(v) && (o.anim === 'onda' || LT.emissor(o))) o.anim = 'nenhuma'; if (v === 'oco') { soltarCena(o); delete o.poligono; } o.estilo = v; }
export function porEntrada(o, v) { meu(o); if ((v === 'onda' || LT.emissor({ anim: v })) && ['oco', 'janela'].includes(o.estilo)) o.estilo = 'suave'; o.anim = v; }
export function tempoTexto(o, lado) { soltarCena(o); meu(o); delete o.ad; delete o.respiro; if (lado === 'de') o.de = Math.min(st.t, o.ate - .2); else if (lado === 'ate') o.ate = Math.max(st.t, o.de + .2); else { o.de = 0; o.ate = total(); } }

/* ---------- ajuste para um take ou para todos ---------- */
export const alvos = (todos, c = alvoImagem()) => !c ? [] : todos ? (P.camadas?.includes(c) ? P.camadas : P.clipes.filter(x => !ehAD(x))) : [c];
export function porLuzFundo(todos, campo, v) { P.story ||= { kwEstilo: 'cena', kwMax: -1 }; for (const c of alvos(todos)) c.luzStory = { ...luzDoTake(c), [campo]: v }; }
export const brollNaAgulha = () => brollsEm(st.t).at(-1)?.c || null;
export { pronto };
