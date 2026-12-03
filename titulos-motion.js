// Contorno (C44) e Janela (C45), os presets de título do Video Studio (VideoStudio/motion), em canvas
// para o Media Studio: Foto (posts-recipes.js) e Vídeo (video-lite.js), no Mac e no celular, sem servidor.
// Caio 03/12/2026. Mesma curva do Remotion: entrada criticamente amortecida, sem pulo nem quique.
export const entrada = (s, w = 10) => s == null ? 1 : s <= 0 ? 0 : 1 - (1 + w * s) * Math.exp(-w * s);
export const FONTE_TITULO = sz => `800 ${sz}px "SF Pro Display", -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`;

const POOL = {};
export function rascunho(nome, W, H) {
  let c = POOL[nome]; if (!c || c.width !== W || c.height !== H) { c = POOL[nome] = document.createElement('canvas'); c.width = W; c.height = H; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); return [c, g];
}

// Mede a palavra letra a letra (o mesmo aperto de -3% do Remotion) e devolve tamanho que cabe em `max`.
function medir(g, texto, fonte, size, max) {
  g.font = fonte(size); let w = [...texto].reduce((a, ch) => a + g.measureText(ch).width - size * .03, 0);
  if (max && w > max) { size *= max / w; g.font = fonte(size); w = [...texto].reduce((a, ch) => a + g.measureText(ch).width - size * .03, 0); }
  return { size, w };
}

// CONTORNO: a palavra grande passa pela pessoa; fora dela é cheia (cor `cheio`), sobre ela vira só contorno (`linha`).
// `cheio` recebe a parte cheia (quem chama tira a pessoa dela) e `oco` recebe o contorno (quem chama deixa só sobre a pessoa).
// x, y = centro da palavra. s = segundos desde o início do texto (null = parado, assentado).
export function contorno({ cheio, oco, texto, x, y, size, vertical = true, corCheio = '#0f1013', corLinha = '#ffffff', espessura, s = null, max = 0, fonte = FONTE_TITULO }) {
  const TXT = String(texto || '').trim(); if (!TXT) return null;
  const m = medir(cheio || oco, TXT, fonte, size, max); size = m.size; const esp = espessura ?? Math.max(1.5, size * .0125);
  for (const [g, ehOco] of [[cheio, false], [oco, true]]) {
    if (!g) continue;
    g.save(); g.translate(x, y); if (vertical) g.rotate(-Math.PI / 2);
    g.font = fonte(size); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    let px = -m.w / 2; const base = size * .36;
    [...TXT].forEach((ch, i) => {
      const e = s == null ? 1 : entrada(s - i * .053, 9.5), w = g.measureText(ch).width - size * .03;
      if (e > .003) {
        g.save(); g.globalAlpha *= e; g.translate(px, base + (1 - e) * size * .5);
        if (ehOco) { g.lineWidth = esp; g.strokeStyle = corLinha; g.lineJoin = 'round'; g.strokeText(ch, 0, 0); }
        else { g.fillStyle = corCheio; g.fillText(ch, 0, 0); }
        g.restore();
      }
      px += w;
    });
    g.restore();
  }
  return vertical ? { x, y, w: size * 1.05, h: m.w } : { x, y, w: m.w, h: size * 1.05 };
}

// JANELA: faixa vertical de cor sólida entra pela lateral; as letras são furos nela e mostram a imagem por trás.
// A faixa chega primeiro e as letras assentam depois (velocidades diferentes).
export function janela(g, { W, H, texto, cor = '#e7e8ea', lado = 'esquerda', frac = .4, s = null, fonte = FONTE_TITULO, escala = 1 }) {
  const TXT = String(texto || '').trim();
  const bw = Math.round(W * frac), dir = lado === 'direita', [c, t] = rascunho('janela', W, H);
  const eB = entrada(s, 8.6), eT = entrada(s == null ? null : s - .1, 7.4);
  const dx = e => (dir ? 1 : -1) * (1 - e) * bw;
  const x0 = dir ? W - bw : 0;
  t.fillStyle = cor; t.fillRect(x0, 0, bw, H);
  let caixa = { x: x0 + bw / 2, y: H / 2, w: bw, h: H };
  if (TXT) {
    const m = medir(t, TXT, fonte, bw * .6 * escala, H * .92); const size = m.size;
    t.globalCompositeOperation = 'destination-out';
    t.save(); t.translate(x0 + bw / 2 + size * .36 + dx(eT) * .35, H / 2); t.rotate(-Math.PI / 2);
    t.font = fonte(size); t.textBaseline = 'alphabetic'; t.fillStyle = '#000';
    let px = -m.w / 2; for (const ch of TXT) { t.fillText(ch, px, 0); px += t.measureText(ch).width - size * .03; }
    t.restore(); t.globalCompositeOperation = 'source-over';
  }
  g.save(); g.drawImage(c, dx(eB), 0); g.restore();
  caixa.x += dx(eB);
  return caixa;
}
