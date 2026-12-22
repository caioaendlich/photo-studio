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
  // O WebKit arredonda a fonte. Recalcular também a largura depois do arredondamento.
  for(let ajuste=0; ajuste<4 && max>0 && w > max; ajuste++) {
    size *= max / w * (ajuste ? .98 : .999); g.font = fonte(size); w = [...texto].reduce((a, ch) => a + g.measureText(ch).width - size * .03, 0); }
  return { size, w };
}

// CONTORNO: a palavra grande passa pela pessoa; fora dela é cheia (cor `cheio`), sobre ela vira só contorno (`linha`).
// `cheio` recebe a parte cheia (quem chama tira a pessoa dela) e `oco` recebe o contorno (quem chama deixa só sobre a pessoa).
// x, y = centro da palavra. s = segundos desde o início do texto (null = parado, assentado).
export function contorno({ cheio, oco, texto, x, y, size, vertical = true, corCheio = '#0f1013', corLinha = '#ffffff', espessura, s = null, max = 0, fonte = FONTE_TITULO }) {
  const TXT = String(texto || '').trim(); if (!TXT) return null;
  const m = medir(cheio || oco, TXT, fonte, size, max); size = m.size; const esp = espessura ?? Math.max(1.5, size * .029);
  for (const [g, ehOco] of [[cheio, false], [oco, true]]) {
    if (!g) continue;
    g.save(); g.translate(x, y); if (vertical) g.rotate(-Math.PI / 2);
    g.font = fonte(size); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    let px = -m.w / 2; const base = size * .36;
    [...TXT].forEach((ch, i) => {
      const e = s == null ? 1 : entrada(s - i * Math.min(.049,.34/TXT.length), 12), w = g.measureText(ch).width - size * .03;
      if (e > .003) {
        g.save(); g.globalAlpha *= e;
        // Mesma projeção para os dois lados do recorte.
        const d=1-e;
        g.translate(px+w/2,base-size*.36+d*size*.36);
        g.transform(1-.045*d,0,-.09*d,1-.18*d,0,0);
        g.translate(-w/2,size*.36);
        if (ehOco) { g.shadowColor='rgba(4,5,8,.63)';g.shadowBlur=size*.018;g.shadowOffsetY=size*.009;
          // Filete de contato sob a luz, para manter o desenho sobre cabelo claro.
          g.lineJoin='round'; g.lineWidth=esp*1.65;
          g.strokeStyle='rgba(8,9,12,.54)'; g.strokeText(ch,0,0);
          g.shadowColor='transparent'; g.lineWidth=esp; g.strokeStyle=corLinha; g.strokeText(ch,0,0); }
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
  // Painel acetinado. A luz se desloca com o plano e termina junto à borda interna.
  t.fillStyle=cor; t.fillRect(x0,0,bw,H);
  t.save(); t.globalCompositeOperation='source-atop';
  const a=dir?W:0, sinal=dir?-1:1;
  const faixa=t.createLinearGradient(a,0,a+sinal*bw,H*.16);
  const pico=.14+.61*eB;
  faixa.addColorStop(0,'rgba(0,0,0,.21)');
  faixa.addColorStop(pico-.13,'rgba(0,0,0,.04)');
  faixa.addColorStop(pico,'rgba(255,255,255,'+(.055+.2*(1-eT))+')');
  faixa.addColorStop(1,'rgba(0,0,0,.18)');
  t.fillStyle=faixa;t.fillRect(x0,0,bw,H);
  const borda=t.createLinearGradient(a,0,a+sinal*bw,0);
  borda.addColorStop(0,'transparent');borda.addColorStop(.965,'transparent');
  borda.addColorStop(.992,'rgba(255,255,255,.12)');borda.addColorStop(1,'rgba(255,255,255,.42)');
  t.fillStyle=borda;t.fillRect(x0,0,bw,H);t.restore();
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
    const w = g.measureText(ch).width - size * .03, e = s == null ? 1 : entrada(s - i * Math.min(passo,.42/TXT.length), 11.8);
    if (e > .002 && ch.trim()) {
      const ang=(1-e)*Math.PI/2, k=Math.cos(ang), z=Math.sin(ang);
      g.save();
      g.globalAlpha*=Math.min(1,e*2.1);
      if(sombra){
        g.shadowColor='rgba(5,6,9,.46)';g.shadowBlur=size*(.052+.1*z);
        g.shadowOffsetY=size*(.024+.072*z);g.shadowOffsetX=-size*.022*z;
      }
      if(z<.025) {
        g.fillStyle=cor;g.fillText(ch,px,y);
      } else {
        // Projetar a letra num plano inclinado, em faixas contíguas.
        // A sombra é aplicada uma única vez à silhueta recomposta.
        const L=Math.ceil(size*2), A=Math.ceil(size*1.8);
        const [face,fg]=rascunho('placarFace',L,A), [obj,og]=rascunho('placarGiro',L,A);
        fg.font=g.font;fg.textBaseline='alphabetic';fg.textAlign='left';
        const centro=A*.5, base=centro+size*.36;
        const tinta=fg.createLinearGradient(0,base-size,0,base+size*.2);
        const reflexo=.18+.58*k;
        tinta.addColorStop(0,escurecer(cor,.55*z));
        tinta.addColorStop(reflexo-.12,escurecer(cor,.22*z));
        tinta.addColorStop(reflexo,cor);
        tinta.addColorStop(1,escurecer(cor,.52*z));
        fg.fillStyle=tinta;fg.fillText(ch,(L-w)/2,base);
        const passoY=Math.max(1,Math.round(size/42));
        const proj=h=>1/(1+(h-centro)*z/(size*3.8));
        const altura=h=>Math.round(centro+(h-centro)*k*proj(h));
        for(let h=0;h<A;h+=passoY){
          const fim=Math.min(A,h+passoY),top=altura(h),d=altura(fim)-top;
          if(d<=0)continue;
          const larg=L*proj((h+fim)*.5);
          og.drawImage(face,0,h,L,fim-h,(L-larg)/2,top,larg,d);
        }
        g.drawImage(obj,px+(w-L)/2,y-base);
      }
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
  // O WebKit arredonda a fonte. Recalcular também a largura depois do arredondamento.
  for(let ajuste=0; ajuste<4 && max>0 && total > max; ajuste++) {
    size *= max / total * (ajuste ? .98 : .999); g.font = fonte(size); esp = g.measureText(' ').width; larg = ps.map(p => g.measureText(p).width); total = larg.reduce((a, b) => a + b, 0) + esp * (ps.length - 1); }
  intervalo=Math.max(.04,intervalo);
  const n = s == null ? ps.length : Math.min(ps.length, Math.max(0, Math.floor(s / intervalo) + 1));

  // Abrir o espaço antes do ataque da sílaba. Cada palavra ocupa seu espaço final.
  let px=x-total/2;
  if(s!=null) for(let j=1;j<ps.length;j++){
    const antecipar=Math.min(.16,intervalo*.66);
    px+=(larg[j]+esp)*.5*(1-entrada(s-j*intervalo+antecipar,18));
  }
  if(max){
    g.beginPath();g.rect(x-max/2-size*.02,y-size,max+size*.04,2*size);g.clip();
  }
  g.textBaseline = 'middle'; g.textAlign = 'left';
  for (let i = 0; i < n; i++) {
    const e = s == null ? 1 : entrada(s - i * intervalo, 11);
    g.save(); g.globalAlpha *= Math.min(1, e * 1.4);
    g.fillStyle = escurecer(cor,.28*(1-e));
    const fora=(1-e)*(1-e);
    if(fora>.002 && 'filter' in g) g.filter='blur('+(fora*size*.11).toFixed(1)+'px)';
    if(!g.shadowBlur){
      g.shadowColor='rgba(4,5,8,.56)';g.shadowBlur=size*.062;g.shadowOffsetY=size*.027;
    }
    const cx=px+larg[i]/2;
    g.translate(cx,y+fora*size*.23);
    const escala=1-.14*fora;
    g.scale(escala,escala);
    if(fora>.002 && !('filter' in g)){
      // Safari sem filtro no canvas. O desfoque acompanha a ascensão da palavra.
      g.save();g.globalAlpha*=.16;g.shadowColor='transparent';
      for(const dy of [-.045,.045])g.fillText(ps[i],-larg[i]/2,dy*size*fora);
      g.restore();
    }
    g.fillText(ps[i],-larg[i]/2,0); g.restore();
    px += larg[i] + esp;
  }
  g.restore();
  return { x, y, w: total, h: size * 1.2 };
}
