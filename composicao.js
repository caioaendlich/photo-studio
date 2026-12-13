// Encaixe automático por regra de composição (Caio, 13/12/2026, ideia C63; referência Reel "8 composition rules").
// Recebe onde está o assunto na mídia (caixa e ponto de foco, de 0 a 1) e devolve zoom e posição para que o ponto
// de foco caia no ponto da regra, sem deixar faixa vazia na borda. Usado pela Foto (posts.js) e pelo Vídeo (video-lite.js).

export const REGRAS = [
  ['tercos', 'Terços'], ['aurea', 'Proporção áurea'], ['simetria', 'Simetria'], ['negativo', 'Espaço negativo'],
];
const PHI = 0.382;

// Caixa do assunto a partir de uma máscara (canvas ou imagem com alfa). Devolve {x0,y0,x1,y1,fx,fy} em 0..1,
// com o foco na altura estimada dos olhos quando o assunto é uma pessoa (topo da cabeça + meia largura da cabeça).
export function assuntoDaMascara(m, pessoa = true) {
  const w0 = m.naturalWidth || m.width, h0 = m.naturalHeight || m.height; if (!w0 || !h0) return null;
  const k = Math.min(1, 256 / Math.max(w0, h0)), w = Math.max(8, Math.round(w0 * k)), h = Math.max(8, Math.round(h0 * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, larg = new Array(h).fill(0), esq = new Array(h).fill(w), dir = new Array(h).fill(-1);
  let n = 0, sx = 0, sy = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) { n++; sx += x; sy += y; larg[y]++; if (x < esq[y]) esq[y] = x; if (x > dir[y]) dir[y] = x; }
  if (n < w * h * 0.004) return null;
  let y0 = larg.findIndex(v => v > 0), y1 = h - 1 - [...larg].reverse().findIndex(v => v > 0), x0 = Math.min(...esq), x1 = Math.max(...dir);
  let fx = sx / n / w, fy = sy / n / h;
  if (pessoa) {   // largura da cabeça logo abaixo do topo; olhos ≈ topo + 0,55 × largura da cabeça
    // cabeça = linha mais larga entre o topo e 12% da altura do assunto (ombros ficam abaixo disso num plano de peito)
    let amostra = y0; const ate = Math.min(h - 1, y0 + Math.max(3, Math.round((y1 - y0) * 0.12)));
    for (let y = y0; y <= ate; y++) if (dir[y] - esq[y] > dir[amostra] - esq[amostra]) amostra = y;
    const hw = Math.max(1, dir[amostra] - esq[amostra]);
    fy = Math.min(y1, y0 + 0.5 * hw) / h; fx = (esq[amostra] + dir[amostra]) / 2 / w;
  }
  return { x0: x0 / w, y0: y0 / h, x1: (x1 + 1) / w, y1: (y1 + 1) / h, fx, fy, pessoa };
}

// Ponto da regra (0..1 no quadro) mais próximo de onde o assunto já está, para não virar a foto do avesso.
function alvo(regra, a) {
  const lado = a.fx < 0.5 ? 0 : 1, cima = a.pessoa ? 0 : (a.fy < 0.5 ? 0 : 1);
  if (regra === 'simetria') return [0.5, a.pessoa ? 1 / 3 : 0.5];
  if (regra === 'aurea') return [lado ? 1 - PHI : PHI, cima ? 1 - PHI : PHI];
  if (regra === 'negativo') return [lado ? 0.72 : 0.28, a.pessoa ? 0.4 : 0.5];
  return [lado ? 2 / 3 : 1 / 3, cima ? 2 / 3 : 1 / 3];   // terços: olhos na linha de cima (regra de 05/12)
}

// Resolve um eixo: tamanho da mídia desenhada (d) e deslocamento (o) para que o foco f vá para a fração t do quadro (L).
// d mínimo para alcançar o alvo cobrindo o quadro: d ≥ L, d ≥ t·L/f e d ≥ L(1−t)/(1−f).
const dMin = (L, f, t) => Math.max(L, f > 1e-3 ? (t * L) / f : L, f < 1 - 1e-3 ? (L * (1 - t)) / (1 - f) : L);

// iw, ih: tamanho da mídia; W, H: quadro; zoomAtual: zoom sobre o "cobrir"; devolve {zoom, x, y} onde x,y são
// a posição do canto superior esquerdo da mídia desenhada, em px do quadro, e cx,cy o centro (para o Vídeo).
export function encaixar(regra, a, iw, ih, W, H, zoomAtual = 1, zoomMax = 4) {
  const cobrir = Math.max(W / iw, H / ih), [tx, ty] = alvo(regra, a);
  let z = regra === 'negativo' ? 1 : Math.max(1, zoomAtual);
  // espaço negativo: o assunto pequeno; demais: não deixa o assunto encolher além do que estava
  // espaço negativo só escolhe o lado: mantém a altura de onde o assunto está e não aproxima à toa
  const tyEf = regra === 'negativo' ? Math.min(0.85, Math.max(0.15, a.fy)) : ty;
  const precisa = Math.max(dMin(W, a.fx, tx) / (iw * cobrir), dMin(H, a.fy, tyEf) / (ih * cobrir));
  z = Math.min(zoomMax, Math.max(z, precisa));
  // não corta o assunto: se a caixa não cabe, reduz o zoom até caber (mínimo 1)
  for (let i = 0; i < 20 && z > 1; i++) { const dw = iw * cobrir * z, dh = ih * cobrir * z; if ((a.x1 - a.x0) * dw <= W * 0.98 && (a.y1 - a.y0) * dh <= H * 0.98) break; z = Math.max(1, z * 0.95); }
  const dw = iw * cobrir * z, dh = ih * cobrir * z;
  const x = Math.min(0, Math.max(W - dw, tx * W - a.fx * dw)), y = Math.min(0, Math.max(H - dh, tyEf * H - a.fy * dh));
  return { zoom: z, x, y, dw, dh, cx: x + dw / 2, cy: y + dh / 2, alvo: [tx, tyEf] };
}

// Linhas-guia da regra (para mostrar por um instante depois do encaixe), em frações do quadro.
export function guias(regra) {
  if (regra === 'simetria') return [[[0.5, 0], [0.5, 1]]];
  if (regra === 'aurea') return [[[PHI, 0], [PHI, 1]], [[1 - PHI, 0], [1 - PHI, 1]], [[0, PHI], [1, PHI]], [[0, 1 - PHI], [1, 1 - PHI]]];
  if (regra === 'negativo') return [];
  return [[[1 / 3, 0], [1 / 3, 1]], [[2 / 3, 0], [2 / 3, 1]], [[0, 1 / 3], [1, 1 / 3]], [[0, 2 / 3], [1, 2 / 3]]];
}
export function desenharGuias(g, regra, W, H, alfa = 0.9, alvoPt) {
  g.save(); g.strokeStyle = `rgba(255,255,255,${alfa})`; g.lineWidth = Math.max(2, W / 360); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6;
  for (const [[a, b], [c, d]] of guias(regra)) { g.beginPath(); g.moveTo(a * W, b * H); g.lineTo(c * W, d * H); g.stroke(); }
  if (alvoPt) { g.beginPath(); g.arc(alvoPt[0] * W, alvoPt[1] * H, W / 40, 0, 7); g.stroke(); }
  g.restore();
}
