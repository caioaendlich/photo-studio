import { temTabela } from './cores.js';

let W = 1080;
let H = 1920;
const FONTES = [
  ['Montserrat', '800', 'Montserrat'], ['General Sans', '600', 'General Sans'], ['Satoshi', '700', 'Satoshi'],
  ['Anton', '400', 'Anton'], ['Archivo', '900', 'Archivo'], ['Jost', '300', 'Jost fina'], ['Jost', '500', 'Jost'],
  ['Satoshi', '300', 'Satoshi fina'], ['Instrument Serif', 'italic 400', 'Serif itálica'], ['Instrument Serif', '400', 'Serif'],
  ['Bodoni Moda', '900', 'Bodoni'], ['Melodrama', '400', 'Melodrama'],
  ['Noto Sans ExtraCondensed', '900', 'Noto condensada'], ['Six Caps', '400', 'Six Caps'],
  ['Space Grotesk', '700', 'Space Grotesk'], ['Supreme', '700', 'Supreme'], ['Supreme', '300', 'Supreme fina'], ['Figtree', '300', 'Figtree fina'], ['Archivo Leve', '300', 'Archivo fina']
];   // a posição na lista é o que o projeto guarda: fonte nova entra sempre no fim
const F_LEG = 4;
const F_SIXCAPS = 13;
const CORES = ['#ffffff', '#d7dbe2', '#9aa1ad', '#4a4f59', '#000000', '#9fc4ff', '#3b7bff', '#ff3a34'];   // branco e cinzas primeiro; azul e vermelho do laser. Qualquer outra cor fica no seletor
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
  ['Grafite',{co:.185,sa:-.085,sh:.085,hi:-.135,te:-.04}],
  // 31/12/2026: as que valem agora. As de cima continuam só para projeto antigo abrir igual.
  ['Corrigida',{}],['Pele viva',{}],['Clínica',{}],['Cinema',{}],['Editorial',{}],['Fim de tarde',{}],['Noite',{}],['P&B · erro',{}]
];
const ordemLooks=[0,13,14,15,16,17,18,19,20];
function receitaCor(i,forca=1){
  const adj={...ZERO};
  for(const [k,v] of Object.entries(LOOKS[i][1]))adj[k]=v*forca;
  return adj;
}
function escolherCor(c,i){
  // As cores de 13 em diante e o P&B vêm da tabela (motor/cores.js): o ajuste fino fica livre para ele.
  c.look=i;c.forcaCor=1;c.adj=temTabela(i)?{...ZERO}:receitaCor(i);c.corNova=i>0 && i!==9 && !temTabela(i);
}
function regularCor(c,valor){
  // Só a parcela do filtro muda. Os ajustes manuais continuam independentes.
  if(temTabela(c.look)){c.forcaCor=valor;return}
  const antes=receitaCor(c.look,c.forcaCor??1),depois=receitaCor(c.look,valor);
  for(const [k,,min,max] of AJUSTES) c.adj[k]=clamp((c.adj[k]||0)+depois[k]-antes[k],min,max);
  c.forcaCor=valor;
}
const TRANS = [['nenhuma', 'Corte seco'], ['dissolver', 'Dissolver'], ['preto', 'Passar pelo preto'], ['branco', 'Flash branco'],
  ['zoom', 'Zoom'], ['deslizar', 'Deslizar'], ['subir', 'Empurrar para cima'],
  ['janela', 'Um dentro do outro'], ['fatias', 'Recorte em fatias'], ['abrir', 'Abrir no meio']];   // Caio 08/12/2026: transições de recorte de tela
const EST_TEXTO = [['suave', 'Sombra suave'], ['simples', 'Simples'], ['sombra', 'Sombra'], ['caixa', 'Caixa escura'], ['caixaClara', 'Caixa clara'], ['caixaCor', 'Caixa colorida'], ['oco', 'Texto em dois planos'], ['janela', 'Janela (faixa vazada)']];
const ehAtras = tx => tx.atras || tx.estilo === 'oco';   // o contorno no objeto sempre usa o recorte da pessoa
const EST_LEG = [['padrao', 'Uma linha'], ['reels', 'Palavra cresce'], ['caixa', 'Palavra em caixa'], ['karaoke', 'Karaokê'], ['limpa', 'Acende com a fala'], ['editorial', 'Fina']];
const FORMATOS = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };
let uid = 0;
const novoId = p => p + Date.now().toString(36) + (++uid).toString(36);
const novoProjeto = () => ({ formato: '9:16', clipes: [], textos: [], palavras: [], camadas: [],
  leg: { estilo: 'padrao', fonte: F_LEG, tam: 56, cor: '#ffffff', corAtiva: '#ffffff', y: 0.70, ppl: 5, caixaAlta: false },
  musica: null });
let P = novoProjeto();
const porP = p => { P = p; };
let projAtual = null;
const porProjeto = id => { projAtual = id; };
const porFormato = f => { [W, H] = FORMATOS[f] || FORMATOS['9:16']; };
const SB = {};   // sons do padrão guardados no aparelho (id da ação → AudioBuffer)
const M = {};   // mídias: id → { id, file, url, dur, thumbs, buf }
const V = {};   // vídeo por clipe: clipId → <video>
// ouvindo: o motor de fala está trabalhando; cancelar: pedido de parar o que estiver em andamento
const st = { t: 0, tocando: false, sel: null, exportando: false, guias: null, ouvindo: false, montando: false, cancelar: false, arrastando: false };
const selObj = () => { const s = st.sel; if (!s) return null; return (s.tipo === 'clipe' ? P.clipes : s.tipo === 'texto' ? P.textos : s.tipo === 'broll' ? P.camadas || [] : []).find(x => x.id === s.id) || null; };
const fmt = s => (Math.round(s * 10) / 10).toFixed(1).replace('.', ',');
const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return String(m).padStart(2, '0') + ':' + (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ','); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
// B-roll por cima: vídeo com tempo próprio na sequência, mudo, sobre o take principal (como as Camadas do Video Studio).
const ehAD = c => c && c.tipo === 'ad';
function brollsEm(t) { return (P.camadas || []).filter(b => t >= b.de && t < b.ate).map(b => ({ c: b, local: b.ini + (t - b.de) * (b.vel || 1) })); }
function alfaBroll(b, t) { const f = b.fade ?? .15; return Math.min(f ? clamp((t - b.de) / f, 0, 1) : 1, f ? clamp((b.ate - t) / f, 0, 1) : 1); }
const radC = [0, 1].map(() => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; });
const rampa = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const suave = q => q * q * (3 - 2 * q);
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} return null; };

export { W, H, FONTES, F_LEG, F_SIXCAPS, CORES, ZERO, AJUSTES, LOOKS, ordemLooks, receitaCor, escolherCor, regularCor, TRANS, EST_TEXTO, ehAtras, EST_LEG, FORMATOS, uid, novoId, novoProjeto, P, SB, M, V, st, fmt, fmtT, clamp, esc, durC, layout, total, ease, camadas, ehAD, brollsEm, alfaBroll, radC, rampa, suave, ls, porP, projAtual, porProjeto, porFormato, selObj };
