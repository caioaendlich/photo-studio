// Regras que já falharam uma vez no Media Studio e não podem voltar. Roda com: node tests/estudio.mjs
import assert from 'node:assert/strict';
const nada = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : k === 'length' ? 0 : k === 'then' ? undefined : nada(), set: () => true, apply: () => nada(), construct: () => nada() });
Object.assign(globalThis, { document: nada(), window: nada(), addEventListener() {}, requestAnimationFrame() {}, ResizeObserver: class { observe() {} }, location: { search: '' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
const raiz = new URL('../', import.meta.url), usar = f => import(new URL('estudio/' + f, raiz));
const V = await usar('fala/voz.js'), E = await usar('motor/estado.js'), L = await usar('legenda.js');

// 30/12/2026: com música baixa o modelo parava no meio, a última frase sumia e a legenda saía como pronta.
{ const voz = [[0, 4], [7, 11], [38.8, 43.5]], ws = [{ w: 'a', de: .2, ate: 3.8 }, { w: 'b', de: 7.1, ate: 10.9 }]; assert.deepEqual(V.semTexto(voz, ws), [[38.8, 43.5]], 'fala sem palavra tem de aparecer'); assert.ok(V.cobertura(voz, ws) < .7); }
{ const J = V.janelas([[0, 4], [4.5, 9], [9.4, 20], [30, 60]]); assert.ok(J.every(j => j.ate - j.de <= 24.01), 'janela curta'); assert.ok(J.flatMap(j => j.vozes).reduce((s, [a, b]) => s + b - a, 0) > 48.9, 'nenhuma voz fica fora das janelas'); }
assert.ok(V.inventada([{ w: 'Legendas' }, { w: 'pela' }, { w: 'comunidade' }], 3)); assert.ok(!V.inventada([{ w: 'Olha' }, { w: 'a' }, { w: 'pele' }], 2));

// Corrigir uma frase não mexe nas outras, e a palavra que não mudou guarda o tempo.
const fala = 'esse aqui é um tratamento super delicado que pede muita calma. a cânula entra num ponto só'.split(' ');
E.P.palavras = fala.map((w, i) => ({ id: 'w' + i, w, de: i * .4, ate: i * .4 + .35 })); L.garantirLinhas(); const G0 = L.grupos().map(L.texto); assert.ok(G0.length >= 3 && !/ (a|o|de|que|em)$/.test(G0[0]));
{ const g = L.grupos()[1], t0 = g.ps.map(w => w.de); L.escrever(g.id, L.texto(g).replace('delicado', 'preciso')); const d = L.grupos(); assert.equal(d.length, G0.length); assert.deepEqual(d[1].ps.map(w => w.de), t0, 'tempo intacto'); assert.equal(L.texto(d[0]), G0[0]); assert.equal(L.texto(d[2]), G0[2]); }
{ const g = L.grupos()[1], n = E.P.palavras.length, a = g.ps[0].de, z = g.ps.at(-1).ate; L.escrever(g.id, L.texto(g) + ' mesmo'); const d = L.frasePor(g.id); assert.equal(E.P.palavras.length, n + 1); assert.equal(d.ps[0].de, a); assert.ok(Math.abs(d.ps.at(-1).ate - z) < 1e-9, 'palavra nova cabe no tempo da frase'); }
{ const g = L.grupos()[0], n = L.grupos().length, t = L.texto(g), novo = L.partir(g.id, 2); assert.equal(L.grupos().length, n + 1); assert.equal(L.texto(L.frasePor(g.id)).split(' ').length, 2); L.juntar(novo); assert.equal(L.grupos().length, n); assert.equal(L.texto(L.frasePor(g.id)), t); }
console.log('estudio: tudo certo');
