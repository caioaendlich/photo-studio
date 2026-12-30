// Motor da Foto: tudo o que desenha a arte, extraído do editor anterior (posts.js) sem mudar a conta de nenhum efeito.
// O que mudou: o enquadramento e as palavras vivem no estado, não em campos escondidos da página. Aqui não há botão nem painel.
import '../../posts-canvas-filter.js';
import { isEditorialEffect, drawEditorialEffect } from '../../posts-editorial-effects.js';
import { interpolate, snapshot } from '../../posts-motion.js'; import { drawAnalysis } from '../../posts-analysis.js'; import { drawDiffuse } from '../../posts-diffuse.js';
import { materiaDoTexto, naParede, vidroRecortado, luzDaCena, cabecaDaMascara } from '../../posts-materia.js';
import { desenharReceita, aplicarEntrada } from '../../posts-recipes.js'; import { PADRAO as FUNDO_PADRAO, desenharFotoTratada } from '../../posts-fundo.js'; import { fotoSemSangue } from '../../posts-sangue.js';
export const st = { formato: 'story', img: null, imgSrc: null, pessoa: null, objetos: [], camadas: [], sel: -1, estilo: null, rosto: null, fundo: { ...FUNDO_PADRAO }, imgFundo: null, imgFundoSrc: null, q: { fx: .5, fy: .5, fz: 1, ox: 0, oy: 0 }, frase: '', palavra: '', motion: { duration: 6, time: 0, preview: false }, rapido: false, retrato: null };
export const W = () => 1080, H = () => st.formato === 'story' ? 1920 : 1350;
export const ganchos = { pedir() {}, guardar() {} };
const ctx = document.createElement('canvas').getContext('2d');   // só para medir letra
const familia = n => { const f = (FONTES[n] || FONTES.Montserrat)[0]; return f === 'Neue' ? 'Neue, GenSans, sans-serif' : f; };
export const fontesMudaram = () => { versaoFontes++; };
export function alturas(L) { const ls = (L.caixa ? L.texto.toUpperCase() : L.texto).replace(/\*/g, '').split('\n'); ctx.font = `${L.peso} ${L.tam}px ${familia(L.fonte)}`; return { asc: ctx.measureText(ls[0] || 'H').actualBoundingBoxAscent || L.tam * .75, desc: Math.max(0, ctx.measureText(ls.at(-1) || 'H').actualBoundingBoxDescent || 0) }; }
export const interpolateAgora = (L, t) => L.keyframes?.length ? snapshot(interpolate(L, t)) : {};
const MARGEM = 84, U = 14, OSSO = '#f1eee8', GRAFITE = '#141518';
const ACENTO = new Set('ÂÊÎÔÛÁÉÍÓÚÀÈÌÒÙÃÕÄËÏÖÜ');
const FONTES = {
  'Montserrat': ['Mont', 'Montserrat-Variable.ttf', '100 900'], 'Neue Montreal': ['Neue'], 'Space Grotesk': ['SpaceG', 'SpaceGrotesk-Bold.ttf'],
  'Jost': ['Jost'], 'Inter': ['InterF', 'Inter-Regular.ttf'], 'Anton': ['AntonF', 'Anton-Regular.ttf'], 'Six Caps (condensada)': ['SixCaps', 'SixCaps.ttf'],
  'Squada One': ['Squada', 'SquadaOne-Regular.ttf'], 'Russo One': ['Russo', 'RussoOne-Regular.ttf'], 'Chakra Petch': ['Chakra', 'ChakraPetch-Bold.ttf'],
  'Orbitron': ['Orbitron', 'Orbitron-Black.ttf'], 'Bungee': ['Bungee', 'Bungee-Regular.ttf'],
  'General Sans': ['GenSans'], 'Satoshi': ['Satoshi'], 'Supreme': ['Supreme'], 'Archivo': ['ArchivoF'], 'Synonym (fina)': ['Synonym'], 'Melodrama (brincadeira)': ['Melodrama'],
  'Editorial New (detalhe)': ['EdNew', 'EditorialNew-Italic.otf'], 'Instrument Serif (detalhe)': ['InstrS', 'InstrumentSerif-Regular.ttf'], 'Bodoni Moda (detalhe)': ['Bodoni', 'BodoniModa-Black.ttf'],
};
const FONTSHARE = [["ArchivoF","fontshare/Archivo-Black.woff2",900,"normal"],["ArchivoF","fontshare/Archivo-BlackItalic.woff2",900,"italic"],["ArchivoF","fontshare/Archivo-Bold.woff2",700,"normal"],["ArchivoF","fontshare/Archivo-BoldItalic.woff2",700,"italic"],["ArchivoF","fontshare/Archivo-ExtraBold.woff2",800,"normal"],["ArchivoF","fontshare/Archivo-ExtraBoldItalic.woff2",800,"italic"],["ArchivoF","fontshare/Archivo-ExtraLight.woff2",200,"normal"],["ArchivoF","fontshare/Archivo-ExtraLightItalic.woff2",200,"italic"],["ArchivoF","fontshare/Archivo-Italic.woff2",400,"italic"],["ArchivoF","fontshare/Archivo-Light.woff2",300,"normal"],["ArchivoF","fontshare/Archivo-LightItalic.woff2",300,"italic"],["ArchivoF","fontshare/Archivo-Medium.woff2",500,"normal"],["ArchivoF","fontshare/Archivo-MediumItalic.woff2",500,"italic"],["ArchivoF","fontshare/Archivo-Regular.woff2",400,"normal"],["ArchivoF","fontshare/Archivo-SemiBold.woff2",600,"normal"],["ArchivoF","fontshare/Archivo-SemiBoldItalic.woff2",600,"italic"],["ArchivoF","fontshare/Archivo-Thin.woff2",100,"normal"],["ArchivoF","fontshare/Archivo-ThinItalic.woff2",100,"italic"],["GenSans","fontshare/GeneralSans-Bold.woff2",700,"normal"],["GenSans","fontshare/GeneralSans-BoldItalic.woff2",700,"italic"],["GenSans","fontshare/GeneralSans-Extralight.woff2",200,"normal"],["GenSans","fontshare/GeneralSans-ExtralightItalic.woff2",200,"italic"],["GenSans","fontshare/GeneralSans-Italic.woff2",400,"italic"],["GenSans","fontshare/GeneralSans-Light.woff2",300,"normal"],["GenSans","fontshare/GeneralSans-LightItalic.woff2",300,"italic"],["GenSans","fontshare/GeneralSans-Medium.woff2",500,"normal"],["GenSans","fontshare/GeneralSans-MediumItalic.woff2",500,"italic"],["GenSans","fontshare/GeneralSans-Regular.woff2",400,"normal"],["GenSans","fontshare/GeneralSans-Semibold.woff2",600,"normal"],["GenSans","fontshare/GeneralSans-SemiboldItalic.woff2",600,"italic"],["Melodrama","fontshare/Melodrama-Bold.woff2",700,"normal"],["Melodrama","fontshare/Melodrama-Light.woff2",300,"normal"],["Melodrama","fontshare/Melodrama-Medium.woff2",500,"normal"],["Melodrama","fontshare/Melodrama-Regular.woff2",400,"normal"],["Melodrama","fontshare/Melodrama-Semibold.woff2",600,"normal"],["Satoshi","fontshare/Satoshi-Black.woff2",900,"normal"],["Satoshi","fontshare/Satoshi-BlackItalic.woff2",900,"italic"],["Satoshi","fontshare/Satoshi-Bold.woff2",700,"normal"],["Satoshi","fontshare/Satoshi-BoldItalic.woff2",700,"italic"],["Satoshi","fontshare/Satoshi-Italic.woff2",400,"italic"],["Satoshi","fontshare/Satoshi-Light.woff2",300,"normal"],["Satoshi","fontshare/Satoshi-LightItalic.woff2",300,"italic"],["Satoshi","fontshare/Satoshi-Medium.woff2",500,"normal"],["Satoshi","fontshare/Satoshi-MediumItalic.woff2",500,"italic"],["Satoshi","fontshare/Satoshi-Regular.woff2",400,"normal"],["Supreme","fontshare/Supreme-Bold.woff2",700,"normal"],["Supreme","fontshare/Supreme-BoldItalic.woff2",700,"italic"],["Supreme","fontshare/Supreme-Extrabold.woff2",800,"normal"],["Supreme","fontshare/Supreme-ExtraboldItalic.woff2",800,"italic"],["Supreme","fontshare/Supreme-Extralight.woff2",200,"normal"],["Supreme","fontshare/Supreme-ExtralightItalic.woff2",200,"italic"],["Supreme","fontshare/Supreme-Italic.woff2",400,"italic"],["Supreme","fontshare/Supreme-Light.woff2",300,"normal"],["Supreme","fontshare/Supreme-LightItalic.woff2",300,"italic"],["Supreme","fontshare/Supreme-Medium.woff2",500,"normal"],["Supreme","fontshare/Supreme-MediumItalic.woff2",500,"italic"],["Supreme","fontshare/Supreme-Regular.woff2",400,"normal"],["Supreme","fontshare/Supreme-Thin.woff2",100,"normal"],["Supreme","fontshare/Supreme-ThinItalic.woff2",100,"italic"],["Synonym","fontshare/Synonym-Bold.woff2",700,"normal"],["Synonym","fontshare/Synonym-Extralight.woff2",200,"normal"],["Synonym","fontshare/Synonym-Light.woff2",300,"normal"],["Synonym","fontshare/Synonym-Medium.woff2",500,"normal"],["Synonym","fontshare/Synonym-Regular.woff2",400,"normal"],["Synonym","fontshare/Synonym-Semibold.woff2",600,"normal"]];
function enquadramento(src = st.img, w = W(), h = H()) {
  const iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height, s = Math.max(w / iw, h / ih) * Math.max(.3, Math.min(5, st.q.fz || 1)), dw = iw * s, dh = ih * s, k = w / W();
  return { s, dw, dh, x: (w - dw) * st.q.fx + (st.q.ox || 0) * k, y: (h - dh) * st.q.fy + (st.q.oy || 0) * k };
}
function posicionarFoto(x, y, E = enquadramento()) {
  const eixo = (pos, sobra, f, o) => { if (sobra > 1) { const v = Math.max(0, Math.min(1, -pos / sobra)); st.q[f] = v; st.q[o] = pos + v * sobra; } else st.q[o] = pos + sobra * +st.q[f]; };
  eixo(x, E.dw - W(), 'fx', 'ox'); eixo(y, E.dh - H(), 'fy', 'oy');
}
function encaixarFoto() {
  if (!st.img) return; let E = enquadramento();
  const fz = st.q.fz || 1;
  if (Math.abs(fz - 1) < .03) { st.q.fz = 1; E = enquadramento(); }
  let x = E.x, y = E.y; const folgaX = W() * .08, folgaY = H() * .08;
  if (E.dw >= W() - 1) { if (x > 0 && x < folgaX) x = 0; if (x + E.dw < W() && W() - x - E.dw < folgaX) x = W() - E.dw; }
  if (E.dh >= H() - 1) { if (y > 0 && y < folgaY) y = 0; if (y + E.dh < H() && H() - y - E.dh < folgaY) y = H() - E.dh; }
  posicionarFoto(x, y, E);
}
const chaveEnq = () => [st.formato, st.q.fx, st.q.fy, st.q.fz, st.q.ox, st.q.oy].join();
function cobrir(c, src, w = W(), h = H()) {
  const E = enquadramento(src, w, h); c.drawImage(src, E.x, E.y, E.dw, E.dh);
}
function mascara(img) {   // máscara enquadrada no formato atual (canvas + alfa), com cache
  const k = chaveEnq();
  img._c = img._c || {};
  if (!img._c[k]) { for (const kk of Object.keys(img._c)) if (kk !== k && !kk.startsWith('bbox')) delete img._c[kk];   // só o enquadramento atual (antes acumulava um por quadro da pinça)
    const c = document.createElement('canvas'); c.width = W(); c.height = H(); cobrir(c.getContext('2d'), img); img._c[k] = { canvas: c, alfa: c.getContext('2d').getImageData(0, 0, W(), H()).data }; }
  return img._c[k];
}
const segmentos = l => l.split(/(\*[^*]+\*)/).filter(Boolean).map(p => ({ t: p.replace(/\*/g, ''), b: p.startsWith('*') }));
function texto(o) { return Object.assign({ tipo: 'texto', nome: 'Texto', texto: 'TEXTO', fonte: 'Montserrat', peso: 800, pesoDestaque: 800, tam: 120, esp: 0, entre: 1.05, caixa: true,
  cor: GRAFITE, x: W() / 2, y: H() / 2, rot: 0, incl: 0, sx: 1, sy: 1, arco: 0, alinhar: 'center', opac: 1, atras: [], sombra: 0, luz: true }, o); }
function forma(o) { return Object.assign({ tipo: 'forma', nome: o.forma, x: W() / 2, y: H() / 2, w: 300, h: 300, rot: 0, cor: GRAFITE, esp: 2, opac: 1, atras: [], legenda: '',
  preencher: false, contorno: true, corContorno: GRAFITE, traco: 'solida', raio: 0, sombra: 0 }, o); }
function caber(L, max) {   // reduz o tamanho até o bloco caber na largura
  for (; L.tam > 10; L.tam -= 2) { const w = Math.max(...(L.caixa ? L.texto.toUpperCase() : L.texto).split('\n').map(l => medirLinha(segmentos(l), L).w)); if (w * L.sx <= max) break; }
  return L;
}
const LIV = () => W() - 2 * MARGEM;
function frase() { return st.frase.trim(); }
function palavra() { return (st.palavra.trim() || 'TEXTO').toUpperCase(); }
const pessoaIdx = () => st.objetos.findIndex(o => o.kind === 'person');
function garantirPessoa() { if (st.pessoa && !st.objetos.some(o => o.kind === 'person')) st.objetos.unshift({ name: 'Pessoa', kind: 'person', img: st.pessoa }); return pessoaIdx(); }
const MOLDE = () => ({ tipo: 'molde', nome: 'Molde Corte', tinta: 'escura', cobertura: 0.5, dy: 0, mx: 0, escala: 1, recorte: true, atras: [],
  fontePalavra: 'Montserrat', pesoPalavra: 800, fonteFrase: 'Montserrat', pesoFrase: 500, pesoDestaqueFrase: 800, linha: true, mostrarFrase: true, cor: '' });
const ESTILOS = [
  { id: 'corte', nome: 'Corte', planos: true, criar: () => [MOLDE()] },
  { id: 'planos', nome: 'Entre planos', planos: true, criar: () => [caber(texto({ nome: 'Palavra', texto: palavra(), tam: 260, esp: -0.04, y: H() * 0.34, atras: garantirPessoa() >= 0 ? [pessoaIdx()] : [] }), LIV()),
      caber(texto({ nome: 'Frase', texto: frase().replace(/\|/g, '\n'), tam: 26, peso: 500, esp: 0.16, entre: 1.6, y: H() * 0.2 }), LIV())] },
  { id: 'contraste', nome: 'Contraste', criar: () => [caber(texto({ nome: 'Grosso', texto: palavra(), tam: 190, esp: -0.03, y: H() * 0.22 }), LIV()),
      caber(texto({ nome: 'Fino espaçado', texto: frase().split('|')[0].replace(/\*/g, ''), tam: 34, peso: 300, pesoDestaque: 300, esp: 0.6, y: H() * 0.22 + 150 }), LIV())] },
  { id: 'sobre', nome: 'Sobretítulo', criar: () => [caber(texto({ nome: 'Sobretítulo', texto: frase().replace(/\|/g, ' '), fonte: 'Neue Montreal', peso: 500, pesoDestaque: 700, tam: 24, esp: 0.3, y: H() * 0.12 }), LIV()),
      caber(texto({ nome: 'Título', texto: palavra(), fonte: 'Neue Montreal', peso: 700, tam: 210, esp: -0.04, y: H() * 0.12 + 150 }), LIV())] },
  { id: 'coluna', nome: 'Coluna', planos: true, criar: () => [(L => Object.assign(L, { x: L.tam * 0.62 + 30 }))(caber(texto({ nome: 'Vertical', texto: palavra(), tam: 300, esp: -0.03, rot: -90, y: H() * 0.5, atras: garantirPessoa() >= 0 ? [pessoaIdx()] : [] }), H() * 0.8)),
      caber(texto({ nome: 'Frase', texto: frase().replace(/\|/g, '\n'), tam: 24, peso: 500, esp: 0.18, entre: 1.6, alinhar: 'left', x: W() * 0.6, y: H() * 0.1 }), W() * 0.62)] },
  { id: 'envolve', nome: 'Palavra no meio', planos: true, criar: () => palavraNoMeio() },
  { id: 'pilulas', nome: 'Pílulas', criar: () => pilulas() },
  { id: 'pilulasVidro', nome: 'Pílulas de vidro', criar: () => pilulas(true) },
  { id: 'arco', nome: 'Arco', criar: () => [caber(texto({ nome: 'Arco', texto: palavra(), tam: 150, esp: 0.02, arco: 45, y: H() * 0.2 }), LIV()),
      caber(texto({ nome: 'Frase', texto: frase().replace(/\|/g, '\n').replace(/\*/g, ''), tam: 22, peso: 500, esp: 0.22, entre: 1.6, y: H() * 0.2 + 130 }), LIV())] },
];
function quebrarEmLinhas(txt, L, max) {
  const out = [], tk = txt.split(/\s+/).filter(Boolean); let at = [];
  for (const t of tk) { const tenta = [...at, t].join(' '); if (at.length && medirLinha(segmentos(tenta), L).w > max) { out.push(at.join(' ')); at = [t]; } else at.push(t); }
  if (at.length) out.push(at.join(' '));
  for (let i = 0; i < out.length - 1; i++) {   // palavra curta (a, e, o, de, da…) não fica pendurada no fim da linha
    const ws = out[i].split(' '), ult = ws.at(-1).replace(/\*/g, '');
    if (ws.length > 1 && ult.length <= 2) { out[i] = ws.slice(0, -1).join(' '); out[i + 1] = ws.at(-1) + ' ' + out[i + 1]; }
  }
  return out.join('\n');
}
function palavraNoMeio() {
  const pal = (st.palavra || 'pele').trim().toLowerCase(), cheia = frase().replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
  const i = cheia.toLowerCase().replace(/\*/g, '').indexOf(pal.replace(/[.,!?]/g, ''));
  let antes = cheia, depois = '';
  if (i >= 0) { // separa a frase em volta da palavra, contando os * que não aparecem na busca
    let vis = 0, k = 0; for (; k < cheia.length && vis < i; k++) if (cheia[k] !== '*') vis++;
    let fim = k, n = 0; for (; fim < cheia.length && n < pal.replace(/[.,!?]/g, '').length; fim++) if (cheia[fim] !== '*') n++;
    antes = cheia.slice(0, k).trim(); depois = cheia.slice(fim).replace(/^[*\s]+/, '').trim();
  }
  const corTx = '#ffffff', grande = caber(texto({ nome: 'Palavra', texto: pal, fonte: 'Jost', peso: 300, pesoDestaque: 300, tam: 420, esp: -.03, caixa: false, cor: corTx, x: W() * .47, y: H() * (st.formato === 'story' ? .55 : .6) }), W() * .8);
  const T = grande.tam, med = medirLinha(segmentos(pal), grande), wg = med.w, esquerda = grande.x - wg / 2, direita = grande.x + wg / 2, base = grande.y + T * .375;
  // o texto de cima começa depois da última haste alta da palavra (l, t, d, b, h, k, f), como o "l" de pele na referência
  let acc = 0, limite = esquerda + wg * .4; for (const [ch, , w] of med.chars) { if (/[bdfhklt]/.test(ch)) limite = esquerda + acc + w; acc += w; }
  const larguraCima = Math.max(W() * .16, direita - limite - T * .06);
  const pequeno = o => texto({ fonte: 'Montserrat', peso: 400, pesoDestaque: 700, tam: Math.max(18, Math.round(T * .078)), esp: .005, entre: 1.18, caixa: false, cor: corTx, alinhar: 'right', ...o });
  const camadas = [grande];
  for (const [nome, txt, cima] of [['Antes da palavra', antes, true], ['Depois da palavra', depois, false]]) {
    if (!txt) continue;
    const L = pequeno({ nome }); L.texto = quebrarEmLinhas(txt, L, cima ? larguraCima : W() * .3);
    const n = L.texto.split('\n').length, lh = L.tam * L.entre, bh = lh * (n - 1) + L.tam * .75, bw = Math.max(...L.texto.split('\n').map(l => medirLinha(segmentos(l), L).w));
    L.x = direita - bw / 2;
    if (cima) { const ultima = base - T * .56; L.y = ultima - (n - 1) * lh + bh / 2 - L.tam * .75; }
    else { const primeira = base + T * .07 + L.tam * .75; L.y = primeira + bh / 2 - L.tam * .75; }
    camadas.push(L);
  }
  return camadas;
}
const ELEMENTOS = [
  ['linha', 'Linha', '<line x1="3" y1="12" x2="27" y2="12"/>', { w: 520, h: 4, esp: 2 }],
  ['seta', 'Seta', '<path d="M3 12h23M20 7l6 5-6 5"/>', { w: 300, h: 40, esp: 2, pontas: 'aberta' }],
  ['retangulo', 'Retângulo', '<rect x="4" y="5" width="22" height="14" rx="1"/>', { w: 420, h: 280 }],
  ['moldura', 'Moldura', '<rect x="3" y="3" width="24" height="18"/><rect x="6" y="6" width="18" height="12" opacity=".5"/>', { w: 900, h: 1100, esp: 2, cor: OSSO, corContorno: OSSO }],
  ['circulo', 'Círculo', '<circle cx="15" cy="12" r="8"/>', { w: 260, h: 260 }],
  ['disco', 'Disco', '<circle cx="15" cy="12" r="8" fill="currentColor"/>', { w: 140, h: 140, preencher: true, contorno: false }],
  ['elipse', 'Elipse', '<ellipse cx="15" cy="12" rx="12" ry="7"/>', { w: 460, h: 220 }],
  ['ponto', 'Ponto', '<circle cx="15" cy="12" r="3" fill="currentColor"/>', { w: 22, h: 22, preencher: true, contorno: false }],
  ['triangulo', 'Triângulo', '<path d="M15 4l10 16H5z"/>', { w: 260, h: 230 }],
  ['caixa', 'Caixa de texto', '<rect x="3" y="6" width="24" height="12" rx="4" fill="currentColor" opacity=".25"/><path d="M8 12h14"/>', { w: 560, h: 130, preencher: true, contorno: false, cor: OSSO, raio: 65, sombra: .35, legenda: 'AGENDE SUA AVALIAÇÃO' }],
  ['degrade', 'Degradê', '<rect x="3" y="4" width="24" height="16" fill="url(#gg)" stroke="none"/><defs><linearGradient id="gg" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs>', { w: 1080, h: 640, preencher: true, contorno: false, cor: '#000000', opac: .6, direcao: 'vertical' }],
  ['pilula', 'Pílula', '<rect x="2" y="7" width="26" height="10" rx="5"/><path d="M9 12h12" opacity=".6"/>', { w: 300, h: 76, contorno: true, preencher: false, corContorno: '#ffffff', esp: 1.5, legenda: 'Rugas finas', corTexto: '#ffffff', pesoLegenda: 400, autoLargura: true }],
  ['pilulaFoto', 'Pílula com foto', '<rect x="2" y="7" width="26" height="10" rx="5" fill="currentColor" opacity=".35"/><circle cx="11" cy="12" r="2" fill="currentColor"/>', { w: 440, h: 108, contorno: false, preencher: false, corContorno: '#ffffff', esp: 2, fosco: true }],
  ['pilulaVidro', 'Caixa de vidro', '<rect x="2" y="6" width="26" height="12" rx="4" fill="currentColor" opacity=".18"/><path d="M4 8q0-1 2-1h18" opacity=".9"/>', { forma: 'pilula', w: 260, h: 84, contorno: false, preencher: false, legenda: 'Natural', corTexto: '#ffffff', pesoLegenda: 400, fonteLegenda: 'Neue Montreal', autoLargura: true, vidro3d: true, raioVidro: .3 }],
  ['cartaoVidro', 'Cartão de vidro', '<rect x="5" y="2" width="20" height="20" rx="4" fill="currentColor" opacity=".18"/><path d="M8 14h6M8 18h10" opacity=".9"/>', { w: 380, h: 380, contorno: false, preencher: false, legenda: '5%', sublegenda: 'Niacinamida', corTexto: '#ffffff', fonteLegenda: 'Neue Montreal', vidro3d: true, raioVidro: .1 }],
  ['discoFoscoPreto', 'Discos (preto)', '<circle cx="18" cy="12" r="7" fill="currentColor"/><circle cx="12" cy="12" r="7" fill="currentColor" opacity=".35"/>', { forma: 'discoFosco', w: 560, h: 560, cor: '#0c0c0d', deslocamento: .3, desfoque: 1, grao: .45, aro: .6, ladoVidro: 'esquerda', legenda: '', contorno: false }],
  ['discoFoscoBranco', 'Discos (branco)', '<circle cx="18" cy="12" r="7"/><circle cx="12" cy="12" r="7" fill="currentColor" opacity=".2"/>', { forma: 'discoFosco', w: 560, h: 560, cor: '#f4f3f0', deslocamento: .3, desfoque: 1, grao: .45, aro: .6, ladoVidro: 'esquerda', legenda: '', contorno: false }],
  ['colchete', 'Cantos', '<path d="M4 9V4h5M26 9V4h-5M4 15v5h5M26 15v5h-5"/>', { w: 600, h: 420, esp: 3, cor: OSSO, corContorno: OSSO }],
];
function reorganizarTexto(L, v, largura, altura) {
  const base = v.texto, palavras = [];   // as quebras de linha atuais são refeitas; negrito (*palavra*) é mantido
  for (const seg of segmentos(base.replace(/\n/g, ' '))) for (const w of seg.t.split(/\s+/)) if (w) palavras.push({ t: w, b: seg.b });
  if (!palavras.length) return;
  const sx = v.sx || 1, sy = v.sy || 1, lw = largura / sx, lh0 = altura / sy, alta = t => v.caixa ? t.toUpperCase() : t;
  const montar = linha => { let out = '', bold = false; linha.forEach((w, i) => { if (w.b !== bold) { out += (bold ? '*' : '') + (i ? ' ' : '') + (w.b ? '*' : ''); bold = w.b; } else if (i) out += ' '; out += w.t; }); return out + (bold ? '*' : ''); };
  const caber = tam => {
    const M = { ...v, tam }, linhas = []; let atual = [];
    const larg = ws => medirLinha(segmentos(alta(montar(ws))), M).w;
    for (const w of palavras) { const tenta = [...atual, w]; if (atual.length && larg(tenta) > lw) { linhas.push(atual); atual = [w]; } else atual = tenta; }
    if (atual.length) linhas.push(atual);
    const ok = linhas.every(l => larg(l) <= lw) && (linhas.length - 1) * tam * (v.entre || 1.05) + tam * .75 <= lh0;
    return { ok, linhas };
  };
  let lo = 6, hi = 1200; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (caber(m).ok) lo = m; else hi = m; }
  const tam = Math.max(6, Math.floor(lo)), r = caber(tam);
  L.tam = tam; L.texto = r.linhas.map(montar).join('\n');
}
function medirLinha(segs, L) {
  let w = 0, a = [];
  for (const s of segs) { ctx.font = `${s.b ? L.pesoDestaque : L.peso} ${L.tam}px ${familia(L.fonte)}`; for (const ch of s.t) { const m = ctx.measureText(ch).width + L.esp * L.tam; a.push([ch, s.b, m]); w += m; } }
  return { w: w - L.esp * L.tam, chars: a };
}
function sombrear(c, k) { if (k > 0) { c.shadowColor = `rgba(0,0,0,${Math.min(.85, k)})`; c.shadowBlur = 30 * k + 6; c.shadowOffsetY = 10 * k; } }
function desenharTexto(c, L) {
  const linhas = (L.caixa ? L.texto.toUpperCase() : L.texto).split('\n').map(l => medirLinha(segmentos(l), L));
  const lh = L.tam * L.entre, bw = Math.max(...linhas.map(l => l.w), 1), bh = lh * (linhas.length - 1) + L.tam * 0.75;
  c.save(); c.globalAlpha = L.opac; c.translate(L.x, L.y); c.rotate(L.rot * Math.PI / 180); c.transform(1, 0, Math.tan((L.incl || 0) * Math.PI / 180), 1, 0, 0); c.scale(L.sx, L.sy);
  c.fillStyle = L.cor; c.textBaseline = 'alphabetic'; sombrear(c, L.sombra || 0);
  linhas.forEach((ln, i) => {
    const base = -bh / 2 + L.tam * 0.75 + i * lh;
    let x0 = L.alinhar === 'left' ? -bw / 2 : L.alinhar === 'right' ? bw / 2 - ln.w : -ln.w / 2;
    if (!L.arco) { for (const [ch, b, w] of ln.chars) { c.font = `${b ? L.pesoDestaque : L.peso} ${L.tam}px ${familia(L.fonte)}`; c.fillText(ch, x0, base); x0 += w; } return; }
    const R = Math.max(ln.w, 1) / (Math.abs(L.arco) / 100 * Math.PI), sinal = Math.sign(L.arco); let acc = 0;
    for (const [ch, b, w] of ln.chars) {
      const a = (acc + w / 2 - ln.w / 2) / R; acc += w;
      c.save(); c.translate(R * Math.sin(a), base + sinal * (R - R * Math.cos(a))); c.rotate(sinal * a);
      c.font = `${b ? L.pesoDestaque : L.peso} ${L.tam}px ${familia(L.fonte)}`; c.fillText(ch, -w / 2, 0); c.restore();
    }
  });
  c.restore();
  const A = alturas(L), cima = A.asc - L.tam * .75, ce = (A.desc - cima) / 2 * L.sy, rr = (L.rot || 0) * Math.PI / 180;   // a moldura abraça a letra de verdade: cada fonte tem a sua altura
  L._box = { x: L.x - Math.sin(rr) * ce, y: L.y + Math.cos(rr) * ce, w: bw * L.sx + 24, h: (bh + cima + A.desc) * L.sy + (L.arco ? L.tam * L.sy : 0) + 24, rot: L.rot, incl: L.incl || 0 };
}
function vidro(c, base, F, caminho) {
  c.save(); caminho(c); c.clip();
  c.filter = 'blur(7px)'; c.translate(F.x, F.y); c.scale(1.12, 1.12); c.translate(-F.x, -F.y); c.drawImage(base, 0, 0); c.restore();
  c.save(); caminho(c); c.clip();
  const g = c.createRadialGradient(F.x - F.w * .22, F.y - F.h * .28, 2, F.x, F.y, Math.max(F.w, F.h) * .62);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.25, 'rgba(255,255,255,.12)'); g.addColorStop(.8, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(200,215,235,.35)');
  c.fillStyle = g; c.fillRect(F.x - F.w, F.y - F.h, F.w * 2, F.h * 2); c.restore();
  c.save(); caminho(c); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.stroke(); c.restore();
}
const LEGADO = { tracejada: ['linha', 'tracejada'], pontilhada: ['linha', 'pontilhada'] };
function tracejar(c, F) { const e = F.esp || 2; c.setLineDash(F.traco === 'tracejada' ? [e * 6, e * 4] : F.traco === 'pontilhada' ? [0.01, e * 3.2] : []); c.lineCap = 'round'; }
function desenharForma(c, F, base) {
  if (F.forma === 'mapaFacial') { desenharMapa(c, F); return; }
  if (F.forma === 'fantasma') { desenharFantasma(c, F, base); return; }
  if (F.forma === 'discoFosco') { desenharDiscoFosco(c, F, base); return; }
  if (F.forma === 'anelTexto') { desenharAnel(c, F); return; }
  if (F.forma === 'receita') { desenharReceita(c, F, { ...envReceita(), cena: base }); return; }   // cena = a arte por baixo: os estilos leem a luz e a imagem dela (Caio 20/12/2026)
  if (F.forma === 'desfoqueDifuso') { drawDiffuse(c, base, F); return; }
  if (F.forma === 'painelAnalise') { drawAnalysis(c, base, F); return; }
  if (isEditorialEffect(F.forma)) { drawEditorialEffect(c, base, F); return; }
  let k = F.forma, traco = F.traco;
  if (LEGADO[k]) [k, traco] = LEGADO[k];
  if (k === 'pilula' || k === 'pilulaFoto' || k === 'cartaoVidro') { desenharPilula(c, F, base, k); return; }
  const contorno = F.contorno ?? !['ponto', 'disco', 'degrade', 'caixa'].includes(k), preencher = F.preencher ?? ['ponto', 'disco', 'degrade', 'caixa'].includes(k);
  c.save(); c.globalAlpha = F.opac; c.translate(F.x, F.y); c.rotate(F.rot * Math.PI / 180);
  const w = F.w, h = F.h, x0 = -w / 2, y0 = -h / 2, R = Math.min(F.raio || 0, Math.min(Math.abs(w), Math.abs(h)) / 2);
  c.fillStyle = F.cor; c.strokeStyle = F.corContorno || F.cor; c.lineWidth = F.esp || 2; c.lineJoin = 'round'; tracejar(c, { ...F, traco });
  const pintar = caminho => { c.beginPath(); caminho(); if (preencher) { c.save(); sombrear(c, F.sombra || 0); c.fill(); c.restore(); } if (contorno) { if (!preencher) sombrear(c, F.sombra || 0); c.stroke(); } };
  if (k === 'linha') { sombrear(c, F.sombra || 0); c.beginPath(); c.moveTo(x0, 0); c.lineTo(-x0, 0); c.stroke(); }
  else if (k === 'seta') {
    sombrear(c, F.sombra || 0); const p = Math.max((F.esp || 2) * 5, 14), dupla = F.pontas === 'dupla', cheia = F.pontas === 'cheia';
    c.beginPath(); c.moveTo(x0 + (dupla && cheia ? p : 0), 0); c.lineTo(-x0 - (cheia ? p * .9 : 0), 0); c.stroke(); c.setLineDash([]);
    const ponta = sx => { c.beginPath(); c.moveTo(sx * (w / 2 - p), -p * .6); c.lineTo(sx * w / 2, 0); c.lineTo(sx * (w / 2 - p), p * .6); if (cheia) { c.closePath(); c.fillStyle = F.corContorno || F.cor; c.fill(); } else c.stroke(); };
    ponta(1); if (dupla) ponta(-1);
  }
  else if (k === 'retangulo' || k === 'caixa' || k === 'moldura') {
    pintar(() => c.roundRect(x0, y0, w, h, R));
    if (k === 'moldura') { c.globalAlpha *= .5; c.lineWidth = Math.max(1, (F.esp || 2) / 2); c.beginPath(); c.roundRect(x0 + 18, y0 + 18, w - 36, h - 36, Math.max(0, R - 18)); c.stroke(); }
    if (k === 'caixa' && F.legenda) { c.shadowColor = 'transparent'; c.setLineDash([]); c.fillStyle = F.corTexto || (claro(F.cor) ? GRAFITE : OSSO);
      c.font = `${F.pesoLegenda || 600} ${Math.round(F.tamLegenda || h * .24)}px ${familia(F.fonteLegenda || 'Montserrat')}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const txt = F.legenda.toUpperCase(), espaco = (F.espLegenda ?? .08) * (F.tamLegenda || h * .24); let tw = [...txt].reduce((a, ch) => a + c.measureText(ch).width + espaco, -espaco), xx = -tw / 2;
      c.textAlign = 'left'; for (const ch of txt) { c.fillText(ch, xx, 2); xx += c.measureText(ch).width + espaco; } }
  }
  else if (k === 'circulo' || k === 'elipse' || k === 'ponto' || k === 'disco') pintar(() => c.ellipse(0, 0, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2));
  else if (k === 'triangulo') pintar(() => { c.moveTo(0, y0); c.lineTo(-x0, -y0); c.lineTo(x0, -y0); c.closePath(); });
  else if (k === 'colchete') { sombrear(c, F.sombra || 0); const a = Math.min(Math.abs(w), Math.abs(h)) * .18; c.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.moveTo(sx * w / 2, sy * (h / 2 - a)); c.lineTo(sx * w / 2, sy * h / 2); c.lineTo(sx * (w / 2 - a), sy * h / 2); } c.stroke(); }
  else if (k === 'degrade') {
    const d = F.direcao || 'vertical', inv = !!F.inverter, cheio = F.cor, vazio = /^#[\da-f]{6}$/i.test(F.cor) ? F.cor + '00' : 'rgba(0,0,0,0)';
    const g = d === 'radial' ? c.createRadialGradient(0, 0, Math.min(Math.abs(w), Math.abs(h)) * .15, 0, 0, Math.hypot(w, h) / 2) : d === 'horizontal' ? c.createLinearGradient(x0, 0, -x0, 0) : c.createLinearGradient(0, y0, 0, -y0);
    g.addColorStop(0, inv ? cheio : vazio); g.addColorStop(1, inv ? vazio : cheio);
    c.fillStyle = g; c.fillRect(x0, y0, w, h);
  }
  else if (k === 'imagem' && F.img) { sombrear(c, F.sombra || 0); c.scale(F.espelhar ? -1 : 1, 1); c.drawImage(F.img, x0, y0, w, h); }
  else if (k === 'vidroEsfera') { c.restore(); c.save(); c.globalAlpha = F.opac; vidro(c, base, F, d => { d.beginPath(); d.ellipse(F.x, F.y, w / 2, h / 2, 0, 0, 7); }); }
  else if (k === 'vidroAnel') { c.restore(); c.save(); c.globalAlpha = F.opac; vidro(c, base, F, d => { d.beginPath(); d.ellipse(F.x, F.y, w / 2, h / 2, 0, 0, 7); d.ellipse(F.x, F.y, w * .3, h * .3, 0, 0, 7, true); }); }
  else if (k === 'vidroCapsula') { c.restore(); c.save(); c.globalAlpha = F.opac; vidro(c, base, F, d => { d.beginPath(); d.roundRect(F.x - w / 2, F.y - h / 2, w, h, Math.min(w, h) / 2); }); }
  else if (k === 'vidroCanelado') { c.restore(); c.save(); c.globalAlpha = F.opac; const n = 7, lw = w / n, X0 = F.x - w / 2, Y0 = F.y - h / 2;
    for (let i = 0; i < n; i++) vidro(c, base, { x: X0 + lw * i + lw / 2, y: F.y, w: lw, h }, d => { d.beginPath(); d.rect(X0 + lw * i, Y0, lw, h); }); }
  c.restore();
  const linear = k === 'linha' || k === 'seta';
  F._box = { x: F.x, y: F.y, w: Math.max(Math.abs(w), 24), h: linear ? Math.max(Math.abs(h), 36) : Math.max(Math.abs(h), 24), rot: F.rot };
}
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const PONTOS_ANALISE = [116, 345, 206, 136, 199];
function caixaCabeca() {
  const P = rostoNaArte();
  if (P && P.length) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w = x1 - x0, h = y1 - y0; return { x0: x0 - w * .22, x1: x1 + w * .22, y0: y0 - h * .45, y1: y1 + h * .1 }; }
  const mp = st.pessoa || st.objetos[pessoaIdx()]?.img; return mp ? cabecaDaMascara(mascara(mp), W(), H()) : null;
}
function medidaDaPalavra(L) { const sc = document.createElement('canvas').getContext('2d'); sc.font = `${L.peso} 100px ${familia(L.fonte)}`; const T = [...(L.caixa ? L.texto.toUpperCase() : L.texto).split('\n')[0]];
  const ws = T.map(ch => Math.max(1, sc.measureText(ch).width + (L.esp || 0) * 100)), w100 = ws.reduce((a, b) => a + b, 0), cortes = [0]; ws.forEach(w => cortes.push(cortes[cortes.length - 1] + w / w100)); return { w100, cortes, letras: T.length }; }
const zonaSeguraPalavra = () => { const s = st.formato === 'story'; return { x0: W() * .06, x1: W() * .94, y0: H() * (s ? .13 : .06), y1: H() * (s ? .82 : .94) }; };
function rostoNaArte() {
  if (!st.rosto || !st.img) return null;
  const E = enquadramento(), dw = E.dw, dh = E.dh, ox = E.x, oy = E.y;
  return st.rosto.map(([x, y, z]) => [ox + x * dw, oy + y * dh, z * dw]);
}
function mapaGeometria(P) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const ex = nrm(sub(P[263], P[33])), y0 = sub(P[152], P[10]), ey = nrm(sub(y0, ex.map(v => v * dot(y0, ex)))), c0 = P[10].map((v, i) => (v + P[152][i]) / 2);
  const can = P.map(p => { const d = sub(p, c0); return [dot(d, ex), dot(d, ey)]; });
  // afim global imagem ≈ A·can + t (mínimos quadrados)
  let S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0];
  can.forEach(([u, v], i) => { const r = [u, v, 1]; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) S[a][b] += r[a] * r[b]; bx[a] += r[a] * P[i][0]; by[a] += r[a] * P[i][1]; } });
  const resolver = (M, b) => { const m = M.map((r, i) => [...r, b[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let j = i + 1; j < 3; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j; [m[i], m[p]] = [m[p], m[i]];
    for (let j = 0; j < 3; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let k = i; k < 4; k++) m[j][k] -= f * m[i][k]; } } return m.map((r, i) => r[3] / r[i]); };
  const ax = resolver(S, bx), ay = resolver(S, by), afim = (u, v) => [ax[0] * u + ax[1] * v + ax[2], ay[0] * u + ay[1] * v + ay[2]];
  const res = can.map(([u, v], i) => { const a = afim(u, v); return [P[i][0] - a[0], P[i][1] - a[1]]; });
  const para = (u, v) => {   // afim + diferença local dos 8 pontos mais próximos
    const viz = can.map(([a, b], i) => [(a - u) ** 2 + (b - v) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, 8);
    let sx = 0, sy = 0, sw = 0; for (const [d, i] of viz) { const w = 1 / (d + 1e-3); sx += w * res[i][0]; sy += w * res[i][1]; sw += w; }
    const a = afim(u, v); return [a[0] + sx / sw, a[1] + sy / sw];
  };
  return { can, para };
}
function dentroPoligono(pt, pol) { let d = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) d = !d; } return d; }
function caminhoSuave(c, pts) { c.beginPath(); const n = pts.length, m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2]; c.moveTo(...m(0)); for (let i = 1; i <= n; i++) c.quadraticCurveTo(pts[i % n][0], pts[i % n][1], ...m(i)); c.closePath(); }
function desenharMapa(c, F) {
  const P = rostoNaArte();
  if (!P) { F._box = { x: W() / 2, y: H() / 2, w: 300, h: 80, rot: 0 }; c.save(); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '500 26px Mont'; c.textAlign = 'center'; c.fillText('Procurando o rosto', W() / 2, H() / 2); c.restore(); return; }
  const g = F._geo && F._geoK === st.rosto && F._geoF === [W(), H(), chaveEnq()].join() ? F._geo : (F._geo = mapaGeometria(P), F._geoK = st.rosto, F._geoF = [W(), H(), chaveEnq()].join(), F._geo);
  const ovalImg = OVAL.map(i => P[i]), ovalCan = OVAL.map(i => g.can[i]);
  const xs = ovalCan.map(p => p[0]), ys = ovalCan.map(p => p[1]), u0 = Math.min(...xs), u1 = Math.max(...xs), v0 = Math.min(...ys), v1 = Math.max(...ys);
  const cor = F.corLinha || '#ffffff', brilho = F.corBrilho || '#6ee7f0', dens = Math.round(limite01(F.densidade ?? 16, 6, 36)), esp = F.esp || 1.3, inten = F.intensidade ?? .5;
  const malha = document.createElement('canvas'); malha.width = W(); malha.height = H(); const m = malha.getContext('2d');
  m.strokeStyle = cor; m.lineWidth = esp; m.lineJoin = 'round'; m.lineCap = 'round'; m.globalAlpha = inten;
  const linha = (fn, n) => { let aberto = false; m.beginPath(); for (let k = 0; k <= n; k++) { const q = fn(k / n); if (!dentroPoligono(q, ovalCan)) { aberto = false; continue; } const p = g.para(...q); aberto ? m.lineTo(...p) : m.moveTo(...p); aberto = true; } m.stroke(); };
  const ratio = (v1 - v0) / Math.max(1, u1 - u0), nv = Math.round(dens * ratio);
  for (let i = 1; i < dens; i++) { const u = u0 + (u1 - u0) * i / dens; linha(t => [u, v0 + (v1 - v0) * t], 70); }
  for (let j = 1; j < nv; j++) { const v = v0 + (v1 - v0) * j / nv; linha(t => [u0 + (u1 - u0) * t, v], 60); }
  // a malha some suave perto do contorno
  const borda = document.createElement('canvas'); borda.width = W(); borda.height = H(); const b = borda.getContext('2d');
  const R = Math.hypot(...[0, 1].map(k => P[10][k] - P[152][k])) / 2; b.filter = `blur(${R * .05}px)`; b.fillStyle = '#fff'; caminhoSuave(b, ovalImg); b.fill();
  m.globalAlpha = 1; m.globalCompositeOperation = 'destination-in'; m.drawImage(borda, 0, 0);
  c.save(); c.globalAlpha = F.opac ?? 1;
  if ((F.brilho ?? .6) > 0) { c.save(); c.shadowColor = brilho; c.shadowBlur = 10 * (F.brilho ?? .6); c.drawImage(malha, 0, 0); c.restore(); } else c.drawImage(malha, 0, 0);
  // varredura: faixa de luz que atravessa o rosto (animável pelo tempo)
  const varr = F.varredura ?? .42;
  if (F.mostrarVarredura !== false) {
    const yv = Math.min(...ovalImg.map(p => p[1])) + (Math.max(...ovalImg.map(p => p[1])) - Math.min(...ovalImg.map(p => p[1]))) * varr, alt = R * .35;
    c.save(); caminhoSuave(c, ovalImg); c.clip(); c.globalCompositeOperation = 'screen';
    const gr = c.createLinearGradient(0, yv - alt, 0, yv + 4); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.8, hexA(brilho, .08)); gr.addColorStop(.97, hexA(brilho, .28)); gr.addColorStop(1, hexA('#ffffff', .6));
    c.fillStyle = gr; c.fillRect(0, yv - alt, W(), alt + 4); c.restore();
  }
  // contorno com brilho
  c.save(); caminhoSuave(c, ovalImg); c.strokeStyle = cor; c.lineWidth = esp * 2; c.shadowColor = brilho; c.shadowBlur = 18 * (F.brilho ?? .6) + 4; c.globalAlpha = Math.min(1, inten + .35); c.stroke(); c.restore();
  // pontos de análise com linha tracejada para o lado
  if (F.mostrarPontos !== false) for (const i of PONTOS_ANALISE) {
    const [x, y] = P[i], r = R * .045 * (F.escalaPontos || 1), lado = x < (P[10][0] + P[152][0]) / 2 ? -1 : 1;
    c.save(); c.shadowColor = brilho; c.shadowBlur = 10; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1.5, r * .22);
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(); c.stroke();
    c.beginPath(); c.arc(x, y, r * .38, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
    if (F.linhas) { c.setLineDash([r * .5, r * .45]); c.lineWidth = Math.max(1, r * .12); c.globalAlpha = .75; c.beginPath(); c.moveTo(x + lado * r, y); c.lineTo(x + lado * R * .45, y); c.stroke(); }
    c.restore();
  }
  c.restore();
  const bx = ovalImg.map(p => p[0]), by = ovalImg.map(p => p[1]);
  F._box = { x: (Math.min(...bx) + Math.max(...bx)) / 2, y: (Math.min(...by) + Math.max(...by)) / 2, w: Math.max(...bx) - Math.min(...bx), h: Math.max(...by) - Math.min(...by), rot: 0 };
}
const limite01 = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
const hexA = (hex, a) => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(hex) || [0, 'ff', 'ff', 'ff']; return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`; };
function envReceita() {
  const mp = st.pessoa || st.objetos[pessoaIdx()]?.img;
  return { W: W(), H: H(), dur: st.motion.duration, pessoa: mp ? mascara(mp) : null, ehPessoa: i => st.objetos[i]?.kind === 'person', cabeca: caixaCabeca(),
    objeto: i => { const o = st.objetos[i] || st.objetos.find(x => x.kind !== 'person') || st.objetos[pessoaIdx()]; const img = o?.img || mp; return img ? mascara(img) : null; } };
}
function caixaPessoa(m) {
  const k = 'bbox' + chaveEnq(); if (m[k]) return m[k];
  let x0 = W(), y0 = H(), x1 = 0, y1 = 0; for (let y = 0; y < H(); y += 3) for (let x = 0; x < W(); x += 3) if (m.alfa[(y * W() + x) * 4 + 3] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return m[k] = x1 > x0 ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 } : { x: W() / 2, y: H() / 2, w: W() * .6, h: H() * .7 };
}
function borrarMovimento(src, comp, ang, passos = 26) {   // média de cópias deslocadas ao longo da direção do movimento
  const out = document.createElement('canvas'); out.width = W(); out.height = H(); const o = out.getContext('2d'), a = ang * Math.PI / 180;
  for (let i = 0; i < passos; i++) { const t = passos === 1 ? 0 : i / (passos - 1) - .5; o.globalAlpha = 1 / (i + 1); o.drawImage(src, Math.cos(a) * comp * t, Math.sin(a) * comp * t); }
  return out;
}
const CACHE_FANTASMA = {};
function desenharFantasma(c, F, base) {
  const masc = st.pessoa || st.objetos[pessoaIdx()]?.img;
  if (!masc) { F._box = { x: W() / 2, y: H() / 2, w: 300, h: 80, rot: 0 }; c.save(); c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '500 26px Mont'; c.textAlign = 'center'; c.fillText('Recortando a pessoa', W() / 2, H() / 2); c.restore(); return; }
  const m = mascara(masc), cx = caixaPessoa(m);
  if (F.x == null || F.novo) { F.x = cx.x - W() * .16; F.y = cx.y; F.novo = false; }
  // o recorte, o fantasma desfocado e o rastro dependem só da foto, do tamanho e do movimento; a posição é um deslocamento.
  // Ficam em cache para o arraste ficar leve (revisão geral 24/11).
  const esc = F.escalaFantasma || 1, dx = F.x - cx.x, dy = F.y - cx.y, comp = F.comprimento ?? 60, ang = F.angulo ?? 0, rastro = F.rastro ?? .35, lado = Math.sign(dx || -1);
  const kBase = baseAtual + '|' + idDe(masc);   // o que está embaixo desta camada
  const FC = CACHE_FANTASMA;
  if (FC.kBase !== kBase) { FC.kBase = kBase; FC.corte = null; FC.fant = null; FC.rastro = null; }
  if (!FC.corte) { const corte = document.createElement('canvas'); corte.width = W(); corte.height = H(); const k = corte.getContext('2d');
    k.drawImage(base, 0, 0); k.globalCompositeOperation = 'destination-in'; k.drawImage(m.canvas, 0, 0); FC.corte = corte; }
  const corte = FC.corte, kF = [esc, comp, ang].join();
  if (!FC.fant || FC.kF !== kF) {
    const mov = document.createElement('canvas'); mov.width = W(); mov.height = H(); const mv = mov.getContext('2d');
    mv.translate(cx.x, cx.y); mv.scale(esc, esc); mv.translate(-cx.x, -cx.y); mv.drawImage(corte, 0, 0);
    const f = document.createElement('canvas'); f.width = W(); f.height = H(); const fc = f.getContext('2d');
    fc.filter = `blur(${2 + comp * .02}px)`; fc.drawImage(borrarMovimento(mov, comp, ang), 0, 0); FC.fant = f; FC.kF = kF;
  }
  c.save(); c.globalAlpha = (F.opac ?? 1) * (F.opacFantasma ?? .55); c.drawImage(FC.fant, dx, dy); c.restore();
  // rastro do outro lado: a própria pessoa arrastada um pouco na direção oposta ao fantasma
  if (rastro > 0) {
    const kR = [lado, comp].join();
    if (!FC.rastro || FC.kR !== kR) { const r = document.createElement('canvas'); r.width = W(); r.height = H(); const rc = r.getContext('2d');
      const passos = 18, compR = Math.max(40, comp * 2.2);
      for (let i = 0; i < passos; i++) { rc.globalAlpha = 1 / (i + 1); rc.drawImage(corte, -lado * compR * (i / (passos - 1)), 0); }
      FC.rastro = r; FC.kR = kR; }
    c.save(); c.globalAlpha = (F.opac ?? 1) * rastro; c.drawImage(FC.rastro, 0, 0); c.restore();
  }
  if (F.nitido !== false) c.drawImage(corte, 0, 0);   // o rosto principal continua nítido por cima
  F._box = { x: F.x, y: F.y, w: cx.w * esc, h: cx.h * esc, rot: 0 };
}
const MEDIDOR = document.createElement('canvas').getContext('2d');
function desenharAnel(c, F) {
  const rx = Math.max(20, F.w / 2), incl = Math.max(.02, Math.min(.95, F.inclinacao ?? .28)), ry = rx * incl, tam = F.tamLegenda || 54, persp = F.perspectiva ?? .35;
  const fam = familia(F.fonteLegenda || 'Montserrat'), peso = F.pesoLegenda || 800, entre = F.entreLinhas ?? 1.1, sep = F.separador ?? '  •  ', esp = (F.espLetra ?? .04) * tam;
  const linhas = String(F.legenda || '').split('\n').map(l => l.trim()).filter(Boolean); if (!linhas.length) linhas.push('TEXTO');
  MEDIDOR.font = `${peso} ${tam}px ${fam}`;
  const glifos = [], volta = 2 * Math.PI * rx, fase0 = (F.fase || 0) * Math.PI / 180;
  linhas.forEach((ln, i) => {
    const unid = [...(ln + sep)], larg = unid.map(ch => MEDIDOR.measureText(ch).width), wUnid = larg.reduce((a, b) => a + b + esp, 0);
    const reps = Math.max(1, Math.round(volta / Math.max(wUnid, 1))), k = volta / (reps * wUnid);   // fecha a volta sem emenda
    const dy = (i - (linhas.length - 1) / 2) * tam * entre, fase = fase0 + (F.defasar !== false ? i * 1.3 : 0);
    let s = 0;
    for (let r = 0; r < reps; r++) unid.forEach((ch, j) => { const a = fase + (s + larg[j] / 2) * k / rx; s += larg[j] + esp; if (ch.trim()) glifos.push({ ch, a, dy, w: larg[j] }); });
  });
  const vert = Math.sqrt(1 - incl * incl);
  const pintar = (g, lista) => {
    g.save(); g.translate(F.x, F.y); g.rotate((F.rot || 0) * Math.PI / 180);
    g.font = `${peso} ${tam}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = F.cor || '#e6ff4f';
    if ((F.brilho ?? .5) > 0) { g.shadowColor = F.cor || '#e6ff4f'; g.shadowBlur = tam * .45 * (F.brilho ?? .5); }
    for (const q of lista) {
      const z = Math.cos(q.a), p = 1 + persp * z, X = rx * Math.sin(q.a), Y = ry * z + q.dy * p * vert;
      g.save(); g.globalAlpha = (F.opac ?? 1) * (z < 0 ? (F.opacTras ?? .55) * (.55 + .45 * -z) : 1);
      g.transform(Math.cos(q.a) * p, -incl * Math.sin(q.a) * p, 0, p * vert, X, Y); g.fillText(q.ch, 0, 0); g.restore();
    }
    g.restore();
  };
  const tras = glifos.filter(q => Math.cos(q.a) < 0).sort((a, b) => Math.cos(a.a) - Math.cos(b.a)), frente = glifos.filter(q => Math.cos(q.a) >= 0).sort((a, b) => Math.cos(a.a) - Math.cos(b.a));
  const masc = F.atrasPessoa !== false && (st.pessoa || st.objetos[pessoaIdx()]?.img);
  if (masc) {
    const t = document.createElement('canvas'); t.width = W(); t.height = H(); const tc = t.getContext('2d'); pintar(tc, tras);
    tc.globalCompositeOperation = 'destination-out'; tc.drawImage(mascara(masc).canvas, 0, 0); c.drawImage(t, 0, 0);
  } else pintar(c, tras);
  pintar(c, frente);
  const hBanda = linhas.length * tam * entre;
  F.h = Math.round(2 * ry + hBanda * vert * (1 + persp));
  F._box = { x: F.x, y: F.y, w: 2 * rx * (1 + persp * .15) + tam, h: 2 * ry + hBanda * (1 + persp) + tam * .5, rot: F.rot || 0 };
}
let GRAO = null;
function grao(w, h) {
  if (GRAO && GRAO.width === w && GRAO.height === h) return GRAO;
  const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d'), id = g.createImageData(w, h);
  let s = 12345; for (let i = 0; i < w * h; i++) { s = (s * 1103515245 + 12345) >>> 0; const v = 96 + (s >>> 24) * .25 + ((s >>> 16 & 255) * .25); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0); return GRAO = t;
}
function desenharDiscoFosco(c, F, base) {
  const d = Math.max(20, F.w), r = d / 2, off = d * (F.deslocamento ?? .3), lado = F.ladoVidro === 'direita' ? 1 : -1;
  const xs = F.x - lado * off / 2, xv = F.x + lado * off / 2, y = F.y, escuro = !claro(F.cor || '#0c0c0d');
  c.save(); c.globalAlpha = F.opac ?? 1;
  // 1. disco sólido, com grão leve
  c.save(); c.beginPath(); c.arc(xs, y, r, 0, Math.PI * 2); c.fillStyle = F.cor || '#0c0c0d'; c.fill(); c.clip();
  c.globalCompositeOperation = 'overlay'; c.globalAlpha = (F.opac ?? 1) * (F.grao ?? .45) * .35; c.drawImage(grao(W(), H()), 0, 0); c.restore();
  // 2. cena atrás do vidro = foto + disco sólido
  const cena = document.createElement('canvas'); cena.width = W(); cena.height = H(); const cc = cena.getContext('2d');
  cc.drawImage(base, 0, 0); cc.beginPath(); cc.arc(xs, y, r, 0, Math.PI * 2); cc.fillStyle = F.cor || '#0c0c0d'; cc.fill();
  // 3. vidro fosco: desfoque forte, véu suave, grão e aro de luz
  c.save(); c.beginPath(); c.arc(xv, y, r, 0, Math.PI * 2); c.clip();
  c.filter = `blur(${d * .13 * (F.desfoque ?? 1) + 2}px)`; c.drawImage(cena, 0, 0); c.filter = 'none';
  const veu = c.createRadialGradient(xv - lado * r * .35, y - r * .2, 0, xv, y, r);
  veu.addColorStop(0, escuro ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.22)'); veu.addColorStop(1, escuro ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.08)');
  c.fillStyle = veu; c.fillRect(xv - r, y - r, d, d);
  c.globalCompositeOperation = 'overlay'; c.globalAlpha = (F.opac ?? 1) * (F.grao ?? .45); c.drawImage(grao(W(), H()), 0, 0);
  c.restore();
  const aro = c.createLinearGradient(xv - r, y - r, xv + r, y + r); aro.addColorStop(0, `rgba(255,255,255,${.55 * (F.aro ?? .6)})`); aro.addColorStop(.5, `rgba(255,255,255,${.12 * (F.aro ?? .6)})`); aro.addColorStop(1, `rgba(255,255,255,${.35 * (F.aro ?? .6)})`);
  c.beginPath(); c.arc(xv, y, r - .75, 0, Math.PI * 2); c.lineWidth = 1.5; c.strokeStyle = aro; c.stroke();
  if (F.legenda) {
    const tam = d * .075 * (F.escalaTexto || 1); c.fillStyle = F.corTexto || (escuro ? '#ffffff' : '#141518'); c.font = `${F.pesoLegenda || 400} ${tam}px ${familia(F.fonteLegenda || 'Neue Montreal')}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    String(F.legenda).split('\n').forEach((l, i, a) => c.fillText(l, xv, y + (i - (a.length - 1) / 2) * tam * 1.25));
  }
  c.restore();
  F.h = F.w; F._box = { x: F.x, y: F.y, w: d + off, h: d, rot: 0 };
}
function desenharPilula(c, F, base, k) {
  const tamT = F.h * .4 * (F.escalaTexto || 1), fonte = familia(F.fonteLegenda || 'Montserrat'), peso = F.pesoLegenda || 400;
  c.save(); c.font = `${peso} ${tamT}px ${fonte}`;
  if (k === 'pilula' && F.autoLargura !== false && F.legenda) F.w = Math.round(c.measureText(F.legenda).width + F.h * 1.05);
  const w = F.w, h = F.h, x0 = -w / 2, y0 = -h / 2, raio = F.vidro3d ? Math.min(w, h) * (F.raioVidro ?? .3) : h / 2, cam = () => { c.beginPath(); c.roundRect(x0, y0, w, h, raio); };
  c.globalAlpha = F.opac ?? 1; c.translate(F.x, F.y); c.rotate((F.rot || 0) * Math.PI / 180);
  if (F.vidro3d) {   // vidro fosco tridimensional (referência de Caio 24/11 02:00)
    const m = Math.min(w, h);
    c.save(); c.filter = `blur(${m * .16 + 6}px)`; c.translate(0, m * .1); cam(); c.fillStyle = `rgba(0,0,0,${.18 * (F.sombraVidro ?? 1)})`; c.fill(); c.restore();
    c.save(); cam(); c.clip(); c.rotate(-(F.rot || 0) * Math.PI / 180); c.translate(-F.x, -F.y); c.filter = `blur(${m * .12 + 10}px) brightness(1.06) saturate(1.05)`; c.drawImage(base, 0, 0); c.filter = 'none'; c.restore();
    c.save(); cam(); c.clip();
    const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,.08)'); c.fillStyle = g; c.fillRect(x0, y0, w, h);
    c.filter = `blur(${m * .05 + 2}px)`; c.lineWidth = m * .14 + 6; c.strokeStyle = 'rgba(255,255,255,.16)'; cam(); c.stroke(); c.filter = 'none';   // espessura iluminada por dentro
    c.restore();
    const b = c.createLinearGradient(x0, y0, x0 + w, y0 + h); b.addColorStop(0, 'rgba(255,255,255,.95)'); b.addColorStop(.45, 'rgba(255,255,255,.35)'); b.addColorStop(1, 'rgba(255,255,255,.55)');
    c.save(); cam(); c.lineWidth = Math.max(1.5, m * .018); c.strokeStyle = b; c.stroke(); c.restore();
    c.save(); c.translate(0, Math.max(1.5, m * .02)); cam(); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.22)'; c.stroke(); c.restore();
  }
  if (k === 'cartaoVidro') {
    c.fillStyle = F.corTexto || '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const t1 = h * .34 * (F.escalaTexto || 1), t2 = h * .11 * (F.escalaTexto || 1), px = x0 + w * .1;
    c.font = `${F.pesoLegenda || 300} ${t1}px ${fonte}`; c.fillText(F.legenda || '', px, y0 + h * .58);
    c.font = `${F.pesoSub || 400} ${t2}px ${fonte}`; c.fillText(F.sublegenda || '', px, y0 + h * .58 + t2 * 1.7);
    c.restore(); F._box = { x: F.x, y: F.y, w: Math.max(w, 24), h: Math.max(h, 24), rot: F.rot || 0 }; return;
  }
  if (F.sombra > 0) { c.save(); sombrear(c, F.sombra); cam(); c.fillStyle = 'rgba(0,0,0,.01)'; c.fill(); c.restore(); }
  if (F.fosco || (k === 'pilulaFoto' && !F.img)) {   // vidro fosco: a própria foto desfocada dentro da cápsula
    c.save(); cam(); c.clip(); c.rotate(-(F.rot || 0) * Math.PI / 180); c.translate(-F.x, -F.y); c.filter = 'blur(18px) saturate(1.1)'; c.drawImage(base, 0, 0); c.filter = 'none'; c.restore();
    c.save(); cam(); c.fillStyle = k === 'pilulaFoto' && !F.img ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.10)'; c.fill(); c.restore();
  }
  if (F.preencher) { c.save(); cam(); c.fillStyle = F.cor; c.fill(); c.restore(); }
  if (k === 'pilulaFoto' && F.img) {
    const iw = F.img.naturalWidth || F.img.width, ih = F.img.naturalHeight || F.img.height, z = Math.max(w / iw, h / ih) * (F.fotoZoom || 1), dw = iw * z, dh = ih * z;
    c.save(); cam(); c.clip(); c.imageSmoothingQuality = 'high'; c.drawImage(F.img, x0 + (w - dw) * (F.fotoX ?? .5), y0 + (h - dh) * (F.fotoY ?? .5), dw, dh); c.restore();
  }
  if (k === 'pilulaFoto' && !F.img) { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `500 ${h * .2}px ${fonte}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Escolha a foto', 0, 0); }
  if (F.contorno) { c.save(); cam(); c.strokeStyle = F.corContorno || '#ffffff'; c.lineWidth = F.esp || 2; tracejar(c, F); c.stroke(); c.restore(); }
  if (k === 'pilula' && F.legenda) { c.fillStyle = F.corTexto || '#ffffff'; c.font = `${peso} ${tamT}px ${fonte}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(F.legenda, 0, h * .03); }
  c.restore();
  F._box = { x: F.x, y: F.y, w: Math.max(w, 24), h: Math.max(h, 24), rot: F.rot || 0 };
}
function pilulas(vidro = false) {
  let itens = frase().replace(/\*/g, '').split('|').map(t => t.trim()).filter(Boolean);
  if (itens.length < 2) itens = frase().replace(/\*/g, '').split(',').map(t => t.trim()).filter(Boolean);
  if (itens.length < 2) itens = ['Rugas finas', 'Manchas e tom irregular', 'Textura áspera', 'Fotoenvelhecimento'];
  const hp = st.formato === 'story' ? 84 : 76, hf = Math.round(hp * 1.42), gap = 18, vao = hf + 16, slots = [];
  const fotos = itens.length >= 3 && !vidro ? 2 : 0;
  // padrão da referência: [t t] [f t] [t f] [t t]…
  const fila = []; let i = 0, f = 0, r = 0;
  while (i < itens.length) {
    const linha = r === 1 && f < fotos ? ['f', 't'] : r === 2 && f < fotos ? ['t', 'f'] : ['t', 't'];
    const usa = linha.map(tp => tp === 'f' ? (f++, { tp }) : i < itens.length ? { tp, txt: itens[i++] } : null).filter(Boolean);
    fila.push(usa); r++;
  }
  ctx.font = `400 ${hp * .4}px Mont`;
  const larg = s => s.tp === 'f' ? hp * 4.1 : ctx.measureText(s.txt).width + hp * 1.05;
  const y0 = H() * .5 - (fila.length - 1) * vao / 2;
  fila.forEach((linha, li) => {
    const tot = linha.reduce((a, s) => a + larg(s), 0) + gap * (linha.length - 1), desloc = (li % 2 ? 1 : -1) * 18;
    let x = W() / 2 - tot / 2 + desloc;
    for (const s of linha) {
      const w = larg(s), base = { x: x + w / 2, y: y0 + li * vao, h: s.tp === 'f' ? hf : hp, w };
      slots.push(s.tp === 'f' ? forma({ forma: 'pilulaFoto', nome: 'Pílula com foto', ...base, contorno: false, fosco: true, doEstilo: true })
        : forma({ forma: 'pilula', nome: 'Pílula · ' + s.txt, ...base, legenda: s.txt, contorno: !vidro, preencher: false, corContorno: '#ffffff', esp: 1.5, corTexto: '#ffffff', pesoLegenda: 400, autoLargura: true, doEstilo: true, ...(vidro ? { vidro3d: true, raioVidro: .3, fonteLegenda: 'Neue Montreal', h: hp * 1.1 } : {}) }));
      x += w + gap;
    }
  });
  return slots;
}
const claro = cor => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(cor || ''); if (!m) return true; const [r, g, b] = m.slice(1).map(x => parseInt(x, 16)); return r * .3 + g * .59 + b * .11 > 150; };
function desenharMolde(c, M) {   // medidas de posts/molde_corte.py; v3: fonte, peso, linha e frase opcionais, posição livre e escala
  const pal = palavra(), LARG = 0.72, famP = familia(M.fontePalavra || 'Montserrat'), pesoP = M.pesoPalavra || 800;
  const famF = familia(M.fonteFrase || 'Montserrat'), pesoF = M.pesoFrase || 500, pesoFD = M.pesoDestaqueFrase || 800;
  let tam = 300, xs = [];
  for (; tam > 60; tam -= 2) {
    c.font = `${pesoP} ${tam}px ${famP}`; const av = [...pal].map(ch => c.measureText(ch).width - 0.04 * tam);
    if (av.slice(0, -1).reduce((a, b) => a + b, 0) + c.measureText(pal.at(-1)).actualBoundingBoxRight + c.measureText(pal[0]).actualBoundingBoxLeft <= LARG * W()) break;
  }
  c.font = `${pesoP} ${tam}px ${famP}`; const capH = c.measureText('H').actualBoundingBoxAscent;
  let x = MARGEM + c.measureText(pal[0]).actualBoundingBoxLeft; for (const ch of pal) { xs.push(x); x += c.measureText(ch).width - 0.04 * tam; }
  const masc = M.recorte && (st.pessoa || st.objetos[pessoaIdx()]?.img);
  let capTop = Math.round((st.formato === 'story' ? .3 : .29) * H());
  if (masc) {
    const m = mascara(masc), x0 = Math.max(0, Math.floor(xs[0])), x1 = Math.min(W(), Math.ceil(xs[0] + c.measureText(pal[0]).width));
    fora: for (let yy = 0; yy < H(); yy++) for (let xx = x0; xx < x1; xx++) if (m.alfa[(yy * W() + xx) * 4 + 3] > 128) { capTop = Math.round(yy - capH * (1 - M.cobertura)); break fora; }
  }
  capTop += M.dy || 0;
  let corte = [...pal].findIndex(ch => ACENTO.has(ch));
  if (corte <= 0) { const alvo = MARGEM + .6 * LARG * W(); corte = xs.findIndex(v => v > alvo); if (corte < 0) corte = pal.length - 1; corte = Math.max(1, Math.min(pal.length - 1, corte)); }
  const fim = xs[corte - 1] + c.measureText(pal[corte - 1]).actualBoundingBoxRight, linhaY = capTop - 3 * U;
  const L = { peso: pesoF, pesoDestaque: pesoFD, esp: .16, fonte: M.fonteFrase || 'Montserrat' };
  const txt = frase().toUpperCase(); let linhas = txt.split('|').map(segmentos), sz = 40;
  const larg = (segs, s) => medirLinha(segs, { ...L, tam: s }).w;
  while (sz > 12 && Math.max(...linhas.map(l => larg(l, sz))) > fim - MARGEM) sz -= .5;
  if (sz < 22) { sz = 22; const tk = txt.split(/[|\s]+/).filter(Boolean); linhas = []; let at = [];
    for (const t of tk) { if (at.length && larg(segmentos([...at, t].join(' ')), sz) > fim - MARGEM) { linhas.push(segmentos(at.join(' '))); at = [t]; } else at.push(t); }
    linhas.push(segmentos(at.join(' '))); }
  c.font = `${pesoF} ${sz}px ${famF}`; const capF = c.measureText('H').actualBoundingBoxAscent, bases = [M.linha === false ? capTop - 3 * U : linhaY - 2 * U];
  for (let i = 1; i < linhas.length; i++) bases.unshift(bases[0] - U - capF);
  const escala = M.escala || 1, ox = MARGEM, oy = capTop;   // escala a partir do canto superior esquerdo da palavra
  c.save(); c.translate((M.mx || 0) + ox, oy); c.scale(escala, escala); c.translate(-ox, -oy);
  c.fillStyle = M.cor || (M.tinta === 'clara' ? OSSO : GRAFITE);
  if (M.mostrarFrase !== false) linhas.forEach((l, i) => { let xx = MARGEM; for (const [ch, b, w] of medirLinha(l, { ...L, tam: sz }).chars) { c.font = `${b ? pesoFD : pesoF} ${sz}px ${famF}`; c.fillText(ch, xx, bases[i]); xx += w; } });
  if (M.linha !== false) c.fillRect(0, linhaY - 1, fim, 2);
  c.font = `${pesoP} ${tam}px ${famP}`; [...pal].forEach((ch, i) => c.fillText(ch, xs[i], capTop + capH));
  c.restore();
  const topo = M.mostrarFrase !== false ? bases[0] - capF : M.linha !== false ? linhaY : capTop, esq = M.linha !== false ? 0 : MARGEM;
  const right = Math.max(x, fim), bx0 = (M.mx || 0) + ox + (esq - ox) * escala, by0 = oy + (topo - 12 - oy) * escala, bx1 = (M.mx || 0) + ox + (right - ox) * escala, by1 = oy + (capTop + capH + 12 - oy) * escala;
  M._box = { x: (bx0 + bx1) / 2, y: (by0 + by1) / 2, w: bx1 - bx0, h: by1 - by0, rot: 0 };
  M._partes = { pal, tam, famP, pesoP, xs, capTop, capH, fim, linhaY, sz, bases, capF, linhas: txt.split('|'), x };
  M._mascara = masc;
}
function focoPorTexto(c, A) {
  const w = W(), h = H(), m = document.createElement('canvas'); m.width = w; m.height = h; const mc = m.getContext('2d');
  const mold = { ...A, cor: '#ffffff', opac: 1, sombra: 0 }; desenharTexto(mc, mold); A._box = mold._box;   // a caixa vem da cópia desenhada
  // Lote 3 da etapa Palavra (21/12/2026): vidro fumê com a palavra recortada. Os dois modos antigos seguem iguais abaixo.
  if (A.modoFoco === 'fume') { const fi = (A.atras || []).map(i => st.objetos[i]?.img).find(Boolean);
    vidroRecortado(c, m, w, h, w / 1080, luzDaCena(c.canvas, w, h), { box: A._box, desfoque: A.desfoqueFoco ?? 22, escuro: A.escuroFoco ?? .42, opac: A.opac ?? 1, frente: fi ? mascara(fi) : null }); return; }
  const nitida = document.createElement('canvas'); nitida.width = w; nitida.height = h; nitida.getContext('2d').drawImage(c.canvas, 0, 0);
  const borrada = document.createElement('canvas'); borrada.width = w; borrada.height = h; const bc = borrada.getContext('2d');
  bc.filter = `blur(${A.desfoqueFoco ?? 28}px)`; bc.drawImage(nitida, -2, -2, w + 4, h + 4); bc.filter = 'none';
  const veu = A.veuFoco ?? .18; if (veu > 0) { bc.fillStyle = `rgba(255,255,255,${veu})`; bc.fillRect(0, 0, w, h); }
  const esc = A.escurecerFoco ?? 0;
  const dentro = document.createElement('canvas'); dentro.width = w; dentro.height = h; const dc = dentro.getContext('2d');
  dc.drawImage(A.modoFoco === 'desfocado' ? borrada : nitida, 0, 0); if (esc > 0) { dc.fillStyle = `rgba(0,0,0,${esc})`; dc.fillRect(0, 0, w, h); }
  dc.globalCompositeOperation = 'destination-in'; dc.drawImage(m, 0, 0);
  c.save(); c.globalAlpha = 1; c.drawImage(A.modoFoco === 'desfocado' ? nitida : borrada, 0, 0); c.globalAlpha = A.opac ?? 1; c.drawImage(dentro, 0, 0); c.restore();
}
const PESADOS = new Set(['aguaLente', 'peliculaOptica', 'retratoInterno', 'espelhoFragmentado', 'fantasma', 'mapaFacial', 'sombraArquitetonica', 'painelAnalise', 'papelRecortado', 'gota', 'serum', 'janelaRealidade', 'desfoqueDifuso', 'recorteOval', 'discoFosco', 'cartaoVidro', 'fronteiraFoco', 'vidroTexturizado']);
let versaoFontes = 0;
let baseAtual = '';
const CACHE_CAMADA = new Map(), IDS = new WeakMap();
let proxId = 1;
const idDe = o => { if (!o || typeof o !== 'object') return 0; if (!IDS.has(o)) IDS.set(o, proxId++); return IDS.get(o); };
const fotoAtual = () => fotoSemSangue(st.img, st.fundo, () => ganchos.pedir());
const assinatura = A => JSON.stringify(A, (k, v) => (k[0] === '_' || k === 'keyframes' || k === 'imgSrc') ? undefined : (k === 'img' ? idDe(v) : v));
const RASCUNHO = {}, FUNDO_SEL = { key: '', c: null };
function render(c, { tempo = (st.motion.preview ? st.motion.time : null) } = {}) {
  // Não recriar a superfície a cada frame: o MediaRecorder mantém esta mesma trilha Canvas.
  if (c.canvas.width !== W()) c.canvas.width = W();
  if (c.canvas.height !== H()) c.canvas.height = H();
  c.clearRect(0, 0, W(), H());
  c.fillStyle = '#000'; c.fillRect(0, 0, W(), H()); if (!st.img) return;
  // Caio 24/11 22:01: mover ou dar zoom na foto com efeitos por cima travava, porque cada quadro refazia todos os efeitos
  // e máscaras. Durante o gesto da foto desenha só a foto e os textos simples; ao soltar, a arte completa volta.
  const foto = fotoAtual();   // a foto com o sangue tratado, quando ligado; a original não muda
  if (st.rapido) { cobrir(c, foto); const R = st.retrato; if (R) { const E = enquadramento(), k = E.dw / R.E.dw; c.drawImage(R.c, E.x - R.E.x * k, E.y - R.E.y * k, W() * k, H() * k); }
    for (const L of st.camadas) { if (L.oculto || L.tipo !== 'texto' || L.modoFoco) continue; const fr = (L.atras || []).map(i => st.objetos[i]?.img).filter(Boolean); if (!fr.length) { desenharTexto(c, L); continue; }
      const t = RASCUNHO.c ||= document.createElement('canvas'); if (t.width !== W() || t.height !== H()) { t.width = W(); t.height = H(); } const g = t.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W(), H()); desenharTexto(g, L); g.globalCompositeOperation = 'destination-out'; for (const m of fr) cobrir(g, m); g.globalCompositeOperation = 'source-over'; c.drawImage(t, 0, 0); }
    return; }
  const mascPessoa = () => { const m = st.pessoa || st.objetos[pessoaIdx()]?.img; return m ? mascara(m).canvas : null; };
  desenharFotoTratada(c, { foto, enquadrar: (g, src) => cobrir(g, src), mascara: mascPessoa, imagemFundo: st.imgFundo, w: W(), h: H(), f: st.fundo,
    chave: [chaveEnq(), idDe(foto), idDe(st.pessoa), idDe(st.imgFundo)].join() });
  const quadro = [chaveEnq(), JSON.stringify(st.fundo), idDe(st.imgFundo), idDe(foto), idDe(st.pessoa), idDe(st.rosto), st.objetos.map(o => idDe(o.img)).join('.'), versaoFontes].join();
  let pilha = '', inicio = 0;
  // Caio 24/11 22:21 (tudo pesado): ao mexer numa camada, as de baixo não mudam. A arte até logo abaixo da camada
  // selecionada fica guardada e é reaproveitada enquanto nada abaixo dela mudar.
  const corte = tempo === null && st.sel > 0 && st.sel < st.camadas.length ? st.sel : -1;
  if (corte > 0 && FUNDO_SEL.key) {
    let p = '';
    for (let i = 0; i < corte; i++) { const L = st.camadas[i]; if (L.oculto || L._editando) continue; p += assinatura(L); }
    if (FUNDO_SEL.key === quadro + '|' + p + '|' + corte) { c.drawImage(FUNDO_SEL.c, 0, 0); pilha = p; inicio = corte; }
  }
  for (let i = inicio; i < st.camadas.length; i++) {
    const L = st.camadas[i];
    if (i === corte && inicio !== corte) {   // guarda a arte de baixo para os próximos quadros
      if (!FUNDO_SEL.c || FUNDO_SEL.c.width !== W() || FUNDO_SEL.c.height !== H()) { FUNDO_SEL.c = document.createElement('canvas'); FUNDO_SEL.c.width = W(); FUNDO_SEL.c.height = H(); }
      const g = FUNDO_SEL.c.getContext('2d'); g.clearRect(0, 0, W(), H()); g.drawImage(c.canvas, 0, 0); FUNDO_SEL.key = quadro + '|' + pilha + '|' + corte;
    }
    if (L.oculto || L._editando) continue;   // o texto em edição aparece só na caixa (sem duplicar atrás)
    let A = tempo === null ? L : interpolate(L, tempo);
    if (A.forma === 'anelTexto' && tempo !== null && A.giro) A = { ...A, fase: (A.fase || 0) + A.giro * tempo };
    if (A.forma === 'receita') A = { ...A, _t: tempo };
    if (A.tipo === 'texto' && A.entrada && tempo !== null) A = aplicarEntrada(A, tempo, W(), st.motion.duration);
    if (A.tipo === 'texto' && A.modoFoco) { pilha += assinatura(A); focoPorTexto(c, A); if (A !== L) L._box = A._box; continue; }
    const sig = assinatura(A); baseAtual = quadro + '|' + pilha; pilha += sig;
    const chave = PESADOS.has(A.forma) ? pilha + '|' + quadro : null, guardado = chave && CACHE_CAMADA.get(chave);
    if (guardado) { L._box = guardado.box; if (A !== L) A._box = guardado.box; c.drawImage(guardado.t, 0, 0); continue; }
    // camada que não fica em cache usa sempre a mesma tela de rascunho (criar uma tela cheia por camada a cada quadro pesava no iPhone)
    let t; if (chave) { t = document.createElement('canvas'); t.width = W(); t.height = H(); }
    else { if (!RASCUNHO.c || RASCUNHO.c.width !== W() || RASCUNHO.c.height !== H()) { RASCUNHO.c = document.createElement('canvas'); RASCUNHO.c.width = W(); RASCUNHO.c.height = H(); } t = RASCUNHO.c; }
    const tc = t.getContext('2d'); tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, W(), H()); tc.save();
    if (A.tipo === 'molde') desenharMolde(tc, A); else if (A.tipo === 'texto') { desenharTexto(tc, A); if (A.profundidade) {   // lote 3 (21/12/2026): a palavra é sombra ou luz na parede
       const fi = (A.atras || []).map(i => st.objetos[i]?.img).find(Boolean); tc.restore(); tc.save(); naParede(tc, c.canvas, fi ? mascara(fi) : null, W(), H(), W() / 1080, luzDaCena(c.canvas, W(), H()), { cor: A.cor && A.cor.toLowerCase() !== GRAFITE ? A.cor : null }); }
     else if (A.luz !== false) {   // Caio 21/12/2026 00:58: a sombra de luz vale para todo texto, novo ou antigo; dá para desligar em Aparência
       const fi = (A.atras || []).map(i => st.objetos[i]?.img).find(Boolean); tc.restore(); tc.save(); materiaDoTexto(tc, c.canvas, fi ? mascara(fi) : null, W(), H(), W() / 1080, A.cor); } } else desenharForma(tc, A, c.canvas);
    tc.restore(); tc.save();
    if (A !== L) { L._box = A._box; L._mascara = A._mascara; L._partes = A._partes; }
    // planos: apaga a camada onde os objetos marcados ficam na frente
    const frente = [...(A.atras || []).map(i => st.objetos[i]?.img).filter(Boolean), ...(A.tipo === 'molde' && A._mascara ? [A._mascara] : [])];
    tc.globalCompositeOperation = 'destination-out'; for (const m of frente) tc.drawImage(mascara(m).canvas, 0, 0);
    tc.restore();
    if (chave) { CACHE_CAMADA.set(chave, { t, box: A._box }); if (CACHE_CAMADA.size > 12) CACHE_CAMADA.delete(CACHE_CAMADA.keys().next().value); }
    c.drawImage(t, 0, 0);
  }
}
const copiar = cs => cs.map(l => ({ ...l, atras: [...(l.atras || [])], keyframes: l.keyframes ? l.keyframes.map(k => ({ t: k.t, values: { ...k.values } })) : l.keyframes }));
const chave = cs => JSON.stringify(cs, (k, v) => k === 'img' || k.startsWith('_') ? undefined : v);
const TEXTUAL = L => !!L && (L.tipo === 'texto' || L.tipo === 'molde' || L.forma === 'receita' || !!L.doEstilo || !!L.grupo);
const limparTexto = t => String(t || '').replace(/\*/g, '').replace(/\s*\n\s*/g, ' ').trim();
function palavrasDe(S) {
  if (!S) return null;
  const textos = S.grupo ? st.camadas.filter(l => l.grupo === S.grupo && l.tipo === 'texto') : [];
  if (textos.length > 1) {   // estilo com palavra grande + frase: a maior letra é a palavra, o resto é a frase
    const maior = textos.reduce((a, b) => ((b.tam || 0) * (b.sy || 1) > (a.tam || 0) * (a.sy || 1) ? b : a));
    return { palavra: limparTexto(maior.texto), frase: textos.filter(l => l !== maior).map(l => String(l.texto || '').replace(/\n/g, '|')).join('|') };
  }
  if (S.tipo === 'texto') return { palavra: limparTexto(S.texto) };
  if (S.forma === 'receita') return { palavra: limparTexto(S.texto), frase: S.sub || '' };
  if (S.tipo === 'molde') return { palavra: limparTexto(st.palavra), frase: st.frase };
  const irmao = st.camadas.find(l => l.grupo && l.grupo === S.grupo && (l.tipo === 'texto' || l.forma === 'receita'));
  return irmao ? palavrasDe(irmao) : null;
}
function separarMolde(M) {
  const P = M._partes; if (!P) return;
  const e = M.escala || 1, ox = MARGEM, oy = P.capTop, tx = v => (M.mx || 0) + ox + (v - ox) * e, ty = v => oy + (v - oy) * e, corT = M.cor || (M.tinta === 'clara' ? OSSO : GRAFITE);
  const novas = [], pi = M.recorte ? garantirPessoa() : -1;
  const pal = texto({ nome: 'Palavra', texto: P.pal, fonte: M.fontePalavra || 'Montserrat', peso: M.pesoPalavra || 800, pesoDestaque: M.pesoPalavra || 800, tam: P.tam * e, esp: -.04, caixa: true, cor: corT, alinhar: 'left', atras: pi >= 0 ? [pi] : [] });
  const wPal = medirLinha(segmentos(P.pal), pal).w; pal.x = tx(P.xs[0]) + wPal / 2; pal.y = ty(P.capTop + P.capH) - pal.tam * .375; novas.push(pal);
  if (M.mostrarFrase !== false) {
    const lh = (U + P.capF) / P.sz, fr = texto({ nome: 'Frase', texto: frase().toUpperCase().replace(/\|/g, '\n'), fonte: M.fonteFrase || 'Montserrat', peso: M.pesoFrase || 500, pesoDestaque: M.pesoDestaqueFrase || 800, tam: P.sz * e, esp: .16, entre: lh, cor: corT, alinhar: 'left' });
    const n = fr.texto.split('\n').length, bw = Math.max(...fr.texto.split('\n').map(l => medirLinha(segmentos(l), fr).w)), bh = fr.tam * lh * (n - 1) + fr.tam * .75;
    fr.x = tx(MARGEM) + bw / 2; fr.y = ty(P.bases[0]) + bh / 2 - fr.tam * .75; novas.push(fr);
  }
  if (M.linha !== false) novas.push(forma({ forma: 'linha', nome: 'Linha', x: tx(P.fim / 2), y: ty(P.linhaY), w: P.fim * e, h: 4, esp: 2, cor: corT, corContorno: corT }));
  const i = st.camadas.indexOf(M); st.camadas.splice(i, 1, ...novas); st.sel = i; st.estilo = null;
  ganchos.guardar();
}
async function reduzida(img, lado) {
  const s = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
const imagem = async src => { const m = new Image(); m.src = src; await m.decode(); return m; };
const arquivoDados = file => new Promise((resolve, reject) => { const rd = new FileReader(); rd.onload = () => resolve(rd.result); rd.onerror = () => reject(rd.error); rd.readAsDataURL(file); });
function pngDados(img) { if (!(img instanceof HTMLImageElement)) return pngDadosNovo(img); if (img._dados) return img._dados; if (img.src.startsWith('data:')) return (img._dados = img.src); return (img._dados = pngDadosNovo(img)); }
function pngDadosNovo(img) { const c = document.createElement('canvas'); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/png'); }
const LADO_MAX = 2560;
async function reduzirFoto(img, src) {
  const w = img.naturalWidth, h = img.naturalHeight, k = LADO_MAX / Math.max(w, h);
  if (!(k < 1)) return { img, src, reduzida: false };
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
  const novo = c.toDataURL('image/jpeg', .92); return { img: await imagem(novo), src: novo, reduzida: true };
}
const ASSINATURAS = { nome: ['CAIO ENDLICH', 'Assinatura · nome', true, .32], arroba: ['@caioendlich.md', 'Assinatura · @', false, .04], dr: ['Dr. Caio Endlich', 'Assinatura · Dr.', false, .04], crm: ['Dr. Caio Endlich · CRM-ES 17607', 'Assinatura · CRM', false, .04] };
function textoAssinatura(chaveA) {
  const [t, nome, alta, esp] = ASSINATURAS[chaveA];
  return texto({ nome, texto: t, fonte: 'Neue Montreal', peso: 400, pesoDestaque: 400, tam: alta ? 17 : 22, esp, caixa: alta, cor: OSSO, y: st.formato === 'story' ? H() - 300 : H() - 46 });
}
export { familia, MARGEM, U, OSSO, GRAFITE, ACENTO, FONTES, FONTSHARE, enquadramento, posicionarFoto, encaixarFoto, chaveEnq, cobrir, mascara, segmentos, texto, forma, caber, LIV, frase, palavra, pessoaIdx, garantirPessoa, MOLDE, ESTILOS, quebrarEmLinhas, palavraNoMeio, ELEMENTOS, reorganizarTexto, medirLinha, sombrear, desenharTexto, vidro, LEGADO, tracejar, desenharForma, OVAL, PONTOS_ANALISE, caixaCabeca, medidaDaPalavra, zonaSeguraPalavra, rostoNaArte, mapaGeometria, dentroPoligono, caminhoSuave, desenharMapa, limite01, hexA, envReceita, caixaPessoa, borrarMovimento, desenharFantasma, desenharAnel, grao, desenharDiscoFosco, desenharPilula, pilulas, claro, desenharMolde, focoPorTexto, PESADOS, idDe, fotoAtual, assinatura, FUNDO_SEL, render, copiar, chave, TEXTUAL, limparTexto, palavrasDe, separarMolde, reduzida, imagem, arquivoDados, pngDados, pngDadosNovo, LADO_MAX, reduzirFoto, ASSINATURAS, textoAssinatura };
