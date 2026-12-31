// Quem escreve a legenda: prepara o som de cada vídeo, acha a voz, manda ouvir em janelas curtas e confere no fim.
// A fala é escrita uma vez por vídeo e fica presa a ele: cortar, mover ou esticar o take não pede para ouvir de novo.
import { P, M, st, clamp, novoId, ls, ehAD, V, projAtual } from '../motor/estado.js';
import { bufDe, picoDe, soltarVideo } from '../motor/midia.js';
import { corrigirTermos, corrigirVocab, aplicarAprendido } from '../motor/vocabulario.js'; import { numeros } from '../motor/enfase.js';
import { refazPor, refazLer } from '../motor/guarda.js';
import { reg } from '../motor/ganchos.js';
import { trechosDeVoz, vozPeloVolume, cobertura } from './voz.js'; import { PARTES, GUARDA, endereco } from './modelo.js';

// Do melhor para o mais leve. Se o iPhone derrubar a página com um deles aberto, na volta o app usa o seguinte.
// 'br' é o modelo treinado em português do Brasil. Medido com a voz do Caio, em 31/12/2026: quase sem erro. Os outros são reserva.
export const MOTORES = [{ motor: 'br', modelo: 'português do Brasil', palavra: true }, { motor: 'v2', modelo: 'base', palavra: true }, { motor: 'v2', modelo: 'tiny', palavra: true }, { motor: 'v2', modelo: 'tiny', palavra: false }, { motor: 'v3', modelo: 'tiny', palavra: false }];
if (ls('ms-video-motor-v') !== '4') { ls('ms-video-motor-i', '0'); ls('ms-video-motor-v', '4'); }
export const indice = n => Number.isInteger(+n) ? clamp(+n, 0, MOTORES.length - 1) : 0;
export const motorAtual = () => indice(new URLSearchParams(location.search).get('motor') ?? ls('ms-video-motor-i'));
// Se ele troca de app no meio, o iPhone pode fechar a página por conta própria: isso não é falha do motor e não o rebaixa.
let emUso = null; export const marcaLeg = m => { emUso = m; ls('ms-video-leg', document.visibilityState === 'hidden' ? null : m); };
document.addEventListener('visibilitychange', () => { if (emUso !== null) ls('ms-video-leg', document.visibilityState === 'hidden' ? null : emUso); });

// O modelo bom já está neste aparelho? São sete arquivos, guardados uma vez só.
export const OUVIDO_MB = 440;
export async function temOuvido() { try { const c = await caches.open(GUARDA); for (const p of PARTES) if (!(await c.match(endereco(p)))) return false; return true; } catch { return false; } }
export const baixarOuvido = andar => trabalhar('ouvido-worker.js', true, { soBaixar: true }, [], d => { if (d.baixando !== undefined) andar(d.baixando); });
let parar = null;
export const cancelarFala = () => { parar?.(); };
const CANCELADO = 'cancelado';

function trabalhar(arq, modulo, carga, passar, aoFalar) {
  return new Promise((ok, no) => { let w; try { w = new Worker(new URL(arq, import.meta.url), modulo ? { type: 'module' } : undefined); } catch (e) { return no(e); }
    const fim = (f, v) => { parar = null; try { w.terminate(); } catch {} f(v); }; parar = () => fim(no, new Error(CANCELADO));
    w.onerror = e => fim(no, new Error(e.message || 'não abriu')); w.onmessage = ({ data: d }) => { if (d.ok) return fim(ok, d); if (d.erro) return fim(no, new Error(d.erro)); aoFalar?.(d); };
    w.postMessage(carga, passar); });
}
async function em16k(buf, de, ate) { // só o trecho usado, em mono; aparelho que não renderiza em 16 kHz passa por 48 kHz
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, D = ate - de;
  const faz = async sr => { const oc = new OC(1, Math.ceil(D * sr) + 1, sr), s = oc.createBufferSource(); s.buffer = buf; s.connect(oc.destination); s.start(0, de, D); return oc.startRendering(); };
  try { return new Float32Array((await faz(16000)).getChannelData(0)); } catch (e) { reg('16 kHz direto falhou (' + (e?.message || e) + '), usando 48 kHz'); const d = (await faz(48000)).getChannelData(0), a = new Float32Array(Math.floor(d.length / 3)); for (let i = 0; i < a.length; i++) a[i] = (d[i * 3] + d[i * 3 + 1] + d[i * 3 + 2]) / 3; return a; }
}
// Mapa de voz do vídeo. Serve à legenda e ao corte de pausas.
export async function mapaDeVoz(m) {
  if (m.voz) return m.voz; const buf = await bufDe(m); if (!buf || picoDe(buf) < .002) return (m.voz = { trechos: [], mudo: true });
  const uso = P.clipes.filter(c => c.media === m.id), de = Math.max(0, Math.min(...uso.map(c => c.ini), 0)), ate = Math.min(buf.duration, Math.max(...uso.map(c => c.fim), .1) + 2), audio = await em16k(buf, de, ate);
  let r, por = 'detector'; try { r = await trabalhar('voz-worker.js', false, { audio: audio.slice() }); } catch (e) { if (e.message === CANCELADO) throw e; reg('detector de voz não abriu (' + e.message + '), usando o volume'); r = vozPeloVolume(audio); por = 'volume'; }
  const T = trechosDeVoz(r.prob, r.passo, audio.length / 16000); reg('voz: ' + T.length + ' trecho(s), ' + T.reduce((s, [a, b]) => s + b - a, 0).toFixed(1) + ' s de fala em ' + (ate - de).toFixed(1) + ' s, por ' + por);
  return (m.voz = { trechos: T.map(([a, b]) => [a + de, b + de]), de, ate, audio, por });
}
export const midiasComFala = () => [...new Set(P.clipes.filter(c => !ehAD(c) && c.vol > 0 && !c.respiro).map(c => c.media))].map(id => M[id]).filter(m => m && !m.imagem);

// andar({etapa, p, texto}) alimenta a tela. Devolve { palavras, faltas, cobertura } ou lança erro.
export async function escreverFala(andar, { deNovo = false, simples = false } = {}) {
  const ms = midiasComFala(), fonte = [], faltas = []; let coberto = 0, falado = 0, mudos = 0, erro = null;
  const dono = projAtual, vivo = () => { if (st.cancelar || projAtual !== dono) throw new Error(CANCELADO); };
  for (const [k, m] of ms.entries()) {
    const parte = p => (k + p) / ms.length, qual = ms.length > 1 ? ` · vídeo ${k + 1} de ${ms.length}` : '';
    let F = deNovo ? null : await refazLer('fala:' + m.id).catch(() => null);
    const alvo = Math.max(motorAtual(), simples ? 1 : 0); if (!(F?.completa && F.versao === 4 && (F.br || alvo > 0))) {
      andar({ etapa: 'Lendo o som' + qual, p: parte(.02) }); const vz = await mapaDeVoz(m); vivo(); if (vz.mudo) { mudos++; continue; } if (!vz.trechos.length) continue;
      const rel = ([a, b]) => [a - vz.de, b - vz.de], prontas = F?.versao === 4 && alvo > 0 && !F.br ? F.ws : []; let ws = [...prontas], r = null, usado = false;
      for (const id in V) soltarVideo(id);   // o modelo de fala precisa da memória dos vídeos abertos
      for (let mi = alvo; mi < MOTORES.length && !r; mi++) { marcaLeg(String(mi)); const cfg = MOTORES[mi], br = cfg.motor === 'br'; usado = br; reg('legenda: motor ' + mi + ' (' + cfg.motor + ' ' + cfg.modelo + (cfg.palavra ? ', palavra' : ', frase') + ')');
        try { const a = vz.audio.slice();
          r = await trabalhar(br ? 'ouvido-worker.js' : 'escuta-worker.js', true, { audio: a, voz: vz.trechos.map(rel), prontas: ws.map(w => ({ ...w, de: w.de - vz.de, ate: w.ate - vz.de })), cfg, base: new URL('../../celular/', import.meta.url).href }, [a.buffer], d => {
            if (d.baixando !== undefined) andar({ etapa: 'Baixando o modelo de fala, só na primeira vez', p: parte(.04 + d.baixando * .1), baixa: d.baixando });
            else if (d.ouvindo !== undefined) andar({ etapa: (d.conferindo ? 'Conferindo o que faltou' : 'Ouvindo a fala') + qual, p: parte(.15 + d.ouvindo * .83) });
            else if (d.parte) { ws.push(...d.parte.map(w => ({ ...w, de: w.de + vz.de, ate: w.ate + vz.de }))); andar({ texto: d.parte.map(w => w.w).join(' ') }); refazPor('fala:' + m.id, { versao: 4, br, ws, completa: false }).catch(() => {}); }
            else if (d.etapa) reg('legenda: ' + d.etapa + ' · ' + d.mb + ' MB'); });
        } catch (e) { marcaLeg(null); vivo(); if (e.message === CANCELADO) throw e; erro = e; ws = [...prontas]; reg('legenda: motor ' + mi + ' falhou: ' + e.message); if (br && /network|fetch|load failed/i.test(e.message)) throw new Error('baixa-parou'); if (/fetch|network|load failed|carregar/i.test(e.message) && !navigator.onLine) break; } }
      marcaLeg(null); if (r && usado) ls('ms-video-br-q', null); if (!r) throw new Error(erro?.message || 'o modelo de fala não abriu'); vivo();
      F = { versao: 4, br: usado, completa: true, ws: r.ws.map(w => ({ ...w, de: w.de + vz.de, ate: w.ate + vz.de })), faltas: r.faltas.map(([a, b]) => [a + vz.de, b + vz.de]) }; refazPor('fala:' + m.id, F).catch(() => {});
      coberto += cobertura(vz.trechos, F.ws); falado++; reg('legenda: ' + F.ws.length + ' palavras, ' + Math.round(cobertura(vz.trechos, F.ws) * 100) + '% da voz com texto, ' + F.faltas.length + ' trecho(s) sem texto');
    }
    let ws = F.ws.map(w => ({ ...w })); ws.forEach((w, i) => { if (/^lazer/i.test(w.w) && ws.slice(Math.max(0, i - 4), i + 5).some(v => /^(co2|fracionado|ablativo|disparo|pulsado)/i.test(v.w))) w.w = w.w.replace(/lazer/i, x => x[0] === 'L' ? 'Laser' : 'laser'); });
    ws = numeros(aplicarAprendido(corrigirVocab(corrigirTermos(ws))));
    fonte.push(...ws.map(({ de, ate, ...w }) => ({ ...w, id: novoId('w'), m: m.id, s: de, e: Math.max(de + .06, ate) }))); faltas.push(...F.faltas.map(([s, e]) => ({ m: m.id, s, e })));
  }
  if (mudos && !fonte.length) throw new Error('som-mudo');
  return { fonte, faltas, cobertura: falado ? coberto / falado : 1 };
}
