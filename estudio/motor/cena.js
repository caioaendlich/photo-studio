import * as PD from '../../video-padrao.js';
import { desenharGuias } from '../../composicao.js';
import * as LT from '../../video-luz.js';
import * as BR from '../../video-roteiro.js';
import { luzDaCena } from '../../posts-materia.js';
import * as TM from '../../titulos-motion.js';
import { V, M, W, H, radC, clamp, suave, rampa, st, P, ZERO, camadas, ehAD, layout, brollsEm, alfaBroll, ehAtras } from './estado.js';
import { videoDe, fonteDe } from './midia.js';
import { borrarOlhos, seg, segP, segmentador, quadroRecortado, mascC, mascaraDe, textoEmPlano } from './recorte.js';
import { fonteCss, ocoTexto, desenharTexto, desenharLegenda } from './texto.js';
import { mascaraBroll } from './roteiro.js';
import { status, reg, encaixar, mediu, atualizarTempo } from './ganchos.js';
import { temTabela, tabela, LARG as LUT_L, ALT as LUT_A, GLSL as CORES_GLSL } from './cores.js'; import { ganhoDaMedida, ganhoDoRosto, naTela } from './medida.js';

let luzTipografica = {x:-.4,y:-.92,amb:.5};
const tela = document.getElementById('tela');
const ctx = tela.getContext('2d');
// tempos de cada estilo dentro do bloco (fração da duração): quando a cortina corre e quando cada rótulo aparece
const AD_T = { cortina: { a: .32, b: .62, antes: [0, .32], depois: [.62, 1] }, corte: { a: .5, b: .5, antes: [0, .5], depois: [.5, 1] }, lado: { a: 0, b: 0, antes: [0, 1], depois: [0, 1] }, difracao: { a: .4, b: .54, antes: [0, .38], depois: [.58, 1] }, giro: { a: .44, b: .56, antes: [0, .3], depois: [.66, 1] } };
function cobrir(g, img, x, y, w, h) { const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); g.restore(); }
function quadroAD(c, local, max, k) { // desenha o quadro do bloco antes e depois no tamanho da saída
  const a = M[c.media]?.img, d = M[c.depois]?.img; if (!a || !d) return null;
  const s = Math.min(1, max / Math.max(W, H)), w = Math.round(W * s), h = Math.round(H * s), r = radC[k % 2]; if (r.c.width !== w || r.c.height !== h) { r.c.width = w; r.c.height = h; }
  const g = r.g, D = Math.max(.1, c.fim - c.ini), p = clamp(local / D, 0, 1), est = c.ad?.estilo || 'cortina', T = AD_T[est] || AD_T.cortina;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  if (est === 'lado') { const vert = h > w; if (vert) { cobrir(g, a, 0, 0, w, h / 2); cobrir(g, d, 0, h / 2, w, h / 2); g.fillStyle = '#fff'; g.fillRect(0, h / 2 - 2 * s, w, 4 * s); }
    else { cobrir(g, a, 0, 0, w / 2, h); cobrir(g, d, w / 2, 0, w / 2, h); g.fillStyle = '#fff'; g.fillRect(w / 2 - 2 * s, 0, 4 * s, h); } return r.c; }
  if (est === 'difracao' || est === 'giro') return quadroADMov(g, r.c, a, d, p, w, h, s, est, T);
  cobrir(g, a, 0, 0, w, h);
  if (est === 'corte') { if (p >= T.a) cobrir(g, d, 0, 0, w, h); const fl = 1 - Math.abs(p - T.a) / .04; if (fl > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, fl)})`; g.fillRect(0, 0, w, h); } return r.c; }
  const q = clamp((p - T.a) / Math.max(.01, T.b - T.a), 0, 1), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, xc = w * e;
  if (xc > 0) { g.save(); g.beginPath(); g.rect(0, 0, xc, h); g.clip(); cobrir(g, d, 0, 0, w, h); g.restore(); }
  if (q > 0 && q < 1) { g.save(); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10 * s; g.fillRect(xc - 3 * s, 0, 6 * s, h); g.restore(); }
  return r.c;
}
function quadroADMov(g, cv, a, d, p, w, h, s, est, T) {
  const mix = suave(rampa(p, T.a, T.b));
  const base = (x, y, alfa, ang = 0, esc = 1) => { g.save(); g.translate(w / 2 + x, h / 2 + y); if (ang) g.rotate(ang); if (esc !== 1) g.scale(esc, esc); g.translate(-w / 2, -h / 2);
    g.globalAlpha = alfa * (1 - mix); if (1 - mix > .001) cobrir(g, a, 0, 0, w, h); g.globalAlpha = alfa * mix; if (mix > .001) cobrir(g, d, 0, 0, w, h); g.restore(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  if (est === 'difracao') {
    const sai = suave(rampa(p, .1, .34)), volta = Math.pow(rampa(p, .36, .5), 2.2), dd = .2 * w * sai * (1 - volta), op = rampa(p, .08, .16) * (1 - rampa(p, .5, .56));
    base(0, 0, 1);
    if (op > .01 && dd > 1) { g.save(); g.globalCompositeOperation = 'screen';
      for (const lado of [-1, 1]) for (let k = 0; k < 4; k++) base(lado * dd * (.82 + k * .1), 0, op * .16, 0, 1); g.restore(); }
    const fl = Math.exp(-Math.pow((p - .5) / .025, 2)) * .22; if (fl > .01) { g.fillStyle = `rgba(255,255,255,${fl})`; g.fillRect(0, 0, w, h); }
    return cv;
  }
  const v = Math.exp(-Math.pow((p - .5) / .1, 2)), th = 9 * Math.PI / 180 * Math.sin(Math.PI * rampa(p, .26, .74)), esc = 1 + .14 * Math.sin(Math.PI * rampa(p, .26, .74));
  const K = v < .05 ? 1 : 10;
  for (let k = 0; k < K; k++) { const u = K === 1 ? 0 : k / (K - 1) - .5; base(-u * .06 * w * v, 0, K === 1 ? 1 : (k ? 1 / (k + 1) : 1), th - u * .25 * v, esc); }
  return cv;
}
const glc = document.createElement('canvas');
let ES = 1;
let previaAlta = false;
let ultimaMascara = null;
const esquecerMascara = () => { ultimaMascara = null; };
const teveMascara = () => !!ultimaMascara;
const previaLeve = () => st.tocando && !st.exportando && !previaAlta;
function ajustarTela(es = ES) { ES = es; const w = Math.round(W * ES / 2) * 2, h = Math.round(H * ES / 2) * 2;
  if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } if (glc.width !== w || glc.height !== h) { glc.width = w; glc.height = h; } encaixarTela(); }
const encaixarTela = () => encaixar();
const gl = glc.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
// Ambiente é independente do look e fica salvo no clipe. Coordenadas na mídia antes do zoom.
const ambientes = {
  estudio: [.5,.46,.40,.24,.48,.34,.45,.78],
  janela: [.5,.46,.44,.24,.32,.29,.83,.14],
  ocultar: [.5,.5,.13,.09,.85,.06,0,.50]
};
function novoAmbiente(modo,anterior) {
  const [x,y,rx,ry,blur,escuro,luz,lado]=ambientes[modo];
  const manter=anterior && modo!=='ocultar' && anterior.modo!=='ocultar';
  return {modo,x,y,rx,ry,blur,escuro,luz,lado,...(manter?{x:anterior.x,y:anterior.y,rx:anterior.rx,ry:anterior.ry,fim:anterior.fim}:{})};
}
function luzDoTake(c){
 const s=P.story||{};
 return c?.luzStory||{retrato:!!s.retrato,foco:s.foco||'centro',densidade:s.densidade||'media'};
}
const fundoReduzido=document.createElement('canvas');
let texturaFundo;
function ambienteGL(src,c,o){
  const a=!o.semPos && c.ambiente;
  gl.uniform1f(uni.ambModo,!a?0:a.modo==='ocultar'?3:a.modo==='janela'?2:1);
  if(!a || !a.blur)gl.uniform1i(uni.fora,0);
  if(!a)return;
  const dur=c.ate!=null?(c.ate-c.de)*(c.vel||1):c.fim-c.ini;
  const t=clamp(((o.local??c.ini)-c.ini)/Math.max(.001,dur),0,1);
  const fim=a.fim||a;
  gl.uniform4f(uni.foco,a.x+(fim.x-a.x)*t,a.y+(fim.y-a.y)*t,a.rx,a.ry);
  gl.uniform4f(uni.sala,a.blur,a.escuro,a.luz,a.lado*2-1);
  if(!a.blur)return;
  const w=Math.min(src.width,Math.round(1080/(2+12*a.blur))),h=Math.max(1,Math.round(w*src.height/src.width));
  if(fundoReduzido.width!==w||fundoReduzido.height!==h){fundoReduzido.width=w;fundoReduzido.height=h;}
  const g=fundoReduzido.getContext('2d');
  g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  gl.activeTexture(gl.TEXTURE1);
  if(!texturaFundo){
    texturaFundo=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texturaFundo);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  }
  gl.bindTexture(gl.TEXTURE_2D,texturaFundo);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fundoReduzido);
  gl.uniform1i(uni.fora,1);gl.activeTexture(gl.TEXTURE0);
}
const VS = `attribute vec2 a;uniform mat3 m;varying vec2 uv;varying vec2 sc;void main(){vec3 p=m*vec3(a,1.);gl_Position=vec4(p.xy,0.,1.);uv=a;sc=p.xy*.5+.5;}`;
const FS = `precision mediump float;${CORES_GLSL}
uniform sampler2D tx,fora;uniform vec4 foco,sala,passagem;uniform float ambModo,corNova;uniform vec2 px;uniform float br,co,sa,te,ti,sh,hi,fa,vi,ni,so,sol,al;varying vec2 uv;varying vec2 sc;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Distância à fronteira em unidades da largura. Positivo dentro do novo plano.
void main(){
 vec2 coord=uv, arrasto=vec2(0.);
 float opacidade=al, sombraTr=0., luzTr=0.;
 if(passagem.x>.5){
   float modo=passagem.x, t=passagem.y, p=smoothstep(0.,1.,t);
   bool entra=passagem.z>.5;
   float pulso=4.*p*(1.-p);
   vec2 pos=vec2(sc.x,1.-sc.y);
   float d=0.;
   if(modo<1.5){
     // Zoom óptico curto. A zona de leitura no terço superior permanece mais nítida.
     vec2 raio=uv-vec2(.5,.39);
     float pico=pulso*pulso*pulso;
     arrasto=raio*.084*pico;
     luzTr=.14*pico*(1.-smoothstep(.0,.76,length(raio)));
   }else{
     if(modo<2.5){
       // Deslizar: a folha de trás acompanha com atraso e a borda refrata a imagem.
       d=pos.x-(1.-p);
       arrasto=vec2(.024*pulso,0.);
       coord.x+=pulso*(entra?.01:-.007)*exp(-abs(d)*31.);
     }else if(modo<3.5){
       // Janela: primeiro se abre em altura, depois ganha largura.
       vec2 meio=vec2(.5,.5);
       vec2 raio=.5*vec2(smoothstep(.035,1.,t),smoothstep(0.,.88,t));
       vec2 q=(abs(pos-meio)-raio)*vec2(1.,passagem.w);
       d=-max(q.x,q.y);
       if(entra)coord+=(uv-.5)*.18*(1.-smoothstep(.08,.83,t));
       coord+=sign(pos-meio)*.009*pulso*exp(-abs(d)*36.);
     }else if(modo<4.5){
       // Três lâminas. O ponto de interesse central chega primeiro.
       float coluna=pos.x<.16?0.:(pos.x<.84?1.:2.);
       bool central=coluna==1.;
       float atraso=central?0.:(coluna<1.?.085:.15);
       float fase=smoothstep(atraso+.08,atraso+.81,t);
       float local=4.*fase*(1.-fase);
       // A janela central cruza o rosto como um plano, sem seccionar olhos e boca.
       d=central ? step(.5,fase)-.5 : (fase-(coluna<1.?pos.y:1.-pos.y))*passagem.w;
       if(central){
         float bordaLateral=min(pos.x-.16,.84-pos.x);
         sombraTr=.28*local*exp(-bordaLateral*26.);
         luzTr=.22*local*exp(-bordaLateral*132.);
       }
       if(entra){
         coord.y-=(central ? .045 : .11)*local*(pos.y-.5);
         arrasto=vec2(0.,(central?.011:.026)*local);
       }
     }else{
       // Abertura em dois planos, com luz rasante nas duas faces.
       d=(.5*p-abs(pos.y-.5))*passagem.w;
       coord.y+=sign(pos.y-.5)*.012*pulso*exp(-abs(d)*22.);
       arrasto=vec2(0.,.01*pulso*exp(-abs(d)*9.));
     }
     if(entra)opacidade*=smoothstep(-.002,.002,d);
     float borda=abs(d);
     if(modo<3.5 || modo>4.5 || pos.x<.16 || pos.x>=.84){
       sombraTr=pulso*(entra?.14:.46)*exp(-borda*(entra?65.:17.));
       luzTr=pulso*(.22*exp(-borda*235.)+.065*exp(-borda*27.));
     }
   }
   if(entra && t<=0.)opacidade=0.;
   if(entra && t>=1.)opacidade=al;
 }
 vec3 c=texture2D(tx,coord).rgb;
 if(max(abs(arrasto.x),abs(arrasto.y))>.00025){
   c=(c*4.+(texture2D(tx,coord+.45*arrasto).rgb+texture2D(tx,coord-.45*arrasto).rgb)*2.
      +texture2D(tx,coord+arrasto).rgb+texture2D(tx,coord-arrasto).rgb)*.1;
 }

float fundo=0.;vec2 delta=uv-foco.xy;
if(ambModo>.5){
 vec2 msk=abs(delta/foco.zw);
 float d=ambModo>2.5?length(msk):mix(max(msk.x,msk.y),length(msk),.34);
 fundo=ambModo>2.5?1.-smoothstep(.58,1.34,d):smoothstep(.68,1.75,d);
 if(sala.x>0. && fundo>.001){
  vec2 r=vec2(1.,px.y/px.x)*(.002+.019*sala.x)*(.55+.45*fundo);
  vec3 b=texture2D(fora,uv).rgb*4.;
  b+=2.*(texture2D(fora,uv+r*vec2(1.,0.)).rgb+texture2D(fora,uv-r*vec2(1.,0.)).rgb
       +texture2D(fora,uv+r*vec2(0.,1.)).rgb+texture2D(fora,uv-r*vec2(0.,1.)).rgb);
  b+=texture2D(fora,uv+r).rgb+texture2D(fora,uv-r).rgb+texture2D(fora,uv+vec2(r.x,-r.y)).rgb+texture2D(fora,uv+vec2(-r.x,r.y)).rgb;
  c=mix(c,b/16.,fundo*smoothstep(0.,.24,sala.x));
 }
}
if(ni>0.||so>0.){vec3 b1=(texture2D(tx,uv+vec2(px.x,0.)).rgb+texture2D(tx,uv-vec2(px.x,0.)).rgb+texture2D(tx,uv+vec2(0.,px.y)).rgb+texture2D(tx,uv-vec2(0.,px.y)).rgb)*.25;
 c=c+(c-b1)*ni*1.8;
 if(so>0.){vec2 r=px*4.;vec3 b2=(texture2D(tx,uv+vec2(r.x,r.y)).rgb+texture2D(tx,uv-vec2(r.x,r.y)).rgb+texture2D(tx,uv+vec2(r.x,-r.y)).rgb+texture2D(tx,uv+vec2(-r.x,r.y)).rgb+b1*4.)*.125;
  float L0=lum(c);float pele=smoothstep(.02,.12,c.r-c.b)*smoothstep(.15,.4,L0);c=mix(c,b2,so*.85*pele);}}
// Correção medida no próprio take: tira o banho da lâmpada e acerta a exposição, comprimindo o claro.
if(autoG.r+autoG.g+autoG.b>0.){vec3 q=c*autoG;c=mix(q,1.-(1.-c)*exp(-(q-c)/max(1.-c,vec3(.02))),step(c,q));}
vec3 semCor=c;
float L=lum(c);c+=sh*.35*(1.-smoothstep(0.,.55,L));c+=hi*.35*smoothstep(.45,1.,L);
c+=br*.28;c=(c-.5)*(1.+co)+.5;L=lum(c);c=mix(vec3(L),c,1.+sa);
c.r+=te*.11;c.b-=te*.11;c.g-=ti*.08;c=mix(c,vec3(.1)+c*.86,fa);
if(sol>0.){float Ls=lum(c);vec3 q=c*vec3(.92+.09*Ls,.99-.018*Ls,1.06-.117*Ls);vec3 k=clamp(q,0.,1.);q=k*k*(3.-2.*k)*.6+k*.4;float dd=sc.x*.574+(1.-sc.y)*.819;float g=smoothstep(0.,1.,clamp(1.-abs(dd-.6965)/.45,0.,1.));q*=(.70+.30*g)*(vec3(1.,1.,1.)+.22*g*vec3(1.2,.95,.7));q.r*=1.-.06*(1.-g);q.b*=1.+.04*(1.-g);float Lq=lum(q);q=mix(vec3(Lq),q,.82);c=mix(c,q,sol);}
if(corNova>.5){
 // Reduzir desvio de crominância em tons de pele sem apagar poros nem mudar a luminância.
 float l0=lum(semCor),l1=lum(c);
 float pele=smoothstep(.025,.105,semCor.r-semCor.b)*smoothstep(-.01,.065,semCor.r-semCor.g)
   *smoothstep(-.05,.015,semCor.g-semCor.b)*smoothstep(.06,.24,l0)*(1.-smoothstep(.86,1.,l0));
 float protecao=pele*.76*(1.-smoothstep(.11,.36,abs(sa)))*(1.-smoothstep(.15,.4,abs(te)));
 c=mix(c,semCor+vec3(l1-l0),protecao);
}
if(forcaLut>0.)c=mix(c,tabelaCor(c),forcaLut);
float d=distance(sc,vec2(.5));c*=1.-vi*.75*smoothstep(.25,.85,d);
if(ambModo>.5){
 float feixe=delta.x*sala.w-delta.y*.48;
 float faixaLuz=smoothstep(-.25,-.04,feixe)*(1.-smoothstep(.16,.36,feixe));
 float sombra=sala.y*fundo;
 if(ambModo>1.5 && ambModo<2.5) sombra=sombra*(1.-.4*sala.z)+sala.z*(1.-faixaLuz)*(.08+.47*fundo);
 c=mix(c,vec3(lum(c)),.38*sombra)*exp2(-1.85*sombra);
 if(ambModo<2.5){
  float lado=sala.w;
  float faixa=feixe;
  float janela=faixaLuz;
  vec2 q=delta-vec2(.32*lado,-.16);
  float luz=ambModo>1.5?janela:exp(-dot(q,q)*8.);
  float key=sala.z*luz;
  c+=key*vec3(.53,.505,.475)*c*(1.-clamp(c,0.,1.));
  c*=1.-sala.z*.33*smoothstep(.02,.45,-faixa)*(.2+.8*fundo);
 }
}
c=c*(1.-sombraTr);c+=luzTr*(1.-c);gl_FragColor=vec4(clamp(c,0.,1.),opacidade);}`;
// Cor da tabela: uma textura por cor, criada no primeiro uso.
const lutTex=new Map(); let lutVazia=null;
function corGL(c,o){
  const i=temTabela(c.look)?c.look:0, f=i?(c.forcaCor??1):0, g=i&&c.medida?ganhoDaMedida(c.medida,f):null;
  gl.uniform1f(uni.forcaLut,f); gl.uniform3f(uni.autoG,g?g[0]:0,g?g[1]:0,g?g[2]:0);
  gl.uniform1i(uni.lut,2); gl.activeTexture(gl.TEXTURE2);
  const nova=(w,h,d)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,d);return t;};
  if(!f)gl.bindTexture(gl.TEXTURE_2D,lutVazia||=nova(1,1,new Uint8Array(4)));
  else {if(!lutTex.has(i))lutTex.set(i,nova(LUT_L,LUT_A,tabela(i)));gl.bindTexture(gl.TEXTURE_2D,lutTex.get(i));}
  gl.activeTexture(gl.TEXTURE0);
}
let prog = null;
let uni = {};
let tex = null;
if (gl) {
  const sh = (tp, src) => { const s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['m', 'tx', 'px', 'al', 'passagem', 'fora','ambModo','corNova','foco','sala','lut','forcaLut','autoG', ...Object.keys(ZERO)]) uni[n] = gl.getUniformLocation(prog, n);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}
const rasc = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d') }; });
function quadroDe(v, k, max) { // copia o quadro do vídeo (já girado como o iPhone grava) para uma tela de rascunho
  const vw = v.videoWidth, vh = v.videoHeight; if (!vw || !vh) return null;
  const s = Math.min(1, max / Math.max(vw, vh)), w = Math.round(vw * s), h = Math.round(vh * s), r = rasc[k];
  if (r.c.width !== w || r.c.height !== h) { r.c.width = w; r.c.height = h; }
  r.g.drawImage(v, 0, 0, w, h); return r.c;
}
function matriz(cx, cy, dw, dh, rot) {
  const co = Math.cos(rot), si = Math.sin(rot);
  return new Float32Array([2 * co * dw / W, -2 * si * dw / H, 0, -2 * si * dh / W, -2 * co * dh / H, 0,
    2 * (cx - .5 * co * dw + .5 * si * dh) / W - 1, 1 - 2 * (cy - .5 * si * dw - .5 * co * dh) / H, 1]);
}
function pintarCamada(src, c, o) { // o: {dx, dy, esc, alfa, adj, modoForcado}
  const vw = src.width, vh = src.height, modo = o.modo || c.modo;
  const base = modo === 'ajustar' ? Math.min(W / vw, H / vh) : Math.max(W / vw, H / vh);
  const s = base * (o.zoom ?? c.zoom) * (o.esc || 1), dw = vw * s, dh = vh * s;
  const cx = W / 2 + (o.semPos ? 0 : c.x * W) + (o.dx || 0), cy = H / 2 + (o.semPos ? 0 : c.y * H) + (o.dy || 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.uniformMatrix3fv(uni.m, false, matriz(cx, cy, dw, dh, (o.semPos ? 0 : c.rot) * Math.PI / 180));
  gl.uniform2f(uni.px, 1 / vw, 1 / vh); gl.uniform1f(uni.al, o.alfa ?? 1);
  const a = o.adj || c.adj; for (const k in ZERO) gl.uniform1f(uni[k], a[k] || 0);
  const tr=o.passagem;
  gl.uniform4f(uni.passagem,tr?.modo||0,tr?.tempo||0,tr?.entra?1:0,H/W);
  gl.uniform1f(uni.corNova,c.corNova&&!o.semPos?1:0);
  corGL(c,o);
  ambienteGL(src,c,o);
  if (o.recorte) { const [rx, ry, rw, rh] = o.recorte; gl.enable(gl.SCISSOR_TEST);   // só desenha dentro do retângulo (coordenadas do quadro)
    gl.scissor(Math.round(rx * ES), Math.round((H - ry - rh) * ES), Math.max(0, Math.round(rw * ES)), Math.max(0, Math.round(rh * ES))); }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (o.recorte) gl.disable(gl.SCISSOR_TEST);
}
function pintarClipe(c, src, o = {}) {
  if (c.modo === 'ajustar' && c.fundo === 'video') pintarCamada(src, c, { ...o, modo: 'preencher', zoom: 1.08, semPos: true, adj: { ...c.adj, br: (c.adj.br || 0) - .45, so: 1, sa: (c.adj.sa || 0) - .2 } });
  else if (c.modo === 'ajustar' && c.fundo === 'branco' && !o.semFundo) { /* fundo branco pintado no 2D */ }
  pintarCamada(src, c, o);
}
let hits = [], pintou = false;
const zerarTela = () => { pintou = false; fundo.pronto = false; hits = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, tela.width, tela.height); };
// A imagem com a luz já aplicada fica guardada enquanto a agulha está parada. Digitar, mover ou trocar a cor de um texto
// redesenha só a tinta por cima dela: é o que deixa a legenda responder na hora.
const fundo = { c: document.createElement('canvas'), pronto: false, t: -1, w: 0, tinta: null };
function guardarFundo(t, tinta) { const f = fundo.c; if (f.width !== tela.width || f.height !== tela.height) { f.width = tela.width; f.height = tela.height; } const g = f.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(tela, 0, 0); Object.assign(fundo, { pronto: true, t, w: tela.width, tinta }); }
function soTinta(t) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(fundo.c, 0, 0); ctx.setTransform(ES, 0, 0, ES, 0, 0); tintas(t, fundo.tinta); sobras(false); }
function sobras(exportando) {
  if (!exportando && (P.padrao?.zonas || st.verZonas) && P.formato === '9:16') PD.desenharZonas(ctx, W, H);
  if (!exportando && st.compGuia && Date.now() < st.compGuia.ate) desenharGuias(ctx, st.compGuia.regra, W, H, .85, st.compGuia.alvo);
  if (!exportando && st.guias) { ctx.save(); ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 3; ctx.setLineDash([18, 14]);
    if (st.guias.v) { ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); }
    if (st.guias.h) { ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke(); } ctx.restore(); }
  if (!exportando) { atualizarTempo(); mediu(); }
}
const planosTransicao={zoom:1,deslizar:2,janela:3,fatias:4,abrir:5};
function desenhar(t = st.t, exportando = false) {
  if (!exportando && st.soTexto && fundo.pronto && fundo.t === t && fundo.w === tela.width) { st.soTexto = false; return soTinta(t); }
  st.soTexto = false;
  const cs = camadas(t), maxLado = exportando ? Math.max(tela.width, tela.height) : previaLeve() || st.arrastando || st.raspando ? 720 : 1280;
  // O vídeo deste ponto ainda está abrindo: segura a última imagem em vez de piscar preto. Quando ele chega, avisa e desenha.
  if (!exportando && pintou && cs.some(l => !ehAD(l.c) && !(V[l.c.id]?.readyState >= 2))) { if (!st.ouvindo) cs.forEach(l => ehAD(l.c) || videoDe(l.c)); atualizarTempo(); return; }
  // Rolando a linha do tempo, a imagem fica mais leve. A troca de tamanho apaga a tela, por isso só acontece junto com o desenho.
  if (!exportando && st.raspando && ES > .51) { st.nitida = ES; ajustarTela(1 / 2); } else if (st.nitida && !st.raspando) { const v = st.nitida; st.nitida = 0; if (!st.tocando && !exportando && ES === 1 / 2) ajustarTela(v); }
  fundo.pronto = false; pintou = cs.length > 0 && cs.every(l => ehAD(l.c) || V[l.c.id]?.readyState >= 2 || exportando);
  ctx.setTransform(ES, 0, 0, ES, 0, 0); ctx.globalAlpha = 1;
  const branco = cs.length && cs[0].c.modo === 'ajustar' && cs[0].c.fundo === 'branco';
  // Caio 11/12 00:51: prévia preta com legendas e títulos sobrepostos. Com pouca memória (modelo de fala + vídeo 4K) o iPhone
  // derruba o WebGL; a tela de cima deixava de ser limpa e cada quadro desenhava o texto por cima do anterior. Sem WebGL, a
  // prévia segue pelo desenho comum (sem os ajustes de cor), sempre limpando o quadro.
  const glVivo = gl && !gl.isContextLost(); if (gl && !glVivo && !desenhar.avisouGL) { desenhar.avisouGL = true; reg('WebGL perdido (memória): prévia pelo desenho comum'); }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (glVivo) {
    gl.viewport(0, 0, glc.width, glc.height); const fb = branco ? 1 : 0; gl.clearColor(fb, fb, fb, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const tr = cs.trans; let veu = null;
    cs.forEach((l, k) => {
      let src; if (ehAD(l.c)) src = quadroAD(l.c, l.local, maxLado, k); else { const v = fonteDe(l.c.id); if (!v || v.readyState < 2) return; src = quadroDe(v, k, maxLado); } if (!src) return;
      let o = {};
      if (tr) { const p = tr.p, ehB = k === 1;
        if (tr.tipo === 'dissolver') o = ehB ? { alfa: p } : {};
        else if (tr.tipo === 'preto' || tr.tipo === 'branco') { if ((p < .5) === ehB) return; veu = { cor: tr.tipo === 'preto' ? '0,0,0' : '255,255,255', a: p < .5 ? p * 2 : (1 - p) * 2 }; }
        else if (tr.tipo === 'subir') o = { dy: ehB ? (1 - p) * H : -p * H };
        else if(planosTransicao[tr.tipo]){
          const tempo=tr.pr??p, fase=tempo*tempo*(3-2*tempo);
          if((ehB && tempo<=0)||(!ehB && tempo>=1))return;
          o.passagem={modo:planosTransicao[tr.tipo],tempo,entra:ehB};
          if(tr.tipo==='zoom'){
            // Troca sob o máximo arrasto, sem sobrepor duas fisionomias.
            if(ehB && tempo<.5)return;
            const original=ehAD(l.c)?null:fonteDe(l.c.id);
            const zAtual=zoomLuz(l,t)*PD.zoomGancho(P,layout(),t,l)*PD.zoomRitmo(P,l,t)*PD.zoomManual(l,t);
            const sobra=original ? Math.min(original.videoWidth/W,original.videoHeight/H)/Math.max(1,(l.c.zoom||1)*zAtual) : 1;
            const margem=Math.min(.065,Math.max(0,(sobra-1)*.45));
            o.esc=1+margem*(ehB?1-fase:fase);
          }else if(tr.tipo==='deslizar'){
            o.dx=(ehB?1-fase:-fase*.64)*W;
          }
        }
      }
      { const z = zoomLuz(l,t) * PD.zoomGancho(P, layout(), t, l) * PD.zoomRitmo(P, l, t) * PD.zoomManual(l,t); if (z !== 1) o = { ...o, esc: (o.esc || 1) * z, dy: (o.dy || 0) + (z - 1) * H * .18 }; }   // gancho e ritmo: aproxima mirando o terço de cima (rosto)
      pintarClipe(l.c, src, {...o,local:l.local});
    });
    brollsEm(t).forEach((l, k) => { const v = fonteDe(l.c.id); if (!v || v.readyState < 2) return; const src = quadroDe(v, 2 + (k % 2), maxLado); if (src) pintarClipe(l.c, src, { local:l.local, alfa: alfaBroll(l.c, t) }); });
    ctx.drawImage(glc, 0, 0, W, H);
    borrarOlhos(t, cs);
    if (veu) { ctx.fillStyle = `rgba(${veu.cor},${veu.a})`; ctx.fillRect(0, 0, W, H); }
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); cs.forEach(l => { const v = fonteDe(l.c.id); if (v && v.videoWidth) { const s = Math.max(W / v.videoWidth, H / v.videoHeight) * l.c.zoom * PD.zoomManual(l,t); ctx.drawImage(v, W / 2 + l.c.x * W - v.videoWidth * s / 2, H / 2 + l.c.y * H - v.videoHeight * s / 2, v.videoWidth * s, v.videoHeight * s); } }); }
  if (!cs.length) { ctx.fillStyle = '#0b0c0b'; ctx.fillRect(0, 0, W, H); }
  acabamentoStory(t,cs,exportando);
  sobras(exportando);
}
let pedido = 0;
let soTx = true;
function pedirDesenho() {
  soTx = false; agendar();
}
// Só a tinta mudou (texto, legenda, cor, posição). Vale enquanto ninguém pedir o quadro inteiro.
function pedirTinta() { agendar(); }
function agendar() {
  if (pedido || st.tocando || st.exportando) return;
  pedido = requestAnimationFrame(() => { pedido = 0; const s = soTx; soTx = true; if (!st.exportando) { st.soTexto = s; desenhar(); } });
}
// A luz de fundo fica sob o assunto e os títulos, sem mudar a pele.
const planoLuz=document.createElement('canvas');
// Luz contínua em coordenadas do enquadramento. O recorte móvel só oculta texto.
let chaveRetrato = '';
function luzRetrato(luzTake){
 const w=360,h=Math.round(w*H/W);
 const x=({esquerda:.32,direita:.68})[luzTake.foco]??.5;
 const forca=({suave:.54,intensa:1})[luzTake.densidade]??.8;
 const chave=[h,x,forca].join('|');
 if(chave!==chaveRetrato){
   planoLuz.width=w;planoLuz.height=h;
   const g=planoLuz.getContext('2d');
   g.save();g.translate(w*x,h*.455);g.scale(1,Math.max(1,h/w*.89));
   const queda=g.createRadialGradient(0,0,w*.235,0,0,w*.68);
   for(const [d,a] of [[0,0],[.16,.015],[.37,.12],[.62,.45],[.86,.79],[1,.88]])
     queda.addColorStop(d,'rgba(7,8,10,'+a*forca+')');
   g.fillStyle=queda;g.fillRect(-w,-h,w*2,h*2);g.restore();
   g.globalCompositeOperation='destination-out';
   const janela=g.createRadialGradient(w*(x-.28),h*.23,0,w*(x-.28),h*.23,w*.56);
   janela.addColorStop(0,'rgba(0,0,0,.41)');janela.addColorStop(1,'transparent');
   g.fillStyle=janela;g.fillRect(0,0,w,h);
   chaveRetrato=chave;
 }
 ctx.drawImage(planoLuz,0,0,W,H);
}
// Um único relógio dirige a câmera, a luz e o volume da palavra.
function relogioLuz(l,t){
 const tx=l.c.luzPlano==='tres' && P.textos.find(v=>v.anim==='inflar' && v.de>=l.ini && v.de<l.ini+l.d);
 if(tx)return [Math.max(0,t-tx.de),tx.ate-tx.de];
 // Pausa cortada não é cena nova: pedaços seguidos da mesma gravação, com a mesma luz, dividem um relógio só.
 // Antes a luz recomeçava a cada corte (31/12/2026).
 const L=layout(), i=L.findIndex(x=>x.c===l.c); if(i<0)return [t-l.ini,l.d];
 const igual=(a,b)=>a&&b&&a.c.media===b.c.media&&a.c.luzPlano===b.c.luzPlano&&!a.ov; let a=i,b=i; while(igual(L[a-1],L[a]))a--; while(igual(L[b],L[b+1]))b++;
 return [t-L[a].ini,L[b].ini+L[b].d-L[a].ini];
}
function zoomLuz(l,t){return l.c.luzCamera?LT.zoom(l.c,...relogioLuz(l,t)):1}
const temSala=c=>!!c?.sala&&(c.sala.foco>0||c.sala.escuro>0);
function requerRecorteLuz(c){return LT.comPlano(c)&&c.luzPlano!=='apoio'||temSala(c)}
// O que a luz precisa saber deste take: onde está o rosto, quanto subir nele e como fica a sala.
function cenaMedida(c){const f=fonteDaMedida(c),q=naTela(c,c.medida,W,H,f.w,f.h);return {rosto:[q.x,q.y,c.luzPlano==='rosto'||c.luzMovel===false?ganhoDoRosto(c.medida):0,q.pe],sala:temSala(c)?[c.sala.foco||0,c.sala.escuro||0]:[0,0]}}
function fonteDaMedida(c){const v=V[c.id];return v?.videoWidth?{w:v.videoWidth,h:v.videoHeight}:{w:W,h:H}}
const fonteLuz=tx=>tx.anim==='lampada'||tx.anim==='parede';
let erroLuz='';
function acabamentoStory(t,cs,exportando){
  const atras = cs.length ? P.textos.filter(tx => ehAtras(tx) && t >= tx.de && t < tx.ate) : []; let frente = null, mkAtual = null;
  const retrato=cs.length && luzDoTake(cs.trans?.p>=.5?cs[1].c:cs[0].c);
  const take=cs[cs.trans?.p>=.5?1:0];
  const apoio=brollsEm(t).at(-1);
  const ativo=take && !ehAD(take.c);
  const manual=ativo&&P.textos.find(tx=>fonteLuz(tx)&&t>=tx.de&&t<tx.ate);
  const escrita=ativo&&!manual&&P.textos.find(tx=>BR.emite(tx)&&tx.potencia!==0&&t>=tx.de&&t<tx.ate);
  const luz=manual||escrita;
  const cfg=ativo && (LT.comPlano(take.c)||temSala(take.c));
  const mistura=apoio?alfaBroll(apoio.c,t):0;
  const usarApoio=mistura>0 && LT.comPlano(apoio.c);
  const aplica=ativo && (cfg||luz||usarApoio);
  const recorte=aplica && (manual||requerRecorteLuz(take.c));
  const precisa=atras.length||recorte||(escrita&&escrita.roteiro.corpo);
  if (precisa && !seg && !segP) segmentador().then(s => s ? pedirDesenho() : status('Recorte indisponível. Luz e profundidade exigem o modelo de pessoa.',true));
  if (!precisa || !previaLeve() || exportando) ultimaMascara = null;
  if (precisa && seg) {
    // Só reaproveita durante reprodução contínua, nunca através de um corte.
    const cena = [...cs, ...brollsEm(t)].map(l => l.c.id).join('|');
    // Rolando a linha do tempo, o recorte da pessoa espera: refazer a cada quadro prendia o dedo. Ao parar, vem o certo.
    const repetir = st.raspando && !exportando && quadroRecortado || !recorte && ultimaMascara && quadroRecortado && ultimaMascara.cena === cena &&
      t >= ultimaMascara.t && t - ultimaMascara.t < .099;
    const mk = repetir ? mascC : mascaraDe(tela, 192, Math.round(192 * H / W), exportando);
    if (!repetir && mk && previaLeve() && !exportando) ultimaMascara = { cena, t };
    mkAtual = mk;
    if (mk) frente = mkAtual = mk;
  }
  const emCena=LT.ancora(luz,frente);
  // A esfera de luz do título recebe a cena já exposta. O retrato permanece
  // contínuo, inclusive nos instantes em que o ganho da palavra passa por zero.
  if(ativo&&retrato?.retrato)luzRetrato(retrato);
  if(aplica && (!recorte||frente)){
    try {
      const base={...LT.estado(take.c,...relogioLuz(take,t)),...cenaMedida(take.c)};
      const entrada=cs.trans?(cs.trans.p<.5?1-2*cs.trans.p:2*cs.trans.p-1):1;
      base.forca*=entrada*(1-mistura);base.sala=base.sala.map(x=>x*entrada*(1-mistura));
      const projetar=escrita?g=>BR.desenhar(g,escrita,t,W,H,fonteCss,null,null,true):null;
      if(cfg||luz) LT.aplicar(ctx,frente,base,emCena,t,W,luz?fonteCss(luz.fonte,luz.tam):'',projetar);
      if(usarApoio){
        const b=apoio.c, l=LT.estado(b,t-b.de,b.ate-b.de);
        l.forca*=mistura;LT.aplicar(ctx,null,l,null,t,W);
      }
      erroLuz='';
    } catch(e){
      if((exportando||st.exportando)&&(!escrita||cfg||usarApoio)) throw e;
      if(!erroLuz){erroLuz=e.message;status('Luz indisponível. '+erroLuz,true)}
    }
  } else if(recorte && (exportando||st.exportando)) throw Error('Falha ao separar a pessoa para a luz de cena.');

  const lendo = cs.length > 0;
  if (lendo && (P.palavras.length || P.textos.some(tx=>t>=tx.de && t<tx.ate)))
    luzTipografica = luzDaCena(ctx.canvas,W,H,true);
  const tinta = { frente, mkAtual, luz, emCena };
  if (!exportando && !st.tocando) guardarFundo(t, tinta);
  tintas(t, tinta);
}
function tintas(t, { frente, mkAtual, luz, emCena }) {
  hits = [];
  if (frente) {
    P.textos.forEach((tx,i) => {
      if (ehAtras(tx) && t>=tx.de && t<tx.ate) textoEmPlano(tx===luz?emCena:tx,t,i,frente);
    });
    P.textos.forEach(tx => { if (tx.estilo === 'oco' && t >= tx.de && t < tx.ate) { const [oc, og] = TM.rascunho('ocoVideo', W, H); ocoTexto(tx, t, null, og);
      og.globalCompositeOperation = 'destination-in'; og.drawImage(mkAtual, 0, 0, W, H); og.globalCompositeOperation = 'source-over'; ctx.drawImage(oc, 0, 0); } }); }
  P.textos.forEach((tx,i) => {
    if ((frente && ehAtras(tx)) || t < tx.de || t >= tx.ate) return;
    if(tx===luz)tx=emCena;
    const r=tx.roteiro;
    const volume=tx.anim==='cineBroll'&&r?.plano&&BR.volume(tx,t);
    if((volume?.recorte&&(volume.passagem>0||tx.sombraPlano!=='off'))||((r?.maos||r?.box||r?.superficie)&&tx.anim==='cineBroll'&&
        (t-tx.de<(r.entrada||(tx.ate-tx.de)*.52)||(r.chegada&&tx.ate-t<r.saida)))){
      const mask=mascaraBroll(tx.roteiro,volume?.fase??(t-tx.de)/(tx.ate-tx.de));
      if(mask)return textoEmPlano(tx,t,i,mask,volume);
    }
    if (!tx.poligono?.length) return desenharTexto(tx,t,i);
    textoEmPlano(tx,t,i,null);
  });
  desenharLegenda(t);
}

export { temSala, cenaMedida, luzTipografica, tela, ctx, AD_T, cobrir, quadroAD, quadroADMov, glc, ES, previaAlta, ultimaMascara, previaLeve, ajustarTela, encaixarTela, gl, ambientes, novoAmbiente, luzDoTake, fundoReduzido, texturaFundo, ambienteGL, VS, FS, prog, uni, tex, rasc, quadroDe, matriz, pintarCamada, pintarClipe, hits, planosTransicao, desenhar, pedido, pedirDesenho, planoLuz, chaveRetrato, luzRetrato, relogioLuz, zoomLuz, requerRecorteLuz, fonteLuz, erroLuz, acabamentoStory, esquecerMascara, teveMascara, zerarTela, pedirTinta, fundo, tintas, soTinta };
