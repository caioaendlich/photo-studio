import { st, H, W, brollsEm, clamp } from './estado.js';
import { tela, pedirDesenho, ES, ctx, luzTipografica } from './cena.js';
import { desenharTexto } from './texto.js';
import { reg } from './ganchos.js';

let segP = null;
let seg = null;
function segmentador() {
  return segP ||= (async () => {
    try {
      const base = new URL('../../celular/mp', import.meta.url).href;
      const { FilesetResolver, ImageSegmenter } = await import('../../celular/mp/vision_bundle.mjs');
      let wasm = base; try { const r = await fetch(base + '/vision_wasm_internal.wasm', { method: 'HEAD' }); if (!r.ok) throw 0; } catch { wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'; }
      const fs = await FilesetResolver.forVisionTasks(wasm);
      const op = d => ({ baseOptions: { modelAssetPath: base + '/selfie_segmenter.tflite', delegate: d }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
      try { seg = await ImageSegmenter.createFromOptions(fs, op('GPU')); } catch { seg = await ImageSegmenter.createFromOptions(fs, op('CPU')); }
      return seg;
    } catch (e) { console.warn('recorte da pessoa', e); reg('recorte FALHOU: ' + (e?.message || e)); return null; }
  })();
}
let rostoP = null;
let rosto = null;
function detectorRosto() {
  return rostoP ||= (async () => {
    try { const base = new URL('../../celular/mp', import.meta.url).href, { FilesetResolver, FaceLandmarker } = await import('../../celular/mp/vision_bundle.mjs');
      let wasm = base; try { const r = await fetch(base + '/vision_wasm_internal.wasm', { method: 'HEAD' }); if (!r.ok) throw 0; } catch { wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'; }
      const fs = await FilesetResolver.forVisionTasks(wasm), op = d => ({ baseOptions: { modelAssetPath: base + '/face_landmarker.task', delegate: d }, runningMode: 'IMAGE', numFaces: 4 });
      try { rosto = await FaceLandmarker.createFromOptions(fs, op('GPU')); } catch { rosto = await FaceLandmarker.createFromOptions(fs, op('CPU')); }
      return rosto; } catch (e) { reg('olhos: detector FALHOU ' + (e?.message || e)); return null; } })();
}
const OLHO_E = [33, 133, 159, 145, 160, 144, 158, 153, 246, 7];
const OLHO_D = [263, 362, 386, 374, 387, 373, 385, 380, 466, 249];
const rIn = document.createElement('canvas');
const rG = rIn.getContext('2d');
const pix = document.createElement('canvas');
const pixG = pix.getContext('2d');
let olhosUlt = null;
function caixasOlhos(t, modo) { // faixas dos olhos de cada rosto, em unidades do quadro (W × H)
  if (!rosto) return []; if (olhosUlt && st.tocando && Math.abs(olhosUlt.t - t) < .07 && olhosUlt.modo === modo) return olhosUlt.cx;
  const sw = 384, sh = Math.round(384 * H / W); if (rIn.width !== sw || rIn.height !== sh) { rIn.width = sw; rIn.height = sh; }
  rG.drawImage(tela, 0, 0, sw, sh); let faces = [];
  try { faces = rosto.detect(rIn).faceLandmarks || []; } catch {}
  let cx = faces.map(f => { const pts = [...OLHO_E, ...OLHO_D].map(i => f[i]); const xs = pts.map(p => p.x * W), ys = pts.map(p => p.y * H);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = (x1 - x0) * .22, my = Math.max((y1 - y0) * .9, (x1 - x0) * .14);
    return { x: x0 - mx, y: y0 - my, w: x1 - x0 + 2 * mx, h: y1 - y0 + 2 * my, cy: (y0 + y1) / 2 }; });
  if (modo === 'baixo' && cx.length > 1) cx = [cx.reduce((a, b) => b.cy > a.cy ? b : a)];
  if (modo === 'cima' && cx.length > 1) cx = [cx.reduce((a, b) => b.cy < a.cy ? b : a)];
  olhosUlt = { t, modo, cx }; return cx;
}
function borrarOlhos(t, cs) {
  const bs = brollsEm(t), topo = bs.length ? bs[bs.length - 1].c : cs.length ? cs[cs.length - 1].c : null, modo = topo?.olhos; if (!modo) return;
  if (!rosto) { detectorRosto().then(r => r && pedirDesenho()); return; }
  for (const b of caixasOlhos(t, modo)) { const n = Math.max(4, Math.round(b.w / 40)), m = Math.max(2, Math.round(n * b.h / b.w));
    if (pix.width !== n || pix.height !== m) { pix.width = n; pix.height = m; } pixG.imageSmoothingEnabled = true;
    pixG.drawImage(tela, b.x * ES, b.y * ES, b.w * ES, b.h * ES, 0, 0, n, m);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, 7); ctx.clip();
    ctx.drawImage(pix, b.x, b.y, b.w, b.h); ctx.restore(); }
}
const segIn = document.createElement('canvas');
const segG = segIn.getContext('2d', { willReadFrequently: true });
const mascC = document.createElement('canvas');
const mascG = mascC.getContext('2d');
const fgC = document.createElement('canvas');
const fgG = fgC.getContext('2d');
let quadroRecortado = null;
// O recorte intercepta a luz apenas na tinta. A imagem e a legenda ficam fora deste plano.
const planoObjeto = document.createElement('canvas');
const penumbra = document.createElement('canvas');
function textoEmPlano(tx,t,i,mask,volume=null) {
  const w=tela.width, h=tela.height;
  if (fgC.width!==w || fgC.height!==h) { fgC.width=w; fgC.height=h; }
  fgG.setTransform(1,0,0,1,0,0); fgG.clearRect(0,0,w,h);
  fgG.save(); fgG.setTransform(ctx.getTransform());
  desenharTexto(tx,t,i,fgG);
  fgG.restore();
  if (!mask) {
    const g=planoObjeto.getContext('2d');
    if (planoObjeto.width!==w || planoObjeto.height!==h) { planoObjeto.width=w; planoObjeto.height=h; }
    g.clearRect(0,0,w,h); g.beginPath();
    tx.poligono.forEach(([x,y],j)=>j ? g.lineTo(x*w,y*h) : g.moveTo(x*w,y*h));
    g.closePath(); g.fill(); mask=planoObjeto;
  }
  fgG.save();
  if(!volume&&tx.anim==='cineBroll'&&tx.roteiro?.automatico&&tx.roteiro.entrada){
    // Dissolver apenas a oclusão, antes do repouso. A máscara manual é soberana.
    const fase=Math.min((t-tx.de)/tx.roteiro.entrada,tx.roteiro.chegada?(tx.ate-t)/tx.roteiro.saida:Infinity);
    fgG.globalAlpha=clamp((1-fase)/.32,0,1);
  }
  if (tx.sombraPlano!=='off') {
    const profunda=tx.sombraPlano==='fundo', luz=luzTipografica;
    const sw=Math.min(400,w), sh=Math.round(sw*h/w), k=sw/1080;
    if (penumbra.width!==sw || penumbra.height!==sh) { penumbra.width=sw; penumbra.height=sh; }
    const g=penumbra.getContext('2d');
    g.clearRect(0,0,sw,sh); g.save();
    // Cada passe usa somente o alfa da máscara, sem pintar sua silhueta.
    function projetar(dist,raio,alfa) {
      if(volume){
        const z=volume.distancia;
        dist*=.35+z;raio*=.40+z*.85;
        alfa*=(.94-.22*z)*(.42+.58*volume.passagem);
      }
      g.shadowBlur=raio*k;
      g.shadowOffsetX=sw*2-luz.x*dist*k;
      g.shadowOffsetY=-luz.y*dist*k*.73;
      g.shadowColor='rgba(5,6,10,'+alfa+')';
      g.drawImage(mask,-sw*2,0,sw,sh);
    }
    projetar(0,profunda ? 82 : 32,profunda ? .66 : .43);
    projetar(profunda ? 48 : 20,profunda ? 52 : 25,profunda ? .58 : .45);
    projetar(5,8,profunda ? .22:.32);
    g.restore();
    fgG.globalCompositeOperation='source-atop';
    fgG.drawImage(penumbra,0,0,w,h);
  }
  // A sombra de contato continua no repouso. Travessias só podem esconder
  // tinta no tempo livre, nunca no intervalo prometido para leitura.
  if(volume)fgG.globalAlpha=volume.passagem;
  fgG.globalCompositeOperation='destination-out';
  fgG.drawImage(mask,0,0,w,h); fgG.restore();
  ctx.drawImage(fgC,0,0,W,H);
}
// Segunda leitura, de perto, da cabeça e dos ombros. O modelo enxerga o quadro inteiro espremido em 256 pontos: de corpo inteiro a
// cabeça virava um borrão e a planta atrás do cabelo entrava como se fosse dele (31/12/2026). De perto o contorno sai limpo.
const pertoC = document.createElement('canvas'), pertoG = pertoC.getContext('2d'), alfaC = document.createElement('canvas'), alfaG = alfaC.getContext('2d'), juntaC = document.createElement('canvas'), juntaG = juntaC.getContext('2d'); let custoPerto = 0, semPerto = 0;
function lugarDoTronco(f, w, h) { // topo da pessoa, centro e largura dos ombros, em frações
  let topo = -1, x0 = 0, x1 = 0, sx = 0, n = 0; for (let j = 0; j < h; j++) { let a = -1, b = -1; const L = j * w; for (let i = 0; i < w; i++) if (f[L + i] > .55) { if (a < 0) a = i; b = i; } if (a < 0 || b - a < w * .03) continue; if (topo < 0) { topo = j; x0 = a; x1 = b; } if (j > topo + h * .3) break; x0 = Math.min(x0, a); x1 = Math.max(x1, b); sx += (a + b) / 2; n++; }
  return topo < 0 ? null : { y: topo / h, x: sx / n / w, l: (x1 - x0) / w };
}
function refinar(fonte, q, exportando) {
  if (!exportando && st.tocando && custoPerto > 11 && semPerto++ % 90) return;   // aparelho lento: na prévia tocando fica só a leitura geral; parado e na exportação, sempre as duas
  const t0 = performance.now(), fw = fonte.width, fh = fonte.height; let lado = Math.min(fw, fh, Math.max(fw * .5, q.l * fw * 2.1)); if (!(lado > 40)) return; const x = clamp(q.x * fw - lado / 2, 0, fw - lado), y = clamp(q.y * fh - lado * .13, 0, fh - lado);
  if (lado > fh * .93) return; pertoC.width = pertoC.height = 256; pertoG.drawImage(fonte, x, y, lado, lado, 0, 0, 256, 256); let ok = false;
  seg.segment(pertoC, r => { const m = r.confidenceMasks?.[0]; if (!m) return; const f = m.getAsFloat32Array(), w = m.width, h = m.height; if (alfaC.width !== w || alfaC.height !== h) { alfaC.width = w; alfaC.height = h; } const id = alfaG.createImageData(w, h), d = id.data; let s = 0; for (let i = 0; i < f.length; i++) { const a = clamp((f[i] - .3) / .4, 0, 1); s += a; d[i * 4 + 3] = a * 255; } if (s < w * h * .03) return; alfaG.putImageData(id, 0, 0); ok = true; });
  custoPerto += (performance.now() - t0 - custoPerto) * .12; if (!ok) return;
  // As duas leituras se encontram numa emenda macia. Borda que coincide com a borda do quadro não precisa de emenda.
  const W2 = Math.min(432, Math.max(mascC.width, 384)), H2 = Math.round(W2 * mascC.height / mascC.width), k = W2 / fw, X = x * k, Y = y * k * (H2 / (fh * k)), L = lado * k, A = lado * H2 / fh, e = .12;
  const janela = alvo => { alvo.save(); alvo.globalCompositeOperation = 'destination-in'; for (const [gx, de, ate] of [[0, x <= 1, x + lado >= fw - 1], [1, y <= 1, y + lado >= fh - 1]]) { const g = gx ? alvo.createLinearGradient(0, Y, 0, Y + A) : alvo.createLinearGradient(X, 0, X + L, 0); g.addColorStop(0, de ? '#000' : 'transparent'); g.addColorStop(e, '#000'); g.addColorStop(1 - e, '#000'); g.addColorStop(1, ate ? '#000' : 'transparent'); alvo.fillStyle = g; alvo.fillRect(X, Y, L, A); } alvo.restore(); };
  for (const c of [juntaC, somaC]) if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; } juntaG.clearRect(0, 0, W2, H2); somaG.clearRect(0, 0, W2, H2);
  juntaG.imageSmoothingQuality = 'high'; juntaG.drawImage(mascC, 0, 0, W2, H2); somaG.fillStyle = '#000'; somaG.fillRect(X, Y, L, A); janela(somaG); juntaG.globalCompositeOperation = 'destination-out'; juntaG.drawImage(somaC, 0, 0); juntaG.globalCompositeOperation = 'source-over';
  somaG.clearRect(0, 0, W2, H2); somaG.imageSmoothingQuality = 'high'; somaG.drawImage(alfaC, X, Y, L, A); janela(somaG); juntaG.globalCompositeOperation = 'lighter'; juntaG.drawImage(somaC, 0, 0); juntaG.globalCompositeOperation = 'source-over';
  mascC.width = W2; mascC.height = H2; mascG.drawImage(juntaC, 0, 0);
}
const somaC = document.createElement('canvas'), somaG = somaC.getContext('2d');
function mascaraDe(fonte, sw, sh, exportando) { // máscara da pessoa (alfa) a partir de um quadro
  if (!seg) return null; if (segIn.width !== sw || segIn.height !== sh) { segIn.width = sw; segIn.height = sh; }
  segG.drawImage(fonte, 0, 0, sw, sh);
  // Antes dos textos. Compara a entrada real, inclusive após zoom, troca de mídia ou seek.
  let atual = null, ok = false;
  if (!exportando) {
    const pixels = segG.getImageData(0, 0, sw, sh).data;
    atual = { sw, sh, rgba: new Uint32Array(pixels.buffer, pixels.byteOffset, sw * sh) };
    if (quadroRecortado?.sw === sw && quadroRecortado.sh === sh) {
      const anterior = quadroRecortado.rgba;
      let i = 0;
      while (i < anterior.length && anterior[i] === atual.rgba[i]) i++;
      if (i === anterior.length) return mascC;
    }
  }
  quadroRecortado = null; let aperto = null;
  try { seg.segment(segIn, r => { const m = r.confidenceMasks?.[0]; if (!m) return; const f = m.getAsFloat32Array(), w = m.width, h = m.height;
      if (mascC.width !== w || mascC.height !== h) { mascC.width = w; mascC.height = h; }
      const id = mascG.createImageData(w, h), d = id.data; for (let i = 0; i < f.length; i++) d[i * 4 + 3] = clamp((f[i] - .3) / .4, 0, 1) * 255;
      mascG.putImageData(id, 0, 0); ok = true; if (w * h < 7e5) aperto = f && lugarDoTronco(f, w, h); }); if (ok && aperto) refinar(fonte, aperto, exportando); }
  catch (e) { console.warn('recorte', e); }
  if (ok) quadroRecortado = atual;
  return ok ? mascC : null;
}
function corDePele(r, g, b) { return r > 95 && g > 40 && b > 20 && r > g && r > b && r - Math.min(g, b) > 15 && Math.abs(r - g) > 15; }

export { segP, seg, segmentador, rostoP, rosto, detectorRosto, OLHO_E, OLHO_D, rIn, rG, pix, pixG, olhosUlt, caixasOlhos, borrarOlhos, segIn, segG, mascC, mascG, fgC, fgG, quadroRecortado, planoObjeto, penumbra, textoEmPlano, mascaraDe, corDePele };
