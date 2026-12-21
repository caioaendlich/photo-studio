// Sangue e casquinhas (Caio 20/12/2026 18:27, para o story estático): os pontinhos de sangue vermelho e as casquinhas
// cinzas do CO₂ ficam na cor da pele em volta ou em preto, para a foto não ficar gritante. Mesmo método da ferramenta
// Sangue do Prisma (v102): acha cada ponto pequeno que destoa da pele ao redor (mais vermelho, mais escuro ou cinza) e
// pinta só ele. O rosto vem da malha do MediaPipe no próprio aparelho (vale também com dois rostos, como no antes e
// depois); olhos, sobrancelhas, boca e narinas ficam de fora; mancha grande ou comprida (barba, vinco, fio) não é tocada.
// A foto original não muda: o editor desenha uma cópia tratada.
const FACE = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const EYE = [[33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]];
const BROW = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];
const LIP = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const larg = im => im.naturalWidth || im.videoWidth || im.width, alt = im => im.naturalHeight || im.videoHeight || im.height;

let detP = null;
function detector() {
  return detP ||= (async () => {
    const base = new URL('celular/mp', import.meta.url).href, { FilesetResolver, FaceLandmarker } = await import('./celular/mp/vision_bundle.mjs');
    let wasm = base; try { const r = await fetch(base + '/vision_wasm_internal.wasm', { method: 'HEAD' }); if (!r.ok) throw 0; } catch { wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'; }
    const fs = await FilesetResolver.forVisionTasks(wasm), op = d => ({ baseOptions: { modelAssetPath: base + '/face_landmarker.task', delegate: d }, runningMode: 'IMAGE', numFaces: 4 });
    try { return await FaceLandmarker.createFromOptions(fs, op('GPU')); } catch { return await FaceLandmarker.createFromOptions(fs, op('CPU')); }
  })().catch(e => { console.warn('sangue: detector do rosto', e); detP = null; return null; });
}
async function rostos(img) {
  const d = await detector(); if (!d) return [];
  const W = larg(img), H = alt(img), k = Math.min(1, 1280 / Math.max(W, H)), c = tela(Math.round(W * k), Math.round(H * k));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  try { return (d.detect(c).faceLandmarks || []).map(f => f.map(q => [q.x, q.y])); } catch (e) { console.warn('sangue: detecção', e); return []; }
}

// média numa janela (2R+1)², recortada na borda
function media(a, w, h, R) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const b = y * w; let s = 0, n = 0; for (let x = 0; x <= Math.min(R, w - 1); x++) { s += a[b + x]; n++; }
    for (let x = 0; x < w; x++) { t[b + x] = s / n; const xi = x + R + 1, xo = x - R; if (xi < w) { s += a[b + xi]; n++; } if (xo >= 0) { s -= a[b + xo]; n--; } } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y <= Math.min(R, h - 1); y++) { s += t[y * w + x]; n++; }
    for (let y = 0; y < h; y++) { o[y * w + x] = s / n; const yi = y + R + 1, yo = y - R; if (yi < h) { s += t[yi * w + x]; n++; } if (yo >= 0) { s -= t[yo * w + x]; n--; } } }
  return o;
}
// máximo ou mínimo numa janela (2R+1)²
function extremo(a, w, h, R, max) {
  const N = w * h, t = new Float32Array(N), o = new Float32Array(N);
  for (let y = 0; y < h; y++) { const b = y * w; for (let x = 0; x < w; x++) { let v = a[b + x]; const xa = Math.max(0, x - R), xb = Math.min(w - 1, x + R); for (let X = xa; X <= xb; X++) { const u = a[b + X]; if (max ? u > v : u < v) v = u; } t[b + x] = v; } }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let v = t[y * w + x]; const ya = Math.max(0, y - R), yb = Math.min(h - 1, y + R); for (let Y = ya; Y <= yb; Y++) { const u = t[Y * w + x]; if (max ? u > v : u < v) v = u; } o[y * w + x] = v; }
  return o;
}

// parte pesada, uma vez por rosto: onde vale, a pele em volta de cada ponto e o quanto cada pixel destoa dela
function preparar(img, lm) {
  const W = larg(img), H = alt(img);
  let nx0 = 0, ny0 = 0, nx1 = 1, ny1 = 1, F = null;
  if (lm) { const cx = FACE.reduce((s, i) => s + lm[i][0], 0) / FACE.length, eY = (lm[33][1] + lm[263][1]) / 2;
    // testa até a raiz do cabelo: a parte de cima do contorno da malha sobe um pouco; o que for cabelo cai fora pela cor
    F = FACE.map(i => { const [x, y] = lm[i]; return y < eY ? [cx + (x - cx) * 1.04, eY - (eY - y) * 1.3] : [x, y]; });
    const xs = F.map(q => q[0]), ys = F.map(q => q[1]), fw = Math.max(...xs) - Math.min(...xs);
    nx0 = Math.max(0, Math.min(...xs) - fw * .03); nx1 = Math.min(1, Math.max(...xs) + fw * .03); ny0 = Math.max(0, Math.min(...ys) - fw * .02); ny1 = Math.min(1, Math.max(...ys) + fw * .02); }
  const bw = (nx1 - nx0) * W, bh = (ny1 - ny0) * H, k = Math.min(1, 1100 / Math.max(bw, lm ? 0 : bh)), w = Math.max(16, Math.round(bw * k)), h = Math.max(16, Math.round(bh * k)), N = w * h;
  const src = tela(w, h), sg = src.getContext('2d', { willReadFrequently: true }); sg.imageSmoothingQuality = 'high'; sg.drawImage(img, nx0 * W, ny0 * H, bw, bh, 0, 0, w, h);
  const d = sg.getImageData(0, 0, w, h).data;
  const Y = new Float32Array(N), Cb = new Float32Array(N), Cr = new Float32Array(N), Ch = new Float32Array(N), valid = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; Y[i] = .299 * r + .587 * g + .114 * b; Cb[i] = 128 - .168736 * r - .331264 * g + .5 * b; Cr[i] = 128 + .5 * r - .418688 * g - .081312 * b; Ch[i] = Math.hypot(Cb[i] - 128, Cr[i] - 128); }
  if (F) { const P = ([x, y]) => [(x - nx0) * W * k, (y - ny0) * H * k], Q = i => P(lm[i]), mc = tela(w, h), m = mc.getContext('2d', { willReadFrequently: true });
    const caminho = pts => { m.beginPath(); pts.forEach(([x, y], j) => j ? m.lineTo(x, y) : m.moveTo(x, y)); m.closePath(); };
    const olho = Math.hypot(Q(33)[0] - Q(133)[0], Q(33)[1] - Q(133)[1]);
    m.fillStyle = '#fff'; caminho(F.map(P)); m.fill();
    m.fillStyle = m.strokeStyle = '#000'; m.lineJoin = 'round';
    const tirar = (ids, folga) => { caminho(ids.map(Q)); m.fill(); m.lineWidth = folga * 2; m.stroke(); };
    for (const e of EYE) tirar(e, olho * .1); for (const e of BROW) tirar(e, olho * .16); tirar(LIP, olho * .05);
    const n2 = Q(2); for (const a of [98, 327]) { const q = Q(a), ex = (n2[0] + q[0]) / 2, ey = (n2[1] + q[1]) / 2 - olho * .04, rx = Math.hypot(q[0] - n2[0], q[1] - n2[1]) * .5; m.beginPath(); m.ellipse(ex, ey, rx, rx * .7, 0, 0, Math.PI * 2); m.fill(); }
    const md = m.getImageData(0, 0, w, h).data;
    for (let i = 0; i < N; i++) if (md[i * 4] > 127 && Y[i] > 30) valid[i] = 1; }
  else for (let i = 0; i < N; i++) if (Y[i] > 30 && Cr[i] > 134 && Cr[i] < 180) valid[i] = 1;   // sem rosto achado: a pele da foto inteira
  // pele por baixo do ponto: fechamento (máximo e depois mínimo) no brilho e no croma tira o que é escuro ou cinza e menor
  // que a janela; abertura (mínimo e depois máximo) no vermelho tira o que é vermelho e pequeno. O que sobra é a pele em volta.
  const rc = Math.max(2, Math.round(w / 170)), r1 = Math.max(1, Math.round(w / 900));
  const Yc = media(extremo(extremo(Y, w, h, rc, true), w, h, rc, false), w, h, r1 + 1), Chc = media(extremo(extremo(Ch, w, h, rc, true), w, h, rc, false), w, h, r1 + 1);
  const Cro = media(extremo(extremo(Cr, w, h, rc, false), w, h, rc, true), w, h, r1 + 1);
  const Ys = r1 > 1 ? media(Y, w, h, r1 - 1) : Y, Crs = r1 > 1 ? media(Cr, w, h, r1 - 1) : Cr, Chs = r1 > 1 ? media(Ch, w, h, r1 - 1) : Ch;
  const mediana = v => { if (!v.length) return 0; v.sort((a, b) => a - b); return v[v.length >> 1]; };
  // pelo (barba, bigode, sobrancelha, cabelo, fios brancos): onde quase metade dos pixels em volta é sem cor. Pele, mesmo clara,
  // tem cor; sangue é vermelho; casquinha cinza é sem cor mas ocupa pouco da janela. Sai a área de pelo e uma faixa em volta dela.
  // vermelhidão de cada pixel pelo brilho: pele ~0,1 (clara) a ~0,3 (avermelhada), sangue bem mais, pelo castanho, grisalho ou
  // preto bem menos. Pelo = menos vermelho que a pele, ou escuro sem ser mais vermelho que ela (sangue escuro é mais vermelho).
  const RR = new Float32Array(N); for (let i = 0; i < N; i++) RR[i] = Math.max(-.2, Math.min(1, (Cr[i] - 128) / (Y[i] + 20)));
  const vR = [], vY0 = []; for (let i = 0; i < N; i += 3) if (valid[i]) { vR.push(RR[i]); vY0.push(Y[i]); }
  vR.sort((a, b) => a - b); const mRR = Math.max(.03, vR.length ? vR[Math.floor(vR.length * .7)] : 0), mY0 = mediana(vY0), semCor = new Float32Array(N);   // pele de referência: o percentil 70 (barba e pelo puxam a mediana para baixo)
  for (let i = 0; i < N; i++) if (RR[i] < mRR * .55 || (Y[i] < mY0 * .55 && RR[i] < mRR * 1.2)) semCor[i] = 1;
  // zona de pelo: muitos pixels sem cor em volta, ou a vermelhidão média da vizinhança bem abaixo da pele (pele entre fios de barba)
  // médias só sobre a pele do rosto (sem lábio, olho e narina, que puxariam a vermelhidão da vizinhança para cima)
  const peso = new Float32Array(N), pR = new Float32Array(N), pS = new Float32Array(N); for (let i = 0; i < N; i++) if (valid[i]) { peso[i] = 1; pR[i] = RR[i]; pS[i] = semCor[i]; }
  const mP = media(peso, w, h, rc * 3), mR0 = media(pR, w, h, rc * 3), mS0 = media(pS, w, h, rc * 3), vizPelo = new Float32Array(N), rrViz = new Float32Array(N), zona = new Float32Array(N);
  for (let i = 0; i < N; i++) { const q = mP[i]; if (q > .05) { vizPelo[i] = mS0[i] / q; rrViz[i] = mR0[i] / q; } else { vizPelo[i] = 0; rrViz[i] = mRR; } }
  for (let i = 0; i < N; i++) if (vizPelo[i] > .42 || rrViz[i] < mRR * .72) zona[i] = 1;
  const pelo = extremo(zona, w, h, rc * 2, true); for (let i = 0; i < N; i++) if (pelo[i]) valid[i] = 0;
  // saturação pelo brilho: sangue (mesmo escuro) é bem mais saturado que a pele; pelo, casquinha e poro são menos ou igual
  const SAT = new Float32Array(N); for (let i = 0; i < N; i++) SAT[i] = Ch[i] / (Y[i] + 20);
  const vS = []; for (let i = 0; i < N; i += 3) if (valid[i]) vS.push(SAT[i]); const mSat = Math.max(.04, mediana(vS));
  const rob = v => { if (v.length < 60) return [0, 3]; v.sort((a, b) => a - b); const m = v[v.length >> 1], ad = v.map(x => Math.abs(x - m)).sort((a, b) => a - b); return [m, Math.max(1.2, ad[ad.length >> 1] * 1.4826)]; };
  const sR = [], sD = [], sG = [], vY = []; for (let i = 0; i < N; i += 3) if (valid[i]) { sR.push(Crs[i] - Cro[i]); sD.push(Yc[i] - Ys[i]); sG.push(Chc[i] - Chs[i]); vY.push(Yc[i]); }
  const medY = mediana(vY);
  const [mR, dR] = rob(sR), [mD, dD] = rob(sD), [mG, dG] = rob(sG), z = new Float32Array(N), forte = new Float32Array(N), cor = new Uint8ClampedArray(N * 3);
  for (let i = 0; i < N; i++) { cor[i * 3] = d[i * 4]; cor[i * 3 + 1] = d[i * 4 + 1]; cor[i * 3 + 2] = d[i * 4 + 2];
    if (!valid[i] || Yc[i] < medY * .6) { valid[i] = 0; continue; }   // área escura inteira (barba fechada, sombra, cabelo) fica de fora
    const dy = Yc[i] - Ys[i], zr = (Crs[i] - Cro[i] - mR) / dR, zd = (dy - mD) / dD, zg = dy > 0 ? (Chc[i] - Chs[i] - mG) / dG : 0;   // vermelho, escuro, cinza (casquinha)
    z[i] = Math.max(zr, zd * .75, zg * .7);
    // contraste absoluto (1 = no limite): numa pele limpa o desvio estatístico fica pequeno e qualquer poro ou fio passaria;
    // ponto de sangue ou casquinha de verdade destoa pelo menos isso da pele em volta
    forte[i] = Math.max((Crs[i] - Cro[i]) / 5, dy / 16, dy > 4 ? (Chc[i] - Chs[i]) / 5 : 0); }
  return { rc, r1, z, forte, cor, valid, semCor, vizPelo, RR, rrViz, mRR, SAT, mSat, x: nx0, y: ny0, w: nx1 - nx0, h: ny1 - ny0, pw: w, ph: h };
}
// parte leve, a cada mexida no modo, no Alcance ou na Força
function pintar(P, B) {
  const w = P.pw, h = P.ph, N = w * h, z = P.z, r1 = P.r1, rc = P.rc;
  const T = 3.2 - (B.a ?? 50) / 50;   // Alcance 0 → só o mais forte; 100 → pega quase tudo que destoa
  // só pontos e casquinhas: mancha grande (boca, narina, cabelo) ou comprida (fio, vinco) fica de fora
  const fo = P.forte, piso = 1.5 - (B.a ?? 50) / 100, Ts = Math.max(T, 1.9) - .3, core = new Uint8Array(N); for (let i = 0; i < N; i++) if (z[i] > Ts && fo[i] > piso) core[i] = 1;   // acima de ~65 o Alcance não abaixa mais o corte (pontos vizinhos se fundiriam numa mancha)
  const keep = new Float32Array(N), seen = new Uint8Array(N), maxA = Math.PI * Math.pow(Math.max(4, rc * 5), 2), st = new Int32Array(N), comp = new Int32Array(N);
  for (let i0 = 0; i0 < N; i0++) { if (!core[i0] || seen[i0]) continue; let sp = 0, nc = 0; st[sp++] = i0; seen[i0] = 1;
    while (sp) { const i = st[--sp]; comp[nc++] = i; const x = i % w; if (x > 0 && core[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; st[sp++] = i - 1; } if (x < w - 1 && core[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; st[sp++] = i + 1; }
      if (i >= w && core[i - w] && !seen[i - w]) { seen[i - w] = 1; st[sp++] = i - w; } if (i + w < N && core[i + w] && !seen[i + w]) { seen[i + w] = 1; st[sp++] = i + w; } }
    if (nc > maxA) continue; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let j = 0; j < nc; j++) { const i = comp[j], x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (nc > 6 && Math.max(bw, bh) / Math.min(bw, bh) > 2.6) continue;
    // fio de pelo solto na borda da barba ou do cabelo: ponto sem cor numa vizinhança com bastante pelo (casquinha cinza fica no meio de pele)
    let sc = 0, vp = 0, rv = 0, sa = 0; for (let j = 0; j < nc; j++) { const i = comp[j]; sc += P.semCor[i]; vp += P.vizPelo[i]; rv += P.rrViz[i]; sa += P.SAT[i]; }
    if (sc / nc > .5 && vp / nc > .16) continue;
    const sat = sa / nc / P.mSat;
    if (sat < 1.15) {   // não é sangue (sangue, mesmo escuro, é bem mais saturado que a pele)
      // da cor da pele, só um pouco mais escuro (poro, sombra, pele vista entre fios de barba) fica; casquinha destoa muito mais
      if (sat > .72) { let fs = 0; for (let j = 0; j < nc; j++) fs += fo[comp[j]]; if (fs / nc < 2.2 + (50 - (B.a ?? 50)) / 100) continue; }
      // casquinha cinza ou escura (ou fio de pelo): só vale redondinha e no meio de pele, longe de barba e cabelo
      if (vp / nc > .25 || rv / nc < P.mRR * .85 || (nc >= 8 && (Math.max(bw, bh) / Math.min(bw, bh) > 1.8 || nc / (bw * bh) < .45))) continue; }
    for (let j = 0; j < nc; j++) keep[comp[j]] = 1; }
  const pele = B.m !== 'preto', f = Math.max(0, Math.min(1, (B.f ?? 100) / 100)), C = P.cor;
  const out = tela(w, h), og = out.getContext('2d'), img = og.createImageData(w, h), Q = img.data;
  if (pele) {
    // cobre o ponto e a bordinha dele com a cor da pele em volta: média só dos pixels de pele que não são ponto, perto e,
    // onde os pontos são muito juntos, um pouco mais longe
    const cobre = media(keep, w, h, r1 + 1), livre = new Float32Array(N), R = new Float32Array(N), G = new Float32Array(N), Bb = new Float32Array(N);
    for (let i = 0; i < N; i++) if (P.valid[i] && cobre[i] < .01) { livre[i] = 1; R[i] = C[i * 3]; G[i] = C[i * 3 + 1]; Bb[i] = C[i * 3 + 2]; }
    const esc = [rc * 2, rc * 6].map(rr => [media(livre, w, h, rr), media(R, w, h, rr), media(G, w, h, rr), media(Bb, w, h, rr)]);
    for (let i = 0; i < N; i++) { const a = Math.min(1, cobre[i] * 2.4) * f; if (a < .01) continue;
      const e = esc[0][0][i] > .12 ? esc[0] : esc[1], q = e[0][i]; if (q < .02) continue;
      Q[i * 4] = e[1][i] / q; Q[i * 4 + 1] = e[2][i] / q; Q[i * 4 + 2] = e[3][i] / q; Q[i * 4 + 3] = Math.round(a * 255); }
  } else {
    // preto no próprio desenho do ponto, sem engordar: forte no miolo, borda suave de um pixel
    const borda = media(keep, w, h, 1);
    for (let i = 0; i < N; i++) { if (borda[i] < .01) continue; const t = Math.min(1, Math.max(0, (z[i] - (T - .3)) / .8)), a = Math.min(1, Math.max(keep[i] ? .55 + .45 * t * t * (3 - 2 * t) : 0, borda[i] * .6)) * f; if (a < .01) continue;
      Q[i * 4] = 28; Q[i * 4 + 1] = 23; Q[i * 4 + 2] = 22; Q[i * 4 + 3] = Math.round(a * 255); }
  }
  og.putImageData(img, 0, 0); return out;
}

// Devolve a foto a desenhar: a própria foto (modo Normal, ou enquanto calcula) ou uma cópia tratada.
// f = st.fundo ({ sangue: ''|'pele'|'preto', sangueAlcance, sangueForca }). O cálculo roda fora do quadro atual
// (mexer na barra não trava) e chama redesenhar() quando a cópia nova fica pronta; cada cópia nova é outro canvas.
const MEM = new WeakMap();
export function fotoSemSangue(img, f, redesenhar) {
  const modo = f && f.sangue; if (!img || !modo) return img;
  let S = MEM.get(img); if (!S) MEM.set(img, S = { faces: undefined, det: null, preps: null, out: null, tm: 0, quer: '' });
  const B = { m: modo, a: f.sangueAlcance ?? 50, f: f.sangueForca ?? 100 }, key = JSON.stringify(B);
  if (S.out && S.out.key === key) return S.out.c;
  if (S.quer !== key) { S.quer = key; clearTimeout(S.tm);
    S.tm = setTimeout(async () => {
      try {
        if (S.faces === undefined) S.faces = await (S.det ||= rostos(img));
        if (S.quer !== key) return;
        if (!S.preps) S.preps = (S.faces.length ? S.faces : [null]).map(lm => preparar(img, lm));
        const W = larg(img), H = alt(img), c = tela(W, H), g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        for (const P of S.preps) { const t = pintar(P, B); g.drawImage(t, P.x * W, P.y * H, P.w * W, P.h * H); t.width = t.height = 0; }
        const velho = S.out && S.out.c; S.out = { key, c };
        if (velho && velho !== img) setTimeout(() => { velho.width = velho.height = 0; }, 2000);   // libera a memória da cópia anterior (iPhone)
      } catch (e) { console.warn('sangue', e); S.out = { key, c: img }; }
      S.quer = ''; redesenhar();
    }, S.out ? 140 : 0); }
  return S.out ? S.out.c : img;
}
