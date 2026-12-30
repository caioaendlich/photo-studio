// Prévia do movimento: a mesma conta que o vídeo exportado usa, no relógio da tela.
import { st, ganchos } from './motor.js'; import { ui } from '../motor/ganchos.js';
let raf = 0; export const tocando = () => !!raf;
export function parar(volta) { cancelAnimationFrame(raf); const era = raf; raf = 0; if (st.motion.preview && (volta || era)) { st.motion.preview = false; st.motion.time = 0; ganchos.pedir(); } if (era) ui.tudo?.(true); }
export function irPara(t) { cancelAnimationFrame(raf); raf = 0; st.motion.time = Math.max(0, Math.min(st.motion.duration, t)); st.motion.preview = true; ganchos.pedir(); }
export function tocar(de = 0, ate = st.motion.duration) { cancelAnimationFrame(raf); const t0 = performance.now(); st.motion.preview = true; const passo = q => { const t = de + (q - t0) / 1000; if (t >= ate) { parar(true); return; } st.motion.time = Math.max(0, t); ganchos.agora(); raf = requestAnimationFrame(passo); }; raf = requestAnimationFrame(passo); ui.tudo?.(true); }
ui.pararPrevia = () => { if (raf || st.motion.preview) parar(true); };
