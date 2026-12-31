// Onde mora o modelo de fala em português do Brasil e em quantas partes ele vem. São 440 MB, que descem uma vez e ficam no aparelho.
// Vem do próprio site. A reserva é o ramo modelo-voz do mesmo repositório: funciona, mas o GitHub barra quem baixa muito de lá (429).
// Modelo novo pede nome de arquivo novo, porque o aparelho guarda pelo nome. Créditos e licença em CREDITOS-voz.txt.
const GRAVACAO = '293fd17dd550f27d8a7cf10129d768c064c9e59e';
export const PARTES = ['br-1.onnx', 'br-2.onnx', 'br-3.onnx', 'br-4.onnx', 'br-5.onnx', 'br-6.onnx', 'br-d.onnx'], TAM = [75.5, 62.6, 62.6, 78.3, 78.3, 62.6, 18.2], TOT = TAM.reduce((a, b) => a + b);
export const endereco = p => new URL(p, import.meta.url).href, reserva = p => `https://raw.githubusercontent.com/caioaendlich/photo-studio/${GRAVACAO}/${p}`;
export const GUARDA = 'ps-modelos-1';
