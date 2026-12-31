const falaSensivel=k=>/^(nao|sem|nunca|nem|sim|menos|mais|um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|cem|mil|mg|ml|unidades)$|\d/.test(k);
import { limparTermo } from './palavras.js';
import { ls, projAtual } from './estado.js';
import { reg } from './ganchos.js';

// Termos do consultório que o modelo de fala pequeno erra (Caio, 07/12/2026: "bar e HD" no lugar de Body HD).
// Cada regra troca uma sequência de palavras por outra, mantendo o tempo da primeira à última palavra trocada.
const TERMOS = [[/^Ac[aâ]nula$/, 'A cânula'], [/^ac[aâ]nula$/, 'a cânula'], 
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
  [/^bio\s*-?(esfilador|sfilador|stimulador|estilador|estimuladora)$/i, 'bioestimulador'], [/^bio\s*-?(esfiladores|sfiladores|stimuladores)$/i, 'bioestimuladores'], [/^[ií]ndolor$/, 'indolor'],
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

// Palavra que vale conferir: o próprio modelo ficou em dúvida, ou é número, dose e negação.
function duvidaFala(w) {
  if(w.conferida)return false;
  const k=limparTermo(w.w);
  const sensivel=falaSensivel(k);
  return !!(w.sug||w.trocada||w.incerta||/^[\-‐]/u.test(w.w)||
    w.sinal<18||(!w.expressaoExata&&w.media<39)||(sensivel&&w.sinal<62));
}

export { TERMOS, corrigirTermos, VOCAB, semAcento, dist, soTerminacao, VOCAB_N, corrigirVocab, APR, aprLer, aprSalvar, chaveW, aprender, aplicarAprendido, duvidaFala };
