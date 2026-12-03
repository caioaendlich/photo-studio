// Ponte entre o Media Studio e o aparelho. Hoje roda como app da web (atalho na tela inicial); quando for empacotado
// como app nativo (Capacitor, pasta VideoStudio/app-nativo), as mesmas funções passam a usar os recursos nativos sem
// mudar o editor. Caio, 02/12/2026: "versão pronta para ser transformada em app".
const cap = () => window.Capacitor;
export const nativo = () => !!cap()?.isNativePlatform?.();
const plugin = n => cap()?.Plugins?.[n];

// mantém a tela acesa (exportação longa no iPhone para quando a tela apaga)
let trava = null;
export async function telaAcesa(ligar) {
  try {
    if (nativo() && plugin('KeepAwake')) return ligar ? plugin('KeepAwake').keepAwake() : plugin('KeepAwake').allowSleep();
    if (ligar) { if (!trava && navigator.wakeLock) { trava = await navigator.wakeLock.request('screen'); trava.addEventListener?.('release', () => { trava = null; }); } }
    else if (trava) { await trava.release(); trava = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && trava === null && telaAcesa.pedida) telaAcesa(true); });

// salvar o vídeo na galeria ou abrir a folha de compartilhar; devolve 'galeria' | 'folha' | 'baixado' | 'cancelado'
export async function compartilhar(arquivo) {
  if (nativo()) {
    const fs = plugin('Filesystem'), share = plugin('Share');
    if (fs && share) { // grava no cache do app e entrega o caminho à folha nativa (sem passar o vídeo inteiro por texto)
      // em pedaços de 3 MB: vídeo de centenas de MB não cabe numa string só
      const nome = arquivo.name, P = 3 * 1024 * 1024; let w = null;
      for (let i = 0; i < arquivo.size || i === 0; i += P) {
        const dados = await paraBase64(arquivo.slice(i, i + P));
        if (i === 0) w = await fs.writeFile({ path: nome, data: dados, directory: 'CACHE' }); else await fs.appendFile({ path: nome, data: dados, directory: 'CACHE' });
      }
      try { await share.share({ files: [w.uri] }); return 'folha'; } catch { return 'cancelado'; }
    }
  }
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo] }); return 'folha'; } catch (e) { if (e.name === 'AbortError') return 'cancelado'; }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(arquivo); a.href = u; a.download = arquivo.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000); return 'baixado';
}
const paraBase64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(f); });

// pede ao sistema para não apagar os projetos quando faltar espaço; devolve se ficou garantido
export async function guardarDeVez() { try { return await navigator.storage?.persist?.() ?? false; } catch { return false; } }
export async function espaco() { try { const e = await navigator.storage?.estimate?.(); return e ? { usadoMB: e.usage / 1e6, livreMB: (e.quota - e.usage) / 1e6 } : null; } catch { return null; } }

// vibração curta de confirmação (nativo: Haptics; web: vibrate onde existir)
export function toque() { try { if (nativo() && plugin('Haptics')) return plugin('Haptics').impact({ style: 'LIGHT' }); navigator.vibrate?.(10); } catch {} }
