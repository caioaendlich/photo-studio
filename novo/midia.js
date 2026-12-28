// Fotos, vídeos e som. Um objeto por arquivo; o resto do app só conhece "quadro" e "som".
export const M = new Map(); let ctxSom;
export const som = () => ctxSom ||= new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 });
const evento = (el, nome, ms = 12000) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('A mídia demorou para responder.')), ms); el.addEventListener(nome, () => { clearTimeout(t); ok(); }, { once: true }); el.addEventListener('error', () => { clearTimeout(t); no(new Error('Este aparelho não abriu a mídia.')); }, { once: true }); });
export function novoVideo(m) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = m.url; return v; }
export async function abrir(id, blob) {
  if (M.has(id)) return M.get(id); const m = { id, blob, tipo: /^video/.test(blob.type) || /\.(mov|mp4|m4v|webm)$/i.test(blob.name || '') ? 'video' : /^audio/.test(blob.type) ? 'audio' : 'foto' };
  if (m.tipo === 'foto') { let b; try { b = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch { const i = new Image(); i.src = URL.createObjectURL(blob); await i.decode(); b = i; }
    const w = b.width, h = b.height, k = Math.min(1, 3000 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close?.(); Object.assign(m, { img: c, w: c.width, h: c.height, dur: 0 }); }
  else { m.url = URL.createObjectURL(blob); if (m.tipo === 'video') { const v = m.video = novoVideo(m); if (v.readyState < 1) await evento(v, 'loadedmetadata'); m.w = v.videoWidth; m.h = v.videoHeight; m.dur = v.duration; if (!Number.isFinite(m.dur)) { v.currentTime = 1e7; await evento(v, 'seeked').catch(() => {}); m.dur = v.duration; v.currentTime = 0; } if (!m.w) throw new Error('O vídeo abriu sem imagem.'); } }
  M.set(id, m); return m;
}
// som inteiro decodificado: serve à prévia, ao corte de pausas, à legenda e à exportação
export function ouvir(m) { if (m.tipo === 'foto') return Promise.resolve(null); return m.som ||= (async () => { if (m.blob.size > 420e6) return null; const a = await m.blob.arrayBuffer(); try { return await som().decodeAudioData(a); } catch { return null; } })().then(b => (m.buf = b, b)); }
let avisa = true, nAv = 0, fAv = 0;
export async function ir(v, t) { // só segue quando a imagem nova foi mesmo pintada
  t = Math.min(Math.max(0, t), Math.max(0, v.duration - .03)); if (Math.abs(v.currentTime - t) < .002 && v.readyState >= 2 && !v.seeking) return;
  let pintou; if (avisa && v.requestVideoFrameCallback) pintou = Promise.race([new Promise(r => v.requestVideoFrameCallback(() => r(1))), new Promise(r => setTimeout(() => r(0), 350))]);
  v.currentTime = t; if (v.seeking) await evento(v, 'seeked', 6000).catch(() => {}); if (v.readyState < 2) await evento(v, 'loadeddata', 6000).catch(() => {});
  if (pintou) { nAv++; if (!await pintou) fAv++; if (nAv === 6 && fAv >= 5) avisa = false; } }
// trechos com voz, pela energia: usado para saber se o vídeo é de fala e para cortar pausas
export function trechosDeVoz(buf, ini, fim) { const sr = buf.sampleRate, d = buf.getChannelData(0), J = Math.round(sr * .03), v = []; for (let i = Math.floor(ini * sr); i + J < Math.min(d.length, fim * sr); i += J) { let s = 0; for (let k = i; k < i + J; k += 3) s += d[k] * d[k]; v.push(Math.sqrt(s / (J / 3))); }
  if (v.length < 10) return { tem: false, partes: [] }; const o = [...v].sort((a, b) => a - b), chao = o[Math.floor(o.length * .12)], alto = o[Math.floor(o.length * .92)], lim = Math.max(chao * 2.6, alto * .13, .0045), partes = []; let a = -1, q = 0;
  v.forEach((x, i) => { if (x > lim) { if (a < 0) a = i; q = 0; } else if (a >= 0 && ++q > 11) { partes.push([ini + a * .03, ini + (i - q + 1) * .03]); a = -1; q = 0; } }); if (a >= 0) partes.push([ini + a * .03, fim]);
  const falado = partes.filter(p => p[1] - p[0] > .18); return { tem: alto > .012 && alto > chao * 3 && falado.reduce((s, p) => s + p[1] - p[0], 0) > (fim - ini) * .35, partes: falado }; }
