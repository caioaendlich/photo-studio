// Cores do Media Studio, refeitas em 31/12/2026 (Caio: "vamos dar uma atenção especial ao setor de visual? Revisar as opções também").
// As antigas mexiam em brilho e contraste em doses tão pequenas que, no vídeo dele, saíam onze quadros iguais, e o contraste
// ainda apagava o rosto. Agora cada cor é uma receita completa, calculada em OKLab (o jeito que o olho percebe) e guardada
// numa tabela: curva de filme, cor da sombra e do claro, e tratamento próprio para pele, planta e amarelo de lâmpada.
// Regras do gosto dele: nada saturado demais, nada lavado, sem vinheta, preto em degradê, pele com cor de pele.
const N = 32, COL = 8, LIN = 4;
const paraLin = x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4, paraS = x => x <= .0031308 ? x * 12.92 : 1.055 * Math.max(0, x) ** (1 / 2.4) - .055;
function lab(r, g, b) { r = paraLin(r); g = paraLin(g); b = paraLin(b); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; }
function rgb(L, a, b) { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; }
const passo = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, sino = (x, c, w) => { let d = Math.abs(x - c); d = Math.min(d, 360 - d); return Math.exp(-((d / w) ** 2)); };
// Curva em S em volta de um pivô: o miolo ganha contraste, as pontas chegam macias.
function curva(L, k, piv) { if (!k) return L; const f = x => 1 / (1 + Math.exp(-k * (x - piv))), a = f(0), b = f(1); return (f(L) - a) / (b - a); }
/* receita:
   s contraste da curva · piv pivô · exp exposição em L · preto/branco pontas · sat cor geral · satS cor nas sombras
   som/clar [a,b] tom da sombra e do claro · amarelo, verde, azul: quanto fica da cor · pele [L, cor, puxão para o tom] */
const R = {
  13: { s: 2.4, piv: .54, exp: .015, sat: 1.02, amarelo: .74, verde: .9, pele: [.012, 1.0, .25] },
  14: { s: 1.7, piv: .5, exp: .03, branco: .985, sat: 1.0, clar: [.003, .008], som: [.002, .003], amarelo: .66, verde: .78, azul: .96, pele: [.03, 1.06, .5] },
  15: { s: 2.1, piv: .52, exp: .045, sat: .9, clar: [-.003, -.007], som: [-.001, -.004], amarelo: .34, verde: .78, azul: .95, pele: [.02, .97, .35] },
  16: { s: 3.9, piv: .53, exp: 0, preto: .012, branco: .975, sat: .94, satS: .85, som: [-.009, -.011], clar: [.006, .015], amarelo: .7, verde: .62, azul: .82, pele: [.022, 1.02, .45] },
  17: { s: 3.6, piv: .5, exp: .012, preto: .02, branco: .97, sat: .56, satS: .7, som: [-.001, -.004], clar: [.001, .002], amarelo: .5, verde: .5, azul: .74, pele: [.026, .84, .4] },
  18: { s: 2.3, piv: .52, exp: .012, preto: .014, branco: .98, sat: 1.0, som: [.006, .004], clar: [.012, .034], amarelo: .95, verde: .72, azul: .8, pele: [.022, 1.06, .35] },
  19: { s: 3.4, piv: .6, exp: -.035, preto: .008, branco: .95, sat: .84, satS: .9, som: [-.004, -.020], clar: [.002, .004], amarelo: .62, verde: .55, azul: .74, pele: [.075, .98, .4] },
  20: { pb: 1, s: 3.2, piv: .5, exp: .015, preto: .012, branco: .98 }
};
export const temTabela = i => !!R[i];
function cor(q, r, g, b) {
  let [L, a, B] = lab(r, g, b), C = Math.hypot(a, B), h = (Math.atan2(B, a) * 180 / Math.PI + 360) % 360; const L0 = L;
  if (q.pb) { L = curva(L * .97 + .06 * passo(0, .12, C) * sino(h, 52, 34), q.s, q.piv) + q.exp; L = q.preto + L * (q.branco - q.preto); const v = Math.min(1, Math.max(0, paraS(Math.max(0, L) ** 3))); return [v, v, v]; }
  // Pele: tom entre 32 e 78 graus, com alguma cor e sem ser branco nem preto. Madeira e couro ficam pela metade.
  const pele = sino(h, 54, 23) * passo(.022, .055, C) * (1 - passo(.17, .22, C)) * passo(.16, .3, L) * (1 - passo(.88, .97, L));
  L = curva(L, q.s, q.piv) + q.exp;
  if (q.pele) { const Lp = curva(L0, q.s * .55, q.piv - .04) + q.exp + q.pele[0]; L += (Lp - L) * pele; }          // a curva pesa menos na pele: o rosto não apaga
  L = (q.preto || 0) + L * ((q.branco || 1) - (q.preto || 0));
  let k = q.sat ?? 1; if (q.satS) k *= q.satS + (1 - q.satS) * passo(.12, .5, L0); const fora = 1 - pele;
  k *= 1 - (1 - (q.amarelo ?? 1)) * sino(h, 96, 24) * fora; k *= 1 - (1 - (q.verde ?? 1)) * sino(h, 140, 26) * fora; k *= 1 - (1 - (q.azul ?? 1)) * sino(h, 255, 34) * fora;
  if (q.pele) { k = k * (1 - pele) + q.pele[1] * pele; const alvo = 53, d = ((alvo - h + 540) % 360 - 180) * q.pele[2] * pele * .6, r2 = d * Math.PI / 180, ca = Math.cos(r2), sa = Math.sin(r2); [a, B] = [a * ca - B * sa, a * sa + B * ca]; }
  // A cor comprime no alto em vez de estourar
  const Cn = C * k, lim = .21, Cf = Cn > .13 ? .13 + (lim - .13) * (1 - Math.exp(-(Cn - .13) / (lim - .13))) : Cn; k = C > 1e-5 ? Cf / C : 1; a *= k; B *= k;
  const ws = (1 - passo(.12, .62, L)) * passo(0, .1, L) * (1 - pele * .75), wc = passo(.48, .95, L) * (1 - passo(.985, 1.02, L)) * (1 - pele * .55); if (q.som) { a += q.som[0] * ws; B += q.som[1] * ws; } if (q.clar) { a += q.clar[0] * wc; B += q.clar[1] * wc; }
  let v = rgb(Math.max(0, L), a, B); for (let t = 0; t < 8 && Math.max(...v) > 1.0005 | Math.min(...v) < -.0005; t++) { a *= .9; B *= .9; v = rgb(Math.max(0, L), a, B); }
  return v.map(x => Math.min(1, Math.max(0, paraS(x))));
}
const feitas = new Map();
export function tabela(i) { // RGBA de 256×128: 32 fatias de azul em 8 colunas e 4 linhas
  if (!R[i]) return null; let d = feitas.get(i); if (d) return d; d = new Uint8Array(N * COL * N * LIN * 4);
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const v = cor(R[i], r / (N - 1), g / (N - 1), b / (N - 1)), p = (((b / COL | 0) * N + g) * N * COL + (b % COL) * N + r) * 4; d[p] = Math.round(v[0] * 255); d[p + 1] = Math.round(v[1] * 255); d[p + 2] = Math.round(v[2] * 255); d[p + 3] = 255; }
  feitas.set(i, d); return d;
}
export const LARG = N * COL, ALT = N * LIN;
// Trecho do shader. As contas de posição ficam em highp: em mediump a tabela sai com degraus no iPhone.
export const GLSL = `uniform sampler2D lut;uniform float forcaLut;uniform vec3 autoG;
vec3 tabelaCor(vec3 c){highp vec3 q=clamp(c,0.,1.)*31.;highp float b0=floor(q.b),b1=min(b0+1.,31.);highp vec2 base=(q.rg+.5)/vec2(256.,128.);
 highp vec2 p0=base+vec2(mod(b0,8.)*.125,floor(b0/8.)*.25),p1=base+vec2(mod(b1,8.)*.125,floor(b1/8.)*.25);return mix(texture2D(lut,p0).rgb,texture2D(lut,p1).rgb,q.b-b0);}`;
