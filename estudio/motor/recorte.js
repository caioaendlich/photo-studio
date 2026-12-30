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
  quadroRecortado = null;
  try { seg.segment(segIn, r => { const m = r.confidenceMasks?.[0]; if (!m) return; const f = m.getAsFloat32Array(), w = m.width, h = m.height;
      if (mascC.width !== w || mascC.height !== h) { mascC.width = w; mascC.height = h; }
      const id = mascG.createImageData(w, h), d = id.data; for (let i = 0; i < f.length; i++) d[i * 4 + 3] = clamp((f[i] - .3) / .4, 0, 1) * 255;
      mascG.putImageData(id, 0, 0); ok = true; }); }
  catch (e) { console.warn('recorte', e); }
  if (ok) quadroRecortado = atual;
  return ok ? mascC : null;
}
function corDePele(r, g, b) { return r > 95 && g > 40 && b > 20 && r > g && r > b && r - Math.min(g, b) > 15 && Math.abs(r - g) > 15; }

export { segP, seg, segmentador, rostoP, rosto, detectorRosto, OLHO_E, OLHO_D, rIn, rG, pix, pixG, olhosUlt, caixasOlhos, borrarOlhos, segIn, segG, mascC, mascG, fgC, fgG, quadroRecortado, planoObjeto, penumbra, textoEmPlano, mascaraDe, corDePele };
