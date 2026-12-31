import * as PD from '../../video-padrao.js';
import { Muxer, ArrayBufferTarget } from '../../celular/mp4-muxer.mjs';
import { ls, W, H, total, P, V, camadas, ehAD, brollsEm, M, fmt, st } from './estado.js';
import { desenhar, hits, pedirDesenho, tela } from './cena.js';
import { esperar, picoDe, QX, LeitorQuadros, videoDe, prontoV, aacDoArquivo, seekV } from './midia.js';
import { detectorRosto } from './recorte.js';
import { segurarPico } from './voz.js'; import { agendarAudio, aprontarVoz, AC, irPara, sincronizarVideos, porAC } from './som.js';
import { progresso, reg } from './ganchos.js';

const EXP_RES = [['720', 'HD 720p'], ['1080', 'Full HD 1080p'], ['2160', '4K']];
const EXP_FPS = [[24, '24'], [30, '30'], [60, '60']];
const EXP_Q = [['normal', 'Normal'], ['alta', 'Alta'], ['maxima', 'Máxima']];
const EXP_MBPS = { normal: 8, alta: 16, maxima: 28 };   // Mbps em 1080p a 30 qps
function expOp() { let o = {}; try { o = JSON.parse(ls('ms-video-exp') || '{}'); } catch {} return { res: '1080', fps: 60, q: 'alta', ...o }; }
function expCalc(o = expOp()) { const es = +o.res / Math.min(W, H), w = Math.round(W * es / 2) * 2, h = Math.round(H * es / 2) * 2;
  const bps = Math.round(EXP_MBPS[o.q] * 1e6 * (w * h) / (1080 * 1920) * (o.fps >= 50 ? 1.4 : o.fps <= 24 ? .9 : 1) / 1e5) * 1e5;
  return { ...o, es, w, h, bps, mb: (bps + 192000) * total() / 8e6 }; }
async function suportaWebCodecs(e = expCalc()) {
  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined' || typeof VideoFrame === 'undefined') return null;
  let vc = null; for (const codec of ['avc1.640034', 'avc1.640033', 'avc1.64002a', 'avc1.640028', 'avc1.4d0033', 'avc1.42003e']) { const c = { codec, width: e.w, height: e.h, bitrate: e.bps, framerate: e.fps, avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) { vc = c; break; } } catch {} }
  let ac = null; // AAC primeiro (Instagram e iPhone); Opus no MP4 só se o aparelho não tiver AAC
  for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
    try { if ((await AudioEncoder.isConfigSupported(c)).supported) { ac = c; ac.mux = mux; break; } } catch {} }
  return vc && ac ? { vc, ac } : null;
}
function silencioPlanejado() {
  return !!(P.rapido||P.brollTexto) && !P.musica && P.clipes.every(c => c.vol === 0);
}
// Caio, 28/12: LIGHT TOUCH saiu embaixo do nome dele. Mede cada texto como ele aparece e para a exportação antes.
function textosCobertos() {
  if (P.formato !== '9:16') return [];
  const ruins = [];
  for (const tx of P.textos) { if (!tx.texto?.trim()) continue;
    for (const p of [.3, .5, .75]) { desenhar(tx.de + (tx.ate - tx.de) * p, true); if (PD.cobertos(hits.filter(h => h.id === tx.id), W, H).length) { ruins.push(tx); break; } } }
  pedirDesenho(); return ruins;
}
let rvfcOk = true;
const sigC = document.createElement('canvas');
sigC.width = 16;
sigC.height = 16;
const sigG = sigC.getContext('2d', { willReadFrequently: true });
function assinatura(v) { try { sigG.drawImage(v, 0, 0, 16, 16); const d = sigG.getImageData(0, 0, 16, 16).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] + 3 * d[i + 1] + d[i + 2]) | 0; return h; } catch { return 0; } }
async function seekExato(v, t) { // busca e espera o quadro novo estar de fato pintado (senão o arquivo sai com quadros repetidos)
  if (Math.abs(v.currentTime - t) < 0.002 && v.readyState >= 2) return;
  let pintou = null; if (rvfcOk && v.requestVideoFrameCallback) pintou = new Promise(r => { let ok = false; v.requestVideoFrameCallback(() => { if (!ok) { ok = true; r(true); } }); setTimeout(() => { if (!ok) { ok = true; r(false); } }, 350); });
  v.currentTime = t; await esperar(v, 'seeked', 4000);
  if (!pintou) { // sem requestVideoFrameCallback: espera a imagem do vídeo mudar (até ~300 ms; cena parada sai assim mesmo)
    let a = assinatura(v), n = 0; while (v._assin && a === v._assin && n < 12) { await new Promise(r => setTimeout(r, 25)); a = assinatura(v); n++; }
    if (n) seekExato.esperas = (seekExato.esperas || 0) + 1; v._assin = a; return; }
  if (pintou) { const veio = await pintou; seekExato.n = (seekExato.n || 0) + 1; if (!veio) seekExato.f = (seekExato.f || 0) + 1; if (seekExato.n === 6 && seekExato.f >= 5) { rvfcOk = false; reg('exportação: o aparelho não avisa o quadro pintado; seguindo só pelo fim da busca'); } }
}
async function exportarQuadros({ vc, ac }, e) {
  if ([...P.clipes, ...(P.camadas || [])].some(c => c.olhos) && !(await detectorRosto())) throw new Error('Não consegui carregar o detector de rosto para borrar os olhos. Exportação cancelada para não sair rosto sem borrar.');
  const T = Math.min(total(), e.limite || 1e9), fps = e.fps, N = Math.max(1, Math.round(T * fps)), sr = 48000; let nAud = 0, nVid = 0, buscas = 0, iguais = 0, primIgual = 0;
  const mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: e.w, height: e.h, frameRate: fps }, audio: { codec: ac.mux, numberOfChannels: 2, sampleRate: sr }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let falha = null;
  const ve = new VideoEncoder({ output: (c, m) => { nVid++; mux.addVideoChunk(c, m); }, error: err => falha = err }); ve.configure(vc);
  // Caio 03/12/2026 18:55: no iPhone a prévia tinha som e o arquivo baixado saía mudo, com o som misturado e codificado (1178 pacotes AAC).
  // O Safari pode entregar o AAC com cabeçalho ADTS e sem a descrição do decodificador; no MP4 o pacote precisa ir cru e com a descrição
  // (AudioSpecificConfig). Aqui o cabeçalho sai e a descrição é garantida (AAC-LC, 48 kHz, estéreo = 0x11 0x90).
  const ASC = new Uint8Array([0x11, 0x90]); let audDiag = null;
  const ae = new AudioEncoder({ output: (c, m) => { nAud++;
    if (ac.mux !== 'aac') { mux.addAudioChunk(c, m); return; }
    const d = new Uint8Array(c.byteLength); c.copyTo(d); const adts = d.length > 9 && d[0] === 0xFF && (d[1] & 0xF6) === 0xF0, desc = m?.decoderConfig?.description;
    if (!audDiag) audDiag = { descricao: desc ? (desc.byteLength ?? desc.length ?? '?') + ' bytes' : 'ausente', adts, inicio: Array.from(d.slice(0, 4), x => x.toString(16).padStart(2, '0')).join(' ') };
    const meta = desc && !adts ? m : { ...(m || {}), decoderConfig: { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: 2, ...(m?.decoderConfig || {}), description: ASC } };
    const pac = adts ? new EncodedAudioChunk({ type: 'key', timestamp: c.timestamp, duration: c.duration ?? Math.round(1024 * 1e6 / sr), data: d.subarray((d[1] & 1) ? 7 : 9) }) : c;
    mux.addAudioChunk(pac, meta); }, error: err => falha = err });
  const { mux: _m, ...acfg } = ac; if (ac.mux === 'aac') acfg.aac = { format: 'aac' }; ae.configure(acfg);
  // som: o mesmo grafo da prévia, renderizado fora do tempo real
  progresso('Exportando', 'Misturando o som…', 0);
  const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(T * sr) + 1, sr);
  agendarAudio(oc, 0, 0, oc.destination); const ab = await oc.startRendering(), pico = picoDe(ab);
  const L0 = ab.getChannelData(0), L1 = ab.numberOfChannels > 1 ? ab.getChannelData(1) : L0, bloco = 4800;
  { const p = segurarPico(L1 === L0 ? [L0] : [L0, L1]); if (p > .94) reg('exportação: pico do som em ' + p.toFixed(2) + ', segurado em 0,94'); }
  for (let i = 0; i < ab.length; i += bloco) { const n = Math.min(bloco, ab.length - i), d = new Float32Array(n * 2); d.set(L0.subarray(i, i + n), 0); d.set(L1.subarray(i, i + n), n);
    const a = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / sr), data: d }); ae.encode(a); a.close(); }
  await ae.flush(); if (falha) throw falha; if (!nAud) throw new Error('o aparelho não gerou a faixa de som');
  // imagem: cada quadro no tempo exato; só busca no vídeo quando o quadro da fonte muda (fonte de 30 qps em arquivo de 60)
  const t0 = performance.now(), ult = {}, LX = {}; seekExato.n = seekExato.f = seekExato.esperas = 0; Object.values(V).forEach(v => { v._assin = null; });
  for (let k = 0; k < N; k++) {
    if (st.cancelar) { try { ve.close(); ae.close(); } catch {} for (const x in LX) LX[x]?.fechar?.(); for (const id in QX) delete QX[id]; return null; } if (falha) throw falha;
    const t = Math.min(T - 1e-3, k / fps);
    for (const l of [...camadas(t).filter(l => !ehAD(l.c)), ...brollsEm(t)]) { const passo = 1 / (M[l.c.media]?.fps || 30), q = Math.floor(l.local / passo + 1e-6), mm = M[l.c.media];
      if (mm?.proxBlob && !LX.falhou) { try { const lt = LX[l.c.id] || (LX[l.c.id] = new LeitorQuadros(mm.proxBlob)); if (!lt.aberto) await lt.abrir();
          if (ult[l.c.id] !== q) { ult[l.c.id] = q; buscas++; QX[l.c.id] = await lt.quadroEm(l.local); } continue; }
        catch (e) { LX.falhou = true; reg('exportação: leitura direta falhou (' + (e?.message || e) + '), voltando a buscar no vídeo'); for (const id in QX) delete QX[id]; delete ult[l.c.id]; } }
      const v = videoDe(l.c); if (!v.paused) v.pause(); await prontoV(v);
      if (ult[l.c.id] !== q) { ult[l.c.id] = q; buscas++; await seekExato(v, Math.min(l.local + .001, Math.max(0,v.duration-.0001)));
        if(v.seeking)await esperar(v,'seeked',2000);
        if(v.readyState<2)await esperar(v,'loadeddata',2000);
        if(v.seeking||v.readyState<2)throw Error('O take ainda não entregou a imagem em '+fmt(t)+'. Reabra a mídia e tente novamente.');
        const sg = assinatura(v); if (v._sgExp === sg) { iguais++; if (!primIgual) primIgual = l.ini + l.local; } v._sgExp = sg; } }   // diagnóstico: imagem igual à da busca anterior = quadro congelado
    desenhar(t, true);
    const fr = new VideoFrame(tela, { timestamp: Math.round(k * 1e6 / fps), duration: Math.round(1e6 / fps) }); ve.encode(fr, { keyFrame: k % (fps * 2) === 0 }); fr.close();
    while (ve.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 4));
    if (k % 3 === 0) { const gasto = (performance.now() - t0) / 1000, falta = gasto / (k + 1) * (N - k - 1);
      progresso('Exportando', `Quadro ${k + 1} de ${N} · faltam ~${Math.ceil(falta)} s`, (k + 1) / N); }
  }
  const direto = Object.keys(LX).filter(k => k !== 'falhou').length, rein = Object.values(LX).reduce((a, x) => a + (x?.reinicios || 0), 0);
  for (const k in LX) LX[k]?.fechar?.(); for (const id in QX) delete QX[id];
  if (direto) reg('exportação: quadros lidos direto da cópia em ' + direto + ' clipe(s), ' + rein + ' reinício(s) do decodificador');
  progresso('Exportando', 'Fechando o arquivo…', 1);
  await ve.flush(); mux.finalize(); if (falha) throw falha;
  if (seekExato.esperas) reg('exportação: ' + seekExato.esperas + ' quadros precisaram esperar a imagem nova');
  return { blob: new Blob([mux.target.buffer], { type: 'video/mp4' }), info: { som: { pico, pacotes: nAud, codec: ac.mux, aac: audDiag }, quadros: nVid, buscas, iguais, primIgual, fonte: [...new Set(P.clipes.map(c => M[c.media]?.prox ? 'cópia' : 'original'))].join('+') } };
}
async function conferirSom(blob, codec) { // abre o arquivo exportado e mede o som; nunca segura a entrega mais de 8 s (WebKit pode não responder)
  return Promise.race([conferirSom0(blob, codec), new Promise(ok => setTimeout(() => ok({ ok: null, motivo: 'conferência do som sem resposta' }), 8000))]);
}
async function conferirSom0(blob, codec) {
  try {
    if (codec === 'opus' && blob.size > 32000000) return { ok:null, motivo:'MP4 grande para decodificar inteiro' };
    const adts = codec === 'opus' ? await blob.arrayBuffer() : await aacDoArquivo(blob, {});
    if (!adts) return { ok: codec === 'aac' ? false : null, motivo: 'faixa AAC não identificada' };
    const ac = AC || new (window.AudioContext || window.webkitAudioContext)(), le = d => new Promise((ok, no) => { const r = ac.decodeAudioData(d, ok, no); if (r && r.then) r.then(ok, no); });
    // O Safari às vezes recusa a faixa solta e lê o arquivo inteiro sem problema.
    let b, como = 'faixa'; try { b = await le(adts); } catch (e) { if (blob.size > 160e6) throw e || new Error('faixa recusada'); como = 'arquivo'; b = await le(await blob.arrayBuffer()); }
    return { ok: picoDe(b) >= .002, pico: picoDe(b), dur: b.duration, como }; } catch (err) { return { ok: null, motivo: String(err?.message || err || 'o aparelho não leu a faixa') }; }
}
async function exportarTempoReal(e) { // aparelho sem WebCodecs: toca do começo ao fim gravando a tela
  const tipos = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const tipo = tipos.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!tipo) throw new Error('Este navegador não grava vídeo. Atualize o iOS.');
  if (!AC) porAC(new (window.AudioContext || window.webkitAudioContext)()); await AC.resume();
  const dest = AC.createMediaStreamDestination(), T = total();
  const fluxo = new MediaStream([...tela.captureStream(e.fps).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const rec = new MediaRecorder(fluxo, { mimeType: tipo, videoBitsPerSecond: e.bps }), partes = []; rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const pronto = new Promise(ok => rec.onstop = ok);
  irPara(0); for (const l of camadas(0)) { const v = videoDe(l.c); await prontoV(v); await seekV(v, l.local); }
  aprontarVoz(); rec.start(500); const quando = AC.currentTime + .1, fontes = agendarAudio(AC, 0, quando, dest);
  await new Promise(fim => { const passo = () => { const t = AC.currentTime - quando;
    if (st.cancelar || t >= T) { fontes.forEach(s => { try { s.stop(); } catch {} }); Object.values(V).forEach(v => v.pause()); return fim(); }
    if (t >= 0) { sincronizarVideos(t); desenhar(t, true); progresso('Gravando', 'Tocando o vídeo para gravar · não troque de tela', t / T); }
    requestAnimationFrame(passo); }; requestAnimationFrame(passo); });
  setTimeout(() => rec.stop(), 200); await pronto; if (st.cancelar) return null;
  return { blob: new Blob(partes, { type: tipo.split(';')[0] }), info: { w: tela.width, h: tela.height, fps: fluxo.getVideoTracks()[0].getSettings().frameRate || e.fps, bps: e.bps } };
}

export { EXP_RES, EXP_FPS, EXP_Q, EXP_MBPS, expOp, expCalc, suportaWebCodecs, silencioPlanejado, textosCobertos, rvfcOk, sigC, sigG, assinatura, seekExato, exportarQuadros, conferirSom, conferirSom0, exportarTempoReal };
