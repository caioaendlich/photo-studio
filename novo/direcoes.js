// Direções: cada uma é um story acabado (letra, plano, luz e movimento juntos). Não são efeitos soltos para combinar.
export const DIRECOES = [
  { id: 'atras',  nome: 'Atrás',  fonte: 'Anton', peso: 400, alta: true, estica: 1.75, plano: 'tras', cheia: .97, sombra: .85, escuro: .18, respiro: 585, entra: 'sobe' },
  { id: 'parede', nome: 'Parede', fonte: 'Archivo', peso: 800, alta: true, estica: 1, plano: 'tras', cheia: .90, sombra: 1, escuro: .10, respiro: 500, entra: 'revela' },
  { id: 'luz',    nome: 'Luz',    fonte: 'Anton', peso: 400, alta: true, estica: 1.45, plano: 'tras', cheia: .84, sombra: 0, escuro: .82, emissao: 1, respiro: 560, entra: 'acende' },
  { id: 'foco',   nome: 'Foco',   fonte: 'General Sans', peso: 600, alta: false, estica: 1, plano: 'tras', cheia: .90, sombra: .45, escuro: .30, foco: 1, respiro: 520, entra: 'sobe' },
  { id: 'arco',   nome: 'Arco',   fonte: 'Archivo', peso: 750, fina: 275, alta: true, estica: 1, plano: 'topo', cheia: .74, sombra: 0, escuro: .92, arco: 1, respiro: 455, entra: 'revela' },
  { id: 'limpo',  nome: 'Limpo',  fonte: 'General Sans', peso: 600, alta: false, estica: 1, plano: 'frente', cheia: .74, sombra: 0, escuro: 0, entra: 'revela' }
];
export const direcao = id => DIRECOES.find(d => d.id === id) || DIRECOES[0];
export const AMBIENTES = [
  { id: 'original', nome: 'Original' }, { id: 'janela', nome: 'Janela', janela: 1 }, { id: 'tarde', nome: 'Fim de tarde', tarde: 1 }, { id: 'penumbra', nome: 'Penumbra', escuro: .75 }
];
// Áreas livres medidas nos prints do iPhone (feed, Reel e story), em 1080 x 1920
export const ZONA = { x0: 65, x1: 1015, y0: 250, y1: 1680, botoesX: 905, botoesY: 1100 };
const base = new URL('../fonts/', import.meta.url).href;
const FACES = [['Anton', 'Anton-Regular.ttf', '400'], ['Archivo', 'fontshare/Archivo-Black.woff2', '900'], ['Archivo', 'fontshare/Archivo-ExtraBold.woff2', '800'], ['Archivo', 'fontshare/Archivo-Bold.woff2', '700'], ['Archivo', 'fontshare/Archivo-Light.woff2', '300'], ['Archivo', 'fontshare/Archivo-ExtraLight.woff2', '200'], ['General Sans', 'fontshare/GeneralSans-Semibold.woff2', '600'], ['General Sans', 'fontshare/GeneralSans-Medium.woff2', '500'], ['General Sans', 'fontshare/GeneralSans-Regular.woff2', '400'], ['General Sans', 'fontshare/GeneralSans-Light.woff2', '300']];
let prontas; export function fontes() { return prontas ||= Promise.allSettled(FACES.map(async ([f, a, w]) => { const x = new FontFace(f, `url(${base + a})`, { weight: w }); await x.load(); document.fonts.add(x); })); }
