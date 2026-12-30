// Onde existe voz. Detector Silero (MIT), 1,8 MB, no próprio aparelho.
// Ele separa voz de ruído, sugador e música; o volume da fala não importa. Esse mapa manda em tudo que vem depois:
// quais trechos o modelo de fala ouve, o que ficou sem texto e onde é seguro cortar pausa.
// Fica num worker à parte porque a memória só volta inteira quando ele é encerrado, antes de abrir o modelo de fala.
importScripts('../../celular/ort.wasm.min.js');
const SR = 16000, N = 1536;
self.onmessage = async ({ data: { audio } }) => {
  try {
    const base = new URL('../../celular/', self.location.href).href;
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = base; ort.env.wasm.proxy = false;
    const s = await ort.InferenceSession.create(await (await fetch(new URL('silero-voz.onnx', self.location.href))).arrayBuffer(), { executionProviders: ['wasm'], enableCpuMemArena: false });
    const zero = () => new ort.Tensor('float32', new Float32Array(128), [2, 1, 64]), sr = new ort.Tensor('int64', new BigInt64Array([16000n]));
    let h = zero(), c = zero(); const q = Math.ceil(audio.length / N), prob = new Float32Array(q), quadro = new Float32Array(N);
    let ganho = 1;
    for (let k = 0; k < q; k++) {
      quadro.fill(0); quadro.set(audio.subarray(k * N, Math.min(audio.length, (k + 1) * N)));
      // volume nivelado devagar: quem fala longe do celular chega ao detector no mesmo nível de quem fala perto
      let e = 0; for (let i = 0; i < N; i += 2) e += quadro[i] * quadro[i]; const r = Math.sqrt(e / (N / 2));
      if (r > .0015) ganho += (Math.min(14, Math.max(.7, .09 / r)) - ganho) * (.09 / r < ganho ? .5 : .06);
      for (let i = 0; i < N; i++) quadro[i] = Math.max(-1, Math.min(1, quadro[i] * ganho));
      const o = await s.run({ input: new ort.Tensor('float32', quadro.slice(), [1, N]), h, c, sr });
      h = o.hn; c = o.cn; prob[k] = o.output.data[0];
      if (k % 60 === 59) self.postMessage({ andamento: k / q });
    }
    self.postMessage({ ok: true, prob, passo: N / SR }, [prob.buffer]);
  } catch (e) { self.postMessage({ erro: String(e?.message || e) }); }
};
