// Ponte entre o motor e a tela. O motor nunca mexe em botão nem em painel: avisa por aqui e a tela decide o que mostrar.
export const VERSAO = '20261231-estudio13', SESSAO = Math.random().toString(36).slice(2, 6), T0 = Date.now();
export const ui = {};
const passa = n => (...a) => ui[n]?.(...a);
export const status = passa('status'), progresso = passa('progresso'), avisoPreparo = passa('avisoPreparo'), atualizarTempo = passa('tempo'), botaoPlay = passa('play'),
  desenharTL = passa('linha'), rolarTL = passa('linhaEm'), atualizarTudo = passa('tudo'), selecionar = passa('selecionar'), encaixar = passa('encaixar'), commit = passa('commit'), salvarDepois = passa('salvarDepois'), mediu = passa('mediu');
export const aviso = async (...a) => ui.aviso?.(...a);
export const pedirArquivo = async (...a) => ui.pedirArquivo?.(...a);
export function reg(msg) {
  const l = '[' + VERSAO + ' ' + SESSAO + ' +' + ((Date.now() - T0) / 1000).toFixed(1) + 's] ' + msg; console.log(l);
  try { const a = JSON.parse(localStorage.getItem('ms-video-log') || '[]'); a.push(new Date().toISOString().slice(11, 19) + ' ' + l); localStorage.setItem('ms-video-log', JSON.stringify(a.slice(-80))); } catch {}
}
