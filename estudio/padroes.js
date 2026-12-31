// O que já vem pronto. De fábrica, o que Caio aprovou (GOSTO_DR_CAIO e padroes/legenda.json). Por cima, o último ajuste dele.
// Regra única: o próximo nasce igual ao último que ele ajustou, neste vídeo e nos seguintes. Lugar na tela só vale dentro do mesmo vídeo.
import { P, F_LEG, ls } from './motor/estado.js';

const CHAVE = 'ms-padroes-1';
const lerG = () => { try { const o = JSON.parse(ls(CHAVE) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
let G = lerG(); const guardar = () => ls(CHAVE, JSON.stringify(G)), copia = o => o && JSON.parse(JSON.stringify(o));
const pega = (o, ks) => { const r = {}; for (const k of ks) if (o[k] !== undefined) r[k] = copia(o[k]); return r; };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- textos ---------- */
const LETRA = { cor: '#ffffff', cor2: '#000000', estilo: 'suave', alinh: 'center', caber: true, larg: .84, saida: 'sumir', sombraPlano: 'perto' };
// Título e destaque em Anton, apoio em Jost: a dupla aprovada. Os três de luz são os do Light Touch.
export const MODELOS = {
  destaque: { nome: 'Destaque', ...LETRA, fonte: 3, tam: 166, caixaAlta: true, anim: 'aproximar', y: .24 },
  apoio: { nome: 'Apoio', ...LETRA, fonte: 6, tam: 60, caixaAlta: false, larg: .76, caber: false, anim: 'surgir', y: .34 },
  titulo: { nome: 'Título', ...LETRA, fonte: 3, tam: 190, caixaAlta: true, larg: .86, anim: 'palavra', y: .4 },
  etiqueta: { nome: 'Etiqueta', ...LETRA, fonte: 5, tam: 52, caixaAlta: true, larg: .8, caber: false, anim: 'surgir', y: .17 },
  lampada: { nome: 'Acender', ...LETRA, fonte: 3, tam: 275, caixaAlta: true, larg: .87, anim: 'lampada', segueTronco: true, y: .567, livre: 'LUZ', dur: 2.6 },
  parede: { nome: 'Na parede', ...LETRA, fonte: 1, tam: 138, caixaAlta: false, larg: .87, anim: 'parede', atras: true, y: .185, livre: 'Light Touch', dur: 2.6 },
  inflar: { nome: 'Inflar', ...LETRA, fonte: 3, tam: 198, caixaAlta: true, larg: .87, anim: 'inflar', atras: true, y: .185, livre: 'EXAGERADO', dur: 3.25 }
};
export const LUZES = ['lampada', 'parede', 'inflar'];
const K_LETRA = ['fonte', 'tam', 'cor', 'cor2', 'estilo', 'alinh', 'caixaAlta', 'caber', 'larg', 'anim', 'saida', 'vertical', 'sombraPlano', 'potencia', 'profundidade', 'ondaForca', 'ondaVoltas', 'segueTronco'], K_LUGAR = ['x', 'y', 'rot', 'atras'];
export function qualModelo(tx) { if (MODELOS[tx.modelo]) return tx.modelo; if (LUZES.includes(tx.anim)) return tx.anim; if (tx.kit === 'etiqueta' || tx.kit === 'titulo') return tx.kit; if (tx.kit === 'nome') return 'apoio'; return tx.caixaAlta || tx.fonte === 3 || tx.kw ? 'destaque' : 'apoio'; }
export const modeloAtual = () => MODELOS[P.modeloAtual] ? P.modeloAtual : MODELOS[G.modelo] ? G.modelo : 'destaque';
export function escolherModelo(id) { P.modeloAtual = id; G.modelo = id; guardar(); }
// Só a letra: fábrica, depois o que ele usa sempre, depois o que ajustou neste vídeo.
export function letraDe(id) { const { nome, livre, y, atras, dur, ...f } = MODELOS[id]; return { ...f, ...G.textos?.[id], ...P.modelos?.[id]?.letra }; }
export const lugarDe = id => ({ x: .5, y: MODELOS[id].y, rot: 0, atras: !!MODELOS[id].atras, ...P.modelos?.[id]?.lugar });
export const duracaoDe = id => P.modelos?.[id]?.dur ?? MODELOS[id].dur ?? 0;
export const lugarMeu = id => !!P.modelos?.[id]?.lugar;
export const mudei = id => !!(G.textos?.[id] || P.modelos?.[id]);
export function esquecerModelo(id) { if (G.textos) delete G.textos[id]; if (P.modelos) delete P.modelos[id]; guardar(); }
export const vestir = (tx, id) => { for (const k of K_LETRA) delete tx[k]; delete tx.kit; Object.assign(tx, letraDe(id), { modelo: id }); return tx; };

// Chamado a cada mudança guardada. Se a letra ou o lugar de um texto dele mudou, vira o modelo do próximo.
let vistos = new Map(), legVista = '', cenaVista = '', somVisto = '', dono = null, base = null;
const retrato = tx => JSON.stringify([pega(tx, K_LETRA), pega(tx, K_LUGAR), +(tx.ate - tx.de).toFixed(2)]);
export function esquecer() { vistos = new Map(); legVista = cenaVista = somVisto = ''; dono = null; base = null; }
// Desfazer também desfaz o que o app tinha aprendido naquele passo.
export function desfez() { if (base) { G.textos = copia(base.textos) || {}; for (const id in P.modelos || {}) if (P.modelos[id].letra) G.textos[id] = copia(P.modelos[id].letra); const r = JSON.stringify(pega(P.leg || {}, K_LEG)); if (r === base.leg) { if (base.legenda) G.legenda = copia(base.legenda); else delete G.legenda; } else G.legenda = { ...JSON.parse(r), ...(G.legenda?.y ? { y: G.legenda.y } : {}) }; guardar(); } notar(null); }
export function notar(id) {
  if (!base && P.leg) base = { textos: copia(G.textos), legenda: copia(G.legenda), leg: JSON.stringify(pega(P.leg, K_LEG)) }; const novo = dono !== P.clipes; dono = P.clipes;   // projeto que acabou de abrir ou de voltar no desfazer: só olha
  const V = new Map(); for (const tx of P.textos || []) { if (tx.ad || !(tx.ate > 0)) continue; const r = retrato(tx), a = vistos.get(tx.id); V.set(tx.id, r); if (novo || !a || a === r || tx.id !== id || tx.kw) continue;
    const [la, pa, da] = JSON.parse(a), [lb, pb, db] = JSON.parse(r), q = qualModelo(tx), m = LUZES.includes(lb.anim) ? lb.anim : LUZES.includes(q) ? 'destaque' : q, M = (P.modelos ||= {})[m] ||= {}; tx.modelo = m;
    if (tx.largAuto && lb.larg === tx.largAuto) lb.larg = letraDe(m).larg;   // largura que a cena mandou não vira gosto dele
    if (!igual(la, JSON.parse(r)[0])) { M.letra = lb; (G.textos ||= {})[m] = lb; if (tx.lugarMeu) M.lugar = pb; if (modeloAtual() !== m) escolherModelo(m); guardar(); }
    else if (!igual(pa, pb) && tx.lugarMeu) M.lugar = pb;
    if (da !== db) M.dur = db; }
  vistos = V; notarLegenda(novo); notarSom(novo); notarCena(novo);
}

/* ---------- legenda ---------- */
const K_LEG = ['estilo', 'fonte', 'tam', 'cor', 'corAtiva', 'caixaAlta', 'ppl'];
export const LEG = { estilo: 'padrao', fonte: F_LEG, tam: 56, cor: '#ffffff', corAtiva: '#ffffff', caixaAlta: false, ppl: 5, y: .7 };
export const legendaInicial = () => { const g = G.legenda || {}, L = { ...LEG, ...pega(g, K_LEG) }; if (g.y) { L.y = g.y; L.yManual = true; } return L; };
export const legendaMudou = () => K_LEG.some(k => (P.leg[k] ?? LEG[k]) !== LEG[k]);
export function legendaPadrao() { const { y, ...r } = LEG; Object.assign(P.leg, r); delete G.legenda; guardar(); }
export const alturaSempre = () => !!G.legenda?.y; export function porAlturaSempre(v) { G.legenda = { ...G.legenda }; if (v) { G.legenda.y = P.leg.y; P.leg.yManual = true; } else delete G.legenda.y; guardar(); }
function notarLegenda(novo) { const r = JSON.stringify(pega(P.leg || {}, K_LEG)); if (!novo && legVista && r !== legVista) { G.legenda = { ...JSON.parse(r), ...(G.legenda?.y ? { y: P.leg.y } : {}) }; guardar(); } else if (!novo && G.legenda?.y && P.leg.yManual && G.legenda.y !== P.leg.y) { G.legenda.y = P.leg.y; guardar(); } legVista = r; }

/* ---------- música e voz ---------- */
export const somInicial = () => ({ vol: .8, fIn: .5, fOut: 1.5, ...G.som?.musica });
// A voz nasce com o som do Light Touch, aprovado em 28/12 e pedido em 30/12. Quem já tinha desligado o ajuste automático continua com a voz original.
export function aplicarSom() { const p = P.padrao; if (!p) return; const s = G.som || {}; if (s.duck) Object.assign(p.duck, s.duck); p.voz = { ...p.voz, lt: s.voz?.auto !== false, ...s.voz }; }
function notarSom(novo) { const m = P.musica, r = JSON.stringify([m ? pega(m, ['vol', 'fIn', 'fOut']) : null, P.padrao?.duck, P.padrao?.voz]); if (!novo && somVisto && r !== somVisto) { const [mu, duck, voz] = JSON.parse(r); G.som = { ...G.som, ...(mu ? { musica: mu } : {}), duck, ...(voz ? { voz } : {}) }; guardar(); } somVisto = r; }

/* ---------- imagem: cor, luz, sombra e ambiente ---------- */
const K_CENA = ['look', 'forcaCor', 'corNova', 'adj', 'luzPlano', 'luzForca', 'luzLado', 'luzDist', 'luzCamera', 'ambiente', 'luzStory', 'luzMovel', 'sala'];
const K_COR = ['look', 'forcaCor', 'corNova', 'adj'];
export const temCena = c => !!(c && (c.look || Object.values(c.adj || {}).some(v => v) || (c.luzPlano && c.luzPlano !== 'off') || c.ambiente || c.luzStory?.retrato || c.sala));
export const vestirCena = (de, para, soCor) => { const ks = soCor ? K_COR : K_CENA; for (const k of ks) if (de[k] === undefined) { if (k !== 'adj' && k !== 'look') delete para[k]; } else para[k] = copia(de[k]); return para; };
function notarCena(novo) { const c = P.clipes?.find(c => c.tipo !== 'ad' && !c.respiro); if (!c) return; const r = JSON.stringify(pega(c, K_CENA)); if (!novo && cenaVista && r !== cenaVista && temCena(c)) { (G.cenas ||= {})[P.id0 ||= Date.now().toString(36)] = { t: Date.now(), cena: JSON.parse(r) }; const ks = Object.keys(G.cenas).sort((a, b) => G.cenas[b].t - G.cenas[a].t); for (const k of ks.slice(3)) delete G.cenas[k]; guardar(); } cenaVista = r; }
// A luz do último vídeo dele, para repetir com um toque. Não entra sozinha: cada gravação tem a sua luz.
export function cenaAnterior() { const ks = Object.keys(G.cenas || {}).filter(k => k !== P.id0).sort((a, b) => G.cenas[b].t - G.cenas[a].t); return ks.length ? copia(G.cenas[ks[0]].cena) : null; }

/* ---------- tela de padrões ---------- */
export const resumo = () => ({ textos: Object.keys(G.textos || {}).filter(k => MODELOS[k]), legenda: !!G.legenda, som: !!G.som, cena: !!Object.keys(G.cenas || {}).length });
export function voltarTudo() { G = {}; guardar(); }
