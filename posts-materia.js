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
export function luzDaCena(cena, W, H) {
  const padrao = { x: -.42, y: -.91, amb: .5 }; if (!cena) return padrao;
  try {
    const [t, g] = tela('luz', 24, 42); g.drawImage(cena, 0, 0, 24, 42); const d = g.getImageData(0, 0, 24, 42).data;
    let sx = 0, sy = 0, sw = 0, m = 0;
    for (let y = 0; y < 42; y++) for (let x = 0; x < 24; x++) { const i = (y * 24 + x) * 4, L = (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255, w = L * L; sx += (x / 23 - .5) * w; sy += (y / 41 - .5) * w; sw += w; m += L; }
    let dx = sw ? sx / sw : 0, dy = sw ? sy / sw : 0; const n = Math.hypot(dx, dy);
    if (n > .012) { dx /= n; dy /= n; } else { dx = padrao.x; dy = padrao.y; }
    dx = dx * .55; dy = dy * .35 - .65; const k = Math.hypot(dx, dy) || 1;
    return { x: dx / k, y: dy / k, amb: m / (24 * 42) };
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
  const [f, fg] = tela('mt-f', W, H); fg.drawImage(g.canvas, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.restore();
  // tinta escura pede sombra bem mais leve que tinta clara: senão a letra parece borrada
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(String(cor)), lum = m ? (.299 * parseInt(m[1], 16) + .587 * parseInt(m[2], 16) + .114 * parseInt(m[3], 16)) / 255 : 1;
  sombrasDeLuz(g, f, W, H, S, luz, { altura: frente ? .7 : 1, forca: .4 + .6 * lum });
}
