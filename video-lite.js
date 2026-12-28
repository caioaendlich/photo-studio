import * as BR from './video-roteiro.js';
import * as LT from './video-luz.js';
import { luzDaCena, tintaRelevo } from './posts-materia.js';
let luzTipografica = {x:-.4,y:-.92,amb:.5};
// Media Studio · Vídeo. Editor de vídeo para o celular e o Mac, sem servidor.
// Linha do tempo com miniaturas e agulha no centro, cortar pelas bordas, dividir, velocidade, volume com fade,
// enquadrar com o dedo (arrastar, pinça, girar), cor em WebGL (looks e 11 ajustes, funciona no iPhone),
// transições, textos com fonte, estilo, cor e animação, legenda automática palavra por palavra (Whisper no
// aparelho), música, formatos 9:16, 4:5, 1:1 e 16:9, desfazer e refazer, projeto guardado no aparelho e
// exportação quadro a quadro em MP4 (WebCodecs), com gravação em tempo real quando o aparelho não tiver WebCodecs.
// Claude, 27/11/2026, refeito a pedido de Caio.
import { Muxer, ArrayBufferTarget } from './celular/mp4-muxer.mjs';
import * as PD from './video-padrao.js';
import { REGRAS as REGRAS_COMP, assuntoDaMascara, encaixar as encaixarRegra, desenharGuias } from './composicao.js';   // encaixe por regra de composição (Caio 13/12/2026, C63)
import * as PL from './celular/plataforma.js';   // ponte com o aparelho (web hoje, nativo quando empacotado)
import * as TM from './titulos-motion.js';      // Contorno (C44) e Janela (C45) do Video Studio (Caio 03/12/2026)
import * as BK from './celular/backup.js';       // cópia de segurança de todos os projetos   // padrões do Video Studio no aparelho (Caio, 02/12/2026)

const $ = id => document.getElementById(id);
// Diagnóstico local. O teste do aparelho exibe o relatório no próprio editor.
const VERSAO = '20261228-zonas1', SESSAO = Math.random().toString(36).slice(2, 6), T0 = Date.now();
function reg(msg) {
  const l = '[' + VERSAO + ' ' + SESSAO + ' +' + ((Date.now() - T0) / 1000).toFixed(1) + 's] ' + msg; console.log(l);
  try { const a = JSON.parse(localStorage.getItem('ms-video-log') || '[]'); a.push(new Date().toISOString().slice(11, 19) + ' ' + l); localStorage.setItem('ms-video-log', JSON.stringify(a.slice(-80))); } catch {}
}
window.addEventListener('error', e => reg('ERRO ' + (e?.message || e.error) + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno));
window.addEventListener('unhandledrejection', e => reg('PROMESSA ' + (e.reason?.message || e.reason)));
window.addEventListener('pagehide', () => { reg('página saiu (pagehide)'); });
document.addEventListener('visibilitychange', () => { reg('visível: ' + document.visibilityState); if (document.visibilityState === 'hidden' && st.tocando) parar(); });
const tela = $('tela'), ctx = tela.getContext('2d');
let W = 1080, H = 1920;

/* ================= ícones ================= */
const IC = {
  play: '<path d="M7 4.5v15l12-7.5z"/>', pause: '<rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/>',
  inicio: '<path d="M6 5v14"/><path d="M19 5l-10 7 10 7z"/>', fim: '<path d="M18 5v14"/><path d="M5 5l10 7-10 7z"/>',
  qAnt: '<path d="M15 6l-6 6 6 6"/>', qProx: '<path d="M9 6l6 6-6 6"/>',
  exportar: '<path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  texto: '<path d="M5 7V4h14v3"/><path d="M12 4v16"/><path d="M9 20h6"/>',
  legenda: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6"/>',
  musica: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  formato: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 8v8M21 8v8"/>',
  dividir: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
  velocidade: '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
  volume: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  enquadrar: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  cor: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
  transicao: '<path d="M4 7h11l-3-3M20 17H9l3 3"/>',
  duplicar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  esq: '<path d="M10 6l-6 6 6 6M4 12h16"/>', dir: '<path d="M14 6l6 6-6 6M20 12H4"/>',
  apagar: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', voltar: '<path d="M15 6l-6 6 6 6"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', fonte: '<path d="M4 20L10 4h1l6 16M6.5 14h8"/>',
  estilo: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h10"/>', animacao: '<path d="M2 8h4M3 12h5M4 16h4"/><circle cx="15" cy="12" r="6"/>',
  zoomTl: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6M11 8v6"/>',
  broll: '<rect x="3" y="7" width="14" height="12" rx="2"/><rect x="8" y="3" width="13" height="10" rx="2" fill="currentColor" opacity=".35"/>', antesdepois: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/><path d="M15 9l2 3-2 3"/>',
  ok: '<path d="M5 12l5 5 9-10"/>', padrao: '<path d="M12 3l2.4 5.6L20 9.3l-4.3 3.9 1.2 5.8L12 16l-4.9 3 1.2-5.8L4 9.3l5.6-.7z"/>', baixo: '<path d="M6 9l6 6 6-6"/>', story: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10 7.5l4.5 2.8-4.5 2.8z" fill="currentColor"/><path d="M9.5 17h5"/>',
  novo: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 12v6M9 15h6"/>'
};
const ic = n => `<svg viewBox="0 0 24 24">${IC[n] || ''}</svg>`;

/* ================= catálogos ================= */
const FONTES = [
  ['Montserrat', '800', 'Montserrat'], ['General Sans', '600', 'General Sans'], ['Satoshi', '700', 'Satoshi'],
  ['Anton', '400', 'Anton'], ['Archivo', '900', 'Archivo'], ['Jost', '300', 'Jost fina'], ['Jost', '500', 'Jost'],
  ['Satoshi', '300', 'Satoshi fina'], ['Instrument Serif', 'italic 400', 'Serif itálica'], ['Instrument Serif', '400', 'Serif'],
  ['Bodoni Moda', '900', 'Bodoni'], ['Melodrama', '400', 'Melodrama'],
  ['Noto Sans ExtraCondensed', '900', 'Noto condensada'], ['Six Caps', '400', 'Six Caps']
];
const F_LEG = 4, F_SIXCAPS = 13;
const CORES = ['#ffffff', '#000000', '#c6f578', '#ffe14d', '#ff5a4f', '#ff8fb1', '#7cc4ff', '#3b5bff', '#f4e9dc', '#b8a48c', '#2f4f3a', '#6b4cff'];
const ZERO = { br: 0, co: 0, sa: 0, te: 0, ti: 0, sh: 0, hi: 0, fa: 0, vi: 0, ni: 0, so: 0, sol: 0 };
const AJUSTES = [['br', 'Brilho', -1, 1], ['co', 'Contraste', -1, 1], ['sa', 'Saturação', -1, 1], ['te', 'Temperatura', -1, 1], ['ti', 'Matiz', -1, 1],
  ['sh', 'Sombras', -1, 1], ['hi', 'Realces', -1, 1], ['fa', 'Desbotado', 0, 1], ['vi', 'Vinheta', 0, 1], ['ni', 'Nitidez', 0, 1], ['so', 'Suavizar pele', 0, 1], ['sol', 'Luz de sol', 0, 1]];
// IDs dos filtros antigos permanecem estáveis. Projetos salvos já têm os ajustes expandidos.
const LOOKS = [
  ['Natural', {}],
  ['Clínica clara',{br:.035,co:.055,te:-.025,hi:-.095,sh:.09}],
  ['Pele luminosa',{br:.047,co:.025,te:.03,hi:-.09,sh:.095}],
  ['Quente suave',{te:.135,ti:.012,hi:-.065,sh:.05,co:.04}],
  ['Frio limpo',{te:-.105,ti:.014,co:.065,hi:-.07,sh:.06}],
  ['Editorial',{co:.14,sa:-.055,hi:-.11,sh:.09,ni:.035}],
  ['Cinema',{co:.16,te:.022,hi:-.14,sh:.115,ni:.025}],
  ['Contraste',{co:.21,hi:-.14,sh:.105}],
  ['P&B · erro',{sa:-1,co:.14,hi:-.08,sh:.05}],
  ['P&B suave · erro',{sa:-1,co:.02,sh:.07}],
  ['Luz de sol',{sol:.44,sh:.04,hi:-.08}],
  ['Luz de sala',{br:.03,co:.095,te:-.065,ti:.04,sh:.12,hi:-.08}],
  ['Grafite',{co:.185,sa:-.085,sh:.085,hi:-.135,te:-.04}]
];
const ordemLooks=[0,6,5,2,1,11,12,7,3,4,10,8,9];
function receitaCor(i,forca=1){
  const adj={...ZERO};
  for(const [k,v] of Object.entries(LOOKS[i][1]))adj[k]=v*forca;
  return adj;
}
function escolherCor(c,i){
  c.look=i;c.forcaCor=1;c.adj=receitaCor(i);c.corNova=i>0 && i!==8 && i!==9;
}
function regularCor(c,valor){
  // Só a parcela do filtro muda. Os ajustes manuais continuam independentes.
  const antes=receitaCor(c.look,c.forcaCor??1),depois=receitaCor(c.look,valor);
  for(const [k,,min,max] of AJUSTES) c.adj[k]=clamp((c.adj[k]||0)+depois[k]-antes[k],min,max);
  c.forcaCor=valor;
}
const TRANS = [['nenhuma', 'Corte seco'], ['dissolver', 'Dissolver'], ['preto', 'Passar pelo preto'], ['branco', 'Flash branco'],
  ['zoom', 'Zoom'], ['deslizar', 'Deslizar'], ['subir', 'Empurrar para cima'],
  ['janela', 'Um dentro do outro'], ['fatias', 'Recorte em fatias'], ['abrir', 'Abrir no meio']];   // Caio 08/12/2026: transições de recorte de tela
const EST_TEXTO = [['suave', 'Sombra suave'], ['simples', 'Simples'], ['sombra', 'Sombra'], ['caixa', 'Caixa escura'], ['caixaClara', 'Caixa clara'], ['caixaCor', 'Caixa colorida'], ['oco', 'Texto em dois planos'], ['janela', 'Janela (faixa vazada)']];
const ehAtras = tx => tx.atras || tx.estilo === 'oco';   // o contorno no objeto sempre usa o recorte da pessoa
const ANIM_IN = [...LT.entradas,...efeitosDePalavra(),['onda','Seletor com onda'], ['placar', 'Placar'], ['linhaViva', 'Linha viva'], ['nenhuma', 'Nenhuma'], ['aproximar', 'Aproximar e subir'], ['surgir', 'Surgir'], ['subir', 'Subir'], ['pop', 'Pop'], ['digitar', 'Digitar'], ['palavra', 'Palavra a palavra']];
const EST_LEG = [['padrao', 'Padrão Caio'], ['reels', 'Reels'], ['caixa', 'Palavra em caixa'], ['karaoke', 'Karaokê'], ['limpa', 'Limpa'], ['editorial', 'Editorial']];
const FORMATOS = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };

/* ================= estado ================= */
let uid = 0;
const novoId = p => p + Date.now().toString(36) + (++uid).toString(36);
const novoProjeto = () => ({ formato: '9:16', clipes: [], textos: [], palavras: [], camadas: [],
  leg: { estilo: 'padrao', fonte: F_LEG, tam: 56, cor: '#ffffff', corAtiva: '#ffe14d', y: 0.70, ppl: 5, caixaAlta: false },
  musica: null });
let P = novoProjeto();
const SB = {};   // sons do padrão guardados no aparelho (id da ação → AudioBuffer)
const M = {};                       // mídias: id → { id, file, url, dur, thumbs, buf }
const V = {};                       // vídeo por clipe: clipId → <video>
const st = { t: 0, tocando: false, sel: null, pps: 60, painel: null, exportando: false, guias: null };

const caixaVideos = document.createElement('div');
// Caio 09/12/2026 19:14: prévia travando e exportação com imagem parada. O Safari trata vídeo de 1 px quase transparente como
// invisível: pausa sozinho, não pinta o quadro novo depois da busca e não avisa o quadro (requestVideoFrameCallback).
// A caixa agora tem tamanho real dentro da tela, atrás do app (z-index -1), e cada vídeo ocupa a caixa inteira.
caixaVideos.style.cssText = 'position:fixed;left:0;bottom:0;width:180px;height:320px;overflow:hidden;opacity:.02;pointer-events:none;z-index:-1';
document.body.appendChild(caixaVideos);

const fmt = s => (Math.round(s * 10) / 10).toFixed(1).replace('.', ',');
const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return String(m).padStart(2, '0') + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tStatus = 0;
function status(m, erro, ms = 3200) {
  const el = $('status'); el.textContent = m || ''; el.classList.toggle('v', !!m); el.classList.toggle('erro', !!erro);
  clearTimeout(tStatus); if (m && ms) tStatus = setTimeout(() => el.classList.remove('v'), ms);
}

/* ================= tempo da sequência ================= */
const durC = c => Math.max(0.05, (c.fim - c.ini) / c.vel);
function layout() {
  const L = []; let s = 0;
  P.clipes.forEach((c, i) => {
    const d = durC(c), prox = P.clipes[i + 1];
    const ov = prox && c.tr && c.tr.tipo !== 'nenhuma' ? Math.min(c.tr.d, d / 2, durC(prox) / 2) : 0;
    L.push({ c, i, ini: s, d, ov }); s += d - ov;
  });
  return L;
}
const total = () => { const L = layout(); return L.length ? L[L.length - 1].ini + L[L.length - 1].d : 0; };
const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
function camadas(t) { // o que aparece no tempo t: até dois clipes durante uma transição
  const L = layout(), out = [], T = L.length ? L[L.length - 1].ini + L[L.length - 1].d : 0;
  for (const l of L) {
    const fimL = l.ini + l.d;
    if (t >= l.ini && (t < fimL || (l.i === L.length - 1 && t <= T + 1e-6))) out.push({ ...l, local: l.c.ini + clamp(t - l.ini, 0, l.d - 1e-3) * l.c.vel });
  }
  if (out.length === 2) { const a = out[0], p = ease(clamp((t - out[1].ini) / Math.max(1e-3, a.ov), 0, 1)); out.trans = { tipo: a.c.tr.tipo, p, pr: clamp((t - out[1].ini) / Math.max(1e-3, a.ov), 0, 1) }; }
  return out;
}

/* ================= camadas por cima (B-roll) e antes e depois (Caio, 02/12/2026: onda 2 do Media Studio) ================= */
// B-roll por cima: vídeo com tempo próprio na sequência, mudo, sobre o take principal (como as Camadas do Video Studio).
const ehAD = c => c && c.tipo === 'ad';
function brollsEm(t) { return (P.camadas || []).filter(b => t >= b.de && t < b.ate).map(b => ({ c: b, local: b.ini + (t - b.de) * (b.vel || 1) })); }
function alfaBroll(b, t) { const f = b.fade ?? .15; return Math.min(f ? clamp((t - b.de) / f, 0, 1) : 1, f ? clamp((b.ate - t) / f, 0, 1) : 1); }
async function adicionarBrolls(fs) {
  fs = [...fs].filter(f => /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name)); if (!fs.length) return;
  P.camadas = P.camadas || []; let t = st.t, ult = null;
  for (const f of fs) { status('Abrindo o B-roll…', false, 0);
    try { const m = await adicionarMidia(f), d = Math.min(2.5, m.dur), fimSeq = total();
      const de = Math.min(t, Math.max(0, fimSeq - .3)), b = { id: novoId('b'), media: m.id, de, ate: Math.min(de + d, Math.max(de + .3, fimSeq)), ini: 0, vel: 1, vol: 0, fade: .15,
        modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0, adj: { ...ZERO }, look: 0 };
      P.camadas.push(b); t = b.ate; ult = b; } catch (e) { status(e.message, true); } }
  status(''); commit(); if (ult) selecionar({ tipo: 'broll', id: ult.id }); atualizarTudo(); irPara(st.t);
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
    const pos = st.sel?.tipo === 'clipe' && o ? P.clipes.indexOf(o) + 1 : P.clipes.length;
    const c = { id: novoId('c'), tipo: 'ad', media: a.id, depois: d.id, ini: 0, fim: 4, vel: 1, vol: 0, fIn: 0, fOut: 0, modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0,
      adj: { ...ZERO }, look: 0, tr: { tipo: 'nenhuma', d: .5 }, ad: { estilo: 'cortina' } };
    P.clipes.splice(pos, 0, c); rotulosAD(c, true); commit(); atualizarTudo(); selecionar({ tipo: 'clipe', id: c.id });
    const L = layout().find(l => l.c.id === c.id); irPara(L.ini + .05); abrirPainel('antesDepois');
  } catch (e) { aviso('Antes e depois', String(e?.message || e)); }
}
// tempos de cada estilo dentro do bloco (fração da duração): quando a cortina corre e quando cada rótulo aparece
const AD_T = { cortina: { a: .32, b: .62, antes: [0, .32], depois: [.62, 1] }, corte: { a: .5, b: .5, antes: [0, .5], depois: [.5, 1] }, lado: { a: 0, b: 0, antes: [0, 1], depois: [0, 1] }, difracao: { a: .4, b: .54, antes: [0, .38], depois: [.58, 1] }, giro: { a: .44, b: .56, antes: [0, .3], depois: [.66, 1] } };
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
const radC = [0, 1].map(() => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; });
function cobrir(g, img, x, y, w, h) { const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); g.restore(); }
function quadroAD(c, local, max, k) { // desenha o quadro do bloco antes e depois no tamanho da saída
  const a = M[c.media]?.img, d = M[c.depois]?.img; if (!a || !d) return null;
  const s = Math.min(1, max / Math.max(W, H)), w = Math.round(W * s), h = Math.round(H * s), r = radC[k % 2]; if (r.c.width !== w || r.c.height !== h) { r.c.width = w; r.c.height = h; }
  const g = r.g, D = Math.max(.1, c.fim - c.ini), p = clamp(local / D, 0, 1), est = c.ad?.estilo || 'cortina', T = AD_T[est] || AD_T.cortina;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  if (est === 'lado') { const vert = h > w; if (vert) { cobrir(g, a, 0, 0, w, h / 2); cobrir(g, d, 0, h / 2, w, h / 2); g.fillStyle = '#fff'; g.fillRect(0, h / 2 - 2 * s, w, 4 * s); }
    else { cobrir(g, a, 0, 0, w / 2, h); cobrir(g, d, w / 2, 0, w / 2, h); g.fillStyle = '#fff'; g.fillRect(w / 2 - 2 * s, 0, 4 * s, h); } return r.c; }
  if (est === 'difracao' || est === 'giro') return quadroADMov(g, r.c, a, d, p, w, h, s, est, T);
  cobrir(g, a, 0, 0, w, h);
  if (est === 'corte') { if (p >= T.a) cobrir(g, d, 0, 0, w, h); const fl = 1 - Math.abs(p - T.a) / .04; if (fl > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, fl)})`; g.fillRect(0, 0, w, h); } return r.c; }
  const q = clamp((p - T.a) / Math.max(.01, T.b - T.a), 0, 1), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, xc = w * e;
  if (xc > 0) { g.save(); g.beginPath(); g.rect(0, 0, xc, h); g.clip(); cobrir(g, d, 0, 0, w, h); g.restore(); }
  if (q > 0 && q < 1) { g.save(); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10 * s; g.fillRect(xc - 3 * s, 0, 6 * s, h); g.restore(); }
  return r.c;
}

// Difração e Giro do Video Studio no celular (03/12/2026), em 2D e sem filtro de canvas (o Safari do iPhone ignora):
// Difração: cópias saem para os lados com arrasto e voltam rápido; a troca para o depois acontece no encontro.
// Giro: a foto gira no plano e volta com desfoque de rotação (várias cópias); a troca acontece no pico do movimento.
const rampa = (p, a, b) => clamp((p - a) / (b - a), 0, 1), suave = q => q * q * (3 - 2 * q);
function quadroADMov(g, cv, a, d, p, w, h, s, est, T) {
  const mix = suave(rampa(p, T.a, T.b));
  const base = (x, y, alfa, ang = 0, esc = 1) => { g.save(); g.translate(w / 2 + x, h / 2 + y); if (ang) g.rotate(ang); if (esc !== 1) g.scale(esc, esc); g.translate(-w / 2, -h / 2);
    g.globalAlpha = alfa * (1 - mix); if (1 - mix > .001) cobrir(g, a, 0, 0, w, h); g.globalAlpha = alfa * mix; if (mix > .001) cobrir(g, d, 0, 0, w, h); g.restore(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  if (est === 'difracao') {
    const sai = suave(rampa(p, .1, .34)), volta = Math.pow(rampa(p, .36, .5), 2.2), dd = .2 * w * sai * (1 - volta), op = rampa(p, .08, .16) * (1 - rampa(p, .5, .56));
    base(0, 0, 1);
    if (op > .01 && dd > 1) { g.save(); g.globalCompositeOperation = 'screen';
      for (const lado of [-1, 1]) for (let k = 0; k < 4; k++) base(lado * dd * (.82 + k * .1), 0, op * .16, 0, 1); g.restore(); }
    const fl = Math.exp(-Math.pow((p - .5) / .025, 2)) * .22; if (fl > .01) { g.fillStyle = `rgba(255,255,255,${fl})`; g.fillRect(0, 0, w, h); }
    return cv;
  }
  const v = Math.exp(-Math.pow((p - .5) / .1, 2)), th = 9 * Math.PI / 180 * Math.sin(Math.PI * rampa(p, .26, .74)), esc = 1 + .14 * Math.sin(Math.PI * rampa(p, .26, .74));
  const K = v < .05 ? 1 : 10;
  for (let k = 0; k < K; k++) { const u = K === 1 ? 0 : k / (K - 1) - .5; base(-u * .06 * w * v, 0, K === 1 ? 1 : (k ? 1 / (k + 1) : 1), th - u * .25 * v, esc); }
  return cv;
}

/* ================= mídia ================= */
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
  M[id] = m; v.remove();
  if (guardar) m.guardando = guardarArquivo('midia:' + id, { file, nome: m.nome }).then(() => true, e => { if (M[id] === m) avisarTemporario(); m.naoGuardou = String(e?.message || e); return false; });
  if (adiarImagem) m.imagemPendente = true;
  else iniciarImagem(m);
  return m;
}
function iniciarImagem(m) {
  delete m.imagemPendente;
  if (precisaLeve(m)) { m.thumbsPelaLeve = true; pedirLeve(m); }   // miniaturas saem da mesma leitura da cópia: o 4K é lido uma vez só
  else { filaMiniaturas.push(m); rodarMiniaturas(); }
}
const filaMiniaturas = []; let miniRodando = false;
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
function videoDe(c) {
  let v = V[c.id];
  if (!v) { v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.muted = true; v.preload = 'auto';
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; v.src = M[c.media].prox || M[c.media].url; caixaVideos.appendChild(v); v.load(); v.onseeked = () => pedirDesenho();
    v.addEventListener('loadeddata', () => {
      // Na exportação o relógio pertence ao codificador. A agulha da prévia
      // não pode iniciar outra busca enquanto chega a primeira imagem.
      if(st.exportando||V[c.id]!==v)return;
      const l = [...camadas(st.t), ...brollsEm(st.t)].find(l => l.c.id === c.id);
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
  const perto = new Set([...layout().filter(l => l.ini - 4 < t && l.ini + l.d + 1.5 > t).map(l => l.c.id), ...(P.camadas || []).filter(b => b.de - 4 < t && b.ate + 1.5 > t).map(b => b.id)]);
  for (const id of ids) if (!perto.has(id)) soltarVideo(id);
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
    try { const adts = await aacDoArquivo(m.file, m); if (adts) { buf = await dec(adts); m.somPor = 'faixa AAC'; } } catch (e) { console.warn('som do container', e); m.somErro = String(e?.message || e); }
    // 2º: arquivo inteiro, só quando é pequeno (mp3, m4a, vídeos curtos)
    if ((!buf || picoDe(buf) < .002) && m.file.size < 120e6) { try { const b = await dec(await m.file.arrayBuffer()); if (b && (!buf || picoDe(b) > picoDe(buf))) { buf = b; m.somPor = 'direto'; } } catch (e) { m.somErro = (m.somErro ? m.somErro + '; ' : '') + String(e?.message || e); } }
    if (ac !== AC && ac.close) ac.close();
    reg('som: ' + (buf ? (m.somPor + ', ' + buf.duration.toFixed(1) + ' s, pico ' + picoDe(buf).toFixed(3)) : 'NÃO LIDO') + (m.somErro ? ' · erro: ' + m.somErro : ''));
    m.buf = buf; return buf;
  })();
  return m._dec;
}

function picoDe(b) { let p = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 97) { const v = Math.abs(d[i]); if (v > p) p = v; } } return p; }
let mp4boxP = null;
function carregarMp4box() { return mp4boxP ||= new Promise((ok, no) => { if (window.MP4Box) return ok(window.MP4Box); const s = document.createElement('script'); s.src = new URL('celular/mp4box.all.min.js', import.meta.url).href;
  s.onload = () => ok(window.MP4Box); s.onerror = () => { mp4boxP = null; no(new Error('não carreguei o leitor de .mov')); }; document.head.appendChild(s); }); }
/* ---------- cópia leve para a prévia (Caio, 09/12/2026 23:40) ----------
   Vídeo 4K HEVC do iPhone: depois de cortar o começo, a prévia travava, o som descolava da imagem e tudo ficava lento.
   O aparelho não decodifica 4K no ritmo da prévia, e cada busca no meio do arquivo custa caro. Agora, ao importar, o app
   faz uma cópia de trabalho em H.264 (até 1920 px, o tamanho da exportação, ~14 Mbps) com quadro-chave a cada 0,5 s.
   Prévia e exportação usam essa cópia: a exportação busca quadro a quadro, e no 4K HEVC original a busca não terminava
   a tempo e o arquivo saía com quadros repetidos (fps baixíssimo, Caio 09/12 23:53). Se o aparelho não tiver WebCodecs ou a cópia falhar, a prévia
   segue com o original, como antes. */
const filaLeve = []; let leveRodando = false;
function pedirLeve(m) { if (!m || m.imagem || m.prox || filaLeve.includes(m)) return; filaLeve.push(m); avisoPreparo(); rodarLeve(); }
/* Caio 11/12 00:50: dizer na tela que o vídeo ainda está sendo preparado, como o Video Studio faz, para ele esperar antes de editar.
   Barra fixa embaixo do cabeçalho com quantos vídeos faltam e a porcentagem, e o selo "preparando" no bloco da linha do tempo. */
let preparoEl = null, preparoT = 0;
const emPreparo = m => !!m && !m.imagem && !m.prox && (m._fazendoLeve || filaLeve.includes(m));
function avisoPreparo() {
  const agora = performance.now(); if (agora - preparoT < 250) { clearTimeout(avisoPreparo._t); avisoPreparo._t = setTimeout(avisoPreparo, 260); return; } preparoT = agora;
  if (!preparoEl) { preparoEl = document.createElement('div'); preparoEl.id = 'preparo';
    preparoEl.style.cssText = 'display:none;align-items:center;gap:10px;padding:8px 14px;background:#18230f;color:#d6f0b0;font:13px/1.3 -apple-system,system-ui,sans-serif;border-bottom:1px solid #2c3f1c';
    (document.querySelector('header') || document.body).after(preparoEl); }
  const usados = new Set([...P.clipes, ...(P.camadas || [])].map(c => c.media)), ms = Object.values(M).filter(m => usados.has(m.id) && !m.imagem && precisaLeve(m));
  const falta = ms.filter(emPreparo);
  if (!falta.length) { if (preparoEl.style.display !== 'none') { preparoEl.style.display = 'none'; status('Vídeo pronto para editar.', false, 2500); desenharTL(); } return; }
  const feitos = ms.length - falta.length, atual = falta.find(m => m._fazendoLeve) || falta[0], pct = Math.round((atual._leveProg || 0) * 100);
  preparoEl.innerHTML = `<span style="width:14px;height:14px;border:2px solid #a6d86a;border-top-color:transparent;border-radius:50%;animation:girar 1s linear infinite;flex:none"></span>`
    + `<span style="flex:1">Preparando o vídeo para editar · ${feitos + 1} de ${ms.length} · ${pct}%<br><span style="opacity:.7;font-size:12px">Espere terminar para cortar, tocar e exportar sem travar.</span></span>`
    + `<span style="width:70px;height:4px;background:#2c3f1c;border-radius:2px;overflow:hidden;flex:none"><i style="display:block;height:100%;width:${pct}%;background:#a6d86a"></i></span>`;
  preparoEl.style.display = 'flex'; desenharTLDepois();
}
{ const k = document.createElement('style'); k.textContent = '@keyframes girar{to{transform:rotate(360deg)}}.bloco .prep{position:absolute;left:4px;top:4px;padding:1px 6px;border-radius:8px;background:#18230fcc;color:#d6f0b0;font-size:10px;pointer-events:none}'; document.head.appendChild(k); }
async function rodarLeve() {
  if (leveRodando) return; leveRodando = true;
  while (filaLeve.length) { const m = filaLeve.shift(); if (!M[m.id] || m.prox) continue;
    while (storyRodando || legRodando) await new Promise(r => setTimeout(r, 400));   // não disputa memória com legenda, story e exportação
    const t0 = performance.now();
    m._fazendoLeve = true; let url = null; try { url = await criarLeve(m); if (url) { m.prox = url; reg('cópia leve pronta: ' + m.nome + ' em ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s'); trocarParaLeve(m); } }
    catch (e) { const msg = String(e?.message || e); if (!m._tentouDeNovo && /configur|closed|reclaim|abort/i.test(msg)) { m._tentouDeNovo = true; reg('cópia leve caiu (' + msg + '), tentando de novo'); setTimeout(() => { if (M[m.id] && !m.prox) pedirLeve(m); }, 3000); }
      else reg('cópia leve não saiu (' + m.nome + '): ' + msg + '. A prévia segue com o original.'); } finally { m._fazendoLeve = false; m._leveProg = 1; avisoPreparo(); if (!url && m.thumbsPelaLeve && M[m.id]) { m.thumbs = []; filaMiniaturas.push(m); rodarMiniaturas(); } } }
  leveRodando = false;
}
function trocarParaLeve(m) { // reabre os vídeos desta mídia com a cópia leve (no play, espera parar)
  if (st.tocando || st.exportando) { m._trocar = true; return; } m._trocar = false;
  for (const c of [...P.clipes, ...(P.camadas || [])]) if (c.media === m.id && V[c.id]) soltarVideo(c.id);
  pedirDesenho();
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
/* ---------- quadros da exportação direto do arquivo (Caio, 10/12/2026 13:36) ----------
   O vídeo exportado "Story 10 de dez" saiu com a imagem parada de 1,3 s até o fim (só a legenda mudava): no iPhone, o
   <video> busca o tempo pedido mas nem sempre pinta o quadro novo, e a exportação copiava o quadro velho. Agora a
   exportação lê os quadros da cópia de trabalho com o decodificador do aparelho (WebCodecs), em ordem, sem depender de
   busca nem de pintura do <video>. Sem cópia de trabalho, segue o caminho antigo. */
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

async function adicionarArquivos(fs, onde) {
  fs = [...fs].filter(f => /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name)); if (!fs.length) return;
  const primeira = !P.clipes.length, automatico = st.storyPendente || (primeira && !!P.story);
  if (primeira) {
    $('vazioPrev').style.display = 'none';
    $('progCancel').hidden = true;
    progresso('Importando', 'Abrindo o vídeo…', 0);
  }
  let pos = onde ?? P.clipes.length, n = 0, erros = 0;
  for (const f of fs) {
    n++; if (primeira) progresso('Importando', 'Vídeo ' + n + ' de ' + fs.length, (n-1)/fs.length); status('Abrindo vídeo ' + n + ' de ' + fs.length + '…', false, 0);
    try { const m = await adicionarMidia(f,true,undefined,automatico);
      P.clipes.splice(pos++, 0, { id: novoId('c'), media: m.id, ini: 0, fim: m.dur, vel: 1, vol: 1, fIn: 0, fOut: 0, modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0, adj: { ...ZERO }, look: 0, tr: { tipo: 'nenhuma', d: 0.5 } });
      atualizarTudo();
    } catch (e) { erros++; status(e.message, true); await new Promise(r => setTimeout(r, 1200)); }
  }
  if (primeira) { progresso(); $('progCancel').hidden = false; atualizarTudo(); }
  if (!P.clipes.length) {
    await aviso('O vídeo não abriu', 'Escolha novamente o vídeo. O modo selecionado foi mantido.');
    return;
  }
  commit(); status(erros ? erros + ' vídeo(s) não abriram. Os outros estão prontos.' : (fs.length - erros) + ' vídeo(s) prontos.', !!erros);
  irPara(st.t);
  if (automatico) {
    try { await modoStory(); }
    finally {
      for (const m of Object.values(M)) if (m.imagemPendente) iniciarImagem(m);
    }
  }
}
$('arquivos').onchange = e => { const f = e.target.files; adicionarArquivos(f); e.target.value = ''; };
$('arqMais').onchange = e => { const f = e.target.files; if (!f.length) st.storyPendente = false; adicionarArquivos(f, inserirEm); e.target.value = ''; };
let inserirEm = null;

/* ================= cor em WebGL ================= */
const glc = document.createElement('canvas');
// Escala de render: a prévia trabalha leve (metade da resolução tocando, inteira parada) e só a exportação usa a
// resolução escolhida. Todo o desenho continua em coordenadas de 1080 de largura; muda só o tamanho real da tela.
let ES = 1, previaAlta = false, ultimaMascara = null;
const previaLeve = () => st.tocando && !st.exportando && !previaAlta;
function ajustarTela(es = ES) { ES = es; const w = Math.round(W * ES / 2) * 2, h = Math.round(H * ES / 2) * 2;
  if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } if (glc.width !== w || glc.height !== h) { glc.width = w; glc.height = h; } encaixarTela(); }
function encaixarTela() { const pv = $('prev'); if (!pv) return; const cw = pv.clientWidth - 16, ch = pv.clientHeight - 16; if (cw <= 0 || ch <= 0) return;
  const k = Math.min(cw / W, ch / H); tela.style.width = Math.floor(W * k) + 'px'; tela.style.height = Math.floor(H * k) + 'px'; }
ajustarTela(1); try { new ResizeObserver(encaixarTela).observe($('prev')); } catch {}
const gl = glc.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });

// Ambiente é independente do look e fica salvo no clipe. Coordenadas na mídia antes do zoom.
const ambientes = {
  estudio: [.5,.46,.40,.24,.48,.34,.45,.78],
  janela: [.5,.46,.44,.24,.32,.29,.83,.14],
  ocultar: [.5,.5,.13,.09,.85,.06,0,.50]
};
function novoAmbiente(modo,anterior) {
  const [x,y,rx,ry,blur,escuro,luz,lado]=ambientes[modo];
  const manter=anterior && modo!=='ocultar' && anterior.modo!=='ocultar';
  return {modo,x,y,rx,ry,blur,escuro,luz,lado,...(manter?{x:anterior.x,y:anterior.y,rx:anterior.rx,ry:anterior.ry,fim:anterior.fim}:{})};
}
let alcanceVisual=null,takePainelStory=null;
function alvoVisual(f){
 if(f!=='story')return selObj();
 if(st.sel?.tipo==='clipe' && selObj())return selObj();
 const planos=camadas(st.t);
 return (planos.trans?.p>=.5?planos[1]:planos[0])?.c || P.clipes[0];
}
function grupoVisual(f,c){
 if(f==='transicao')return P.clipes.slice(0,-1);
 return P.camadas?.includes(c)?P.camadas:P.clipes;
}
function emTodos(f,c){
 return !!c && alcanceVisual?.alvo===c && alcanceVisual.painel===f;
}
function botoesVisuais(f,c){
 if(!c)return '';
 const grupo=grupoVisual(f,c),todos=emTodos(f,c),n=grupo.length;
 const tipo=f==='transicao'?'cortes':P.camadas?.includes(c)?'B-rolls':'takes';
 const botao=(v,label)=>`<button type="button" class="chip${todos===v?' on':''}" style="flex:1;min-width:0;min-height:44px;padding:6px;white-space:normal" data-alcance="${v?'todos':'este'}" aria-pressed="${todos===v}" ${v&&n<2?'disabled':''}>${label}</button>`;
 return `<div class="row2" role="group" aria-label="Alcance do ajuste">${botao(false,'Aplicar apenas a este')}${botao(true,'Aplicar a todos')}</div>
 <p class="nota">${todos?'Todos os '+n+' '+tipo:'Só '+(tipo==='takes'?'o take ':tipo==='cortes'?'o corte ':'o B-roll ')+(grupo.indexOf(c)+1)+' de '+n} · ${f==='luzCena'?'luz de cena':f==='story'?'luz de fundo':f==='ambiente'?'ambiente':f==='cor'?'cor':'transição'}</p>`;
}
// Caio, 28/12: o Story nascia com as bordas escurecidas e o controle de vinheta marcava zero.
// O Retrato só liga por escolha. A escolha manual grava também o foco, o automático não gravava.
function tirarRetratoAutomatico(p){
 if(p.story?.retrato===true && p.story.foco===undefined && p.story.densidade===undefined)delete p.story.retrato;
}
function luzDoTake(c){
 const s=P.story||{};
 return c?.luzStory||{retrato:!!s.retrato,foco:s.foco||'centro',densidade:s.densidade||'media'};
}
function temVisual(f,c){
 if(f==='luzCena')return c.luzPlano!==undefined;
 if(f==='cor')return !!c.look || Object.values(c.adj||{}).some(v=>!!v);
 if(f==='ambiente')return !!c.ambiente;
 if(f==='transicao')return c.tr.tipo!=='nenhuma';
 return !!c.luzStory;
}
function distribuirVisual(f,c,campo=''){
 if(!emTodos(f,c))return;
 const luz=f==='story'?luzDoTake(c):null;
 if(luz)Object.assign(P.story,luz);
 for(const dest of grupoVisual(f,c)){
   if(luz){delete dest.luzStory;continue;}
   if(dest===c)continue;
   if(f==='luzCena'&&!ehAD(dest)){
     for(const key of ['luzPlano','luzForca','luzLado','luzDist','luzCamera'])dest[key]=c[key];
   }
   if(f==='cor' && campo.startsWith('adj.')){
     const k=campo.slice(4);dest.adj={...dest.adj,[k]:c.adj[k]};continue;
   }
   if(f==='cor') Object.assign(dest,{adj:{...c.adj},look:c.look,forcaCor:c.forcaCor,corNova:c.corNova});
   if(f==='ambiente'){
     if(c.ambiente)dest.ambiente=JSON.parse(JSON.stringify(c.ambiente));
     else delete dest.ambiente;
   }
   if(f==='transicao')dest.tr={...c.tr};
 }
}
function painelAmbiente(c) {
  const a=c.ambiente;
  let html='<h4>Direções criativas · Ambiente</h4>'+botoesVisuais('ambiente',c)+chips('ambModo',[['off','Original'],['estudio','Estúdio'],['janela','Luz de janela'],['ocultar','Disfarçar']],a?.modo || 'off');
  if(!a) return html;
  const ajuste=(k,n,min=0,max=1)=>sl('amb.'+k,n,min,max,.01,a[k]);
  const esconder=a.modo==='ocultar';
  html+='<p class="nota">'+(esconder?'Suaviza só a área escolhida.':'A área em foco mantém a nitidez. A luz e a sombra modelam o entorno.')+'</p>';
  html+=ajuste('x','Horizontal')+ajuste('y','Vertical')+ajuste('rx','Raio horizontal',.03,.85)+ajuste('ry','Raio vertical',.03,.85);
  html+=ajuste('blur','Desfoque')+ajuste('escuro','Escurecer');
  if(!esconder)html+=ajuste('luz','Luz lateral')+ajuste('lado','Esq. → dir.');
  html+=chips('ambMover',[[false,'Fixo'],[true,'Mover até o fim']],!!a.fim);
  if(a.fim)html+=sl('ambFim.x','Fim horizontal',0,1,.01,a.fim.x)+sl('ambFim.y','Fim vertical',0,1,.01,a.fim.y);
  return html;
}
const fundoReduzido=document.createElement('canvas');
let texturaFundo;
function ambienteGL(src,c,o){
  const a=!o.semPos && c.ambiente;
  gl.uniform1f(uni.ambModo,!a?0:a.modo==='ocultar'?3:a.modo==='janela'?2:1);
  if(!a || !a.blur)gl.uniform1i(uni.fora,0);
  if(!a)return;
  const dur=c.ate!=null?(c.ate-c.de)*(c.vel||1):c.fim-c.ini;
  const t=clamp(((o.local??c.ini)-c.ini)/Math.max(.001,dur),0,1);
  const fim=a.fim||a;
  gl.uniform4f(uni.foco,a.x+(fim.x-a.x)*t,a.y+(fim.y-a.y)*t,a.rx,a.ry);
  gl.uniform4f(uni.sala,a.blur,a.escuro,a.luz,a.lado*2-1);
  if(!a.blur)return;
  const w=Math.min(src.width,Math.round(1080/(2+12*a.blur))),h=Math.max(1,Math.round(w*src.height/src.width));
  if(fundoReduzido.width!==w||fundoReduzido.height!==h){fundoReduzido.width=w;fundoReduzido.height=h;}
  const g=fundoReduzido.getContext('2d');
  g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  gl.activeTexture(gl.TEXTURE1);
  if(!texturaFundo){
    texturaFundo=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texturaFundo);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  }
  gl.bindTexture(gl.TEXTURE_2D,texturaFundo);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fundoReduzido);
  gl.uniform1i(uni.fora,1);gl.activeTexture(gl.TEXTURE0);
}

const VS = `attribute vec2 a;uniform mat3 m;varying vec2 uv;varying vec2 sc;void main(){vec3 p=m*vec3(a,1.);gl_Position=vec4(p.xy,0.,1.);uv=a;sc=p.xy*.5+.5;}`;
const FS = `precision mediump float;uniform sampler2D tx,fora;uniform vec4 foco,sala,passagem;uniform float ambModo,corNova;uniform vec2 px;uniform float br,co,sa,te,ti,sh,hi,fa,vi,ni,so,sol,al;varying vec2 uv;varying vec2 sc;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Distância à fronteira em unidades da largura. Positivo dentro do novo plano.
void main(){
 vec2 coord=uv, arrasto=vec2(0.);
 float opacidade=al, sombraTr=0., luzTr=0.;
 if(passagem.x>.5){
   float modo=passagem.x, t=passagem.y, p=smoothstep(0.,1.,t);
   bool entra=passagem.z>.5;
   float pulso=4.*p*(1.-p);
   vec2 pos=vec2(sc.x,1.-sc.y);
   float d=0.;
   if(modo<1.5){
     // Zoom óptico curto. A zona de leitura no terço superior permanece mais nítida.
     vec2 raio=uv-vec2(.5,.39);
     float pico=pulso*pulso*pulso;
     arrasto=raio*.084*pico;
     luzTr=.14*pico*(1.-smoothstep(.0,.76,length(raio)));
   }else{
     if(modo<2.5){
       // Deslizar: a folha de trás acompanha com atraso e a borda refrata a imagem.
       d=pos.x-(1.-p);
       arrasto=vec2(.024*pulso,0.);
       coord.x+=pulso*(entra?.01:-.007)*exp(-abs(d)*31.);
     }else if(modo<3.5){
       // Janela: primeiro se abre em altura, depois ganha largura.
       vec2 meio=vec2(.5,.5);
       vec2 raio=.5*vec2(smoothstep(.035,1.,t),smoothstep(0.,.88,t));
       vec2 q=(abs(pos-meio)-raio)*vec2(1.,passagem.w);
       d=-max(q.x,q.y);
       if(entra)coord+=(uv-.5)*.18*(1.-smoothstep(.08,.83,t));
       coord+=sign(pos-meio)*.009*pulso*exp(-abs(d)*36.);
     }else if(modo<4.5){
       // Três lâminas. O ponto de interesse central chega primeiro.
       float coluna=pos.x<.16?0.:(pos.x<.84?1.:2.);
       bool central=coluna==1.;
       float atraso=central?0.:(coluna<1.?.085:.15);
       float fase=smoothstep(atraso+.08,atraso+.81,t);
       float local=4.*fase*(1.-fase);
       // A janela central cruza o rosto como um plano, sem seccionar olhos e boca.
       d=central ? step(.5,fase)-.5 : (fase-(coluna<1.?pos.y:1.-pos.y))*passagem.w;
       if(central){
         float bordaLateral=min(pos.x-.16,.84-pos.x);
         sombraTr=.28*local*exp(-bordaLateral*26.);
         luzTr=.22*local*exp(-bordaLateral*132.);
       }
       if(entra){
         coord.y-=(central ? .045 : .11)*local*(pos.y-.5);
         arrasto=vec2(0.,(central?.011:.026)*local);
       }
     }else{
       // Abertura em dois planos, com luz rasante nas duas faces.
       d=(.5*p-abs(pos.y-.5))*passagem.w;
       coord.y+=sign(pos.y-.5)*.012*pulso*exp(-abs(d)*22.);
       arrasto=vec2(0.,.01*pulso*exp(-abs(d)*9.));
     }
     if(entra)opacidade*=smoothstep(-.002,.002,d);
     float borda=abs(d);
     if(modo<3.5 || modo>4.5 || pos.x<.16 || pos.x>=.84){
       sombraTr=pulso*(entra?.14:.46)*exp(-borda*(entra?65.:17.));
       luzTr=pulso*(.22*exp(-borda*235.)+.065*exp(-borda*27.));
     }
   }
   if(entra && t<=0.)opacidade=0.;
   if(entra && t>=1.)opacidade=al;
 }
 vec3 c=texture2D(tx,coord).rgb;
 if(max(abs(arrasto.x),abs(arrasto.y))>.00025){
   c=(c*4.+(texture2D(tx,coord+.45*arrasto).rgb+texture2D(tx,coord-.45*arrasto).rgb)*2.
      +texture2D(tx,coord+arrasto).rgb+texture2D(tx,coord-arrasto).rgb)*.1;
 }

float fundo=0.;vec2 delta=uv-foco.xy;
if(ambModo>.5){
 vec2 msk=abs(delta/foco.zw);
 float d=ambModo>2.5?length(msk):mix(max(msk.x,msk.y),length(msk),.34);
 fundo=ambModo>2.5?1.-smoothstep(.58,1.34,d):smoothstep(.68,1.75,d);
 if(sala.x>0. && fundo>.001){
  vec2 r=vec2(1.,px.y/px.x)*(.002+.019*sala.x)*(.55+.45*fundo);
  vec3 b=texture2D(fora,uv).rgb*4.;
  b+=2.*(texture2D(fora,uv+r*vec2(1.,0.)).rgb+texture2D(fora,uv-r*vec2(1.,0.)).rgb
       +texture2D(fora,uv+r*vec2(0.,1.)).rgb+texture2D(fora,uv-r*vec2(0.,1.)).rgb);
  b+=texture2D(fora,uv+r).rgb+texture2D(fora,uv-r).rgb+texture2D(fora,uv+vec2(r.x,-r.y)).rgb+texture2D(fora,uv+vec2(-r.x,r.y)).rgb;
  c=mix(c,b/16.,fundo*smoothstep(0.,.24,sala.x));
 }
}
if(ni>0.||so>0.){vec3 b1=(texture2D(tx,uv+vec2(px.x,0.)).rgb+texture2D(tx,uv-vec2(px.x,0.)).rgb+texture2D(tx,uv+vec2(0.,px.y)).rgb+texture2D(tx,uv-vec2(0.,px.y)).rgb)*.25;
 c=c+(c-b1)*ni*1.8;
 if(so>0.){vec2 r=px*4.;vec3 b2=(texture2D(tx,uv+vec2(r.x,r.y)).rgb+texture2D(tx,uv-vec2(r.x,r.y)).rgb+texture2D(tx,uv+vec2(r.x,-r.y)).rgb+texture2D(tx,uv+vec2(-r.x,r.y)).rgb+b1*4.)*.125;
  float L0=lum(c);float pele=smoothstep(.02,.12,c.r-c.b)*smoothstep(.15,.4,L0);c=mix(c,b2,so*.85*pele);}}
vec3 semCor=c;
float L=lum(c);c+=sh*.35*(1.-smoothstep(0.,.55,L));c+=hi*.35*smoothstep(.45,1.,L);
c+=br*.28;c=(c-.5)*(1.+co)+.5;L=lum(c);c=mix(vec3(L),c,1.+sa);
c.r+=te*.11;c.b-=te*.11;c.g-=ti*.08;c=mix(c,vec3(.1)+c*.86,fa);
if(sol>0.){float Ls=lum(c);vec3 q=c*vec3(.92+.09*Ls,.99-.018*Ls,1.06-.117*Ls);vec3 k=clamp(q,0.,1.);q=k*k*(3.-2.*k)*.6+k*.4;float dd=sc.x*.574+(1.-sc.y)*.819;float g=smoothstep(0.,1.,clamp(1.-abs(dd-.6965)/.45,0.,1.));q*=(.70+.30*g)*(vec3(1.,1.,1.)+.22*g*vec3(1.2,.95,.7));q.r*=1.-.06*(1.-g);q.b*=1.+.04*(1.-g);float Lq=lum(q);q=mix(vec3(Lq),q,.82);c=mix(c,q,sol);}
if(corNova>.5){
 // Reduzir desvio de crominância em tons de pele sem apagar poros nem mudar a luminância.
 float l0=lum(semCor),l1=lum(c);
 float pele=smoothstep(.025,.105,semCor.r-semCor.b)*smoothstep(-.01,.065,semCor.r-semCor.g)
   *smoothstep(-.05,.015,semCor.g-semCor.b)*smoothstep(.06,.24,l0)*(1.-smoothstep(.86,1.,l0));
 float protecao=pele*.76*(1.-smoothstep(.11,.36,abs(sa)))*(1.-smoothstep(.15,.4,abs(te)));
 c=mix(c,semCor+vec3(l1-l0),protecao);
}
float d=distance(sc,vec2(.5));c*=1.-vi*.75*smoothstep(.25,.85,d);
if(ambModo>.5){
 float feixe=delta.x*sala.w-delta.y*.48;
 float faixaLuz=smoothstep(-.25,-.04,feixe)*(1.-smoothstep(.16,.36,feixe));
 float sombra=sala.y*fundo;
 if(ambModo>1.5 && ambModo<2.5) sombra=sombra*(1.-.4*sala.z)+sala.z*(1.-faixaLuz)*(.08+.47*fundo);
 c=mix(c,vec3(lum(c)),.38*sombra)*exp2(-1.85*sombra);
 if(ambModo<2.5){
  float lado=sala.w;
  float faixa=feixe;
  float janela=faixaLuz;
  vec2 q=delta-vec2(.32*lado,-.16);
  float luz=ambModo>1.5?janela:exp(-dot(q,q)*8.);
  float key=sala.z*luz;
  c+=key*vec3(.53,.505,.475)*c*(1.-clamp(c,0.,1.));
  c*=1.-sala.z*.33*smoothstep(.02,.45,-faixa)*(.2+.8*fundo);
 }
}
c=c*(1.-sombraTr);c+=luzTr*(1.-c);gl_FragColor=vec4(clamp(c,0.,1.),opacidade);}`;
let prog = null, uni = {}, tex = null;
if (gl) {
  const sh = (tp, src) => { const s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['m', 'tx', 'px', 'al', 'passagem', 'fora','ambModo','corNova','foco','sala', ...Object.keys(ZERO)]) uni[n] = gl.getUniformLocation(prog, n);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}
const rasc = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; });
function quadroDe(v, k, max) { // copia o quadro do vídeo (já girado como o iPhone grava) para uma tela de rascunho
  const vw = v.videoWidth, vh = v.videoHeight; if (!vw || !vh) return null;
  const s = Math.min(1, max / Math.max(vw, vh)), w = Math.round(vw * s), h = Math.round(vh * s), r = rasc[k];
  if (r.c.width !== w || r.c.height !== h) { r.c.width = w; r.c.height = h; }
  r.g.drawImage(v, 0, 0, w, h); return r.c;
}
function matriz(cx, cy, dw, dh, rot) {
  const co = Math.cos(rot), si = Math.sin(rot);
  return new Float32Array([2 * co * dw / W, -2 * si * dw / H, 0, -2 * si * dh / W, -2 * co * dh / H, 0,
    2 * (cx - .5 * co * dw + .5 * si * dh) / W - 1, 1 - 2 * (cy - .5 * si * dw - .5 * co * dh) / H, 1]);
}
function pintarCamada(src, c, o) { // o: {dx, dy, esc, alfa, adj, modoForcado}
  const vw = src.width, vh = src.height, modo = o.modo || c.modo;
  const base = modo === 'ajustar' ? Math.min(W / vw, H / vh) : Math.max(W / vw, H / vh);
  const s = base * (o.zoom ?? c.zoom) * (o.esc || 1), dw = vw * s, dh = vh * s;
  const cx = W / 2 + (o.semPos ? 0 : c.x * W) + (o.dx || 0), cy = H / 2 + (o.semPos ? 0 : c.y * H) + (o.dy || 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.uniformMatrix3fv(uni.m, false, matriz(cx, cy, dw, dh, (o.semPos ? 0 : c.rot) * Math.PI / 180));
  gl.uniform2f(uni.px, 1 / vw, 1 / vh); gl.uniform1f(uni.al, o.alfa ?? 1);
  const a = o.adj || c.adj; for (const k in ZERO) gl.uniform1f(uni[k], a[k] || 0);
  const tr=o.passagem;
  gl.uniform4f(uni.passagem,tr?.modo||0,tr?.tempo||0,tr?.entra?1:0,H/W);
  gl.uniform1f(uni.corNova,c.corNova&&!o.semPos?1:0);
  ambienteGL(src,c,o);
  if (o.recorte) { const [rx, ry, rw, rh] = o.recorte; gl.enable(gl.SCISSOR_TEST);   // só desenha dentro do retângulo (coordenadas do quadro)
    gl.scissor(Math.round(rx * ES), Math.round((H - ry - rh) * ES), Math.max(0, Math.round(rw * ES)), Math.max(0, Math.round(rh * ES))); }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (o.recorte) gl.disable(gl.SCISSOR_TEST);
}
function pintarClipe(c, src, o = {}) {
  if (c.modo === 'ajustar' && c.fundo === 'video') pintarCamada(src, c, { ...o, modo: 'preencher', zoom: 1.08, semPos: true, adj: { ...c.adj, br: (c.adj.br || 0) - .45, so: 1, sa: (c.adj.sa || 0) - .2 } });
  else if (c.modo === 'ajustar' && c.fundo === 'branco' && !o.semFundo) { /* fundo branco pintado no 2D */ }
  pintarCamada(src, c, o);
}

/* ================= desenho do quadro ================= */
let hits = [];
const planosTransicao={zoom:1,deslizar:2,janela:3,fatias:4,abrir:5};
function desenhar(t = st.t, exportando = false) {
  const cs = camadas(t), maxLado = exportando ? Math.max(tela.width, tela.height) : previaLeve() ? 640 : 1280;
  ctx.setTransform(ES, 0, 0, ES, 0, 0); ctx.globalAlpha = 1;
  const branco = cs.length && cs[0].c.modo === 'ajustar' && cs[0].c.fundo === 'branco';
  // Caio 11/12 00:51: prévia preta com legendas e títulos sobrepostos. Com pouca memória (modelo de fala + vídeo 4K) o iPhone
  // derruba o WebGL; a tela de cima deixava de ser limpa e cada quadro desenhava o texto por cima do anterior. Sem WebGL, a
  // prévia segue pelo desenho comum (sem os ajustes de cor), sempre limpando o quadro.
  const glVivo = gl && !gl.isContextLost(); if (gl && !glVivo && !desenhar.avisouGL) { desenhar.avisouGL = true; reg('WebGL perdido (memória): prévia pelo desenho comum'); }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (glVivo) {
    gl.viewport(0, 0, glc.width, glc.height); const fb = branco ? 1 : 0; gl.clearColor(fb, fb, fb, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const tr = cs.trans; let veu = null;
    cs.forEach((l, k) => {
      let src; if (ehAD(l.c)) src = quadroAD(l.c, l.local, maxLado, k); else { const v = fonteDe(l.c.id); if (!v || v.readyState < 2) return; src = quadroDe(v, k, maxLado); } if (!src) return;
      let o = {};
      if (tr) { const p = tr.p, ehB = k === 1;
        if (tr.tipo === 'dissolver') o = ehB ? { alfa: p } : {};
        else if (tr.tipo === 'preto' || tr.tipo === 'branco') { if ((p < .5) === ehB) return; veu = { cor: tr.tipo === 'preto' ? '0,0,0' : '255,255,255', a: p < .5 ? p * 2 : (1 - p) * 2 }; }
        else if (tr.tipo === 'subir') o = { dy: ehB ? (1 - p) * H : -p * H };
        else if(planosTransicao[tr.tipo]){
          const tempo=tr.pr??p, fase=tempo*tempo*(3-2*tempo);
          if((ehB && tempo<=0)||(!ehB && tempo>=1))return;
          o.passagem={modo:planosTransicao[tr.tipo],tempo,entra:ehB};
          if(tr.tipo==='zoom'){
            // Troca sob o máximo arrasto, sem sobrepor duas fisionomias.
            if(ehB && tempo<.5)return;
            const original=ehAD(l.c)?null:fonteDe(l.c.id);
            const zAtual=zoomLuz(l,t)*(l.i===0?PD.zoomGancho(P,layout(),t):1)*PD.zoomRitmo(P,l,t)*PD.zoomManual(l,t);
            const sobra=original ? Math.min(original.videoWidth/W,original.videoHeight/H)/Math.max(1,(l.c.zoom||1)*zAtual) : 1;
            const margem=Math.min(.065,Math.max(0,(sobra-1)*.45));
            o.esc=1+margem*(ehB?1-fase:fase);
          }else if(tr.tipo==='deslizar'){
            o.dx=(ehB?1-fase:-fase*.64)*W;
          }
        }
      }
      { const z = zoomLuz(l,t) * (l.i === 0 ? PD.zoomGancho(P, layout(), t) : 1) * PD.zoomRitmo(P, l, t) * PD.zoomManual(l,t); if (z !== 1) o = { ...o, esc: (o.esc || 1) * z, dy: (o.dy || 0) + (z - 1) * H * .18 }; }   // gancho e ritmo: aproxima mirando o terço de cima (rosto)
      pintarClipe(l.c, src, {...o,local:l.local});
    });
    brollsEm(t).forEach((l, k) => { const v = fonteDe(l.c.id); if (!v || v.readyState < 2) return; const src = quadroDe(v, 2 + (k % 2), maxLado); if (src) pintarClipe(l.c, src, { local:l.local, alfa: alfaBroll(l.c, t) }); });
    ctx.drawImage(glc, 0, 0, W, H);
    borrarOlhos(t, cs);
    if (veu) { ctx.fillStyle = `rgba(${veu.cor},${veu.a})`; ctx.fillRect(0, 0, W, H); }
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); cs.forEach(l => { const v = fonteDe(l.c.id); if (v && v.videoWidth) { const s = Math.max(W / v.videoWidth, H / v.videoHeight) * l.c.zoom * PD.zoomManual(l,t); ctx.drawImage(v, W / 2 + l.c.x * W - v.videoWidth * s / 2, H / 2 + l.c.y * H - v.videoHeight * s / 2, v.videoWidth * s, v.videoHeight * s); } }); }
  if (!cs.length) { ctx.fillStyle = '#0b0c0b'; ctx.fillRect(0, 0, W, H); }
  acabamentoStory(t,cs,exportando);
  if (!exportando && P.padrao?.zonas && P.formato === '9:16') PD.desenharZonas(ctx, W, H);
  if (!exportando && st.compGuia && Date.now() < st.compGuia.ate) desenharGuias(ctx, st.compGuia.regra, W, H, .85, st.compGuia.alvo);
  if (!exportando && st.guias) { ctx.save(); ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 3; ctx.setLineDash([18, 14]);
    if (st.guias.v) { ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); }
    if (st.guias.h) { ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke(); } ctx.restore(); }
  if (!exportando && st.sel?.tipo === 'texto') { const h = hits.find(h => h.id === st.sel.id); if (h) { ctx.save(); ctx.translate(h.cx, h.cy); ctx.rotate(h.rot); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); ctx.strokeRect(-h.w / 2 - 18, -h.h / 2 - 14, h.w + 36, h.h + 28); ctx.restore(); } }
  if (!exportando) atualizarTempo();
}
let pedido = 0; function pedirDesenho() {
  if (pedido || st.tocando || st.exportando) return;
  pedido = requestAnimationFrame(() => { pedido = 0; if(!st.exportando)desenhar(); });
}

// A luz de fundo fica sob o assunto e os títulos, sem mudar a pele.
const planoLuz=document.createElement('canvas');
// Luz contínua em coordenadas do enquadramento. O recorte móvel só oculta texto.
let chaveRetrato = '';
function luzRetrato(luzTake){
 const w=360,h=Math.round(w*H/W);
 const x=({esquerda:.32,direita:.68})[luzTake.foco]??.5;
 const forca=({suave:.54,intensa:1})[luzTake.densidade]??.8;
 const chave=[h,x,forca].join('|');
 if(chave!==chaveRetrato){
   planoLuz.width=w;planoLuz.height=h;
   const g=planoLuz.getContext('2d');
   g.save();g.translate(w*x,h*.455);g.scale(1,Math.max(1,h/w*.89));
   const queda=g.createRadialGradient(0,0,w*.235,0,0,w*.68);
   for(const [d,a] of [[0,0],[.16,.015],[.37,.12],[.62,.45],[.86,.79],[1,.88]])
     queda.addColorStop(d,'rgba(7,8,10,'+a*forca+')');
   g.fillStyle=queda;g.fillRect(-w,-h,w*2,h*2);g.restore();
   g.globalCompositeOperation='destination-out';
   const janela=g.createRadialGradient(w*(x-.28),h*.23,0,w*(x-.28),h*.23,w*.56);
   janela.addColorStop(0,'rgba(0,0,0,.41)');janela.addColorStop(1,'transparent');
   g.fillStyle=janela;g.fillRect(0,0,w,h);
   chaveRetrato=chave;
 }
 ctx.drawImage(planoLuz,0,0,W,H);
}
// Um único relógio dirige a câmera, a luz e o volume da palavra.
function relogioLuz(l,t){
 const tx=l.c.luzPlano==='tres' && P.textos.find(v=>v.anim==='inflar' && v.de>=l.ini && v.de<l.ini+l.d);
 return tx?[Math.max(0,t-tx.de),tx.ate-tx.de]:[t-l.ini,l.d];
}
function zoomLuz(l,t){return l.c.luzCamera?LT.zoom(l.c,...relogioLuz(l,t)):1}
function requerRecorteLuz(c){return LT.comPlano(c)&&c.luzPlano!=='apoio'}
const fonteLuz=tx=>tx.anim==='lampada'||tx.anim==='parede';
let erroLuz='';
function acabamentoStory(t,cs,exportando){
  const atras = cs.length ? P.textos.filter(tx => ehAtras(tx) && t >= tx.de && t < tx.ate) : []; let frente = null, mkAtual = null;
  const retrato=cs.length && luzDoTake(cs.trans?.p>=.5?cs[1].c:cs[0].c);
  const take=cs[cs.trans?.p>=.5?1:0];
  const apoio=brollsEm(t).at(-1);
  const ativo=take && !ehAD(take.c);
  const manual=ativo&&P.textos.find(tx=>fonteLuz(tx)&&t>=tx.de&&t<tx.ate);
  const escrita=ativo&&!manual&&P.textos.find(tx=>BR.emite(tx)&&tx.potencia!==0&&t>=tx.de&&t<tx.ate);
  const luz=manual||escrita;
  const cfg=ativo && LT.comPlano(take.c);
  const mistura=apoio?alfaBroll(apoio.c,t):0;
  const usarApoio=mistura>0 && LT.comPlano(apoio.c);
  const aplica=ativo && (cfg||luz||usarApoio);
  const recorte=aplica && (manual||requerRecorteLuz(take.c));
  const precisa=atras.length||recorte||(escrita&&escrita.roteiro.corpo);
  if (precisa && !seg && !segP) segmentador().then(s => s ? pedirDesenho() : status('Recorte indisponível. Luz e profundidade exigem o modelo de pessoa.',true));
  if (!precisa || !previaLeve() || exportando) ultimaMascara = null;
  if (precisa && seg) {
    // Só reaproveita durante reprodução contínua, nunca através de um corte.
    const cena = [...cs, ...brollsEm(t)].map(l => l.c.id).join('|');
    const repetir = !recorte && ultimaMascara && quadroRecortado && ultimaMascara.cena === cena &&
      t >= ultimaMascara.t && t - ultimaMascara.t < .099;
    const mk = repetir ? mascC : mascaraDe(tela, 192, Math.round(192 * H / W), exportando);
    if (!repetir && mk && previaLeve() && !exportando) ultimaMascara = { cena, t };
    mkAtual = mk;
    if (mk) frente = mkAtual = mk;
  }
  const emCena=LT.ancora(luz,frente);
  // A esfera de luz do título recebe a cena já exposta. O retrato permanece
  // contínuo, inclusive nos instantes em que o ganho da palavra passa por zero.
  if(ativo&&retrato?.retrato)luzRetrato(retrato);
  if(aplica && (!recorte||frente)){
    try {
      const base=LT.estado(take.c,...relogioLuz(take,t));
      const entrada=cs.trans?(cs.trans.p<.5?1-2*cs.trans.p:2*cs.trans.p-1):1;
      base.forca*=entrada*(1-mistura);
      const projetar=escrita?g=>BR.desenhar(g,escrita,t,W,H,fonteCss,null,null,true):null;
      if(cfg||luz) LT.aplicar(ctx,frente,base,emCena,t,W,luz?fonteCss(luz.fonte,luz.tam):'',projetar);
      if(usarApoio){
        const b=apoio.c, l=LT.estado(b,t-b.de,b.ate-b.de);
        l.forca*=mistura;LT.aplicar(ctx,null,l,null,t,W);
      }
      erroLuz='';
    } catch(e){
      if((exportando||st.exportando)&&(!escrita||cfg||usarApoio)) throw e;
      if(!erroLuz){erroLuz=e.message;status('Luz indisponível. '+erroLuz,true)}
    }
  } else if(recorte && (exportando||st.exportando)) throw Error('Falha ao separar a pessoa para a luz de cena.');

  hits = [];
  if (P.palavras.length || P.textos.some(tx=>t>=tx.de && t<tx.ate))
    luzTipografica = luzDaCena(ctx.canvas,W,H,true);
  if (frente) {
    P.textos.forEach((tx,i) => {
      if (ehAtras(tx) && t>=tx.de && t<tx.ate) textoEmPlano(tx===luz?emCena:tx,t,i,frente);
    });
    P.textos.forEach(tx => { if (tx.estilo === 'oco' && t >= tx.de && t < tx.ate) { const [oc, og] = TM.rascunho('ocoVideo', W, H); ocoTexto(tx, t, null, og);
      og.globalCompositeOperation = 'destination-in'; og.drawImage(mkAtual, 0, 0, W, H); og.globalCompositeOperation = 'source-over'; ctx.drawImage(oc, 0, 0); } }); }
  P.textos.forEach((tx,i) => {
    if ((frente && ehAtras(tx)) || t < tx.de || t >= tx.ate) return;
    if(tx===luz)tx=emCena;
    const r=tx.roteiro;
    const volume=tx.anim==='cineBroll'&&r?.plano&&BR.volume(tx,t);
    if((volume?.recorte&&(volume.passagem>0||tx.sombraPlano!=='off'))||((r?.maos||r?.box||r?.superficie)&&tx.anim==='cineBroll'&&
        (t-tx.de<(r.entrada||(tx.ate-tx.de)*.52)||(r.chegada&&tx.ate-t<r.saida)))){
      const mask=mascaraBroll(tx.roteiro,volume?.fase??(t-tx.de)/(tx.ate-tx.de));
      if(mask)return textoEmPlano(tx,t,i,mask,volume);
    }
    if (!tx.poligono?.length) return desenharTexto(tx,t,i);
    textoEmPlano(tx,t,i,null);
  });
  desenharLegenda(t);
}
function fonteCss(i, tam) { const [f, p] = FONTES[i] || FONTES[0]; return `${p} ${tam}px "${f}", "Helvetica Neue", Arial, sans-serif`; }
function quebrar(texto, max, g=ctx) {
  const linhas = [];
  for (const par of texto.split('\n')) { let l = '';
    for (const p of par.split(/\s+/).filter(Boolean)) { const tt = l ? l + ' ' + p : p; if (g.measureText(tt).width > max && l) { linhas.push(l); l = p; } else l = tt; }
    linhas.push(l); }
  return linhas;
}
function rr(x, y, w, h, r, g=ctx) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); } g.fill(); }
// Contorno no objeto: parte cheia atrás da pessoa, contorno oco por cima dela (o contorno é mascarado por quem chama).
function ocoTexto(tx, t, cheio, oco) {
  const texto = (tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto).replace(/\s*\n\s*/g, ' '), vertical = tx.vertical !== false;
  return TM.contorno({ cheio, oco, fonte: sz => tx.fonte == null ? TM.FONTE_TITULO(sz) : fonteCss(tx.fonte, sz), texto, x: tx.x * W, y: tx.y * H, size: tx.tam * 1.6, vertical, corCheio: tx.cor, corLinha: tx.cor2 || '#ffffff', s: Math.max(0, t - tx.de), max: (vertical ? H : W) * .94 });
}
// Versão Canvas do seletor da bandeja (motion/seletor_onda.py).
// O tempo é sempre derivado da linha do tempo, inclusive ao voltar ou exportar.
function nomesOnda(tx) {
  return tx.texto.split(/[;\n]/).map(s => s.trim()).filter(Boolean);
}
function tempoOnda(tx) {
  const dur = tx.ate - tx.de;
  return dur < 1.6 ? dur * .45 : clamp(tx.ondaToque ?? 1.15, .6, dur - 1);
}
function painelOnda(tx) {
  const nomes = nomesOnda(tx), dur = tx.ate - tx.de;
  return '<p class="nota">Em Editar, escreva uma opção por linha ou separe por ponto e vírgula. A última fica em destaque.</p>'
    + (nomes.length < 2 ? '<p class="nota">Acrescente outra opção para ver a troca.</p>' : '')
    + (dur < 1.6 ? '<p class="nota">Alongue o texto para pelo menos 1,6 s para ajustar o toque.</p>'
       : sl('ondaToque','Toque após',.6,dur-1,.01,tempoOnda(tx),v=>v.toFixed(2)+' s'))
    + '<h4>Passagens</h4>' + chips('ondaVoltas', [1,2,3,4,5,6,7,8].map(n=>[n,n]), tx.ondaVoltas ?? 3)
    + '<h4>Força da onda</h4>' + chips('ondaForca', [[.5,'Suave'],[1,'Normal'],[1.5,'Forte']], tx.ondaForca ?? 1);
}
function desenharOnda(ctx, tx, t) {
  const nomes = nomesOnda(tx);
  if (!nomes.length) return;
  const x = tx.x*W, y = tx.y*H, s = W/1080, inicio = tempoOnda(tx);
  const seg = t-tx.de-inicio, resto = tx.ate-t;
  const sat = v => clamp(v,0,1);
  const ss = v => { const a=sat(v); return a*a*(3-2*a); };
  const i = 88 + (seg < 0 ? 32*seg/Math.max(.001,inicio) : 30*seg);
  const alfa = ss((i-56)/15)*(tx.saida === 'sumir' ? ss(resto/Math.min(.4,(tx.ate-tx.de)*.28)) : 1);
  const passos = tx.ondaVoltas ?? 3, forca = tx.ondaForca ?? 1;
  const pos = passos*(1-(1-sat((i-58)/24))**1.7);
  const k = Math.round(pos), u = k-pos, escala = 1/(1+.75*u);
  const nome = nomes[(nomes.length-1+(k-passos)%nomes.length)%nomes.length];
  const fase = 9*(1-(1-sat((i-54)/36))**2) + (seg>0 ? .16*Math.exp(-5.5*seg)*Math.sin(24*seg) : 0);
  const foco = ss((i-75)/13), n = i-88, altura = Math.min(290*s,H*.2);
  const horizonte = y-altura;
  hits.push({id:tx.id,cx:x,cy:y,rot:(tx.rot||0)*Math.PI/180,w:W*tx.larg,h:tx.tam*1.25});
  if (alfa <= 0) return;
  ctx.save();
  ctx.translate(x,y); ctx.rotate((tx.rot||0)*Math.PI/180); ctx.translate(-x,-y);
  const fundo = ctx.createLinearGradient(0,horizonte-80*s,0,y+altura);
  fundo.addColorStop(0,'rgba(7,8,10,0)'); fundo.addColorStop(.48,'rgba(7,8,10,.54)');
  fundo.addColorStop(1,'rgba(7,8,10,0)');
  ctx.globalAlpha=alfa; ctx.fillStyle=fundo;
  ctx.fillRect(x-W,horizonte-80*s,2*W,2*altura+80*s);
  const cal=ss(n/16), pulso=n>0 ? .115*Math.exp(-n/13) : 0;
  ctx.fillStyle='#b6c7de';
  for(let row=0;row<64;row++) {
    const z=.62+2.98*row/63, proj=760*s/z, passo=3.8*(.55+.45*z)/149;
    const op=sat((3.6-z)/1.5)*sat((z-.62)/.22);
    ctx.globalAlpha=alfa*op*.58;
    ctx.beginPath();
    for(let col=0;col<150;col++) {
      const a=(col-74.5)*passo, px=x+proj*a;
      if(px < -4*s || px>W+4*s) continue;
      const r=Math.hypot(a,(z-1.02)*1.25)-n*.05;
      const onda=(.04+.05*(1-foco))*Math.sin(4.96*z-fase*2.1+.7*Math.sin(1.7*a))*(1-.72*cal)
        +.022*Math.sin(4.3*a+1.9*z+i*.11)*(1-.4*cal)
        +pulso*Math.sin(13*r)*Math.exp(-((r/.24)**2));
      const py=horizonte+proj*(.4-forca*onda), raio=s*clamp(2/z,.7,3);
      ctx.moveTo(px+raio,py); ctx.arc(px,py,raio,0,2*Math.PI);
    }
    ctx.fill();
  }
  const balanço=seg>=0 ? 10*s*forca*Math.exp(-seg*5)*Math.sin(24*seg) : 0;
  ctx.translate(x,horizonte+altura*escala+balanço);
  ctx.scale(escala,escala);
  ctx.font=fonteCss(tx.fonte,tx.tam);
  ctx.fillStyle=tx.cor; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.shadowBlur=tx.tam*.14; ctx.shadowColor='rgba(0,0,0,.78)'; ctx.shadowOffsetY=tx.tam*.08;
  ctx.globalAlpha=alfa*(k===passos ? .25+.75*foco : .25)*Math.exp(-((u/.37)**2));
  ctx.fillText(tx.caixaAlta ? nome.toUpperCase() : nome,0,0,W*tx.larg/Math.max(1,escala));
  ctx.restore();
}
// Efeito e posição são independentes. A animação depende do relógio do projeto,
// sem estado de quadro anterior, inclusive ao arrastar a agulha ou exportar.
function efeitosDePalavra(){
  return [['corpoCrescer','Crescer'],['corpoReduzir','Encolher'],['corpoAlargar','Alargar'],
    ['corpoAlongar','Esticar'],['corpoEspessar','Espessar'],['corpoCurvar','Curvar'],
    ['corpoSombra','Projetar sombra'],['corpoFeixe','Feixe de luz'],['corpoRasgar','Rasgar'],['corpoFurar','Perfurar']];
}
function tintaEmMovimento(g,tx,t,vis,x,y,tam){
  const atraso=tx.manual?0:Math.min(tx.direcao?.atraso||0,Math.max(0,tx.ate-tx.de-.6));
  const dur=tx.ate-tx.de-atraso, u=clamp((t-tx.de-atraso)/Math.max(.01,Math.min(.86,dur*.61)),0,1);
  const p=u*u*(3-2*u), peso=tx.anim, largura=g.measureText(vis).width;
  const centro=x+largura*(g.textAlign==='left'?.5:g.textAlign==='right'?-.5:0);
  const tinta=()=>tintaRelevo(g,vis,0,0,tam,tx.cor,luzTipografica,tx.estilo);
  g.save();g.translate(centro,y);g.textAlign='center';
  const w=largura/2,h=tam;
  if(peso==='corpoCrescer'||peso==='corpoReduzir'){
    const s=peso==='corpoCrescer'?.68+.32*p:1-.31*p;g.scale(s,s);tinta();
  }else if(peso==='corpoAlargar'||peso==='corpoAlongar'){
    if(peso==='corpoAlargar')g.scale(.62+.38*p,1);
    else g.scale(1.04-.04*p,.57+.55*p);
    tinta();
  }else if(peso==='corpoEspessar'){
    g.scale(1+.05*p,1+.02*p);tinta();
  }else if(peso==='corpoSombra'){
    g.save();g.shadowColor='rgba(2,4,8,.95)';g.shadowBlur=h*(.025+.067*p)*Math.abs(g.getTransform().a);
    g.fillStyle='rgba(4,6,10,.73)';g.fillText(vis,-p*h*.13,p*h*.19);g.restore();tinta();
  }else if(peso==='corpoCurvar'){
    const letras=Array.from(vis);let a=-w;
    for(const letra of letras){
      const av=g.measureText(letra).width,k=(a+av/2)/Math.max(w,1);
      g.save();g.translate(a+av/2,h*.17*p*(k*k-.5));g.rotate(Math.atan(.34*h*k*p/Math.max(1,w)));
      tintaRelevo(g,letra,0,0,h,tx.cor,luzTipografica,tx.estilo);g.restore();a+=av;
    }
  }else if(peso==='corpoFeixe'){
    const z=(2*p-1)*(w+h*.7),l=g.createLinearGradient(z-h*.56,0,z+h*.56,0);
    for(const [pos,cor] of [[0,'#d4d8dd'],[.37,'#dfe6ed'],[.5,'#ffffff'],[.68,'#e4e8ef'],[1,'#d4d8dd']])l.addColorStop(pos,cor);
    g.shadowColor='#000b';g.shadowBlur=h*.055*Math.abs(g.getTransform().a);g.fillStyle=l;g.fillText(vis,0,0);
    g.shadowColor='#fff';g.shadowBlur=h*.087*Math.abs(g.getTransform().a);
    g.beginPath();g.rect(z-.05*h,-h,.10*h,2*h);g.clip();g.fillStyle='#fff';g.fillText(vis,0,0);
  }else if(peso==='corpoRasgar'){
    for(const lado of [-1,1]){
      g.save();const abre=Math.min(1,Math.max(0,(p-.25)/.53)),a=abre*abre*(3-2*abre);
      g.translate(lado*.143*h*a,-lado*.092*h*a);g.rotate(-.049*a*lado);
      g.beginPath();g.moveTo(lado*(w+h),-h);
      for(let j=0;j<=36;j++){const v=j/18-1;g.lineTo(h*(.09-.38*v+.043*Math.sin(j*11)+.018*Math.sin(j*4)),h*v)}
      g.lineTo(lado*(w+h),h);g.closePath();g.clip();
      g.save();g.fillStyle='rgba(4,6,10,.56)';g.shadowColor='#0009';g.shadowBlur=h*.057*Math.abs(g.getTransform().a);
      g.fillText(vis,0,h*.065*a);g.restore();tinta();g.restore();
    }
  }else if(peso==='corpoFurar'){
    const cx=-w+g.measureText(Array.from(vis)[0]||'').width*.32;
    g.beginPath();g.rect(-w-h,-h,2*w+2*h,2*h);g.moveTo(cx+.074*h*p,0);g.arc(cx,0,.074*h*p,0,Math.PI*2);g.clip('evenodd');tinta();
  }else tinta();
  g.restore();
}
function desenharTexto(tx, t, i, ctx = tela.getContext("2d")) {
  if(tx.anim==='cineBroll'&&tx.roteiro&&!['oco','janela'].includes(tx.estilo)){
    hits.push(BR.desenhar(ctx,tx,t,W,H,fonteCss,tintaRelevo,luzTipografica));return;
  }
  if (LT.emissor(tx)){hits.push(LT.titulo(ctx,tx,t,W,H,fonteCss(tx.fonte,tx.tam)));return}
  if (tx.anim === 'onda') return desenharOnda(ctx,tx,t);
  if (tx.estilo === 'oco' || tx.estilo === 'janela') {   // títulos de movimento do Video Studio; saída suave pelo mesmo 'sumir'
    ctx.save(); if (tx.saida === 'sumir') ctx.globalAlpha = clamp((tx.ate - t) / .3, 0, 1);
    const b = tx.estilo === 'oco' ? ocoTexto(tx, t, ctx, null)
      : TM.janela(ctx, { W, H, fonte: sz => tx.fonte == null ? TM.FONTE_TITULO(sz) : fonteCss(tx.fonte, sz), texto: (tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto).replace(/\s*\n\s*/g, ' '), cor: tx.cor, lado: tx.x > .5 ? 'direita' : 'esquerda', frac: .4, s: Math.max(0, t - tx.de), escala: tx.tam / 96 });
    ctx.restore(); if (b) hits.push({ id: tx.id, cx: b.x, cy: b.y, rot: 0, w: b.w, h: b.h }); return;
  }
  if (tx.anim === 'placar' || tx.anim === 'linhaViva') {   // entradas do Video Studio (Placar e Linha viva), uma linha por quebra
    ctx.save(); if (tx.saida === 'sumir') ctx.globalAlpha = clamp((tx.ate - t) / .3, 0, 1);
    if (tx.estilo === 'sombra' || tx.estilo === 'suave') { ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = (previaLeve() ? ES : 1) * tx.tam * .2; ctx.shadowOffsetY = tx.tam * .03; }
    const linhas = (tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto).split('\n').filter(l => l.trim()), lh = tx.tam * 1.12, fonte = sz => fonteCss(tx.fonte, sz);
    let y0 = tx.y * H - (linhas.length - 1) * lh / 2, larg = 0;
    linhas.forEach((l, k) => { const s = Math.max(0, t - tx.de - k * .3);
      const b = tx.anim === 'placar' ? TM.placar(ctx, { texto: l, x: tx.x * W, y: y0 + k * lh + tx.tam * .36, size: tx.tam, fonte, cor: tx.cor, s, max: W * tx.larg, sombra: false })
        : TM.linhaViva(ctx, { texto: l, x: tx.x * W, y: y0 + k * lh, size: tx.tam, fonte, cor: tx.cor, s, max: W * tx.larg });
      if (b) larg = Math.max(larg, b.w); });
    ctx.restore(); hits.push({ id: tx.id, cx: tx.x * W, cy: tx.y * H, rot: 0, w: Math.max(larg, 40), h: linhas.length * lh }); return;
  }
  const viva = t - tx.de, resta = tx.ate - t, dA = 0.45;
  let alfa = 1, dy = 0, esc = 1, corte = Infinity, palavrasVis = Infinity;
  const p = clamp(viva / dA, 0, 1), e = 1 - Math.pow(1 - p, 3);
  if(tx.anim?.startsWith('corpo'))alfa=clamp(viva/.105,0,1);
  if (tx.anim === 'surgir') alfa = e; else if (tx.anim === 'subir') { alfa = e; dy = (1 - e) * 60; }
  else if (tx.anim === 'aproximar') { const q = clamp(viva / .6, 0, 1), eq = 1 - Math.pow(1 - q, 3); alfa = clamp(viva / .25, 0, 1); esc = .84 + .16 * eq; dy = (1 - eq) * tx.tam * .35; }
  else if (tx.anim === 'pop') { const q = clamp(viva / .35, 0, 1); esc = q < 1 ? .6 + .4 * (1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2)) : 1; alfa = clamp(viva / .12, 0, 1); }
  else if (tx.anim === 'digitar') corte = Math.floor(viva / Math.min(1.4, (tx.ate - tx.de) * .5) * tx.texto.length);
  else if (tx.anim === 'palavra') palavrasVis = Math.floor(viva / Math.min(1.8, (tx.ate - tx.de) * .5) * tx.texto.split(/\s+/).length) + 1;
  if (tx.saida === 'sumir') alfa *= clamp(resta / (tx.anim?.startsWith('corpo')?.19:.3), 0, 1);
  let texto = tx.caixaAlta ? tx.texto.toUpperCase() : tx.texto;
  ctx.save(); let tam = tx.tam; ctx.font = fonteCss(tx.fonte, tam);
  if (tx.caber) { const maior = tx.direcao ? ctx.measureText(texto).width : Math.max(...texto.split(/\s+/).map(p => ctx.measureText(p).width)); if (maior > W * tx.larg) { tam = tam * W * tx.larg / maior; ctx.font = fonteCss(tx.fonte, tam); } }
  const linhas = tx.direcao&&!tx.manual&&tx.caber?[texto]:quebrar(texto, W * tx.larg, ctx), lh = tam * (tx.fonte === F_SIXCAPS ? 1.0 : 1.08);
  const larg = Math.max(1, ...linhas.map(l => ctx.measureText(l).width)), alt = linhas.length * lh;
  const cx = tx.x * W, cy = tx.y * H, rot = tx.rot * Math.PI / 180;
  hits.push({ id: tx.id, cx, cy, rot, w: larg, h: alt });
  ctx.translate(cx, cy + dy); ctx.rotate(rot); ctx.scale(esc, esc); ctx.globalAlpha = alfa;
  ctx.textBaseline = 'middle'; ctx.textAlign = tx.alinh;
  const ax = tx.alinh === 'left' ? -larg / 2 : tx.alinh === 'right' ? larg / 2 : 0;
  let conta = 0, contaP = 0;
  linhas.forEach((l, k) => {
    const y = -alt / 2 + lh * (k + .5), w = ctx.measureText(l).width;
    let vis = l; if (corte < Infinity) { vis = l.slice(0, Math.max(0, corte - conta)); conta += l.length + 1; }
    if (palavrasVis < Infinity) { const ps = l.split(' '); vis = ps.slice(0, Math.max(0, palavrasVis - contaP)).join(' '); contaP += ps.length; }
    if (!vis) return;
    const x0 = tx.alinh === 'left' ? -larg / 2 : tx.alinh === 'right' ? larg / 2 - w : -w / 2;
    if (tx.estilo.startsWith('caixa')) { ctx.fillStyle = tx.estilo === 'caixa' ? 'rgba(0,0,0,.62)' : tx.estilo === 'caixaClara' ? 'rgba(255,255,255,.92)' : tx.cor2;
      const pad = tx.tam * .28; rr(x0 - pad, y - lh / 2 + tx.tam * .04, w + pad * 2, lh - tx.tam * .02, tx.tam * .22, ctx); }
    ctx.fillStyle = tx.cor;
    if(tx.anim?.startsWith('corpo'))return tintaEmMovimento(ctx,tx,t,vis,ax,y,tam);
    if (tx.estilo === 'suave' || tx.estilo === 'sombra')
      return tintaRelevo(ctx,vis,ax,y,tam,tx.cor,luzTipografica,tx.estilo);
    if (tx.estilo === 'contorno') return tintaRelevo(ctx,vis,ax,y,tam,tx.cor,luzTipografica,'suave');
    ctx.fillText(vis, ax, y); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  });
  ctx.restore();
}

/* ---------- legenda palavra por palavra ---------- */
const LIGA = new Set('a o os as um uma uns umas e ou mas de do da dos das em no na nos nas num numa ao aos à às por pelo pela pelos pelas para pra pro com sem que se sob sobre entre até como'.split(' '));
// Nomes que não se separam na legenda (Caio, 07/12/2026 19:46: "Body" numa linha e "HD" na outra).
const JUNTOS = new Set(['body hd', 'hd plus', 'glute up', 'up plus', 'light touch', 'rennova club', 'neon light', 'dr caio', 'caio endlich', 'além da', 'da superfície', 'black friday', 'ácido hialurônico', 'toxina botulínica', 'laser de', 'de co2', 'de co₂']);
const limP = w => String(w?.w || '').toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]/gu, '');
const colado = (ant, w) => !!ant && JUNTOS.has(limP(ant) + ' ' + limP(w));
function gruposPadrao() { // uma linha, até 5 palavras e 26 caracteres, troca seca, sem sobreposição
  const W_ = P.palavras, G = []; let g = null;
  const lim = w => w.w.toLocaleLowerCase('pt-BR').replace(/[^\p{L}]/gu, '');
  W_.forEach((w, i) => {
    const ant = W_[i - 1], txt = g ? g.ps.map(p => p.w).join(' ') + ' ' + w.w : w.w;
    const quebra = w.novaLinha || !colado(ant, w) && (!g || g.ps.length >= 5 || txt.length > 26 || (ant && w.de - ant.ate >= .25) || (ant && /[.!?…,;:]$/.test(ant.w)));
    if (quebra && g && g.ps.length > 1 && LIGA.has(lim(g.ps[g.ps.length - 1]))) { // artigo, preposição e conjunção vão com a palavra seguinte
      const soltas = []; while (g.ps.length > 1 && LIGA.has(lim(g.ps[g.ps.length - 1]))) soltas.unshift(g.ps.pop());
      g = { ps: [...soltas, w], i0: i - soltas.length }; G.push(g); return; }
    if (quebra) { g = { ps: [], i0: i }; G.push(g); } g.ps.push(w);
  });
  G.forEach((g, k) => { const prox = G[k + 1], fimFala = g.ps[g.ps.length - 1].ate; g.de = g.ps[0].de;
    g.ate = prox ? (prox.ps[0].de - fimFala > .6 ? fimFala + .2 : prox.ps[0].de) : fimFala + .35;
    if (g.ate - g.de < .5) g.ate = Math.min(prox ? prox.ps[0].de : Infinity, g.de + .5); });
  return G;
}
function grupos() {
  if (P.leg.estilo === 'padrao') return gruposPadrao();
  const G = [], ppl = P.leg.ppl; let g = null;
  P.palavras.forEach((w, i) => {
    const ant = P.palavras[i - 1], quebra = !colado(ant, w) && (!g || g.ps.length >= ppl || (ant && w.de - ant.ate > .7) || (ant && /[.!?…]$/.test(ant.w)));
    if (quebra) { g = { ps: [], i0: i }; G.push(g); } g.ps.push(w);
  });
  G.forEach((g, k) => { g.de = g.ps[0].de; const prox = G[k + 1]; g.ate = Math.min(prox ? prox.ps[0].de : Infinity, g.ps[g.ps.length - 1].ate + .35); });
  return G;
}
function desenharLegenda(t) {
  if (!P.palavras.length) return;
  const g = grupos().find(g => t >= g.de && t < g.ate); if (!g) return;
  if (P.leg.estilo === 'padrao') return legendaPadrao(g);
  const L = P.leg, ed = L.estilo === 'editorial', fi = ed ? 6 : L.fonte, tam = L.tam;
  ctx.save(); ctx.font = fonteCss(fi, tam); ctx.textBaseline = 'middle';
  const sep = ctx.measureText(' ').width + (L.estilo === 'reels' || L.estilo === 'karaoke' ? tam * .2 : L.estilo === 'caixa' ? tam * .3 : 0), palavras = g.ps.map(w => ({ ...w, s: L.caixaAlta ? w.w.toUpperCase() : w.w }));
  palavras.forEach(w => w.lw = ctx.measureText(w.s).width);
  const linhas = [[]]; let lw = 0; const max = W * .84;
  for (const w of palavras) { if (lw && lw + sep + w.lw > max) { linhas.push([]); lw = 0; } linhas[linhas.length - 1].push(w); lw += (lw ? sep : 0) + w.lw; }
  const lh = tam * 1.10, y0 = L.y * H - (linhas.length - 1) * lh / 2, entra = clamp((t - g.de) / .12, 0, 1);
  ctx.translate(W / 2, y0); const esc = .9 + .1 * entra; ctx.scale(esc, esc); ctx.globalAlpha = entra;
  linhas.forEach((ln, k) => {
    const tot = ln.reduce((s, w) => s + w.lw, 0) + sep * (ln.length - 1); let x = -tot / 2; const y = k * lh;
    for (const w of ln) {
      const ativa = t >= w.de && t < w.ate + .02, dita = t >= w.de;
      ctx.save(); ctx.translate(x + w.lw / 2, y);
      if (L.estilo === 'reels') { if (ativa) ctx.scale(1.08, 1.08); ctx.textAlign='center'; ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0; ctx.fillStyle = ativa ? L.corAtiva : L.cor; ctx.fillText(w.s, 0, 0); }
      else if (L.estilo === 'caixa') { ctx.textAlign = 'center'; if (ativa) { ctx.fillStyle = L.corAtiva; rr(-w.lw / 2 - tam * .18, -tam * .62, w.lw + tam * .36, tam * 1.2, tam * .2); }
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.fillStyle = ativa ? '#111' : L.cor; ctx.fillText(w.s, 0, 0); }
      else if (L.estilo === 'karaoke') { ctx.textAlign = 'center'; ctx.textAlign='center'; ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0; ctx.fillStyle = dita ? L.corAtiva : L.cor; ctx.fillText(w.s, 0, 0); }
      else { ctx.textAlign='center'; ctx.globalAlpha *= L.estilo === 'limpa' && !dita ? .45 : 1;
        tintaRelevo(ctx,w.s,0,0,tam,L.cor || '#fff',luzTipografica,'legenda'); }
      ctx.restore(); x += w.lw + sep;
    }
  });
  ctx.restore();
}

function legendaPadrao(g) { // padroes/legenda.json: Archivo Black 56 px em 1080, branca, sem sombra, uma linha
  const L = P.leg, k = W / 1080, texto = g.ps.map(w => w.w).join(' ');
  const c = camadas(g.de + .01)[0]?.c, y = (c && c.legY != null && !L.yManual ? c.legY : L.y) * H, sombra = c && c.legSombra;
  const legado=L.fonte===12 && L.tam===68;
  const familia=legado ? F_LEG : (L.fonte ?? F_LEG);
  let tam = (legado ? 56 : L.tam) * k; ctx.save(); ctx.font = fonteCss(familia, tam);
  const automatico=P.formato==='9:16'&&!L.yManual;
  const {esq,dir}=faixaInstagram(y/H,.04);
  const larguraMax=W*(automatico?Math.min(.7,dir-esq):.7);
  const larg = ctx.measureText(texto).width; if (larg > larguraMax) { tam *= larguraMax / larg; ctx.font = fonteCss(familia, tam); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  // Só deslocar legendas largas que invadiriam a coluna de botões.
  const cx=automatico?Math.min(W/2,dir*W-ctx.measureText(texto).width/2):W/2;
  tintaRelevo(ctx,texto,cx,y,tam,L.cor || '#fff',luzTipografica,'legenda',sombra);
  ctx.restore();
}

/* ================= modo story: legenda padrão no lugar livre + palavra-chave com estilo ================= */
// Kit editorial do Video Studio (padroes/kit.json) como estilos de texto comuns: o texto continua texto, editável (Caio, 03/12/2026)
const KIT = {
  titulo: { nome: 'Título', fonte: 1, tam: 150, caixaAlta: true, larg: .86, estilo: 'suave', anim: 'palavra', saida: 'sumir', y: .42 },
  destaque_central: { nome: 'Destaque central', fonte: 1, tam: 120, caixaAlta: true, larg: .84, estilo: 'suave', anim: 'aproximar', saida: 'sumir', y: .53 },
  nome: { nome: 'Nome de pessoa', fonte: 2, tam: 62, caixaAlta: false, larg: .8, estilo: 'sombra', anim: 'surgir', saida: 'sumir', y: .2 },
  etiqueta: { nome: 'Etiqueta de procedimento', fonte: 5, tam: 52, caixaAlta: true, larg: .8, estilo: 'suave', anim: 'surgir', saida: 'sumir', y: .16 },
  chamada: { nome: 'Chamada final', fonte: 1, tam: 110, caixaAlta: true, larg: .84, estilo: 'suave', anim: 'aproximar', saida: 'nenhuma', y: .5 }
};
const KW = {
  cena:{nome:'Em cena',fonte:3,tam:166,caixaAlta:true,larg:.82,estilo:'suave'},
 // estilos de palavra-chave (mesma família dos destaques do Video Studio)
  letreiro: { nome: 'Letreiro', fonte: F_SIXCAPS, tam: 330, caixaAlta: true, larg: .9, estilo: 'suave' },
  destaque: { nome: 'Destaque', fonte: 3, tam: 118, caixaAlta: true, larg: .84, estilo: 'suave' },
  fino: { nome: 'Fino', fonte: 5, tam: 112, caixaAlta: true, larg: .84, estilo: 'suave' }
};
const STOP_KW = new Set('a o os as um uma e de do da dos das em no na nos nas que para pra por com se eu voce ele ela isso este esta aqui ali ja mais muito so gente'.split(' '));
const FRACA_KW = new Set('maravilhoso maravilhosa incrivel lindo linda otimo otima bom boa legal demais super primeiro primeira segundo segunda ultimo ultima estou estava estamos esta estao sou somos foi foram vou vai vamos tem tenho temos ter fazer faz fiz feito fica ficou pode podem posso quero queria acho achei sabe saber muito tambem todo toda todos todas mundo hoje amanha agora logo depois antes sempre ainda entao porque quando onde como essa esse esses essas aquele aquela coisa coisas dia dias'.split(' '));
const BONUS_KW = new Set('nao nunca sempre importante atencao resultado diferenca pele colageno textura cicatrizacao avaliacao laser'.split(' '));
// A relação com a fala vale mais que o comprimento da palavra. Respeitar fim de frase e pausa.
const CONTEXTO_KW = {
  luz: /\b(devolv\w*|pontos|sombra\w*|ilumin\w*|apaga\w*|rosto|reflet\w*|incid\w*)\b/,
  textura: /\b(pele|melhor\w*|suav\w*|poros)\b/,
  neon: /\b(laser|co2|tratamento|pele|sessoes|tecnica)\b/,
  laser: /\b(fracionado|profund\w*|sessoes|cicatrizes)\b/,
  colageno: /\b(estimul\w*|produ\w*|fibras)\b/,
};
function destaqueNaFrase(ws, i, termo) {
  const regra = Object.hasOwn(CONTEXTO_KW, termo) && CONTEXTO_KW[termo];
  if (!regra) return false;
  for (const passo of [-1, 1]) {
    for (let j = i + passo; ws[j] && Math.abs(i - j) <= 5; j += passo) {
      const k = Math.min(j, j - passo);
      if (/[.!?…]$/.test(ws[k].w) || ws[k+1].de - ws[k].ate > .7) break;
      if (regra.test(String(ws[j].w).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''))) return true;
    }
  }
  return false;
}
function pesoKW(ws, i) { // hierarquia, não proibição (regra de Caio 12/11): nome próprio, número e termo técnico ganham
  const raw = String(ws[i].w || '').replace(/[^\p{L}\p{N}]/gu, ''), lim = raw.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!lim || STOP_KW.has(lim)) return 0; if (FRACA_KW.has(lim)) return 1;
  const prop = /^\p{Lu}/u.test(raw) && i > 0 && !/[.!?]$/.test(ws[i - 1].w), dig = /\d/.test(lim);
  if (destaqueNaFrase(ws, i, lim)) return 22;
  if (lim.length < 4 && !prop && !dig) return 0;
  let v = Math.min(lim.length, 10) + (BONUS_KW.has(lim) ? 6 : 0) + (dig ? 6 : 0) + (prop ? 9 : 0);
  if (/(ndo|ar|er|ir)$/.test(lim) && !prop && !BONUS_KW.has(lim)) v -= 5;
  return v;
}
/* ---------- recorte da pessoa (MediaPipe selfie_segmenter, roda no aparelho, ~250 KB de modelo) ---------- */
let segP = null, seg = null;
function segmentador() {
  return segP ||= (async () => {
    try {
      const base = new URL('celular/mp', import.meta.url).href;
      const { FilesetResolver, ImageSegmenter } = await import('./celular/mp/vision_bundle.mjs');
      let wasm = base; try { const r = await fetch(base + '/vision_wasm_internal.wasm', { method: 'HEAD' }); if (!r.ok) throw 0; } catch { wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'; }
      const fs = await FilesetResolver.forVisionTasks(wasm);
      const op = d => ({ baseOptions: { modelAssetPath: base + '/selfie_segmenter.tflite', delegate: d }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
      try { seg = await ImageSegmenter.createFromOptions(fs, op('GPU')); } catch { seg = await ImageSegmenter.createFromOptions(fs, op('CPU')); }
      return seg;
    } catch (e) { console.warn('recorte da pessoa', e); reg('recorte FALHOU: ' + (e?.message || e)); return null; }
  })();
}
/* ---------- olhos borrados (paciente sem autorização de imagem; Video Studio: eye_blur.py), no aparelho ---------- */
let rostoP = null, rosto = null;
function detectorRosto() {
  return rostoP ||= (async () => {
    try { const base = new URL('celular/mp', import.meta.url).href, { FilesetResolver, FaceLandmarker } = await import('./celular/mp/vision_bundle.mjs');
      let wasm = base; try { const r = await fetch(base + '/vision_wasm_internal.wasm', { method: 'HEAD' }); if (!r.ok) throw 0; } catch { wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'; }
      const fs = await FilesetResolver.forVisionTasks(wasm), op = d => ({ baseOptions: { modelAssetPath: base + '/face_landmarker.task', delegate: d }, runningMode: 'IMAGE', numFaces: 4 });
      try { rosto = await FaceLandmarker.createFromOptions(fs, op('GPU')); } catch { rosto = await FaceLandmarker.createFromOptions(fs, op('CPU')); }
      return rosto; } catch (e) { reg('olhos: detector FALHOU ' + (e?.message || e)); return null; } })();
}
const OLHO_E = [33, 133, 159, 145, 160, 144, 158, 153, 246, 7], OLHO_D = [263, 362, 386, 374, 387, 373, 385, 380, 466, 249];
const rIn = document.createElement('canvas'), rG = rIn.getContext('2d'), pix = document.createElement('canvas'), pixG = pix.getContext('2d');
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
const segIn = document.createElement('canvas'), segG = segIn.getContext('2d', { willReadFrequently: true });
const mascC = document.createElement('canvas'), mascG = mascC.getContext('2d');
const fgC = document.createElement('canvas'), fgG = fgC.getContext('2d');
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
// Encaixe por regra de composição (Caio 13/12/2026, C63): acha a pessoa (e os olhos, quando há rosto) no meio do take
// e ajusta zoom e posição para o foco cair no ponto da regra, sem faixa vazia e sem cortar a pessoa.
async function composicaoClipe(o, regra) {
  const m = M[o.media]; if (!m) return; status('Encaixando na regra…', false, 0);
  let v; try { v = await abrirVideo(m.url, m.nome); } catch { return status('Não consegui abrir o take.', true); }
  const fim = o.fim ?? (o.ini + (o.ate - o.de) * (o.vel || 1)); await seekV(v, o.ini + Math.max(0, fim - o.ini) / 2);
  const vw = v.videoWidth, vh = v.videoHeight; if (!vw) return status('Não consegui ler o quadro do take.', true);
  const k = 384 / Math.max(vw, vh), cw = Math.round(vw * k), ch = Math.round(vh * k), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; cv.getContext('2d').drawImage(v, 0, 0, cw, ch);
  if (!seg) await segmentador(); const mk = seg ? mascaraDe(cv, cw, ch, true) : null;
  let a = mk ? assuntoDaMascara(mk, true) : null;
  try { if (!rosto) await detectorRosto(); const f = rosto?.detect(cv).faceLandmarks?.[0];
    if (f) { const e = f[33], d = f[263]; a = { ...(a || { x0: 1, y0: 1, x1: 0, y1: 0 }), fx: (e.x + d.x) / 2, fy: (e.y + d.y) / 2, pessoa: true };
      const xs = f.map(p => p.x), ys = f.map(p => p.y); a.x0 = Math.min(a.x0, ...xs); a.x1 = Math.max(a.x1, ...xs); a.y0 = Math.min(a.y0, ...ys); a.y1 = Math.max(a.y1, ...ys); } } catch {}
  if (!a) return status('Não achei a pessoa nesse take para encaixar.', true);
  const r = encaixarRegra(regra, a, vw, vh, W, H, o.modo === 'preencher' ? o.zoom : 1, 4);
  o.modo = 'preencher'; o.rot = 0; o.zoom = r.zoom; o.x = (r.cx - W / 2) / W; o.y = (r.cy - H / 2) / H;
  st.compGuia = { regra, alvo: r.alvo, ate: Date.now() + 1800 }; setTimeout(pedirDesenho, 1850);
  status('Encaixado: ' + (REGRAS_COMP.find(x => x[0] === regra)?.[1] || regra)); reg('composição ' + regra + ' zoom ' + r.zoom.toFixed(2));
  commit(); atualizarPainel(); pedirDesenho();
}
function corDePele(r, g, b) { return r > 95 && g > 40 && b > 20 && r > g && r > b && r - Math.min(g, b) > 15 && Math.abs(r - g) > 15; }
// Cada medição usa a área ocupada pelo texto. O pior quadro importa quando a mão
// atravessa a faixa por um instante. Um só encaixe por take evita texto saltando.
// Limites de composição em 9:16, estimados nos três prints do Caio (Story, feed e Reels).
// O recorte central do feed desloca o cabeçalho. A coluna de ações só ocupa a parte inferior.
function faixaInstagram(y,meiaAltura=0){
  return {esq:.09,dir:y+meiaAltura>=.54?.82:.91,topo:.145,base:.82};
}
const ALTURAS_STORY = [.21, .23, .28, .34, .45, .57, .63, .70, .76];
function medirFaixasStory(d, w, h, anterior, alfa) {
  const resultado = {};
  for (const y of ALTURAS_STORY) {
    let pele=0, luz=0, claro=0, bordas=0, movimento=0, pessoa=0, n=0;
    let centro=0, tomCentro=0, gesto=0, corPessoa=0;
    const meia = y < .34 ? .054 : .043;
    for (let j=Math.round((y-meia)*h); j<Math.round((y+meia)*h); j++) {
      for (let x=Math.round(w*.10); x<w*.90; x++) {
        const i=(j*w+x)*4, r=d[i], g=d[i+1], b=d[i+2];
        const l=(.2126*r+.7152*g+.0722*b)/255;
        const cutis=corDePele(r,g,b), opacidade=alfa?alfa[i+3]/255:1;
        luz+=l; claro+=l>.78; pele+=cutis;
        corPessoa+=cutis*opacidade;
        if(x>=w*.36&&x<w*.64){centro++;tomCentro+=l;gesto+=cutis*opacidade}
        bordas+=Math.abs(g-d[i-3])+Math.abs(g-d[i-w*4+1])>57;
        if (anterior) movimento+=Math.abs(g-anterior[i+1])>32;
        if (alfa) pessoa+=alfa[i+3]/255;
        n++;
      }
    }
    resultado[y]={tomCentro:tomCentro/centro,gesto:gesto/centro,corPessoa:corPessoa/n,pele:pele/n,luz:luz/n,claro:claro/n,bordas:bordas/n,movimento:movimento/n,pessoa:pessoa/n};
  }
  return resultado;
}
function encaixeStory(amostras, yManual) {
  if (!amostras.length) return {legY:yManual??.70,legSombra:true,kwY:.23,kwCena:.21};
  const R={};
  for(const y of ALTURAS_STORY) {
    const ys=amostras.map(a=>a[y]), pico=k=>Math.max(...ys.map(a=>a[k]));
    const media=k=>ys.reduce((n,a)=>n+a[k],0)/ys.length;
    const pele=pico('pele'), pessoa=pico('pessoa'), claro=pico('claro');
    const ruido=.42*media('luz')+.48*claro+1.2*media('bordas')+.65*pico('movimento');
    const corPessoa=pico('corPessoa');
    R[y]={frente:ruido+4.5*pele, fundo:ruido+1.8*pessoa+2*corPessoa, pele,pessoa,corPessoa,
      sombra:pico('luz')>.63||claro>.20||media('bordas')>.15||pele>.1};
  }
  function melhor(opcoes, custo) {
    return opcoes.reduce((a,b)=>custo(b)<custo(a)?b:a);
  }
  const legY=yManual ?? melhor([.70,.63,.76,.57,.34],y=>R[y].frente+2*Math.abs(y-.7)+
    (amostras.some(a=>a.pose?.slice(0,11).some(p=>p&&Math.abs(p.y-y)<.082))?10:0));
  const livres=opcoes=>opcoes.filter(y=>Math.abs(y-legY)>.125);
  const riscoRosto=y=>amostras.some(a=>a.pose?.slice(0,11).some(p=>p&&p.x>.04&&p.x<.96&&Math.abs(p.y-y)<.097))?10:0;
  const kwY=melhor(livres([.23,.28,.34,.45,.57]),y=>R[y].frente+Math.abs(y-.23)*.8+riscoRosto(y));
  const topo=livres([.21,.23,.28,.34]);
  const kwCena=topo.length?melhor(topo,y=>R[y].fundo+Math.abs(y-.21)*1.3+riscoRosto(y)):null;
  // Se a silhueta engolir o título, só usar um plano frontal onde o gesto fica livre.
  return {legY,legSombra:R[legY]?.sombra??true,kwY,kwCena,
    kwTopoOcupado:kwCena===null||R[kwCena].pessoa>.48||R[kwCena].corPessoa>.24,
    kwFrenteOcupada:R[kwY].pele>.24};
}
// Pontos efêmeros, processados no aparelho. Só o modelo é baixado.
async function posturaStory(){
  const url='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
  try {
    const cache=await globalThis.caches?.open('ms-postura-1').catch(()=>null);
    let r=await cache?.match(url);
    if(!r){
      const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),9000);
      try{
        const resp=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
        if(!resp.ok)return null;
        const bin=await resp.arrayBuffer();
        if(bin.byteLength!==5777746)return null;
        r=new Response(bin);await cache?.put(url,r.clone()).catch(()=>{});
      } finally {clearTimeout(timer)}
    }
    const {FilesetResolver,PoseLandmarker}=await import('./celular/mp/vision_bundle.mjs');
    const fs=await FilesetResolver.forVisionTasks(new URL('celular/mp',import.meta.url).href);
    return await PoseLandmarker.createFromOptions(fs,{baseOptions:{modelAssetBuffer:new Uint8Array(await r.arrayBuffer()),delegate:'CPU'},runningMode:'IMAGE',numPoses:1});
  }catch {reg('Story: usando faixas sem pontos do corpo');return null}
}
async function analisarClipe(c, usarMascara, postura, broll=false) {
  const m=M[c.media], amostras=[];
  if (!m?.url) return amostras;
  const w=144,h=256, cv=document.createElement('canvas'), mask=document.createElement('canvas');
  cv.width=mask.width=w; cv.height=mask.height=h;
  const g=cv.getContext('2d',{willReadFrequently:true}), mg=mask.getContext('2d',{willReadFrequently:true});
  let v,anterior;
  try {
    v=await abrirVideo(m.url,m.nome);
    const vw=v.videoWidth,vh=v.videoHeight;
    if(!vw||!vh) return amostras;
    const s=(c.modo==='ajustar'?Math.min:Math.max)(w/vw,h/vh)*(c.zoom||1);
    const n=broll==='busca'?Math.min(22,Math.max(6,Math.ceil(durC(c)*5))):broll?Math.min(40,Math.max(6,Math.ceil(durC(c)*7))):postura?Math.min(36,Math.max(3,Math.ceil((c.fim-c.ini)*3))):c.fim-c.ini<1?2:c.fim-c.ini<6?5:7;
    for(let j=0;j<n&&!cancelar;j++) {
      await seekV(v,c.ini+(c.fim-c.ini)*(j+.5)/n);
      g.fillStyle='#000'; g.fillRect(0,0,w,h); g.save();
      g.translate((.5+(c.x||0))*w,(.5+(c.y||0))*h);
      g.rotate((c.rot||0)*Math.PI/180);
      g.drawImage(v,-vw*s/2,-vh*s/2,vw*s,vh*s); g.restore();
      const d=g.getImageData(0,0,w,h).data;
      const mk=usarMascara && mascaraDe(cv,w,h,true);
      if(mk) {mg.clearRect(0,0,w,h);mg.drawImage(mk,0,0,w,h);}
      const alfa=mk?mg.getImageData(0,0,w,h).data:null;
      const leitura=medirFaixasStory(d,w,h,anterior,alfa);
      amostras.push(leitura);
      if(broll){
        leitura.lum=ALTURAS_STORY.reduce((s,y)=>s+leitura[y].luz,0)/ALTURAS_STORY.length;
        leitura.agitacao=ALTURAS_STORY.reduce((s,y)=>s+leitura[y].movimento,0)/ALTURAS_STORY.length;
        if(broll!=='busca')leitura.mapa=BR.mapa(d,w,h,alfa);
        leitura.obj=BR.objeto(d,w,h,alfa)?.box;
        leitura.superficie=BR.superficie(d,w,h,alfa)?.y;
        if(postura&&broll!=='busca')leitura.fundo=BR.movimentoFundo(anterior,d,w,h,alfa,leitura.obj);
        if(usarMascara&&rosto)try{
          leitura.pose=rosto.detect(cv).faceLandmarks.flatMap(ps=>[ps[10],ps[33],ps[263],ps[1],ps[152]]);
        }catch{}
      }
      if(broll&&postura){
        const candidato=leitura.pose?.length||leitura[.45].pessoa>.12||
          (leitura[.28].pele>.04&&leitura[.57].pele>.018);
        if(candidato&&!postura.tentou&&!cancelar){
          postura.tentou=true;postura.modelo=await posturaStory();
        }
        if(postura.modelo)try{
          const ps=postura.modelo.detect(cv).landmarks[0];
          if(ps){
            const pontos=ps.slice(0,23).map(p=>(p.visibility??1)>.45?{x:p.x,y:p.y}:null);
            leitura.gesto=BR.lerGesto(pontos);
            if(broll!=='busca')leitura.ativa=BR.lerMaoAtiva(pontos);
            if(!leitura.pose?.length&&(leitura.gesto||leitura.ativa?.some(Boolean)))leitura.pose=pontos.slice(0,11).filter(Boolean);
          }
        }catch{}
      }else if(postura)try{
        const ps=postura.detect(cv).landmarks[0];
        if(ps)amostras.at(-1).pose=ps.slice(0,23).map((p,i)=>(p.visibility??1)>.45?{x:p.x,y:p.y}:null);
      }catch{}
      anterior=d;
    }
  } catch {reg('Story: leitura parcial do enquadramento');}
  finally {if(v){v.remove();v.removeAttribute('src');v.load();}}
  return amostras;
}
async function posicionarStory() {
  const cena=P.story?.kwEstilo==='cena' && P.story.kwMax!==0 && P.palavras.length>0;
  let usarMascara=false;
  if (cena && ls('ms-video-sem-recorte')!=='1') {
    if(storyRodando) diario('analisar o recorte da pessoa');
    usarMascara=!!(seg||await segmentador());
  }
  const postura=usarMascara&&!cancelar&&P.clipes.some(c=>!ehAD(c))?await posturaStory():null;
  try{for (const c of P.clipes) {
    if(cancelar) break;
    const dados=await analisarClipe(c,usarMascara,ehAD(c)?null:postura);
    if(postura)reg("story: postura em "+dados.filter(a=>a.pose).length+" de "+dados.length+" amostras");    Object.assign(c,encaixeStory(dados,P.leg.yManual?P.leg.y:null));
    c.kwMascara=usarMascara&&dados.some(a=>ALTURAS_STORY.some(y=>a[y].pessoa>.03));
    leiturasStory.set(c,{dados,mascara:c.kwMascara});
    if(cena&&!usarMascara)c.kwTopoOcupado=true;
  }}finally{postura?.close()}
}
// A fala define candidatos; o espaço no quadro pode vetar até o de maior peso.
// Sem reescrever a transcrição. As expressões nunca atravessam cortes ou pausas.
const termosStory = new Map();
function registrarTermos(peso, lista) {
  for (const termo of lista.split('|')) termosStory.set(termo,peso);
}
registrarTermos(9,'light touch|neon|bar hd|barra hd|body hd|co2|laser de co2|laser fracionado|ultraformer');
registrarTermos(8,'qualidade da pele|textura da pele|tempo de recuperacao|expressao facial|producao de colageno|estimulo de colageno|acido hialuronico|toxina botulinica|luz natural|luz lateral|sao paulo|rio de janeiro');
registrarTermos(7,'textura|colageno|cicatrizes|poros|flacidez|naturalidade|exagerado|exagerada|profundidade|cicatrizacao|recuperacao|proporcao|epiderme|derme|olheiras|laser|melasma|bioestimulador|contraste|contorno|firmeza|assimetria');
registrarTermos(5,'volume|sombra|movimento|expressao|sorriso|pele|resultado|diferenca|avaliacao|detalhe|casamento|sexta|viagem|vitoria|reflexo');
const motivosStory={
 corpoCrescer:'tamanho|crescer|cresce|crescendo|aumentar|aumenta|aumento|aumentando|maior',
 corpoReduzir:'encolher|encolhe|encolhendo|diminuir|diminui|diminuindo|reduzir|reduz|menor',
 corpoAlargar:'alargar|alarga|largura|mais largo|mais larga|alargando',
 corpoAlongar:'esticar|estica|esticando|estiramento|comprimento|alongar|alonga|alongamento',
 corpoEspessar:'espessura|grossura|engordar|engorda|engordando|espessar|mais grosso|mais grossa',
 corpoCurvar:'entortar|entorta|curvar|curva|curvatura|entortando',
 corpoFeixe:'feixe de luz|feixes de luz|raio de luz|raios de luz',
 corpoSombra:'sombra|sombras|penumbra|escurecer|escurece',
 corpoRasgar:'rasgar|rasga|rasgando|rasgo',
 corpoFurar:'furar|fura|furando|perfurar|perfura|perfuracao',
 lampada:'iluminar|ilumina|iluminacao|brilho|acender|acende|luminosidade'
};
const efeitosStory=new Map();
for(const [anim,lista] of Object.entries(motivosStory)){
  registrarTermos(9,lista);
  for(const t of lista.split('|'))efeitosStory.set(t,anim);
}
function ideiaStory(termo){
  if(['luz','luz natural','luz lateral'].includes(termo))return 'lampada';
  if(/^exagerad[oa]$/.test(termo))return 'inflar';
  if(['light touch','bar hd','body hd','barra hd','neon'].includes(termo))return 'parede';
  return efeitosStory.get(termo)||'neutro';
}
// O sentido é da oração. Ligar a ação ao conceito pronunciado sem gerar texto novo.
const alvosStory=new Set(('volume|luz|sombra|sombras|brilho|textura|profundidade|poros|linhas|marcas|espessura|largura|comprimento|contorno|movimento|contraste|firmeza|flacidez|cicatrizes|olheiras|proporcao|expressao|pele|curvatura|tamanho|qualidade da pele|textura da pele|expressao facial|luz natural|luz lateral|tempo de recuperacao|producao de colageno').split('|'));
function relacaoStory(frase,i,n,termo){
  if(!alvosStory.has(termo))return;
  const verbos=/^(cresce(r|ndo)?|aument(a|ar|ando)|encolh(e|er|endo)|diminu(i|ir|indo)|reduz(ir)?|alarg(a|ar|ando)|estic(a|ar|ando)|along(a|ar)|espessar|engord(a|ar|ando)|entort(a|ar|ando)|curvar|rasg(a|ar|ando)|fur(a|ar|ando)|perfur(a|ar)|ilumin(a|ar)|acend(e|er))$/;
  // Só conectores curtos, na mesma oração. Negação, vírgula ou outro objeto desfazem a ligação.
  for(const passo of [-1,1]){
    for(let j=passo<0?i-1:i+n;j>=0&&j<frase.length&&Math.abs(j-(passo<0?i:i+n-1))<=5;j+=passo){
      const v=frase[j];
      if(/[,.:;!?]$/.test(frase[passo<0?j:j-1].w)||duvidaFala(v))break;
      if(verbos.test(v.k)&&efeitosStory.has(v.k)){
        if(passo>0&&/^(a|o|as|os|um|uma)$/.test(frase[j+1]?.k))break;
        return {acao:v.k,efeito:efeitosStory.get(v.k),indice:j};
      }
      if(!/^(o|a|os|as|um|uma|pouco|essa|esse|esta|este|seu|sua|de|da|do|vai|pode|mais|muito|bem|levemente)$/.test(v.k))break;
    }
  }
}
const limparTermo = w=>String(w).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'');
function candidatosStory(ws, planos) {
  const lista=[], ocorrencias=new Map();
  for(const w of ws){
    const k=limparTermo(w.w);
    if(!duvidaFala(w)&&k.length>=5)ocorrencias.set(k,(ocorrencias.get(k)||0)+1);
  }
  let perguntaAte=-Infinity;
  for(const {c,ini,d,ov=0} of planos) {
    if(ehAD(c)||c.respiro){perguntaAte=-Infinity;continue}
    const fim=ini+d-ov;
    const fala=ws.filter(w=>w.de>=ini&&w.de<fim).map(w=>({...w,k:limparTermo(w.w)}));
    for(let a=0,b;a<fala.length;a=b) {
      b=a+1;
      while(b<fala.length&&!/[.!?…;]["”»)]*$/.test(fala[b-1].w)&&fala[b].de-fala[b-1].ate<=.7) b++;
      const frase=fala.slice(a,b), chaves=frase.map(w=>w.k);
      const ligacoes=new Map(), ligados=new Set();
      for(let j=0;j<frase.length;j++){
        for(let m=Math.min(frase.length-j,4);m>=1;m--){
          const termo=chaves.slice(j,j+m).join(' ');
          if(!alvosStory.has(termo)||frase.slice(j,j+m-1).some(p=>/[,;:]$/.test(p.w)))continue;
          const rel=relacaoStory(frase,j,m,termo);
          if(rel&&!ligados.has(rel.indice)){
            ligados.add(rel.indice);ligacoes.set(j,{...rel,m,termo});
          }
          j+=m-1;break;
        }
      }
      const pergunta=/\?["”»)]*$/.test(frase.at(-1).w);
      const resposta=!pergunta&&frase[0].de-perguntaAte<1.8;
      perguntaAte=pergunta?frase.at(-1).ate:-Infinity;
      let negado=false, contraste=false;
      for(let i=0;i<frase.length;i++){
        const w=frase[i], k=w.k;
        if(['mas','porem','sim'].includes(k)|| (i&&/[,;]$/.test(frase[i-1].w)&&k==='e'&&/^é$/i.test(w.w))){
          contraste=negado||k!=='e';negado=false;
        }
        if(['nao','nunca','nem','sem','jamais','evitar','evite'].includes(k)){negado=true;continue}
        if(negado&&/^(quero|prefiro|busco|preservar|manter|melhorar|recuperar)$/.test(k)&&/[,]$/.test(frase[i-1]?.w)&&!['nao','nem','nunca'].includes(chaves[i-1])){negado=false;contraste=true}
        if(!k||negado||ligados.has(i))continue;
        const rel=ligacoes.get(i);
        let n=Math.min(4,frase.length-i),termo;
        for(;n;n--){
          termo=chaves.slice(i,i+n).join(' ');
          if(termosStory.has(termo)&&!frase.slice(i,i+n-1).some(p=>/[,;:]$/.test(p.w)))break;
        }
        if(rel){n=rel.m;termo=rel.termo}
        const perto=chaves.slice(Math.max(0,i-5),i+6).join(' ');
        const relacionado=Object.hasOwn(CONTEXTO_KW,k)&&CONTEXTO_KW[k].test(perto);
        if(/^(maior|menor|aumentar|aumento|crescer|reduzir|diminuir|tamanho|comprimento)$/.test(k)&&
           /\b(preco|custo|valor|desconto|prazo|fila|agenda|horario|duvida|medo|erro|parte|idade|conta|atraso)\b/.test(perto))continue;
        if(k==='luz'&&/\b(conta|pagamento|pagar|cortaram)\b/.test(perto))continue;
        const virada=resposta||(k==='casamento'&&/\b(meu|minha|casar)\b/.test(perto));
        // Também reconhecer conceitos fora do vocabulário quando a fala os define e repete.
        const definido=/\b(segredo|foco|objetivo|diferenca|chama) (e |o |a ){0,2}$/.test(chaves.slice(0,i).join(' ')+' ');
        if(!n){
          if(k!=='luz'&&!relacionado&&!(definido&&ocorrencias.get(k)>=2&&!FRACA_KW.has(k)&&!/^\p{Lu}/u.test(w.w)&&!/[0-9]/.test(k))) continue;
          n=1;termo=k;
        }
        const parte=frase.slice(i,i+n), ultimo=parte.at(-1);
        if(!/[,;:]$/.test(ultimo.w)&&/^(nao|nunca|jamais)$/.test(chaves[i+n])){i+=n-1;continue}
        // Não ampliar uma palavra que o próprio reconhecedor marcou para conferir.
        if(parte.some(duvidaFala)){i+=n-1;continue}
        const texto=parte.map(p=>p.w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'')).join(' ');
        const foco=/\b(para|pra|quero|busco|preservar|manter|melhorar|recuperar|devolver|valorizar|mostrar)\b/.test(chaves.slice(Math.max(0,i-3),i).join(' '));
        const funcao=pergunta?'pergunta':virada?'resposta':contraste?'contraste':foco||definido?'objetivo':'apoio';
        const peso=(rel?9:0)+(foco?2:0)+(termosStory.get(termo)??(termo==='luz'&&!relacionado?9:7))+(relacionado?4:0)+(virada?9:0)+(contraste?5:0)+(definido?3:0)-(pergunta?2:0);
        const limite=Math.min(fim,fala[b]?.de??fim);
        const acao=rel?frase[rel.indice]:null;
        const de=Math.max(ini,frase[0].de-.18,Math.min(w.de-.08,Math.max(w.de-.48,limite-1.25)));
        const ritmo=pergunta?-.20:virada||contraste?.31:0;
        const ate=Math.min(limite,Math.max(ultimo.ate+.65,(acao?.ate??0)+.44,de+Math.min(2.6,1.46+ritmo+texto.length*.05)));
        if(ate-de>=Math.min(1.38,.62+.016*texto.length)-.001&&ultimo.ate<=fim+.15)
          lista.push({c,ini,d,de,ate,texto,termo,peso,pergunta,relacionado,virada,funcao,efeito:rel?.efeito,acao:rel?.acao,instante:acao?.de});
        i+=n-1;
      }
    }
  }
  return lista.sort((a,b)=>b.peso-a.peso||a.de-b.de);
}
// Reaproveita as medições, sem guardar imagens nem chamar o segmentador outra vez.
const leiturasStory=new WeakMap();
// A faixa precisa caber durante o gesto, não só no instante mais aberto.
function vaoStory(amostras,y){
  let esq=.09,dir=.91,n=0,gestos=0;
  for(const a of amostras){
    const p=a.pose;
    if(!p||!p[11]||!p[12])continue;
    const [l,r]=[11,12].sort((i,j)=>p[i].x-p[j].x);
    const meio=(p[l].x+p[r].x)/2,larg=p[r].x-p[l].x;
    if(larg<.14||y<Math.max(p[l].y,p[r].y)+.009||y>Math.min(p[l].y,p[r].y)+.35)return null;
    n++;esq=Math.max(esq,meio-larg*.49);dir=Math.min(dir,meio+larg*.49);
    for(const i of [l,r]){
      for(const [u,v] of [[i,i+2],[i+2,i+4],[i+4,i+6],[i+4,i+8],[i+4,i+10]]){
        const a=p[u],b=p[v];if(!a||!b)continue;
        if(Math.min(a.y,b.y)>y+.058||Math.max(a.y,b.y)<y-.058)continue;
        const q=Math.min(1,Math.max(0,(y-a.y)/(b.y-a.y||.001)));
        const x=a.x+(b.x-a.x)*q;
        if(u>=15)gestos++;
        const margem=u>=15?.056:.037;
        if(i===l)esq=Math.max(esq,x+margem);
        else dir=Math.min(dir,x-margem);
      }
    }
  }
  if(!n)return;
  return dir-esq<.18?null:{x:(dir+esq)/2,larg:dir-esq,gestos};
}
function lugarStory(trecho,mapa,legY,mascara,letras,preferencia){
  const livre=y=>Math.abs(y-legY)>.125;
  const max=(y,k)=>Math.max(0,...trecho.map(a=>a[y]?.[k]??0));
  const costas=mascara&&!mapa.kwTopoOcupado;
  const y=Math.max(.21,mapa.kwCena??.21);
  const rosto=h=>trecho.some(a=>a.pose?.slice(0,11).some(p=>p&&Math.abs(p.y-h)<.097&&p.x>.04&&p.x<.96));
  const op=[];
  if(costas&&livre(y)&&!rosto(y)&&max(y,'pessoa')<=(letras<6?.09:.21))
    op.push({plano:'fundo',atras:true,x:.5,y,nota:3-max(y,'movimento')});
  if(mascara&&trecho.length)for(const h of [.57,.45]){
    if(!livre(h)||rosto(h)||max(h,'gesto')>=.30||max(h,'pele')>=.25||max(h,'pessoa')<=.23||
       max(h,'movimento')>=.55||max(h,'claro')>=.36||max(h,'luz')>=.69)continue;
    const vao=vaoStory(trecho,h);
    if(vao===null)continue;
    const larg=vao?.larg??.42;
    if(larg<Math.max(.185,letras*.045))continue;
    const nota=(vao?.gestos?4.9:3.45)+(h===.57?.18:0)-max(h,'movimento')*.45;
    op.push({plano:'torax',atras:false,x:vao?.x??.5,y:h,larg,nota});
  }
  const frente=mapa.kwY??.23;
  const abertura=frente>=.45?vaoStory(trecho,frente):undefined;
  if(livre(frente)&&!rosto(frente)&&!mapa.kwFrenteOcupada&&abertura!==null&&
      (!abertura||abertura.larg>=Math.max(.18,letras*.029)))
    op.push({plano:'livre',atras:false,x:abertura?.x??.5,y:frente,larg:abertura?.larg,nota:1});
  const nota=o=>o.nota+(preferencia===o.plano?6:0);
  return op.sort((a,b)=>nota(b)-nota(a))[0];
}
function preferenciasStory(){
  try{return JSON.parse(localStorage.getItem('ms-direcao-1')||'{}')||{}}catch{return {}}
}
function comporDestaque(f,est,pico) {
  const {c,ini,d,de,ate,termo,texto,peso,pergunta}=f;
  const leitura=leiturasStory.get(c),dados=leitura?.dados||[];
  const trecho=dados.filter((_,i)=>ini+i*d/dados.length<ate&&ini+(i+1)*d/dados.length>de);
  const mapa=trecho.length?encaixeStory(trecho,c.legY):c;
  const cena=est===KW.cena, mascara=!!(leitura?.mascara??c.kwMascara);
  const maior=cena&&pico&&!pergunta&&peso>=9;
  const motivo=f.efeito||ideiaStory(termo);
  const pref=maior?preferenciasStory()[motivo]:null;
  const lugar=lugarStory(trecho,mapa,c.legY??.70,cena&&mascara,texto.length,pref?.plano);
  if(!lugar)return null;
  const {atras,x,y,plano}=lugar;
  const max=k=>Math.max(0,...trecho.map(a=>a[y]?.[k]??0));
  const proposto=typeof pref?.anim==='string'?pref.anim:motivo;
  let anim=pergunta?'surgir':'aproximar',tam=cena?(maior?184:120):est.tam;
  if(maior&&ate-de>=.84){
    if(proposto==='lampada'&&mascara){anim='lampada';tam=205}
    else if(proposto==='parede'&&atras&&max('claro')<.32){anim='parede';tam=138}
    else if(proposto==='inflar'&&ate-de>=1.7)anim='inflar';
    else if(proposto.startsWith('corpo')||['aproximar','surgir','nenhuma'].includes(proposto))anim=proposto;
  }
  // Conservar o centro escolhido pela postura. Reservar a excursão do efeito nos extremos.
  const faixa=faixaInstagram(y,.09);
  const extra=anim==='corpoRasgar'?.21:anim==='corpoSombra'?.15:anim.startsWith('corpo')?.055:0;
  const limite=Math.min(lugar.larg??est.larg,est.larg,2*Math.min(x-faixa.esq,faixa.dir-x));
  tam=Math.min(tam,Math.floor(1920*Math.min(y-faixa.topo,faixa.base-y)/(anim==='corpoCurvar'?.89:.65)));
  const larg=limite-2*extra*tam/1080;
  if(larg<.13||tam<55||larg*1080<texto.length*19)return null;
  if(plano==='torax')tam=Math.min(tam,Math.floor(1080*larg/(.408*texto.length)));
  return {kw:true,atras,texto,fonte:anim==='parede'?1:est.fonte,tam,cor:'#ffffff',cor2:'#000000',
    estilo:est.estilo,alinh:'center',caixaAlta:anim==='parede'?false:est.caixaAlta,caber:true,larg,
    x,y,sombraPlano:'fundo',rot:0,anim,fundoClaro:max('tomCentro')>.44,potencia:.54,saida:'sumir',de,ate,
    direcao:{motivo,plano,funcao:f.funcao,pico:maior,acao:f.acao,
      atraso:f.acao?Math.max(0,Math.min(ate-de-.68,f.instante-de)):0}};
}
function painelDirecao(o){
  if(!o.direcao)return '';
  const {motivo,funcao}=o.direcao;
  const nome=ANIM_IN.find(([a])=>a===motivo)?.[1]||'Neutro';
  const lembrada=preferenciasStory()[motivo];
  const gravavel=['aproximar','surgir','nenhuma','parede','lampada','inflar',...efeitosDePalavra().map(([a])=>a)].includes(o.anim);
  return '<h4>Direção · '+esc(nome)+'</h4><p class="nota">'+esc(funcao)+' · '+(o.atras?'atrás da pessoa':o.y>=.4?'à frente do tórax':'à frente')+
    (o.direcao.acao?' · '+esc(o.direcao.acao)+' → '+esc(o.texto):'')+
    '. Guardar aplica este movimento e a preferência de plano a outros destaques deste tipo quando houver espaço.</p><div class="row2">'+
    (gravavel?'<button data-b="guardarDirecao">Guardar direção</button>':'')+
    (lembrada?'<button data-b="esquecerDirecao">Esquecer direção</button>':'')+'</div>';
}
function guardarDirecao(o,apagar){
  if(!o?.direcao)return;
  const pref=preferenciasStory(),k=o.direcao.motivo;
  if(apagar)delete pref[k];
  else pref[k]={anim:o.anim,plano:o.atras?'fundo':o.y>=.40?'torax':'livre'};
  try{localStorage.setItem('ms-direcao-1',JSON.stringify(pref));status(apagar?'Preferência removida.':'Direção guardada neste aparelho.')}
  catch{status('Sem espaço para guardar a direção.',true)}
  atualizarPainel();
}
function fixarDestaque(tx) {
  if(tx?.kw){delete tx.kw;tx.manual=true}
}
function aplicarPalavrasChave() {
  P.textos=P.textos.filter(t=>!t.kw||t.manual);
  const est=KW[P.story?.kwEstilo]||KW.letreiro, auto=!(P.story?.kwMax>=0);
  const maxN=auto?Math.ceil(total()/(est===KW.cena?8:5)):P.story.kwMax;
  if(!maxN||!P.palavras.length)return 0;
  const escolhas=[], usados=new Set();
  for(const f of candidatosStory(P.palavras,layout())) {
    if(escolhas.length>=maxN)break;
    if((auto&&f.peso<7)||usados.has(f.termo))continue;
    if(auto&&(P.camadas||[]).some(l=>l.de<f.ate&&l.ate>f.de))continue;
    if(P.textos.some(x=>x.de<f.ate&&x.ate>f.de))continue;
    if(escolhas.some(t=>t.de<f.ate+.3&&t.ate>f.de-.3||Math.abs(t.de-f.de)<(auto?3.6:1.5)))continue;
    const tx=comporDestaque(f,est,!escolhas.length);
    if(!tx)continue;
    usados.add(f.termo);escolhas.push(tx);
  }
  for(const tx of escolhas.sort((a,b)=>a.de-b.de))P.textos.push({...tx,id:novoId('t')});
  return escolhas.length;
}
const diario = e => { reg(e ? 'etapa: ' + e : 'story terminou'); try { e ? localStorage.setItem('ms-video-etapa', JSON.stringify({ e, t: Date.now() })) : localStorage.removeItem('ms-video-etapa'); } catch {} };
let storyRodando = false;
async function modoStory({ retomar = false } = {}) {
  if (!P.clipes.length) { st.storyPendente = true; inserirEm = null; return $('arqMais').click(); }
  if (storyRodando || legRodando) return; cancelar = false; storyRodando = true; st.storyPendente = false; parar();
  let etapa = 'preparar', ok = false, n = 0;
  const passo = (e, txt, p) => { etapa = e; diario(e); progresso('Modo story', txt, p); };
  try {
    P.story = P.story || { kwEstilo: 'cena', kwMax: -1 };
    if (P.formato !== '9:16') mudarFormato('9:16');
    P.leg = { ...P.leg, estilo: 'padrao', fonte: F_LEG, tam: 56, y: P.leg?.yManual ? P.leg.y : .70, caixaAlta: false, yManual: !!P.leg?.yManual };
    passo('ler o som do vídeo', 'Lendo o som do vídeo…', .03); await prepararAudio();
    if (cancelar) return;
    ls('ms-video-retomar', projAtual);
    if (retomar && P.palavras.length) ok = true; // a legenda já estava guardada: segue do posicionamento
    else { passo('ouvir a fala e escrever a legenda', 'Escrevendo a legenda…', .1); ok = await gerarLegendas({ silencioso: true }); }
    if (ok) { commit(); salvarEmFundo(); // a legenda fica guardada antes do posicionamento
      passo('posicionar textos', 'Conferindo luz e espaço para a legenda…', .9);
      await posicionarStory();
      if (cancelar) { ok=false; return; }
      etapa = 'escolher as palavras-chave';
      n = aplicarPalavrasChave();
      reg('story: ' + P.palavras.length + ' palavras, ' + n + ' destaques');
    }
  } catch (e) { console.error(e); reg('story FALHOU ao ' + etapa + ': ' + (e?.message || e)); progresso(); await aviso('O story parou', 'Parou ao ' + etapa + '.\nDetalhe: ' + (e?.message || e)); }
  finally { storyRodando = false; ls('ms-video-retomar', null); diario(null); progresso(); commit(); atualizarTudo(); irPara(0); salvarAgora().catch(() => {}); }
  if (ok) { revisar(); const c0 = P.clipes[0], m0 = c0 && M[c0.media], fora = m0 && m0.vw && Math.abs(m0.vw / m0.vh - 9 / 16) > .03 && c0.modo === 'preencher';
    avisarNaoGuardou();
    resumoStory();
    if (fora) status(P.palavras.length + ' palavras na legenda' + (n ? ' e ' + n + (n > 1 ? ' palavras-chave.' : ' palavra-chave.') : '.') + txtLimpeza(ultimaLimpeza) + (fora ? ' O vídeo não é 9:16: preenchi a tela cortando as bordas (Enquadrar > Vídeo inteiro mostra tudo).' : ''), false, 7000); }
}

/* ================= áudio (o mesmo grafo toca a prévia e gera o arquivo) ================= */
function agendarAudio(ac, tIni, quando, saida, { semMusica = false } = {}) {
  const fontes = [], vozAuto = P.padrao?.voz?.auto !== false;
  let saidaVoz = saida; if (vozAuto) { const cp = ac.createDynamicsCompressor(); cp.threshold.value = -3; cp.knee.value = 0; cp.ratio.value = 20; cp.attack.value = .003; cp.release.value = .1; cp.connect(saida); saidaVoz = cp; }   // limitador: o ganho não estoura
  // Música e efeitos seguem direto para a saída. A detecção de pausas usa o sinal original.
  if(!semMusica && P.padrao?.voz?.suave) saidaVoz=PD.vozSuave(ac,saidaVoz);
  for (const l of layout()) {
    const c = l.c, m = M[c.media], b = m && m.buf; if (!b || c.vol <= 0) continue;
    const fimL = l.ini + l.d; if (fimL <= tIni) continue;
    const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = c.vel;
    const g = ac.createGain(), gv = ac.createGain(); gv.gain.value = vozAuto ? PD.ganhoVoz(b) : 1; s.connect(gv); gv.connect(g); g.connect(saidaVoz);
    const atraso = Math.max(0, l.ini - tIni), off = c.ini + Math.max(0, tIni - l.ini) * c.vel, durSrc = Math.max(0.01, c.fim - off);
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
  if (!faltam.length) return; status('Preparando o som…', false, 0);
  for (const id of faltam) await bufDe(M[id]); status('');
}

/* ================= reprodução ================= */
let AC = null, fontesAtivas = [], relogio = null, raf = 0;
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
  sessaoDeSom();
  const acOk = await garantirAC(); st.somPeloVideo = !acOk; if (!acOk) reg('play: AudioContext não voltou (' + (AC && AC.state) + '), som pelo próprio vídeo');
  st.tocando = true; botaoPlay(); ultimaMascara = null;
  await prepararAudio(); if (!st.tocando) return;
  { const t0p = performance.now(), ls = [...camadas(st.t).filter(l => !ehAD(l.c)), ...brollsEm(st.t)];
    await Promise.race([Promise.all(ls.map(l => tocavel(videoDe(l.c), l.local))), new Promise(r => setTimeout(r, 3000))]);
    if (!st.tocando) return; sincronizarVideos.rebuscas = 0; const esp = performance.now() - t0p; if (esp > 300) reg('play: esperou ' + Math.round(esp) + ' ms o vídeo ficar pronto'); }
  reg('play · AudioContext ' + AC.state + ' · audioSession ' + (navigator.audioSession ? navigator.audioSession.type : 'não tem') + ' · som dos takes: ' + P.clipes.slice(0, 3).map(c => M[c.media]?.buf ? 'ok' : 'pelo vídeo').join(','));
  const quando = AC.currentTime + 0.08;
  fontesAtivas = st.somPeloVideo ? [] : agendarAudio(AC, st.t, quando, AC.destination);
  relogio = st.somPeloVideo ? { perf: performance.now(), t: st.t } : { ac: quando, t: st.t, ultAc: AC.currentTime, ultPerf: performance.now() };
  ajustarTela(previaAlta ? 1 : 1 / 3);
  let proximo = 0;
  const passo = agoraMs => {
    if (!st.tocando) return;
    // Mantém o relógio do áudio. Pula desenhos atrasados sem acumular trabalho.
    const intervalo = 1000 / (previaAlta ? 60 : 20);
    if (agoraMs + 1 < proximo) { raf = requestAnimationFrame(passo); return; }
    proximo = (proximo && agoraMs - proximo < intervalo ? proximo : agoraMs) + intervalo;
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
    st.t = t; sincronizarVideos(t); desenhar(t); rolarTL(t);
    raf = requestAnimationFrame(passo);
  };
  raf = requestAnimationFrame(passo);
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
  for (const l of layout()) { if (ativos.has(l.c.id) || ehAD(l.c)) continue;
    if (l.ini > t && l.ini - t < 1.5) { const v = videoDe(l.c); if (!v.paused) v.pause(); if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - l.c.ini) > 0.05) v.currentTime = l.c.ini; continue; }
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
  st.tocando = false; cancelAnimationFrame(raf); try { somMudo && somMudo.pause(); } catch {}
  fontesAtivas.forEach(s => { try { s.stop(); } catch {} }); fontesAtivas = [];
  Object.values(V).forEach(v => { v.pause(); v._pedindo = false; }); botaoPlay(); for (const id in M) if (M[id]._trocar && !st.exportando) trocarParaLeve(M[id]); if (!st.exportando && (ES !== 1 || ultimaMascara)) { ultimaMascara = null; ajustarTela(1); pedirDesenho(); }
}
function botaoPlay() { $('play').innerHTML = ic(st.tocando ? 'pause' : 'play'); $('play').title = st.tocando ? 'Pausar' : 'Tocar'; }
function irPara(t, rolar = true) {
  st.t = clamp(t, 0, total());
  for (const l of [...camadas(st.t).filter(l => !ehAD(l.c)), ...brollsEm(st.t)]) { const v = videoDe(l.c); if (!v.paused) v.pause(); if (v.readyState >= 1 && Math.abs(v.currentTime - l.local) > 0.01) v.currentTime = l.local; }
  podarVideos(st.t); if (rolar) rolarTL(st.t); desenhar();
}
function atualizarTempo() {
 if(st.painel==='story' && !st.tocando){
   const alvo=alvoVisual('story');
   if(alvo?.id!==takePainelStory){alcanceVisual=null;atualizarPainel();}
 }
 $('tempo').textContent = fmtT(st.t) + ' / ' + fmtT(total()); }

/* ================= linha do tempo ================= */
const tl = $('tl'), tli = $('tli');
let rolandoProg = false, pad = 0;
function rolarTL(t) { rolandoProg = true; tl.scrollLeft = t * st.pps; requestAnimationFrame(() => rolandoProg = false); }
let dedoTL = false, tDedo = 0;
const marcarDedo = () => { dedoTL = true; clearTimeout(tDedo); };
const soltarDedo = () => { clearTimeout(tDedo); tDedo = setTimeout(() => { dedoTL = false; }, 700); };
tl.addEventListener('touchstart', marcarDedo, { passive: true }); tl.addEventListener('touchend', soltarDedo, { passive: true }); tl.addEventListener('touchcancel', soltarDedo, { passive: true });
tl.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { marcarDedo(); soltarDedo(); } });
tl.addEventListener('wheel', () => { marcarDedo(); soltarDedo(); }, { passive: true });
tl.addEventListener('scroll', () => {
  if (rolandoProg || arrasteTL || !dedoTL) return;
  if (dedoTL) soltarDedo(); // inércia da rolagem ainda é do dedo
  const t = tl.scrollLeft / st.pps; if (Math.abs(t - st.t) < 0.5 / st.pps) return;
  if (st.tocando) parar();
  if (rolarRaf) return; rolarRaf = requestAnimationFrame(() => { rolarRaf = 0; irPara(tl.scrollLeft / st.pps, false); });
}, { passive: true });
let rolarRaf = 0;
let tlPedido = 0; function desenharTLDepois() { if (tlPedido) return; tlPedido = requestAnimationFrame(() => { tlPedido = 0; desenharTL(); }); }
function desenharTL() {
  pad = Math.round(tl.clientWidth / 2); const T = total(), L = layout(), pps = st.pps;
  const larg = pad * 2 + T * pps + 60; tli.style.width = larg + 'px';
  const passo = pps >= 160 ? 1 : pps >= 60 ? 2 : pps >= 30 ? 5 : 10;
  let h = '<div class="regua">';
  for (let s = 0; s <= T + 1e-6; s += passo) h += `<span style="left:${pad + s * pps}px">${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}</span>`;
  h += '</div>';
  for (const l of L) {
    const c = l.c, m = M[c.media], w = Math.max(8, l.d * pps), x = pad + l.ini * pps, sel = st.sel?.tipo === 'clipe' && st.sel.id === c.id;
    let imgs = '';
    if (m && m.thumbs.length) { const n = Math.ceil(w / 40);
      for (let k = 0; k < n; k++) { const ts = c.ini + ((k + .5) * 40 / pps) * c.vel; let best = m.thumbs[0]; for (const th of m.thumbs) if (Math.abs(th.t - ts) < Math.abs(best.t - ts)) best = th; imgs += `<img src="${best.src}" alt="">`; } }
    h += `<div class="bloco v${sel ? ' sel' : ''}" data-tipo="clipe" data-id="${c.id}" style="left:${x}px;width:${w}px">${imgs}${emPreparo(m) ? `<span class="prep">preparando ${Math.round((m._leveProg || 0) * 100)}%</span>` : ''}<span class="rot">${fmt(l.d)}s${c.vel !== 1 ? ' · ' + c.vel + 'x' : ''}${c.vol === 0 ? ' · mudo' : ''}</span><div class="alca e" data-alca="e"></div><div class="alca d" data-alca="d"></div></div>`;
    for (const z of c.enfases || []) {
      const ini = Math.max(c.ini,z.ini), fim = Math.min(c.fim,z.fim);
      if (fim>ini) h += `<i class="marcaZoom" style="left:${x+(ini-c.ini)*pps/c.vel}px;width:${(fim-ini)*pps/c.vel}px"></i>`;
    }
    if (l.i < L.length - 1) { const xb = pad + (L[l.i + 1].ini + l.ov / 2) * pps; h += `<button class="trans${c.tr.tipo !== 'nenhuma' ? ' on' : ''}" data-tr="${c.id}" style="left:${xb}px" title="Transição">${ic('transicao')}</button>`; }
  }
  if (P.ritmo?.ativo) for (const e of P.ritmo.eventos) h += `<i class="rt" style="left:${pad + e.t * pps}px" title="Zoom ${esc(e.w || '')}"></i>`;
  h += `<button class="addcl" id="addFim" style="left:${pad + T * pps + 12}px" title="Adicionar vídeos">${ic('mais')}</button>`;
  // Caio 09/12/2026 21:30: textos sobrepostos no tempo ficavam um em cima do outro na mesma faixa. Cada texto vai para a
  // primeira faixa livre; legenda, música e B-roll descem conforme o número de faixas de texto.
  const FX = 32, faixaFim = [], faixaDe = {};
  for (const tx of [...P.textos].sort((a, b) => a.de - b.de)) { let k = faixaFim.findIndex(f => f <= tx.de + 1e-3); if (k < 0) { k = faixaFim.length; faixaFim.push(0); } faixaFim[k] = tx.ate; faixaDe[tx.id] = k; }
  const nTx = Math.max(1, faixaFim.length), yLeg = 84 + nTx * FX, yMus = yLeg + (P.palavras.length ? FX : 0), yBr = yMus + (P.musica ? FX : 0);
  tli.style.height = (yBr + ((P.camadas || []).length ? FX : 0) + 10) + 'px';
  for (const tx of P.textos) { const sel = st.sel?.tipo === 'texto' && st.sel.id === tx.id;
    h += `<div class="bloco t${sel ? ' sel' : ''}" data-tipo="texto" data-id="${tx.id}" style="top:${84 + faixaDe[tx.id] * FX}px;left:${pad + tx.de * pps}px;width:${Math.max(16, (tx.ate - tx.de) * pps)}px">${esc(tx.texto.split('\n')[0]) || 'Texto'}<div class="alca e" data-alca="e"></div><div class="alca d" data-alca="d"></div></div>`; }
  if (P.palavras.length) { const G = grupos(), sel = st.sel?.tipo === 'legenda';
    for (const g of G) h += `<div class="bloco t leg${sel ? ' sel' : ''}" data-tipo="legenda" style="top:${yLeg}px;height:26px;padding:2px 6px;font-size:10px;left:${pad + g.de * pps}px;width:${Math.max(6, (g.ate - g.de) * pps - 2)}px">${esc(g.ps.map(w => w.w).join(' '))}</div>`; }
  for (const b of P.camadas || []) { const m = M[b.media], sel = st.sel?.tipo === 'broll' && st.sel.id === b.id, w = Math.max(16, (b.ate - b.de) * pps);
    const th = m?.thumbs?.length ? m.thumbs[Math.min(m.thumbs.length - 1, Math.floor(m.thumbs.length * b.ini / Math.max(.1, m.dur)))].src : '';
    h += `<div class="bloco b${sel ? ' sel' : ''}" data-tipo="broll" data-id="${b.id}" style="top:${yBr}px;left:${pad + b.de * pps}px;width:${w}px">${th ? `<img src="${th}" alt="">` : ''}<span>B-roll · ${fmt(b.ate - b.de)}s</span><div class="alca e" data-alca="e"></div><div class="alca d" data-alca="d"></div></div>`; }
  if (P.musica) { const mu = P.musica, sel = st.sel?.tipo === 'musica';
    h += `<div class="bloco m${sel ? ' sel' : ''}" data-tipo="musica" style="top:${yMus}px;height:26px;padding:4px 26px;font-size:11px;left:${pad + mu.de * pps}px;width:${Math.max(16, mu.dur * pps)}px">${ic('musica')}${esc(M[mu.media]?.nome || 'música')}<div class="alca e" data-alca="e"></div><div class="alca d" data-alca="d"></div></div>`; }
  tli.innerHTML = h;
  $('addFim').onclick = () => { inserirEm = null; $('arqMais').click(); };
  rolarTL(st.t);
}
// toque e arraste nos blocos
// A posição do toque é relativa ao vídeo, não ao início da janela.
let toqueVideo;
function marcarPonto(e, bloco, id) {
  const l = layout().find(x => x.c.id === id);
  if (!l || ehAD(l.c)) return;
  const r = bloco.getBoundingClientRect();
  toqueVideo = {pointer:e.pointerId, id, x:e.clientX, y:e.clientY,
    t:l.ini + clamp((e.clientX-r.left)/r.width,0,.999)*l.d};
}
window.addEventListener('pointercancel', () => { toqueVideo = null; });
window.addEventListener('pointerup', e => {
  const p = toqueVideo;
  if (!p || e.pointerId !== p.pointer) return;
  toqueVideo = null;
  if (Math.hypot(p.x-e.clientX,p.y-e.clientY)>8 || st.sel?.id !== p.id) return;
  parar();
  irPara(p.t);
  $('ferr').scrollLeft = 0;
  desenharFerramentas();
});
function palavraNoPonto() {
  let melhor = null, distancia = .46;
  for (const w of P.palavras) {
    const d = Math.max(w.de-st.t,st.t-w.ate,0);
    if (d < distancia) { melhor=w; distancia=d; }
  }
  return melhor;
}
function destaqueManual() {
  parar();
  const w = palavraNoPonto();
  if (!w) return novoTexto();
  const T = total(), de = Math.min(w.de, Math.max(0,T-1));
  const ate = Math.min(T, Math.max(w.ate+.5,de+1.5));
  const c = camadas(st.t)[0]?.c;
  const texto = w.w.replace(/[.,!?;:…]+$/u,'');
  const tx = {id:novoId('t'), manual:true, texto, de, ate, fonte:3, tam:118,
    cor:'#ffffff', cor2:'#000000', estilo:'sombra', alinh:'center', caixaAlta:true,
    caber:true, larg:.84, x:.5, y:c?.kwY ?? .24, rot:0, anim:'aproximar', saida:'sumir'};
  // Um destaque escolhido à mão prevalece sobre a sugestão automática.
  P.textos = P.textos.filter(t => !(t.kw && t.de < ate && t.ate > de));
  P.textos.push(tx);
  commit(); atualizarTudo(); selecionar({tipo:'texto',id:tx.id});
  irPara(Math.min(ate-.05,Math.max(st.t,de+.3)));
  if (P.story) resumoStory();
}
function zoomNoPonto() {
  parar();
  const l = layout().find(x => x.c.id === st.sel?.id);
  if (!l || st.t<l.ini || st.t>=l.ini+l.d) return status('Toque no ponto do vídeo que você quer aproximar.');
  const c = l.c, local = c.ini+(st.t-l.ini)*c.vel;
  const zs = c.enfases ||= [];
  const i = zs.findIndex(z => local>=z.ini && local<z.fim);
  if (i>=0) zs.splice(i,1);
  else {
    const ini = Math.max(c.ini, Math.min(local,c.fim-1*c.vel));
    zs.push({ini,fim:Math.min(c.fim,ini+1.5*c.vel)});
  }
  commit(); atualizarTudo();
  if (i<0) irPara(Math.min(l.ini+l.d-.02,st.t+.2));
  else irPara(st.t);
  status(i<0 ? 'Zoom aplicado' : 'Zoom retirado',false,850);
}

let arrasteTL = null;
tli.addEventListener('pointerdown', e => {
  const tr = e.target.closest('[data-tr]'); if (tr) { selecionar({ tipo: 'clipe', id: tr.dataset.tr }); abrirPainel('transicao'); return; }
  const b = e.target.closest('.bloco'); if (!b) return;
  const tipo = b.dataset.tipo, id = b.dataset.id; let alca = e.target.dataset.alca;
  // Caio 09/12/2026 21:30: difícil de pegar a barrinha. Borda vale em 24 px para dentro (bloco curto: um terço de cada lado).
  if (!alca && tipo !== 'legenda') { const r = b.getBoundingClientRect(), zona = Math.min(24, r.width / 3), x = e.clientX - r.left;
    if (x <= zona) alca = 'e'; else if (x >= r.width - zona) alca = 'd'; }
  const obj = tipo === 'clipe' ? P.clipes.find(c => c.id === id) : tipo === 'texto' ? P.textos.find(t => t.id === id) : tipo === 'broll' ? (P.camadas || []).find(b => b.id === id) : tipo === 'musica' ? P.musica : null;
  const jaSel = st.sel && st.sel.tipo === tipo && (tipo === 'legenda' || tipo === 'musica' || st.sel.id === id);
  if (tipo === 'clipe' && (!alca || !jaSel)) marcarPonto(e,b,id);
  if (!jaSel) { selecionar(tipo === 'legenda' ? { tipo } : tipo === 'musica' ? { tipo } : { tipo, id }); if (tipo === 'legenda') abrirPainel('legenda'); }
  const livre = tipo === 'texto' || tipo === 'broll' || tipo === 'musica';   // essas faixas não rolam a linha do tempo: arrastam direto
  if (!obj || (!alca && tipo === 'clipe') || (tipo === 'clipe' && !jaSel) || (!livre && !jaSel && !alca)) return;
  e.preventDefault(); tl.style.touchAction = 'none';
  arrasteTL = { x0: e.clientX, obj, tipo, alca, orig: JSON.parse(JSON.stringify(obj)), id: e.pointerId, mexeu: false, el: b, l0: parseFloat(b.style.left), w0: b.offsetWidth, ult: 0 };
  try { b.setPointerCapture && b.setPointerCapture(e.pointerId); } catch {}   // Safari às vezes já soltou o dedo (InvalidStateError)
});
window.addEventListener('pointermove', e => {
  const a = arrasteTL; if (!a || e.pointerId !== a.id) return;
  const dt = (e.clientX - a.x0) / st.pps; if (Math.abs(e.clientX - a.x0) > 2) a.mexeu = true;
  const o = a.obj, g = a.orig;
  if (a.tipo === 'clipe' && ehAD(o)) { o.fim = clamp(g.fim + (a.alca === 'e' ? -dt : dt), 1, 15); }
  else if (a.tipo === 'broll') { const md = M[o.media]?.dur || 60, v = o.vel || 1;
    if (a.alca === 'e') { const d = clamp(dt, -Math.min(g.de, g.ini / v), g.ate - g.de - .3); o.de = g.de + d; o.ini = g.ini + d * v; prevAlca(o, o.ini, true); }
    else if (a.alca === 'd') { o.ate = clamp(g.ate + dt, g.de + .3, g.de + (md - g.ini) / v); prevAlca(o, o.ini + (o.ate - o.de) * v - .02, true); }
    else { const d = g.ate - g.de; o.de = clamp(g.de + dt, 0, Math.max(0, total() - .3)); o.ate = o.de + d; } }
  else if (a.tipo === 'clipe') { const m = M[o.media];
    if (a.alca === 'e') { o.ini = clamp(g.ini + dt * o.vel, 0, o.fim - 0.2); prevAlca(o, o.ini); }
    else { o.fim = clamp(g.fim + dt * o.vel, o.ini + 0.2, m.dur); prevAlca(o, o.fim - 0.02); } }
  else if (a.tipo === 'texto') {
    if (a.alca === 'e') o.de = clamp(g.de + dt, 0, o.ate - .2); else if (a.alca === 'd') o.ate = Math.max(o.de + .2, g.ate + dt);
    else { const d = g.ate - g.de; o.de = Math.max(0, g.de + dt); o.ate = o.de + d; } delete o.ad; }
  else if (a.tipo === 'musica') { const md = M[o.media].dur;
    if (a.alca === 'e') { const d = clamp(dt, -g.ini, g.dur - .5); o.ini = g.ini + d; o.de = Math.max(0, g.de + d); o.dur = g.dur - d; }
    else if (a.alca === 'd') o.dur = clamp(g.dur + dt, .5, md - o.ini);
    else o.de = Math.max(0, g.de + dt); }
  if (!a.raf) a.raf = requestAnimationFrame(() => { a.raf = 0; posicionarArrasto(a); });
});
function posicionarArrasto(a) { const o = a.obj, g = a.orig, pps = st.pps, el = a.el; if (!el || !el.isConnected) return desenharTLDepois();
  let de, dur;
  if (a.tipo === 'texto' || a.tipo === 'broll') { de = o.de; dur = o.ate - o.de; }
  else if (a.tipo === 'musica') { de = o.de; dur = o.dur; }
  else { const d0 = (g.fim - g.ini) / (g.vel || 1), d1 = (o.fim - o.ini) / (o.vel || 1); el.style.width = Math.max(8, a.w0 + (d1 - d0) * pps) + 'px';
    if (a.alca === 'e' && !ehAD(o)) el.style.transform = ''; pedirDesenho(); return; }
  el.style.left = (pad + de * pps) + 'px'; el.style.width = Math.max(16, dur * pps) + 'px'; pedirDesenho(); }
function prevAlca(c, ts, broll) { const ag = performance.now(); if (prevAlca.ult && ag - prevAlca.ult < 90) { clearTimeout(prevAlca.t); prevAlca.t = setTimeout(() => prevAlca(c, ts, broll), 95); return; } prevAlca.ult = ag; prevAlca0(c, ts, broll); }
function prevAlca0(c, ts, broll) { if (ehAD(c)) return; const v = videoDe(c); if (v.seeking || v.readyState < 1) { c._alca = ts; return; } v.currentTime = ts; v.onseeked = () => { v.onseeked = () => pedirDesenho(); const L = broll ? { ini: c.de } : layout().find(l => l.c.id === c.id); if (L) { st.t = L.ini + (ts - c.ini) / (c.vel || 1); desenhar(); } }; }
window.addEventListener('pointerup', e => { const a = arrasteTL; if (!a || e.pointerId !== a.id) return; arrasteTL = null; tl.style.touchAction = ''; if (a.raf) cancelAnimationFrame(a.raf);
  if (a.mexeu) { commit(); desenharTL(); irPara(st.t); atualizarPainel(); } });
window.addEventListener('pointercancel', () => { arrasteTL = null; tl.style.touchAction = ''; });
tl.addEventListener('click', e => { if (!e.target.closest('.bloco,.trans,.addcl') && st.sel) selecionar(null); });
// pinça na linha do tempo muda o zoom
let pincaTL = null;
tl.addEventListener('touchstart', e => { if (e.touches.length === 2) pincaTL = { d: Math.abs(e.touches[0].clientX - e.touches[1].clientX), pps: st.pps }; }, { passive: true });
tl.addEventListener('touchmove', e => { if (pincaTL && e.touches.length === 2) { const d = Math.abs(e.touches[0].clientX - e.touches[1].clientX); st.pps = clamp(pincaTL.pps * d / Math.max(20, pincaTL.d), 12, 400); desenharTLDepois(); } }, { passive: true });
tl.addEventListener('touchend', () => { pincaTL = null; }, { passive: true });
tl.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); st.pps = clamp(st.pps * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 12, 400); desenharTL(); } }, { passive: false });
$('zoomTl').onclick = () => { const z = [30, 60, 120, 240]; st.pps = z[(z.findIndex(v => v >= st.pps - 1) + 1) % z.length]; desenharTL(); };

/* ================= gestos na prévia ================= */
const ptrs = new Map(); let gesto = null, ultimoToque = 0;
function ptCanvas(e) { const r = tela.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
function textoEm(p) {
  for (let k = hits.length - 1; k >= 0; k--) { const h = hits[k], dx = p.x - h.cx, dy = p.y - h.cy, co = Math.cos(-h.rot), si = Math.sin(-h.rot);
    const lx = dx * co - dy * si, ly = dx * si + dy * co; if (Math.abs(lx) <= h.w / 2 + 40 && Math.abs(ly) <= h.h / 2 + 30) return h.id; }
  return null;
}
tela.addEventListener('pointerdown', e => {
  if (st.exportando) return; tela.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, ptCanvas(e));
  if (st.tocando) parar();
  if (ptrs.size === 1) {
    const p = ptCanvas(e), idT = textoEm(p), agora = performance.now();
    if (idT) { const tx = P.textos.find(t => t.id === idT); selecionar({ tipo: 'texto', id: idT });
      if (agora - ultimoToque < 320) { abrirPainel('editarTexto'); setTimeout(() => { const ta = $('pTexto'); ta && (ta.focus(), ta.select()); }, 50); }
      gesto = { alvo: 'texto', o: tx, ini: { x: tx.x, y: tx.y, tam: tx.tam, rot: tx.rot }, p0: p }; }
    else { const cs = camadas(st.t), l = cs[cs.length - 1], bs = brollsEm(st.t), bl = bs[bs.length - 1];
      if (bl) { if (!(st.sel?.tipo === 'broll' && st.sel.id === bl.c.id)) selecionar({ tipo: 'broll', id: bl.c.id }); gesto = { alvo: 'clipe', o: bl.c, ini: { x: bl.c.x, y: bl.c.y, zoom: bl.c.zoom, rot: bl.c.rot }, p0: p }; }
      else if (l) { if (!(st.sel?.tipo === 'clipe' && st.sel.id === l.c.id)) selecionar({ tipo: 'clipe', id: l.c.id }); gesto = { alvo: 'clipe', o: l.c, ini: { x: l.c.x, y: l.c.y, zoom: l.c.zoom, rot: l.c.rot }, p0: p }; }
      else if (st.sel) selecionar(null); }
    ultimoToque = agora;
  } else if (ptrs.size === 2 && gesto) {
    const [a, b] = [...ptrs.values()]; gesto.d0 = Math.hypot(b.x - a.x, b.y - a.y); gesto.a0 = Math.atan2(b.y - a.y, b.x - a.x);
    gesto.c0 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; gesto.ini = { x: gesto.o.x, y: gesto.o.y, tam: gesto.o.tam, zoom: gesto.o.zoom, rot: gesto.o.rot };
  }
});
tela.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId) || !gesto) return; ptrs.set(e.pointerId, ptCanvas(e));
  const g = gesto, o = g.o, ps = [...ptrs.values()]; g.mexeu = true; st.guias = null;
  if (ps.length === 1 && g.d0 === undefined) {
    const p = ps[0], dx = (p.x - g.p0.x) / W, dy = (p.y - g.p0.y) / H;
    let nx = g.ini.x + dx, ny = g.ini.y + dy;
    if (g.alvo === 'texto') { st.guias = {}; if (Math.abs(nx - .5) < .02) { nx = .5; st.guias.v = 1; } if (Math.abs(ny - .5) < .015) { ny = .5; st.guias.h = 1; } }
    else { st.guias = {}; if (Math.abs(nx) < .015) { nx = 0; st.guias.v = 1; } if (Math.abs(ny) < .01) { ny = 0; st.guias.h = 1; } }
    if(g.alvo==='texto'&&(nx!==o.x||ny!==o.y)){fixarDestaque(o);soltarCena(o)}
    o.x = nx; o.y = ny;
  } else if (ps.length >= 2 && g.d0) {
    const [a, b] = ps, d = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x), c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    let rot = g.ini.rot + (ang - g.a0) * 180 / Math.PI; for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(rot - s) < 4) rot = s;
    if(g.alvo==='texto'){fixarDestaque(o);soltarCena(o)}
    o.rot = rot; o.x = g.ini.x + (c.x - g.c0.x) / W; o.y = g.ini.y + (c.y - g.c0.y) / H;
    if (g.alvo === 'texto') o.tam = clamp(g.ini.tam * d / g.d0, 20, 400); else o.zoom = clamp(g.ini.zoom * d / g.d0, .3, 6);
  }
  pedirDesenhoLivre(); atualizarPainelLeve();
});
let livre = 0; function pedirDesenhoLivre() { if (livre) return; livre = requestAnimationFrame(() => { livre = 0; desenhar(); }); }
function soltar(e) { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if (ptrs.size === 0) { const m = gesto && gesto.mexeu; gesto = null; st.guias = null; if (m) { commit(); atualizarPainel(); } desenhar(); }
  else if (gesto) { gesto.d0 = undefined; const p = [...ptrs.values()][0]; gesto.p0 = p; gesto.ini = { x: gesto.o.x, y: gesto.o.y, tam: gesto.o.tam, zoom: gesto.o.zoom, rot: gesto.o.rot }; } }
tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar);
tela.addEventListener('wheel', e => { const s = st.sel; if (!s) return; e.preventDefault();
  const o = s.tipo === 'texto' ? P.textos.find(t => t.id === s.id) : s.tipo === 'clipe' || s.tipo === 'broll' ? selObj() : null; if (!o) return;
  if(s.tipo==='texto')fixarDestaque(o);
  const f = e.deltaY < 0 ? 1.05 : 1 / 1.05; if (e.altKey) o.rot += e.deltaY < 0 ? 2 : -2; else if (s.tipo === 'texto') o.tam = clamp(o.tam * f, 20, 400); else o.zoom = clamp(o.zoom * f, .3, 6);
  desenhar(); clearTimeout(o._w); o._w = setTimeout(commit, 400); }, { passive: false });

/* ================= seleção, ferramentas e painéis ================= */
const selObj = () => { const s = st.sel; if (!s) return null; if (s.tipo === 'clipe') return P.clipes.find(c => c.id === s.id); if (s.tipo === 'broll') return (P.camadas || []).find(b => b.id === s.id); if (s.tipo === 'texto') return P.textos.find(t => t.id === s.id); if (s.tipo === 'musica') return P.musica; return null; };
function selecionar(s) { const mudou=s?.id!==st.sel?.id || s?.tipo!==st.sel?.tipo;
  if(mudou)alcanceVisual=null; st.sel = s;
  if (st.painel && !painelServe(st.painel)) fecharPainelJa();
  else if(mudou && ['luzCena','ambiente','cor','transicao'].includes(st.painel))atualizarPainel(); desenharTL(); desenharFerramentas(); pedirDesenho(); }
const PAINEIS_DE = { broll: ['luzCena','enquadrar', 'ambiente', 'cor', 'brollTempo'], clipe: ['luzCena','velocidade', 'volume', 'enquadrar', 'ambiente', 'cor', 'transicao', 'antesDepois'], texto: ['editarTexto', 'fonte', 'estiloTexto', 'corTexto', 'animacao'], legenda: ['legenda'], musica: ['musica'] };
function painelServe(p) { const t = st.sel?.tipo; if (!t) return ['story', 'legenda', 'formato', 'musica', 'exportar', 'padrao'].includes(p); return (PAINEIS_DE[t] || []).includes(p) || p === 'exportar'; }
function fb(id, icone, nome, extra = '') { return `<button class="fb${st.painel === id ? ' on' : ''} ${extra}" data-f="${id}">${ic(icone)}<span>${nome}</span></button>`; }
function desenharFerramentas() {
  const t = st.sel?.tipo; let h = '';
  if (!t) h = fb('story', 'story', 'Story', 'story') + fb('addVideo', 'video', 'Vídeos') + fb('addTexto', 'texto', 'Texto') + fb('addBroll', 'broll', 'B-roll') + fb('addAD', 'antesdepois', 'Antes e depois') + fb('rapido', 'velocidade', 'Ritmo') + fb('legenda', 'legenda', 'Legendas') + fb('musica', 'musica', 'Música') + fb('padrao', 'padrao', 'Padrão') + fb('formato', 'formato', 'Formato');
  else { h = `<button class="fb volta" data-f="desmarcar">${ic('voltar')}</button>`;
    if (t === 'clipe' && ehAD(selObj())) h += fb('antesDepois', 'antesdepois', 'Antes e depois') + fb('cor', 'cor', 'Cor') + fb('transicao', 'transicao', 'Transição') + fb('duplicar', 'duplicar', 'Duplicar') + fb('moverE', 'esq', 'Mover antes') + fb('moverD', 'dir', 'Mover depois') + fb('apagar', 'apagar', 'Apagar', 'perigo');
    else if (t === 'broll') h += fb('luzCena','enquadrar','Luz de cena') + fb('brollTempo', 'broll', 'Tempo') + fb('enquadrar', 'enquadrar', 'Enquadrar') + fb('ambiente','enquadrar','Direções') + fb('cor', 'cor', 'Cor') + fb('duplicar', 'duplicar', 'Duplicar') + fb('apagar', 'apagar', 'Apagar', 'perigo');
    else if (t === 'clipe') h += (ehAD(selObj())?'':fb('luzCena','enquadrar','Luz de cena')) + fb('marcarPalavra','story','Destaque') + fb('zoomCurto','zoomTl','Zoom') + fb('addTexto','texto','Texto') + fb('dividir', 'dividir', 'Dividir') + fb('velocidade', 'velocidade', 'Velocidade') + fb('volume', 'volume', 'Volume') + fb('enquadrar', 'enquadrar', 'Enquadrar') + fb('ambiente','enquadrar','Direções') + fb('cor', 'cor', 'Cor') + fb('transicao', 'transicao', 'Transição') + fb('duplicar', 'duplicar', 'Duplicar') + fb('moverE', 'esq', 'Mover antes') + fb('moverD', 'dir', 'Mover depois') + fb('inserir', 'mais', 'Inserir') + fb('apagar', 'apagar', 'Apagar', 'perigo');
    if (t === 'texto') h += fb('editarTexto', 'editar', 'Editar') + fb('estiloTexto', 'estilo', 'Estilo') + fb('fonte', 'fonte', 'Fonte') + fb('corTexto', 'cor', 'Cor') + fb('animacao', 'animacao', 'Animação') + fb('duplicar', 'duplicar', 'Duplicar') + fb('apagar', 'apagar', 'Apagar', 'perigo');
    if (t === 'legenda') h += fb('legenda', 'legenda', 'Legendas') + fb('apagar', 'apagar', 'Apagar todas', 'perigo');
    if (t === 'musica') h += fb('musica', 'musica', 'Música') + fb('apagar', 'apagar', 'Apagar', 'perigo'); }
  $('ferr').innerHTML = h;
}
$('ferr').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; acao(b.dataset.f); };
function acao(f) {
  const o = selObj(), t = st.sel?.tipo;
  if (f === 'desmarcar') return selecionar(null);
  if (f === 'addVideo') { inserirEm = null; return $('arqMais').click(); }
  if (f === 'inserir') { inserirEm = P.clipes.indexOf(o) + 1; return $('arqMais').click(); }
  if (f === 'marcarPalavra') return destaqueManual();
  if (f === 'zoomCurto') return zoomNoPonto();
  if (f === 'addTexto') return novoTexto();
  if (f === 'addBroll') return $('arqBroll').click();
  if (f === 'addAD') return $('arqAD').click();
  if (f === 'rapido') return escolherRitmo();
  if (f === 'story') { if (P.brollTexto&&P.clipes.length&&$('roteiroBroll'))return abrirBroll(); if (!P.clipes.length) return modoStory(); if (st.painel === 'story') return fecharPainel(); return abrirPainel('story'); }
  if (f === 'dividir') return dividir();
  if (f === 'duplicar') { if (t === 'clipe') { const c = JSON.parse(JSON.stringify(o)); c.id = novoId('c'); P.clipes.splice(P.clipes.indexOf(o) + 1, 0, c); if (ehAD(c)) { atualizarTudo(); rotulosAD(c, true); } selecionar({ tipo: 'clipe', id: c.id }); }
    else if (t === 'broll') { const c = JSON.parse(JSON.stringify(o)), d = o.ate - o.de; c.id = novoId('b'); c.de = o.ate; c.ate = o.ate + d; P.camadas.push(c); selecionar({ tipo: 'broll', id: c.id }); }
    else if (t === 'texto') { const c = JSON.parse(JSON.stringify(o)); c.id = novoId('t'); delete c.ad; c.y = clamp(c.y + .06, .05, .95); P.textos.push(c); selecionar({ tipo: 'texto', id: c.id }); }
    commit(); return atualizarTudo(); }
  if (f === 'moverE' || f === 'moverD') { const i = P.clipes.indexOf(o), j = i + (f === 'moverE' ? -1 : 1); if (j < 0 || j >= P.clipes.length) return;
    [P.clipes[i], P.clipes[j]] = [P.clipes[j], P.clipes[i]]; commit(); atualizarTudo(); const L = layout().find(l => l.c.id === o.id); return irPara(L.ini + .01); }
  if (f === 'apagar') {
    if (t === 'clipe') { P.clipes.splice(P.clipes.indexOf(o), 1); limparVideos(); }
    else if (t === 'texto') P.textos.splice(P.textos.indexOf(o), 1);
    else if (t === 'broll') { P.camadas.splice(P.camadas.indexOf(o), 1); limparVideos(); }
    else if (t === 'legenda') { P.palavras = []; P.falaFonte = []; }
    else if (t === 'musica') P.musica = null;
    st.sel = null; fecharPainel(); commit(); atualizarTudo(); return irPara(st.t);
  }
  if (st.painel === f) return fecharPainel();
  abrirPainel(f);
}
// Voltar: o gesto de voltar do iPhone, o puxador do painel, deslizar o painel para baixo e deslizar da borda esquerda
// fecham o painel; com nada aberto, desmarcam; com nada marcado, voltam aos projetos.
function fecharPainelJa() { document.querySelector('.app').classList.remove('compacto'); st.painel = null; $('painel').hidden = true; $('painel').innerHTML = ''; desenharFerramentas(); desenharTL(); }
function fecharPainel() { if (!st.painel) return; if (history.state?.painel) history.back(); else fecharPainelJa(); }
function abrirPainel(f) { alcanceVisual=null; document.querySelector('.app').classList.add('compacto'); st.painel = f; $('painel').hidden = false; $('painel').scrollTop = 0; atualizarPainel(); desenharFerramentas();
  if (!history.state?.painel) history.pushState({ ed: 1, painel: 1 }, ''); }
const sl = (k, nome, min, max, passo, val, fmtv = v => Math.round(v * 100)) => `<label class="sl"><span>${nome}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${passo}" value="${val}"><output>${fmtv(+val)}</output></label>`;
const chips = (k, itens, atual) => `<div class="chips">${itens.map(([v, n]) => `<button class="chip${String(v) === String(atual) ? ' on' : ''}" data-c="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
const paleta = (k, atual) => `<div class="cores">${CORES.map(c => `<button class="cor${c === atual ? ' on' : ''}" data-cor="${k}" data-v="${c}" style="background:${c}"></button>`).join('')}<input type="color" data-k="${k}" value="${atual}"></div>`;
function luzCenaUI(o){
 const apoio=st.sel.tipo==='broll',modo=o.luzPlano||'off';
 const dica={janela:'O sol atravessa a parede. Escolha o lado da janela real para a sombra cair no sentido certo.',
 baixo:'O foco sobe do peito e projeta a sombra acima da cabeça.',
 tres:'Os refletores acendem em 0, 0,60 e 1,48 s. A entrada Inflar sincroniza a luz com a palavra.',
 vidro:'A lâmina cruza a parede e reflete na silhueta. A direção acompanha a origem da luz.',
 apoio:'Degradê preso ao quadro, sem recorte de cabelo.'};
 const botoes=apoio?LT.planos.filter(a=>['off','apoio'].includes(a[0])):LT.planos;
 return '<h4>Luz de cena</h4>'+botoesVisuais('luzCena',o)+chips('luzPlano',botoes,modo)
  +(LT.comPlano(o)?'<p class="nota">'+dica[modo]+'</p>'+
    chips('luzLado',[[-1,'Da esquerda'],[1,'Da direita']],o.luzLado??-1)+
    sl('luzForca','Intensidade',.1,1.35,.05,o.luzForca??1)+
    (modo==='apoio'?'':sl('luzDist','Sombra',.2,1.8,.05,o.luzDist??1))+
    (apoio?'':'<p class="nota">Câmera</p>'+chips('luzCamera',[[0,'Fixa'],[.5,'Sutil'],[1,'Aproximar']],o.luzCamera||0)):'')
  +(apoio?'':'<h4>Palavra em cena</h4><p class="nota">Usa a palavra na agulha ou abre um título para editar.</p>'+chips('criarLuz',LT.entradas,''));
}
function novoLetreiro(anim){
 const l=layout().find(l=>l.c===selObj());if(!l)return;
 const w=palavraNoPonto(),fim=l.ini+l.d;
 const usar=w&&w.de>=l.ini&&w.de<fim;
 const inicio=usar?w.de:st.t;
 const de=clamp(inicio,l.ini,Math.max(l.ini,fim-.45));
 const ate=Math.min(fim,de+(anim==='inflar'?3.25:2.6));
 const texto=usar?w.w.replace(/[.,!?;:…]+$/u,''):({lampada:'LUZ',parede:'Light Touch',inflar:'EXAGERADO'})[anim];
 const tx={id:novoId('t'),manual:true,texto,de,ate,fonte:anim==='parede'?1:3,tam:anim==='lampada'?275:anim==='parede'?138:198,
 cor:'#ffffff',cor2:'#000000',estilo:'suave',alinh:'center',caixaAlta:anim!=='parede',larg:.87,x:.5,y:anim==='lampada'?.567:.185,rot:0,segueTronco:anim==='lampada',atras:anim!=='lampada',anim,saida:'sumir'};
 if(usar)P.textos=P.textos.filter(v=>!(v.kw&&v.de<ate&&v.ate>de));
 P.textos.push(tx);commit();selecionar({tipo:'texto',id:tx.id});abrirPainel('editarTexto');irPara(de+Math.min(.68,(ate-de)/2));
}
function atualizarPainel() {
  const f = st.painel; if (!f) return; const o = selObj(), el = $('painel'); let h = '';
  if (f === 'velocidade' && o) h = `<h4>Velocidade</h4>${chips('vel', [.25, .5, .75, 1, 1.25, 1.5, 2, 3].map(v => [v, v + 'x']), o.vel)}${sl('vel', 'Ajuste fino', .25, 4, .05, o.vel, v => v.toFixed(2) + 'x')}<p class="nota">Câmera lenta suave depende de o take ter sido gravado em 60 ou 120 quadros por segundo.</p>`;
  else if (f === 'volume' && o) h = `<h4>Volume do take</h4>${chips('volP', [[0, 'Mudo'], [.5, '50%'], [1, '100%'], [1.5, '150%']], o.vol)}${sl('vol', 'Volume', 0, 2, .05, o.vol, v => Math.round(v * 100) + '%')}${sl('fIn', 'Entrar suave', 0, 2, .1, o.fIn, v => fmt(v) + 's')}${sl('fOut', 'Sair suave', 0, 2, .1, o.fOut, v => fmt(v) + 's')}`;
  else if (f === 'enquadrar' && o) h = `<h4>Enquadrar <button data-b="todosEnq">Aplicar a todos</button></h4>${chips('modo', [['preencher', 'Preencher a tela'], ['ajustar', 'Vídeo inteiro']], o.modo)}${o.modo === 'ajustar' ? chips('fundo', [['video', 'Fundo desfocado'], ['preto', 'Fundo preto'], ['branco', 'Fundo branco']], o.fundo) : ''}
    ${sl('zoom', 'Zoom', .3, 4, .01, o.zoom, v => v.toFixed(2) + 'x')}${sl('x', 'Horizontal', -1, 1, .005, o.x)}${sl('y', 'Vertical', -1, 1, .005, o.y)}${sl('rot', 'Girar', -180, 180, .5, o.rot, v => Math.round(v) + '°')}
    <div class="row2"><button data-b="centrar">Centralizar</button><button data-b="girar90">Girar 90°</button></div><p class="nota" style="margin-top:10px">Composição (encaixe automático)</p>${chips('comp', REGRAS_COMP, '')}<p class="nota">Na prévia: arraste para mover, pinça para aproximar e girar com dois dedos.</p>
    <p class="nota" style="margin-top:10px">Olhos borrados (paciente sem autorização de imagem)</p>${chips('olhos', [['', 'Sem borrar'], ['todos', 'Todos os rostos'], ['baixo', 'Só o rosto de baixo'], ['cima', 'Só o de cima']], o.olhos || '')}`;
  else if(f==='luzCena' && o)h=luzCenaUI(o);
  else if (f === 'ambiente' && o) h = painelAmbiente(o);
  else if(f==='cor' && o){
    h=`<h4>Cor <button data-b="zerarCor">Zerar</button></h4>${botoesVisuais(f,o)}
    <div class="looks" id="looks">${ordemLooks.map(i=>`<button class="look${o.look===i?' on':''}" data-look="${i}"><canvas width="96" height="126"></canvas>${LOOKS[i][0]}</button>`).join('')}</div>
    ${o.corNova && LOOKS[o.look] ? sl('forcaCor','Intensidade',0,1,.01,o.forcaCor??1,v=>Math.round(100*v)+'%'):''}
    ${P.clipes.some(c=>luzDoTake(c).retrato)?'<p class="nota">A luz Retrato está escurecendo as bordas, separada da Vinheta.</p><div class="row2"><button data-b="tirarBordas">Tirar bordas escuras do vídeo</button></div>':''}
    ${AJUSTES.map(([k,n,a,b])=>sl('adj.'+k,n,a,b,.01,o.adj[k]||0)).join('')}`;
  }
  else if (f === 'transicao' && o) { const i = P.clipes.indexOf(o);
    h = i >= P.clipes.length - 1 ? `<h4>Transição</h4><p class="nota">A transição fica entre este take e o próximo. Este é o último.</p>` : `<h4>Transição para o take ${i + 2}</h4>${botoesVisuais(f,o)}${chips('tr', TRANS, o.tr.tipo)}${sl('trd', 'Duração', .2, 1.5, .05, o.tr.d, v => fmt(v) + 's')}`; }
  else if (f === 'editarTexto' && o) h = `<h4>Texto</h4><textarea id="pTexto" rows="2" style="font-size:16px">${esc(o.texto)}</textarea>${chips('alinh', [['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']], o.alinh)}${chips('caixaAlta', [[false, 'Como digitado'], [true, 'CAIXA ALTA']], o.caixaAlta)}
    ${sl('tam', 'Tamanho', 20, 400, 1, o.tam, v => Math.round(v))}${sl('larg', 'Largura', .3, .96, .01, o.larg)}${sl('rotT', 'Girar', -180, 180, .5, o.rot, v => Math.round(v) + '°')}
    <div class="row2"><button data-b="deAqui">Começa aqui (${fmt(o.de)}s)</button><button data-b="ateAqui">Termina aqui (${fmt(o.ate)}s)</button></div><div class="row2"><button data-b="todoVideo">O vídeo todo</button><button data-b="centrarT">Centralizar</button></div>`;
  else if (f === 'fonte' && o) h = `<h4>Fonte</h4><div class="fontes">${FONTES.map((ft, i) => `<button class="fonte${o.fonte === i ? ' on' : ''}" data-fonte="${i}" style="font:${ft[1]} 18px '${ft[0]}'">${ft[2]}</button>`).join('')}</div>`;
  else if (f === 'estiloTexto' && o) h = `<h4>Posição deste texto</h4>${chips('plano', [['frente','Na frente'],['pessoa','Atrás da pessoa'],['objeto','Atrás do objeto']], o.poligono || o.roteiro?.box || o.roteiro?.superficie ? 'objeto' : ehAtras(o) ? 'pessoa' : 'frente')}${(o.poligono || o.roteiro?.box || o.roteiro?.superficie || ehAtras(o)) ? '<h4>Sombra sobre as letras</h4>'+chips('sombraPlano', [['off','Sem sombra'],['perto','Contato'],['fundo','Profunda']],o.sombraPlano || 'perto') : ''}<h4>Kit editorial</h4>${chips('kit', Object.entries(KIT).map(([k, v]) => [k, v.nome]), o.kit || '')}<h4 style="margin-top:12px">Estilo</h4>${chips('estilo', EST_TEXTO, o.estilo)}${['contorno', 'caixaCor', 'oco'].includes(o.estilo) ? '<p class="nota" style="margin-top:10px">Cor do ' + (o.estilo === 'caixaCor' ? 'fundo' : 'contorno') + '</p>' + paleta('cor2', o.cor2) : ''}${o.estilo === 'oco' ? '<h4 style="margin-top:12px">Direção</h4>' + chips('vertical', [[true, 'Vertical'], [false, 'Horizontal']], o.vertical !== false) + '<p class="nota">A cor do texto é a parte cheia; a cor do contorno aparece sobre a pessoa.</p>' : ''}${o.estilo === 'janela' ? '<p class="nota" style="margin-top:10px">A cor do texto é a da faixa. Arraste o texto para a esquerda ou a direita para trocar o lado.</p>' : ''}`;
  else if (f === 'corTexto' && o) h = `<h4>Cor do texto</h4>${paleta('cor', o.cor)}<p class="nota" style="margin-top:10px">Cor da caixa</p>${paleta('cor2', o.cor2)}`;
  else if (f === 'animacao' && o) h = painelDirecao(o)+(o.roteiro?.plano&&o.anim==='cineBroll'?sl('profundidade','Profundidade',0,1,.05,o.profundidade??1):'')+`<h4>Entrada</h4>${chips('anim', o.roteiro?[[ 'cineBroll','Texto em cena'],...ANIM_IN]:ANIM_IN, o.anim)}${BR.emite(o)?sl('potencia','Luz na cena',0,1.3,.05,o.potencia??.8):fonteLuz(o)?sl('potencia','Emissão',.1,1.3,.05,o.potencia??1)+(o.anim==='lampada'?chips('segueTronco',[[false,'Fixa'],[true,'Seguir tronco']],!!o.segueTronco):''):''}${o.anim === 'onda' ? painelOnda(o) : ''}<h4 style="margin-top:12px">Saída</h4>${chips('saida', [['nenhuma', 'Corte'], ['sumir', 'Sumir']], o.saida)}`;
  else if (f === 'legenda') { const L = P.leg;
    if (!P.palavras.length) h = `<h4>Legendas automáticas</h4><p class="nota">O app ouve os takes no próprio aparelho e escreve palavra por palavra, já no tempo da fala. Na primeira vez baixa o modelo de fala.</p>${chips('modelo', [['base', 'Rápida (~80 MB)'], ['small', 'Mais precisa (~250 MB)']], st.modelo || 'base')}<button class="exp" data-b="gerarLeg" style="width:100%;justify-content:center;margin-top:10px">${ic('legenda')} Gerar legendas</button>`;
    else h = `<button data-b="verDuvidas">Conferir fala e comparar roteiro</button><h4>Legendas <span><button data-b="gerarLeg">Gerar de novo</button></span></h4>${chips('lEstilo', EST_LEG, L.estilo)}${chips('lppl', [[1, '1 palavra'], [2, '2'], [3, '3'], [4, '4'], [6, '6']], L.ppl)}
      ${sl('lTam', 'Tamanho', 40, 160, 1, L.tam, v => Math.round(v))}${sl('lY', 'Altura', .1, .92, .005, L.y)}${chips('lCaixa', [[true, 'CAIXA ALTA'], [false, 'Como falado']], L.caixaAlta)}
      <p class="nota" style="margin-top:10px">Cor do texto</p>${paleta('lCor', L.cor)}<p class="nota">Cor da palavra falada</p>${paleta('lCorAtiva', L.corAtiva)}
      ${L.estilo !== 'editorial' ? `<p class="nota">Fonte</p><div class="fontes">${FONTES.map((ft, i) => `<button class="fonte${L.fonte === i ? ' on' : ''}" data-lfonte="${i}" style="font:${ft[1]} 18px '${ft[0]}'">${ft[2]}</button>`).join('')}</div>` : ''}
      ${(() => { const su = P.palavras.filter(w => w.sug), au = P.palavras.filter(w => w.trocada); return (su.length ? '<h4 style="margin-top:14px">Sugestões de correção</h4>' + su.map(w => `<div class="row2" style="align-items:center"><span class="nota" style="flex:1">${fmt(w.de)}s · ${esc(w.w)} → <b>${esc(w.sug)}</b></span><button data-b="sugSim" data-w="${w.id}">Aceitar</button><button data-b="sugNao" data-w="${w.id}">Manter</button></div>`).join('') : '')
  + (au.length ? `<p class="nota">${au.length} palavra(s) trocada(s) por correção aprendida. Para desfazer, corrija no texto abaixo: isso conta como recusa.</p>` : ''); })()}
      <h4 style="margin-top:14px">Corrigir o texto</h4><div class="leglist">${(P.palavras.forEach(w => { if (!w.id) w.id = novoId('w'); }), grupos()).map((g, k) => `<div class="legit"><small>${fmt(g.de)}s${g.ps.some(duvidaFala)?'<br><b style="color:#cef3a2">Rever</b>':''}</small><textarea rows="1" data-g="${k}" data-ids="${g.ps.map(w => w.id).join(',')}" data-a="${g.ps[0].de}" data-b="${g.ps[g.ps.length - 1].ate}">${esc(g.ps.map(w => w.w).join(' '))}</textarea></div>`).join('')}</div>
      ${(() => { const a = Object.entries(aprLer()); return a.length ? '<h4 style="margin-top:14px">Correções aprendidas</h4><p class="nota">Viram troca automática depois de 3 projetos; antes disso aparecem como sugestão.</p>' + a.map(([k, p]) => `<div class="row2" style="align-items:center"><span class="nota" style="flex:1">${esc(p.de)} → <b>${esc(p.para)}</b> · ${p.projetos.length >= 3 && !p.recusas ? 'automática' : p.projetos.length + ' de 3'}${p.recusas ? ' · 1 recusa' : ''}</span><button data-b="aprApagar" data-k="${esc(k)}">Apagar</button></div>`).join('') : ''; })()}`; }
  else if (f === 'musica') { const mu = P.musica;
    h = !mu ? `<h4>Música</h4><p class="nota">Escolha um arquivo de áudio (ou um vídeo, para usar só o som dele).</p><button class="exp" data-b="escolherMusica" style="width:100%;justify-content:center">${ic('musica')} Escolher música</button>`
      : `<h4>Música <button data-b="escolherMusica">Trocar</button></h4>${sl('mVol', 'Volume', 0, 1.5, .05, mu.vol, v => Math.round(v * 100) + '%')}${sl('mIn', 'Entrar suave', 0, 4, .1, mu.fIn, v => fmt(v) + 's')}${sl('mOut', 'Sair suave', 0, 6, .1, mu.fOut, v => fmt(v) + 's')}
        <div class="row2"><button data-b="mAqui">Começa aqui</button><button data-b="mBaixar">Baixar o som dos takes</button></div><p class="nota">Na linha do tempo: arraste a faixa para mudar onde entra; puxe as bordas para cortar.</p>`; }
  else if (f === 'story') { const take=alvoVisual('story'), S={kwEstilo:'cena',kwMax:-1,...P.story,...luzDoTake(take)}, tem = P.palavras.length;
    takePainelStory=take?.id;
    h = `<button class="exp" data-b="roteiroBroll" style="width:100%;justify-content:center;margin-bottom:14px">${ic('texto')} Story com B-roll</button><h4>Story com fala</h4><p class="nota">Em cena combina a fala com a luz e o espaço do take. Em Auto, a legenda pode ficar sozinha.</p>
      <p class="nota">Luz de fundo</p>${botoesVisuais('story',take)}${chips('retrato',[[false,'Original'],[true,'Retrato, bordas escuras']],!!S.retrato)}
      ${S.retrato ? `<p class="nota">Foco da luz</p>${chips('foco',[['esquerda','Esquerda'],['centro','Centro'],['direita','Direita']],S.foco||'centro')}
      <p class="nota">Sombra no fundo</p>${chips('densidade',[['suave','Suave'],['media','Média'],['intensa','Intensa']],S.densidade||'media')}` : ''}
      <p class="nota">Estilo da palavra-chave</p>${chips('kwEstilo', Object.entries(KW).map(([k, v]) => [k, v.nome]), S.kwEstilo)}
      <p class="nota">Quantas palavras-chave</p>${chips('kwMax', [[-1, 'Auto'], [0, 'Nenhuma'], [1, '1'], [2, 'Até 2'], [3, 'Até 3']], S.kwMax)}
      <button class="exp" data-b="aplicarStory" style="width:100%;justify-content:center;margin-top:10px">${ic('story')} ${tem ? 'Refazer o story' : 'Montar o story'}</button>
      ${tem ? '<div class="row2"><button data-b="soPalavras">Refazer destaques com a legenda atual</button></div>' : ''}`; }
  else if (f === 'exportar') { const e = expCalc();
    h = `<h4>Exportar</h4><p class="nota">Resolução</p>${chips('expRes', EXP_RES, e.res)}<p class="nota">Quadros por segundo</p>${chips('expFps', EXP_FPS, e.fps)}<p class="nota">Qualidade (bitrate)</p>${chips('expQ', EXP_Q, e.q)}
      <p class="nota" style="margin-top:10px">Sai em <b>${e.w} × ${e.h}</b>, ${e.fps} quadros por segundo, ${(e.bps / 1e6).toFixed(0)} Mbps, MP4 (H.264, áudio conforme o aparelho). Arquivo de cerca de <b>${e.mb < 10 ? e.mb.toFixed(1) : Math.round(e.mb)} MB</b> para ${Math.round(total())} s de vídeo.</p>
      <button class="exp" data-b="exportarAgora" style="width:100%;justify-content:center;margin-top:6px;padding:14px">${ic('exportar')} Exportar vídeo</button>
      <h4 style="margin-top:16px">Prévia no editor</h4>
      ${chips('previa', [['leve','Leve · 20 fps'],['alta','Alta · 60 fps']], previaAlta ? 'alta' : 'leve')}
      <p class="nota">Ao pausar, a imagem volta à resolução alta. A prévia não altera o arquivo exportado.</p>
      ${(() => { const it = PD.conferir(P, layout(), total()).filter(i => i.estado === 'aviso'); return it.length ? '<h4 style="margin-top:14px">Antes de exportar</h4>' + conferenciaHtml(it) : ''; })()}`; }
  else if (f === 'antesDepois' && o && ehAD(o)) h = `<h4>Antes e depois</h4>${chips('adEstilo', AD_ESTILOS, o.ad.estilo)}${sl('adDur', 'Duração', 1.5, 10, .1, o.fim - o.ini, v => fmt(v) + 's')}
      <div class="row2"><button data-b="adTrocar">Trocar antes e depois</button><button data-b="adRotulos">${P.textos.some(t => t.ad?.clip === o.id) ? 'Tirar ANTES e DEPOIS' : 'Pôr ANTES e DEPOIS'}</button></div>
      <p class="nota">Antes e depois fica parado, sem zoom (regra do Video Studio). Os rótulos são textos comuns: toque neles para mudar fonte, cor e lugar.</p>`;
  else if (f === 'brollTempo' && o) h = `<h4>B-roll por cima</h4>${chips('bDur', [[1, '1 s'], [1.5, '1,5 s'], [2, '2 s'], [2.5, '2,5 s'], [3, '3 s'], [4, '4 s']], Math.round((o.ate - o.de) * 10) / 10)}
      ${sl('bFade', 'Entrar e sair suave', 0, .6, .05, o.fade ?? .15, v => fmt(v) + 's')}<div class="row2"><button data-b="bAqui">Começa aqui (${fmt(st.t)}s)</button><button data-b="bTrecho">Trecho do vídeo: ${fmt(o.ini)}s</button></div>
      <p class="nota">O B-roll entra mudo sobre o take. Na linha do tempo, arraste para mudar o lugar e puxe as bordas para escolher o trecho.</p>`;
  else if (f === 'padrao') { const D = PD.padrao(P), G = D.gancho, it = PD.conferir(P, layout(), total());
    h = `<h4>Padrão do Video Studio</h4><p class="nota">Gancho de abertura</p>${chips('gAtivo', [[true, 'Gancho ligado'], [false, 'Desligado']], G.ativo)}
      ${G.ativo ? chips('gPartes', [['zoom', (G.zoom ? ic('ok') : '') + 'Zoom no rosto'], ['antecipacao', (G.antecipacao ? ic('ok') : '') + 'Som até o corte'], ['impacto', (G.impacto ? ic('ok') : '') + 'Impacto no corte']], '') + sl('gForca', 'Força do zoom', .05, .35, .01, G.forca, v => '+' + Math.round(v * 100) + '%') : ''}
      <p class="nota" style="margin-top:10px">Ritmo: zoom nas palavras fortes (a cada 2 a 3 s)</p>${P.palavras.length ? chips('rAtivo', [[true, 'Ritmo ligado'], [false, 'Desligado']], !!P.ritmo?.ativo) + (P.ritmo?.ativo ? sl('rForca', 'Força do zoom', .05, .3, .01, P.ritmo.forca, v => '+' + Math.round(v * 100) + '%') + chips('rSom', [[false, 'Sem som'], [true, 'Som no zoom']], !!P.ritmo.som) + `<div class="row2"><button data-b="rGerar">Gerar de novo</button><button data-b="rAqui">Zoom aqui (${fmt(st.t)}s)</button></div><div style="margin-top:6px">${P.ritmo.eventos.map((e, k) => `<div style="display:flex;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid #ffffff12"><small style="min-width:46px;opacity:.7">${fmt(e.t)}s</small><span style="flex:1;font-size:13px">${esc(e.w || 'zoom manual')}</span><button data-b="rTirar:${k}" style="font-size:12px;padding:6px 10px">Tirar</button></div>`).join('')}</div>` : '') : `<p class="nota">Precisa da legenda: é ela que diz quais palavras são fortes.</p><button data-b="conf:legenda" style="width:100%">Gerar legenda</button>`}
      <p class="nota" style="margin-top:10px">Sons do padrão (os que você escolheu no Mac, ficam guardados neste aparelho)</p>${PD.SONS.map(([id, nome, arq]) => `<label class="chip${SB[id] ? ' on' : ''}" style="display:flex;justify-content:space-between;margin:4px 0"><span>${nome}: ${SB[id] ? 'pronto' : 'escolher ' + arq}</span><input type="file" accept="audio/*" data-som="${id}" hidden></label>`).join('')}<p class="nota">Os arquivos estão no iCloud Drive, pasta Media Studio sons. Sem eles, o gancho fica só com o zoom: o programa não inventa som.</p>
      <p class="nota" style="margin-top:10px">Respiro depois do gancho (padrão Black Friday 4)</p><button data-b="respiro" style="width:100%">${P.clipes.some(c => c.respiro) ? 'Trocar o B-roll do respiro' : 'Pôr respiro: 1,2 s de B-roll com título'}</button>
      <p class="nota" style="margin-top:10px">Voz</p>${chips('vAuto', [[true, 'Volume da fala automático'], [false, 'Volume original']], P.padrao?.voz?.auto !== false)}
      <p class="nota">Timbre do áudio principal</p>${chips('vSuave', [[false,'Natural'],[true,'Suavizar agudos']], !!P.padrao?.voz?.suave)}
      <div class="row2"><button data-b="limparFala">Limpar a fala: cortar pausas e erros</button></div>
      <p class="nota" style="margin-top:10px">Música quando há fala</p>${chips('dAtivo', [[true, 'Abaixa na fala'], [false, 'Volume fixo']], D.duck.ativo)}${D.duck.ativo ? sl('dNivel', 'Volume da música na fala', .1, .8, .01, D.duck.nivel, v => Math.round(v * 100) + '%') : ''}
      <p class="nota" style="margin-top:10px">Prévia</p>${chips('zonas', [[true, 'Mostrar zonas do Instagram'], [false, 'Esconder']], D.zonas)}
      <h4 style="margin-top:14px">Conferência das regras <small style="opacity:.6;font-weight:400">${PD.resumo(it)}</small></h4>${conferenciaHtml(it)}`; }
  else if (f === 'formato') h = `<h4>Formato</h4>${chips('formato', Object.keys(FORMATOS).map(k => [k, k + (k === '9:16' ? ' · Reels e story' : k === '4:5' ? ' · feed' : k === '1:1' ? ' · quadrado' : ' · horizontal')]), P.formato)}`;
  el.innerHTML = `<button class="puxador" data-b="fecharP">${ic('baixo')}<span>Voltar à linha do tempo</span></button><button class="fecharP" data-b="fecharP" title="Fechar">${ic('ok')}</button>` + h;
  if(f==='luzCena'){
    for(const linha of el.querySelectorAll('.chips')){
      linha.style.flexWrap='wrap';linha.style.gap='6px';
      for(const b of linha.children){b.style.minHeight='40px';b.style.flex='1 0 auto'}
    }
  }
  if (f === 'cor' && o) {
    miniLooks(o);
    const ativo=el.querySelector('.look.on');if(ativo)$('looks').scrollLeft=Math.max(0,ativo.offsetLeft-$('looks').clientWidth*.45);
  }
}
function conferenciaHtml(it) { // lista da conferência; o botão leva à ferramenta que resolve
  const cor = { ok: '#9be38a', aviso: '#ffcf6b', olho: '#9fb4ff' }, nome = { ok: 'ok', aviso: 'atenção', olho: 'no olho' }, ir = { legenda: 'Gerar legenda', dividir: 'Dividir o take', gancho: 'Ligar o gancho', padrao: 'Abrir Padrão', zonas: 'Ver zonas', ritmo: 'Gerar ritmo' };
  return `<div class="conf">${it.map(i => `<div style="display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px solid #ffffff14"><b style="color:${cor[i.estado]};min-width:62px;font-size:12px">${nome[i.estado]}</b><span style="flex:1;font-size:13px">${esc(i.detalhe)}</span>${i.acao && i.estado === 'aviso' ? `<button data-b="conf:${i.acao}" style="font-size:12px">${ir[i.acao]}</button>` : ''}</div>`).join('')}</div>`;
}
function atualizarPainelLeve() { // durante o gesto, só os números do enquadramento/texto
  if (!st.painel || !['enquadrar', 'editarTexto'].includes(st.painel)) return; const o = selObj(); if (!o) return;
  $('painel').querySelectorAll('input[type=range]').forEach(r => { const k = r.dataset.k, v = k === 'rotT' ? o.rot : o[k]; if (v !== undefined && k !== 'ondaToque') { r.value = v; } });
}
function miniLooks(c) {
  const v = V[c.id]; if (!v || v.readyState<2 || !gl || gl.isContextLost()) return; const src = quadroDe(v, 0, 640); if (!src) return;

  $('looks').querySelectorAll('canvas').forEach(cv => {
    const i=+cv.parentElement.dataset.look;
    gl.viewport(0, 0, glc.width, glc.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const amostra={...c};escolherCor(amostra,i);pintarCamada(src,amostra,{});
    const g = cv.getContext('2d'), s = Math.max(cv.width / W, cv.height / H); g.drawImage(glc, (cv.width - W * s) / 2, (cv.height - H * s) / 2, W * s, H * s);
  });
  desenhar();
}
$('painel').addEventListener('change', e => { const el = e.target; if (el.dataset.g === undefined || el.dataset.orig === undefined) return;
  aprender(el.dataset.orig, el.value); el.dataset.orig = el.value; });
$('painel').addEventListener('input', e => {
  const k = e.target.dataset.k, o = selObj();
  if(o?.roteiro&&['rotT','de','ate','x','y'].includes(k))soltarCena(o);
  if(o?.kw&&['tam','rotT','larg','potencia','cor','cor2','de','ate','x','y'].includes(k))fixarDestaque(o);
  if (e.target.id === 'pTexto' && o) { fixarDestaque(o); o.texto = e.target.value; if(o.roteiro){Object.assign(o.roteiro,intencaoBR(o.texto));delete o.roteiro.plano;delete o.profundidade;} desenharTL(); pedirDesenho(); clearTimeout(st.tCommit); st.tCommit = setTimeout(commit, 600); return; }
  if (e.target.dataset.g !== undefined) { if (e.target.dataset.orig === undefined) e.target.dataset.orig = e.target.defaultValue; editarTrecho(e.target); clearTimeout(st.tCommit); st.tCommit = setTimeout(() => { commit(); desenharTL(); }, 600); return; }
  if (!k) return;
  const v = e.target.type === 'range' ? +e.target.value : e.target.value;
  const out = e.target.parentElement.querySelector('output'); if (out) out.textContent = e.target.nextElementSibling?.textContent ?? '';
  if(k==='forcaCor')regularCor(o,v);
  else if(k.startsWith('amb.')) o.ambiente[k.slice(4)]=v;
  else if(k.startsWith('ambFim.')) o.ambiente.fim[k.slice(7)]=v;
  else if (k.startsWith('adj.')) { o.adj[k.slice(4)] = v; }
  else if (k === 'rotT') o.rot = v; else if (k === 'trd') o.tr.d = v;
  else if (k === 'lTam') P.leg.tam = v; else if (k === 'lY') { P.leg.y = v; P.leg.yManual = true; }
  else if (k === 'adDur') { o.fim = o.ini + v; rotulosAD(o, false); desenharTL(); } else if (k === 'bFade') o.fade = v;
  else if (k === 'rForca') P.ritmo.forca = v;
  else if (k === 'gForca') PD.padrao(P).gancho.forca = v; else if (k === 'dNivel') PD.padrao(P).duck.nivel = v;
  else if (k === 'mVol') P.musica.vol = v; else if (k === 'mIn') P.musica.fIn = v; else if (k === 'mOut') P.musica.fOut = v;
  else if (k === 'lCor' || k === 'lCorAtiva') P.leg[k === 'lCor' ? 'cor' : 'corAtiva'] = v;
  else if(o&&['luzForca','luzDist','potencia'].includes(k)){o[k]=v;if(st.painel==='luzCena')distribuirVisual('luzCena',o)}
  else if (o && (k in o || k === 'ondaToque')) o[k] = v;
  if (out) { const f = { ondaToque: x => x.toFixed(2) + ' s', vel: x => x.toFixed(2) + 'x', vol: x => Math.round(x * 100) + '%', zoom: x => x.toFixed(2) + 'x', rot: x => Math.round(x) + '°', rotT: x => Math.round(x) + '°', tam: x => Math.round(x), lTam: x => Math.round(x), mVol: x => Math.round(x * 100) + '%' }[k];
    if (k === 'rForca') out.textContent = '+' + Math.round(v * 100) + '%'; else if (k === 'adDur') out.textContent = fmt(v) + 's'; else if (k === 'bFade') out.textContent = fmt(v) + 's'; else
    if (k === 'gForca') out.textContent = '+' + Math.round(v * 100) + '%'; else if (k === 'dNivel') out.textContent = Math.round(v * 100) + '%'; else
    out.textContent = f ? f(v) : ['fIn', 'fOut', 'trd', 'mIn', 'mOut'].includes(k) ? fmt(v) + 's' : Math.round(v * 100); }
  if(k==='forcaCor'){
    for(const el of $('painel').querySelectorAll('input[data-k^="adj."]')){
      el.value=o.adj[el.dataset.k.slice(4)];el.parentElement.querySelector('output').textContent=Math.round(el.value*100);
    }
    if(out)out.textContent=Math.round(v*100)+'%';
  }
  if(k==='forcaCor'||k.startsWith('adj.')||k.startsWith('amb.')||k.startsWith('ambFim.')||k==='trd')distribuirVisual(st.painel,o,k);
  if (['vel', 'trd'].includes(k)) desenharTL();
  if (k === 'vel' || k === 'trd') irPara(st.t); else pedirDesenho();
  clearTimeout(st.tCommit); st.tCommit = setTimeout(commit, 500);
});
$('painel').addEventListener('click', e => {
  const o = selObj(), b = e.target.closest('button'); if (!b) return;
  if(b.dataset.alcance){
    const painel=st.painel,alvo=alvoVisual(painel);
    if(!alvo)return;
    const todos=b.dataset.alcance==='todos';
    if(todos===emTodos(painel,alvo))return;
    alcanceVisual=todos?{painel,alvo}:null;
    if(todos){
      if(painel==='story')P.story ||= {kwEstilo:'cena',kwMax:-1};
      if(temVisual(painel,alvo)){distribuirVisual(painel,alvo);commit();desenharTL();pedirDesenho();}
    }
    atualizarPainel();return;
  }
  if (b.dataset.b === 'sugSim' || b.dataset.b === 'sugNao') { const w = P.palavras.find(x => x.id === b.dataset.w); if (w) { if (b.dataset.b === 'sugSim') { const antes = w.w; w.w = w.sug; w.conferida=true; aprender(antes, w.w); } delete w.sug; commit(); desenharTL(); pedirDesenho(); atualizarPainel(); } return; }
  if (b.dataset.b === 'aprApagar') { const a = aprLer(); delete a[b.dataset.k]; aprSalvar(a); atualizarPainel(); return; }
  if (b.dataset.c === 'comp') return composicaoClipe(o, b.dataset.v);
  if (b.dataset.c) { const k = b.dataset.c, raw = b.dataset.v, v = raw === 'true' ? true : raw === 'false' ? false : isNaN(+raw) ? raw : +raw;
    if (k === 'previa') {
      previaAlta = raw === 'alta';
      if (st.tocando) ajustarTela(previaAlta ? 1 : 1 / 3);
      return atualizarPainel();
    }
    if (k === 'plano') return escolherPlano(o,v);
    if(k==='criarLuz')return novoLetreiro(v);
    if(o?.kw&&['anim','estilo','fonte','caixaAlta','cor','atras','saida','alinh','caber'].includes(k))fixarDestaque(o);
    if (k === 'anim' && (v === 'onda'||LT.emissor({anim:v})) && ['oco','janela'].includes(o.estilo)) o.estilo = 'suave';
    if (k === 'estilo' && (v === 'oco' || v === 'janela') && (o.anim === 'onda'||LT.emissor(o))) o.anim = 'nenhuma';
    if (k === 'estilo' && v === 'oco') { soltarCena(o);delete o.poligono;if(o.roteiro){delete o.roteiro.trilha;delete o.roteiro.automatico;delete o.roteiro.box;delete o.roteiro.superficie;} if (o.kw) { delete o.kw; o.manual = true; } }
    if(k==='ambModo'){ if(v==='off') delete o.ambiente; else o.ambiente=novoAmbiente(v,o.ambiente); }
    else if(k==='ambMover'){ const a=o.ambiente; a.fim=v?{x:a.x,y:a.y}:null; }
    else if (k === 'volP') o.vol = v; else if (k === 'tr') o.tr.tipo = v; else if (k === 'formato') mudarFormato(v);
    else if (k === 'expRes' || k === 'expFps' || k === 'expQ') { const o = expOp(); o[{ expRes: 'res', expFps: 'fps', expQ: 'q' }[k]] = k === 'expFps' ? +raw : raw; ls('ms-video-exp', JSON.stringify(o)); rotuloSaida(); return atualizarPainel(); }
    else if (k === 'olhos') { o.olhos = raw || null; olhosUlt = null; if (raw) detectorRosto(); }
    else if (k === 'kit') { const K = KIT[v]; if (K) { const { nome, ...campos } = K; Object.assign(o, campos, { kit: v, cor: '#ffffff', x: .5 }); } }
    else if (k === 'adEstilo') { o.ad.estilo = v; rotulosAD(o, false); } else if (k === 'bDur') { const md = M[o.media]?.dur || 60; o.ate = o.de + Math.min(v, (md - o.ini) / (o.vel || 1)); }
    else if (k === 'gAtivo') { PD.padrao(P).gancho.ativo = v; } else if (k === 'gPartes') { const G = PD.padrao(P).gancho; G[raw] = !G[raw]; }
    else if (k === 'vAuto') { PD.padrao(P).voz = { ...P.padrao.voz, auto: v }; }
    else if (k === 'rAtivo') { if (v && !P.ritmo?.eventos?.length) PD.gerarRitmo(P, layout(), total(), pesoKW); else P.ritmo.ativo = v; } else if (k === 'rSom') P.ritmo.som = v;
    else if (k === 'vSuave') { const pad=PD.padrao(P);pad.voz={...pad.voz,suave:v}; }
    else if (k === 'dAtivo') PD.padrao(P).duck.ativo = v; else if (k === 'zonas') PD.padrao(P).zonas = v;
    else if (['retrato','foco','densidade'].includes(k)) { P.story=P.story||{kwEstilo:'cena',kwMax:-1};const c=alvoVisual('story');if(c){c.luzStory={...luzDoTake(c),[k]:v};distribuirVisual('story',c);}else P.story[k]=v; }
    else if (k === 'kwEstilo' || k === 'kwMax') { P.story = P.story || { kwEstilo: 'cena', kwMax: -1 }; P.story[k] = v; if (P.palavras.length) aplicarPalavrasChave(); }
    else if (k === 'lEstilo') { P.leg.estilo = v; if (v === 'padrao') { P.leg.fonte = F_LEG; P.leg.tam = 56; P.leg.caixaAlta = false; } } else if (k === 'lppl') P.leg.ppl = v; else if (k === 'lCaixa') P.leg.caixaAlta = v; else if (k === 'modelo') st.modelo = v;
    else if (k === 'modo') { o.modo = v; o.zoom = 1; o.x = 0; o.y = 0; } else o[k] = v;
    if(st.painel==='luzCena')distribuirVisual('luzCena',o);
    if(['ambModo','ambMover','tr'].includes(k))distribuirVisual(st.painel,o,k);
    commit(); atualizarPainel(); desenharTL(); irPara(st.t); return; }
  if (b.dataset.cor) { const k = b.dataset.cor, v = b.dataset.v; if (k === 'lCor') P.leg.cor = v; else if (k === 'lCorAtiva') P.leg.corAtiva = v; else o[k] = v; commit(); atualizarPainel(); pedirDesenho(); return; }
  if (b.dataset.look) { const i = +b.dataset.look; escolherCor(o,i); distribuirVisual('cor',o); commit(); atualizarPainel(); pedirDesenho(); return; }
  if (b.dataset.fonte) { o.fonte = +b.dataset.fonte; commit(); atualizarPainel(); pedirDesenho(); return; }
  if (b.dataset.lfonte) { P.leg.fonte = +b.dataset.lfonte; commit(); atualizarPainel(); pedirDesenho(); return; }
  const a = b.dataset.b; if (!a) return;
  if(a==='guardarDirecao'||a==='esquecerDirecao')return guardarDirecao(o,a==='esquecerDirecao');
  if (a === 'fecharP') return fecharPainel();
  if (a === 'centrar') { o.x = 0; o.y = 0; o.rot = 0; o.zoom = 1; }
  else if (a === 'girar90') o.rot = ((Math.round(o.rot / 90) * 90 + 90 + 180) % 360) - 180;
  else if (a === 'tirarBordas') { if(P.story)delete P.story.retrato; P.clipes.forEach(c=>{if(c.luzStory)c.luzStory.retrato=false}); }
  else if (a === 'todosEnq') P.clipes.forEach(c => { c.modo = o.modo; c.fundo = o.fundo; c.zoom = o.zoom; c.x = o.x; c.y = o.y; c.rot = o.rot; });
  else if (a === 'zerarCor') { escolherCor(o,0); distribuirVisual('cor',o); }
  else if (a === 'deAqui') { o.de = Math.min(st.t, o.ate - .2); delete o.ad; delete o.respiro; } else if (a === 'ateAqui') { o.ate = Math.max(st.t, o.de + .2); delete o.ad; delete o.respiro; }
  else if (a === 'todoVideo') { o.de = 0; o.ate = total(); delete o.ad; }
  else if (a === 'adTrocar') { [o.media, o.depois] = [o.depois, o.media]; }
  else if (a === 'adRotulos') { const tem = P.textos.some(t => t.ad?.clip === o.id); if (tem) P.textos = P.textos.filter(t => t.ad?.clip !== o.id); else rotulosAD(o, true); }
  else if (a === 'bAqui') { const d = o.ate - o.de; o.de = Math.min(st.t, Math.max(0, total() - .3)); o.ate = o.de + d; }
  else if (a === 'bTrecho') { const md = M[o.media]?.dur || 0, d = (o.ate - o.de) * (o.vel || 1); o.ini = o.ini + 1 + d > md ? 0 : o.ini + 1; } else if (a === 'centrarT') { o.x = .5; o.y = .5; o.rot = 0; }
  else if (a === 'gerarLeg') return gerarLegendas();
  else if (a === 'roteiroBroll') { fecharPainel();return abrirBroll(); }
  else if (a === 'aplicarStory') return modoStory();
  else if (a === 'exportarAgora') return exportarAgora();
  else if (a === 'testeAparelho') return testeDoAparelho();
  else if (a.startsWith('conf:')) { const q = a.slice(5); // atalhos da conferência
    if (q === 'legenda') { selecionar({ tipo: 'legenda' }); return abrirPainel('legenda'); }
    if (q === 'gancho') { PD.padrao(P).gancho.ativo = true; }
    else if (q === 'zonas') { PD.padrao(P).zonas = true; }
    else if (q === 'dividir') { const L = layout(); irPara(L[0].ini + Math.min(4, L[0].d / 2)); selecionar({ tipo: 'clipe', id: L[0].c.id }); return status('Agulha a 4 s do primeiro take: toque em Dividir para fechar o gancho aqui.'); }
    else if (q === 'padrao') { return abrirPainel('padrao'); }
    else if (q === 'ritmo') { PD.gerarRitmo(P, layout(), total(), pesoKW); } }
  else if (a === 'respiro') { return $('arqRespiro').click(); }
  else if (a === 'limparFala') { const junt = juntarPedacos(); if (junt) reg('limpar a fala: ' + junt + ' corte(s) antigos desfeitos antes de limpar de novo');
    if (junt || !P.palavras.length) { commit(); limparVideos(); P.falaLimpa = false; return gerarLegendas(); }
    progresso('Legendas', 'Ouvindo onde a fala para…', 0); return envelopeDaLinha().then(env => { progresso(); status(txtLimpeza(limparFalaAgora(env)).trim(), false, 7000); }); }
  else if (a === 'cortarPausas') { const n = PD.cortarPausas(P, layout()); limparVideos(); status(n ? n + ' pausa(s) cortada(s). Desfazer volta como estava.' : 'Nenhuma pausa acima de 0,5 s.'); if (P.ritmo?.ativo) PD.gerarRitmo(P, layout(), total(), pesoKW); }
  else if (a === 'rGerar') { PD.gerarRitmo(P, layout(), total(), pesoKW); status(P.ritmo.eventos.length + ' zooms no ritmo.'); }
  else if (a === 'rAqui') { P.ritmo.eventos = P.ritmo.eventos.filter(e => Math.abs(e.t - st.t) >= .3); P.ritmo.eventos.push({ t: st.t, w: '', manual: true }); P.ritmo.eventos.sort((x, y) => x.t - y.t); }
  else if (a.startsWith('rTirar:')) { P.ritmo.eventos.splice(+a.slice(7), 1); }
  else if (a === 'verDuvidas') return revisarTrechos();
  else if (a === 'soPalavras') { aplicarPalavrasChave(); resumoStory(); }
  else if (a === 'escolherMusica') return $('arqMusica').click();
  else if (a === 'mAqui') P.musica.de = st.t;
  else if (a === 'mBaixar') P.clipes.forEach(c => c.vol = Math.min(c.vol, .35));
  commit(); atualizarPainel(); desenharTL(); irPara(st.t);
});

function soltarCena(tx){
  const r=tx?.roteiro;
  if(!r)return;
  if(r.plano){
    delete r.trilha;delete r.box;delete r.superficie;delete r.automatico;
  }
  delete r.maos;delete r.partida;delete r.chegada;delete r.plano;delete tx.profundidade;
}
// O objeto é um contorno fixo na tela. Nenhum modelo roda para essa opção.
function aplicarPlano(tx, plano, pontos) {
  soltarCena(tx);
  if(tx.roteiro){delete tx.roteiro.trilha;delete tx.roteiro.automatico;delete tx.roteiro.box;delete tx.roteiro.superficie;tx.roteiro.dir=1;}
  if (tx.kw) { delete tx.kw; tx.manual = true; }
  tx.atras = plano === 'pessoa';
  if (plano === 'objeto') tx.poligono = pontos;
  else delete tx.poligono;
  if (tx.estilo === 'oco' && !tx.atras) tx.estilo = 'suave';
  commit(); atualizarTudo(); irPara(st.t);
}
function escolherPlano(tx, plano) {
  parar();
  if (st.t < tx.de || st.t >= tx.ate) irPara(Math.min(tx.de+.4,(tx.de+tx.ate)/2));
  if (plano !== 'objeto') return aplicarPlano(tx,plano);
  const dialog = $('objetoVideo'), cv = $('contornoVideo'), g = cv.getContext('2d');
  const pontos = [...(tx.poligono || [])];
  cv.width = tela.width; cv.height = tela.height;
  const redesenhar = () => {
    g.drawImage(tela,0,0,cv.width,cv.height);
    const escala = cv.width / Math.max(1,cv.clientWidth);
    g.lineWidth = 2*escala; g.strokeStyle = '#ccff74'; g.fillStyle = '#ccff7433';
    g.beginPath();
    for (const [x,y] of pontos) g.lineTo(x*cv.width,y*cv.height);
    g.closePath(); g.stroke(); g.fill();
    g.fillStyle = '#ccff74';
    for (const [x,y] of pontos) {
      g.beginPath(); g.arc(x*cv.width,y*cv.height,4*escala,0,Math.PI*2); g.fill();
    }
    $('aplicarObjeto').disabled = pontos.length < 3;
    $('menosPonto').disabled = !pontos.length;
  };
  cv.onclick = e => {
    const r = cv.getBoundingClientRect();
    pontos.push([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]);
    redesenhar();
  };
  $('menosPonto').onclick = () => { pontos.pop(); redesenhar(); };
  dialog.returnValue = '';
  dialog.onclose = () => {
    if (dialog.returnValue === 'ok' && pontos.length >= 3) aplicarPlano(tx,plano,pontos);
    cv.width = cv.height = 1;
    cv.onclick = $('menosPonto').onclick = dialog.onclose = null;
  };
  dialog.showModal(); redesenhar();
}

function novoTexto() {
  const T = total(), de = T ? Math.min(st.t, Math.max(0, T - .5)) : 0, ate = T ? Math.min(T, de + 3) : 3;
  const tx = { id: novoId('t'), texto: 'Seu texto aqui', fonte: 1, tam: 92, cor: '#ffffff', cor2: '#000000', estilo: 'sombra', alinh: 'center', caixaAlta: false, larg: .84, x: .5, y: .3, rot: 0, anim: 'subir', saida: 'sumir', de, ate: ate > de + .2 ? ate : de + 3 };
  P.textos.push(tx); commit(); st.sel = { tipo: 'texto', id: tx.id }; abrirPainel('editarTexto'); desenharTL(); desenhar();
  setTimeout(() => { const ta = $('pTexto'); ta && (ta.focus(), ta.select()); }, 60);
}
function dividir() {
  const o = selObj(), L = layout().find(l => l.c.id === o.id); if (!L) return;
  const r = st.t - L.ini; if (r < .1 || r > L.d - .1) return status('Leve a agulha para dentro do take, longe das bordas, para dividir.', true);
  const s = o.ini + r * o.vel, n = JSON.parse(JSON.stringify(o)); n.id = novoId('c'); n.ini = s; o.fim = s; n.tr = o.tr; o.tr = { tipo: 'nenhuma', d: .5 };
  P.clipes.splice(P.clipes.indexOf(o) + 1, 0, n); commit(); selecionar({ tipo: 'clipe', id: n.id }); irPara(st.t); status('Take dividido.');
}
function mudarFormato(f) { P.formato = f; [W, H] = FORMATOS[f]; ajustarTela(); }

/* ---------- legenda automática ---------- */
// Motores de fala, do melhor para o mais leve. Se o Safari derrubar a página com um deles aberto, o app passa sozinho
// para o seguinte e guarda a escolha no aparelho (o iPhone de Caio, Safari 26.6, cai com o onnxruntime novo).
const MOTORES = [{ motor: 'v2', modelo: 'base', palavra: true }, { motor: 'v2', modelo: 'tiny', palavra: true }, { motor: 'v3', modelo: 'tiny', palavra: false },
  { motor: 'v2', modelo: 'tiny', palavra: false }]; // última tentativa sem o custo do alinhamento palavra a palavra
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} return null; };
try { if (localStorage.getItem('ms-video-motor-v') !== '2') { localStorage.setItem('ms-video-motor-i', '0'); localStorage.setItem('ms-video-motor-v', '2'); } } catch {}   // a lista de motores mudou em 11/12: volta ao primeiro (base)
// Um índice antigo fora da lista podia impedir até uma nova tentativa manual.
const indiceMotor = n => Number.isInteger(+n) ? clamp(+n, 0, MOTORES.length - 1) : 0;
const motorAtual = () => indiceMotor(new URLSearchParams(location.search).get('motor') ?? ls('ms-video-motor-i'));
function ouvirNoWorker(audio, cfg) { // Whisper num worker: a memória do modelo volta inteira ao terminar
  return new Promise((ok, falha) => {
    let w; try { w = new Worker(new URL('celular/legenda-worker.js', import.meta.url), { type: 'module' }); } catch (e) { return falha(e); }
    const fim = (f, v) => { aoCancelar = null; try { w.terminate(); } catch {} f(v); };
    aoCancelar = () => fim(falha, new Error('cancelado'));
    w.onerror = e => fim(falha, new Error('worker: ' + (e.message || 'não abriu')));
    w.onmessage = ev => { const d = ev.data;
      if (d.baixando !== undefined) return progresso('Legendas', 'Baixando o modelo de fala (só na primeira vez)…', d.baixando);
      if (d.ouvindo !== undefined) return progresso('Legendas', 'Ouvindo a fala… parte ' + (d.k + 1) + ' de ' + d.n, d.ouvindo);
      if (d.etapa) { reg('legenda: ' + d.etapa + ' · ' + d.mb + ' MB'); if (/aberto$/.test(d.etapa)) progresso('Legendas', 'Abrindo o modelo de fala…', 1); return; }
      if (d.ok) { reg('legenda: pronta, ' + d.ws.length + ' palavras · ' + d.mb + ' MB'); return fim(ok, d.ws); }
      if (d.erro) fim(falha, new Error(d.erro)); };
    w.postMessage({ audio, modelo: cfg.modelo, base: new URL('celular/tf/', import.meta.url).href, motor: cfg.motor, semPalavra: !cfg.palavra }, [audio.buffer]);
  });
}
// Caio 10/12 02:35: o Desfazer não volta cortes feitos antes de fechar o app. "Limpar a fala" agora junta de novo os pedaços
// que a limpeza criou (mesmo take, id com sufixo 'p'), refaz a legenda e limpa outra vez com a regra nova.
function juntarPedacos() {
  const out = []; let n = 0;
  for (const c of P.clipes) { const u = out[out.length - 1];
    if (u && c.media === u.media && String(c.id).startsWith(String(u.id) + 'p') && c.ini >= u.fim - .01 && (c.vel || 1) === (u.vel || 1)) { u.fim = c.fim; u.fOut = c.fOut; u.tr = c.tr; n++; }
    else out.push(c); }
  if (n) P.clipes = out; return n;
}
async function envelopeDaLinha() { // som da linha do tempo a 16 kHz, só para achar onde está quieto
  try { const T = total(), OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; await prepararAudio();
    const oc = new OC(1, Math.ceil(T * 16000) + 1, 16000); agendarAudio(oc, 0, 0, oc.destination, { semMusica: true }); const sb = await oc.startRendering(); return PD.envelopeDe(sb.getChannelData(0)); }
  catch (e) { reg('envelope do som falhou: ' + (e?.message || e)); return null; }
}
function limparFalaAgora(env) { // pausas detectadas pelo som e erros de fala (tentativa repetida, começo abandonado, éé/hum), sempre onde o som está quieto
  const r = PD.limparFala(P, layout, env); P.falaLimpa = true; P.cortesFala = {pausas:r.pausas, erros:r.erros}; limparVideos();
  for (const x of r.lista || []) reg('corte de erro (' + x.motivo + ') ' + x.iv[0].toFixed(2) + '–' + x.iv[1].toFixed(2) + ' s');
  if (!env) reg('fala limpa sem o envelope do som (cortes só pelas palavras)');
  if (P.ritmo?.ativo) PD.gerarRitmo(P, layout(), total(), pesoKW);
  reg('fala limpa: ' + r.erros + ' erro(s), ' + r.pausas + ' pausa(s)'); commit(); atualizarTudo(); return r;
}
const txtLimpeza = r => !r ? '' : (r.erros || r.pausas) ? ' Cortei ' + [r.erros ? r.erros + (r.erros > 1 ? ' erros de fala' : ' erro de fala') : '', r.pausas ? r.pausas + (r.pausas > 1 ? ' pausas' : ' pausa') : ''].filter(Boolean).join(' e ') + ' (Desfazer volta como estava).' : ' Nenhuma pausa longa nem erro de fala para cortar.';
// A chave não entra no projeto, nos logs ou no armazenamento do navegador.
// Usa os tempos do Whisper. Troca apenas palavras 1:1 entre âncoras seguras.
// Mantém números, negações e repetições, inclusive quando o segundo modelo as omite.
function alinharRevisao(ws, texto) {
  const tokens = texto.trim().split(/\s+/);
  if (!tokens.length || tokens.length > 900 || ws.length > 900) return false;
  const normal = s => semAcento(s.toLowerCase()).replace(/[^a-z0-9]/g,'');
  const a = ws.map(x=>normal(x.w)), b = tokens.map(normal);
  const dp = Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
  for (let i=a.length-1;i>=0;i--) for (let j=b.length-1;j>=0;j--)
    dp[i][j] = a[i] && a[i]===b[j] ? 1+dp[i+1][j+1] : Math.max(dp[i+1][j],dp[i][j+1]);
  if (dp[0][0] < .55*Math.max(a.length,b.length)) return false;
  const protegido = x => /\d|^(nao|nem|sem|nunca|sim|menos|mais|zero|um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez)$/.test(x);
  let ant = -1, anterior = -1;
  for (let i=0,j=0;i<a.length && j<b.length;) {
    if (!a[i] || a[i]!==b[j]) {
      if (dp[i+1][j]>=dp[i][j+1]) i++; else j++;
      continue;
    }
    if (ant>=0 && i-ant===2 && j-anterior===2 && !protegido(a[i-1]) && !protegido(b[j-1])
      && a[i-1].length>=4 && b[j-1].length>=4 && dist(a[i-1],b[j-1])<=3) ws[i-1].w = tokens[j-1];
    if (!protegido(a[i])) ws[i].w = tokens[j];
    ant=i++; anterior=j++;
  }
  return true;
}

let chaveSessao = '', refinar = false;
$('motorLegenda').onclick = () => $('nuvem').showModal();
$('nuvem').onclose = () => { $('chaveLegenda').value = ''; };
$('nuvem').querySelector('form').onsubmit = e => {
  const acao = e.submitter?.value;
  if (acao === 'api') {
    const valor = $('chaveLegenda').value.trim();
    if (!valor) { e.preventDefault(); $('chaveLegenda').focus(); return; }
    chaveSessao = valor; refinar = $('refinar').checked;
  } else if (acao === 'local') chaveSessao = '';
  $('motorLegenda').textContent = chaveSessao ? 'Legenda · OpenAI nesta sessão' : 'Legenda · no aparelho';
};

function wav16(audio) {
  const buf = new ArrayBuffer(44 + audio.length * 2), v = new DataView(buf);
  function texto(i,s) { for (const c of s) v.setUint8(i++,c.charCodeAt(0)); }
  texto(0,'RIFF'); v.setUint32(4,buf.byteLength-8,true); texto(8,'WAVEfmt ');
  v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
  v.setUint32(24,16000,true); v.setUint32(28,32000,true);
  v.setUint16(32,2,true); v.setUint16(34,16,true);
  texto(36,'data'); v.setUint32(40,buf.byteLength-44,true);
  for (let i=0;i<audio.length;i++) v.setInt16(44+2*i,Math.max(-1,Math.min(1,audio[i]))*32767,true);
  return new Blob([buf],{type:'audio/wav'});
}
async function ouvirNuvem(audio) {
  if (!chaveSessao) return null;
  if (audio.length*2+44 > 24000000) {
    status('Áudio longo. Transcrevendo no aparelho.');
    return null;
  }
  progresso('Legendas','Transcrevendo com a OpenAI…',.25);
  const ctrl = new AbortController();
  aoCancelar = () => ctrl.abort();
  const timer = setTimeout(() => ctrl.abort(),60000);
  try {
    const body = new FormData();
    const arquivo = wav16(audio);
    body.append('file',arquivo,'fala.wav');
    body.append('model','whisper-1');
    body.append('language','pt');
    body.append('prompt','Português do Brasil. Dr. Caio Endlich, dermatologia, colágeno, laser de CO₂, bioestimulador, ultrassom microfocado, toxina botulínica.');
    body.append('response_format','verbose_json');
    body.append('timestamp_granularities[]','word');
    const res = await fetch('https://api.openai.com/v1/audio/transcriptions',{
      method:'POST', body, signal:ctrl.signal, redirect:'error',
      headers:{Authorization:'Bearer '+chaveSessao}
    });
    if (!res.ok) throw new Error();
    const {words} = await res.json();
    if (!words?.length || !words.every(x => typeof x.word === 'string' && x.word.trim() &&
      Number.isFinite(x.start) && Number.isFinite(x.end) && x.start>=0 && x.end>=x.start)) throw new Error();
    const ws = words.map(x => ({w:x.word.trim(),de:x.start,ate:x.end}));
    if (refinar && ws.length<=900) {
      progresso('Legenda','Conferindo a fala com GPT-4o…',.65);
      body.set('model','gpt-4o-transcribe');
      body.set('response_format','json');
      body.delete('timestamp_granularities[]');
      try {
        const segunda = await fetch('https://api.openai.com/v1/audio/transcriptions',{
          method:'POST',body,signal:ctrl.signal,redirect:'error',
          headers:{Authorization:'Bearer '+chaveSessao}
        });
        if (segunda.ok && alinharRevisao(ws,(await segunda.json()).text)) return {ws,fonte:'Whisper + GPT-4o'};
      } catch { if (cancelar) throw new Error('cancelado'); }
    }
    return {ws,fonte:'Whisper API'};
  } catch {
    if (cancelar) throw new Error('cancelado');
    status('Transcrição online indisponível. Tentando no aparelho.',true);
    return null;
  } finally { clearTimeout(timer); aoCancelar = null; }
}

// A revisão mantém os tempos do áudio original até confirmar a montagem.
// A seleção é uma triagem, não uma probabilidade de a frase estar correta.
const falaSensivel=k=>/^(nao|sem|nunca|nem|sim|menos|mais|um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|cem|mil|mg|ml|unidades)$|\d/.test(k);
function duvidaFala(w) {
  if(w.conferida)return false;
  const k=limparTermo(w.w);
  const sensivel=falaSensivel(k);
  return !!(w.sug||w.trocada||w.incerta||/^[\-‐]/u.test(w.w)||
    w.sinal<18||(!w.expressaoExata&&w.media<39)||(sensivel&&w.sinal<62));
}
function duvidasFala(ws,planos=[]) {
  const faixas=[];
  ws.forEach((w,i)=>{
    if(!duvidaFala(w))return;
    const f=faixas.at(-1);
    if(f&&i-f.b<=2&&w.ate-ws[f.a].de<3.4&&w.de-ws[f.b].ate<.62&&
       !ws.slice(f.b,i).some(x=>/[.!?]$/.test(x.w))&&
       !planos.some(x=>x.ini>ws[f.b].de&&x.ini<=w.de))f.b=i;
    else faixas.push({a:i,b:i});
  });
  return faixas;
}
// Usa as partes iguais como âncoras. O roteiro nunca substitui a fala sem um toque.
function compararRoteiro(ws,ref) {
  const tokens=ref.trim().split(/\s+/).filter(Boolean);
  const a=ws.map(w=>limparTermo(w.w)), b=tokens.map(limparTermo);
  if(!a.length||!b.length||Math.max(a.length,b.length)>1200)return null;
  const dp=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
    dp[i][j]=a[i]&&a[i]===b[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
  if(dp[0][0]<.55*Math.max(a.length,b.length))return null;
  const out=[];let u=0,v=0;
  function trecho(i,j){
    if(i===u&&j===v)return;
    let inicio=u,fim=i-1,opc=tokens.slice(v,j);
    if(i===u){
      if(i<a.length){fim=i;opc.push(ws[i].w)}
      else {inicio--;opc.unshift(ws[inicio].w)}
    }
    out.push({a:inicio,b:fim,opcao:opc.join(' ')});
  }
  for(let i=0,j=0;i<a.length&&j<b.length;){
    if(a[i]&&a[i]===b[j]){trecho(i,j);u=++i;v=++j}
    else if(dp[i+1][j]>=dp[i][j+1])i++;else j++;
  }
  trecho(a.length,b.length);
  // Um segundo desvio adjacente pode compartilhar a palavra usada como âncora.
  if(out.some((f,i)=>i&&out[i-1].b>=f.a))return null;
  return out;
}
function atualizarFala(ws,edicoes) {
  const out=ws.slice();
  for(const {a,b,texto} of edicoes.slice().sort((u,v)=>v.a-u.a)){
    const nomes=texto.trim().split(/\s+/).filter(Boolean);
    const inicio=ws[a].de,dur=ws[b].ate-inicio;
    const novos=nomes.map((w,i)=>{
      const mesmo=nomes.length===b-a+1;
      const parte=mesmo?{...ws[a+i]}:{de:inicio+dur*i/nomes.length,ate:inicio+dur*(i+1)/nomes.length,id:novoId('w')};
      delete parte.sug;delete parte.trocada;
      return {...parte,w,conferida:true};
    });
    out.splice(a,b-a+1,...novos);
  }
  return out;
}
function conferirFala(ws, origem, depois=false) {
  const modal=$('falaAntes'), lista=$('falaLista'), aviso=$('falaAviso'), ref=$('falaRef');
  progresso();parar();
  $('falaMotor').textContent=origem;
  $('salvarFala').textContent=depois?'Aplicar correções':'Aplicar cortes e montar';
  $('voltarFala').textContent=depois?'Cancelar':'Manter vídeo sem cortes';
  ref.value='';ref.parentElement.open=false;
  const editados=new Map(), iniciais=duvidasFala(ws,layout());
  let tocando=[], rodando=0;
  function pararTrecho(){
    rodando++;
    for(const fonte of tocando)try{fonte.stop()}catch{}
    tocando=[];
  }
  async function ouvir(a,b){
    pararTrecho();const chave=rodando;
    try {
      if(!await garantirAC())throw Error();
      await prepararAudio();
      if(chave!==rodando||!modal.open)return;
      const de=Math.max(0,ws[a].de-.53), ate=Math.min(total(),ws[b].ate+.48);
      const t=AC.currentTime+.05;
      tocando=agendarAudio(AC,de,t,AC.destination,{semMusica:true});
      for(const s of tocando)s.stop(t+ate-de);
    } catch {aviso.textContent='Não consegui tocar este trecho. Confira se o arquivo original está disponível.'}
  }
  function botao(rotulo,acao){
    const b=document.createElement('button');b.type='button';b.textContent=rotulo;b.onclick=acao;return b;
  }
  function montar(faixas,titulo){
    lista.replaceChildren();aviso.textContent=titulo;
    for(const {a,b,opcao} of faixas){
      const box=document.createElement('section'), contexto=document.createElement('p');
      if(ws.slice(a,b+1).some(duvidaFala))box.classList.add('duvida');
      const juntar=(i,j)=>ws.slice(i,j).map(w=>w.w).join(' ');
      const valor=juntar(a,b+1), key=a+'-'+b;
      const forte=document.createElement('strong');forte.textContent=valor;
      contexto.append(juntar(Math.max(0,a-2),a)+' ',forte,' '+juntar(b+1,b+3));
      const campo=document.createElement('input');campo.setAttribute('aria-label','Fala em '+ws[a].de.toFixed(1)+' segundos');
      campo.value=editados.get(key)?.texto??valor;campo.autocomplete='off';
      const barra=document.createElement('div');
      const gravar=()=>{
        editados.set(key,{a,b,texto:campo.value});
        box.classList.add('conferida');
      };
      campo.oninput=gravar;
      campo.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();campo.blur()}};
      const confirmar=botao('Está certo',()=>{gravar();confirmar.textContent='Conferido'});
      barra.append(botao('▶ Ouvir '+Math.max(0,ws[a].de).toFixed(1).replace('.',',')+' s',()=>ouvir(a,b)),confirmar);
      box.append(contexto,campo,barra);
      const sugestao=opcao??(a===b?ws[a].sug:null);
      if(sugestao!=null)box.append(botao(sugestao?'Usar “'+sugestao+'”':'Remover da legenda',()=>{campo.value=sugestao;gravar()}));
      lista.append(box);
    }
    lista.scrollTop=0;
  }
  function trocar(faixas,titulo){
    if(editados.size){aviso.textContent='Aplique as correções antes de trocar de lista.';return}
    pararTrecho();montar(faixas,titulo);
  }
  const avisoCurto=iniciais.length?'Trechos para ouvir. Pode haver outros erros.':ws.some(w=>w.sinal!=null)?'Nenhum trecho sinalizado. Ainda pode haver erros.':'Este motor não informou a confiança. Compare com o roteiro ou abra a fala inteira.';
  $('soDuvidas').onclick=()=>trocar(iniciais,avisoCurto);
  $('todaFala').onclick=()=>trocar(ws.map((_,i)=>({a:i,b:i})),'Toda a fala. Apagar uma palavra altera só a legenda.');
  $('compararFala').onclick=()=>{
    const dif=compararRoteiro(ws,ref.value);
    if(!dif){aviso.textContent='Confira se o texto corresponde a este vídeo e tem até 1.200 palavras.';return}
    trocar(dif,dif.length?'Diferenças de palavras. Ouça antes de substituir.':'As palavras coincidem, ignorando pontuação e acentos.');
  };
  montar(iniciais,avisoCurto);
  modal.returnValue='';
  return new Promise(resolve=>{
    modal.onclose=()=>{
      pararTrecho();const montar=modal.returnValue==='montar';
      if(montar||(!depois&&modal.returnValue==='voltar')){
        const edicoes=[...editados.values()];
        const novas=atualizarFala(ws,edicoes);
        if(novas.length){
          for(const {a,b,texto} of edicoes)if(a===b&&texto.trim()&&limparTermo(texto)!==limparTermo(ws[a].w)){
            if(falaSensivel(limparTermo(texto))||falaSensivel(limparTermo(ws[a].w)))continue;
            const vis=ws.slice(Math.max(0,a-1),b+2);
            aprender(vis.map(v=>v.w).join(' '),vis.map(v=>v===ws[a]?texto:v.w).join(' '));
          }
          ws.splice(0,ws.length,...novas);
        }
      }
      lista.replaceChildren();ref.value='';modal.onclose=null;
      $('todaFala').onclick=$('soDuvidas').onclick=$('compararFala').onclick=null;
      resolve(montar);
    };
    modal.showModal();
  });
}
let legRodando = false, ultimaLimpeza = null;
async function gerarLegendas(o = {}) { if (legRodando) return false; cancelar = false; legRodando = true; try { return await gerarLegendas0(o); } finally { legRodando = false; } }
async function gerarLegendas0({ silencioso = false } = {}) {
  if (!P.clipes.length) { status('Adicione os takes primeiro.', true); return false; }
  let envelope;
  const mi = motorAtual();

  const cfg = { ...MOTORES[mi] }; if (mi === 0 && st.modelo === 'small') cfg.modelo = 'small'; const modelo = cfg.motor + ' ' + cfg.modelo + (cfg.palavra ? ' palavra' : ' frase'); let etapa = 'ler o som do vídeo';
  try {
    progresso('Legendas', 'Lendo o som do vídeo…', 0);
    await prepararAudio();
    const T = total(), OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; let sb, audio;
    try { const oc = new OC(1, Math.ceil(T * 16000) + 1, 16000); agendarAudio(oc, 0, 0, oc.destination, { semMusica: true }); sb = await oc.startRendering(); audio = new Float32Array(sb.getChannelData(0)); }
    catch (e) { reg('16 kHz direto falhou (' + (e?.message || e) + '), usando 48 kHz'); const oc = new OC(1, Math.ceil(T * 48000) + 1, 48000); agendarAudio(oc, 0, 0, oc.destination, { semMusica: true }); sb = await oc.startRendering(); // aparelho que não renderiza em 16 kHz
      const d = sb.getChannelData(0); audio = new Float32Array(Math.floor(d.length / 3)); for (let i = 0; i < audio.length; i++) audio[i] = (d[i * 3] + d[i * 3 + 1] + d[i * 3 + 2]) / 3; }
    const pico = picoDe(sb); reg('som para legenda: ' + T.toFixed(1) + ' s, pico ' + pico.toFixed(3));
    if (pico < .002) { progresso(); const ms = P.clipes.map(c => M[c.media]).filter(Boolean);
      await aviso('O som do vídeo chegou mudo', 'O app não conseguiu ler o áudio deste vídeo, então não havia fala para legendar.\n\nDetalhe para o Claude: ' + ms.map(m => (m.buf ? 'som lido (' + (m.somPor || '?') + ') mas sem volume' : 'som não lido' + (m.somErro ? ' (' + m.somErro + ')' : ''))).join('; ') + '. Volume dos takes: ' + P.clipes.map(c => Math.round(c.vol * 100) + '%').join(', ') + '.');
      return false; }
    // libera o que pesa antes de abrir o modelo: vídeos abertos e miniaturas em andamento
    etapa = 'liberar memória'; while (miniRodando) await new Promise(r => setTimeout(r, 150)); Object.keys(V).forEach(soltarVideo); await new Promise(r => setTimeout(r, 120));
    if (cancelar) throw new Error('cancelado');
    envelope = PD.envelopeDe(audio);
    // Ganho só para o reconhecedor, sem alterar o áudio do vídeo.
    if (pico < .65) {
      const ganho = Math.min(8,.85/pico);
      for (let i=0;i<audio.length;i++) audio[i] *= ganho;
    }
    const nuvem = await ouvirNuvem(audio);
    let ws = nuvem?.ws;
    const origem = nuvem ? nuvem.fonte : (chaveSessao ? 'Reserva local · ' : 'Local · ') + cfg.modelo;
    if (cancelar) throw new Error('cancelado');
    if (!ws) {
      etapa = 'abrir o modelo de fala (' + modelo + ')';
      diarioLeg(String(mi));
      progresso('Legendas', 'Abrindo o modelo de fala no aparelho…', 0);
      ws = await ouvirNoWorker(audio, cfg);
      diarioLeg(null);
    }
    ws = ws.filter(w => w.de < T); ws.forEach((w,i) => {
      w.ate = Math.min(T, Math.max(w.ate, w.de + .08));
      if(limparTermo(w.w)==='lazer'&&ws.slice(Math.max(0,i-4),i+5).some(v=>/^(co2|fracionado|ablativo|disparo|pulsado)$/.test(limparTermo(v.w))))
        w.w=w.w.replace(/lazer/i,m=>m[0]==='L'?'Laser':'laser');
    }); ws = corrigirTermos(ws); ws = corrigirVocab(ws); ws = aplicarAprendido(ws);
    if (!ws.length) throw new Error('Sem palavras reconhecidas.');
    if (silencioso && ($('revisarFala').checked || (chaveSessao && !nuvem))) {
      if (!await conferirFala(ws, origem)) {
        P.motorLegenda = origem; P.palavras = ws; P.falaFonte = []; commit();
        status('Legenda guardada. Vídeo sem novos cortes.');
        return false;
      }
      progresso('Montando o Story','Cortando pausas e retomadas…',.72);
    }
    P.motorLegenda = origem; P.palavras = ws; P.falaFonte = []; if (!silencioso) progresso(); commit(); irPara(st.t);
    let limpo = null; if (ws.length && !P.falaLimpa) { limpo = limparFalaAgora(envelope); ws = P.palavras; } ultimaLimpeza = limpo;   // Caio 09/12 23:40: corta pausas e erros sozinho, como o Video Studio
    if (!silencioso) { selecionar({ tipo: 'legenda' }); abrirPainel('legenda'); }
    if (!ws.length) await aviso('Não encontrei fala', 'O app ouviu o vídeo, mas não reconheceu palavras. Se há fala clara, tente de novo em Legendas com a opção "Mais precisa".');
    else if (!silencioso) status(ws.length + ' palavras na legenda.' + txtLimpeza(limpo) + ' Toque no texto para corrigir.', false, 8000);
    return ws.length > 0;
  } catch (e) { diarioLeg(null); progresso(); if (e?.message === 'cancelado') { reg('legenda cancelada'); status('Legenda cancelada.'); return false; } if (silencioso && envelope && !P.palavras.length && !P.falaLimpa) {
      $('resultado').hidden = false;
      $('resultado').textContent = 'Sem transcrição. Vídeo intacto. Tente novamente em Story.';
    }
    console.error(e); reg('legenda FALHOU ao ' + etapa + ': ' + (e?.message || e)); await aviso('A legenda não saiu', 'Parou ao ' + etapa + '.\nDetalhe: ' + (e?.message || e) + (/modelo/.test(etapa) ? '\n\nNa primeira vez o app baixa o modelo de fala. Confira a internet e tente de novo.' : '')); return false; }
}
// Termos do consultório que o modelo de fala pequeno erra (Caio, 07/12/2026: "bar e HD" no lugar de Body HD).
// Cada regra troca uma sequência de palavras por outra, mantendo o tempo da primeira à última palavra trocada.
const TERMOS = [
  [/^rejuv[eê]\s*-?necer$/i,'rejuvenescer'],
  [/^(bar(e|i)?|bad|bari|body|bode|bóde|bodi|bori|boi)\s+(e\s+)?(hd|agá\s*dê|aga\s*de|h\.?d\.?)$/i, 'Body HD'],
  [/^(rennova|renova|renóva|re\s*nova)$/i, 'Rennova'],
  [/^(neon|néon|nion|neom)$/i, 'NEON'],
  [/^(co2|co\s*2|cê\s*ó\s*dois|co\s*dois|c\s*o\s*dois)$/i, 'CO₂'],
  [/^(quadríceps|quadriceps|quadricéps|cuadríceps)$/i, 'quadríceps'],
  [/^(light\s*touch|lait\s*touch|lai\s*tatch|laite\s*tach)$/i, 'Light Touch'],
  [/^(glute\s*up|glut\s*up|glúte\s*up|glúteo\s*up)$/i, 'Glute Up'],
  [/^(sculptra|esculptra|escultra|sculptura)$/i, 'Sculptra'],
  [/^(profhilo|profilo|profílo|pro\s*filo)$/i, 'Profhilo'],
  [/^(ultraformer|ultra\s*former|ultra\s*forma)$/i, 'Ultraformer'],
  [/^(gal[eé]sia|gal[eé]s|glas+|gl[eé]s+|glass|glaz|gl[áa]s)\s+(skin|esquin|squin|isquin|isquim|esquim|skim)$/i, 'glass skin'],   // Caio 11/12: "galésia skin"
  [/^(glou|gl[ôo]u|gl[ôo]w|glô)$/i, 'GLOW'],
  [/^(in[xc]had[oa]|enxad[oa]|inxad[oa])(,?)$/i, 'inchado']
];
function corrigirTermos(ws) {
  const out = [];
  for (let i = 0; i < ws.length; i++) {
    let feito = false;
    for (let n = 4; n >= 1 && !feito; n--) { if (i + n > ws.length) continue;
      const pedaco = ws.slice(i, i + n), txt = pedaco.map(w => w.w.replace(/[.,!?;:…"]+$/u, '')).join(' '), pont = (ws[i + n - 1].w.match(/[.,!?;:…"]+$/u) || [''])[0];
      if(pedaco.slice(1).some((x,j)=>x.de-pedaco[j].ate>.5||/[.!?]$/.test(pedaco[j].w)))continue;
      for (const [re, novo] of TERMOS) if (re.test(txt)) { const ps = novo.split(' '), a = pedaco[0].de, b = pedaco[n - 1].ate;
        const expressaoExata=n>1&&ps.length===n&&ps.every((p,j)=>limparTermo(p)===limparTermo(pedaco[j].w));
        ps.forEach((p, k) => out.push({ ...pedaco[Math.min(k,n-1)], expressaoExata, w: p + (k === ps.length - 1 ? pont : ''), de: a + (b - a) * k / ps.length, ate: a + (b - a) * (k + 1) / ps.length }));
        i += n - 1; feito = true; break; } }
    if (!feito) out.push(ws[i]);
  }
  return out;
}
/* ---------- Correção da legenda além da lista fixa (Caio, 09/12/2026 21:55) ----------
   Camada 1, vocabulário do consultório: palavra que o modelo escreveu parecida com um termo da área (1 a 2 letras de
   diferença, palavras de 6+ letras) vira o termo. Não troca quando a diferença é só a terminação (a/o/s), para não mexer
   em concordância. O motor de fala do celular (transformers.js 2) não aceita a lista de vocabulário antes de ouvir,
   por isso a correção vem logo depois.
   Camada 3, aprender com as correções de Caio, com travas para não criar vício:
   - um par (errado → certo) só vira troca automática depois de corrigido em 3 projetos diferentes e sem recusa;
   - antes disso aparece como sugestão para aceitar com um toque;
   - desfazer uma troca automática conta como recusa; com 2 recusas o par sai;
   - a troca exige vizinhança compatível e destino único. Números e negações ficam fora;
   - reescrita de trecho (mais de 2 palavras mudadas ou número de palavras diferente) não ensina nada;
   - a lista de pares fica visível no painel da legenda e pode ser apagada. */
const VOCAB = ['rejuvenescer', 'rejuvenescimento', 'rejuvenesce', 'estratégicos', 'artificial', 'bioestimulador', 'bioestimuladores', 'hialurônico', 'colágeno', 'preenchimento', 'preenchedor', 'toxina', 'botulínica', 'ultrassom', 'microfocado',
  'melasma', 'rosácea', 'flacidez', 'mandíbula', 'glabela', 'periorbital', 'perioral', 'nasolabial', 'dermatologista', 'anestésico', 'betametasona', 'skinbooster',
  'exossomos', 'hipercromia', 'cicatriz', 'cicatrizes', 'endolaser', 'Ultraformer', 'Rennova', 'Lutronic', 'Profhilo', 'Evofill', 'Sculptra', 'Radiesse', 'Elleva',
  'fracionado', 'ablativo', 'microagulhamento', 'harmonização', 'rinomodelação', 'olheira', 'olheiras', 'papada', 'glúteo', 'glúteos', 'quadríceps', 'panturrilha',
  'estrias', 'lipoatrofia', 'eritema', 'descamação', 'crostinhas', 'protocolo', 'consultório'];
const semAcento = x => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function dist(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; }
const soTerminacao = (a, b) => { const r = x => x.replace(/(as|os|a|o|s)$/, ''); return r(a) === r(b); };
const VOCAB_N = VOCAB.map(v => [semAcento(v), v]);
function corrigirVocab(ws) { let n = 0;
  for (const w of ws) { const m = w.w.match(/^([^\p{L}]*)([\p{L}]+)([^\p{L}]*)$/u); if (!m) continue; const nu = semAcento(m[2]); if (nu.length < 6) continue;
    if (VOCAB_N.some(([v]) => v === nu)) { const certo = VOCAB_N.find(([v]) => v === nu)[1]; if (m[2] !== certo && m[2].toLowerCase() !== certo.toLowerCase()) { w.w = m[1] + certo + m[3]; n++; } continue; }
    let melhor = null, md = 9; for (const [v, orig] of VOCAB_N) { const d = dist(nu, v); if (d < md) { md = d; melhor = orig; } }
    if (melhor && md <= (nu.length >= 10 ? 2 : 1) && !soTerminacao(nu, semAcento(melhor))) { const certo = /^\p{Lu}/u.test(m[2]) && melhor === melhor.toLowerCase() ? melhor[0].toUpperCase() + melhor.slice(1) : melhor; if(md===2||w.sinal<18)w.sug=m[1]+certo+m[3];else {w.w = m[1] + certo + m[3]; w.vocab = m[2]; n++;} } }
  if (n) reg('legenda: ' + n + ' palavra(s) ajustada(s) pelo vocabulário do consultório'); return ws; }
const APR = 'ms-leg-aprendido';
const aprLer = () => { try { return JSON.parse(ls(APR) || '{}'); } catch { return {}; } };
const aprSalvar = a => ls(APR, JSON.stringify(a));
const chaveW = x => semAcento(String(x)).replace(/[^\p{L}\p{N}]/gu, '');
function aprender(antes, depois) { // antes/depois: textos de um mesmo trecho
  const A = antes.trim().split(/\s+/).filter(Boolean), D = depois.trim().split(/\s+/).filter(Boolean);
  if (!A.length || A.length !== D.length) return; const dif = A.map((x, i) => i).filter(i => chaveW(A[i]) !== chaveW(D[i]));
  if (!dif.length || dif.length > 2 || dif.length > A.length / 2) return;
  const a = aprLer(), proj = projAtual || 'sem-projeto';
  for (const i of dif) { const de = chaveW(A[i]), para = D[i].replace(/[.,!?;:…"]+$/u, ''); if (!de || !chaveW(para) || falaSensivel(de)||falaSensivel(chaveW(para))) continue;
    const inv = Object.values(a).find(p => p.de === chaveW(para) && chaveW(p.para) === de); if (inv) { inv.recusas = (inv.recusas || 0) + 1; if (inv.recusas >= 2) delete a[inv.de + '>' + chaveW(inv.para)]; reg('legenda: troca "' + inv.de + ' → ' + inv.para + '" recusada'); continue; }
    const k = de + '>' + chaveW(para), p = a[k] || (a[k] = { de, para, projetos: [], vizinhos: [], recusas: 0 });
    p.para = para; if (!p.projetos.includes(proj)) p.projetos.push(proj);
    for (const j of [i - 1, i + 1]) if (D[j]) { const v = chaveW(D[j]); if (v && !p.vizinhos.includes(v)) p.vizinhos.push(v); } p.vizinhos = p.vizinhos.slice(-12);
    reg('legenda: aprendendo "' + de + ' → ' + para + '" (' + p.projetos.length + ' de 3 projetos)'); }
  aprSalvar(a); }
function aplicarAprendido(ws) { const a = aprLer(), pares = Object.values(a); if (!pares.length) return ws; let auto = 0, sug = 0;
  ws.forEach((w, i) => {
    const k=chaveW(w.w);
    if(falaSensivel(k)||w.conferida)return;
    const viz=[ws[i-1],ws[i+1]].filter(Boolean).map(x=>chaveW(x.w));
    const validos=pares.filter(p=>p.de===k&&!p.recusas&&!falaSensivel(chaveW(p.para)));
    const proximos=validos.filter(p=>viz.some(v=>v.length>3&&p.vizinhos.includes(v)));
    const contexto=proximos.length===1;
    const p=contexto?proximos[0]:validos.length===1?validos[0]:null;
    if(!p)return;
    const pont = (w.w.match(/[.,!?;:…"]+$/u) || [''])[0];
    if (p.projetos.length >= 3 && !p.recusas && contexto) { w.trocada = w.w; w.w = p.para + pont; auto++; }
    else { w.sug = p.para + pont; sug++; } });
  if (auto || sug) reg('legenda: correções aprendidas: ' + auto + ' automáticas, ' + sug + ' sugestões'); return ws; }
// se o Safari derrubar a página com o modelo aberto, a próxima tentativa usa o motor seguinte
const diarioLeg = m => { try { m ? localStorage.setItem('ms-video-leg', m) : localStorage.removeItem('ms-video-leg'); } catch {} };
const normW = w => String(w.w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function repetidoEm(ws, i) { for (let n = 1; n <= 5; n++) { if (i - 2 * n < 0) continue; let ig = true; for (let k = 0; k < n; k++) if (normW(ws[i - n + k]) !== normW(ws[i - 2 * n + k]) || normW(ws[i - n + k]) !== normW(ws[i - 3 * n + k] || { w: '#' })) { ig = false; break; } if (ig) return true; } return false; }
function falaPlausivel(ws, T) { if (!ws.length) return false; if (ws.length / Math.max(1, T) > 4.5) return false; if (ws.some(w => w.de > T + .5)) return false;
  let rep = 0; for (let i = 0; i < ws.length; i++) if (repetidoEm(ws, i)) rep++; return rep < 3; }
// Correção da legenda presa às palavras daquele campo, não à posição do bloco na lista (Caio, 07/12/2026 19:45: ao
// digitar, o número de palavras mudava, os blocos se reorganizavam e a letra caía em outro bloco ou o bloco sumia).
// O campo guarda os ids das palavras que ele mostra e o intervalo de tempo; apagar tudo e digitar de novo volta ao mesmo lugar.
function editarTrecho(el) {
  const ids = new Set((el.dataset.ids || '').split(',').filter(Boolean)), a = +el.dataset.a, b = Math.max(+el.dataset.a + .1, +el.dataset.b);
  const velhas = P.palavras.filter(w => ids.has(w.id)), ps = el.value.trim().split(/\s+/).filter(Boolean);
  const novas = ps.map((w, i) => ({ w, id: novoId('w'), de: a + (b - a) * i / ps.length, ate: a + (b - a) * (i + 1) / ps.length }));
  if (ps.length === velhas.length) novas.forEach((n, i) => { n.de = velhas[i].de; n.ate = velhas[i].ate; n.id = velhas[i].id; });
  P.palavras = P.palavras.filter(w => !ids.has(w.id)).concat(novas).sort((x, y) => x.de - y.de);
  el.dataset.ids = novas.map(n => n.id).join(','); pedirDesenho();
}
function editarGrupo(k, texto) {
  const g = grupos()[k]; if (!g) return; const ps = texto.trim().split(/\s+/).filter(Boolean), a = g.ps[0].de, b = g.ps[g.ps.length - 1].ate;
  const novas = ps.map((w, i) => ({ w, de: a + (b - a) * i / ps.length, ate: a + (b - a) * (i + 1) / ps.length }));
  if (ps.length === g.ps.length) novas.forEach((n, i) => { n.de = g.ps[i].de; n.ate = g.ps[i].ate; });
  P.palavras.splice(g.i0, g.ps.length, ...novas); pedirDesenho();
}

/* ---------- música ---------- */
$('arqMusica').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  status('Abrindo a música…', false, 0);
  try { const id = novoId('m'), m = { id, file: f, url: URL.createObjectURL(f), nome: f.name, thumbs: [], buf: undefined };
    M[id] = m; await bufDe(m); if (!m.buf) throw new Error('Não consegui ler o som desse arquivo.');
    m.dur = m.buf.duration; guardarArquivo('midia:' + id, { file: f, nome: f.name, audio: true }).catch(() => {});
    P.musica = { media: id, de: 0, ini: 0, dur: Math.min(m.dur, Math.max(total(), 1)), vol: .8, fIn: .5, fOut: 1.5 };
    commit();
    if (!$('entrega').hidden) { irPara(0); status('Música pronta.'); return; }
    selecionar({ tipo: 'musica' }); abrirPainel('musica'); status('Música pronta.');
  } catch (er) { status(er.message, true); }
};

/* ================= desfazer, refazer e guardar ================= */
let hist = [], futuro = [], ultimo = '';
let legUltima = null;   // última legenda derivada (PD.sincronizarLegenda)
// A trilha só vale para o corte e enquadramento em que foi medida.
function referenciaBR(tx,l){
  if(!l)return null;
  const c=l.c;
  return JSON.stringify([c.id,c.media,c.ini,c.fim,c.vel,c.zoom,c.x,c.y,c.rot,c.modo,
    P.formato,Math.round(l.ini*1000),Math.round(tx.de*1000),Math.round(tx.ate*1000)]);
}
function commit() {
  const planos=layout();
  for(const tx of P.textos||[]){
    const r=tx.roteiro,origem=r?.plano?.origem;
    if(!origem||origem.valor===referenciaBR(tx,planos[origem.i]))continue;
    soltarCena(tx);
    delete r.trilha;delete r.box;delete r.superficie;delete r.automatico;
    r.corpo=false;r.protecao=0;r.direcao=false;
  }
  legUltima = PD.sincronizarLegenda(P, planos, legUltima);
  const s = JSON.stringify(P); if (s === ultimo) return;
  if (ultimo) hist.push(ultimo); if (hist.length > 80) hist.shift(); futuro = []; ultimo = s; botoesHist(); salvarDepois();
}
function restaurar(s) { alcanceVisual=null; P = JSON.parse(s); if (!$('entrega').hidden && !P.rapido) { if (P.story && P.palavras.length) resumoStory(); else revisar(false); } PD.padrao(P); ultimo = s; [W, H] = FORMATOS[P.formato]; ajustarTela();
  if (st.sel && !selObj() && st.sel.tipo !== 'legenda') st.sel = null; limparVideos(); atualizarTudo(); irPara(st.t); salvarDepois(); }
$('desfazer').onclick = () => { if (!hist.length) return; futuro.push(ultimo); restaurar(hist.pop()); botoesHist(); };
$('refazer').onclick = () => { if (!futuro.length) return; hist.push(ultimo); restaurar(futuro.pop()); botoesHist(); };
function botoesHist() { $('desfazer').disabled = !hist.length; $('refazer').disabled = !futuro.length; }
let db = null;
function abrirDB() { if (db) return db; db = new Promise((ok, no) => { const r = indexedDB.open('media-studio-video', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('Banco ocupado')); }); return db; }
async function dbPut(k, v) { const d = await abrirDB(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); }
// Evita duplicar o vídeo inteiro na RAM se o Safari recusar o File.
async function guardarArquivo(k, rec) {
  try { await dbPut(k, rec); return; }
  catch (erro) {
    if (!rec.file || erro?.name === 'QuotaExceededError' || erro?.name === 'SecurityError') throw erro;
    const f = rec.file, tipo = f.type || 'video/mp4';
    const dir = await navigator.storage?.getDirectory?.().catch(()=>null);
    if (dir) {
      const nome = 'ms-' + crypto.randomUUID();
      try {
        const h = await dir.getFileHandle(nome,{create:true});
        await f.stream().pipeTo(await h.createWritable());
        if ((await h.getFile()).size !== f.size) throw new Error('Cópia incompleta');
        await dbPut(k, {...rec, file:null, opfs:nome, tipo});
        return;
      } catch (e) {
        await dir.removeEntry(nome).catch(()=>{});
        if (e.name === 'QuotaExceededError') throw e;
      }
    }
    if (f.size > 32*1024*1024) throw erro;
    await dbPut(k,{...rec,file:null,bytes:await f.arrayBuffer(),tipo});
  }
}
async function lerMidia(k) {
  const rec = await dbGet(k);
  if (rec?.opfs) {
    try {
      const dir = await navigator.storage.getDirectory();
      rec.file = new File([await (await dir.getFileHandle(rec.opfs)).getFile()],rec.nome,{type:rec.tipo});
    } catch { return null; }
  }
  return midiaDoRegistro(rec);
}
async function apagarMidia(k) {
  const rec = await dbGet(k);
  if (rec?.opfs?.startsWith('ms-')) {
    const dir = await navigator.storage.getDirectory();
    await dir.removeEntry(rec.opfs).catch(()=>{});
  }
  await dbDel(k);
}
function midiaDoRegistro(r) { if (!r) return r; const nome = r.nome || 'video.mp4', tipo = r.tipo || r.file?.type || 'video/mp4';
  if (r.bytes) r.file = new File([r.bytes], nome, { type: tipo }); else if (r.file && !(r.file instanceof File) && typeof File === 'function') r.file = new File([r.file], nome, { type: tipo }); return r; }
async function dbGet(k) { const d = await abrirDB(); return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function dbDel(k) { const d = await abrirDB(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); }); }
let tSalvar = 0; function salvarDepois() { clearTimeout(tSalvar); tSalvar = setTimeout(salvarEmFundo, 700); }

/* ================= projetos ================= */
let projAtual = null;
async function lerLista() { try { return (await dbGet('projs')) || []; } catch { return []; } }
function nomePadrao(story) { const d = new Date(); return (story ? 'Story ' : 'Projeto ') + d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') + ', ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
async function salvarAgora() {
  clearTimeout(tSalvar); if (!projAtual) return; const id = projAtual;
  const snapshot = JSON.stringify(P), m0 = P.clipes[0] && M[P.clipes[0].media];
  const dados = { nome:P.nome || 'Projeto', dur:total(), n:P.clipes.length, story:!!P.story };
  await dbPut('proj:' + id, snapshot);
  const lista = await lerLista(), i = lista.findIndex(p => p.id === id);
  const capa = m0?.capa || lista[i]?.capa || (m0?.thumbs?.length ? m0.thumbs[Math.min(1, m0.thumbs.length - 1)].src : '');
  const meta = { id, ...dados, atualizado: Date.now(), capa };
  if (i >= 0) lista[i] = { ...lista[i], ...meta }; else lista.unshift(meta);
  lista.sort((a, b) => b.atualizado - a.atualizado); await dbPut('projs', lista);
}
async function migrar() { // o projeto único das versões anteriores vira o primeiro da lista
  try { if ((await lerLista()).length) return; const s = await dbGet('projeto'); if (!s) return; const p = JSON.parse(s);
    if (p.clipes?.length || p.textos?.length) { const id = novoId('p'); p.nome = p.nome || 'Projeto anterior'; await dbPut('proj:' + id, JSON.stringify(p));
      await dbPut('projs', [{ id, nome: p.nome, atualizado: Date.now(), dur: 0, n: p.clipes.length, capa: '' }]); }
    await dbDel('projeto'); } catch (e) { console.warn(e); }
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
function aplicarFormato() { [W, H] = FORMATOS[P.formato] || FORMATOS['9:16']; ajustarTela(); }
function limparEditor() {
  $('temporario').hidden = $('resultado').hidden = true;
  revisar(false);
  parar(); fecharPainelJa(); st.sel = null; st.storyPendente = false; Object.keys(V).forEach(soltarVideo); filaMiniaturas.length = 0;
  for (const id in M) { try { URL.revokeObjectURL(M[id].url); } catch {} delete M[id]; }
  P = novoProjeto(); hist = []; futuro = []; ultimo = ''; projAtual = null; botoesHist();
}
function entrarEditor() {
  document.body.classList.add('editor'); $('projetos').hidden = true; $('app').hidden = false;
  if (!history.state?.ed) history.pushState({ ed: 1 }, '');
}
async function abrirProjeto(id) {
  const s = await dbGet('proj:' + id).catch(() => null); if (!s) { await aviso('Projeto não encontrado', 'Este projeto não está mais guardado no aparelho.'); return mostrarProjetos(); }
  limparEditor(); entrarEditor(); const p = JSON.parse(s), nAntes = p.clipes.length; await carregarMidias(p);
  if (nAntes && !p.clipes.length) { history.back(); return; } // sem o vídeo, o projeto guardado fica intacto
  tirarRetratoAutomatico(p); P = p; projAtual = id; ultimo = JSON.stringify(P); aplicarFormato(); atualizarTudo(); irPara(0);
  if (P.story && !P.rapido && P.palavras.length && P.motorLegenda) { revisar(); resumoStory(); }
  try { localStorage.setItem('ms-video-ultimo', id); } catch {}
}
async function criarProjeto(files, story, broll=false) {
  files = [...files]; if (!files.length) return;
  limparEditor(); projAtual = novoId('p'); P = novoProjeto(); P.nome = nomePadrao(story);
  if(broll){P.nome='B-roll '+nomePadrao(false).replace(/^Projeto /,'');P.brollTexto={novo:true}}
  if (story) P.story = { kwEstilo: 'cena', kwMax: -1 };
  entrarEditor(); aplicarFormato(); atualizarTudo();
  st.storyPendente = story; await adicionarArquivos(files); if (P.clipes.length) salvarEmFundo();
  if (!story) avisarNaoGuardou();
}
/* ================= procedimento rápido (Caio, 08/12/2026) =================
   Vários takes de procedimento sem fala viram uma sequência dinâmica: cada take é cortado em trechos de 1,5, 2 ou 3 s
   (ou no misto 1,5 · 1,5 · 2 · 3), na ordem em que ele escolheu os takes e, dentro de cada take, na ordem do tempo.
   Os trechos se espalham pelo take inteiro (nada de pegar só o começo) e evitam o 0,3 s da ponta, onde o celular
   ainda está tremendo do toque de gravar. O som dos takes sai (música entra depois); dá para refazer com outro ritmo
   pelo botão Ritmo, sem perder os takes. */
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
/* Escolha inteligente (Caio, 08/12/2026 13:17): o aparelho olha cada take (3 quadros por segundo, em miniatura) e mede
   nitidez e movimento. Ganha o trecho nítido em que alguma coisa acontece (mão, ponteira, seringa); perde o trecho
   borrado, o tremido brusco e o parado demais. Se a análise falhar, cai na distribuição espalhada. */
async function analisarTake(m) {
  if (m.an) return m.an; const salvo = P.rapido?.an?.[m.id]; if (salvo) return (m.an = salvo);
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = m.prox || m.url;   // a cópia de trabalho busca rápido; o 4K levava até 1,5 s por quadro
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('vídeo não abriu')); setTimeout(ok, 4000); });
  const cw = 54, ch = 96, c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d', { willReadFrequently: true });
  const passo = 1 / 3, ts = [], nit = [], mov = []; let ant = null;
  for (let t = .15; t < m.dur - .1; t += passo) {
    if (cancelar) { v.removeAttribute('src'); v.load(); throw new Error('cancelado'); }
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
  cancelar = false;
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
  if (modo === 'inteligente' && cancelar) return status('Montagem cancelada.');
  if (!tr.length) return status('Os takes são curtos demais para cortar nesse ritmo.', true);
  P.clipes = tr.map(x => ({ id: novoId('c'), media: x.media.id, ini: x.ini, fim: x.fim, vel: 1, vol: 0, fIn: 0, fOut: 0, modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0, adj: { ...ZERO }, look: 0, tr: { tipo: 'nenhuma', d: .5 } }));
  if (modo !== 'seco') P.clipes.forEach((c, i) => { if (i % 3 === 2 && i < P.clipes.length - 1) c.tr = { tipo: TR_RAPIDO[Math.floor(i / 3) % TR_RAPIDO.length], d: .45 }; });
  P.rapido = { ...(P.rapido || {}), ritmo, alvo, modo, medias: ids };
  if (P.musica && !$('entrega').hidden && M[P.musica.media]) {
    P.musica.dur = Math.min(M[P.musica.media].dur, total());
  }
  commit(); atualizarTudo(); irPara(0); salvarAgora().catch(() => {});
  status();
  return true;
}
async function escolherRitmo(novo = false) {
  if (!P.clipes.length && !P.rapido) return status('Adicione os takes primeiro.', true);
  if (!novo && !P.rapido && await aviso('Montar em cortes rápidos?', 'Os takes deste projeto viram uma sequência de cortes curtos, sem o som deles. A montagem atual sai (Desfazer volta como estava).', [['Cancelar', null], ['Montar', 'sim', true]]) !== 'sim') return;
  parar();
  const anterior = P.rapido;
  const medias = [...new Set([...(anterior?.medias || []), ...P.clipes.filter(c => !c.respiro && !ehAD(c)).map(c => c.media)])];
  configurarCortes({ritmo:'misto', modo:'inteligente', alvo:15, ...anterior, medias});
}
async function criarProjetoRapido(files) {
  files = [...files]; if (!files.length) return;
  limparEditor(); projAtual = novoId('p'); P = novoProjeto(); P.nome = 'Procedimento ' + nomePadrao(false).replace(/^Projeto /, '');
  entrarEditor(); aplicarFormato(); atualizarTudo();
  await adicionarArquivos(files); salvarEmFundo();
  P.rapido = null;
  if (P.clipes.length && await montarRapido('misto', 15)) revisar();
  avisarNaoGuardou();
}
let saindo = false;
async function sairEditor() {
  if (saindo) return; saindo = true;
  try {
    try { await salvarAgora(); }
    catch { return await aviso('Não foi possível salvar', 'O projeto continua aberto. Confira o espaço disponível e tente novamente.'); }
    limparEditor(); await mostrarProjetos();
  } finally { saindo = false; }
}
function voltarProjetos() {
  if (st.exportando) return; const s = history.state || {}, n = s.painel ? 2 : s.ed ? 1 : 0;
  if (n) history.go(-n); else sairEditor();
}
function voltarUmNivel() { if (!document.body.classList.contains('editor') || st.exportando || !$('prog').hidden) return; if (st.painel) return fecharPainel(); if (st.sel) return selecionar(null); voltarProjetos(); }
window.addEventListener('popstate', () => {
  const s = history.state || {};
  if (!s.fim && !$('fimTela').hidden) fecharFim();
  if (!s.painel && st.painel) fecharPainelJa();
  if (!s.ed && document.body.classList.contains('editor')) { if (st.exportando) { history.pushState({ ed: 1 }, ''); return; } sairEditor(); }
});
const quando = ts => { const d = new Date(ts), h = new Date(), ontem = new Date(h - 864e5), hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === h.toDateString() ? 'hoje, ' + hm : d.toDateString() === ontem.toDateString() ? 'ontem, ' + hm : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') + ', ' + hm; };
let versaoLista = 0;
async function mostrarProjetos() {
  const versao = ++versaoLista;
  document.body.classList.remove('editor'); $('app').hidden = true; $('projetos').hidden = false;
  PL.espaco().then(e => { if (e && $('pjEspaco')) $('pjEspaco').textContent = 'Ocupando ' + Math.round(e.usadoMB) + ' MB no aparelho'; });
  const f = st.filtroPj || '';
  const [lista, fotos] = await Promise.all([f === 'foto' ? [] : lerLista(), f === 'video' ? [] : projetosFoto()]);
  if (versao !== versaoLista) return;
  document.querySelectorAll('#pjFiltro button').forEach(b => b.classList.toggle('on', b.dataset.f === f));
  // Início único do Media Studio (Caio 03/12/2026): projetos de vídeo e de foto juntos, do mais recente para o mais antigo
  const itens = [...(f === 'foto' ? [] : lista.map(p => ({ ...p, tipo: 'video', t: +p.atualizado || 0 }))),
                 ...(f === 'video' ? [] : fotos.map(p => ({ ...p, tipo: 'foto', t: (+p.atualizado || 0) * (p.atualizado < 1e11 ? 1000 : 1) })))].sort((a, b) => b.t - a.t);
  $('pjLista').innerHTML = itens.length ? itens.map(p => p.tipo === 'foto'
    ? `<div class="pj-card"><a style="display:block;color:inherit;text-decoration:none" href="${FOTO}?projeto=${encodeURIComponent(p.id)}"><span class="tipo">Foto</span>${p.capa ? `<img class="cap" loading="lazy" decoding="async" src="${p.capa}" alt="">` : '<div class="cap"></div>'}
    <div class="inf"><b>${esc(p.nome || 'Sem nome')}</b><small>${p.formato === 'story' ? 'Story 9:16' : 'Feed 4:5'}</small><small>${quando(p.t)}</small></div></a><a href="${FOTO}?copia=${encodeURIComponent(p.id)}" style="display:block;text-align:center;padding:10px;border-top:1px solid #343834;color:#cbea90;text-decoration:none">Criar cópia</a></div>`
    : `<div class="pj-card" data-pj="${esc(p.id)}"><span class="tipo">Vídeo</span>${p.capa ? `<img class="cap" loading="lazy" decoding="async" src="${p.capa}" alt="">` : '<div class="cap"></div>'}
    <div class="inf"><b>${esc(p.nome)}</b><small>${p.n || 0} take${p.n === 1 ? '' : 's'} · ${Math.round(p.dur || 0)} s</small><small>${quando(p.atualizado)}</small></div><button class="mais" data-pjm="${esc(p.id)}" aria-label="Opções">⋯</button></div>`).join('')
    : '<p class="pj-vazio">Nenhum projeto ainda. Escolha acima o que quer criar.</p>';
}
// Editor de foto: posts.html no Mac, foto.html no pacote do celular
addEventListener('pageshow', e => { if (e.persisted && !$('projetos').hidden) mostrarProjetos(); });
const FOTO = location.port === '8787' ? 'posts.html' : 'foto.html';
$('novoFotoStory').href = FOTO + '?novo=story'; $('novoFotoFeed').href = FOTO + '?novo=feed';
$('pjFiltro').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.filtroPj = b.dataset.f; mostrarProjetos(); });
async function projetosFoto() {   // no aparelho: IndexedDB do editor de foto; no Mac: a biblioteca do servidor
  try { if (location.port === '8787') { const r = await fetch('/api/posts/projetos'); const j = await r.json(); return Array.isArray(j) ? j : []; }
    const d = await new Promise((ok, no) => { const r = indexedDB.open('photo-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('projetos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    // Não manter todas as fotos, máscaras e camadas na memória da tela inicial.
    try {
      return await new Promise((ok, no) => {
        const lista = [], tx = d.transaction('projetos'), q = tx.objectStore('projetos').openCursor();
        tx.onabort = () => no(tx.error);
        tx.oncomplete = () => ok(lista);
        q.onsuccess = () => {
          const cursor = q.result;
          if (!cursor) return;
          const { id, nome, formato, atualizado, capa } = cursor.value;
          lista.push({ id, nome, formato, atualizado, capa });
          cursor.continue();
        };
      });
    } finally { d.close(); }
  } catch (e) { reg('projetos de foto: ' + (e?.message || e)); return []; }
}
async function apagarProjeto(id) {
  const lista = (await lerLista()).filter(p => p.id !== id), s = await dbGet('proj:' + id).catch(() => null);
  if (s) { const p = JSON.parse(s), usadas = new Set();
    for (const o of lista) { const x = await dbGet('proj:' + o.id).catch(() => null); if (x) { const q = JSON.parse(x); q.clipes.forEach(c => { usadas.add(c.media); if (c.depois) usadas.add(c.depois); }); (q.camadas || []).forEach(b => usadas.add(b.media)); if (q.musica) usadas.add(q.musica.media); } }
    for (const m of new Set([...p.clipes.flatMap(c => [c.media, c.depois]), ...(p.camadas || []).map(b => b.media), p.musica?.media].filter(Boolean))) if (!usadas.has(m)) await apagarMidia('midia:' + m).catch(() => {}); }
  await dbDel('proj:' + id).catch(() => {}); await dbPut('projs', lista);
}
$('pjLista').addEventListener('click', async e => {
  const mais = e.target.closest('[data-pjm]');
  if (mais) { const id = mais.dataset.pjm, lista = await lerLista(), p = lista.find(x => x.id === id); if (!p) return;
    const r = await aviso(p.nome, 'O que fazer com este projeto?', [['Enviar para o Mac', 'mac'], ['Renomear', 'ren'], ['Duplicar', 'dup'], ['Apagar', 'del'], ['Cancelar', null, true]]);
    if (r === 'mac') { // abre no Video Studio do Mac: salve no iCloud Drive (ou AirDrop) e arraste o arquivo para o Video Studio
      try { progresso('Enviar para o Mac', 'Juntando o projeto e os vídeos…', .3); const pk = await BK.gerarPacoteProjeto(id, p.nome); progresso();
        if (pk.faltaram) await aviso('Faltam vídeos', pk.faltaram + ' mídia(s) deste projeto não estão guardadas no aparelho e não vão no arquivo.');
        const ok = await PL.compartilhar(pk.arquivo); reg('enviar para o Mac: ' + pk.mb.toFixed(0) + ' MB, ' + ok);
        if (ok !== 'cancelado') await aviso('Arquivo pronto', 'Salve em Arquivos › iCloud Drive (ou mande por AirDrop). No Mac, arraste o arquivo ' + pk.arquivo.name + ' para o Video Studio: ele abre como projeto novo, com os takes, textos, B-rolls, antes e depois e música.');
      } catch (err) { progresso(); aviso('Não consegui preparar o envio', String(err?.message || err)); } return; }
    if (r === 'ren') { const n = prompt('Nome do projeto', p.nome); if (n && n.trim()) { const s = await dbGet('proj:' + id); const q = JSON.parse(s); q.nome = n.trim(); await dbPut('proj:' + id, JSON.stringify(q)); p.nome = q.nome; await dbPut('projs', lista); } }
    else if (r === 'dup') { const s = await dbGet('proj:' + id), q = JSON.parse(s), nid = novoId('p'); q.nome = p.nome + ' (cópia)'; await dbPut('proj:' + nid, JSON.stringify(q)); lista.unshift({ ...p, id: nid, nome: q.nome, atualizado: Date.now() }); await dbPut('projs', lista); }
    else if (r === 'del') { const c = await aviso('Apagar "' + p.nome + '"?', 'O projeto e os vídeos que só ele usa saem deste aparelho. Os vídeos originais no rolo da câmera continuam lá.', [['Cancelar', null], ['Apagar', 'sim', true]]); if (c === 'sim') await apagarProjeto(id); }
    return mostrarProjetos(); }
  const card = e.target.closest('[data-pj]'); if (card) abrirProjeto(card.dataset.pj);
});
// O Prisma roda na mesma origem. Só o arquivo escolhido pelo usuário volta ao editor.
{
 const dialog=$('discoDialog'), frame=$('discoFrame');
 $('abrirDisco').onclick=()=>{
   dialog.showModal(); dialog.style.display='flex'; dialog.style.flexDirection='column';
   frame.src='/antes-depois/?studio=disco';
 };
 $('sairDisco').onclick=()=>dialog.close();
 dialog.onclose=()=>{dialog.style.display='none';frame.removeAttribute('src')};
 window.addEventListener('message',async e=>{
   if(!dialog.open || e.source!==frame.contentWindow || e.origin!==location.origin || e.data?.type!=='prisma:disco')return;
   const f=e.data.file;
   if(!(f instanceof File)||!f.size||!['video/mp4','video/webm'].includes(f.type))return;
   try{await criarProjeto([f],false);if(P.clipes.length)dialog.close();else alert('Não consegui importar. Salve o arquivo no Prisma antes de fechar.')}
   catch{alert('Falha na importação. Salve a animação no Prisma antes de fechar.')}
 });
}
$('arqNovo').onchange = e => { const f = [...e.target.files]; e.target.value = ''; criarProjeto(f, false); };
$('arqNovoStory').onchange = e => { const f = [...e.target.files]; e.target.value = ''; criarProjeto(f, true); };
if ($('arqNovoRapido')) $('arqNovoRapido').onchange = e => { const f = [...e.target.files]; e.target.value = ''; criarProjetoRapido(f); };
$('voltaProj').onclick = () => voltarProjetos();
// deslizar da borda esquerda volta um nível; deslizar o painel para baixo (do topo) fecha o painel
let gB = null, gP = null;
document.addEventListener('touchstart', e => { const t = e.touches[0]; gB = e.touches.length === 1 && t.clientX < 24 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
document.addEventListener('touchend', e => { if (!gB) return; const t = e.changedTouches[0], dx = t.clientX - gB.x, dy = Math.abs(t.clientY - gB.y); gB = null; if (dx > 70 && dy < 60) voltarUmNivel(); }, { passive: true });
$('painel').addEventListener('touchstart', e => { gP = $('painel').scrollTop <= 2 && !e.target.closest('input,textarea,.chips,.looks,.fontes,.cores') ? e.touches[0].clientY : null; }, { passive: true });
$('painel').addEventListener('touchend', e => { if (gP === null) return; const dy = e.changedTouches[0].clientY - gP; gP = null; if (dy > 60) fecharPainel(); }, { passive: true });
$('prev').addEventListener('click', e => { if (e.target === $('prev') && st.painel) fecharPainel(); }); // toque no fundo da prévia fecha o painel

function avisarTemporario() {
  $('temporario').hidden = false;
}
function avisarNaoGuardou() {
  if (Object.values(M).some(m => m.naoGuardou)) avisarTemporario();
}
function salvarEmFundo() {
  const id = projAtual;
  salvarAgora().catch(() => { if (id && id === projAtual) avisarTemporario(); });
}
async function pedirArquivo(tit, txt) {
  const r = await aviso(tit, txt, [['Agora não', null], ['Escolher o vídeo', 'sim', true]]); if (r !== 'sim') return null;
  return new Promise(ok => { const i = $('arqRelink'); i.onchange = () => { const f = i.files[0] || null; i.value = ''; ok(f); }; i.oncancel = () => ok(null); i.click(); });
}
function aviso(tit, txt, botoes = [['OK', null, true]]) {
  return new Promise(r => { $('avisoTit').textContent = tit; $('avisoTxt').textContent = txt;
    $('avisoB').innerHTML = botoes.map(([n, , pri], i) => `<button data-i="${i}" class="${pri ? 'pri' : ''}">${esc(n)}</button>`).join(''); $('aviso').hidden = false;
    $('avisoB').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('aviso').hidden = true; r(botoes[+b.dataset.i][1]); }; });
}

/* ================= exportar ================= */
let cancelar = false;
function progresso(tit, txt, p) { const el = $('prog'); if (tit === undefined) { el.hidden = true; return; } el.hidden = false; $('progTit').textContent = tit; $('progTxt').textContent = txt || ''; $('progBar').style.width = Math.round((p || 0) * 100) + '%'; }
// Cancelar vale para tudo que mostra a barra (Caio 10/12 02:35: só a exportação obedecia): legenda, montagem rápida, espera da cópia.
let aoCancelar = null;
$('progCancel').onclick = () => { cancelar = true; reg('cancelar tocado'); const f = aoCancelar; aoCancelar = null; if (f) f(); };
async function carregarFontes() { const usadas = new Set([...P.textos.map(t => t.fonte), P.palavras.length ? (P.leg.estilo === 'editorial' ? 6 : P.leg.fonte) : null].filter(v => v !== null));
  await Promise.all([...usadas].map(i => document.fonts.load(fonteCss(i, 60)).catch(() => {}))); }
/* Opções de exportação (pedido de Caio, 02/12/2026). Padrão: Full HD, 60 quadros por segundo, bitrate alto. */
const EXP_RES = [['720', 'HD 720p'], ['1080', 'Full HD 1080p'], ['2160', '4K']], EXP_FPS = [[24, '24'], [30, '30'], [60, '60']], EXP_Q = [['normal', 'Normal'], ['alta', 'Alta'], ['maxima', 'Máxima']];
const EXP_MBPS = { normal: 8, alta: 16, maxima: 28 }; // Mbps em 1080p a 30 qps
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
$('exportar').onclick = () => { if (!P.clipes.length) return status('Adicione os takes primeiro.', true); if (st.exportando) return; parar(); selecionar(null); st.painel === 'exportar' ? fecharPainel() : abrirPainel('exportar'); };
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
async function exportarAgora() {
  if (!P.clipes.length || st.exportando) return;
  { let ruins = []; try { await carregarFontes(); ruins = textosCobertos(); } catch (e) { reg('zonas: ' + e.message); }
    const leg = P.formato === '9:16' && P.palavras.length && (P.leg.y > 1680 / 1920 - .02 || P.leg.y < 250 / 1920 + .02);
    if (ruins.length || leg) { const r = await aviso('O Instagram vai cobrir texto', [...ruins.map(x => '“' + x.texto.trim().slice(0, 28) + '”'), ...(leg ? ['a legenda da fala'] : [])].join(', ') + (ruins.length + leg > 1 ? ' ficam' : ' fica') + ' embaixo do nome, da música, dos botões ou na borda cortada.', [['Mostrar e ajustar', 'ver', true], ['Exportar assim mesmo', 'ir']]);
      if (r !== 'ir') { PD.padrao(P).zonas = true; commit(); fecharPainelJa(); if (ruins[0]) { selecionar({ tipo: 'texto', id: ruins[0].id }); irPara((ruins[0].de + ruins[0].ate) / 2); } else pedirDesenho(); return; } } } parar(); fecharPainelJa(); st.exportando = true; cancelar = false; const sel = st.sel; st.sel = null; Object.keys(V).forEach(soltarVideo);
  { const precisa = () => [...P.clipes, ...(P.camadas || [])].map(c => M[c.media]).filter(m => m && !m.imagem && !m.prox && (filaLeve.includes(m) || m._fazendoLeve));
    const t0l = performance.now(); while (precisa().length && !cancelar && performance.now() - t0l < 180000) { { const a = precisa()[0]; progresso('Exportando', 'O vídeo ainda está sendo preparado (' + Math.round((a?._leveProg || 0) * 100) + '%). A exportação começa sozinha quando terminar…', a?._leveProg || 0); } await new Promise(r => setTimeout(r, 500)); }
    if (precisa().length) reg('exportação: cópia de trabalho não ficou pronta, exportando do original'); }
  PL.telaAcesa.pedida = true; PL.telaAcesa(true);   // tela apagada para a exportação no iPhone
  const e = expCalc(), t0 = performance.now(); let info = { ...e, caminho: '', som: null };
  reg('exportação: pedida ' + e.w + 'x' + e.h + ' ' + e.fps + ' qps ' + (e.bps / 1e6).toFixed(1) + ' Mbps, ' + total().toFixed(1) + ' s');
  try {
    await carregarFontes(); if (P.clipes.some(requerRecorteLuz) || P.textos.some(tx => (ehAtras(tx)||fonteLuz(tx)) && tx.ate > 0 && tx.de < total() && tx.de < tx.ate)) {
      progresso('Exportando', 'Preparando o recorte da pessoa…', 0);
      if (!await segmentador()) throw new Error('Recorte indisponível. Reabra com rede ou desative a luz de cena e os textos com recorte.');
    }
    progresso('Exportando', 'Preparando o som…', 0); await prepararAudio();
    const mudos = P.clipes.filter(c => c.vol > 0 && !M[c.media]?.buf).length; if (mudos) reg('exportação: ' + mudos + ' take(s) sem som lido');
    let cfg = await suportaWebCodecs(e);
    if (!cfg && e.res !== '1080') { const e2 = expCalc({ ...e, res: '1080' }); cfg = await suportaWebCodecs(e2); if (cfg) { Object.assign(e, e2); info = { ...info, ...e2, rebaixado: true }; reg('exportação: resolução pedida não suportada, usando 1080p'); } }
    ajustarTela(e.es);
    const r = cfg ? await exportarQuadros(cfg, e) : await exportarTempoReal(e);
    if (!r) { reg('exportação: cancelada'); status('Exportação cancelada.'); return; }
    const blob = r.blob || r; progresso('Exportando', 'Conferindo o som dentro do arquivo…', 1); const conf = !silencioPlanejado() && blob.type.includes('mp4') ? await conferirSom(blob, r.info?.som?.codec) : null;
    info = { ...info, conf, ...(r.info || {}), caminho: cfg ? 'quadro a quadro' : 'tempo real', tamanho: blob.size, seg: (performance.now() - t0) / 1000, dur: total() };
    reg('exportação: pronta por ' + info.caminho + ', ' + (blob.size / 1e6).toFixed(1) + ' MB em ' + info.seg.toFixed(0) + ' s · som no arquivo: ' + (conf ? (conf.ok ? 'ok pico ' + conf.pico.toFixed(3) : 'FALHOU ' + (conf.motivo || 'mudo')) : 'não conferido') + ' · mixado: ' + (info.som ? 'pico ' + info.som.pico.toFixed(3) + ', ' + info.som.pacotes + ' pacotes ' + info.som.codec + (info.som.aac ? ' (descrição ' + info.som.aac.descricao + ', ADTS ' + (info.som.aac.adts ? 'sim' : 'não') + ', início ' + info.som.aac.inicio + ')' : '') : 'sem informação') + (info.quadros ? ' · ' + info.quadros + ' quadros, ' + info.buscas + ' buscas' : '')); if (info.iguais !== undefined) reg('exportação: vídeo de ' + info.fonte + ' · ' + info.iguais + ' buscas com imagem igual à anterior' + (info.iguais ? ' (primeira em ' + info.primIgual.toFixed(1) + ' s)' : ''));
    progresso(); mostrarFim(blob, info);
  } catch (err) { console.error(err); reg('exportação FALHOU: ' + (err?.message || err)); progresso(); await aviso('A exportação falhou', String(err?.message || err)); }
  finally { progresso(); st.exportando = false; Object.keys(V).forEach(soltarVideo); st.sel = sel; PL.telaAcesa.pedida = false; PL.telaAcesa(false); ajustarTela(1); irPara(st.t); }
}
let rvfcOk = true;
const sigC = document.createElement('canvas'); sigC.width = 16; sigC.height = 16; const sigG = sigC.getContext('2d', { willReadFrequently: true });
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
  for (let i = 0; i < ab.length; i += bloco) { const n = Math.min(bloco, ab.length - i), d = new Float32Array(n * 2); d.set(L0.subarray(i, i + n), 0); d.set(L1.subarray(i, i + n), n);
    const a = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / sr), data: d }); ae.encode(a); a.close(); }
  await ae.flush(); if (falha) throw falha; if (!nAud) throw new Error('o aparelho não gerou a faixa de som');
  // imagem: cada quadro no tempo exato; só busca no vídeo quando o quadro da fonte muda (fonte de 30 qps em arquivo de 60)
  const t0 = performance.now(), ult = {}, LX = {}; seekExato.n = seekExato.f = seekExato.esperas = 0; Object.values(V).forEach(v => { v._assin = null; });
  for (let k = 0; k < N; k++) {
    if (cancelar) { try { ve.close(); ae.close(); } catch {} for (const x in LX) LX[x]?.fechar?.(); for (const id in QX) delete QX[id]; return null; } if (falha) throw falha;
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
    const ac = AC || new (window.AudioContext || window.webkitAudioContext)(), b = await new Promise((ok, no) => { const r = ac.decodeAudioData(adts, ok, no); if (r && r.then) r.then(ok, no); });
    return { ok: picoDe(b) >= .002, pico: picoDe(b), dur: b.duration }; } catch (err) { return { ok: null, motivo: String(err?.message || err) }; }
}
async function testeDoAparelho() { // roda no próprio iPhone um trecho curto e mostra os números no aparelho
  if (!P.clipes.length || st.exportando) return; parar(); fecharPainelJa(); st.exportando = true; cancelar = false; const linhas = [], diz = t => { linhas.push(t); reg('TESTE ' + t); };
  try {
    progresso('Teste do aparelho', 'Conferindo o que o iPhone suporta…', .05);
    diz('WebCodecs: vídeo ' + (typeof VideoEncoder !== 'undefined') + ', som ' + (typeof AudioEncoder !== 'undefined') + ', rVFC ' + !!HTMLVideoElement.prototype.requestVideoFrameCallback);
    for (const [res, fps] of [['1080', 60], ['1080', 30], ['2160', 60], ['2160', 30], ['720', 60]]) { const e = expCalc({ res, fps, q: 'alta' }), c = await suportaWebCodecs(e); diz(res + 'p' + fps + ': ' + (c ? c.vc.codec + ' + ' + c.ac.mux : 'NÃO suportado')); }
    progresso('Teste do aparelho', 'Lendo o som…', .15); await prepararAudio();
    diz('som dos takes: ' + P.clipes.slice(0, 4).map(c => { const m = M[c.media]; return m?.buf ? 'pico ' + picoDe(m.buf).toFixed(3) + ' (' + m.somPor + ', ' + (m.fps || 0).toFixed(1) + ' qps)' : 'NÃO LIDO ' + (m?.somErro || ''); }).join('; '));
    const e = { ...expCalc(), limite: 4 }, cfg = await suportaWebCodecs(e); if (!cfg) { diz('exportação padrão não suportada: cairia na gravação em tempo real'); }
    else { ajustarTela(e.es); const t0 = performance.now(), r = await exportarQuadros(cfg, e), seg = (performance.now() - t0) / 1000;
      if (r) { const c = await conferirSom(r.blob); diz('exportou 4 s em ' + e.w + 'x' + e.h + ' a ' + e.fps + ' qps: ' + seg.toFixed(1) + ' s, ' + (r.blob.size / 1e6).toFixed(1) + ' MB, ' + r.info.quadros + ' quadros, ' + r.info.buscas + ' buscas, aviso de quadro ' + (rvfcOk ? 'ok' : 'não veio') + ' · som mixado pico ' + r.info.som.pico.toFixed(3) + ', ' + r.info.som.pacotes + ' pacotes · som NO ARQUIVO: ' + (c.ok ? 'ok, pico ' + c.pico.toFixed(3) + ', ' + c.dur.toFixed(1) + ' s' : 'FALHOU ' + (c.motivo || 'mudo'))); } }
    progresso(); await aviso('Resultado do teste neste aparelho', linhas.join('\n'));
  } catch (err) { diz('FALHOU: ' + (err?.message || err)); progresso(); await aviso('O teste parou', linhas.join('\n')); }
  finally { progresso(); st.exportando = false; ajustarTela(1); irPara(st.t); }
}
/* ---------- tela de finalização ---------- */
let fimAtual = null;
function mostrarFim(blob, info) {
  if (fimAtual) URL.revokeObjectURL(fimAtual.url);
  const ext = blob.type.includes('mp4') ? 'mp4' : 'webm', nome = `${(P.nome || 'video').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'video'}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${ext}`;
  fimAtual = { blob, nome, url: URL.createObjectURL(blob), arq: new File([blob], nome, { type: blob.type }) };
  const intencional = silencioPlanejado();
  const semSom = (info.conf && info.conf.ok === false) || (info.som && info.som.pico < .002), m = Math.floor(info.dur / 60), sg = Math.round(info.dur % 60);
  $('fimVideo').src = fimAtual.url;
  $('fimDados').innerHTML = [['Resolução', info.w + ' × ' + info.h + (info.rebaixado ? ' (o aparelho não fez a resolução pedida)' : '')], ['Quadros por segundo', info.fps], ['Qualidade', (info.bps / 1e6).toFixed(0) + ' Mbps (' + EXP_Q.find(q => q[0] === info.q)[1] + ')'],
    ['Duração', (m ? m + ' min ' : '') + sg + ' s'], ['Tamanho', (blob.size / 1e6).toFixed(1) + ' MB'], ['Som', intencional ? (P.brollTexto?'Takes silenciados · B-roll':'Sem áudio original · procedimento') : semSom ? 'SEM SOM no arquivo (os takes estão mudos ou sem volume)' : info.conf?.ok ? 'conferido dentro do arquivo' : info.som ? 'incluído (' + (info.som.codec === 'aac' ? 'AAC' : 'Opus') + ')' : 'não verificado'],
    ['Tempo de exportação', Math.round(info.seg) + ' s']].map(([a, b]) => `<div><span>${a}</span><b${a === 'Som' && !intencional && semSom ? ' style="color:#ffb7ad"' : ''}>${esc(String(b))}</b></div>`).join('');
  $('fimTela').hidden = false; if (!history.state?.fim) history.pushState({ ed: 1, fim: 1 }, '');
}
function fecharFim() { $('fimTela').hidden = true; try { $('fimVideo').pause(); } catch {} }
async function compartilharFim(tipo) { if (!fimAtual) return; const r = await PL.compartilhar(fimAtual.arq); reg('finalização: ' + r + ' (' + tipo + ')'); }
function baixarFim() { if (!fimAtual) return; const a = document.createElement('a'); a.href = fimAtual.url; a.download = fimAtual.nome; document.body.appendChild(a); a.click(); a.remove(); reg('finalização: arquivo baixado'); }
$('fimSalvar').onclick = () => compartilharFim('salvar'); $('fimRedes').onclick = () => compartilharFim('redes'); $('fimBaixar').onclick = baixarFim;
$('fimVoltar').onclick = () => { if (history.state?.fim) history.back(); else fecharFim(); };
$('fimProjetos').onclick = () => { fecharFim(); voltarProjetos(); };
async function exportarTempoReal(e) { // aparelho sem WebCodecs: toca do começo ao fim gravando a tela
  const tipos = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const tipo = tipos.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!tipo) throw new Error('Este navegador não grava vídeo. Atualize o iOS.');
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); await AC.resume();
  const dest = AC.createMediaStreamDestination(), T = total();
  const fluxo = new MediaStream([...tela.captureStream(e.fps).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const rec = new MediaRecorder(fluxo, { mimeType: tipo, videoBitsPerSecond: e.bps }), partes = []; rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const pronto = new Promise(ok => rec.onstop = ok);
  irPara(0); for (const l of camadas(0)) { const v = videoDe(l.c); await prontoV(v); await seekV(v, l.local); }
  rec.start(500); const quando = AC.currentTime + .1, fontes = agendarAudio(AC, 0, quando, dest);
  await new Promise(fim => { const passo = () => { const t = AC.currentTime - quando;
    if (cancelar || t >= T) { fontes.forEach(s => { try { s.stop(); } catch {} }); Object.values(V).forEach(v => v.pause()); return fim(); }
    if (t >= 0) { sincronizarVideos(t); desenhar(t, true); progresso('Gravando', 'Tocando o vídeo para gravar · não troque de tela', t / T); }
    requestAnimationFrame(passo); }; requestAnimationFrame(passo); });
  setTimeout(() => rec.stop(), 200); await pronto; if (cancelar) return null;
  return { blob: new Blob(partes, { type: tipo.split(';')[0] }), info: { w: tela.width, h: tela.height, fps: fluxo.getVideoTracks()[0].getSettings().frameRate || e.fps, bps: e.bps } };
}

/* ================= início ================= */
function atualizarTudo() { PD.padrao(P); Object.defineProperty(P, '_sons', { value: SB, enumerable: false, configurable: true }); P.camadas = P.camadas || []; sincronizarRotulos(); $('vazioPrev').style.display = P.clipes.length ? 'none' : 'flex'; desenharTL(); desenharFerramentas(); if (st.painel) atualizarPainel(); desenhar(); }
$('play').onclick = () => st.tocando ? parar() : tocar();
$('inicio').onclick = () => { parar(); irPara(0); }; $('fim').onclick = () => { parar(); irPara(total()); };
$('qAnt').onclick = () => { parar(); irPara(st.t - 1 / 30); }; $('qProx').onclick = () => { parar(); irPara(st.t + 1 / 30); };
$('desfazer').textContent = 'Desfazer'; $('refazer').textContent = 'Refazer'; // palavra, nunca a seta curva (Caio 28/12/2026)
for (const [id, n] of [['inicio', 'inicio'], ['fim', 'fim'], ['qAnt', 'qAnt'], ['qProx', 'qProx'], ['zoomTl', 'zoomTl']]) $(id).innerHTML = ic(n);
$('exportar').innerHTML = ic('exportar') + '<span>Exportar</span>'; $('icAdd').innerHTML = ic('mais');
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  const mod = e.metaKey || e.ctrlKey;
  if (e.code === 'Space') { e.preventDefault(); st.tocando ? parar() : tocar(); }
  else if (e.key === 'ArrowLeft') { parar(); irPara(st.t - (e.shiftKey ? 1 : 1 / 30)); } else if (e.key === 'ArrowRight') { parar(); irPara(st.t + (e.shiftKey ? 1 : 1 / 30)); }
  else if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); (e.shiftKey ? $('refazer') : $('desfazer')).click(); }
  else if (mod && e.key.toLowerCase() === 'b' && st.sel?.tipo === 'clipe') { e.preventDefault(); dividir(); }
  else if ((e.key === 'Backspace' || e.key === 'Delete') && st.sel) { e.preventDefault(); acao('apagar'); }
});
document.addEventListener('dragover', e => { e.preventDefault(); }); document.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) adicionarArquivos(e.dataTransfer.files); });
window.addEventListener('resize', () => desenharTL());
// Story escrito. Não cria palavras de legenda nem depende do áudio do take.
const rascunhosBR=new WeakMap();
const contornoBR=document.createElement('canvas');
contornoBR.width=180;contornoBR.height=320;
const pincelBR=contornoBR.getContext('2d',{willReadFrequently:true});
function mascaraBroll(dados,fase){
  const {superficie}=dados,box=BR.caixaNoInstante(dados,fase);
  const {width:w,height:h}=contornoBR;
  pincelBR.drawImage(tela,0,0,w,h);
  const frame=pincelBR.getImageData(0,0,w,h);
  if(dados.maos){
    const pontos=BR.maosEm(dados.maos,fase);
    if(!pontos)return null;
    BR.recorteMaos(frame.data,w,h,pontos);
    pincelBR.putImageData(frame,0,0);return contornoBR;
  }
  if(superficie){
    const prevista=superficie[Math.floor(fase*superficie.length)]??superficie.find(Number.isFinite);
    const borda=BR.superficie(frame.data,w,h,null,prevista);
    if(!borda)return null;
    pincelBR.clearRect(0,0,w,h);pincelBR.beginPath();pincelBR.moveTo(0,h);
    borda.perfil.forEach((y,x)=>pincelBR.lineTo(x,y));
    pincelBR.lineTo(w,h);pincelBR.closePath();pincelBR.fill();
    return contornoBR;
  }
  const objeto=BR.objeto(frame.data,w,h,null,box);
  if(!objeto)return null;
  frame.data.fill(0);
  for(const i of objeto.indices)frame.data[i*4+3]=255;
  pincelBR.putImageData(frame,0,0);
  return contornoBR;
}

function fontesRoteiro(){
  if(P.textos.some(t=>!t.roteiro)||P.camadas.length||P.palavras.length||P.musica)return null;
  const planos=layout();
  if(P.brollTexto?.novo&&!planos.some(p=>p.ov))return planos;
  return BR.fontes(planos,P.brollTexto?.fontes);
}
function planoRoteiro(){
  const texto=$('textoRoteiro').value.trim(),fontes=fontesRoteiro();
  const ajustar=!!fontes&&$('cortesRoteiro').checked;
  const planos=ajustar?fontes:layout();
  const {plano,resumo,aviso}=BR.planejar(texto,planos,ajustar);
  const segundos=planos.at(-1).ini+planos.at(-1).d;
  $('tempoRoteiro').textContent=resumo||segundos.toFixed(1).replace('.',',')+' s disponíveis · '+[...texto].length+'/600';
  $('erroRoteiro').textContent=aviso+(!plano&&aviso&&fontes&&!ajustar&&fontes.some((p,i)=>p.d>planos[i].d+.05)&&BR.planejar(texto,fontes,true).plano?
    ' Este texto cabe nos originais. Marque Ajustar cortes ao texto.':'');
  $('montarRoteiro').disabled=!plano;
  return plano?{texto,ajustar,...plano}:null;
}
function abrirBroll(){
  if(!P.clipes.length||P.clipes.some(ehAD)||P.formato!=='9:16'){
    status('Use vídeos na linha principal de um projeto vertical 9:16.',true);return;
  }
  parar();
  const podeAjustar=!!fontesRoteiro(),novo=!!P.brollTexto?.novo;
  $('textoRoteiro').value=rascunhosBR.get(P)??P.brollTexto?.texto??'';
  $('ajustarLinha').style.display=podeAjustar?'block':'none';
  $('cortesRoteiro').checked=novo&&podeAjustar;
  if($('direcaoRoteiro'))$('direcaoRoteiro').checked=P.brollTexto?.direcao??true;
  $('mudoRoteiro').checked=!!novo||P.clipes.every(c=>!c.vol);
  $('ajudaRoteiro').textContent=P.textos.some(t=>t.roteiro)?
    'Refazer substitui os blocos deste roteiro, inclusive os editados.'+(podeAjustar?' Marque Ajustar cortes para voltar a usar a duração original.':' Seus cortes serão mantidos.'):
    'Os takes entram na ordem escolhida. As palavras usam a luz e os espaços da cena. Você pode editar cada bloco depois.';
  planoRoteiro();$('roteiroBroll').showModal();
}

function intencaoBR(texto){
  const palavras=texto.split(/\s+/).map(limparTermo);
  let foco=0,efeito='neutro',nota=-1;
  for(let i=0;i<palavras.length;i++)for(let n=1;n<=Math.min(3,palavras.length-i);n++){
    const termo=palavras.slice(i,i+n).join(' '),acao=ideiaStory(termo);
    const valor=(acao!=='neutro'?14:0)+(termosStory.get(termo)||0)+n*.01;
    if(valor>nota&&(acao!=='neutro'||termosStory.has(termo))){
      nota=valor;foco=i;efeito=acao;
    }
  }
  return {foco,efeito};
}
async function montarRoteiro(){
  if(storyRodando||legRodando)return;
  const plano=planoRoteiro();if(!plano)return;
  const original=P,mudo=$('mudoRoteiro').checked;
  $('roteiroBroll').close();
  cancelar=false;storyRodando=true;parar();
  const textos=[],cortes=[],pistas=[];
  const direcao=$('direcaoRoteiro')?.checked??true;
  const corpo=direcao&&ls('ms-video-sem-recorte')!=='1'?{}:null;
  try{
    progresso('Story com B-roll','Lendo luz e profundidade…',.04);
    await Promise.all([document.fonts.load(fonteCss(7,64)),document.fonts.load(fonteCss(1,118))]).catch(()=>{});
    const recorte=ls('ms-video-sem-recorte')!=='1'&&!!(seg||await segmentador());
    if(recorte&&!cancelar)await detectorRosto();
    for(const [k,{c,d,ini}] of plano.planos.entries()){
      if(cancelar||original!==P)return;
      const entradas=plano.eventos.filter(e=>e.k===k);
      const sobra=Math.max(0,durC(c)-d);
      let deslocamento=sobra*.3;
      progresso('Story com B-roll','Luz e movimento · take '+(k+1)+' de '+plano.planos.length,.1+.85*k/plano.planos.length);
      if(entradas.length&&plano.ajustar&&sobra>.3&&durC(c)<=12){
        const busca=await analisarClipe(c,false,corpo,'busca');
        if(cancelar||original!==P)return;
        const e=entradas[0],folga=e.de-ini;
        const momento=BR.abertura(busca,durC(c),folga,folga+sobra,e.entrada)??BR.instante(busca,durC(c),deslocamento+folga,folga,folga+sobra,intencaoBR(e.texto).efeito,e.entrada);
        const anterior=textos.at(-1);
        const trechoLigado=direcao&&anterior?.roteiro.take===k-1&&e.de-anterior.ate<=.39?
          BR.buscarPassagem(anterior,busca,durC(c),folga,sobra,d):null;
        deslocamento=trechoLigado??clamp(momento-folga,0,sobra);
      }
      const inicio=c.ini+deslocamento*c.vel;
      const corte=sobra<.00001?{ini:c.ini,fim:c.fim}:{ini:inicio,fim:Math.min(c.fim,inicio+d*c.vel)};
      if(mudo)corte.vol=0;
      cortes.push(corte);
      if(!entradas.length)continue;
      const dados=await analisarClipe({...c,...corte},recorte,corpo,true);
      if(cancelar||original!==P)return;
      if(!dados.length)throw Error('Não consegui ler o take '+(k+1)+'. Confira a mídia no editor.');
      for(const e of entradas){
        const {texto,entrada}=e,intencao=intencaoBR(texto);
        const dur=e.ate-e.de;
        let de=e.de;
        // Se o corte é fixo e há silêncio, deslocar o bloco inteiro, preservando a leitura.
        if(entradas.length===1&&d-dur>.35){
          const inicio=ini+(plano.planos[k-1]?.ov||0)/2;
          const fim=ini+d-(plano.planos[k].ov||0)/2;
          const esq=Math.max(inicio,e.de-.8)-ini,dir=Math.min(fim-dur,e.de+.8)-ini;
          de=ini+(BR.abertura(dados,d,esq,dir,entrada)??BR.instante(dados,d,e.de-ini,esq,dir,intencao.efeito,entrada));
        }
        const ate=de+dur;
        const trecho=dados.filter((_,i)=>ini+i*d/dados.length<ate&&ini+(i+1)*d/dados.length>de);
        if(direcao){
          const passo=d/dados.length,origem=ini+dados.indexOf(trecho[0])*passo;
          pistas.push({origem,d:trecho.length*passo,amostras:trecho.map(({fundo,superficie})=>({fundo,superficie}))});
        }
        const cena=BR.palco(trecho,ALTURAS_STORY,.70,faixaInstagram);
        const tam=cena.compacto?91:118;
        const larg=Math.max(...BR.linhas(texto).map((ws,j,linhas)=>{
          const fina=linhas.length>1&&!j;
          pincelBR.font=fonteCss(fina?7:1,tam*(fina?.55:1));
          return pincelBR.measureText(ws.join(' ')).width/W;
        }));
        const g=BR.entreMaos(trecho,larg,BR.linhas(texto).length>1)||(direcao&&BR.maoAtiva(trecho,larg))||BR.eixo(cena,trecho,larg,faixaInstagram,direcao);
        const estreito=direcao&&!g.maos&&g.larg<larg*.74&&g.y>.235&&texto.trim().split(/\s+/).length===2;
        const rostos=trecho.flatMap(q=>q.pose||[]).filter(Boolean).map(p=>[p.x,p.y]);
        const pessoa=!!g.maos||!!rostos.length||trecho.some(q=>q[.45]?.pessoa>.22&&q[.28]?.pessoa>.12);
        const protecao=rostos.length?Math.min(.9,.03+Math.max(...rostos.map(q=>q[1]))):pessoa?.38:0;
        textos.push({id:novoId('t'),texto,de,ate,manual:true,fonte:1,tam,larg:g.larg,x:g.x,y:g.y,
          cor:g.claro?'#151619':'#ffffff',cor2:'#000000',estilo:'suave',alinh:'center',rot:0,
          caixaAlta:false,atras:g.atras,sombraPlano:'fundo',anim:'cineBroll',saida:'sumir',
          roteiro:{...intencao,entrada,automatico:true,dir:g.dir,box:g.box,superficie:g.superficie,
            direcao,estreito,maos:g.maos,take:k,rostos,corpo:pessoa&&recorte,protecao,
            trilha:g.trilha,amostras:g.amostras}});
      }
    }
    if(cancelar||original!==P)return;
    if(direcao){
      BR.ligarCortes(textos,plano.planos);
      textos.forEach((tx,i)=>{
        const p=pistas[i];
        BR.prepararPlano(tx,p.amostras,tx.de-p.origem,p.d);
      });
    }
    const fontes=plano.ajustar?plano.planos.map(({c},i)=>({
      id:c.id,media:c.media,vel:c.vel,ini:c.ini,fim:c.fim,de:cortes[i].ini,ate:cortes[i].fim
    })):P.brollTexto?.fontes;
    P.clipes.forEach((c,k)=>Object.assign(c,cortes[k]));
    const atuais=layout();
    for(const tx of textos){
      const r=tx.roteiro,i=r.take;
      if(r.plano)r.plano.origem={i,valor:referenciaBR(tx,atuais[i])};
      delete r.rostos;delete r.take;
    }
    P.textos=P.textos.filter(t=>!t.roteiro).concat(textos);
    P.brollTexto={texto:plano.texto,fontes,direcao};rascunhosBR.delete(P);
    st.sel=null;commit();atualizarTudo();irPara(textos[0].de+(textos[0].ate-textos[0].de)*.56);
    status('Story montado. Toque no texto para editar.');
  }catch(err){
    if(P===original){$('erroRoteiro').textContent=err.message;$('roteiroBroll').showModal()}
  }finally{
    corpo?.modelo?.close();storyRodando=false;progresso();
    if(cancelar&&original===P&&!$('roteiroBroll').open)$('roteiroBroll').showModal();
  }
}
if($('arqNovoBroll')){
  $('textoRoteiro').removeAttribute('maxlength');
  $('icNovoBroll').innerHTML=ic('texto');
  $('arqNovoBroll').onchange=async e=>{
    const files=[...e.target.files];e.target.value='';if(!files.length)return;
    await criarProjeto(files,false,true);
    if(P.clipes.length)abrirBroll();
  };
  $('textoRoteiro').oninput=()=>{rascunhosBR.set(P,$('textoRoteiro').value);planoRoteiro()};
  $('cortesRoteiro').onchange=planoRoteiro;
  $('cancelarRoteiro').onclick=()=>$('roteiroBroll').close();
  $('montarRoteiro').onclick=montarRoteiro;
}

window.__videoLite = { montarRapido, escolherRitmo, criarProjetoRapido, trechosRapidos, analisarTake, get P() { return P; }, set P(v) { P = v; }, gerarLegendas, reg, posicionarStory, segmentador, mascaraDe, bufDe, aacDoArquivo, criarProjeto, abrirProjeto, voltarProjetos, voltarUmNivel, mostrarProjetos, lerLista, salvarAgora, get projAtual() { return projAtual; }, get storyRodando() { return storyRodando; }, aplicarPalavrasChave, modoStory, gruposPadrao, commit, atualizarTudo, st, M, V, total, camadas, desenhar, irPara, tocar, parar, acao, selecionar, abrirPainel, dividir, novoTexto, exportarQuadros, exportarAgora, expCalc, get fimAtual() { return fimAtual; }, suportaWebCodecs, grupos, agendarAudio, layout, PD, brollsEm, quadroAD, novoAntesDepois, adicionarBrolls };
botaoPlay(); botoesHist(); ultimo = JSON.stringify(P);
$('icNovo').innerHTML = ic('novo'); $('icNovoStory').innerHTML = ic('story'); if ($('icNovoRapido')) $('icNovoRapido').innerHTML = ic('velocidade');   // página antiga em cache sem o cartão não pode derrubar o app (Caio 08/12 14:52)
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
reg('abriu · ' + navigator.userAgent.replace(/Mozilla\/5.0 |AppleWebKit\S+ |\(KHTML, like Gecko\) /g, '') + ' · tela ' + screen.width + 'x' + screen.height + '@' + devicePixelRatio + ' · standalone ' + !!navigator.standalone + ' · audioSession ' + (navigator.audioSession ? navigator.audioSession.type : 'não tem'));
try { navigator.storage?.estimate?.().then(e => reg('espaço: usa ' + Math.round((e.usage || 0) / 1e6) + ' MB de ' + Math.round((e.quota || 0) / 1e6) + ' MB')); } catch {}
history.replaceState(null, ''); migrar().then(mostrarProjetos).then(() => { // se o Safari fechou o app no meio do story, dizer em que etapa foi e guardar o registro
  const local = new URLSearchParams(location.search).get('storyLocal');
  if (location.port==='8787' && ['localhost','127.0.0.1'].includes(location.hostname) && /^[a-f0-9]{32}$/.test(local||'')) {
    return abrirStoryLocal(local).catch(e=>aviso('Story local',e.message));
  }
  try { const d = JSON.parse(ls('ms-video-etapa') || 'null'), leg = ls('ms-video-leg'), proj = ls('ms-video-retomar'); if (!d && !leg) return;
    ls('ms-video-etapa', null); ls('ms-video-leg', null); ls('ms-video-retomar', null);
    const linhas = JSON.parse(ls('ms-video-log') || '[]'); reg('QUEDA ANTERIOR ao ' + (d?.e || 'legendar') + (leg !== null ? ' com o motor ' + leg : '') + ' · últimas linhas: ' + linhas.slice(-14, -2).filter(l => !l.includes('corte de erro')).map(l => l.replace(/^\S+ \[\S+ (\S+ \S+)\] /, '$1 ')).join(' | ').slice(0, 3000));
    if (leg !== null) ls('ms-video-motor-i', String(indiceMotor(+leg + 1))); else if (d && /recorte|pessoa/.test(d.e)) ls('ms-video-sem-recorte', '1');
    // retoma sozinho o story no mesmo projeto, com o motor seguinte (no máximo 3 retomadas em 10 minutos)
    const r = JSON.parse(ls('ms-video-retomadas') || '[]').filter(t => Date.now() - t < 6e5);
    if (proj && d && Date.now() - d.t < 6e5 && r.length < 3 && (leg === null || (!new URLSearchParams(location.search).has('motor') && +leg < MOTORES.length - 1))) { r.push(Date.now()); ls('ms-video-retomadas', JSON.stringify(r)); reg('retomando o story sozinho (tentativa ' + r.length + ')');
      status('O iPhone fechou a página no meio. Retomando o story com outro motor de fala…', false, 6000); abrirProjeto(proj).then(() => { if (P.clipes.length) modoStory({ retomar: true }); }); }
    else if (!d || Date.now() - d.t < 864e5) aviso('O app fechou no meio do story', 'Da última vez o iPhone fechou a página ao ' + (d?.e || 'escrever a legenda') + '. O diagnóstico ficou neste aparelho. O projeto está guardado: abra-o e toque em Story > Montar o story.'); } catch (e) { reg('ERRO na retomada: ' + (e?.message || e)); } });

/* ================= cópia de segurança (Caio, 02/12/2026: pronto para virar app sem perder projeto) ================= */
PL.guardarDeVez();
$('pjCopia').onclick = async () => {
  try { progresso('Cópia de segurança', 'Juntando projetos e vídeos…', .2); const c = await BK.gerarCopia(m => progresso('Cópia de segurança', m, .5)); progresso();
    const r = await PL.compartilhar(c.arquivo); reg('cópia: ' + c.registros + ' registros, ' + c.mb.toFixed(0) + ' MB, ' + r);
    if (r !== 'cancelado') status('Cópia pronta: ' + c.registros + ' itens, ' + Math.round(c.mb) + ' MB. Guarde no Arquivos ou no iCloud.', false, 6000);
  } catch (err) { progresso(); aviso('Não consegui fazer a cópia', String(err?.message || err)); }
};
$('arqCopia').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { progresso('Restaurando', 'Lendo a cópia…', .2); const r = await BK.restaurarCopia(f, m => progresso('Restaurando', m, .6)); progresso();
    status('Cópia de ' + new Date(r.criado).toLocaleDateString('pt-BR') + ' restaurada: ' + r.registros + ' itens.', false, 6000); mostrarProjetos();
  } catch (err) { progresso(); aviso('Não consegui restaurar', String(err?.message || err)); } };

$('arqBroll').onchange = e => { const f = e.target.files; adicionarBrolls(f); e.target.value = ''; };
$('arqAD').onchange = e => { const f = [...e.target.files]; e.target.value = ''; novoAntesDepois(f); };

/* ================= sons do padrão (tabela de sons do Caio; nunca som sintetizado) ================= */
async function carregarSom(id, file) { try { const ac = AC || new (window.AudioContext || window.webkitAudioContext)(); const ab = await file.arrayBuffer();
  SB[id] = await new Promise((ok, no) => { const r = ac.decodeAudioData(ab, ok, no); if (r && r.then) r.then(ok, no); }); } catch (e) { reg('som do padrão ' + id + ' não abriu: ' + (e?.message || e)); } }
(async () => { for (const [id] of PD.SONS) { const f = await dbGet('som:' + id).catch(() => null); if (f) await carregarSom(id, f); } })();
$('painel').addEventListener('change', async e => { const id = e.target.dataset?.som; if (!id || !e.target.files[0]) return; const f = e.target.files[0]; e.target.value = '';
  await dbPut('som:' + id, f).catch(() => {}); await carregarSom(id, f); status(SB[id] ? 'Som guardado no aparelho.' : 'Não consegui abrir esse arquivo de som.', !SB[id]); atualizarPainel(); });

/* ================= respiro depois do gancho: B-roll de 1,2 s com música cheia e título do kit ================= */
$('arqRespiro').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || P.clipes.length < 1) return;
  try { status('Abrindo o B-roll do respiro…', false, 0); const m = await adicionarMidia(f), ini = Math.min(1, Math.max(0, m.dur - 1.2));
    const velho = P.clipes.findIndex(c => c.respiro); if (velho >= 0) P.clipes.splice(velho, 1);
    const c = { id: novoId('c'), media: m.id, ini, fim: Math.min(m.dur, ini + 1.2), vel: 1, vol: 0, fIn: 0, fOut: 0, modo: 'preencher', fundo: 'video', zoom: 1, x: 0, y: 0, rot: 0, adj: { ...ZERO }, look: 0, tr: { tipo: 'nenhuma', d: .5 }, respiro: true };
    P.clipes.splice(1, 0, c); PD.padrao(P).gancho.ativo = true;
    const L = layout().find(l => l.c.id === c.id);
    if (!P.textos.some(t => t.respiro)) { const { nome, ...K } = KIT.titulo; P.textos.push({ id: novoId('t'), texto: 'TÍTULO', cor: '#ffffff', cor2: '#000000', alinh: 'center', rot: 0, x: .5, ...K, kit: 'titulo', respiro: true, de: L.ini, ate: L.ini + L.d }); }
    else { const t = P.textos.find(t => t.respiro); t.de = L.ini; t.ate = L.ini + L.d; }
    status(''); commit(); atualizarTudo(); irPara(L.ini + .3); const t = P.textos.find(t => t.respiro); selecionar({ tipo: 'texto', id: t.id }); abrirPainel('editarTexto');
    setTimeout(() => { const ta = $('pTexto'); ta && (ta.focus(), ta.select()); }, 60);
  } catch (err) { status(err?.message || String(err), true); } };

// A revisão usa o mesmo canvas e o mesmo projeto do editor.
function rotuloSaida() {
  const e = expOp();
  $('gerar').textContent = P.rapido ? 'Exportar · ' + e.res + 'p · ' + e.fps + ' fps' : 'Exportar ' + e.fps + ' fps';
  $('exportar').querySelector('span').textContent = !$('entrega').hidden && !P.rapido ? 'Qualidade' : 'Exportar';
}
function revisar(ativa = true) {
  document.body.classList.toggle('revisao', ativa && !!P.rapido);
  $('entrega').hidden = !ativa;
  $('completo').hidden = !P.rapido;
  $('variar').textContent = P.rapido ? 'Outra versão' : 'Mudar estilo';
  $('resultado').hidden = !ativa || !!P.rapido;
  $('prev').title = ativa && P.rapido ? 'Tocar ou pausar' : '';
  if (ativa) {
    parar();
    fecharPainelJa();
    selecionar(null);
    irPara(0);
  }
  rotuloSaida();
  requestAnimationFrame(encaixarTela);
}
$('gerar').onclick = () => exportarAgora();
$('completo').onclick = () => revisar(false);
$('prev').addEventListener('click', () => {
  if (document.body.classList.contains('revisao') && !st.exportando) $('play').click();
});

let ajusteRapido;
function configurarCortes(config) {
  ajusteRapido = config;
  $('cortes').hidden = false;
  $('estiloStory').hidden = true;
  $('ritmo').value = config.ritmo;
  $('escolha').value = config.modo;
  $('duracao').replaceChildren();
  opcoesDuracao();
  mostrarAjustes();
}
function opcoesDuracao() {
  const r = $('ritmo').value, modo = $('escolha').value;
  const medias = ajusteRapido.medias.map(id => M[id]).filter(Boolean);
  const lista = $('duracao'), atual = lista.value || String(ajusteRapido.alvo);
  lista.replaceChildren();
  const vistos = new Set();
  for (const alvo of [0, 15, 30, 45]) {
    const tr = trechosRapidos(medias, r, alvo);
    if (!tr.length) continue;
    const ds = tr.map(x => x.fim - x.ini);
    const tempo = ds.reduce((s,d,i) => s + d - (modo !== 'seco' && i % 3 === 2 && ds[i+1] ? Math.min(.45,d/2,ds[i+1]/2) : 0),0).toFixed(1);
    if (vistos.has(tempo)) continue;
    vistos.add(tempo);
    lista.add(new Option(tempo.replace('.', ',') + ' s' + (alvo ? '' : ' · todos os cortes'), alvo));
  }
  if ([...lista.options].some(o => o.value === atual)) lista.value = atual;
}
$('ritmo').onchange = $('escolha').onchange = opcoesDuracao;
$('ajustes').onclick = () => {
  parar();
  if (P.rapido) return configurarCortes(P.rapido);
  if (!P.story) return revisar(false);
  ajusteRapido = null;
  $('cortes').hidden = true;
  $('estiloStory').hidden = false;
  $('destaque').replaceChildren(...Object.entries(KW).map(([k,v]) => new Option(v.nome,k)));
  $('destaque').value = KW[P.story.kwEstilo] ? P.story.kwEstilo : 'letreiro';
  mostrarAjustes();
};
function mostrarAjustes() {
  $('trilha').textContent = P.musica ? 'Trocar música' : 'Adicionar música';
  $('trilha').hidden = $('entrega').hidden;
  $('opcoes').returnValue = '';
  $('opcoes').showModal();
};
function mudarDestaque(k) {
  P.story.kwEstilo = k;
  aplicarPalavrasChave();
  resumoStory();
  commit();
  atualizarTudo();
  irPara(0);
}
$('opcoes').querySelector('form').onsubmit = e => {
  const acao = e.submitter?.value;
  if (acao === 'musica') $('arqMusica').click();
  if (acao !== 'ok') return;
  if (ajusteRapido) montarRapido($('ritmo').value, +$('duracao').value, $('escolha').value).then(ok => { if (ok) revisar(); });
  else mudarDestaque($('destaque').value);
};
$('variar').onclick = () => {
  parar();
  if (P.rapido) {
    const {ritmo, alvo, modo} = P.rapido;
    const ritmos = ['misto','2','1.5','3'];
    montarRapido(ritmos[(ritmos.indexOf(ritmo)+1)%ritmos.length], alvo, modo);
  } else {
    if (!P.story || !P.palavras.length) return revisar(false);
    const temas = [['karaoke','destaque'],['caixa','fino'],['padrao','letreiro']];
    const [leg,k] = temas[(temas.findIndex(([l]) => l === P.leg.estilo)+1)%temas.length];
    P.leg.estilo = leg;
    P.leg.ppl = 3;
    mudarDestaque(k);
    resumoStory();
    const w = P.palavras[0];
    irPara((w.de+w.ate)/2);
  }
};

async function revisarTrechos(){
  if(!P.palavras.length||storyRodando||legRodando)return;
  const ws=P.palavras.slice();
  if(!await conferirFala(ws,P.motorLegenda||'Legenda',true))return;
  if(JSON.stringify(ws)===JSON.stringify(P.palavras))return;
  P.palavras=ws;
  if(P.story)aplicarPalavrasChave();
  commit();atualizarTudo();pedirDesenho();salvarEmFundo();
  if(P.story)resumoStory();
}
function resumoStory() {
  const r = P.cortesFala || {};
  const estilo = EST_LEG.find(([k]) => k === P.leg.estilo)?.[1] || '';
  $('resultado').textContent = [P.motorLegenda, estilo, 'Pausas: ' + (r.pausas||0), 'Retomadas e hesitações: ' + (r.erros||0), 'Destaques: ' + P.textos.filter(t=>t.kw || t.manual).length].join(' · ');
  if(P.palavras.length){
    const n=duvidasFala(P.palavras,layout()).length;
    const b=document.createElement('button');b.id='ouvirDuvidas';b.type='button';
    b.textContent=n?'Ouvir '+n+(n===1?' trecho':' trechos'):'Conferir fala';
    b.onclick=revisarTrechos;
    $('resultado').append(b);
  }
}


// Uma cópia local editável por projeto. Reabrir preserva as mudanças do aparelho.
async function abrirStoryLocal(id) {
  const key='local-'+id;
  if(await dbGet('proj:'+key)) return abrirProjeto(key);
  const res=await fetch('/api/montage/project/'+id,{cache:'no-store'});
  if(!res.ok) throw Error('Projeto indisponível no Mac.');
  const origem=await res.json(), spec=origem.storyLocal;
  const m=origem.media?.find(v=>v.id===spec?.media);
  if(!m || !/^media\/[a-f0-9]{32}\.mp4$/.test(m.path) || !Array.isArray(spec.textos)) throw Error('Este projeto não tem um Story preparado.');
  const src=await fetch('/montage-media/'+m.path);
  if(!src.ok) throw Error('Não encontrei a mídia no Mac.');
  const file=new File([await src.blob()],'Story.mp4',{type:'video/mp4'});
  limparEditor();
  const media=await adicionarMidia(file,true,novoId('m'));
  if(!await media.guardando) throw Error('Sem espaço para guardar o Story.');
  P=novoProjeto(); P.nome=origem.name; projAtual=key;
  P.clipes.push({id:novoId('c'),media:media.id,ini:0,fim:media.dur,vel:1,vol:0,fIn:0,fOut:0,modo:'preencher',fundo:'video',zoom:1,x:0,y:0,rot:0,adj:{...ZERO,...spec.adj},look:0,tr:{tipo:'nenhuma',d:.5}});
  P.textos=spec.textos;
  if(spec.palavras){
    P.clipes[0].vol=1;
    P.palavras=spec.palavras;P.leg={...P.leg,...spec.leg};P.story=spec.story;
  }
  entrarEditor(); aplicarFormato(); atualizarTudo(); irPara(0); await salvarAgora();
}
