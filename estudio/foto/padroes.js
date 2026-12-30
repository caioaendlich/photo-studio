// O que já vem pronto na Foto. De fábrica, o que Caio aprovou. Por cima, o último ajuste dele: o próximo nasce igual ao último.
import { st } from './motor.js'; import { ganhosDe } from './campos.js';
const CHAVE = 'ms-padroes-foto-1', copia = o => o && JSON.parse(JSON.stringify(o));
let G = (() => { try { const o = JSON.parse(localStorage.getItem(CHAVE) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } })();
const guardar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(G)); } catch {} };
export const foto = () => JSON.stringify(G); export const porFoto = s => { if (s && s !== JSON.stringify(G)) { G = JSON.parse(s); guardar(); } };   // o desfazer devolve também o que foi aprendido
const pega = (o, ks) => { const r = {}; for (const k of ks) if (o[k] !== undefined) r[k] = copia(o[k]); return r; };

/* ---------- textos ---------- */
const BASE = { cor: '#ffffff', alinhar: 'center', luz: true, sombra: 0, esp: 0, entre: 1.05, rot: 0, incl: 0, arco: 0, sx: 1, sy: 1, opac: 1, profundidade: false, modoFoco: '', entrada: '' };
// linhas = até quantas linhas o texto pode quebrar sozinho; tam = tamanho pedido, que diminui só se não couber.
export const MODELOS = {
  destaque: { nome: 'Destaque', ex: 'DESTAQUE', ...BASE, fonte: 'Anton', peso: 400, pesoDestaque: 400, tam: 330, caixa: true, esp: .004, entre: 1.02, larg: .86, linhas: 3, plano: 'auto', y: .24 },
  apoio: { nome: 'Apoio', ex: 'Escreva a frase de apoio', ...BASE, fonte: 'Jost', peso: 500, pesoDestaque: 500, tam: 54, caixa: false, entre: 1.18, larg: .74, linhas: 9, plano: 'frente', y: .34 },
  titulo: { nome: 'Título', ex: 'ESCREVA O TÍTULO', ...BASE, fonte: 'Anton', peso: 400, pesoDestaque: 400, tam: 168, caixa: true, esp: .004, entre: 1.04, larg: .84, linhas: 5, plano: 'frente', y: .7 },
  etiqueta: { nome: 'Etiqueta', ex: 'ETIQUETA', ...BASE, fonte: 'Jost', peso: 300, pesoDestaque: 500, tam: 38, caixa: true, esp: .26, entre: 1.4, larg: .84, linhas: 4, plano: 'frente', y: .15 },
  assinatura: { nome: 'Assinatura', ex: 'Dr. Caio Endlich', ...BASE, fonte: 'Jost', peso: 400, pesoDestaque: 500, tam: 34, caixa: false, esp: .04, entre: 1.3, larg: .84, linhas: 3, plano: 'frente', y: .84 }
};
export const ASSINA = ['Dr. Caio Endlich', 'Dr. Caio Endlich · CRM-ES 17607', '@caioendlich.md', 'CAIO ENDLICH'];
const K_LETRA = ['fonte', 'peso', 'pesoDestaque', 'tam', 'tamMeu', 'caixa', 'cor', 'esp', 'entre', 'alinhar', 'larg', 'luz', 'sombra', 'incl', 'arco', 'sx', 'sy', 'opac', 'profundidade', 'modoFoco', 'desfoqueFoco', 'escuroFoco', 'veuFoco', 'escurecerFoco', 'entrada', 'durEntrada', 'plano'];
export const qualModelo = L => MODELOS[L.modelo] ? L.modelo : /^Assinatura/.test(L.nome || '') ? 'assinatura' : L.fonte === 'Anton' || (L.caixa && L.tam > 90) ? 'destaque' : L.caixa && L.tam < 60 ? 'etiqueta' : 'apoio';
export const modeloAtual = () => MODELOS[G.modelo] ? G.modelo : 'destaque';
export const escolherModelo = id => { G.modelo = id; guardar(); };
export const letraDe = id => { const { nome, ex, y, ...f } = MODELOS[id]; return { ...f, ...G.textos?.[id] }; };
export const mudei = id => !!G.textos?.[id];
export const esquecerModelo = id => { if (G.textos) delete G.textos[id]; guardar(); };
export const vestir = (L, id) => { for (const k of K_LETRA) delete L[k]; delete L.corAuto; Object.assign(L, letraDe(id), { modelo: id }); return L; };
export const letraIgual = (de, para) => { for (const k of K_LETRA) { if (k === 'plano') continue; if (de[k] === undefined) delete para[k]; else para[k] = copia(de[k]); } if (de.corAuto) para.corAuto = true; else delete para.corAuto; };

/* ---------- efeitos, formas e estilos de palavra: o ajuste de cada um também fica ---------- */
const chaveF = L => L.forma === 'receita' ? 'r-' + L.receita : L.forma;
export const vestirForma = L => { const g = G.formas?.[chaveF(L)]; if (g) Object.assign(L, copia(g)); return L; };
export const formaMudou = L => !!G.formas?.[chaveF(L)]; export const esquecerForma = L => { if (G.formas) delete G.formas[chaveF(L)]; guardar(); };

/* ---------- a cada mudança guardada ---------- */
let vistos = new Map(), cena = '';
const retrato = L => L.tipo === 'texto' ? JSON.stringify({ ...pega(L, K_LETRA), ...(L.corAuto ? { cor: 0 } : {}), ...(L.tamMeu ? {} : { tam: 0 }) }) : L.tipo === 'forma' ? JSON.stringify(pega(L, ganhosDe(L))) : '';
export function esquecer() { vistos = new Map(); cena = ''; }
export function notar(olhar) { const V = new Map(); let mudou = false;
  for (const L of st.camadas) { const r = retrato(L), a = vistos.get(L.id); V.set(L.id, r); if (olhar || !r || a === undefined || a === r) continue; mudou = true;
    if (L.tipo === 'texto') { const id = L.modelo = qualModelo(L), l = pega(L, K_LETRA); if (!L.tamMeu) l.tam = letraDe(id).tam; if (L.corAuto) l.cor = letraDe(id).cor; (G.textos ||= {})[id] = l; G.modelo = id; } else (G.formas ||= {})[chaveF(L)] = JSON.parse(r); }
  vistos = V; const c = JSON.stringify(st.fundo); if (!olhar && cena && c !== cena && temCena(st.fundo)) { (G.cenas ||= {})[dono()] = { t: Date.now(), f: pega(st.fundo, Object.keys(st.fundo).filter(k => !k.startsWith('sangue'))) }; for (const k of Object.keys(G.cenas).sort((a, b) => G.cenas[b].t - G.cenas[a].t).slice(3)) delete G.cenas[k]; mudou = true; } cena = c; if (mudou) guardar(); }

/* ---------- cor, luz e ambiente da última foto: para repetir com um toque ---------- */
let donoAtual = ''; const dono = () => donoAtual ||= Date.now().toString(36); export const porDono = id => { donoAtual = id || ''; };
export const temCena = f => !!f && ((f.look && f.look !== 'natural') || ['brilho', 'contraste', 'saturacao', 'temperatura', 'definicao', 'vinheta', 'sol', 'ambiente', 'fundo', 'luzFundo', 'gradienteFundo', 'luzPessoa', 'escurecerFrente'].some(k => f[k]));
export const cenaAnterior = () => { const k = Object.keys(G.cenas || {}).filter(k => k !== donoAtual).sort((a, b) => G.cenas[b].t - G.cenas[a].t)[0], f = k && copia(G.cenas[k].f); if (f?.fundo === 'imagem') f.fundo = ''; return f && temCena(f) ? f : null; };
export const formato = () => G.formato === 'feed' ? 'feed' : 'story'; export const porFormato = v => { G.formato = v; guardar(); };
export const saida = () => G.saida || 'png'; export const porSaida = v => { G.saida = v; guardar(); };
export const duracao = () => G.duracao || 6; export const porDuracao = v => { G.duracao = v; guardar(); };
export const resumo = () => [...Object.keys(G.textos || {}).filter(k => MODELOS[k]).map(k => MODELOS[k].nome.toLowerCase()), ...(Object.keys(G.formas || {}).length ? ['efeitos'] : []), ...(Object.keys(G.cenas || {}).length ? ['cor e luz'] : [])];
export const voltarTudo = () => { G = {}; guardar(); };
