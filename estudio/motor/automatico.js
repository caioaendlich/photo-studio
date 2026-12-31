import * as PD from '../../video-padrao.js';
import { P, st, total, novoId, layout, ehAD, M, ZERO } from './estado.js';
import { parar, irPara } from './som.js';
import { limparVideos } from './midia.js';
import { pesoKW } from './palavras.js';
import { commit, atualizarTudo, status, progresso, reg } from './ganchos.js';

function palavraNoPonto() {
  let melhor = null, distancia = .46;
  for (const w of P.palavras) {
    const d = Math.max(w.de-st.t,st.t-w.ate,0);
    if (d < distancia) { melhor=w; distancia=d; }
  }
  return melhor;
}
function limparFalaAgora(env, op) { // pausas detectadas pelo som e erros de fala (tentativa repetida, começo abandonado, éé/hum), sempre onde o som está quieto
  const r = PD.limparFala(P, layout, env, op); P.falaLimpa = true; P.cortesFala = {pausas:r.pausas, erros:r.erros}; limparVideos();
  for (const x of r.lista || []) reg('corte de erro (' + x.motivo + ') ' + x.iv[0].toFixed(2) + '–' + x.iv[1].toFixed(2) + ' s');
  if (!env) reg('fala limpa sem o envelope do som (cortes só pelas palavras)');
  if (P.ritmo?.ativo) PD.gerarRitmo(P, layout(), total(), pesoKW);
  reg('fala limpa: ' + r.erros + ' erro(s), ' + r.pausas + ' pausa(s)'); commit(); atualizarTudo(); return r;
}
const RITMOS = { '1.5': [1.5], '2': [2], '3': [3], misto: [1.5, 1.5, 2, 3] };
function trechosRapidos(medias, ritmo, alvo) {
  const seq = RITMOS[ritmo] || RITMOS.misto, media = seq.reduce((a, b) => a + b, 0) / seq.length, PONTA = .3, ok = [];
  const uteis = medias.map(m => Math.max(0, (m.dur || 0) - 2 * PONTA));
  // quantos trechos cabem em cada take sem repetir imagem (meio trecho de folga entre um e outro)
  const cabem = uteis.map(u => u >= media ? Math.max(1, Math.floor((u + media * .5) / (media * 1.5))) : (u >= .8 ? 1 : 0));
  let quer = cabem.slice();
  if (alvo > 0) {   // duração escolhida: divide os trechos entre os takes pelo tamanho de cada um, pelo menos 1 por take
    const N = Math.max(medias.length, Math.round(alvo / media)), soma = uteis.reduce((a, b) => a + b, 0) || 1;
    quer = uteis.map((u, i) => cabem[i] ? Math.min(cabem[i], Math.max(1, Math.round(N * u / soma))) : 0);
  }
  let k = 0;
  medias.forEach((m, i) => {
    const n = quer[i]; if (!n) return; const u = uteis[i];
    const durs = Array.from({ length: n }, () => Math.min(seq[k++ % seq.length], u));
    const livre = Math.max(0, u - durs.reduce((a, b) => a + b, 0)), vao = n > 1 ? livre / (n - 1) : livre / 2;
    let t = PONTA + (n > 1 ? 0 : vao);
    durs.forEach(d => { ok.push({ media: m, ini: +t.toFixed(3), fim: +Math.min(m.dur - .05, t + d).toFixed(3) }); t += d + vao; });
  });
  return ok;
}
async function analisarTake(m) {
  if (m.an) return m.an; const salvo = P.rapido?.an?.[m.id]; if (salvo) return (m.an = salvo);
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = m.prox || m.url;   // a cópia de trabalho busca rápido; o 4K levava até 1,5 s por quadro
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('vídeo não abriu')); setTimeout(ok, 4000); });
  const cw = 54, ch = 96, c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true });
  const passo = 1 / 3, ts = [], nit = [], mov = []; let ant = null;
  for (let t = .15; t < m.dur - .1; t += passo) {
    if (st.cancelar) { v.removeAttribute('src'); v.load(); throw new Error('cancelado'); }
    v.currentTime = t; await new Promise(ok => { const f = () => { v.removeEventListener('seeked', f); ok(); }; v.addEventListener('seeked', f); setTimeout(f, 1500); });
    g.drawImage(v, 0, 0, cw, ch); const d = g.getImageData(0, 0, cw, ch).data, y = new Float32Array(cw * ch);
    for (let i = 0; i < cw * ch; i++) y[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    let sl = 0, sl2 = 0, n = 0; for (let yy = 1; yy < ch - 1; yy++) for (let xx = 1; xx < cw - 1; xx++) { const i = yy * cw + xx, L = 4 * y[i] - y[i - 1] - y[i + 1] - y[i - cw] - y[i + cw]; sl += L; sl2 += L * L; n++; }
    let df = 0; if (ant) { for (let i = 0; i < y.length; i++) df += Math.abs(y[i] - ant[i]); df /= y.length; }
    ts.push(+t.toFixed(2)); nit.push(+(sl2 / n - (sl / n) ** 2).toFixed(1)); mov.push(+df.toFixed(2)); ant = y;
  }
  v.removeAttribute('src'); v.load();
  if (mov.length > 1) mov[0] = mov[1];
  m.an = { ts, nit, mov }; P.rapido = P.rapido || {}; (P.rapido.an = P.rapido.an || {})[m.id] = m.an; return m.an;
}
function melhoresJanelas(m, an, durs) {
  const med = a => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)] || 1; };
  const mn = med(an.nit) || 1, mm = med(an.mov) || 1;
  const nota = an.ts.map((_, i) => { const n = an.nit[i] / mn, mv = an.mov[i] / mm;
    return Math.min(n, 1.5) + .5 * Math.min(mv, 2) - (mv > 3.2 ? 1.5 : 0) - (n < .6 ? 1 : 0) - (mv < .25 ? .4 : 0); });
  const media = (a, z) => { let s = 0, k = 0, pior = 9; an.ts.forEach((t, i) => { if (t >= a && t <= z) { s += nota[i]; k++; pior = Math.min(pior, nota[i]); } }); return k ? s / k + .3 * Math.min(0, pior) : -9; };
  const ok = [];
  for (const d of [...durs].sort((x, y) => y - x)) {   // os trechos maiores escolhem primeiro
    let best = null;
    for (let a = .3; a + d <= m.dur - .3 + 1e-6; a += .25) {
      if (ok.some(o => a < o.fim + .3 && a + d > o.ini - .3)) continue;
      const sc = media(a, a + d); if (!best || sc > best.sc) best = { ini: +a.toFixed(3), fim: +(a + d).toFixed(3), sc };
    }
    if (best) ok.push(best);
  }
  return ok.sort((x, y) => x.ini - y.ini).map(o => ({ media: m, ini: o.ini, fim: o.fim }));
}
async function trechosInteligentes(medias, ritmo, alvo) {
  st.cancelar = false;
  const base = trechosRapidos(medias, ritmo, alvo), out = [];   // quantos trechos e de que tamanho, por take, vêm da conta espalhada
  for (let i = 0; i < medias.length; i++) {
    const m = medias[i], meus = base.filter(x => x.media === m); if (!meus.length) continue;
    progresso('Escolhendo os melhores trechos', 'Olhando o take ' + (i + 1) + ' de ' + medias.length + '…', i / medias.length);
    try { const ta = Date.now(), an = await analisarTake(m); reg('rápido: take ' + (i + 1) + ' analisado · ' + an.ts.length + ' quadros · ' + ((Date.now() - ta) / 1000).toFixed(1) + 's'); const j = melhoresJanelas(m, an, meus.map(x => +(x.fim - x.ini).toFixed(3)));
      out.push(...(j.length === meus.length ? j : meus)); }
    catch (e) { if (e?.message === 'cancelado') { progresso(); throw e; } reg('procedimento rápido: análise falhou no take ' + (i + 1) + ': ' + (e?.message || e)); out.push(...meus); }
  }
  progresso(); return out;
}
// Transições (Caio, 08/12/2026 13:17): corte seco na maior parte; a cada 3 cortes entra uma de recorte de tela, alternando.
const TR_RAPIDO = ['janela', 'fatias', 'abrir', 'zoom'];
async function montarRapido(ritmo, alvo, modo = 'inteligente') {
  parar();
  const ids = [...new Set([...(P.rapido?.medias || []), ...P.clipes.filter(c => !c.respiro && !ehAD(c)).map(c => c.media)])].filter(id => M[id]);   // takes adicionados depois entram no fim
  if (!ids.length) return status('Adicione os takes primeiro.', true);
  reg('rápido: início · ritmo ' + ritmo + ' · alvo ' + alvo + ' · modo ' + modo + ' · takes ' + ids.length + ' (' + ids.map(id => (M[id].dur || 0).toFixed(1) + 's').join(', ') + ')');
  const t0 = Date.now(); let tr;
  try { tr = modo === 'inteligente' ? await trechosInteligentes(ids.map(id => M[id]), ritmo, alvo) : trechosRapidos(ids.map(id => M[id]), ritmo, alvo); }
  catch (e) { progresso(); if (e?.message === 'cancelado') { reg('rápido: cancelado'); return status('Montagem cancelada. Nada mudou.'); } reg('rápido: ERRO na escolha · ' + (e?.message || e)); return status('Não consegui montar: ' + (e?.message || e), true); }
  reg('rápido: ' + tr.length + ' trechos em ' + ((Date.now() - t0) / 1000).toFixed(1) + 's · ' + tr.map(x => x.ini.toFixed(1) + '-' + x.fim.toFixed(1)).join(' '));
  if (modo === 'inteligente' && st.cancelar) return status('Montagem cancelada.');
  if (!tr.length) return status('Os takes são curtos demais para cortar nesse ritmo.', true);
  P.clipes = tr.map(x => ({ id: novoId('c'), media: x.media.id, ini: x.ini, fim: x.fim, vel: 1, vol: 0, fIn: 0, fOut: 0, modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0, adj: { ...ZERO }, look: 0, tr: { tipo: 'nenhuma', d: .5 } }));
  if (modo !== 'seco') P.clipes.forEach((c, i) => { if (i % 3 === 2 && i < P.clipes.length - 1) c.tr = { tipo: TR_RAPIDO[Math.floor(i / 3) % TR_RAPIDO.length], d: .45 }; });
  P.rapido = { ...(P.rapido || {}), ritmo, alvo, modo, medias: ids };
  if (P.musica && M[P.musica.media]) {
    P.musica.dur = Math.min(M[P.musica.media].dur, total());
  }
  commit(); atualizarTudo(); irPara(0);
  status();
  return true;
}

export { palavraNoPonto, limparFalaAgora, RITMOS, trechosRapidos, analisarTake, melhoresJanelas, trechosInteligentes, TR_RAPIDO, montarRapido };
