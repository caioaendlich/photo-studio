import * as PD from '../../video-padrao.js';
import { P, layout, M, clamp, total, SB, st, camadas, ehAD, brollsEm, V } from './estado.js';
import { bufDe, tocavel, videoDe, podarVideos, trocarParaLeve } from './midia.js';
import { ajustarTela, desenhar, ES, pedirDesenho, esquecerMascara, teveMascara } from './cena.js';
import { status, botaoPlay, reg, rolarTL, atualizarTempo } from './ganchos.js';
import { curvaDaVoz, CORTE } from './voz.js';
import { esticar, aquecer } from './velocidade.js';

// Take em outra velocidade: o som sai pronto da PSOLA e toca no andamento normal, com a voz no mesmo tom. Antes a velocidade
// mudava a rotação do som, como disco acelerado: em 1,1x a voz subia 1,65 semitom (Caio, 31/12). O tratamento quente faz parte
// da escolha dele de 12/12; em Voz > Original ele não entra.
const esticados = new Map(), quente = () => { const v = P.padrao?.voz || {}; return !!v.lt || v.auto !== false; };
const chaveVel = c => c.media + '|' + c.vel + '|' + quente(), muda = c => Math.abs((c.vel || 1) - 1) > .004;
function faixaVel(c) { const b = M[c.media].buf, xs = P.clipes.filter(x => x.media === c.media && x.vel === c.vel && x.vol > 0), de = Math.max(0, Math.min(c.ini, ...xs.map(x => x.ini)) - .1), ate = Math.min(b.duration, Math.max(c.fim, ...xs.map(x => x.fim)) + .1); return { de, ate, sr: b.sampleRate, ch: Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, k) => b.getChannelData(k).slice(Math.floor(de * b.sampleRate), Math.ceil(ate * b.sampleRate))) }; }
const temVel = c => { const e = esticados.get(chaveVel(c)); return e && e.b === M[c.media].buf && e.de <= c.ini + .01 && e.ate >= Math.min(c.fim, e.b.duration) - .01 ? e : null; };
function guardarVel(c, f, r) { const buf = new AudioBuffer({ length: r[0].length, numberOfChannels: r.length, sampleRate: f.sr }); r.forEach((x, k) => buf.copyToChannel(x, k)); const e = { b: M[c.media].buf, buf, de: f.de, ate: f.ate }; esticados.delete(chaveVel(c)); esticados.set(chaveVel(c), e); for (const k of esticados.keys()) if (esticados.size > 6 && !P.clipes.some(x => chaveVel(x) === k)) esticados.delete(k); return e; }
async function aprontarVelocidade() {
  for (const c of P.clipes) { if (ehAD(c) || c.vol <= 0 || !muda(c) || !M[c.media]?.buf || temVel(c)) continue; const f = faixaVel(c), t0 = performance.now(), q = quente(); status('Ajustando a velocidade da voz…', false, 0);
    const r = await new Promise(ok => { let w; try { w = new Worker(new URL('./velocidade-worker.js', import.meta.url), { type: 'module' }); } catch { return ok(null); } const fim = v => { w.terminate(); ok(v); }; w.onerror = () => fim(null); w.onmessage = ({ data }) => fim(data.r || null); w.postMessage({ ch: f.ch, sr: f.sr, vel: c.vel, quente: q }); });
    if (r) { guardarVel(c, f, r); reg('voz em ' + c.vel + 'x: ' + (f.ate - f.de).toFixed(1) + ' s em ' + Math.round(performance.now() - t0) + ' ms, tom mantido'); } status(''); }
}
// O som deste take, no andamento em que vai tocar: { b, de, vel }.
function somDoTake(c) {
  const b = M[c.media]?.buf; if (!b || !muda(c)) return { b, de: c.ini, vel: b ? c.vel : 1 }; let e = temVel(c);
  if (!e) { const f = faixaVel(c), r = esticar(f.ch, f.sr, c.vel); if (quente()) aquecer(r, f.sr); e = guardarVel(c, f, r); } return { b: e.buf, de: (c.ini - e.de) / c.vel, vel: 1 };
}

// Voz do Light Touch: a curva de ganho da fala é medida na sequência montada e fica guardada até algo do som mudar.
const comVozLT = () => !!P.padrao?.voz?.lt;
let curvaLT = null;
function aprontarVoz() {
  if (!comVozLT()) return null; const L = layout(), T = total(), itens = [];
  for (const l of L) { const c = l.c; if (!M[c.media]?.buf || c.vol <= 0) continue; const { b, de, vel } = somDoTake(c); itens.push({ ini: l.ini, d: l.d, de, vel, vol: c.vol, fIn: Math.max(c.fIn, l.i > 0 ? L[l.i - 1].ov : 0), fOut: Math.max(c.fOut, l.ov), sr: b.sampleRate, b }); }
  const chave = JSON.stringify([T, quente(), L.map(l => [l.c.media, !!M[l.c.media]?.buf, l.ini, l.d, l.c.ini, l.c.vel, l.c.vol, l.c.fIn, l.c.fOut, l.ov])]);
  if (curvaLT?.chave === chave) return curvaLT.r;
  const t0 = performance.now(), r = curvaDaVoz(itens.map(({ b, ...x }) => ({ ...x, ch: Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, k) => b.getChannelData(k)) })), T);
  curvaLT = { chave, r }; reg('voz Light Touch: ' + (r ? 'fala em ' + r.medido?.toFixed(1) + ' LUFS, ganho de ' + (20 * Math.log10(r.curva[r.curva.length >> 1])).toFixed(1) + ' dB no meio' : 'sem fala para medir') + ' · ' + Math.round(performance.now() - t0) + ' ms'); return r;
}
function agendarAudio(ac, tIni, quando, saida, { semMusica = false } = {}) {
  const fontes = [], lt = semMusica ? null : aprontarVoz(), vozAuto = !lt && P.padrao?.voz?.auto !== false;
  let saidaVoz = saida; if (vozAuto) { const cp = ac.createDynamicsCompressor(); cp.threshold.value = -3; cp.knee.value = 0; cp.ratio.value = 20; cp.attack.value = .003; cp.release.value = .1; cp.connect(saida); saidaVoz = cp; }   // limitador: o ganho não estoura
  // Música e efeitos seguem direto para a saída. A detecção de pausas usa o sinal original.
  if(!semMusica && P.padrao?.voz?.suave) saidaVoz=PD.vozSuave(ac,saidaVoz);
  if (lt) { const hp = ac.createBiquadFilter(), g = ac.createGain(); hp.type = 'highpass'; hp.frequency.value = CORTE; hp.Q.value = -3.0103; hp.connect(g); g.connect(saidaVoz);   // no corta-graves o Q é em dB: 0,707
    const q = Math.min(lt.curva.length - 2, Math.max(0, Math.round(tIni / lt.dt))), cv = lt.curva.subarray(q); g.gain.value = cv[0]; g.gain.setValueCurveAtTime(cv, quando, (cv.length - 1) * lt.dt); saidaVoz = hp; }
  for (const l of layout()) {
    const c = l.c, m = M[c.media], b = m && m.buf; if (!b || c.vol <= 0) continue;
    const fimL = l.ini + l.d; if (fimL <= tIni) continue;
    const q = somDoTake(c), s = ac.createBufferSource(); s.buffer = q.b; s.playbackRate.value = q.vel;
    const g = ac.createGain(), gv = ac.createGain(); gv.gain.value = vozAuto ? PD.ganhoVoz(b) : 1; s.connect(gv); gv.connect(g); g.connect(saidaVoz);
    const atraso = Math.max(0, l.ini - tIni), off = q.de + Math.max(0, tIni - l.ini) * q.vel, durSrc = Math.max(0.01, (l.d - Math.max(0, tIni - l.ini)) * q.vel);
    const t0 = quando + atraso, tl0 = Math.max(l.ini, tIni);
    // envelope: fades do take e cruzamento com a transição
    const fIn = Math.max(c.fIn, l.i > 0 ? layout()[l.i - 1].ov : 0), fOut = Math.max(c.fOut, l.ov);
    const nivel = tt => { const r = tt - l.ini, a = fIn ? clamp(r / fIn, 0, 1) : 1, z = fOut ? clamp((l.d - r) / fOut, 0, 1) : 1; return c.vol * Math.min(a, z); };
    g.gain.setValueAtTime(nivel(tl0), t0);
    for (let k = 1; k <= 24; k++) { const tt = tl0 + (fimL - tl0) * k / 24; g.gain.linearRampToValueAtTime(nivel(tt), quando + (tt - tIni)); }
    s.start(t0, off, durSrc); fontes.push(s);
  }
  const mu = P.musica, mb = mu && M[mu.media] && M[mu.media].buf;
  if (!semMusica && mb) {
    const fimM = Math.min(total(), mu.de + mu.dur);
    if (fimM > tIni) {
      const s = ac.createBufferSource(); s.buffer = mb; const g = ac.createGain(), gd = ac.createGain(); s.connect(g); g.connect(gd); gd.connect(saida);
      const atraso = Math.max(0, mu.de - tIni), off = mu.ini + Math.max(0, tIni - mu.de), t0 = quando + atraso, tl0 = Math.max(mu.de, tIni);
      const nivel = tt => { const r = tt - mu.de, a = mu.fIn ? clamp(r / mu.fIn, 0, 1) : 1, z = mu.fOut ? clamp((fimM - tt) / mu.fOut, 0, 1) : 1; return mu.vol * Math.min(a, z); };
      g.gain.setValueAtTime(nivel(tl0), t0);
      for (let k = 1; k <= 24; k++) { const tt = tl0 + (fimM - tl0) * k / 24; g.gain.linearRampToValueAtTime(nivel(tt), quando + (tt - tIni)); }
      PD.automatizarDuck(gd.gain, P, tIni, quando, fimM);   // música abaixa na fala
      s.start(t0, off, Math.max(0.01, fimM - tl0)); fontes.push(s);
    }
  }
  if (!semMusica) fontes.push(...PD.agendarSonsGancho(ac, P, layout(), tIni, quando, saida, SB), ...PD.agendarSonsRitmo(ac, P, tIni, quando, saida, SB));   // antecipação e impacto do gancho
  return fontes;
}
async function prepararAudio() {
  const faltam = [...new Set([...P.clipes.filter(c => c.vol > 0).map(c => c.media), P.musica?.media].filter(Boolean))].filter(id => M[id] && M[id].buf === undefined);
  if (faltam.length) { status('Preparando o som…', false, 0); for (const id of faltam) await bufDe(M[id]); status(''); }
  await aprontarVelocidade();
}
let AC = null;
const porAC = ac => { AC = ac; };
let fontesAtivas = [];
let relogio = null;
let raf = 0;
let nivelPrevia = 1 / 2;
const esParado = () => 2 / 3;   // 720 × 1280 parado: cobre a prévia no iPhone sem gastar o dobro de memória
const menosNitida = () => { nivelPrevia = 1 / 3; };
// Caio 11/12 00:42: play e pause travava ou tocava sem som. No iPhone o AudioContext pode ficar "interrupted" depois de pausar,
// de sair do app ou de um vídeo tocar som; o resume() então não volta e o relógio da prévia (que é o do som) para.
// Agora: resume com prazo, recria o contexto se não voltar e, se mesmo assim não rodar, toca com o relógio da tela e o som do vídeo.
async function garantirAC() {
  const novo = () => new (window.AudioContext || window.webkitAudioContext)();
  const pronto = async () => { try { await Promise.race([AC.resume(), new Promise(r => setTimeout(r, 800))]); } catch {} return AC.state === 'running'; };
  if (!AC || AC.state === 'closed') AC = novo();
  if (await pronto()) return true;
  reg('AudioContext ' + AC.state + ' depois do resume: recriando'); try { AC.close(); } catch {} AC = novo();
  return await pronto();
}
async function tocar() {
  if (!P.clipes.length || st.tocando) return;
  if (st.t >= total() - 0.04) st.t = 0;
  pararDeRaspar(); sessaoDeSom();
  const acOk = await garantirAC(); st.somPeloVideo = !acOk; if (!acOk) reg('play: AudioContext não voltou (' + (AC && AC.state) + '), som pelo próprio vídeo');
  st.tocando = true; botaoPlay(); esquecerMascara();
  await prepararAudio(); if (!st.tocando) return;
  { const t0p = performance.now(), ls = [...camadas(st.t).filter(l => !ehAD(l.c)), ...brollsEm(st.t)];
    await Promise.race([Promise.all(ls.map(l => tocavel(videoDe(l.c), l.local))), new Promise(r => setTimeout(r, 3000))]);
    if (!st.tocando) return; sincronizarVideos.rebuscas = 0; const esp = performance.now() - t0p; if (esp > 300) reg('play: esperou ' + Math.round(esp) + ' ms o vídeo ficar pronto'); }
  reg('play · AudioContext ' + AC.state + ' · audioSession ' + (navigator.audioSession ? navigator.audioSession.type : 'não tem') + ' · som dos takes: ' + P.clipes.slice(0, 3).map(c => M[c.media]?.buf ? 'ok' : 'pelo vídeo').join(','));
  if (!st.somPeloVideo) aprontarVoz();   // a conta vem antes de marcar a hora: senão a voz sai atrasada da imagem
  const quando = AC.currentTime + 0.08;
  fontesAtivas = st.somPeloVideo ? [] : agendarAudio(AC, st.t, quando, AC.destination);
  relogio = st.somPeloVideo ? { perf: performance.now(), t: st.t } : { ac: quando, t: st.t, ultAc: AC.currentTime, ultPerf: performance.now() };
  let es = nivelPrevia, gasto = 0, medidos = 0; ajustarTela(es);
  let proximo = 0, lento = false;
  const passo = agoraMs => {
    if (!st.tocando) return;
    // Mantém o relógio do áudio. Pula desenhos atrasados sem acumular trabalho.
    let t;
    if (relogio.perf !== undefined) t = relogio.t + (performance.now() - relogio.perf) / 1000;
    else { const agora = performance.now(), acT = AC.currentTime;
      if (acT !== relogio.ultAc) { relogio.ultAc = acT; relogio.ultPerf = agora; }
      else if (agora - relogio.ultPerf > 300 && agora - relogio.ultPerf < 5000) {   // o relógio do som parou: segue pelo relógio da tela, com o som do vídeo
        const tAgora = relogio.t + Math.max(0, acT - relogio.ac); reg('play: relógio do som parou (' + AC.state + '), seguindo pelo relógio da tela');
        fontesAtivas.forEach(s => { try { s.stop(); } catch {} }); fontesAtivas = []; st.somPeloVideo = true; relogio = { perf: agora, t: tAgora }; }
      t = relogio.perf !== undefined ? relogio.t : relogio.t + Math.max(0, acT - relogio.ac); }
    const T = total();
    if (t >= T) { st.t = T; parar(); irPara(T); return; }
    if (st.pararEm && t >= st.pararEm) { const v = st.voltarPara; parar(); irPara(v ?? t); return; }
    // A linha do tempo anda em todo quadro da tela; a imagem, 30 vezes por segundo (20 se este aparelho não acompanhar).
    st.t = t; rolarTL(t); const intervalo = 1000 / (lento ? 20 : 30);
    if (agoraMs + 1 < proximo) { raf = requestAnimationFrame(passo); return; }
    proximo = (proximo && agoraMs - proximo < intervalo ? proximo : agoraMs) + intervalo;
    const d0 = performance.now(); sincronizarVideos(t); desenhar(t);
    // A prévia começa nítida e só baixa a qualidade se este aparelho não acompanhar.
    if (!lento) { gasto += performance.now() - d0; if (++medidos === 24) { if (gasto / medidos > 24) { if (es < .4) lento = true; es = nivelPrevia = 1 / 3; ajustarTela(es); reg('prévia: ' + (gasto / medidos).toFixed(0) + ' ms por quadro, reduzindo a imagem durante o play'); } gasto = medidos = 0; } }
    raf = requestAnimationFrame(passo);
  };
  raf = requestAnimationFrame(passo);
}
// Trocar o som no meio do play, para comparar de ouvido: a fala continua do mesmo ponto com o som novo.
function trocarSom() {
  if (!st.tocando || st.somPeloVideo || !AC || !relogio || relogio.perf !== undefined) return; aprontarVoz();
  const quando = AC.currentTime + 0.05, t = relogio.t + Math.max(0, quando - relogio.ac); if (t >= total() - .1) return;
  fontesAtivas.forEach(s => { try { s.stop(quando); } catch {} }); fontesAtivas = agendarAudio(AC, t, quando, AC.destination);
}
function sincronizarVideos(t) {
  const cs = camadas(t), ativos = new Set(cs.map(l => l.c.id));
  const bs = brollsEm(t); bs.forEach(l => ativos.add(l.c.id));
  for (const l of [...cs.filter(l => !ehAD(l.c)), ...bs]) { const v = videoDe(l.c), m = M[l.c.media]; if (bs.includes(l)) { if (!v.muted) v.muted = true; }
    // sem som decodificado (alguns .mov no iPhone): o próprio vídeo toca o som
    const somDoVideo = !bs.includes(l) && ((m && m.buf === null) || !!st.somPeloVideo); if (v.muted === somDoVideo) v.muted = !somDoVideo; if (somDoVideo) v.volume = clamp(l.c.vol, 0, 1);
    if (v.readyState < 1) continue;
    // Antes: a cada quadro da tela, enquanto o play do vídeo ainda não tinha começado, mandava buscar de novo o tempo atual;
    // com vídeo pesado (4K HEVC) a busca nunca terminava e o take "voltava" várias vezes sem tocar. Agora pede o play uma vez,
    // espera começar, e só corrige atraso grande no máximo a cada 2 s, buscando um pouco à frente.
    if (v.paused) { if (v._pedindo && performance.now() - (v._pedidoEm || 0) > 1500) { v._pedindo = false; reg('play: o vídeo não respondeu ao play, pedindo de novo'); }
      if (v._pedindo || v.seeking) continue; v._pedidoEm = performance.now();
      if (Math.abs(v.currentTime - l.local) > 0.08) v.currentTime = l.local + (v.readyState >= 3 ? 0 : 0.2);
      v.playbackRate = l.c.vel; v._pedindo = true; const pr = v.play(); if (pr && pr.then) pr.then(() => { v._pedindo = false; }, () => { v._pedindo = false; }); else v._pedindo = false; continue; }
    if (v.seeking) continue;
    const deriva = v.currentTime - l.local;
    if (Math.abs(deriva) > 0.6) { const ag = performance.now(); if (!v._ultBusca || ag - v._ultBusca > 2000) { v._ultBusca = ag; v.currentTime = l.local + 0.25; v.playbackRate = l.c.vel; sincronizarVideos.rebuscas = (sincronizarVideos.rebuscas || 0) + 1; } }
    else { const alvo = Math.abs(deriva) < 0.04 ? l.c.vel : clamp(l.c.vel * (1 - deriva * 0.8), l.c.vel * 0.8, l.c.vel * 1.2);
      if (Math.abs(v.playbackRate - alvo) > 0.01) v.playbackRate = alvo; } }
  for (const b of P.camadas || []) { if (ativos.has(b.id)) continue; if (b.de > t && b.de - t < 1.5) { const v = videoDe(b); if (!v.paused) v.pause(); if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - b.ini) > .05) v.currentTime = b.ini; continue; } const v = V[b.id]; if (v && !v.paused) v.pause(); }
  let adiante = 0; for (const l of layout()) { if (ativos.has(l.c.id) || ehAD(l.c)) continue;
    if (l.ini > t && l.ini - t < 1.5 && adiante++ < 2) { const v = videoDe(l.c); if (!v.paused) v.pause(); if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - l.c.ini) > 0.05) v.currentTime = l.c.ini; continue; }
    const v = V[l.c.id]; if (v && !v.paused) v.pause(); }
  podarVideos(t);
}
// iPhone com a chave no silencioso cala o WebAudio (ele entra como som "ambiente"). Declarar a sessão como reprodução
// (iOS 16.4+) e, nos mais antigos, manter um <audio> mudo tocando, faz o som sair como num vídeo normal.
let somMudo = null;
function sessaoDeSom() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  try { if (!somMudo) { somMudo = document.createElement('audio'); somMudo.loop = true; somMudo.setAttribute('playsinline', '');
      const n = 4410, b = new Uint8Array(44 + n * 2), dv = new DataView(b.buffer), W4 = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0));
      W4(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); W4(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 44100, true); dv.setUint32(28, 88200, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); W4(36, 'data'); dv.setUint32(40, n * 2, true);
      somMudo.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); document.body.appendChild(somMudo); }
    somMudo.play().catch(() => {}); } catch {}
}
function parar() {
  if (st.tocando && sincronizarVideos.rebuscas) reg('play: ' + sincronizarVideos.rebuscas + ' correções de atraso do vídeo');
  st.tocando = false; st.pararEm = 0; st.voltarPara = null; cancelAnimationFrame(raf); try { somMudo && somMudo.pause(); } catch {}
  fontesAtivas.forEach(s => { try { s.stop(); } catch {} }); fontesAtivas = [];
  Object.values(V).forEach(v => { v.pause(); v._pedindo = false; }); botaoPlay(); for (const id in M) if (M[id]._trocar && !st.exportando) trocarParaLeve(M[id]); if (!st.exportando && (ES !== esParado() || teveMascara())) { esquecerMascara(); ajustarTela(esParado()); pedirDesenho(); }
}
// Rolar a linha do tempo. A linha responde em todo quadro da tela. A imagem vem atrás, com um pedido por vez ao vídeo, e o
// desenho dela nunca passa de um terço do tempo. Quando o dedo para, vem o quadro exato, com tudo ligado.
let tAssenta = 0, tDes = 0, ultDes = 0, custoDes = 20, desT = -1;
function pararDeRaspar() { clearTimeout(tAssenta); clearTimeout(tDes); tDes = 0; st.raspando = false; }
function raspar(t) { st.t = clamp(t, 0, total()); st.raspando = true; clearTimeout(tAssenta); tAssenta = setTimeout(() => irPara(st.t), 150); rolarTL(st.t); atualizarTempo(); buscarRaspando(); }
function buscarRaspando() {
  let falta = false; for (const l of [...camadas(st.t).filter(l => !ehAD(l.c)), ...brollsEm(st.t)]) { const v = videoDe(l.c); if (!v.paused) v.pause(); if (v.readyState < 1 || v.seeking) { falta = true; continue; } if (Math.abs(v.currentTime - l.local) > .03) { v.currentTime = l.local; falta = true; } }
  if (!falta) desenhoRaspando();
}
function desenhoRaspando() {
  if (tDes || desT === st.t) return; tDes = setTimeout(() => { tDes = 0; if (!st.raspando) return; const a = performance.now(); desT = st.t; desenhar(); ultDes = performance.now(); custoDes = custoDes * .6 + (ultDes - a) * .4; buscarRaspando(); }, Math.max(0, ultDes + Math.max(45, custoDes * 2) - performance.now()));
}
const chegouQuadro = () => { if (st.raspando) { desT = -1; desenhoRaspando(); } else pedirDesenho(); };
function irPara(t, rolar = true) {
  pararDeRaspar();
  st.t = clamp(t, 0, total());
  for (const l of [...camadas(st.t).filter(l => !ehAD(l.c)), ...brollsEm(st.t)]) { const v = videoDe(l.c); if (!v.paused) v.pause(); if (v.readyState >= 1 && Math.abs(v.currentTime - l.local) > 0.01) v.currentTime = l.local; }
  podarVideos(st.t); if (rolar) rolarTL(st.t); desenhar();
}
// Movimento só se julga tocando: toca um trecho sozinho e para (volta para o ponto pedido, se houver).
function verTrecho(de, ate, volta = null) { parar(); irPara(Math.max(0, de)); st.pararEm = Math.min(total() - .05, ate); st.voltarPara = volta; return tocar(); }
async function carregarSom(id, file) { try { const ac = AC || new (window.AudioContext || window.webkitAudioContext)(); const ab = await file.arrayBuffer();
  SB[id] = await new Promise((ok, no) => { const r = ac.decodeAudioData(ab, ok, no); if (r && r.then) r.then(ok, no); }); } catch (e) { reg('som do padrão ' + id + ' não abriu: ' + (e?.message || e)); } }

export { agendarAudio, aprontarVoz, trocarSom, prepararAudio, AC, fontesAtivas, relogio, raf, garantirAC, tocar, sincronizarVideos, somMudo, sessaoDeSom, parar, irPara, raspar, chegouQuadro, verTrecho, carregarSom, porAC, esParado, menosNitida };
