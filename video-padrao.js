// Media Studio · Vídeo: padrões do Video Studio que rodam no aparelho, sem servidor (Caio, 02/12/2026 22:25:
// "conter o máximo de funcionalidades do Video Studio"). Funções puras: o editor (video-lite.js) chama na prévia
// e na exportação, então o que se vê tocando é o que sai no arquivo.
//   - gancho padrão (Black Friday 4): aproximação lenta no rosto durante o primeiro take, som de antecipação que
//     termina exatamente no corte e impacto no começo do segundo take;
//   - música abaixa quando há fala (pelas palavras da legenda), como o duck do Video Studio;
//   - zonas do Instagram na prévia (nunca no arquivo), as mesmas de app/montage-safe-zones.js;
//   - conferência das regras do Caio (versão do conferencia_regras.py para o celular).

export const PADRAO = () => ({ gancho: { ativo: false, zoom: true, antecipacao: true, impacto: true, forca: 0.16 },
  duck: { ativo: true, nivel: 0.32 }, zonas: false });
export const padrao = P => { P.padrao = Object.assign(PADRAO(), P.padrao || {}); P.padrao.gancho = Object.assign(PADRAO().gancho, P.padrao.gancho || {});
  P.padrao.duck = Object.assign(PADRAO().duck, P.padrao.duck || {}); return P.padrao; };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = p => p * p * (3 - 2 * p);

// ---------- gancho ----------
// fator de escala do take no tempo t (só o primeiro take): começa em 1 e chega a 1 + força no corte
export function zoomGancho(P, L, t) {
  const g = P.padrao?.gancho; if (!g?.ativo || !g.zoom || !L.length) return 1;
  const a = L[0]; if (a.c?.tipo === 'ad' || t < a.ini || t > a.ini + a.d) return 1;   // antes e depois fica parado
  return 1 + g.forca * suave(clamp((t - a.ini) / Math.max(.1, a.d), 0, 1));
}
// tempo do corte do gancho (fim do primeiro take, descontada a transição)
export const corteGancho = L => L.length > 1 ? L[1].ini : L.length ? L[0].ini + L[0].d : 0;


// Sons do gancho: os mesmos arquivos que Caio escolheu na tabela de sons do Mac (padroes/som.json), guardados no aparelho.
// Regra de Caio: nunca som sintetizado pelo programa; ação sem som escolhido fica sem som. sons = { 'gancho-antecipacao': AudioBuffer, ... }
export const SONS = [['gancho-antecipacao', 'Antecipação do gancho', 'riser-5s'], ['gancho-resolucao', 'Impacto no corte', 'impact-bass-1'], ['zoom', 'Zoom do ritmo', 'whoosh-short']];
const VOL_SOM = .55;   // som atrás da voz (tabela: volume relativo baixo, nada na frente)
function tocarBuf(ac, buf, quando, off, saida, vol) { const s = ac.createBufferSource(); s.buffer = buf; const g = ac.createGain(); g.gain.value = vol; s.connect(g); g.connect(saida); s.start(Math.max(0, quando), Math.max(0, off)); return s; }
export function agendarSonsGancho(ac, P, L, tIni, quando, saida, sons = {}) {
  const g = P.padrao?.gancho; if (!g?.ativo || !L.length) return [];
  const corte = corteGancho(L), fontes = [], em = tt => quando + (tt - tIni);
  const ant = sons['gancho-antecipacao'];
  if (g.antecipacao && ant && corte > tIni) { // termina exatamente no corte: começa antes, ou entra pelo meio se o take for curto
    const ini = Math.max(L[0].ini, corte - ant.duration), off = ant.duration - (corte - ini), t0 = Math.max(ini, tIni);
    const s = tocarBuf(ac, ant, em(t0), off + (t0 - ini), saida, VOL_SOM); s.stop(em(corte)); fontes.push(s); }
  const imp = sons['gancho-resolucao'];
  if (g.impacto && imp && L.length > 1 && corte >= tIni - .01) fontes.push(tocarBuf(ac, imp, em(Math.max(corte, tIni)), Math.max(0, tIni - corte), saida, VOL_SOM));
  return fontes;
}

// ---------- ritmo: zoom nas palavras fortes (Video Studio: efeitos de ritmo e palavra até a próxima mudança) ----------
// Regra do Caio: algo muda a cada 2 a 3 s, nunca menos de 1 s entre efeitos, até 5 s em explicação. O zoom entra na palavra
// forte e fica até a próxima mudança (aproxima numa, solta na outra); cada corte volta ao enquadramento do take.
export const RITMO = () => ({ ativo: false, forca: .12, som: false, eventos: [] });
export function gerarRitmo(P, L, T, peso) {
  const R = P.ritmo = Object.assign(RITMO(), P.ritmo || {}); R.eventos = R.eventos.filter(e => e.manual);
  const ws = P.palavras || []; if (!ws.length || !L.length) return R;
  const cortes = L.map(l => l.ini).concat([T]), textos = (P.textos || []).map(t => t.de), inicio = L.length > 1 ? L[1].ini + .8 : L[0].ini + 1;
  const livre = t => cortes.every(c => Math.abs(c - t) >= .8) && textos.every(c => Math.abs(c - t) >= .8) && R.eventos.every(e => Math.abs(e.t - t) >= 1);
  const doTake = t => L.find(l => t >= l.ini && t < l.ini + l.d);
  const cand = ws.map((w, i) => ({ t: w.de, w: w.w, p: peso(ws, i) })).filter(c => c.p > 3 && c.t >= inicio && doTake(c.t)?.c?.tipo !== 'ad');
  let ult = inicio - 2;
  while (true) {
    const corte = cortes.find(c => c > ult && c < ult + 2.2); if (corte !== undefined) { ult = corte; continue; }   // o corte já é a mudança
    const janela = (a, b) => cand.filter(c => c.t >= a && c.t <= b && livre(c.t)).sort((x, y) => y.p - x.p)[0];
    const c = janela(ult + 1.6, ult + 3.2) || janela(ult + 3.2, ult + 5); if (!c) { const prox = cand.find(c => c.t > ult + 5 && livre(c.t)); if (!prox) break; ult = prox.t - 2.5; continue; }
    R.eventos.push({ t: c.t, w: c.w }); ult = c.t;
  }
  R.eventos.sort((a, b) => a.t - b.t); R.ativo = true; return R;
}
// nível de zoom no tempo t dentro do take l: alterna aproximar e soltar a cada evento, recomeça em 1 a cada take
export function zoomRitmo(P, l, t) {
  const R = P.ritmo; if (!R?.ativo || !R.eventos.length || l.c?.tipo === 'ad') return 1;
  let nivel = 1, antes = 1, tEv = null, k = 0;
  for (const e of R.eventos) { if (e.t < l.ini || e.t >= l.ini + l.d) continue; if (e.t > t) break; antes = nivel; nivel = k++ % 2 === 0 ? 1 + R.forca : 1; tEv = e.t; }
  if (tEv === null) return 1; const p = clamp((t - tEv) / .14, 0, 1);
  return antes + (nivel - antes) * (1 - Math.pow(1 - p, 3));
}
// som no zoom (opcional): o som de zoom da tabela, só nos zooms que aproximam
export function agendarSonsRitmo(ac, P, tIni, quando, saida, sons = {}) {
  const R = P.ritmo, z = sons.zoom; if (!R?.ativo || !R.som || !z) return [];
  return R.eventos.filter((e, k) => k % 2 === 0 && e.t >= tIni).map(e => tocarBuf(ac, z, quando + (e.t - tIni) - .08, 0, saida, VOL_SOM));
}

// ---------- música abaixa na fala ----------
// trechos de fala na linha do tempo, juntando pausas curtas (as palavras da legenda já estão no tempo da sequência)
export function trechosFala(palavras, junta = .45) {
  const out = []; for (const w of [...(palavras || [])].sort((a, b) => a.de - b.de)) {
    const u = out[out.length - 1]; if (u && w.de - u.ate <= junta) u.ate = Math.max(u.ate, w.ate); else out.push({ de: w.de, ate: w.ate }); }
  return out;
}
// automação de um ganho extra da música: 1 sem fala, nivel durante a fala, rampas de 0,15 s
export function automatizarDuck(param, P, tIni, quando, fim) {
  const d = P.padrao?.duck; param.setValueAtTime(1, quando); if (!d?.ativo || !P.palavras?.length) return;
  const em = tt => quando + Math.max(0, tt - tIni), r = .15;
  for (const s of trechosFala(P.palavras)) {
    if (s.ate < tIni || s.de > fim) continue;
    const a = Math.max(tIni, s.de - r), b = Math.max(tIni, s.ate);
    if (s.de - r > tIni) param.setValueAtTime(1, em(a)); else param.setValueAtTime(d.nivel, em(tIni));
    param.linearRampToValueAtTime(d.nivel, em(Math.max(tIni, s.de))); param.setValueAtTime(d.nivel, em(b)); param.linearRampToValueAtTime(1, em(b + r));
  }
}

// ---------- zonas do Instagram (Reels 1080 × 1920): perfil no topo, legenda/música embaixo, botões à direita ----------
export const ZONAS = [[0, 0, 1, 230 / 1920], [0, 1 - 380 / 1920, 1, 1], [1 - 140 / 1080, 880 / 1920, 1, 1 - 380 / 1920]];
export function desenharZonas(ctx, W, H) {
  ctx.save(); ctx.fillStyle = 'rgba(255,60,120,.16)'; ctx.strokeStyle = 'rgba(255,60,120,.7)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
  for (const [x0, y0, x1, y1] of ZONAS) { ctx.fillRect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H); ctx.strokeRect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H); }
  ctx.restore();
}
const naZona = (r) => ZONAS.some(z => r[0] < z[2] && r[2] > z[0] && r[1] < z[3] && r[3] > z[1]);

// ---------- conferência das regras (mesmos nomes de padroes/regras.json) ----------
// item: {regra, estado: ok | aviso | olho, detalhe, acao?}
export function conferir(P, L, T) {
  const out = [], add = (regra, estado, detalhe, acao) => out.push({ regra, estado, detalhe, acao });
  const fala = P.clipes.some(c => c.vol > 0);
  if (!L.length) return out;
  // legenda em toda fala
  if (fala && !P.palavras.length) add('legenda', 'aviso', 'Há fala e o vídeo está sem legenda.', 'legenda');
  else if (fala) add('legenda', 'ok', 'Fala com legenda.');
  // primeiro bloco de 3 a 5 s, com gancho completo
  const d0 = L[0].d; add('primeiro_bloco', d0 >= 2.4 && d0 <= 5.2 ? 'ok' : 'aviso', d0 >= 2.4 && d0 <= 5.2 ? `Primeiro take com ${d0.toFixed(1)} s.` : `Primeiro take com ${d0.toFixed(1)} s; o padrão é de 3 a 5 s.`, d0 > 5.2 ? 'dividir' : null);
  const g = P.padrao?.gancho;
  const semSom = SONS.slice(0, 2).filter(([id]) => !(P._sons || {})[id]).map(x => x[1].toLowerCase());
  add('gancho_completo', g?.ativo && g.zoom && g.antecipacao && g.impacto && L.length > 1 && !semSom.length ? 'ok' : 'aviso',
    !g?.ativo ? 'Gancho padrão desligado.' : L.length < 2 ? 'O gancho precisa de um segundo take para o impacto.' : semSom.length ? 'Faltam no aparelho os sons do padrão: ' + semSom.join(' e ') + '.' : 'Zoom, antecipação e impacto no corte.', g?.ativo ? (semSom.length ? 'padrao' : null) : 'gancho');
  // antes e depois parado (sem zoom nem enquadramento girado)
  const adMov = P.clipes.filter(c => c.tipo === 'ad' && (Math.abs(c.zoom - 1) > .01 || c.rot));
  if (P.clipes.some(c => c.tipo === 'ad')) add('antes_depois', adMov.length ? 'aviso' : 'ok', adMov.length ? 'Antes e depois com zoom ou giro: a comparação precisa ficar parada.' : 'Antes e depois parado.');
  // música abaixa na fala
  if (P.musica && fala) add('musica_na_fala', P.padrao?.duck?.ativo && P.palavras.length ? 'ok' : 'aviso',
    !P.padrao?.duck?.ativo ? 'A música não abaixa quando há fala.' : P.palavras.length ? 'Música abaixa na fala.' : 'A música só abaixa na fala depois de gerar a legenda.', P.palavras.length ? 'padrao' : 'legenda');
  // zonas do Instagram (texto livre; a legenda tem posição própria)
  if (P.formato === '9:16') {
    const hits = P.textos.filter(t => { const w = Math.min(1, t.larg), h = Math.min(.5, t.tam * 1.2 * Math.max(1, Math.ceil(t.texto.length * t.tam * .55 / (1080 * t.larg))) / 1920);
      return naZona([t.x - w / 2, t.y - h / 2, t.x + w / 2, t.y + h / 2]) && t.larg < .95; });
    const legZona = P.palavras.length && (P.leg.y > 1 - 380 / 1920 - .02 || P.leg.y < 230 / 1920);
    if (hits.length || legZona) add('zonas_instagram', 'aviso', [hits.length ? 'Texto na zona do Instagram: ' + hits.map(t => '"' + t.texto.slice(0, 20) + '"').join(', ') : '', legZona ? 'legenda embaixo demais (a legenda do Reels cobre)' : ''].filter(Boolean).join('; '), 'zonas');
    else add('zonas_instagram', 'ok', 'Nada nas zonas do Instagram.');
  }
  // ritmo: algo muda a cada 2 a 3 s, nunca mais de 5 s parado
  const ev = [...new Set([0, ...L.map(l => l.ini), ...P.textos.map(t => t.de), ...(P.ritmo?.ativo ? P.ritmo.eventos.map(e => e.t) : []), ...(P.camadas || []).map(b => b.de), T].map(x => Math.round(x * 10) / 10))].sort((a, b) => a - b);
  const vazio = ev.slice(1).map((b, i) => [ev[i], b]).filter(([a, b]) => b - a > 5.5);
  add('ritmo_efeitos', vazio.length ? 'aviso' : 'ok', vazio.length ? 'Mais de 5 s sem corte, texto ou zoom: ' + vazio.map(([a, b]) => a.toFixed(1) + ' a ' + b.toFixed(1) + ' s').join(', ') : 'Ritmo dentro da regra.', vazio.length ? (P.palavras.length ? 'ritmo' : 'legenda') : null);
  // duração do vídeo (padrão 40 a 60 s em Reels; story livre)
  if (!P.story) add('duracao', T >= 20 && T <= 75 ? 'ok' : 'aviso', `Vídeo com ${Math.round(T)} s` + (T >= 20 && T <= 75 ? '.' : '; o padrão de Reels é de 40 a 60 s.'));
  // regras que só o olho decide
  add('sem_marca', 'olho', 'Nenhuma marca de aparelho aparece.');
  add('texto_fora_do_rosto', 'olho', 'Nenhum texto cobre rosto em primeiro plano.');
  const nOlhos = [...P.clipes, ...(P.camadas || [])].filter(c => c.olhos).length;
  add('olhos_borrados', 'olho', nOlhos ? `Olhos borrados em ${nOlhos} trecho(s): conferir se pegou o rosto certo.` : 'Rosto de paciente sem autorização de imagem com os olhos borrados.');
  return out;
}
export const resumo = itens => { const n = e => itens.filter(i => i.estado === e).length; return `${n('ok')} ok · ${n('aviso')} avisos · ${n('olho')} para conferir no olho`; };

// ---------- ganho automático da voz (como montage.voice_gain do Mac: fala em torno de -16 dB) ----------
export function ganhoVoz(buf) { // ganho para levar a fala do take ao alvo; mede só os trechos com som (acima de -45 dB)
  if (!buf) return 1; if (buf._ganho) return buf._ganho;
  const d = buf.getChannelData(0), sr = buf.sampleRate, J = Math.round(sr * .05); let soma = 0, n = 0;
  for (let i = 0; i + J <= d.length; i += J) { let e = 0; for (let k = i; k < i + J; k += 4) e += d[k] * d[k]; e /= J / 4; if (e > 3.2e-5) { soma += e; n++; } }
  if (!n) return (buf._ganho = 1);
  const db = 10 * Math.log10(soma / n), alvo = -16;
  return (buf._ganho = Math.min(6, Math.max(.6, Math.pow(10, (alvo - db) / 20))));
}

// ---------- corte das pausas (Video Studio: corte do padrão) ----------
// Pausas sem palavra acima de `min` segundos saem do take, com uma folga de `folga` de cada lado. Devolve quantos cortes.
// Corta trechos da linha do tempo (intervalos em segundos da sequência): cada take vira pedaços, e legenda, textos,
// camadas, ritmo e música andam para trás junto. Palavras dentro de um trecho cortado saem da legenda.
export function cortarIntervalos(P, L, ivs) {
  ivs = ivs.filter(([a, b]) => b - a > .05).sort((x, y) => x[0] - y[0]);
  const jun = []; for (const iv of ivs) { const u = jun[jun.length - 1]; if (u && iv[0] <= u[1] + .02) u[1] = Math.max(u[1], iv[1]); else jun.push([...iv]); }
  if (!jun.length) return 0;
  const novos = [], tiros = [];
  for (const l of L) {
    const c = l.c, v = c.vel || 1; if (c.tipo === 'ad' || c.vol <= 0) { novos.push(c); continue; }
    const ent = l.i > 0 ? L[l.i - 1].ov : 0, a0 = l.ini + ent, a1 = l.ini + l.d - l.ov;
    const ok = jun.map(([a, b]) => [Math.max(a, a0), Math.min(b, a1)]).filter(([a, b]) => b - a > .05);
    if (!ok.length) { novos.push(c); continue; }
    let ini = c.ini; const pedacos = [];
    for (const [a, b] of ok) { const sa = c.ini + (a - l.ini) * v, sb = c.ini + (b - l.ini) * v; if (sa - ini > .15) pedacos.push([ini, sa]); ini = sb; tiros.push([a, b]); }
    if (c.fim - ini > .15) pedacos.push([ini, c.fim]);
    pedacos.forEach(([i0, i1], k) => novos.push({ ...JSON.parse(JSON.stringify(c)), id: k ? c.id + 'p' + k + Date.now().toString(36) : c.id, ini: i0, fim: i1, fIn: k ? 0 : c.fIn, fOut: k < pedacos.length - 1 ? 0 : c.fOut,
      tr: k < pedacos.length - 1 ? { tipo: 'nenhuma', d: .5 } : c.tr }));
  }
  if (!tiros.length) return 0;
  tiros.sort((x, y) => x[0] - y[0]);
  const dentro = t => tiros.some(([a, b]) => t > a + .01 && t < b - .01);
  const mapa = t => { let s = 0; for (const [a, b] of tiros) { if (t >= b) s += b - a; else if (t > a) return a - s; } return t - s; };
  P.clipes = novos;
  P.palavras = (P.palavras || []).filter(w => !dentro((w.de + w.ate) / 2));
  for (const w of P.palavras) { w.de = mapa(w.de); w.ate = Math.max(w.de + .05, mapa(w.ate)); }
  for (const t of P.textos || []) { if (t.ad) continue; t.de = mapa(t.de); t.ate = Math.max(t.de + .2, mapa(t.ate)); }
  for (const b of P.camadas || []) { const d = b.ate - b.de; b.de = mapa(b.de); b.ate = b.de + d; }
  if (P.ritmo?.eventos) P.ritmo.eventos.forEach(e => e.t = mapa(e.t));
  if (P.musica) P.musica.de = mapa(P.musica.de);
  return tiros.length;
}

// Pausas de mais de `min` segundos viram corte seco, com `folga` de respiro de cada lado.
// Regra do Video Studio (Caio 12/11 e 28/11): corte que tira menos de 0,3 s só cria pulo na imagem; fica sem corte.
export function cortarPausas(P, L, { min = .5, folga = .12, minTirar = .3 } = {}) {
  const ws = [...(P.palavras || [])].sort((a, b) => a.de - b.de); if (!ws.length) return 0;
  const ivs = [];
  for (const l of L) {
    const c = l.c; if (c.tipo === 'ad' || c.vol <= 0) continue;
    const ent = l.i > 0 ? L[l.i - 1].ov : 0, a0 = l.ini + ent, a1 = l.ini + l.d - l.ov;
    const pw = ws.filter(w => w.ate > l.ini && w.de < l.ini + l.d); if (!pw.length) continue;
    let cur = a0;
    for (const w of pw) { if (w.de - cur > min) ivs.push([cur + (cur === a0 ? 0 : folga), w.de - folga]); cur = Math.max(cur, w.ate); }
    if (a1 - cur > min) ivs.push([cur + folga, a1]);
  }
  return cortarIntervalos(P, L, ivs.filter(([a, b]) => b - a >= minTirar));
}

// ---------- erros de fala (Caio, 09/12/2026 23:40: "igual o Video Studio") ----------
// Mesma regra do Video Studio (Caio 01/11 18:22 e 18:41): quando ele repete a frase até acertar, fica a ÚLTIMA tentativa.
// Frase = palavras até uma pausa de 0,3 s ou ponto final. Duas frases próximas (até 6 de distância) em que 60% das
// palavras de 3+ letras da menor aparecem na outra: a de antes sai. Também saem o começo abandonado ("hoje eu vou...
// hoje eu vou falar") e as hesitações soltas (éé, ãã, hum).
const normW = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const HESITA = new Set(['ee', 'eee', 'eeee', 'aa', 'aaa', 'ahn', 'han', 'hum', 'humm', 'hm', 'hmm', 'uhm', 'uh', 'um', 'umm', 'eh', 'ehh', 'aham']);
export function frasesDaFala(ws, { pausa = .3 } = {}) {
  const G = []; let g = null;
  ws.forEach((w, i) => { const ant = ws[i - 1];
    if (!g || w.de - ant.ate > pausa || /[.?!…]["”]?$/.test(ant.w)) { g = { ps: [] }; G.push(g); }
    g.ps.push(w); });
  for (const x of G) { x.todas = x.ps.map(w => normW(w.w)).filter(Boolean); x.fortes = x.todas.filter(w => w.length > 2); }
  return G;
}
export function errosDaFala(P) {
  const ws = [...(P.palavras || [])].sort((a, b) => a.de - b.de); if (ws.length < 3) return [];
  const G = frasesDaFala(ws), sai = new Set(), ivs = [];
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < Math.min(G.length, i + 7); j++) {
    if (sai.has(i)) break; const a = G[i], b = G[j]; if (sai.has(j)) continue;
    if (a.fortes.length >= 3 && b.fortes.length >= 3) {
      const curta = a.fortes.length <= b.fortes.length ? a.fortes : b.fortes, outra = new Set(curta === a.fortes ? b.fortes : a.fortes);
      if (curta.filter(w => outra.has(w)).length / curta.length >= .6) { sai.add(i); break; } }
    // começo abandonado: a frase inteira é o início da seguinte
    if (j === i + 1 && a.todas.length >= 2 && a.todas.length < b.todas.length && a.todas.every((w, k) => w === b.todas[k])) { sai.add(i); break; }
  }
  for (const i of sai) { const g = G[i], ant = G[i - 1], prox = G[i + 1];
    const a = Math.max(g.ps[0].de - .06, ant ? ant.ps[ant.ps.length - 1].ate + .06 : -1), b = prox ? prox.ps[0].de - .08 : g.ps[g.ps.length - 1].ate + .1;
    if (b > a) ivs.push([a, b]); }
  ws.forEach((w, i) => { if (!HESITA.has(normW(w.w)) || G.some((g, k) => sai.has(k) && g.ps.includes(w))) return;
    const ant = ws[i - 1], prox = ws[i + 1], a = Math.max(w.de - .04, ant ? ant.ate + .03 : -1), b = Math.min(w.ate + .04, prox ? prox.de - .03 : w.ate + .1);
    if (b > a) ivs.push([a, b]); });
  return ivs;
}
// Limpa a fala de uma vez: primeiro os erros (tentativas repetidas e hesitações), depois as pausas.
export function limparFala(P, layoutFn) {
  const ivsErro = errosDaFala(P), erros = ivsErro.length ? cortarIntervalos(P, layoutFn(), ivsErro) : 0;
  const pausas = cortarPausas(P, layoutFn());
  return { erros: erros ? ivsErro.length : 0, pausas };
}

// ---------- legenda presa ao vídeo de origem (Caio, 07/12/2026 19:38) ----------
// Antes cada palavra guardava só o tempo da sequência. Ao cortar, aparar, dividir ou mover um take, as palavras ficavam
// no tempo antigo: fora de ordem, um bloco de legenda esticava por cima dos outros e a fala de trechos cortados aparecia
// em outro lugar. Agora a fonte da verdade é P.falaFonte: cada palavra presa ao arquivo (m = mídia) e ao instante dele
// (s, e em segundos do arquivo). P.palavras vira derivado: só o que algum take ainda mostra, no tempo da sequência atual.
// `ultima` é o JSON de P.palavras produzido na última chamada; se P.palavras mudou por fora (legenda nova, texto
// corrigido, pausas cortadas), o que está na tela é reancorado antes de derivar. Devolve o novo `ultima`.
export function sincronizarLegenda(P, L, ultima) {
  const Lv = L.filter(l => l.c.tipo !== 'ad' && l.c.media);
  const agora = JSON.stringify(P.palavras || []);
  if (!Array.isArray(P.falaFonte) || agora !== ultima) {
    const vis = [];
    for (const w of P.palavras || []) {
      const l = Lv.find(l => w.de >= l.ini - 1e-3 && w.de < l.ini + l.d - (l.ov || 0)) || Lv.find(l => w.de >= l.ini - 1e-3 && w.de < l.ini + l.d);
      if (!l) continue; const c = l.c, v = c.vel || 1, { de, ate, ...resto } = w;
      vis.push({ ...resto, id: resto.id || 'w' + Math.random().toString(36).slice(2, 10), m: c.media, s: c.ini + (de - l.ini) * v, e: c.ini + (ate - l.ini) * v });
    }
    P.falaFonte = [...(Array.isArray(P.falaFonte) ? P.falaFonte.filter(f => f.vis === false) : []), ...vis];
  }
  const out = [];
  for (const f of P.falaFonte) {
    const l = Lv.find(l => l.c.media === f.m && f.s >= l.c.ini - 1e-3 && f.s < l.c.fim);
    f.vis = !!l; if (!l) continue;
    const c = l.c, v = c.vel || 1, { m, s, e, vis, ...resto } = f, de = l.ini + (s - c.ini) / v;
    out.push({ ...resto, de, ate: Math.max(de + .05, l.ini + (Math.min(e, c.fim) - c.ini) / v) });
  }
  out.sort((a, b) => a.de - b.de);
  P.palavras = out;
  // palavras-chave automáticas (kw) acompanham o take da palavra; se o trecho saiu, somem (vão para antes do zero)
  for (const t of P.textos || []) {
    if (!t.kw) continue; const dur = Math.max(.2, t.ate - t.de);
    if (t.km === undefined || Math.abs(t.de - (t.kde ?? NaN)) > 1e-6) {   // nova ou movida à mão: prende ao take de agora
      const l = Lv.find(l => t.de >= l.ini - 1e-3 && t.de < l.ini + l.d); if (!l) continue;
      t.km = l.c.media; t.ks = l.c.ini + (t.de - l.ini) * (l.c.vel || 1); }
    const l = Lv.find(l => l.c.media === t.km && t.ks >= l.c.ini - 1e-3 && t.ks < l.c.fim);
    if (l) { t.de = l.ini + (t.ks - l.c.ini) / (l.c.vel || 1); t.ate = t.de + dur; } else { t.de = -10 - dur; t.ate = -10; }
    t.kde = t.de;
  }
  return JSON.stringify(out);
}
