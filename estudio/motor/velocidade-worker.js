// Faz a conta da velocidade fora da tela, para nada travar enquanto isso.
import { esticar, aquecer } from './velocidade.js';
self.onmessage = ({ data: { ch, sr, vel, quente } }) => { try { const r = esticar(ch, sr, vel); if (quente) aquecer(r, sr); self.postMessage({ r }, r.map(x => x.buffer)); } catch (e) { self.postMessage({ erro: String(e?.message || e) }); } };
