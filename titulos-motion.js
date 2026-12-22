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
  const m = medir(cheio || oco, TXT, fonte, size, max); size = m.size; const esp = espessura ?? Math.max(1.5, size * .019);
  for (const [g, ehOco] of [[cheio, false], [oco, true]]) {
    if (!g) continue;
    g.save(); g.translate(x, y); if (vertical) g.rotate(-Math.PI / 2);
    g.font = fonte(size); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    let px = -m.w / 2; const base = size * .36;
    [...TXT].forEach((ch, i) => {
      const e = s == null ? 1 : entrada(s - i * .053, 9.5), w = g.measureText(ch).width - size * .03;
      if (e > .003) {
        g.save(); g.globalAlpha *= e;
        // Mesma projeção para os dois lados do recorte.
        const d=1-e;
        g.translate(px+w/2,base-size*.36+d*size*.36);
        g.transform(1-.045*d,0,-.09*d,1-.18*d,0,0);
        g.translate(-w/2,size*.36);
        if (ehOco) { g.shadowColor='rgba(4,5,8,.63)';g.shadowBlur=size*.018;g.shadowOffsetY=size*.009;
          g.lineWidth = esp; g.strokeStyle = corLinha; g.lineJoin = 'round'; g.strokeText(ch, 0, 0); }
        else { g.shadowColor='rgba(4,5,8,.36)';g.shadowBlur=size*.052;g.shadowOffsetY=size*.022;g.fillStyle = corCheio; g.fillText(ch, 0, 0); }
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
  // A sombra atravessa também o vão das letras vazadas.
  g.save();
  g.shadowColor='rgba(5,6,9,.31)';g.shadowBlur=W*(.012+.036*(1-eB));
  g.shadowOffsetX=(dir?-1:1)*W*(.005+.022*(1-eB));g.shadowOffsetY=W*.006;
  g.drawImage(c, dx(eB), 0); g.restore();
  caixa.x += dx(eB);
  return caixa;
}

function escurecer(cor, f) { const m = /^#?([0-9a-f]{6})$/i.exec(cor || ''); if (!m) return cor; const n = parseInt(m[1], 16);
  const c = sh => Math.round(((n >> sh) & 255) * (1 - f)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
// PLACAR (Video Studio · Placar e Palco): cada letra vira como plaqueta de placar, girando no eixo horizontal,
// com sombra enquanto gira e assentando sem quique. Uma linha; x é o centro, y a linha de base.
export function placar(g, { texto, x, y, size, fonte = FONTE_TITULO, cor = '#e7e8ea', s = null, passo = .045, max = 0, sombra = true }) {
  const TXT = String(texto || ''); if (!TXT.trim()) return null;
  const m = medir(g, TXT, fonte, size, max); size = m.size;
  g.save(); g.font = fonte(size); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  let px = x - m.w / 2;
  [...TXT].forEach((ch, i) => {
    const w = g.measureText(ch).width - size * .03, e = s == null ? 1 : entrada(s - i * passo, 8.2);
    if (e > .002 && ch.trim()) {
      const ang = (1 - e) * Math.PI / 2, k = Math.cos(ang), meio = y - size * .36;
      g.save(); g.translate(px + w / 2, meio); g.scale(1, Math.max(.02, k)); g.translate(-(px + w / 2), -meio);
      g.globalAlpha *= Math.min(1, e * 1.6);
      if (sombra) { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = size * .08; g.shadowOffsetY = size * .03; }
      // Uma lâmina de luz acompanha o eixo da dobra e apaga ao assentar.
      const giro=Math.sin(2*ang);
      const tinta=g.createLinearGradient(0,y-size*.76,0,y);
      tinta.addColorStop(0,escurecer(cor,.45*(1-k)));
      tinta.addColorStop(.18+.54*k,cor);
      tinta.addColorStop(1,escurecer(cor,.35*giro+.04));
      g.fillStyle=tinta;g.fillText(ch,px,y);   // a face que gira perde luz
      g.restore();
    }
    px += w;
  });
  g.restore();
  return { x, y: y - size * .36, w: m.w, h: size * 1.05 };
}

// LINHA VIVA (Video Studio · Linha viva): as palavras da frase entram uma a uma, desfocadas e cinza, e focam em branco;
// a linha inteira persegue o novo centro numa mola amortecida (sem tranco). x é o centro, y o meio da linha.
export function linhaViva(g, { texto, x, y, size, fonte = sz => `700 ${sz}px "Neue", "GenSans", -apple-system, sans-serif`, cor = '#f5f5f7', s = null, intervalo = .36, max = 0 }) {
  const ps = String(texto || '').split(/\s+/).filter(Boolean); if (!ps.length) return null;
  g.save(); g.font = fonte(size); let esp = g.measureText(' ').width;
  let larg = ps.map(p => g.measureText(p).width), total = larg.reduce((a, b) => a + b, 0) + esp * (ps.length - 1);
  if (max && total > max) { size *= max / total; g.font = fonte(size); esp = g.measureText(' ').width; larg = ps.map(p => g.measureText(p).width); total = larg.reduce((a, b) => a + b, 0) + esp * (ps.length - 1); }
  intervalo=Math.max(.04,intervalo);
  const n = s == null ? ps.length : Math.min(ps.length, Math.max(0, Math.floor(s / intervalo) + 1));
  const largDe = k => larg.slice(0, k).reduce((a, b) => a + b, 0) + esp * Math.max(0, k - 1);
  // Cada palavra desloca o centro continuamente, inclusive quando duas entradas se sobrepõem.
  let px=x-largDe(n)/2;
  if(s!=null) for(let j=1;j<n;j++) px+=(larg[j]+esp)*.5*(1-entrada(s-j*intervalo,12));
  // Limite contínuo para a última palavra, sem recentralização brusca.
  if(max && n) {
    const vis= s==null ? 1 : entrada(s-(n-1)*intervalo,12);
    const alcance=largDe(n)-(1-vis)*(larg[n-1]+(n>1?esp:0));
    px=Math.max(x-max/2,Math.min(x+max/2-alcance,px));
  }
  g.textBaseline = 'middle'; g.textAlign = 'left';
  for (let i = 0; i < n; i++) {
    const e = s == null ? 1 : entrada(s - i * intervalo, 11);
    g.save(); g.globalAlpha *= Math.min(1, e * 1.4);
    const c = Math.round(110 + 135 * e); g.fillStyle = e > .97 ? cor : `rgb(${c},${c},${c + 2})`;
    if (e < .97 && 'filter' in g) g.filter = `blur(${((1 - e) * size * .09).toFixed(1)}px)`;
    if(!g.shadowBlur){
      g.shadowColor='rgba(4,5,8,.56)';g.shadowBlur=size*.062;g.shadowOffsetY=size*.027;
    }
    const cx=px+larg[i]/2;
    g.translate(cx,y+(1-e)*size*.13);g.scale(.96+.04*e,.96+.04*e);
    g.fillText(ps[i],-larg[i]/2,0); g.restore();
    px += larg[i] + esp;
  }
  g.restore();
  return { x, y, w: total, h: size * 1.2 };
}
