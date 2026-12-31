import { Muxer, ArrayBufferTarget } from '../../celular/mp4-muxer.mjs';
import { P, st, total, novoId, ZERO, M, layout, H, W, ehAD, clamp, V, camadas, brollsEm, projAtual, selObj } from './estado.js';
import { vestirCena } from '../padroes.js';
import { irPara, chegouQuadro, AC } from './som.js';
import { guardarArquivo, lerMidia, refazLer, guardarLeve } from './guarda.js';
import { AD_T, pedirDesenho } from './cena.js';
import { status, commit, selecionar, atualizarTudo, aviso, salvarDepois, desenharTL, avisoPreparo, progresso, pedirArquivo, reg } from './ganchos.js';

const caixaVideos = document.createElement('div');
// Caio 09/12/2026 19:14: prévia travando e exportação com imagem parada. O Safari trata vídeo de 1 px quase transparente como
// invisível: pausa sozinho, não pinta o quadro novo depois da busca e não avisa o quadro (requestVideoFrameCallback).
// A caixa agora tem tamanho real dentro da tela, atrás do app (z-index -1), e cada vídeo ocupa a caixa inteira.
caixaVideos.style.cssText = 'position:fixed;left:0;bottom:0;width:180px;height:320px;overflow:hidden;opacity:.02;pointer-events:none;z-index:-1';
document.body.appendChild(caixaVideos);
async function adicionarBrolls(fs) {
  fs = [...fs].filter(f => /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name)); if (!fs.length) return;
  P.camadas = P.camadas || []; let t = st.t, ult = null;
  for (const f of fs) { status('Abrindo o B-roll…', false, 0);
    try { const m = await adicionarMidia(f), d = Math.min(2.5, m.dur), fimSeq = total();
      const de = Math.min(t, Math.max(0, fimSeq - .3)), b = { id: novoId('b'), media: m.id, de, ate: Math.min(de + d, Math.max(de + .3, fimSeq)), ini: 0, vel: 1, vol: 0, fade: .15,
        modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0, adj: { ...ZERO }, look: 0 };
      { const base = camadas(de)[0]?.c; if (base && !ehAD(base)) vestirCena(base, b, true); }   // a cor do B-roll acompanha a do vídeo
      P.camadas.push(b); t = b.ate; ult = b; } catch (e) { status(e.message, true); } }
  status(''); commit(); if (ult) selecionar({ tipo: 'broll', id: ult.id }); atualizarTudo(); if (ult) irPara(ult.de + Math.min(.4, (ult.ate - ult.de) / 2));
}
// Antes e depois: bloco com duas fotos na sequência; os rótulos ANTES e DEPOIS são textos comuns (editáveis) presos ao bloco.
async function adicionarImagem(file, guardar = true, idFixo) {
  const id = idFixo || novoId('m'), url = URL.createObjectURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui abrir a foto ' + (file.name || ''))); i.src = url; });
  const m = { id, file, url, img, nome: file.name || 'foto', dur: 1e6, vw: img.naturalWidth, vh: img.naturalHeight, thumbs: [{ t: 0, src: url }], buf: null, imagem: true };
  M[id] = m; if (guardar) guardarArquivo('midia:' + id, { file, nome: m.nome, imagem: true }).catch(() => {});
  return m;
}
const AD_ESTILOS = [['cortina', 'Cortina'], ['corte', 'Corte com flash'], ['difracao', 'Difração'], ['giro', 'Giro'], ['lado', 'Lado a lado']];
async function novoAntesDepois(files) {
  const fs = [...files].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name)).slice(0, 2);
  if (fs.length < 2) return aviso('Antes e depois', 'Escolha as duas fotos juntas: primeiro a de antes, depois a de depois. Se vierem trocadas, use "Trocar antes e depois".');
  try { const a = await adicionarImagem(fs[0]), d = await adicionarImagem(fs[1]), o = selObj();
    const pos = o && st.sel?.tipo === 'clipe' ? P.clipes.indexOf(o) + 1 : P.clipes.length;
    const c = { id: novoId('c'), tipo: 'ad', media: a.id, depois: d.id, ini: 0, fim: 4, vel: 1, vol: 0, fIn: 0, fOut: 0, modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0,
      adj: { ...ZERO }, look: 0, tr: { tipo: 'nenhuma', d: .5 }, ad: { estilo: 'cortina' } };
    P.clipes.splice(pos, 0, c); rotulosAD(c, true); commit(); atualizarTudo(); selecionar({ tipo: 'clipe', id: c.id });
    const L = layout().find(l => l.c.id === c.id); irPara(L.ini + .05);
  } catch (e) { aviso('Antes e depois', String(e?.message || e)); }
}
function rotulosAD(c, criar) { // cria ou reposiciona os textos ANTES e DEPOIS do bloco
  const L = layout().find(l => l.c.id === c.id); if (!L) return; const T = AD_T[c.ad.estilo] || AD_T.cortina, lado = c.ad.estilo === 'lado';
  for (const papel of ['antes', 'depois']) { let tx = P.textos.find(t => t.ad?.clip === c.id && t.ad.papel === papel);
    if (!tx && !criar) continue;
    if (!tx) { tx = { id: novoId('t'), texto: papel.toUpperCase(), fonte: 5, tam: 46, cor: '#ffffff', cor2: '#000000', estilo: 'suave', alinh: 'center', caixaAlta: true, larg: .6, rot: 0, anim: 'surgir', saida: 'sumir', x: .5, y: .17, ad: { clip: c.id, papel } }; P.textos.push(tx); }
    const [p0, p1] = T[papel]; tx.de = L.ini + p0 * L.d; tx.ate = L.ini + p1 * L.d;
    if (lado) { const vert = H > W; tx.x = vert ? .5 : papel === 'antes' ? .25 : .75; tx.y = vert ? (papel === 'antes' ? .17 : .57) : .17; } }
}
function sincronizarRotulos() { // rótulo acompanha o bloco; bloco apagado leva os rótulos
  P.textos = P.textos.filter(t => !t.ad || P.clipes.some(c => c.id === t.ad.clip));
  for (const c of P.clipes) if (ehAD(c)) rotulosAD(c, false);
  const rc = P.clipes.find(c => c.respiro), Lr = rc && layout().find(l => l.c.id === rc.id);   // título do respiro acompanha o B-roll do respiro
  for (const t of P.textos) if (t.respiro) { if (!Lr) delete t.respiro; else { t.de = Lr.ini; t.ate = Lr.ini + Lr.d; } }
}
function abrirVideo(url, nome) { // iPhone: vídeo na página, load() explícito e prazo em tudo
  return new Promise((ok, falha) => {
    const v = document.createElement('video');
    v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.muted = true; v.preload = 'auto';
    caixaVideos.appendChild(v);
    let feito = false; const fim = (e) => { if (feito) return; feito = true; clearTimeout(lim); e ? (v.remove(), falha(e)) : ok(v); };
    const lim = setTimeout(() => fim(new Error('O aparelho não abriu ' + nome + ' a tempo.')), 20000);
    v.onloadeddata = () => fim(); v.onerror = () => fim(new Error('Não consegui abrir ' + nome + '.'));
    v.src = url; v.load();
  });
}
function esperar(v, ev, ms = 2500) { return new Promise(r => { let ok = false; const f = () => { if (ok) return; ok = true; v.removeEventListener(ev, f); r(); }; v.addEventListener(ev, f); setTimeout(f, ms); }); }
async function seekV(v, t) { if (Math.abs(v.currentTime - t) < 0.002 && v.readyState >= 2) return; v.currentTime = t; await esperar(v, 'seeked'); }
async function adicionarMidia(file, guardar = true, idFixo, adiarImagem = false) {
  const id = idFixo || novoId('m'), url = URL.createObjectURL(file);
  let v;
  try { v = await abrirVideo(url, file.name || 'o vídeo'); }
  catch (erro) {
    URL.revokeObjectURL(url);
    throw erro;
  }
  reg('vídeo: ' + (file.size / 1e6).toFixed(0) + ' MB, ' + v.videoWidth + 'x' + v.videoHeight + ', ' + (v.duration || 0).toFixed(1) + ' s, ' + (file.type || '?'));
  const m = { id, file, url, nome: file.name || 'vídeo', dur: isFinite(v.duration) && v.duration > 0 ? v.duration : 10, vw: v.videoWidth, vh: v.videoHeight, thumbs: [], buf: undefined };
  // Projeto cortado antes de 31/12 guarda os cortes no relógio antigo do som. Ele continua abrindo igual; só vídeo novo usa o som no ponto certo.
  if (idFixo) m.somVelho = !st.somCerto?.[id]; else (P.somCerto ||= {})[id] = 1;
  M[id] = m; v.remove();
  if (guardar) m.guardando = guardarArquivo('midia:' + id, { file, nome: m.nome }).then(() => true, e => { if (M[id] === m) avisoPreparo('sem-guardar'); m.naoGuardou = String(e?.message || e); return false; });
  if (adiarImagem) m.imagemPendente = true;
  else iniciarImagem(m);
  return m;
}
async function iniciarImagem(m) {
  delete m.imagemPendente;
  if (precisaLeve(m)) { m._fazendoLeve = true; m._leveProg = 0;   // já preparado em outra abertura: entra na hora
    const g = await refazLer('leve:' + m.id).catch(() => null); if (g?.bytes) g.blob = new Blob([g.bytes], { type: 'video/mp4' }); m._fazendoLeve = false; if (M[m.id] !== m) return;
    if (g?.blob?.size) { m.proxBlob = g.blob; m.prox = URL.createObjectURL(g.blob); m.thumbs = g.thumbs || []; m.capa = g.capa; if (g.fps) m.fps ||= g.fps; reg('cópia leve guardada: ' + m.nome); trocarParaLeve(m); desenharTL(); avisoPreparo(); return; } }
  if (precisaLeve(m)) { m.thumbsPelaLeve = true; pedirLeve(m); }   // miniaturas saem da mesma leitura da cópia: o 4K é lido uma vez só
  else { filaMiniaturas.push(m); rodarMiniaturas(); }
}
const filaMiniaturas = [];
let miniRodando = false;
async function rodarMiniaturas() {
  if (miniRodando) return; miniRodando = true;
  while (filaMiniaturas.length) {
    const m = filaMiniaturas.shift();
    let v; try { v = await abrirVideo(m.url, m.nome); } catch { continue; }
    const n = clamp(Math.ceil(m.dur / 0.6), 2, 24), c = document.createElement('canvas'); c.width = 72; c.height = 128; const g = c.getContext('2d');
    for (let k = 0; k < n; k++) {
      const t = Math.min(m.dur - 0.05, (k + 0.5) * m.dur / n);
      await seekV(v, t);
      const s = Math.max(72 / v.videoWidth, 128 / v.videoHeight); g.drawImage(v, (72 - v.videoWidth * s) / 2, (128 - v.videoHeight * s) / 2, v.videoWidth * s, v.videoHeight * s);
      m.thumbs.push({ t, src: c.toDataURL('image/jpeg', .6) });
      if (k === Math.min(1, n - 1)) { const cc = document.createElement('canvas'); cc.width = 360; cc.height = 480; const s2 = Math.max(360 / v.videoWidth, 480 / v.videoHeight);
        cc.getContext('2d').drawImage(v, (360 - v.videoWidth * s2) / 2, (480 - v.videoHeight * s2) / 2, v.videoWidth * s2, v.videoHeight * s2); m.capa = cc.toDataURL('image/jpeg', .8); if (projAtual) salvarDepois(); }
      if (k === 0 || k === n - 1 || k % 4 === 3) desenharTL();
    }
    v.remove(); desenharTL();
  }
  miniRodando = false;
}
// O mesmo arquivo cortado em vários pedaços divide os vídeos abertos: um para o que está na tela e, no play, mais dois para os
// próximos cortes já ficarem no ponto. Antes cada pedaço abria o seu, e depois do corte automático o iPhone engasgava em cada emenda.
const donoDe = v => { for (const id in V) if (V[id] === v) return id; };
function emprestar(c) {
  const uso = [...camadas(st.t), ...brollsEm(st.t)], ocupado = new Set(uso.map(l => l.c.id)); let n = 0; if (st.tocando) for (const l of layout()) if (l.ini > st.t && l.ini - st.t < 1.5 && n++ < 2) ocupado.add(l.c.id);
  const meus = Object.keys(V).filter(id => V[id]._m === c.media), livres = meus.filter(id => id !== c.id && !ocupado.has(id)); if (!livres.length || st.tocando && meus.length < 3) return null;
  const perto = id => Math.abs(V[id].currentTime - c.ini), id = livres.reduce((a, b) => perto(b) < perto(a) ? b : a), v = V[id]; delete V[id]; V[c.id] = v; v._pedindo = false; v._ultBusca = 0; if (!v.paused) v.pause();
  const l = !st.tocando && uso.find(l => l.c.id === c.id); if (l && v.readyState >= 1 && Math.abs(v.currentTime - l.local) > .01) v.currentTime = l.local; return v;
}
function videoDe(c) {
  let v = V[c.id] || (st.exportando ? null : emprestar(c));
  if (!v) { v = document.createElement('video'); v.preservesPitch = v.webkitPreservesPitch = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.muted = true; v.preload = 'auto';
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; v.src = M[c.media].prox || M[c.media].url; v._m = c.media; caixaVideos.appendChild(v); v.load(); v.onseeked = chegouQuadro;
    v.addEventListener('loadeddata', () => {
      // Na exportação o relógio pertence ao codificador. A agulha da prévia
      // não pode iniciar outra busca enquanto chega a primeira imagem.
      const id=donoDe(v);if(st.exportando||!id)return;
      const l = [...camadas(st.t), ...brollsEm(st.t)].find(l => l.c.id === id);
      if(l&&!st.tocando)v.currentTime=l.local;
      pedirDesenho();
    }); V[c.id] = v; }
  return v;
}
function soltarVideo(id) { const v = V[id]; if (!v) return; try { v.pause(); v.removeAttribute('src'); v.load(); } catch {} v.remove(); delete V[id]; }
let podaEm = 0;
function podarVideos(t, forcar = false) { // mantém só os takes perto da agulha; o resto é reaberto quando precisar
  if (st.exportando) return; const agora = performance.now(); if (!forcar && agora - podaEm < 900) return; podaEm = agora;
  const ids = Object.keys(V); if (ids.length <= 3) return;
  const perto = new Set([...layout().filter(l => l.ini - 4 < t && l.ini + l.d + 1.5 > t).map(l => l.c.media), ...(P.camadas || []).filter(b => b.de - 4 < t && b.ate + 1.5 > t).map(b => b.media)]);
  for (const id of ids) if (!perto.has(V[id]._m)) soltarVideo(id);
}
async function tocavel(v, t) { // posiciona e espera o vídeo ter dados para tocar dali
  await prontoV(v); if (Math.abs(v.currentTime - t) > 0.03) { v.currentTime = t; await esperar(v, 'seeked', 3000); }
  if (v.readyState < 3) await esperar(v, 'canplay', 3000); }
function prontoV(v) { return v.readyState >= 1 ? Promise.resolve() : esperar(v, 'loadedmetadata', 6000); }
function limparVideos() { for (const id in V) if (!P.clipes.some(c => c.id === id) && !(P.camadas || []).some(b => b.id === id)) { V[id].pause(); V[id].removeAttribute('src'); V[id].remove(); delete V[id]; } }
async function bufDe(m) { // áudio decodificado da mídia (null se não tiver som)
  if (m.buf !== undefined) return m.buf;
  if (m._dec) return m._dec;
  m._dec = (async () => {
    const ac = AC || new (window.AudioContext || window.webkitAudioContext)();
    const dec = ab => new Promise((ok, no) => { const r = ac.decodeAudioData(ab, ok, no); if (r && r.then) r.then(ok, no); });
    let buf = null;
    // 1º: só a faixa AAC, lida do arquivo em pedaços (vídeo 4K do iPhone tem centenas de MB; carregar inteiro derruba o Safari)
    try { const adts = await aacDoArquivo(m.file, m); if (adts) { buf = semPreparo(await dec(adts), m.somVelho ? m.somPulo = 0 : m.somPulo); m.somPor = 'faixa AAC'; } } catch (e) { console.warn('som do container', e); m.somErro = String(e?.message || e); }
    // 2º: arquivo inteiro, só quando é pequeno (mp3, m4a, vídeos curtos)
    if ((!buf || picoDe(buf) < .002) && m.file.size < 120e6) { try { const b = await dec(await m.file.arrayBuffer()); if (b && (!buf || picoDe(b) > picoDe(buf))) { buf = b; m.somPor = 'direto'; } } catch (e) { m.somErro = (m.somErro ? m.somErro + '; ' : '') + String(e?.message || e); } }
    if (ac !== AC && ac.close) ac.close();
    reg('som: ' + (buf ? (m.somPor + ', ' + buf.duration.toFixed(1) + ' s' + (m.somPulo ? ', ' + Math.round(m.somPulo * 1000) + ' ms de preparo tirados' : '') + ', pico ' + picoDe(buf).toFixed(3)) : 'NÃO LIDO') + (m.somErro ? ' · erro: ' + m.somErro : ''));
    m.buf = buf; return buf;
  })();
  return m._dec;
}
function semPreparo(b, s) { const n = Math.round((s || 0) * b.sampleRate); if (n < 1 || n >= b.length) return b; const r = new AudioBuffer({ length: b.length - n, numberOfChannels: b.numberOfChannels, sampleRate: b.sampleRate }); for (let c = 0; c < b.numberOfChannels; c++) r.copyToChannel(b.getChannelData(c).subarray(n), c); return r; }
function picoDe(b) { let p = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 97) { const v = Math.abs(d[i]); if (v > p) p = v; } } return p; }
let mp4boxP = null;
function carregarMp4box() { return mp4boxP ||= new Promise((ok, no) => { if (window.MP4Box) return ok(window.MP4Box); const s = document.createElement('script'); s.src = new URL('../../celular/mp4box.all.min.js', import.meta.url).href;
  s.onload = () => ok(window.MP4Box); s.onerror = () => { mp4boxP = null; no(new Error('não carreguei o leitor de .mov')); }; document.head.appendChild(s); }); }
const filaLeve = [];
let leveRodando = false;
function pedirLeve(m) { if (!m || m.imagem || m.prox || filaLeve.includes(m)) return; filaLeve.push(m); avisoPreparo(); rodarLeve(); }
const emPreparo = m => !!m && !m.imagem && !m.prox && (m._fazendoLeve || filaLeve.includes(m));
async function rodarLeve() {
  if (leveRodando) return; leveRodando = true;
  while (filaLeve.length) { const m = filaLeve.shift(); if (!M[m.id] || m.prox) continue;
    while (st.ouvindo || st.montando) await new Promise(r => setTimeout(r, 400));   // não disputa memória com legenda, story e exportação
    const t0 = performance.now();
    m._fazendoLeve = true; let url = null; try { url = await criarLeve(m); if (url) { m.prox = url; reg('cópia leve pronta: ' + m.nome + ' em ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s'); trocarParaLeve(m); guardarLeve(m.id, { blob: m.proxBlob, thumbs: m.thumbs, capa: m.capa, fps: m.fps }).catch(e => reg('cópia leve não coube no aparelho: ' + (e?.message || e))); } }
    catch (e) { const msg = String(e?.message || e); if (!m._tentouDeNovo && /configur|closed|reclaim|abort/i.test(msg)) { m._tentouDeNovo = true; reg('cópia leve caiu (' + msg + '), tentando de novo'); setTimeout(() => { if (M[m.id] && !m.prox) pedirLeve(m); }, 3000); }
      else reg('cópia leve não saiu (' + m.nome + '): ' + msg + '. A prévia segue com o original.'); } finally { m._fazendoLeve = false; m._leveProg = 1; avisoPreparo(); if (!url && m.thumbsPelaLeve && M[m.id]) { m.thumbs = []; filaMiniaturas.push(m); rodarMiniaturas(); } } }
  leveRodando = false;
}
function trocarParaLeve(m) { // reabre os vídeos desta mídia com a cópia leve (no play, espera parar)
  if (st.tocando || st.exportando) { m._trocar = true; return; } m._trocar = false;
  for (const c of [...P.clipes, ...(P.camadas || [])]) if (c.media === m.id && V[c.id]) soltarVideo(c.id);
  if (layout().some(l => l.c.media === m.id) || P.camadas?.some(b => b.media === m.id)) irPara(st.t, false);   // reabre na agulha; a imagem de antes fica na tela até a nova chegar
}
function precisaLeve(m) { return typeof VideoDecoder !== 'undefined' && typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && !m.imagem
  && !(Math.max(m.vw || 0, m.vh || 0) <= 1920 && (m.file?.size || 0) / Math.max(1, m.dur) < 2.5e6); }   // vídeo já leve não precisa de cópia
async function criarLeve(m) {
  if (!precisaLeve(m)) return null;
  const MP4Box = await carregarMp4box(), f = MP4Box.createFile(), file = m.file; let info = null, erro = null;
  f.onError = e => { erro = new Error(String(e)); }; f.onReady = i => { info = i; };
  const PED = 1 << 20; let pos = 0, voltas = 0;
  while (!info && !erro && pos < file.size && voltas++ < 4000) { const ab = await file.slice(pos, pos + PED).arrayBuffer(); ab.fileStart = pos; const p = f.appendBuffer(ab); pos = (typeof p === 'number' && p > pos) ? p : pos + ab.byteLength; }
  if (erro) throw erro; const vt = info && (info.videoTracks || [])[0]; if (!vt) return null;
  const trak = f.getTrackById(vt.id), ss = trak.samples || []; if (!ss.length) return null;
  const ent = trak.mdia.minf.stbl.stsd.entries[0], caixa = ent.avcC || ent.hvcC; if (!caixa) throw new Error('formato de vídeo ' + vt.codec + ' sem descrição');
  const ds = new DataStream(undefined, 0, DataStream.BIG_ENDIAN); caixa.write(ds); const descricao = new Uint8Array(ds.buffer, 8);
  const dcfg = { codec: vt.codec, codedWidth: vt.video.width, codedHeight: vt.video.height, description: descricao, hardwareAcceleration: 'prefer-hardware' };
  if (!(await VideoDecoder.isConfigSupported(dcfg)).supported) { delete dcfg.hardwareAcceleration; if (!(await VideoDecoder.isConfigSupported(dcfg)).supported) throw new Error('o aparelho não decodifica ' + vt.codec); }
  // giro gravado no arquivo (iPhone em pé grava deitado e marca 90°)
  const mt = vt.matrix || [65536, 0, 0, 0, 65536, 0, 0, 0, 1 << 30], a = mt[0] | 0, b = mt[1] | 0;
  let giro = a === 0 && b > 0 ? 90 : a === 0 && b < 0 ? 270 : a < 0 ? 180 : 0;
  const cw = vt.video.width, ch = vt.video.height, deitado = giro % 180 !== 0;
  if (m.vw && m.vh && ((m.vw > m.vh) !== ((deitado ? ch : cw) > (deitado ? cw : ch)))) giro = (giro + 90) % 360;   // confere com o que o Safari mostra
  const dw = giro % 180 ? ch : cw, dh = giro % 180 ? cw : ch, k = Math.min(1, 1920 / Math.max(dw, dh)), tw = Math.round(dw * k / 2) * 2, th = Math.round(dh * k / 2) * 2;
  const fps = clamp(vt.nb_samples / (vt.duration / vt.timescale), 15, 60);
  let ecfg = null; for (const codec of ['avc1.640033', 'avc1.64002A', 'avc1.640028', 'avc1.4D0028', 'avc1.42E028']) { const c = { codec, width: tw, height: th, bitrate: Math.round(14e6 * fps / 30 * tw * th / (1080 * 1920)), framerate: fps, avc: { format: 'avc' } };   // sem 'realtime': nesse modo o Safari pode PULAR quadros e a cópia sairia com trechos parados
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) { ecfg = c; break; } } catch {} }
  if (!ecfg) throw new Error('o aparelho não codifica H.264 ' + tw + 'x' + th);
  const mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: tw, height: th, frameRate: Math.round(fps) }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });   // o muxer só aceita qps inteiro (30.002 do iPhone derrubava a cópia)
  let falha = null, nOut = 0; const tela = new OffscreenCanvas(tw, th), g = tela.getContext('2d');
  let nSai = 0; const ve = new VideoEncoder({ output: (c, md) => { nSai++; mux.addVideoChunk(c, md); }, error: e => falha = e }); ve.configure(ecfg);
  const chave = Math.max(1, Math.round(fps / 2));
  // miniaturas da linha do tempo e capa: tiradas dos quadros que já estão passando por aqui (antes eram 24 buscas no 4K)
  const nT = clamp(Math.ceil(m.dur / 0.6), 2, 24), tT = [...Array(nT)].map((_, k) => Math.min(m.dur - 0.05, (k + .5) * m.dur / nT)); let kT = 0;
  const mini = document.createElement('canvas'); mini.width = 72; mini.height = 128; const gm = mini.getContext('2d'); m.thumbs = [];
  const tirarMini = t => { const s2 = Math.max(72 / tw, 128 / th); gm.drawImage(tela, (72 - tw * s2) / 2, (128 - th * s2) / 2, tw * s2, th * s2); m.thumbs.push({ t, src: mini.toDataURL('image/jpeg', .6) });
    if (m.thumbs.length === Math.min(2, nT)) { const cc = document.createElement('canvas'); cc.width = 360; cc.height = 480; const s3 = Math.max(360 / tw, 480 / th);
      cc.getContext('2d').drawImage(tela, (360 - tw * s3) / 2, (480 - th * s3) / 2, tw * s3, th * s3); m.capa = cc.toDataURL('image/jpeg', .8); if (projAtual) salvarDepois(); }
    if (m.thumbs.length === 1 || m.thumbs.length % 4 === 0) desenharTL(); };   // quadro-chave a cada 0,5 s: busca rápida ao cortar
  const vd = new VideoDecoder({ error: e => falha = e, output: fr => {
    try { g.save(); g.translate(tw / 2, th / 2); g.rotate(giro * Math.PI / 180); const sw = giro % 180 ? th : tw, sh = giro % 180 ? tw : th; g.drawImage(fr, -sw / 2, -sh / 2, sw, sh); g.restore();
      while (kT < nT && fr.timestamp / 1e6 >= tT[kT] - .02) tirarMini(tT[kT++]);
      const nf = new VideoFrame(tela, { timestamp: fr.timestamp, duration: fr.duration || Math.round(1e6 / fps) }); ve.encode(nf, { keyFrame: nOut % chave === 0 }); nf.close(); nOut++; if (nOut % 15 === 0) { m._leveProg = nOut / ss.length; avisoPreparo(); } }
    finally { fr.close(); } } });
  vd.configure(dcfg);
  const cts0 = Math.min(...ss.slice(0, 40).map(x => x.cts));
  for (let i = 0; i < ss.length;) {
    if (falha) throw falha; if (!M[m.id]) { try { vd.close(); ve.close(); } catch {} return null; }
    let j = i, fim = ss[i].offset + ss[i].size; while (j + 1 < ss.length && ss[j + 1].offset === fim && fim - ss[i].offset < 8e6) { j++; fim += ss[j].size; }
    const d = new Uint8Array(await file.slice(ss[i].offset, fim).arrayBuffer()); let q = 0;
    for (let k2 = i; k2 <= j; k2++) { const s = ss[k2];
      vd.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: Math.round((s.cts - cts0) * 1e6 / s.timescale), duration: Math.round(s.duration * 1e6 / s.timescale), data: d.subarray(q, q + s.size) })); q += s.size;
      while (vd.decodeQueueSize > 6 || ve.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4)); }
    i = j + 1;
    await new Promise(r => setTimeout(r, 0));   // deixa a tela respirar
  }
  await vd.flush(); await ve.flush(); vd.close(); ve.close(); if (falha) throw falha;
  if (nOut < ss.length * .9 || nSai < nOut * .98) throw new Error('quadros: ' + ss.length + ' no original, ' + nOut + ' decodificados, ' + nSai + ' gravados');
  reg('cópia leve: ' + ss.length + ' quadros no original, ' + nOut + ' decodificados, ' + nSai + ' gravados');
  if (m.thumbsPelaLeve) { m.thumbs.sort((a, b) => a.t - b.t); desenharTL(); }
  mux.finalize(); m.proxBlob = new Blob([mux.target.buffer], { type: 'video/mp4' }); return URL.createObjectURL(m.proxBlob);
}
class LeitorQuadros {
  constructor(blob) { this.blob = blob; }
  async abrir() {
    const MP4Box = await carregarMp4box(), f = MP4Box.createFile(); let info = null, erro = null;
    f.onError = e => { erro = new Error(String(e)); }; f.onReady = i => { info = i; };
    const ab = await this.blob.arrayBuffer(); ab.fileStart = 0; f.appendBuffer(ab); f.flush(); this.dados = new Uint8Array(ab);
    if (erro) throw erro; const vt = info?.videoTracks?.[0]; if (!vt) throw new Error('cópia sem vídeo');
    const trak = f.getTrackById(vt.id), ent = trak.mdia.minf.stbl.stsd.entries[0], cx = ent.avcC || ent.hvcC;
    const ds = new DataStream(undefined, 0, DataStream.BIG_ENDIAN); cx.write(ds);
    this.ss = trak.samples; const c0 = Math.min(...this.ss.slice(0, 20).map(x => x.cts));
    this.ts = this.ss.map(x => Math.round((x.cts - c0) * 1e6 / x.timescale));
    this.cfg = { codec: vt.codec, codedWidth: vt.video.width, codedHeight: vt.video.height, description: new Uint8Array(ds.buffer, 8) };
    this.cv = document.createElement('canvas'); this.cv.width = vt.video.width; this.cv.height = vt.video.height; this.g = this.cv.getContext('2d');
    this.cv.videoWidth = vt.video.width; this.cv.videoHeight = vt.video.height; this.cv.readyState = 4;
    this.dec = null; this.prox = 0; this.mostrado = -1; this.fila = []; this.aberto = true;
  }
  novo(k) { try { this.dec && this.dec.close(); } catch {} this.fila.forEach(q => q.close()); this.fila = [];
    this.dec = new VideoDecoder({ output: q => this.fila.push(q), error: e => { this.erro = e; } }); this.dec.configure(this.cfg); this.prox = k; this.precisaChave = false; this.reinicios = (this.reinicios || 0) + 1; }
  async quadroEm(t) {
    if (this.erro) throw this.erro;
    const alvo = t * 1e6 + 500, ts = this.ts; let lo = 0, hi = ts.length - 1, i = 0;
    while (lo <= hi) { const md = (lo + hi) >> 1; if (ts[md] <= alvo) { i = md; lo = md + 1; } else hi = md - 1; }
    if (i === this.mostrado) return this.cv;
    if (!this.dec || i < this.prox - 1 && i <= this.mostrado || i - this.prox > 40 || (this.precisaChave && !this.ss[this.prox]?.is_sync)) { let k = i; while (k > 0 && !this.ss[k].is_sync) k--; this.novo(k); }
    while (this.prox <= Math.min(i + 4, this.ss.length - 1)) { const s = this.ss[this.prox];   // alguns quadros à frente: o decodificador entrega sem precisar esvaziar
      this.dec.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: ts[this.prox], duration: Math.round(s.duration * 1e6 / s.timescale), data: this.dados.subarray(s.offset, s.offset + s.size) })); this.prox++; }
    let q = null; const t0 = performance.now(); let flushou = false;
    for (;;) {
      while (this.fila.length && this.fila[0].timestamp <= ts[i] + 500) { const x = this.fila.shift(); if (q) q.close(); q = x; }
      if (q && q.timestamp >= ts[i] - 500) break;
      if (this.erro) throw this.erro;
      if (!flushou && performance.now() - t0 > 120) { flushou = true; await this.dec.flush(); this.precisaChave = true; continue; }
      if (flushou && !this.fila.length) break;
      await new Promise(r => setTimeout(r, 2));
    }
    if (!q) throw new Error('o decodificador não devolveu o quadro de ' + t.toFixed(2) + ' s');
    this.g.drawImage(q, 0, 0, this.cv.width, this.cv.height); q.close(); this.mostrado = i; return this.cv;
  }
  fechar() { try { this.dec && this.dec.close(); } catch {} this.fila.forEach(q => q.close()); this.fila = []; this.dados = null; }
}
const QX = {};   // na exportação: quadro já decodificado de cada clipe
const fonteDe = id => (st.exportando && QX[id]) || V[id];
async function aacDoArquivo(file, ret) { // tira a faixa AAC do .mov/.mp4 lendo só o índice e os trechos de som; devolve .aac (ADTS)
  const MP4Box = await carregarMp4box(), f = MP4Box.createFile(); let info = null, erro = null;
  f.onError = e => { erro = new Error(String(e)); }; f.onReady = i => { info = i; };
  const PED = 1 << 20; let pos = 0, voltas = 0;
  while (!info && !erro && pos < file.size && voltas++ < 4000) {
    const ab = await file.slice(pos, pos + PED).arrayBuffer(); ab.fileStart = pos;
    const prox = f.appendBuffer(ab); pos = (typeof prox === 'number' && prox > pos) ? prox : pos + ab.byteLength;
  }
  if (erro) throw erro; if (!info) return null;
  try { const vt = (info.videoTracks || [])[0]; if (vt && ret) ret.fps = vt.nb_samples / (vt.duration / vt.timescale); } catch {}
  const faixa = (info.audioTracks || []).find(t => /^mp4a/.test(t.codec)); if (!faixa) return null;
  const trak = f.getTrackById(faixa.id), ss = trak.samples || []; if (!ss.length) return null;
  // O codificador do iPhone põe 44 ms de preparo antes do som, e o arquivo avisa quanto pular. Sem isso a voz saía 44 ms depois da boca (31/12/2026).
  try { const e = (trak.edts?.elst?.entries || []).find(e => e.media_time > 0); if (e && ret) ret.somPulo = Math.min(.25, e.media_time / (trak.mdia.mdhd.timescale || faixa.timescale)); } catch {}
  let aot = 2, sfi = 4, ch = faixa.audio?.channel_count || 2;
  const SR = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  const sr = faixa.audio?.sample_rate || 44100; if (SR.includes(sr)) sfi = SR.indexOf(sr);
  try { const e = trak.mdia.minf.stbl.stsd.entries[0].esds.esd, dsi = (e.findDescriptor ? e.findDescriptor(4).findDescriptor(5) : e.descs[0].descs[0]).data;
    aot = dsi[0] >> 3; sfi = ((dsi[0] & 7) << 1) | (dsi[1] >> 7); const c = (dsi[1] >> 3) & 15; if (c) ch = c; } catch {}
  if (aot < 1 || aot > 4) aot = 2; ch = clamp(ch, 1, 7);
  const tot = ss.reduce((a, x) => a + x.size + 7, 0), out = new Uint8Array(tot); let o = 0;
  for (let i = 0; i < ss.length;) { // amostras vizinhas no arquivo são lidas de uma vez
    let j = i, fim = ss[i].offset + ss[i].size; while (j + 1 < ss.length && ss[j + 1].offset === fim && fim - ss[i].offset < 4e6) { j++; fim += ss[j].size; }
    const d = new Uint8Array(await file.slice(ss[i].offset, fim).arrayBuffer()); let q = 0;
    for (let k = i; k <= j; k++) { const n = ss[k].size, len = n + 7;
      out[o] = 0xFF; out[o + 1] = 0xF1; out[o + 2] = ((aot - 1) << 6) | (sfi << 2) | (ch >> 2); out[o + 3] = ((ch & 3) << 6) | (len >> 11);
      out[o + 4] = (len >> 3) & 0xFF; out[o + 5] = ((len & 7) << 5) | 0x1F; out[o + 6] = 0xFC; out.set(d.subarray(q, q + n), o + 7); o += len; q += n; }
    i = j + 1; }
  return out.buffer;
}
async function carregarMidias(p) {
  const ids = [...new Set([...p.clipes.flatMap(c => [c.media, c.depois]), ...(p.camadas || []).map(b => b.media), p.musica?.media].filter(Boolean))]; let k = 0;
  for (const id of ids) { progresso('Abrindo o projeto', 'Vídeo ' + (++k) + ' de ' + ids.length, k / ids.length); const r = await lerMidia('midia:' + id); if (!r) continue;
    try { if (r.imagem) await adicionarImagem(r.file, false, id); else if (r.audio) { const m = { id, file: r.file, url: URL.createObjectURL(r.file), nome: r.nome, thumbs: [], buf: undefined }; M[id] = m; await bufDe(m); m.dur = m.buf?.duration || 0; }
      else await adicionarMidia(r.file, false, id); } catch {} }
  progresso();
  for (const id of ids) { if (M[id] || id === p.musica?.media) continue; // vídeo que o aparelho não guardou: pedir de novo
    const f = await pedirArquivo('Falta um vídeo deste projeto', 'O iPhone não guardou o vídeo original deste projeto (falta de espaço ou limpeza do Safari). Escolha o mesmo vídeo de novo e a legenda, os textos e os cortes voltam como estavam.');
    if (!f) break; progresso('Abrindo o projeto', 'Abrindo o vídeo…', .5); try { await adicionarMidia(f, true, id); } catch (e) { await aviso('Não abriu', String(e?.message || e)); } progresso(); }
  p.clipes = p.clipes.filter(c => M[c.media]); if (p.musica && !M[p.musica.media]) p.musica = null;
}

export { caixaVideos, adicionarBrolls, adicionarImagem, AD_ESTILOS, novoAntesDepois, rotulosAD, sincronizarRotulos, abrirVideo, esperar, seekV, adicionarMidia, iniciarImagem, filaMiniaturas, miniRodando, rodarMiniaturas, videoDe, soltarVideo, podaEm, podarVideos, tocavel, prontoV, limparVideos, bufDe, picoDe, mp4boxP, carregarMp4box, filaLeve, leveRodando, pedirLeve, emPreparo, rodarLeve, trocarParaLeve, precisaLeve, criarLeve, LeitorQuadros, QX, fonteDe, aacDoArquivo, carregarMidias };
