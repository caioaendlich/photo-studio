// Letras: desenha título, apoio e legenda. Sem contorno em nenhuma hipótese; a profundidade vem da luz, no motor.
const W = 1080, H = 1920; export const suave = x => { x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 4); };
const fonte = (d, tam, fina) => `${fina ? 300 : d.peso === 750 ? 700 : d.peso} ${tam}px '${d.fonte}'`;
export function titulo(g, c, t, dur) { // t: segundos desde a entrada; devolve o quanto a palavra está acesa
  const { d, titulo: T } = c; if (!T) return 0; const sai = dur ? suave((dur - t) / .28) : 1; let ordem = 0; const luz = d.entra === 'acende' ? suave(t / .9) : 1;
  g.fillStyle = T.cor; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  for (const b of T.ls) {
    const ps = b.txt.split(' '), fino = d.fina && ps.length > 1; g.font = fonte(d, 200); const mm = g.measureText(b.txt); let x = 0; const x0 = T.cx - b.w / 2, y0 = T.y + b.y + mm.actualBoundingBoxAscent * b.sy; const letras = [...b.txt];
    let ac = ''; let palavra = 0;
    letras.forEach(l => { if (l === ' ') palavra++; const antes = g.measureText(ac).width; ac += l; const at = ordem++ * .032, k = d.entra === 'acende' ? 1 : suave((t - at) / .62); if (k <= .001 || l === ' ') return;
      g.save(); g.globalAlpha = sai * (d.entra === 'acende' ? Math.min(1, luz * 1.3) : Math.min(1, k * 1.25));
      const sobe = d.entra === 'sobe' ? (1 - k) * b.h * .42 : d.entra === 'revela' ? (1 - k) * 26 : 0;
      g.beginPath(); g.rect(0, T.y + b.y - 30, W, b.h + (d.entra === 'sobe' ? 34 : 90)); g.clip();
      g.translate(x0 + (antes + mm.actualBoundingBoxLeft) * b.sx, y0 + sobe); g.scale(b.sx, b.sy); if (fino && palavra === 0) g.font = fonte(d, 200, true); g.fillText(l, 0, 0); g.restore(); }); }
  return sai * luz;
}
export function apoio(g, c, t, dur) { const A = c.apoio; if (!A) return; const sai = dur ? suave((dur - t) / .28) : 1; g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = A.cor; g.font = `500 ${A.tam}px 'General Sans'`; A.L.forEach((l, i) => { const k = suave((t - .38 - i * .1) / .6); g.globalAlpha = k * sai; g.fillText(l, A.cx, A.y + A.tam * .95 + i * A.tam * 1.34 + (1 - k) * 16); }); g.restore(); }
export function legenda(g, txt, y, forte) { // uma linha por vez, traço reto e pesado
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; let tam = 50; g.font = `900 ${tam}px Archivo`; const w = g.measureText(txt).width; if (w > 800) { tam *= 800 / w; g.font = `900 ${tam}px Archivo`; } g.fillStyle = '#ffffff'; g.fillText(txt, W / 2, y * H); g.restore(); }
