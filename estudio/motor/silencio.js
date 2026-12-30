// A biblioteca que recorta a pessoa e acha o rosto tenta mandar estatística de uso para fora. Aqui nada sai do aparelho.
const original = window.fetch.bind(window);
window.fetch = (u, o) => /odml\.pa\.googleapis\.com|play\.googleapis\.com\/log/.test(String(u?.url || u)) ? Promise.resolve(new Response('', { status: 200 })) : original(u, o);
