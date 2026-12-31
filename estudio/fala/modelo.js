// Onde mora o modelo de fala em português do Brasil e em quantas partes ele vem. São 440 MB, que descem uma vez e ficam no aparelho.
// Ficam fora do site, num ramo próprio do mesmo repositório, para o app continuar leve de publicar. O endereço aponta para uma
// gravação fixa: modelo novo é endereço novo. Créditos e licença em CREDITOS-voz.txt.
const GRAVACAO = '293fd17dd550f27d8a7cf10129d768c064c9e59e', local = /^(127\.0\.0\.1|localhost)$/.test(self.location.hostname);
export const PARTES = ['br-1.onnx', 'br-2.onnx', 'br-3.onnx', 'br-4.onnx', 'br-5.onnx', 'br-6.onnx', 'br-d.onnx'], TAM = [75.5, 62.6, 62.6, 78.3, 78.3, 62.6, 18.2], TOT = TAM.reduce((a, b) => a + b);
export const endereco = p => local ? new URL(p, import.meta.url).href : `https://raw.githubusercontent.com/caioaendlich/photo-studio/${GRAVACAO}/${p}`;
export const GUARDA = 'ps-modelos-1';
