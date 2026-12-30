// O que cada botão faz com o projeto. Sem tela aqui: cada ação muda o projeto, guarda e avisa.
import * as PD from '../video-padrao.js'; import * as LT from '../video-luz.js';
import { P, M, st, novoId, layout, total, clamp, ehAD, selObj, camadas, porFormato, brollsEm } from './motor/estado.js';
import { limparVideos, rotulosAD } from './motor/midia.js';
import { ajustarTela, luzDoTake } from './motor/cena.js'; import { parar, irPara, esParado } from './motor/som.js';
import { soltarCena, intencaoBR } from './motor/roteiro.js'; import { palavraNoPonto } from './motor/automatico.js';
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
export function novoTexto() {
  parar(); const T = total(), de = Math.min(st.t, Math.max(0, T - .6)), tx = { id: novoId('t'), texto: 'Seu texto', fonte: 1, tam: 96, cor: '#ffffff', cor2: '#000000', estilo: 'suave', alinh: 'center', caixaAlta: false, larg: .84, x: .5, y: .3, rot: 0, anim: 'aproximar', saida: 'sumir', de, ate: Math.min(T, de + 3) };
  P.textos.push(tx); st.sel = { tipo: 'texto', id: tx.id }; commit(); irPara(Math.min(tx.de + .7, (tx.de + tx.ate) / 2)); return tx;
}
export function destacar(w = palavraNoPonto()) {
  if (!w) return status('Leve a agulha até a palavra falada.', true); parar(); const T = total(), de = Math.min(w.de, Math.max(0, T - 1)), ate = Math.min(T, Math.max(w.ate + .5, de + 1.5)), c = camadas(de)[0]?.c;
  const tx = { id: novoId('t'), manual: true, texto: w.w.replace(/[.,!?;:…]+$/u, ''), de, ate, fonte: 3, tam: 118, cor: '#ffffff', cor2: '#000000', estilo: 'sombra', alinh: 'center', caixaAlta: true, caber: true, larg: .84, x: .5, y: c?.kwY ?? .24, rot: 0, anim: 'aproximar', saida: 'sumir' };
  P.textos = P.textos.filter(t => !(t.kw && t.de < ate && t.ate > de)); P.textos.push(tx); st.sel = { tipo: 'texto', id: tx.id }; pronto(Math.min(ate - .05, de + .6)); return tx;
}
export function letreiroDeLuz(anim) {
  const c = takeAtual(), l = c && linhaDe(c); if (!l) return; const w = palavraNoPonto(), fim = l.ini + l.d, usar = w && w.de >= l.ini && w.de < fim, de = clamp(usar ? w.de : st.t, l.ini, Math.max(l.ini, fim - .45)), ate = Math.min(fim, de + (anim === 'inflar' ? 3.25 : 2.6));
  const tx = { id: novoId('t'), manual: true, texto: usar ? w.w.replace(/[.,!?;:…]+$/u, '') : ({ lampada: 'LUZ', parede: 'Light Touch', inflar: 'EXAGERADO' })[anim], de, ate, fonte: anim === 'parede' ? 1 : 3, tam: anim === 'lampada' ? 275 : anim === 'parede' ? 138 : 198, cor: '#ffffff', cor2: '#000000', estilo: 'suave', alinh: 'center', caixaAlta: anim !== 'parede', larg: .87, x: .5, y: anim === 'lampada' ? .567 : .185, rot: 0, segueTronco: anim === 'lampada', atras: anim !== 'lampada', anim, saida: 'sumir' };
  if (usar) P.textos = P.textos.filter(v => !(v.kw && v.de < ate && v.ate > de)); P.textos.push(tx); st.sel = { tipo: 'texto', id: tx.id }; pronto(de + Math.min(.68, (ate - de) / 2)); return tx;
}
// Palavra-chave automática que ele toca vira texto dele: refazer os destaques não apaga mais.
export function meu(tx) { if (tx?.kw) { delete tx.kw; tx.manual = true; } return tx; }
export function textoMudou(tx, v) { meu(tx); tx.texto = v; if (tx.roteiro) { Object.assign(tx.roteiro, intencaoBR(v)); delete tx.roteiro.plano; delete tx.profundidade; } }
export function porPlano(tx, plano, pontos) { soltarCena(tx); if (tx.roteiro) { for (const k of ['trilha', 'automatico', 'box', 'superficie']) delete tx.roteiro[k]; tx.roteiro.dir = 1; } meu(tx); tx.atras = plano === 'pessoa'; if (plano === 'objeto') tx.poligono = pontos; else delete tx.poligono; if (tx.estilo === 'oco' && !tx.atras) tx.estilo = 'suave'; pronto(); }
export function porEstilo(o, v) { meu(o); if (['oco', 'janela'].includes(v) && (o.anim === 'onda' || LT.emissor(o))) o.anim = 'nenhuma'; if (v === 'oco') { soltarCena(o); delete o.poligono; } o.estilo = v; }
export function porEntrada(o, v) { meu(o); if ((v === 'onda' || LT.emissor({ anim: v })) && ['oco', 'janela'].includes(o.estilo)) o.estilo = 'suave'; o.anim = v; }
export function tempoTexto(o, lado) { soltarCena(o); meu(o); delete o.ad; delete o.respiro; if (lado === 'de') o.de = Math.min(st.t, o.ate - .2); else if (lado === 'ate') o.ate = Math.max(st.t, o.de + .2); else { o.de = 0; o.ate = total(); } }

/* ---------- ajuste para um take ou para todos ---------- */
export const alvos = (todos, c = alvoImagem()) => !c ? [] : todos ? (P.camadas?.includes(c) ? P.camadas : P.clipes.filter(x => !ehAD(x))) : [c];
export function porLuzFundo(todos, campo, v) { P.story ||= { kwEstilo: 'cena', kwMax: -1 }; for (const c of alvos(todos)) c.luzStory = { ...luzDoTake(c), [campo]: v }; }
export const brollNaAgulha = () => brollsEm(st.t).at(-1)?.c || null;
export { pronto };
