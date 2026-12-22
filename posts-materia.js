// Matéria e luz dos estilos de palavra (Caio 20/12/2026 22:43: "todos os efeitos hoje são feios… blocos do Paint").
// Segue o Norte de 18/12 (GOSTO_DR_CAIO.md): todo elemento projetado na imagem tem volume com luz direcional, sombra de
// contato, sombra projetada e reflexo do entorno, respeitando a luz da cena. E segue a linha Editorial do Codex (20/12):
// traço fino no lugar do traço grosso, material no lugar de tinta chapada, branco de papel no lugar do branco puro.
// Tudo aqui lê a imagem que está embaixo (env.cena): o desenho deixa de ser um adesivo por cima da foto.
// Canvas 2D puro, sem ctx.filter: roda igual no Mac e no iPhone.
export const PAPEL = '#edf0f2';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const POOL = new Map();
export function tela(k, w, h) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  let c = POOL.get(k); if (!c || c.width !== w || c.height !== h) { c = document.createElement('canvas'); c.width = w; c.height = h; POOL.set(k, c); }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = g.shadowOffsetY = 0; g.clearRect(0, 0, w, h);
  return [c, g];
}

// De onde vem a luz da cena: o lado mais claro da imagem, puxado para cima (a luz quase sempre vem do alto).
// x, y apontam PARA a luz; as sombras caem no sentido contrário. amb = claridade média (0 a 1).
export function luzDaCena(cena, W, H, video = false) {
  const padrao = { x: -.42, y: -.91, amb: .5 }; if (!cena) return padrao;
  try {
    const [t, g] = tela('luz', 24, 42); g.drawImage(cena, 0, 0, 24, 42); const d = g.getImageData(0, 0, 24, 42).data;
    let sx = 0, sy = 0, sw = 0, m = 0;
    for (let y = 0; y < 42; y++) for (let x = 0; x < 24; x++) { const i = (y * 24 + x) * 4, L = (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255, w = L * L; sx += (x / 23 - .5) * w; sy += (y / 41 - .5) * w; sw += w; m += L; }
    let dx = sw ? sx / sw : 0, dy = sw ? sy / sw : 0; const n = Math.hypot(dx, dy);
    if (video) { dx /= n + .095; dy /= n + .095; } else if (n > .012) { dx /= n; dy /= n; } else { dx = padrao.x; dy = padrao.y; }
    dx = dx * .55; dy = dy * .35 - .65; const k = Math.hypot(dx, dy) || 1;
    return { x: dx / k, y: dy / k, amb: m / (24 * 42), pixels: video ? d : null };
  } catch (e) { return padrao; }
}

// Cópia desfocada da cena (reduz e amplia duas vezes: rápido, sem ctx.filter). k maior = mais desfoque.
export function desfocada(cena, W, H, k = 10, chave = 'df') {
  const [a, ag] = tela(chave + 'a', W / k, H / k); ag.imageSmoothingEnabled = true; ag.imageSmoothingQuality = 'high'; ag.drawImage(cena, 0, 0, a.width, a.height);
  const [b, bg] = tela(chave + 'b', a.width / 2, a.height / 2); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high'; bg.drawImage(a, 0, 0, b.width, b.height);
  ag.clearRect(0, 0, a.width, a.height); ag.drawImage(b, 0, 0, a.width, a.height); return a;
}

// Tinta com volume: sombra projetada larga e leve + sombra de contato justa, as duas no sentido contrário ao da luz.
// desenhar(g) pinta a forma (texto, traço) com o fillStyle/strokeStyle já postos. altura = quão longe da superfície.
export function comVolume(g, S, luz, desenhar, { cor = PAPEL, altura = 1, forca = 1 } = {}) {
  const ox = -luz.x, oy = -luz.y;
  g.save(); g.fillStyle = cor; g.strokeStyle = cor;
  g.shadowColor = `rgba(6,8,14,${.26 * forca})`; g.shadowBlur = 16 * S * altura; g.shadowOffsetX = ox * 8 * S * altura; g.shadowOffsetY = oy * 8 * S * altura + 3 * S * altura; desenhar(g);
  g.shadowColor = `rgba(6,8,14,${.40 * forca})`; g.shadowBlur = 2.2 * S; g.shadowOffsetX = ox * 1.1 * S; g.shadowOffsetY = oy * 1.1 * S + .8 * S; desenhar(g);
  g.restore();
}

// Fio de vidro: traço fino com sombra de contato e um brilho que fica do lado da luz (e um rebatido fraco do lado oposto).
// tracar(g) faz beginPath + o caminho; cx, cy = centro em torno do qual o brilho se distribui.
export function fioDeVidro(g, S, luz, tracar, { cx, cy, lw = 1.5, alfa = 1, sombra = true } = {}) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (sombra) { g.shadowColor = 'rgba(6,8,14,.34)'; g.shadowBlur = 5 * S; g.shadowOffsetX = -luz.x * 3 * S; g.shadowOffsetY = -luz.y * 3 * S + 1.5 * S; }
  g.strokeStyle = `rgba(214,221,228,${.42 * alfa})`; g.lineWidth = lw * S; tracar(g); g.stroke();
  g.shadowColor = 'transparent';
  let gr = null;
  try { gr = g.createConicGradient(Math.atan2(luz.y, luz.x), cx, cy); const p = [[0, .98], [.05, .62], [.16, .06], [.42, .04], [.5, .26], [.58, .04], [.84, .06], [.95, .62], [1, .98]]; for (const [u, a] of p) gr.addColorStop(u, `rgba(255,255,255,${a * alfa})`); } catch (e) { gr = `rgba(255,255,255,${.5 * alfa})`; }
  g.strokeStyle = gr; g.lineWidth = lw * S; tracar(g); g.stroke();
  g.restore();
}

// Vidro sobre uma área (máscara m = { canvas, alfa } no tamanho do quadro): a cena por baixo cresce de leve (refração),
// a borda vira um fio que brilha do lado da luz, ganha espessura (crescente claro de um lado, escuro do outro) e
// projeta uma sombra suave no que está em volta. e = 0..1 (entrada).
export function vidroNaArea(g, cena, m, W, H, S, luz, e, c0) {
  if (e <= 0) return; const ox = -luz.x, oy = -luz.y;
  { const [t, tg] = tela('va-s', W, H); tg.shadowColor = 'rgba(5,7,12,.55)'; tg.shadowBlur = 20 * S; tg.shadowOffsetX = ox * 10 * S; tg.shadowOffsetY = oy * 10 * S + 7 * S; tg.drawImage(m.canvas, 0, 0);
    tg.shadowColor = 'transparent'; tg.globalCompositeOperation = 'destination-out'; tg.drawImage(m.canvas, 0, 0); g.save(); g.globalAlpha = .5 * e; g.drawImage(t, 0, 0); g.restore(); }
  if (cena) { const [r, rg] = tela('va-r', W, H), k = 1 + .04 * e;
    rg.translate(c0.x, c0.y); rg.scale(k, k); rg.translate(-c0.x, -c0.y); rg.drawImage(cena, 0, 0); rg.setTransform(1, 0, 0, 1, 0, 0);
    rg.fillStyle = 'rgba(255,255,255,.045)'; rg.fillRect(0, 0, W, H);
    rg.globalCompositeOperation = 'destination-in'; rg.drawImage(m.canvas, 0, 0); g.save(); g.globalAlpha = e; g.drawImage(r, 0, 0); g.restore(); }
  // espessura do vidro: crescente claro do lado da luz, escuro do lado oposto
  for (const [sinal, cor, a] of [[1, '255,255,255', .20], [-1, '8,10,16', .13]]) {
    const [t, tg] = tela('va-c', W, H); tg.drawImage(m.canvas, 0, 0); tg.globalCompositeOperation = 'destination-out'; tg.shadowColor = '#000'; tg.shadowBlur = 5 * S;
    tg.drawImage(m.canvas, -sinal * luz.x * 7 * S, -sinal * luz.y * 7 * S); tg.shadowColor = 'transparent';
    tg.globalCompositeOperation = 'source-in'; tg.fillStyle = `rgba(${cor},${a})`; tg.fillRect(0, 0, W, H); g.save(); g.globalAlpha = e; g.drawImage(t, 0, 0); g.restore(); }
  // fio da borda, mais aceso do lado da luz
  { const [t, tg] = tela('va-f', W, H), lw = 1.3 * S; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-.7, -.7], [.7, .7], [-.7, .7], [.7, -.7]]) tg.drawImage(m.canvas, dx * lw, dy * lw);
    tg.globalCompositeOperation = 'destination-out'; tg.drawImage(m.canvas, 0, 0);
    const R = Math.max(W, H) * .5, gr = tg.createLinearGradient(c0.x - luz.x * R * .5, c0.y - luz.y * R * .5, c0.x + luz.x * R * .5, c0.y + luz.y * R * .5);
    gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(.55, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(255,255,255,.95)');
    tg.globalCompositeOperation = 'source-in'; tg.fillStyle = gr; tg.fillRect(0, 0, W, H); g.save(); g.globalAlpha = e; g.drawImage(t, 0, 0); g.restore(); }
}

// Luz no objeto: o entorno perde foco e escurece pouco, mais longe do objeto do que perto (como luz que cai com a
// distância, não um véu chapado); o objeto fica intacto, ganha um filete de luz do lado iluminado e sombra de contato.
export function luzNoObjeto(g, cena, m, W, H, S, luz, e, c0, R) {
  if (e <= 0) return; const ox = -luz.x, oy = -luz.y;
  const [t, tg] = tela('lo-f', W, H);
  if (cena) { tg.globalAlpha = .85; tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high'; tg.drawImage(desfocada(cena, W, H, 12, 'lo'), 0, 0, W, H); tg.globalAlpha = 1; }
  const far = Math.hypot(Math.max(c0.x, W - c0.x), Math.max(c0.y, H - c0.y)), gr = tg.createRadialGradient(c0.x, c0.y, R * .7, c0.x, c0.y, far);
  gr.addColorStop(0, 'rgba(9,11,17,.05)'); gr.addColorStop(.3, 'rgba(9,11,17,.2)'); gr.addColorStop(.7, 'rgba(9,11,17,.34)'); gr.addColorStop(1, 'rgba(9,11,17,.46)');
  tg.fillStyle = gr; tg.fillRect(0, 0, W, H);
  // abre o objeto com uma transição larga: a poça de luz em volta dele
  tg.globalCompositeOperation = 'destination-out'; tg.shadowColor = '#000'; tg.shadowBlur = 46 * S; tg.drawImage(m.canvas, 0, 0); tg.shadowBlur = 10 * S; tg.drawImage(m.canvas, 0, 0); tg.shadowColor = 'transparent'; tg.drawImage(m.canvas, 0, 0);
  g.save(); g.globalAlpha = e; g.drawImage(t, 0, 0); g.restore();
  { const [s, sg] = tela('lo-s', W, H); sg.shadowColor = 'rgba(5,7,12,.6)'; sg.shadowBlur = 14 * S; sg.shadowOffsetX = ox * 7 * S; sg.shadowOffsetY = oy * 7 * S + 5 * S; sg.drawImage(m.canvas, 0, 0);
    sg.shadowColor = 'transparent'; sg.globalCompositeOperation = 'destination-out'; sg.drawImage(m.canvas, 0, 0); g.save(); g.globalAlpha = .42 * e; g.drawImage(s, 0, 0); g.restore(); }
  { const [s, sg] = tela('lo-c', W, H); sg.drawImage(m.canvas, 0, 0); sg.globalCompositeOperation = 'destination-out'; sg.shadowColor = '#000'; sg.shadowBlur = 4 * S; sg.drawImage(m.canvas, -luz.x * 5 * S, -luz.y * 5 * S); sg.shadowColor = 'transparent';
    sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgba(255,255,255,.3)'; sg.fillRect(0, 0, W, H); g.save(); g.globalAlpha = e; g.drawImage(s, 0, 0); g.restore(); }
}

// Vidro fumê numa faixa (aba lateral, base da cordinha): a cena por baixo perde foco e escurece em degradê contínuo.
// alfaEm(u) dá a força (0..1) ao longo da faixa, u = 0 no lado cheio e 1 onde ela some. vertical = faixa de baixo para cima.
export function vidroFume(g, cena, W, H, { x = 0, y = 0, w = W, h = H, vertical = false, inverso = false, escuro = .58, alfaEm = u => (.5 + .5 * Math.cos(Math.PI * u)) ** 1.5 } = {}) {
  const [t, tg] = tela('vf', W, H);
  if (cena) { tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high'; tg.drawImage(desfocada(cena, W, H, 14, 'vf'), 0, 0, W, H); tg.fillStyle = `rgba(9,11,16,${escuro})`; tg.fillRect(0, 0, W, H); }
  else { tg.fillStyle = `rgba(9,11,16,${Math.min(.9, escuro + .25)})`; tg.fillRect(0, 0, W, H); }
  const a = vertical ? [0, inverso ? y : y + h, 0, inverso ? y + h : y] : [inverso ? x + w : x, 0, inverso ? x : x + w, 0], gr = tg.createLinearGradient(...a);
  for (let i = 0; i <= 14; i++) { const u = i / 14; gr.addColorStop(u, `rgba(0,0,0,${clamp(alfaEm(u), 0, 1)})`); }
  tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = gr; tg.fillRect(0, 0, W, H);
  tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = '#000'; tg.beginPath(); tg.rect(x, y, w, h); tg.fill();
  g.drawImage(t, 0, 0);
}

// Haste e conta do mesmo vidro (Caio 20/12/2026 22:53: "a textura da bolinha ficou diferente da textura da linha").
// As duas têm o mesmo corpo translúcido, o mesmo brilho do lado da luz e a mesma sombra; a haste perde força em gradação.
const VIDRO = '226,232,238';
export function hasteDeVidro(g, S, luz, x, y0, y1, { lw = 3.2, some = .2 } = {}) {
  const w = lw * S, lado = luz.x >= 0 ? 1 : -1, grad = (cor, a0, a1, a2) => { const r = g.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, `rgba(${cor},${a0})`); r.addColorStop(.4, `rgba(${cor},${a1})`); r.addColorStop(1, `rgba(${cor},${a2})`); return r; };
  g.save(); g.lineCap = 'butt';
  g.shadowColor = 'rgba(6,8,14,.36)'; g.shadowBlur = 5 * S; g.shadowOffsetX = -luz.x * 3 * S; g.shadowOffsetY = 1.5 * S;
  g.strokeStyle = grad(VIDRO, .64, .46, some); g.lineWidth = w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.shadowColor = 'transparent';
  g.strokeStyle = grad('255,255,255', .96, .6, some * .9); g.lineWidth = w * .32; g.beginPath(); g.moveTo(x + lado * w * .2, y0); g.lineTo(x + lado * w * .2, y1); g.stroke();
  g.strokeStyle = grad('8,10,16', .26, .16, .04); g.lineWidth = w * .22; g.beginPath(); g.moveTo(x - lado * w * .39, y0); g.lineTo(x - lado * w * .39, y1); g.stroke();
  g.restore();
}
export function contaDeVidro(g, S, luz, x, y, r) {
  g.save();
  g.shadowColor = 'rgba(6,8,14,.4)'; g.shadowBlur = 6 * S; g.shadowOffsetX = -luz.x * 3 * S; g.shadowOffsetY = -luz.y * 3 * S + 1.5 * S;
  g.fillStyle = `rgba(${VIDRO},.64)`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.shadowColor = 'transparent';
  let gr = g.createRadialGradient(x - luz.x * r * .1, y - luz.y * r * .1, r * .35, x, y, r); gr.addColorStop(0, 'rgba(8,10,16,0)'); gr.addColorStop(1, 'rgba(8,10,16,.26)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  gr = g.createRadialGradient(x + luz.x * r * .42, y + luz.y * r * .42, 0, x + luz.x * r * .42, y + luz.y * r * .42, r * .8); gr.addColorStop(0, 'rgba(255,255,255,.98)'); gr.addColorStop(.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.restore();
}

// Aro de vidro: o mesmo vidro da haste, num traço curvo fino (Caio 20/12/2026 23:01: "eu gosto do disco ser um anel, fininho").
// tracar(g, dy) faz beginPath + o caminho deslocado dy na vertical. Corpo translúcido, brilho em cima (a luz vem do alto,
// mais forte do lado da luz) e um filete escuro embaixo, que é o que dá a leitura de tubo e não de risco.
export function aroDeVidro(g, S, luz, tracar, { cx, cy, lw = 4, alfa = 1, sombra = true } = {}) {
  const w = lw * S; g.save(); g.lineCap = 'butt';
  if (sombra) { g.shadowColor = 'rgba(6,8,14,.4)'; g.shadowBlur = 6 * S; g.shadowOffsetX = -luz.x * 3 * S; g.shadowOffsetY = -luz.y * 3 * S + 2 * S; }
  g.strokeStyle = `rgba(${VIDRO},${.64 * alfa})`; g.lineWidth = w; tracar(g, 0); g.stroke(); g.shadowColor = 'transparent';
  g.strokeStyle = `rgba(8,10,16,${.24 * alfa})`; g.lineWidth = w * .22; tracar(g, w * .39); g.stroke();
  let gr; try { gr = g.createConicGradient(Math.atan2(luz.y, luz.x), cx, cy); for (const [u, a] of [[0, .98], [.12, .8], [.3, .5], [.5, .42], [.7, .5], [.88, .8], [1, .98]]) gr.addColorStop(u, `rgba(255,255,255,${a * alfa})`); } catch (e) { gr = `rgba(255,255,255,${.7 * alfa})`; }
  g.strokeStyle = gr; g.lineWidth = w * .32; tracar(g, -w * .2); g.stroke();
  g.restore();
}

// ---- Palavra atrás da pessoa e peças chapadas (Caio 21/12/2026 00:44: etapa Palavra) ----
// Palavra que passa atrás da pessoa: deixa de ser tinta lisa colada na parede. Recebe a luz da cena (mais clara do lado da
// luz, mais escura do lado oposto) e recebe a sombra que o corpo projeta nela, que é o que diz ao olho que ela está atrás.
// g = tela só com a palavra, antes de recortar a pessoa.
export function integrarAtras(g, pessoa, W, H, S, luz) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  const R = Math.hypot(W, H) / 2, gr = g.createLinearGradient(W / 2 + luz.x * R, H / 2 + luz.y * R, W / 2 - luz.x * R, H / 2 - luz.y * R);
  gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(.45, 'rgba(10,12,18,0)'); gr.addColorStop(1, 'rgba(10,12,18,.24)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (pessoa) { const [t, tg] = tela('ia-s', W, H); tg.shadowColor = 'rgba(6,8,14,.95)'; tg.shadowBlur = 38 * S; tg.shadowOffsetX = -luz.x * 30 * S; tg.shadowOffsetY = -luz.y * 12 * S + 12 * S; tg.drawImage(pessoa.canvas, 0, 0);
    g.globalAlpha = .55; g.drawImage(t, 0, 0); }
  g.restore();
}
// Relevo de uma peça com recortes (a Janela): a luz da cena acende a face, e a espessura projeta sombra para fora da
// borda e para dentro dos recortes, de modo que a foto pareça estar atrás da peça, e não a peça pintada sobre a foto.
export function relevo(g, W, H, S, luz, { dist = 7, blur = 16, alfa = .5 } = {}) {
  const [c, cg] = tela('rl-c', W, H); cg.drawImage(g.canvas, 0, 0);
  g.save(); g.globalCompositeOperation = 'source-atop'; const R = Math.hypot(W, H) / 2, gr = g.createLinearGradient(W / 2 + luz.x * R, H / 2 + luz.y * R, W / 2 - luz.x * R, H / 2 - luz.y * R);
  gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(.5, 'rgba(10,12,18,0)'); gr.addColorStop(1, 'rgba(10,12,18,.16)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
  const [t, tg] = tela('rl-s', W, H); tg.shadowColor = `rgba(6,8,14,${alfa})`; tg.shadowBlur = blur * S; tg.shadowOffsetX = -luz.x * dist * S; tg.shadowOffsetY = -luz.y * dist * S + dist * .5 * S; tg.drawImage(c, 0, 0);
  tg.shadowColor = `rgba(6,8,14,${alfa * .9})`; tg.shadowBlur = 2.5 * S; tg.shadowOffsetX = -luz.x * 1.6 * S; tg.shadowOffsetY = -luz.y * 1.6 * S + .8 * S; tg.drawImage(c, 0, 0);
  tg.shadowColor = 'transparent'; tg.globalCompositeOperation = 'destination-out'; tg.drawImage(c, 0, 0);
  g.drawImage(t, 0, 0);
}
// Palavra de vidro: no lugar da cópia branca meio transparente, a letra mostra a cena desfocada e mais clara por dentro,
// com um fio de luz na borda. desenhar(g) pinta o texto (fillText) com a fonte já posta.
export function palavraDeVidro(g, cena, W, H, S, luz, desenhar, tracar) {
  const [t, tg] = tela('pv', W, H); tg.fillStyle = '#fff'; desenhar(tg);
  tg.globalCompositeOperation = 'source-in';
  if (cena) { tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high'; tg.drawImage(desfocada(cena, W, H, 7, 'pv'), 0, 0, W, H); }
  tg.globalCompositeOperation = 'source-atop'; const R = Math.hypot(W, H) / 2, gr = tg.createLinearGradient(W / 2 + luz.x * R, H / 2 + luz.y * R, W / 2 - luz.x * R, H / 2 - luz.y * R);
  gr.addColorStop(0, 'rgba(244,247,250,.62)'); gr.addColorStop(1, 'rgba(226,232,238,.34)'); tg.fillStyle = gr; tg.fillRect(0, 0, W, H);
  g.save(); g.shadowColor = 'rgba(6,8,14,.32)'; g.shadowBlur = 12 * S; g.shadowOffsetX = -luz.x * 5 * S; g.shadowOffsetY = -luz.y * 5 * S + 3 * S; g.drawImage(t, 0, 0); g.restore();
  if (tracar) { g.save(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2 * S; g.lineJoin = 'round'; tracar(g); g.restore(); }
}

// ---- Constituição nova de três famílias de palavra (Caio 20/12 22:53: "repensar toda a constituição do efeito") ----
// Letra sólida: a palavra grande atrás da pessoa deixa de ser tinta na parede e vira letra-caixa, com espessura (a lateral
// aparece do lado oposto ao da luz) e sombra projetada na parede. face = tela com a palavra já pintada na cor final.
export function solido(g, face, W, H, S, luz, { prof = 9 } = {}) {
  let ox = -luz.x, oy = -luz.y * .55 + .45; const n0 = Math.hypot(ox, oy) || 1; ox /= n0; oy /= n0;
  const lado = (k, cor) => { const [t, tg] = tela(k, W, H); tg.drawImage(face, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = cor; tg.fillRect(0, 0, W, H); return t; };
  const esc = lado('so-e', 'rgb(84,92,104)'), cla = lado('so-c', 'rgb(150,158,170)'), n = Math.max(2, Math.round(prof * S));
  g.save(); g.shadowColor = 'rgba(6,8,14,.46)'; g.shadowBlur = 30 * S; g.shadowOffsetX = ox * (prof * 2 + 10) * S; g.shadowOffsetY = oy * (prof * 2 + 10) * S; g.drawImage(esc, ox * n, oy * n); g.restore();
  for (let i = n; i >= 1; i--) g.drawImage(i > n * .45 ? esc : cla, ox * i, oy * i);
  g.drawImage(face, 0, 0);
}
// Entalhe: a palavra repetida deixa de ser tinta meio transparente por cima da foto e passa a ser um baixo-relevo na
// própria superfície (parede, roupa, mesa): borda em sombra do lado da luz, borda acesa do lado oposto, fundo um nada mais
// escuro. A textura da foto continua aparecendo dentro da letra. m = tela com as palavras em branco opaco.
export function entalhe(g, m, W, H, S, luz, { w = 2.4, forca = 1 } = {}) {
  const dx = luz.x * w * S, dy = luz.y * w * S;
  const banda = (k, sx, sy, cor) => { const [t, tg] = tela(k, W, H); tg.drawImage(m, 0, 0); tg.globalCompositeOperation = 'destination-out'; tg.drawImage(m, sx, sy); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = cor; tg.fillRect(0, 0, W, H); g.drawImage(t, 0, 0); };
  { const [t, tg] = tela('en-f', W, H); tg.drawImage(m, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = `rgba(10,12,18,${.13 * forca})`; tg.fillRect(0, 0, W, H); g.drawImage(t, 0, 0); }
  banda('en-s', -dx, -dy, `rgba(8,10,16,${.5 * forca})`); banda('en-l', dx, dy, `rgba(255,255,255,${.6 * forca})`);
}
// Vidro leitoso com recortes (a Janela): o painel deixa de ser um bloco cinza chapado. É uma lâmina de vidro fosco claro:
// a foto continua existindo atrás dela, desfocada e clareada, e as letras são o vidro limpo, onde a foto aparece nítida.
// m = tela com o painel opaco e as letras vazadas.
export function vidroLeitoso(g, cena, m, W, H, S, luz, { cor = '#eef1f4', leite = .56 } = {}) {
  const [t, tg] = tela('vl', W, H); tg.drawImage(m, 0, 0); tg.globalCompositeOperation = 'source-in';
  if (cena) { tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high'; tg.drawImage(desfocada(cena, W, H, 12, 'vl'), 0, 0, W, H); tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = leite; }
  tg.fillStyle = cor; tg.fillRect(0, 0, W, H); tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-atop';
  const R = Math.hypot(W, H) / 2, gr = tg.createLinearGradient(W / 2 + luz.x * R, H / 2 + luz.y * R, W / 2 - luz.x * R, H / 2 - luz.y * R);
  gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(10,12,18,.12)'); tg.fillStyle = gr; tg.fillRect(0, 0, W, H);
  // espessura: sombra para fora da borda e para dentro das letras
  const [s2, sg] = tela('vl-s', W, H); sg.shadowColor = 'rgba(6,8,14,.5)'; sg.shadowBlur = 18 * S; sg.shadowOffsetX = -luz.x * 8 * S; sg.shadowOffsetY = -luz.y * 8 * S + 4 * S; sg.drawImage(m, 0, 0);
  sg.shadowColor = 'rgba(6,8,14,.5)'; sg.shadowBlur = 2.5 * S; sg.shadowOffsetX = -luz.x * 1.8 * S; sg.shadowOffsetY = -luz.y * 1.8 * S + .8 * S; sg.drawImage(m, 0, 0);
  sg.shadowColor = 'transparent'; sg.globalCompositeOperation = 'destination-out'; sg.drawImage(m, 0, 0);
  g.drawImage(s2, 0, 0); g.drawImage(t, 0, 0);
  // fio de luz na aresta do vidro (borda do painel e das letras), do lado da luz
  const [e, eg] = tela('vl-e', W, H); eg.drawImage(m, 0, 0); eg.globalCompositeOperation = 'destination-out'; eg.drawImage(m, -luz.x * 1.6 * S, -luz.y * 1.6 * S);
  eg.globalCompositeOperation = 'source-in'; eg.fillStyle = 'rgba(255,255,255,.85)'; eg.fillRect(0, 0, W, H); g.drawImage(e, 0, 0);
}

// Sombras de luz para uma camada já pintada (texto comum, Placar, Linha viva): sombra projetada larga e sombra de contato
// justa, as duas no sentido contrário ao da luz da cena, e a face por cima uma vez só. face = tela com a camada.
export function sombrasDeLuz(g, face, W, H, S, luz, { altura = 1, forca = 1 } = {}) {
  const far = 3 * W, ox = -luz.x, oy = -luz.y;
  g.save();
  g.shadowColor = `rgba(6,8,14,${.3 * forca})`; g.shadowBlur = 18 * S * altura; g.shadowOffsetX = far + ox * 9 * S * altura; g.shadowOffsetY = oy * 9 * S * altura + 4 * S * altura; g.drawImage(face, -far, 0);
  g.shadowColor = `rgba(6,8,14,${.42 * forca})`; g.shadowBlur = 2.4 * S; g.shadowOffsetX = far + ox * 1.2 * S; g.shadowOffsetY = oy * 1.2 * S + .9 * S; g.drawImage(face, -far, 0);
  g.restore(); g.drawImage(face, 0, 0);
}
// Texto comum com a luz da cena (Composições e texto livre): recebe a luz, a sombra de quem está na frente dele, e
// projeta sombra na direção certa. g = tela só com o texto; frente = máscara de quem passa na frente (ou null).
export function materiaDoTexto(g, cena, frente, W, H, S, cor = '#ffffff') {
  const luz = luzDaCena(cena, W, H); if (frente) integrarAtras(g, frente, W, H, S, luz);
  // Filete fino no lado iluminado, oposto à sombra projetada.
  const [b, bg] = tela('mt-borda', W, H);
  bg.drawImage(g.canvas, 0, 0);
  bg.globalCompositeOperation = 'destination-out';
  bg.drawImage(g.canvas, -luz.x * S * 1.5, -luz.y * S * 1.5);
  bg.globalCompositeOperation = 'source-in';
  bg.fillStyle = 'rgba(255,255,255,.24)'; bg.fillRect(0,0,W,H);
  bg.globalCompositeOperation = 'source-over';
  g.save(); g.globalCompositeOperation='source-atop'; g.drawImage(b,0,0); g.restore();
  const [f, fg] = tela('mt-f', W, H); fg.drawImage(g.canvas, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.restore();
  // tinta escura pede sombra bem mais leve que tinta clara: senão a letra parece borrada
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(String(cor)), lum = m ? (.299 * parseInt(m[1], 16) + .587 * parseInt(m[2], 16) + .114 * parseInt(m[3], 16)) / 255 : 1;
  sombrasDeLuz(g, f, W, H, S, luz, { altura: frente ? .7 : 1, forca: .4 + .6 * lum });
}

// ---- Etapa Palavra, lote 3 (Caio 21/12/2026 01:38: "olhe a foto, a luz e o que passa na frente de quê, e repense o que
// cada efeito é"): Contorno no objeto, Texto em profundidade e Palavra que recorta o foco ----

// Lugar da palavra lido na foto. Procura o maior tamanho em que a palavra fica com a fração visível pedida (alvo), com as
// duas pontas legíveis e sem passar pela cabeça, deitada ou em pé. m = máscara de quem fica na frente ({ alfa }).
// prop = comprimento ÷ altura da palavra; cortes = onde cada letra começa e acaba (0 a 1); cena = a arte, para exigir que a
// parte visível caia sobre um fundo de um tom só (parede) e não sobre mesa, cadeira e parede misturadas.
// Devolve { x, y, longo, curto, vertical, vis } ou null.
export function lugarDaPalavra(m, W, H, { prop = 4, letras = 6, cortes = null, cena = null, alvo = [.6, .9], ideal = .78, cabeca = null, orient = ['h', 'v'], seguro = null, pontas = .45, ocultas = 1, preferH = 1.5, uniforme = .15, uniformeCorpo = 9, pesoCorpo = 0, pesoCruzes = 0 } = {}) {
  if (!m) return null;
  const GW = 54, GH = Math.max(8, Math.round(GW * H / W)), cx = W / GW, cy = H / GH, N = GW + 1, novo = () => new Float32Array(N * (GH + 1));
  const I = novo(), IL = novo(), IL2 = novo(), JL = novo(), JL2 = novo(), G = new Uint8Array(GW * GH); let lum = null;
  if (cena) { try { const [, g] = tela('lg-c', GW, GH); g.imageSmoothingEnabled = true; g.drawImage(cena, 0, 0, GW, GH); const d = g.getImageData(0, 0, GW, GH).data; lum = new Float32Array(GW * GH); for (let i = 0; i < GW * GH; i++) lum[i] = (.299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]) / 255; } catch (e) { lum = null; } }
  for (let y = 0; y < GH; y++) { let a = 0, b = 0, c = 0, d = 0, e = 0; for (let x = 0; x < GW; x++) { const px = Math.min(W - 1, Math.round((x + .5) * cx)), py = Math.min(H - 1, Math.round((y + .5) * cy)), co = m.alfa[(py * W + px) * 4 + 3] > 127 ? 1 : 0, l = lum ? lum[y * GW + x] : 0;
    G[y * GW + x] = co; a += co; if (co) { d += l; e += l * l; } else { b += l; c += l * l; } const k = (y + 1) * N + x + 1, up = y * N + x + 1; I[k] = I[up] + a; IL[k] = IL[up] + b; IL2[k] = IL2[up] + c; JL[k] = JL[up] + d; JL2[k] = JL2[up] + e; } }
  const cel = (x0, y0, x1, y1) => [clamp(Math.round(x0 / cx), 0, GW), clamp(Math.round(y0 / cy), 0, GH), clamp(Math.round(x1 / cx), 0, GW), clamp(Math.round(y1 / cy), 0, GH)];
  const som = (T, [x0, y0, x1, y1]) => T[y1 * N + x1] - T[y0 * N + x1] - T[y1 * N + x0] + T[y0 * N + x0];
  const cob = (x0, y0, x1, y1) => { const r = cel(x0, y0, x1, y1); return r[2] <= r[0] || r[3] <= r[1] ? 0 : som(I, r) / ((r[2] - r[0]) * (r[3] - r[1])); };
  const desvio = (r, S1, S2, n) => { if (n < 2) return 0; const mu = som(S1, r) / n; return Math.sqrt(Math.max(0, som(S2, r) / n - mu * mu)); };
  // quantas vezes a palavra entra e sai do corpo ao longo do comprimento (média de três linhas): 1 = atravessa a borda uma vez só
  const cruzes = (r, v) => { let t = 0; for (const f of [.25, .5, .75]) { let ant = -1; if (v) { const x = clamp(Math.round(r[0] + (r[2] - r[0]) * f), 0, GW - 1); for (let y = r[1]; y < r[3]; y++) { const c = G[y * GW + x]; if (ant >= 0 && c !== ant) t++; ant = c; } } else { const y = clamp(Math.round(r[1] + (r[3] - r[1]) * f), 0, GH - 1); for (let x = r[0]; x < r[2]; x++) { const c = G[y * GW + x]; if (ant >= 0 && c !== ant) t++; ant = c; } } } return t / 3; };
  const Z = seguro || { x0: W * .05, x1: W * .95, y0: H * .05, y1: H * .95 }, C = cortes && cortes.length === letras + 1 ? cortes : Array.from({ length: letras + 1 }, (_, k) => k / letras); let melhor = null;
  for (const ori of orient) {
    const v = ori === 'v', longoMax = v ? Z.y1 - Z.y0 : Z.x1 - Z.x0;
    for (let i = 0; i < 12; i++) {
      const longo = longoMax * (1 - i * .065), curto = longo / prop, w = v ? curto : longo, h = v ? longo : curto; let achou = null;
      for (let y = Z.y0; y + h <= Z.y1 + 1; y += cy) for (let x = Z.x0; x + w <= Z.x1 + 1; x += cx) {
        if (cabeca && x < cabeca.x1 && x + w > cabeca.x0 && y < cabeca.y1 && y + h > cabeca.y0) continue;
        const r = cel(x, y, x + w, y + h), area = (r[2] - r[0]) * (r[3] - r[1]); if (area <= 0) continue; const nc = som(I, r), vis = 1 - nc / area; if (vis < alvo[0] || vis > alvo[1]) continue;
        const dFundo = lum ? desvio(r, IL, IL2, area - nc) : 0, dCorpo = lum ? desvio(r, JL, JL2, nc) : 0; if (dFundo > uniforme || dCorpo > uniformeCorpo) continue;   // a parte que aparece precisa de um fundo de um tom só
        let oc = 0, p0 = 1, p1 = 1;
        for (let k = 0; k < letras; k++) { const a0 = C[k], a1 = C[k + 1], vk = 1 - (v ? cob(x, y + h * (1 - a1), x + w, y + h * (1 - a0)) : cob(x + w * a0, y, x + w * a1, y + h));
          if (vk < .4) oc++; if (k === 0) p0 = vk; if (k === letras - 1) p1 = vk; }
        if (oc > ocultas || Math.min(p0, p1) < pontas) continue;
        const nota = -Math.abs(vis - ideal) - .08 * Math.abs((y + h / 2) / H - .42) - .6 * dFundo - pesoCorpo * dCorpo - (pesoCruzes ? pesoCruzes * Math.max(0, cruzes(r, v) - 1) : 0);
        if (!achou || nota > achou.nota) achou = { x: x + w / 2, y: y + h / 2, longo, curto, vertical: v, vis, nota };
      }
      if (achou) { if (!melhor || achou.curto > melhor.curto * (v ? preferH : 1 / preferH)) melhor = achou; break; }
    }
  }
  return melhor;
}
// Caixa da cabeça tirada da máscara da pessoa quando não há pontos do rosto: o terço de cima do corpo.
export function cabecaDaMascara(m, W, H) {
  if (!m) return null; const a = m.alfa; let y0 = -1, y1 = 0;
  for (let y = 0; y < H; y += 4) { let tem = false; for (let x = 0; x < W; x += 6) if (a[(y * W + x) * 4 + 3] > 127) { tem = true; break; } if (tem) { if (y0 < 0) y0 = y; y1 = y; } }
  if (y0 < 0) return null; const yb = y0 + (y1 - y0) * (y1 >= H * .96 ? .42 : .3); let x0 = W, x1 = 0;   // corpo cortado pelo quadro (close): a cabeça ocupa mais da altura visível
  for (let y = y0; y <= yb; y += 4) for (let x = 0; x < W; x += 4) if (a[(y * W + x) * 4 + 3] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  return x1 > x0 ? { x0, x1, y0, y1: yb } : null;
}
// Cor média da cena debaixo de uma máscara (tela), podendo exigir que seja fora ou dentro de outra tela.
export function corMedia(cena, masc, W, H, { fora = null, dentro = null } = {}) {
  const w = 54, h = Math.max(8, Math.round(54 * H / W)), pega = (k, src) => { const [, g] = tela(k, w, h); g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  try {
    const c = pega('cm-c', cena), m = pega('cm-m', masc), f = fora ? pega('cm-f', fora) : null, d = dentro ? pega('cm-d', dentro) : null; let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < c.length; i += 4) { const p = m[i + 3] / 255 * (f ? 1 - f[i + 3] / 255 : 1) * (d ? d[i + 3] / 255 : 1); if (p <= 0) continue; r += c[i] * p; g += c[i + 1] * p; b += c[i + 2] * p; n += p; }
    if (n < .5) return { r: 128, g: 128, b: 128, L: .5, n: 0 }; r /= n; g /= n; b /= n; return { r, g, b, L: (.299 * r + .587 * g + .114 * b) / 255, n };
  } catch (e) { return { r: 128, g: 128, b: 128, L: .5, n: 0 }; }
}
const lumHex = c => { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(String(c || '')); return m ? (.299 * parseInt(m[1], 16) + .587 * parseInt(m[2], 16) + .114 * parseInt(m[3], 16)) / 255 : 0; };

// Palavra na parede (Texto em profundidade e a parte de trás do Contorno): a palavra deixa de ser tinta por cima da foto.
// Ela é feita da própria parede: sombra onde a parede é clara, luz onde a parede é escura. A textura e o degradê da parede
// continuam dentro da letra, a borda tem a penumbra de uma sombra de verdade (abre no sentido contrário ao da luz) e o
// corpo de quem está na frente projeta a sombra dele por cima. Sem sombra própria: ela está na parede, não flutua.
// g = tela só com a palavra (qualquer cor); frente = máscara de quem passa na frente; cor = tom escolhido à mão (ou null).
export function naParede(g, cena, frente, W, H, S, luz, { cor = null, tom = null, penumbra = 1, forca = 1 } = {}) {
  const [m, mg] = tela('np-m', W, H); mg.drawImage(g.canvas, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = '#fff'; mg.fillRect(0, 0, W, H);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
  if (!cena) { g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = cor || '#141518'; g.fillRect(0, 0, W, H); g.restore(); return; }
  const amb = corMedia(cena, m, W, H, { fora: frente ? frente.canvas : null }), escurecer = cor ? lumHex(cor) < .5 : amb.L > .42;
  // máscara da sombra: miolo justo, borda macia e penumbra que abre para o lado oposto ao da luz
  const [sf, sg] = tela('np-s', W, H); sg.globalAlpha = .86; sg.drawImage(m, 0, 0);
  sg.globalAlpha = .5; sg.drawImage(desfocada(m, W, H, 1.4, 'np1'), 0, 0, W, H);
  sg.globalAlpha = .3 * penumbra; sg.drawImage(desfocada(m, W, H, 5, 'np2'), -luz.x * 4 * S * penumbra, -luz.y * 4 * S * penumbra + 1.5 * S, W, H); sg.globalAlpha = 1;
  const [t, tg] = tela('np-t', W, H); tg.drawImage(cena, 0, 0);
  if (escurecer) { tg.globalCompositeOperation = 'multiply'; tg.fillStyle = cor || tom || 'rgb(92,86,92)'; }
  else { tg.globalCompositeOperation = 'screen'; tg.fillStyle = cor || 'rgb(232,222,206)'; }
  tg.globalAlpha = forca; tg.fillRect(0, 0, W, H); tg.globalAlpha = 1;
  tg.globalCompositeOperation = 'destination-in'; tg.drawImage(sf, 0, 0);
  g.drawImage(t, 0, 0); g.restore();
  if (frente) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); integrarAtras(g, frente, W, H, S, luz); g.restore(); }
}

// Contorno sobre o corpo: o traço branco chapado vira um fio de vidro. Ele recebe a luz da cena (acende onde o corpo está
// iluminado, apaga nas dobras em sombra), fica mais claro do lado da luz, projeta sombra de contato na roupa e na pele,
// e o miolo da letra ganha um véu quase invisível, como uma lâmina de vidro. linha = tela com o contorno; miolo = a
// palavra cheia; claro = corpo escuro pede fio claro (e corpo claro, fio escuro).
export function fioSobreCorpo(g, cena, linha, miolo, W, H, S, luz, { claro = true, cor = null } = {}) {
  { const [t, tg] = tela('fc-l', W, H); tg.drawImage(miolo, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = claro ? 'rgba(255,255,255,.075)' : 'rgba(10,12,18,.07)'; tg.fillRect(0, 0, W, H); g.drawImage(t, 0, 0); }
  const [f, fg] = tela('fc-f', W, H); fg.drawImage(linha, 0, 0); fg.globalCompositeOperation = 'source-in';
  const R = Math.hypot(W, H) / 2, gr = fg.createLinearGradient(W / 2 + luz.x * R, H / 2 + luz.y * R, W / 2 - luz.x * R, H / 2 - luz.y * R);
  if (cor) { gr.addColorStop(0, cor); gr.addColorStop(1, cor); }
  else if (claro) { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(232,237,242,.92)'); gr.addColorStop(1, 'rgba(206,214,224,.74)'); }
  else { gr.addColorStop(0, 'rgba(34,37,46,.9)'); gr.addColorStop(1, 'rgba(14,16,22,.96)'); }
  fg.fillStyle = gr; fg.fillRect(0, 0, W, H);
  if (cena && claro && !cor) { fg.globalCompositeOperation = 'source-atop'; fg.globalAlpha = .5; fg.globalCompositeOperation = 'soft-light'; const [u, ug] = tela('fc-u', W, H); ug.drawImage(desfocada(cena, W, H, 5, 'fc'), 0, 0, W, H); ug.globalCompositeOperation = 'destination-in'; ug.drawImage(linha, 0, 0); fg.drawImage(u, 0, 0); fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over'; }
  const far = 3 * W; g.save(); g.shadowColor = 'rgba(6,8,14,.55)'; g.shadowBlur = 5 * S; g.shadowOffsetX = far - luz.x * 3 * S; g.shadowOffsetY = -luz.y * 3 * S + 1.5 * S; g.drawImage(f, -far, 0); g.restore();
  g.drawImage(f, 0, 0);
}

// Faixa da foto com mais desenho e claridade (onde a palavra que recorta o foco tem o que mostrar), fora da cabeça.
// alt = altura da faixa. Devolve o y do centro.
export function faixaComDetalhe(cena, W, H, alt, { y0 = H * .06, y1 = H * .94, cabeca = null } = {}) {
  const w = 54, h = Math.max(8, Math.round(54 * H / W));
  try {
    const [, g] = tela('fd', w, h); g.imageSmoothingEnabled = true; g.drawImage(cena, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, L = (x, y) => { const i = (y * w + x) * 4; return (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255; };
    const E = new Float32Array(h + 1); for (let y = 0; y < h; y++) { let e = 0; for (let x = 0; x < w; x++) { const l = L(x, y); e += (x + 1 < w ? Math.abs(L(x + 1, y) - l) : 0) + (y + 1 < h ? Math.abs(L(x, y + 1) - l) : 0) + .22 * l; } E[y + 1] = E[y] + e; }
    let by = null, be = -1; const cy = H / h;
    for (let y = y0; y + alt <= y1; y += cy) { if (cabeca && y < cabeca.y1 && y + alt > cabeca.y0) continue; const a = clamp(Math.round(y / cy), 0, h), b = clamp(Math.round((y + alt) / cy), 0, h), e = (E[b] - E[a]) / Math.max(1, b - a); if (e > be) { be = e; by = y + alt / 2; } }
    return by ?? H * .62;
  } catch (e) { return H * .62; }
}

// Palavra que recorta o foco, refeita: uma lâmina de vidro fumê na frente da foto com a palavra recortada nela.
// Pelo vidro a cena perde foco e luz; pelo recorte das letras ela aparece nítida e na luz cheia. O vidro tem espessura:
// a borda dele faz sombra para dentro das letras do lado da luz, e a face do corte acende do lado oposto. A lâmina é uma
// faixa em torno da palavra e se desfaz com a distância, de modo que o resto da foto (o rosto) continua limpo.
// g = tela com a cena; m = tela com a palavra em branco; box = caixa da palavra { x, y, w, h } (centro).
export function vidroRecortado(g, m, W, H, S, luz, { box, desfoque = 28, escuro = .5, opac = 1, frente = null } = {}) {
  const [n, ng] = tela('vr-n', W, H); ng.drawImage(g.canvas, 0, 0);
  const b = box || { x: W / 2, y: H / 2, w: W * .8, h: H * .2 }, faixa = b.w > W * .6, ang = (b.rot || 0) * Math.PI / 180;
  // força da lâmina: cheia em volta da palavra, some com a distância
  const q = 8, [z, zg] = tela('vr-z', W / q, H / q); zg.save(); zg.translate(b.x / q, b.y / q); zg.rotate(ang);
  const hw = (faixa ? W * 3 : b.w / 2 + b.h * .3) / q, hh = (b.h / 2 + b.h * .16) / q;
  zg.shadowColor = '#fff'; zg.shadowBlur = Math.max(4, b.h * .5 / q); zg.fillStyle = '#fff'; for (let i = 0; i < 2; i++) zg.fillRect(-hw, -hh, 2 * hw, 2 * hh); zg.restore();
  if (frente) { zg.shadowColor = 'transparent'; zg.fillRect(0, 0, z.width, z.height); }   // com a pessoa na frente, o fundo inteiro sai de foco (lente aberta)
  const [t, tg] = tela('vr-t', W, H); tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
  // o fundo é desfocado sem a pessoa: senão o escuro do cabelo e da roupa vaza para a parede e vira uma aura em volta dela
  if (frente) { const [f, fg] = tela('vr-f', W, H); fg.drawImage(n, 0, 0); fg.globalCompositeOperation = 'destination-out'; fg.shadowColor = '#000'; fg.shadowBlur = 10 * S; fg.drawImage(frente.canvas, 0, 0); fg.drawImage(frente.canvas, 0, 0); fg.shadowColor = 'transparent';
    const bd = desfocada(f, W, H, clamp(desfoque / 2.3, 3, 26), 'vr'); for (let i = 0; i < 7; i++) tg.drawImage(bd, 0, 0, W, H); tg.globalCompositeOperation = 'destination-over'; tg.drawImage(desfocada(n, W, H, 26, 'vr2'), 0, 0, W, H); tg.globalCompositeOperation = 'source-over'; }
  else tg.drawImage(desfocada(n, W, H, clamp(desfoque / 2.3, 3, 26), 'vr'), 0, 0, W, H);
  tg.fillStyle = `rgba(9,11,16,${clamp(escuro, 0, .9)})`; tg.fillRect(0, 0, W, H);
  { const R = Math.hypot(W, H) / 2, gr = tg.createLinearGradient(b.x + luz.x * R, b.y + luz.y * R, b.x - luz.x * R, b.y - luz.y * R); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(6,8,14,.10)'); tg.fillStyle = gr; tg.fillRect(0, 0, W, H); }
  tg.globalCompositeOperation = 'destination-in'; tg.drawImage(z, 0, 0, W, H);
  tg.globalCompositeOperation = 'destination-out'; tg.drawImage(m, 0, 0); if (frente) tg.drawImage(frente.canvas, 0, 0); tg.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = opac; g.drawImage(t, 0, 0);
  // fundo escuro: escurecer em volta não basta para ler a palavra, então ela acende um pouco
  { const amb = corMedia(n, m, W, H, { fora: frente ? frente.canvas : null }), acende = amb.L < .34 ? .26 : .07; const [x, xg] = tela('vr-x', W, H); xg.drawImage(m, 0, 0); if (frente) { xg.globalCompositeOperation = 'destination-out'; xg.drawImage(frente.canvas, 0, 0); }
    xg.globalCompositeOperation = 'source-in'; xg.fillStyle = `rgba(255,246,232,${acende})`; xg.fillRect(0, 0, W, H); g.save(); g.globalCompositeOperation = 'screen'; g.drawImage(x, 0, 0); g.restore(); }
  // sombra da borda do vidro para dentro das letras
  { const [e, eg] = tela('vr-e', W, H), far = 3 * W; eg.shadowColor = 'rgba(4,6,10,.62)'; eg.shadowBlur = 9 * S; eg.shadowOffsetX = far - luz.x * 6 * S; eg.shadowOffsetY = -luz.y * 6 * S + 2 * S; eg.drawImage(t, -far, 0);
    eg.shadowColor = 'rgba(4,6,10,.5)'; eg.shadowBlur = 2 * S; eg.shadowOffsetX = far - luz.x * 1.4 * S; eg.shadowOffsetY = -luz.y * 1.4 * S + .6 * S; eg.drawImage(t, -far, 0); eg.shadowColor = 'transparent';
    eg.globalCompositeOperation = 'destination-in'; eg.drawImage(m, 0, 0); if (frente) { eg.globalCompositeOperation = 'destination-out'; eg.drawImage(frente.canvas, 0, 0); } g.drawImage(e, 0, 0); }
  // face do corte acesa do lado oposto ao da luz
  { const [e, eg] = tela('vr-l', W, H), w = 1.5 * S; eg.drawImage(m, 0, 0); eg.globalCompositeOperation = 'destination-out'; eg.drawImage(m, luz.x * w, luz.y * w);
    eg.globalCompositeOperation = 'source-in'; eg.fillStyle = 'rgba(255,255,255,.62)'; eg.fillRect(0, 0, W, H); eg.globalCompositeOperation = 'destination-in'; eg.drawImage(z, 0, 0, W, H); if (frente) { eg.globalCompositeOperation = 'destination-out'; eg.drawImage(frente.canvas, 0, 0); } g.drawImage(e, 0, 0); }
  g.restore();
}

// ---- Etapa Objeto (Caio 21/12/2026 02:12): Triangulação refeita como lapidação ----
// Antes: pontos brancos sorteados ligados por linhas, com brilho em volta (cara de constelação pronta). Agora o objeto é
// lido em poucos planos grandes, como uma pedra lapidada: cada plano clareia ou escurece um nada conforme fica virado para
// a luz da cena ou contra ela, e as arestas são fios finos. A foto continua inteira por baixo; nada de cor de fora.
// m = máscara do objeto; e = quanto dos planos já apareceu (0..1); fios = quanto das arestas (0..1).
function delaunay(P) {
  const n = P.length; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const d = Math.max(x1 - x0, y1 - y0) * 10 + 10, Q = P.concat([[x0 - d, y0 - d], [x0 + d * 2, y0 - d], [x0, y0 + d * 2]]); let T = [[n, n + 1, n + 2]];
  const circ = ([a, b, c]) => { const [ax, ay] = Q[a], [bx, by] = Q[b], [cx, cy] = Q[c], D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)) || 1e-9;
    const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / D, uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / D; return [ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2]; };
  for (let i = 0; i < n; i++) { const [px, py] = Q[i], ruins = [], bons = [], arestas = new Map();
    for (const t of T) { const c = t.c || (t.c = circ(t)); ((px - c[0]) ** 2 + (py - c[1]) ** 2 < c[2] ? ruins : bons).push(t); }
    for (const t of ruins) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = a < b ? a + '_' + b : b + '_' + a; arestas.set(k, arestas.has(k) ? null : [a, b]); }
    T = bons; for (const ab of arestas.values()) if (ab) T.push([ab[0], ab[1], i]); }
  return T.filter(t => t[0] < n && t[1] < n && t[2] < n);
}
export function lapidar(g, m, W, H, S, luz, { e = 1, fios = 1, alfa = 1, evitar = null } = {}) {
  const a = m.alfa, den = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[((y | 0) * W + (x | 0)) * 4 + 3] > 127;
  let geo = m._lap && m._lap.W === W ? m._lap : null;
  if (!geo) { let n = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) if (a[(y * W + x) * 4 + 3] > 127) { n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (!n) return null; const d = clamp(Math.sqrt(n * 16) / 3.6, 90 * S, 280 * S), P = []; let sem = 11; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    for (let y = y0 + d * .5, r = 0; y < y1; y += d * .87, r++) for (let x = x0 + d * (r % 2 ? .75 : .25); x < x1; x += d) { const px = x + (rnd() - .5) * d * .5, py = y + (rnd() - .5) * d * .5; if (den(px, py) && den(px - d * .2, py) && den(px + d * .2, py) && den(px, py - d * .2) && den(px, py + d * .2)) P.push([px, py]); }
    const B = []; for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) if (den(x, y) && (!den(x - 6, y) || !den(x + 6, y) || !den(x, y - 6) || !den(x, y + 6))) B.push([x, y]);
    for (const b of B) { let ok = true; for (const p of P) if ((p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2 < (d * .62) ** 2) { ok = false; break; } if (ok) P.push([b[0], b[1], 1]); }
    if (P.length < 3) return null; const T = delaunay(P).filter(t => den((P[t[0]][0] + P[t[1]][0] + P[t[2]][0]) / 3, (P[t[0]][1] + P[t[1]][1] + P[t[2]][1]) / 3)).map((t, i) => ({ t, cx: (P[t[0]][0] + P[t[1]][0] + P[t[2]][0]) / 3, cy: (P[t[0]][1] + P[t[1]][1] + P[t[2]][1]) / 3, h: ((i * 2654435761) % 1000) / 1000 }));
    geo = m._lap = { W, P, T, c: { x: sx / n, y: sy / n }, R: Math.max(x1 - x0, y1 - y0) / 2, box: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 } }; }
  const fora = t => evitar && t.cx > evitar.x0 && t.cx < evitar.x1 && t.cy > evitar.y0 && t.cy < evitar.y1;   // nada de plano nem fio sobre a cabeça
  const { P, c, R } = geo, T = evitar ? geo.T.filter(t => !fora(t)) : geo.T, ordem = t => ((t.cx - c.x) * -luz.x + (t.cy - c.y) * -luz.y) / (R || 1);   // os planos nascem do lado da luz para o lado oposto
  const [f, fg] = tela('lp-f', W, H);
  for (const t of T) { const k = clamp((e * 2.4 - (ordem(t) + 1) * .7) / .5, 0, 1); if (k <= 0) continue; const s = clamp(((t.cx - c.x) * luz.x + (t.cy - c.y) * luz.y) / (R || 1) * 1.3 + (t.h - .5) * .7, -1, 1);
    fg.fillStyle = s >= 0 ? `rgba(255,255,255,${.13 * s * k})` : `rgba(8,10,16,${.17 * -s * k})`; fg.beginPath(); fg.moveTo(P[t.t[0]][0], P[t.t[0]][1]); fg.lineTo(P[t.t[1]][0], P[t.t[1]][1]); fg.lineTo(P[t.t[2]][0], P[t.t[2]][1]); fg.closePath(); fg.fill(); }
  fg.globalCompositeOperation = 'destination-in'; fg.drawImage(m.canvas, 0, 0); g.save(); g.globalAlpha = alfa; g.drawImage(f, 0, 0); g.restore();
  if (fios > 0) { const [l, lg] = tela('lp-l', W, H), vistas = new Set(); lg.lineCap = 'round'; lg.lineWidth = 1.15 * S;
    for (const t of T) { const k = clamp((fios * 2.4 - (ordem(t) + 1) * .7) / .5, 0, 1); if (k <= 0) continue;
      for (const [i, j] of [[t.t[0], t.t[1]], [t.t[1], t.t[2]], [t.t[2], t.t[0]]]) { const id = i < j ? i * 4096 + j : j * 4096 + i; if (vistas.has(id)) continue; vistas.add(id); if (P[i][2] && P[j][2]) continue;   // a borda do objeto fica sem fio: quem desenha a borda é o próprio objeto
        const nx = -(P[j][1] - P[i][1]), ny = P[j][0] - P[i][0], nn = Math.hypot(nx, ny) || 1, lit = Math.abs((nx * luz.x + ny * luz.y) / nn);
        lg.strokeStyle = `rgba(238,242,246,${(.2 + .42 * lit) * k})`; lg.beginPath(); lg.moveTo(P[i][0], P[i][1]); lg.lineTo(P[j][0], P[j][1]); lg.stroke(); } }
    lg.globalCompositeOperation = 'destination-in'; lg.drawImage(m.canvas, 0, 0);
    const far = 3 * W; g.save(); g.globalAlpha = alfa; g.shadowColor = 'rgba(6,8,14,.4)'; g.shadowBlur = 2.5 * S; g.shadowOffsetX = far - luz.x * 1.2 * S; g.shadowOffsetY = -luz.y * 1.2 * S + .6 * S; g.drawImage(l, -far, 0); g.restore();
    g.save(); g.globalAlpha = alfa; g.drawImage(l, 0, 0); g.restore(); }
  return geo.box;
}

// Uma amostra por quadro. O brilho local usa a faixa ocupada pela frase.
export function tintaRelevo(g, txt, x, y, tamanho, cor, luz, modo, reforco = false) {
  const tr = g.getTransform(), k = Math.hypot(tr.a,tr.b), px = tamanho*k;
  if (!px || !txt) return;
  const largura = g.measureText(txt).width;
  const xc = x + (g.textAlign === 'left' ? .5 : g.textAlign === 'right' ? -.5 : 0)*largura;
  let soma = 0, n = 0, altas = 0, quadrados = 0;
  if (luz.pixels) for(let i=-5;i<=5;i++) for(let j=-1;j<=1;j++){
    const u=xc+i*largura/11, v=y+j*tamanho*.32;
    const a=clamp(Math.floor((tr.a*u+tr.c*v+tr.e)*24/g.canvas.width),0,23);
    const b=clamp(Math.floor((tr.b*u+tr.d*v+tr.f)*42/g.canvas.height),0,41);
    const f=4*(a+b*24), d=luz.pixels;
    const l=(d[f]*.21+d[f+1]*.72+d[f+2]*.07)/255;
    soma+=l; quadrados+=l*l; altas+=l*l*l*l; n++;
  }
  const legenda=modo==='legenda';
  // Reforço contínuo para uma legenda que cruza camisa clara e pele na mesma linha.
  const amb=n ? (legenda ? .4*soma/n+.6*Math.pow(altas/n,.25) : soma/n) : luz.amb;
  const branco=/^#(fff|ffffff)$/i.test(cor);
  const intensidade=(modo==='suave' ? .8 : 1)*(branco?1:.65);
  // A legenda mantém uma direção de luz estável quando uma mão cruza o quadro.
  const mistura=legenda && n ? Math.min(1,3*Math.sqrt(Math.max(0,quadrados/n-(soma/n)**2))) : 0;
  const dx=legenda ? -.16*luz.x : -luz.x,dy=legenda ? .9-.1*luz.y : -luz.y;
  g.save();
  g.fillStyle=cor;
  // Projeção e contato. Deslocamentos do Canvas são em pixels físicos.
  function camada(raio,dist,op){
    g.shadowColor='rgba(5,6,9,'+op*intensidade+')';
    g.shadowBlur=px*raio; g.shadowOffsetX=px*dx*dist; g.shadowOffsetY=px*dy*dist;
    g.fillText(txt,x,y);
  }
  // Durante a entrada, preservar a curva de opacidade inclusive em letras sobrepostas.
  const alpha=g.globalAlpha;
  g.globalAlpha=alpha*alpha;
  if(legenda && branco){
    // Penumbra larga por glifo, sem tarja nem halo chapado.
    camada(.28,.055,.08+.17*amb+.16*mistura);
    g.globalAlpha=alpha*alpha;
  }
  camada(legenda ? .112 : .19,legenda ? .038 : .085,legenda ? .2+.38*amb+.14*mistura : .21+.47*amb);
  g.globalAlpha=alpha;
  g.shadowColor='transparent';
  if(legenda && branco){
    g.globalAlpha=alpha*alpha;
    g.lineJoin='round'; g.lineWidth=tamanho*(.012+.027*amb);
    g.strokeStyle='rgba(8,8,10,'+(.25+.45*amb)+')'; g.strokeText(txt,x,y); g.globalAlpha=alpha;
  }
  if(branco){
    const r=tamanho*.46;
    const grad=g.createLinearGradient(xc-r*dx,y-r*dy,xc+r*dx,y+r*dy);
    grad.addColorStop(0,'#fff'); grad.addColorStop(.48,'#fdfdfd');
    grad.addColorStop(1,legenda?'#f5f5f5':'#e2e3e4'); g.fillStyle=grad;
  }
  camada(legenda ? .053 : .029,legenda ? .027 : .018,Math.min(.93,.47+.32*amb+(reforco ? .12 : 0)));
  g.restore();
}
