// Letras da Foto. Todas ficam registradas; cada arquivo só é lido quando um texto pede aquela letra.
import { FONTES, FONTSHARE, familia, fontesMudaram, ganchos, st } from './motor.js';
const dir = new URL('../../fonts/', import.meta.url).href;
{ const F = [['Mont', 'Montserrat-Variable.ttf', '100 900'], ['Jost', 'Jost-Light.ttf', '300'], ['Jost', 'Jost-Regular.ttf', '400'], ['Jost', 'Jost-Medium.ttf', '500'], ...Object.values(FONTES).filter(v => v[1] && v[0] !== 'Mont' && v[0] !== 'EdNew').map(([f, a]) => [f, a, 'normal']), ...FONTSHARE.filter(([, , , e]) => e !== 'italic').map(([f, a, p]) => [f, a, String(p)])];
  for (const [f, a, weight] of F) try { document.fonts.add(new FontFace(f, `url("${dir}${a}")`, { weight })); } catch {} }
// O que aparece primeiro é o que Caio aprovou. Sem letra com serifa, a não ser que o projeto já use.
export const LETRAS = [
  ['Anton', 'Anton', 400], ['Archivo Black', 'Archivo', 900], ['General Sans', 'General Sans', 700], ['Space Grotesk', 'Space Grotesk', 700], ['Satoshi', 'Satoshi', 900], ['Supreme', 'Supreme', 800], ['Montserrat', 'Montserrat', 800], ['Six Caps', 'Six Caps (condensada)', 400],
  ['Jost', 'Jost', 500], ['Jost fina', 'Jost', 300], ['General Sans leve', 'General Sans', 500], ['Satoshi fina', 'Satoshi', 300], ['Supreme fina', 'Supreme', 300], ['Archivo fina', 'Archivo', 300], ['Montserrat leve', 'Montserrat', 500], ['Synonym fina', 'Synonym (fina)', 300],
  ['Inter', 'Inter', 400], ['Squada One', 'Squada One', 400], ['Russo One', 'Russo One', 400], ['Chakra Petch', 'Chakra Petch', 700], ['Orbitron', 'Orbitron', 900], ['Bungee', 'Bungee', 400]
];
export const USO = { destaque: [0, 1, 2, 3, 4, 5, 6, 7], apoio: [8, 9, 10, 11, 12, 13, 14] };
export const qualLetra = (fonte, peso) => { let k = -1, m = 1e9; LETRAS.forEach((l, i) => { if (l[1] !== fonte) return; const d = Math.abs(l[2] - (peso || 400)); if (d < m) { m = d; k = i; } }); return k; };
export const css = (fonte, peso) => `${peso || 400} 18px ${familia(fonte)}`;
const pedidas = new Map();
export function carregar(fonte, ...pesos) { return Promise.all([...new Set(pesos.filter(Boolean))].map(p => { const k = `${p} 40px ${familia(fonte)}`; if (!pedidas.has(k)) pedidas.set(k, Promise.race([document.fonts.load(k, 'Aãç'), new Promise(r => setTimeout(r, 9000))]).then(() => { fontesMudaram(); ganchos.pedir(); }).catch(() => {})); return pedidas.get(k); })); }
const pronta = (fonte, peso) => { try { return document.fonts.check(`${peso} 40px ${familia(fonte)}`); } catch { return true; } };
export const falta = (fonte, peso) => !pronta(fonte, peso);
export async function doProjeto() { const L = []; for (const c of st.camadas) { if (c.tipo === 'texto') L.push(carregar(c.fonte, c.peso, c.texto?.includes('*') && c.pesoDestaque)); else if (c.tipo === 'molde') L.push(carregar(c.fontePalavra, c.pesoPalavra), carregar(c.fonteFrase, c.pesoFrase, c.pesoDestaqueFrase)); else if (c.forma === 'receita') L.push(dasReceitas()); else if (c.legenda || c.fonteLegenda) L.push(carregar(c.fonteLegenda || 'Montserrat', c.pesoLegenda || 400)); } await Promise.all(L); }
let receitasP = null; export const dasReceitas = () => receitasP ||= Promise.all(['700 40px GenSans', '500 40px GenSans', '700 40px SpaceG', '40px AntonF', '40px SixCaps'].map(f => document.fonts.load(f, 'Aã').catch(() => {}))).then(() => { fontesMudaram(); ganchos.pedir(); });
export const basicas = () => Promise.all([carregar('Anton', 400), carregar('Jost', 300, 500)]);
