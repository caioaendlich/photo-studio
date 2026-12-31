// Media Studio · Vídeo: padrões do Video Studio que rodam no aparelho, sem servidor (Caio, 02/12/2026 22:25:
// "conter o máximo de funcionalidades do Video Studio"). Funções puras: o editor (video-lite.js) chama na prévia
// e na exportação, então o que se vê tocando é o que sai no arquivo.
//   - gancho padrão (Black Friday 4): aproximação lenta no rosto durante o primeiro take, som de antecipação que
//     termina exatamente no corte e impacto no começo do segundo take;
//   - música abaixa quando há fala (pelas palavras da legenda), como o duck do Video Studio;
//   - zonas do Instagram na prévia (nunca no arquivo), as mesmas de app/montage-safe-zones.js;
//   - conferência das regras do Caio (versão do conferencia_regras.py para o celular).

export const PADRAO = () => ({ gancho: { ativo: false, zoom: true, antecipacao: true, impacto: true, forca: 0.2 },
  duck: { ativo: true, nivel: 0.32 }, zonas: false });
// Completa o que falta no próprio objeto, sem trocá-lo por outro: um controle aberto na tela guarda a referência dele.
const completa = (o, d) => { for (const k in d) if (o[k] === undefined) o[k] = d[k]; return o; };
export const padrao = P => { const d = PADRAO(), p = completa(P.padrao ||= {}, d); completa(p.gancho, d.gancho); completa(p.duck, d.duck); return p; };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = p => p * p * (3 - 2 * p);

// ---------- gancho ----------
// O gancho é a primeira frase. Os cortes automáticos partem a mesma fala em vários pedaços: o zoom atravessa todos, porque
// o take continua o mesmo (Caio 30/12: "ativo o gancho e ele não faz nada"; ele acabava no primeiro corte, às vezes em 1 s).
// Termina no take seguinte, se ele vier em até 4 s; senão, no primeiro corte da fala entre 2,2 e 4,6 s; senão, na primeira
// pausa; sem legenda, em 3 s. No fim o zoom volta a 1 de uma vez, em cima do corte.
function ganchoEm(P, L) {
  if (!L.length) return { fim: 0, k: 0, ate: 0 }; const a = L[0]; let k = 0;
  while (L[k + 1] && L[k + 1].c?.media === a.c?.media && L[k + 1].c?.tipo !== 'ad' && !L[k + 1].c?.respiro) k++;
  const prox = L[k + 1], fimTake = L[k].ini + L[k].d; if (prox && prox.ini - a.ini <= 4) return { fim: prox.ini, k, ate: prox.ini + (L[k].ov || 0) };
  const seco = L.slice(1, k + 1).find(l => l.ini - a.ini >= 2.2 && l.ini - a.ini <= 4.6); if (seco) return { fim: seco.ini, k, ate: seco.ini };
  const ws = [...(P.palavras || [])].filter(w => w.de >= a.ini).sort((x, y) => x.de - y.de); let fim = Math.min(fimTake, a.ini + 3);
  for (let i = 0; i < ws.length - 1; i++) { const f = ws[i].ate; if (f - a.ini >= 2.2 && (ws[i + 1].de - f > .3 || /[.?!,…]["”]?$/.test(ws[i].w))) { fim = Math.min(fimTake, Math.min(a.ini + 4, f + .05)); break; } }
  return { fim, k, ate: fim };
}
export const fimGancho = (P, L) => ganchoEm(P, L).fim;
// fator de escala no tempo t: começa em 1 e chega a 1 + força no fim do gancho. l é o take desenhado: na passagem, o seguinte já entra em 1.
export function zoomGancho(P, L, t, l) {
  const g = P.padrao?.gancho; if (!g?.ativo || !g.zoom || !L.length || L[0].c?.tipo === 'ad' || t < L[0].ini) return 1;   // antes e depois fica parado
  const { fim, k, ate } = ganchoEm(P, L); if (t >= ate || l && l.i > k) return 1;
  return 1 + g.forca * suave(clamp((t - L[0].ini) / Math.max(.1, fim - L[0].ini), 0, 1));
}
export const corteGancho = (L, P) => P ? fimGancho(P, L) : L.length > 1 ? L[1].ini : L.length ? L[0].ini + L[0].d : 0;


// Sons do gancho: os mesmos arquivos que Caio escolheu na tabela de sons do Mac (padroes/som.json), guardados no aparelho.
// Regra de Caio: nunca som sintetizado pelo programa; ação sem som escolhido fica sem som. sons = { 'gancho-antecipacao': AudioBuffer, ... }
export const SONS = [['gancho-antecipacao', 'Antecipação do gancho', 'riser-5s'], ['gancho-resolucao', 'Impacto no corte', 'impact-bass-1'], ['zoom', 'Zoom do ritmo', 'whoosh-short']];
const VOL_SOM = .55;   // som atrás da voz (tabela: volume relativo baixo, nada na frente)
function tocarBuf(ac, buf, quando, off, saida, vol) { const s = ac.createBufferSource(); s.buffer = buf; const g = ac.createGain(); g.gain.value = vol; s.connect(g); g.connect(saida); s.start(Math.max(0, quando), Math.max(0, off)); return s; }
export function agendarSonsGancho(ac, P, L, tIni, quando, saida, sons = {}) {
  const g = P.padrao?.gancho; if (!g?.ativo || !L.length) return [];
  const corte = corteGancho(L, P), fontes = [], em = tt => quando + (tt - tIni);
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
// Medidas nos três prints do iPhone de Caio (26/12/2026): feed e Reel aberto juntos. As laterais são o corte do Reel aberto.
export const ZONAS = [[0, 0, 1, 250 / 1920], [0, 1680 / 1920, 1, 1], [905 / 1080, 1100 / 1920, 1, 1680 / 1920], [0, 250 / 1920, 52 / 1080, 1680 / 1920], [1028 / 1080, 250 / 1920, 1, 1100 / 1920]];
// caixas medidas no desenho, em pixels do quadro: devolve só as que o Instagram cobriria
export const cobertos = (caixas, W, H) => caixas.filter(b => { const c = Math.abs(Math.cos(b.rot || 0)), s = Math.abs(Math.sin(b.rot || 0)), h = b.h * .78, w = (b.w * c + h * s) / 2 - 3, a = (b.w * s + h * c) / 2 - 3;
  return naZona([(b.cx - w) / W, (b.cy - a) / H, (b.cx + w) / W, (b.cy + a) / H]); });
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
  const d0 = L[0].d; if (!P.rapido) add('primeiro_bloco', d0 >= 2.4 && d0 <= 5.2 ? 'ok' : 'aviso', d0 >= 2.4 && d0 <= 5.2 ? `Primeiro take com ${d0.toFixed(1)} s.` : `Primeiro take com ${d0.toFixed(1)} s; o padrão é de 3 a 5 s.`, d0 > 5.2 ? 'dividir' : null);
  const g = P.padrao?.gancho;
  const semSom = SONS.slice(0, 2).filter(([id]) => !(P._sons || {})[id]).map(x => x[1].toLowerCase());
  if (!P.rapido) add('gancho_completo', g?.ativo && g.zoom && g.antecipacao && g.impacto && L.length > 1 && !semSom.length ? 'ok' : 'aviso',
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
    const legZona = P.palavras.length && (P.leg.y > 1680 / 1920 - .02 || P.leg.y < 250 / 1920 + .02);
    if (hits.length || legZona) add('zonas_instagram', 'aviso', [hits.length ? 'Texto na zona do Instagram: ' + hits.map(t => '"' + t.texto.slice(0, 20) + '"').join(', ') : '', legZona ? 'legenda embaixo demais (a legenda do Reels cobre)' : ''].filter(Boolean).join('; '), 'zonas');
    else add('zonas_instagram', 'ok', 'Nada nas zonas do Instagram.');
  }
  // ritmo: algo muda a cada 2 a 3 s, nunca mais de 5 s parado
  const ev = [...new Set([0, ...L.map(l => l.ini), ...P.textos.map(t => t.de), ...(P.ritmo?.ativo ? P.ritmo.eventos.map(e => e.t) : []), ...(P.camadas || []).map(b => b.de), T].map(x => Math.round(x * 10) / 10))].sort((a, b) => a - b);
  const vazio = ev.slice(1).map((b, i) => [ev[i], b]).filter(([a, b]) => b - a > 5.5);
  add('ritmo_efeitos', vazio.length ? 'aviso' : 'ok', vazio.length ? 'Mais de 5 s sem corte, texto ou zoom: ' + vazio.map(([a, b]) => a.toFixed(1) + ' a ' + b.toFixed(1) + ' s').join(', ') : 'Ritmo dentro da regra.', vazio.length ? (P.palavras.length ? 'ritmo' : 'legenda') : null);
  // duração do vídeo (padrão 40 a 60 s em Reels; story livre)
  if (!P.story && !P.rapido) add('duracao', T >= 20 && T <= 75 ? 'ok' : 'aviso', `Vídeo com ${Math.round(T)} s` + (T >= 20 && T <= 75 ? '.' : '; o padrão de Reels é de 40 a 60 s.'));
  // regras que só o olho decide
  add('sem_marca', 'olho', 'Nenhuma marca de aparelho aparece.');
  add('texto_fora_do_rosto', 'olho', 'Nenhum texto cobre rosto em primeiro plano.');
  const nOlhos = [...P.clipes, ...(P.camadas || [])].filter(c => c.olhos).length;
  add('olhos_borrados', 'olho', nOlhos ? `Olhos borrados em ${nOlhos} trecho(s): conferir se pegou o rosto certo.` : 'Rosto de paciente sem autorização de imagem com os olhos borrados.');
  return out;
}
export const resumo = itens => { const n = e => itens.filter(i => i.estado === e).length; return `${n('ok')} ok · ${n('aviso')} avisos · ${n('olho')} para conferir no olho`; };

// Curva discreta, sem transposição de tom nem processamento em servidor.
export function vozSuave(ac,dest){
  const corpo=ac.createBiquadFilter(),sibilancia=ac.createBiquadFilter();
  corpo.type='peaking';corpo.frequency.value=3150;corpo.Q.value=1.1;corpo.gain.value=-1.8;
  sibilancia.type='highshelf';sibilancia.frequency.value=Math.min(6300,ac.sampleRate*.37);
  sibilancia.gain.value=-2.2;
  corpo.connect(sibilancia);sibilancia.connect(dest);
  return corpo;
}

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
  if (!tiros.length || !novos.length) return 0;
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

// ---------- envelope de som (Caio 10/12 02:00: cortava antes da hora, tempo demais e onde não devia) ----------
// A hora das palavras que o modelo de fala devolve erra por até meio segundo; cortar por ela come o fim e o começo das
// palavras. Agora todo corte de pausa e de erro só acontece onde o SOM está quieto de verdade (envelope a cada 10 ms).
export function envelopeDe(audio, sr = 16000) {
  const passo = Math.round(sr / 100), n = Math.floor(audio.length / passo), r = new Float32Array(n);
  for (let k = 0; k < n; k++) { let q = 0; for (let i = k * passo, f = i + passo; i < f; i++) q += audio[i] * audio[i]; r[k] = Math.sqrt(q / passo); }
  const ord = Float32Array.from(r).sort(), ruido = ord[Math.floor(n * .1)] || 0, fala = ord[Math.floor(n * .9)] || 0;
  return { r, dt: .01, lim: Math.max(.0001, Math.min(fala * .32, ruido + .075 * (fala - ruido))) };
}
// trechos quietos (segundos) com pelo menos `min` de duração; ignora estalos de até 40 ms no meio do silêncio
export function quietos(env, min = .3) {
  const out = [], { r, dt, lim } = env; let ini = -1, alto = 0;
  for (let k = 0; k <= r.length; k++) {
    const q = k < r.length && r[k] < lim;
    if (q) { if (ini < 0) ini = k; alto = 0; }
    else if (ini >= 0) { if (k < r.length && ++alto <= 4) continue; const fim = k - alto; if ((fim - ini) * dt >= min) out.push([ini * dt, fim * dt]); ini = -1; alto = 0; }
  }
  return out;
}

// Pausas: todo silêncio de mais de `min` segundos vira corte seco, deixando `antes` de respiro depois da fala e
// `depois` antes da próxima palavra. O Story usa um respiro menor que a montagem manual.
export function cortarPausas(P, L, { min = .48, antes = .13, depois = .11, minTirar = .23, env = null } = {}) {
  const ivs = [];
  if (env) {
    for (const [a, b] of quietos(env, min)) { const ia = a < .05 ? 0 : a + antes, ib = b - depois; if (ib - ia >= minTirar) ivs.push([ia, ib]); }
  } else {   // sem o som (não deveria acontecer): só pelas palavras, com folga maior
    const ws = [...(P.palavras || [])].sort((x, y) => x.de - y.de); let cur = 0;
    for (const w of ws) { if (w.de - cur > min + .3) ivs.push([cur + .3, w.de - .3]); cur = Math.max(cur, w.ate); }
  }
  return cortarIntervalos(P, L, ivs.filter(([a, b]) => b - a >= minTirar));
}

// ---------- erros de fala ----------
// Regra do Video Studio (Caio 01/11): quando ele repete a frase até acertar, fica a ÚLTIMA tentativa. Agora mais estrito:
// só a frase vizinha (ou a seguinte a ela), até 6 s de distância, com 70% das palavras de 3+ letras da menor na outra E
// na mesma ordem. Assunto repetido no vídeo (laser, pele, tratamento) não basta mais. Começo abandonado ("hoje eu vou...
// hoje eu vou falar") e éé/hum soltos também saem. O corte cai no meio do silêncio antes e depois; sem silêncio, não corta.
const normW = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const HESITA = new Set(['ee', 'eee', 'eeee', 'aa', 'aaa', 'ahn', 'han', 'hum', 'humm', 'hm', 'hmm', 'uhm', 'uh', 'umm', 'ehh']);
export function frasesDaFala(ws, { pausa = .35 } = {}) {
  const G = []; let g = null;
  ws.forEach((w, i) => { const ant = ws[i - 1];
    if (!g || w.quebra || w.de - ant.ate > pausa || /[.?!…]["”]?$/.test(ant.w)) { g = { ps: [] }; G.push(g); }
    g.ps.push(w); });
  for (const x of G) { x.todas = x.ps.map(w => normW(w.w)).filter(Boolean); x.fortes = x.todas.filter(w => w.length > 2); x.de = x.ps[0].de; x.ate = x.ps[x.ps.length - 1].ate; }
  return G;
}
const lcs = (a, b) => { const d = Array(b.length + 1).fill(0); for (const x of a) { let p = 0; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = x === b[j - 1] ? p + 1 : Math.max(d[j], d[j - 1]); p = t; } } return d[b.length]; };
// meio do maior silêncio entre t0 e t1 (ou null se não houver silêncio de 120 ms)
function meioQuieto(env, t0, t1, qs) {
  if (!env) return (t0 + t1) / 2;
  let best = null; for (const [a, b] of qs) { const x = Math.max(a, t0 - .15), y = Math.min(b, t1 + .15); if (y - x >= .12 && (!best || y - x > best[1] - best[0])) best = [x, y]; }
  return best ? (best[0] + best[1]) / 2 : null;
}
const ressalvas = g => g.todas.filter(w => /[0-9]|^(nao|sem|nunca|nem|menos|mais|um|uma|duas|dois|tres|quatro|cinco|seis|sete|oito|nove|dez)$/.test(w)).join(' ');
export function errosDaFala(P, env = null) {
  const ws = [...(P.palavras || [])].sort((a, b) => a.de - b.de); if (ws.length < 3) return [];
  const qs = env ? quietos(env, .12) : [];
  // Uma retomada pode ter palavras contíguas no Whisper, mesmo com uma pausa audível.
  const marcadas = ws.map((w,i) => {
    if (!i) return w;
    const ant = ws[i-1], entre = meioQuieto(env,ant.ate,w.de,qs);
    return env && entre != null && entre > ant.de && entre < w.ate ? {...w, quebra:true} : w;
  });
  const G = frasesDaFala(marcadas, {pausa:.26}), sai = new Map();
  for (let i = 0; i < G.length - 1; i++) for (let j = i + 1; j <= Math.min(G.length - 1, i + 2); j++) {
    const a = G[i], b = G[j]; if (b.de - a.ate > 6) break;
    if (j === i+1 && a.todas.length >= 2 && a.todas.join(' ') === b.todas.join(' ')) {
      sai.set(i,'repetida'); break;
    }
    // Uma negação ou quantidade diferente pode mudar o sentido da frase.
    if (a.fortes.length >= 3 && b.fortes.length >= 3 && ressalvas(a) === ressalvas(b)) {
      const [cu, ou] = a.fortes.length <= b.fortes.length ? [a.fortes, b.fortes] : [b.fortes, a.fortes], set = new Set(ou);
      if (cu.filter(w => set.has(w)).length / cu.length >= .7 && lcs(a.fortes, b.fortes) / cu.length >= .7) { sai.set(i, 'repetida'); break; } }
    if (j === i + 1 && !/[.!?]$/.test(a.ps.at(-1).w) && a.todas.length >= 2 && a.todas.length < b.todas.length && a.todas.every((w, k) => w === b.todas[k])) { sai.set(i, 'começo abandonado'); break; }
  }
  const ivs = [];
  for (const [i, motivo] of sai) { const g = G[i], ant = G[i - 1], prox = G[i + 1];
    const a = ant ? meioQuieto(env, ant.ate, g.de, qs) : Math.max(0, g.de - .1), b = prox ? meioQuieto(env, g.ate, prox.de, qs) : g.ate + .15;
    if (a == null || b == null || b - a < .3) continue;
    ivs.push({ iv: [a, b], motivo, txt: g.ps.map(w => w.w).join(' ') }); }
  marcadas.forEach((w, i) => { if (!env || !HESITA.has(normW(w.w)) || /[?!]/.test(w.w) ||
    /^(hum+|hm+|uhm)$/.test(normW(w.w)) && (w.quebra || !i || w.de-ws[i-1].ate>.42) ||
     [...sai.keys()].some(k => G[k].ps.includes(w))) return;
    const ant = ws[i - 1], prox = ws[i + 1], a = ant ? meioQuieto(env, ant.ate, w.de, qs) : Math.max(0,w.de - .05), b = prox ? meioQuieto(env, w.ate, prox.de, qs) : Math.min(env.r.length*env.dt,w.ate + .1);
    if (a != null && b != null && b - a >= .2) ivs.push({ iv: [a, b], motivo: 'hesitação', txt: w.w }); });
  return ivs;
}
// Limpa a fala: primeiro os erros, depois as pausas. Devolve a lista do que cortou, para o registro.
export function limparFala(P, layoutFn, env = null, { comErros = true } = {}) {
  const er = comErros ? errosDaFala(P, env) : [], erros = er.length ? cortarIntervalos(P, layoutFn(), er.map(x => x.iv)) : 0;
  // o envelope é da linha do tempo antiga: refaz o envelope cortando os mesmos trechos
  let env2 = env; if (env && erros) { const tir = er.map(x => x.iv).sort((x, y) => x[0] - y[0]), keep = []; let k0 = 0;
    for (const [a, b] of tir) { const ka = Math.round(a / env.dt), kb = Math.round(b / env.dt); if (ka > k0) keep.push(env.r.subarray(k0, ka)); k0 = Math.max(k0, kb); }
    keep.push(env.r.subarray(k0)); const r = new Float32Array(keep.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of keep) { r.set(x, o); o += x.length; }
    env2 = { ...env, r }; }
  const pausas = cortarPausas(P, layoutFn(), P.story ? { env: env2 } : { env: env2, min:.6, antes:.18, depois:.14, minTirar:.3 });
  return { erros: erros ? er.length : 0, pausas, lista: erros ? er : [] };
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
    if (!t.kw && !t.pals) continue; const dur = Math.max(.2, t.ate - t.de);   // destaque feito com um toque na palavra (pals) também acompanha a fala
    if (t.km === undefined || Math.abs(t.de - (t.kde ?? NaN)) > 1e-6) {   // nova ou movida à mão: prende ao take de agora
      const l = Lv.find(l => t.de >= l.ini - 1e-3 && t.de < l.ini + l.d); if (!l) continue;
      t.km = l.c.media; t.ks = l.c.ini + (t.de - l.ini) * (l.c.vel || 1); }
    const l = Lv.find(l => l.c.media === t.km && t.ks >= l.c.ini - 1e-3 && t.ks < l.c.fim);
    if (l) { t.de = l.ini + (t.ks - l.c.ini) / (l.c.vel || 1); t.ate = t.de + dur; } else { t.de = -10 - dur; t.ate = -10; }
    t.kde = t.de;
  }
  return JSON.stringify(out);
}

// Guarda os tempos na mídia para acompanhar cortes, velocidade e reordenação.
export function zoomManual(l,t) {
  const c = l.c, local = c.ini+(t-l.ini)*c.vel;
  let z=1;
  for (const e of c.enfases || []) {
    const p = clamp(Math.min(local-e.ini,e.fim-local)/(.16*c.vel),0,1);
    z = Math.max(z,1+.18*p*p*(3-2*p));
  }
  return z;
}
