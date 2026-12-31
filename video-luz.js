// Media Studio • Luz de cena. Relógio da montagem, sem temporizadores nem histórico de quadros.
// Todas as posições estão no quadro já enquadrado. A máscara é a do próprio editor.
export const planos = [['off','Original'],['janela','Sol de janela'],['baixo','Lanterna'],['tres','Três refletores'],['vidro','Lâmina de vidro'],['apoio','Luz de apoio'],['rosto','Luz no rosto']];
export const entradas = [['lampada','Emitir luz'],['parede','Letreiro na parede'],['inflar','Inflar em três tempos']];
const sat = x=>Math.max(0,Math.min(1,x));
const curva = x=>{x=sat(x);return x*x*(3-2*x)};
const sino = x=>Math.exp(-x*x);
export const emissor = tx=>entradas.some(a=>a[0]===tx.anim);
export const comPlano = c=>c && c.tipo!=='ad' && planos.slice(1).some(a=>a[0]===c.luzPlano);
const pulso = t=> t<0?0:1-Math.exp(-11*t)*Math.cos(18*t);
function batidas(t,d){
 const fator=Math.min(1,Math.max(.08,d/2.38));
 return [0,.6,1.48].map(p=>pulso(t/fator-p));
}
export function luzTexto(tx,t){
 const d=Math.max(.01,tx.ate-tx.de), s=t-tx.de, q=Math.min(1,d/1.25);
 const fim=tx.saida==='sumir'?curva((d-s)/(.3*q)):1;
 const entrada=curva(s/(q*.19));
 const p=batidas(s,d);
 const nivel=tx.anim==='inflar'?(.41*p[0]+.29*p[1]+.3*p[2]):entrada+.18*sino((s/q-.23)/.08);
 return {p,alpha:entrada*fim,ganho:nivel*fim*(tx.potencia??1),s,q};
}
export function zoom(c,s,d){
 if(!comPlano(c)||!c.luzCamera)return 1;
 const p=batidas(s,d);
 return 1+c.luzCamera*(c.luzPlano==='tres'?.05*p[1]+.06*p[2]:.084*curva(s/d));
}
export function estado(c,s,d){
 const modo=comPlano(c)?planos.findIndex(a=>a[0]===c.luzPlano):0;
 const p=batidas(s,d), f=curva(s/Math.max(.01,d)), dir=c?.luzLado??-1;
 const parada=c?.luzMovel===false;   // luz parada: o sol não anda e os refletores já estão acesos
 const lado=modo===3&&!parada?dir*(1-2*sat(p[1])+2*sat(p[2])):dir;
 const nivel=parada?1:modo===3?.62*p[0]+.21*p[1]+.25*p[2]:modo===2?curva(s/.24):1;
 return {modo,lado,f:parada?.34:f,forca:nivel*(c?.luzForca??1),desloc:c?.luzDist??1};
}
// A sombra do letreiro segue a tinta. O reflexo na cena é calculado separadamente.
export function titulo(g,tx,t,W,H,fonte){
 const {p,alpha,s,q}=luzTexto(tx,t), incha=tx.anim==='inflar', parede=tx.anim==='parede';
 const linhas=(tx.caixaAlta?tx.texto.toUpperCase():tx.texto).split('\n'), n=tx.tam;
 g.save();g.globalAlpha*=alpha;g.translate(tx.x*W,tx.y*H);g.rotate((tx.rot||0)*Math.PI/180);
 g.font=fonte;g.textAlign='center';g.textBaseline='alphabetic';
 const max=W*tx.larg,lh=n*1.10;
 let largura=0;
 linhas.forEach((txt,i)=>{
   const m=g.measureText(txt),a=m.actualBoundingBoxAscent||.73*n,b=m.actualBoundingBoxDescent||0;
   const y=(i-(linhas.length-1)/2)*lh;
   g.save();g.translate(0,y);
   const letras=Array.from(txt), primeiro=Math.max(0,letras.indexOf('A')>=0?letras.indexOf('A'):Math.floor(letras.length*.25));
   const segundo=letras.lastIndexOf('D')>=0?letras.lastIndexOf('D'):Math.floor(letras.length*.73);
   const k=incha?1+.035*p[0]+.045*p[1]+.105*p[2]:1;
   const esc=letras.map((l,j)=>1+(j===primeiro?.42*sat(p[0]-p[1]):0)+(j===segundo?.42*sat(p[1]-p[2]):0));
   const av=letras.map((l,j)=>g.measureText(l).width*esc[j]);
   const w=incha?av.reduce((x,y)=>x+y,0):m.width;
   const escala=Math.min(1,max/Math.max(1,m.width*(incha?1.30:1)))*k;
   largura=Math.max(largura,w*escala);g.scale(escala,escala);
   const px=Math.abs(g.getTransform().a);
   function tinta(){
     if(!incha){g.fillText(txt,0,(a-b)/2);return}
     let x=-w/2;
     letras.forEach((l,j)=>{g.save();g.translate(x+av[j]/2,0);g.scale(esc[j],esc[j]);
       g.fillText(l,0,(a-b)/2);g.restore();x+=av[j]});
   }
   if(!incha){
     g.save();g.fillStyle=tx.cor;g.shadowColor=parede?'#ffe8be':'#fff5d8';g.shadowBlur=n*px*(parede?.24:.13);g.globalAlpha*=tx.fundoClaro?.34:.74;tinta();g.restore();
   }
   if(tx.fundoClaro){
     g.save();g.shadowColor='#100e0bd6';g.shadowBlur=n*px*.073;
     g.fillStyle=tx.cor;tinta();g.restore();
   }
   g.save();g.shadowColor=parede?'#100e0a92':'#09090e8a';g.shadowBlur=n*px*.041;
   g.shadowOffsetY=px*n*(parede?.029:.022);g.shadowOffsetX=px*n*.013;
   g.fillStyle=tx.cor;tinta();g.restore();
   if(parede){
     // Deslocamento do reflexo no próprio tipo.
     const x=w*(curva(s/(1.1*q))-.5);
     const gr=g.createLinearGradient(x-.18*w,0,x+.18*w,.1*n);
     gr.addColorStop(0,'#ffffff00');gr.addColorStop(.55,'#ffffffbb');gr.addColorStop(1,'#ffffff00');g.fillStyle=gr;tinta();
   }
   g.restore();
 });
 g.restore();
 return {id:tx.id,cx:tx.x*W,cy:tx.y*H,w:Math.max(40,largura),h:lh*linhas.length,rot:(tx.rot||0)*Math.PI/180};
}

const vert=`#version 300 es
out vec2 uv;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`;
const frag=`#version 300 es
precision highp float;
in vec2 uv;out vec4 outColor;
uniform sampler2D filme,mask,glyph;
uniform vec4 plano;
uniform float distancia,aspecto,op,protecao;
uniform vec4 lamp,rostoU;
uniform vec2 salaU;
uniform vec3 tinta;
float G(float x){return exp(-x*x);}
float bola(vec2 p, vec2 r){p/=r;return exp(-dot(p,p));}
float alpha(vec2 p){return textureLod(mask,p,0.).a;}
float pessoa(vec3 c){
 float a=alpha(uv);if(a<.003||a>.997)return a;
 // Suavização guiada pela cor nas bordas, sem misturar pixels da foto.
 float s=a,w=1.;
 vec2 d=1.5/vec2(textureSize(mask,0));
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 p=uv+vec2(i,j)*d;vec3 dc=textureLod(filme,p,0.).rgb-c;
  float k=exp(-dot(dc,dc)*54.);s+=k*alpha(p);w+=k;
 }
 return smoothstep(.06,.94,s/w);
}
float sombra(vec2 origem,float tam){
 vec2 q=(uv+origem*tam)/(1.+tam);
 float z=textureLod(mask,q,1.85+distancia*.55).a;
 return smoothstep(.04,.92,z)*smoothstep(0.,.035,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
}
// Desfoque de lente: 24 amostras num disco. A pessoa fica fora da conta, para a cor do cabelo não vazar no fundo.
vec3 desfocado(float raio){
 vec3 s=vec3(0.);float w=0.;vec2 e=vec2(raio,raio/aspecto);float lod=max(0.,log2(raio*float(textureSize(filme,0).x)*.42));
 for(int i=0;i<24;i++){float k=(float(i)+.5)/24.,g=float(i)*2.39996;vec2 p=uv+e*sqrt(k)*vec2(cos(g),sin(g));vec3 q=textureLod(filme,p,lod).rgb;
  float a=textureLod(mask,p,max(0.,lod-2.4)).a,l=max(q.r,max(q.g,q.b)),v=(.004+pow(1.-a,3.))*(1.+2.6*l*l*l*l);s+=q*v;w+=v;}
 return s/w;
}
void main(){
 vec3 c=texture(filme,uv).rgb;
 int m=int(plano.x+.5);float x=uv.x,y=uv.y,l=plano.y,f=plano.z,ganho=plano.w;
 float a=m==5?0.:pessoa(c);
  if(salaU.x>0.&&a<.998){
  // Perto dos pés o chão está na mesma distância da pessoa, então continua nítido.
  float perto=smoothstep(rostoU.w-.30,rostoU.w-.02,uv.y);
  vec3 b=desfocado(.034*salaU.x*(1.-.86*perto));c=mix(b,c,smoothstep(.12,.96,a));
 }
 float Y=dot(c,vec3(.2126,.7152,.0722));
 vec3 parede=vec3(1.),corpo=vec3(1.),extra=vec3(0.);
 float janela=.5+l*.49;
 vec2 foco=vec2(.5+l*.81,.02);
 float lado=(x-.5)*l;
 if(m==1){
  float u=x-.17*l*y+.27*l*f,v=y+(.24/aspecto)*l*x-.13*f;
  float sol=smoothstep(-.37,.08,lado+.24*f+.15);
  float caixilho=(1.-.78*G((fract(v/.293+.35)-.5)/.054))*(1.-.66*G((fract(u/.59+.02)-.5)/.045));
  float vidro=smoothstep(.046,.105,abs(x-janela));
  float inc=sol*caixilho*(1.-.95*sombra(foco,.21*distancia));
  parede=mix(vec3(1.),vec3(.57,.61,.70)+vec3(1.09,.96,.77)*inc,vidro);
  corpo=vec3(.94)+.22*sol;
 }else if(m==2||m==3){
  bool baixo=m==2;
  foco=baixo?vec2(.5+.085*l,1.20):vec2(.5+l*1.07,.04);
  float spot=bola(uv-vec2(.5+l*.10,baixo?.48:.34),baixo?vec2(.30,.32):vec2(.53,.49));
  float proj=sombra(foco,(baixo?.27:.25)*distancia);
  parede=vec3(.36,.40,.47)+(baixo?vec3(1.15,.91,.68):vec3(1.08,1.02,.94))*spot*(1.-.94*proj);
  corpo=vec3(baixo?.72:.85)+spot*(baixo?vec3(.66,.57,.47):vec3(.48))*(.88+lado);
 }else if(m==4){
  // Feixe em vidro curvo. A cáustica muda de foco e atravessa apenas a parede.
  float u=lado+.5;
  float d=(y-.17-.54*f)*aspecto+.48*(u-.5)+.34*(u-.55)*(u-.55);
  float largura=.012+.041*G((u-.64)/.29);
  float alcance=.36+.64*G((u-.66)/.43);
  vec3 prisma=vec3(1.0,.61,.21)*G((d+.63*largura)/largura)
   +vec3(.12,.49,1.)*G((d-.75*largura)/(1.23*largura))
   +vec3(1.,.95,.84)*G(d/(.33*largura));
  float inc=1.-.84*sombra(foco,.15*distancia);
  parede=vec3(.41,.47,.58)+vec3(.48,.61,.81)*G(d/.23)*inc;
  float fio=max(0.,a-alpha(uv+vec2(.013*l,-.005)));
  extra=prisma*alcance*(inc*(1.-a)*.69+fio*.34);
  corpo=vec3(.97);
 }else if(m==5){
  float radial=bola(uv-vec2(.5+.16*l,.34),vec2(.55,.54));
  parede=vec3(.57,.62,.68)+vec3(.64,.56,.45)*radial;
 }
  if(m==6){
  // Luz grande e macia, ao lado da câmera: cheia no rosto, cai com a distância e sobra um pouco na parede.
  vec2 d=(uv-rostoU.xy-vec2(l*.10,-.03))*vec2(1.,aspecto);
  float cai=1./(1.+2.1*dot(d,d)),frente=mix(.70,1.,smoothstep(-.13,.13,(x-rostoU.x)*l));
  corpo=vec3(1.)+rostoU.z*cai*frente*vec3(1.02,1.,.965);
  parede=vec3(1.)+.10*rostoU.z*cai;
 }
  if(m>0&&m<5&&rostoU.z>0.){vec2 d=(uv-rostoU.xy)*vec2(1.,aspecto);corpo*=1.+.72*rostoU.z/(1.+2.4*dot(d,d));}
 if(salaU.y>0.){
  // A sala apaga em degradê a partir da pessoa. O corpo quase não perde e o rosto não perde nada.
  vec2 d=(uv-vec2(rostoU.x+l*.13,rostoU.y+.07))*vec2(1.,aspecto*.66);
  float q=salaU.y*(.30+.70*smoothstep(.10,.92,length(d)));
  parede=mix(vec3(1.),parede,m>0?ganho:0.)*exp2(-2.5*q);corpo=mix(vec3(1.),corpo,m>0?ganho:0.)*exp2(-.55*salaU.y*smoothstep(.12,.75,uv.y-rostoU.y));
  float cz=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(cz)+(c-cz)*(1.-.30*q),1.-a);
 }
 // Fio claro da parede em volta do cabelo e do ombro: na borda, a luz da sala vale mais que a do corpo.
 float ab=salaU.y>0.||m==6?smoothstep(.50,1.,a):a;
 vec3 expo=mix(vec3(1.),mix(parede,corpo,ab),salaU.y>0.?1.:ganho);
 if(lamp.w>0.){
  vec2 p=(uv-lamp.xy)*vec2(1.,aspecto);
  float r=lamp.z;
  float perto=bola(p,vec2(r,.66*r)),longe=bola(p,vec2(r*1.94,r*1.34));
  // O campo de luz nasce de uma pirâmide da tinta das letras, antes da oclusão.
  float faixa=clamp(log2(max(r*512.,1.))-3.,1.,6.);
  float tintaPerto=textureLod(glyph,uv,faixa).a;
  float tintaFora=textureLod(glyph,uv,faixa+1.68).a;
  float retorno=tintaPerto*.55+tintaFora*1.33;
  if(op==3.){
   // B-roll. A mesma tinta afeta o tecido e as mãos. A pessoa entre a
   // fonte e o fundo bloqueia o retorno, preservando a luz original da cena.
   float bordo=abs(a-textureLod(mask,uv,2.2).a);
   float campo=retorno*.85+perto*.58+longe*.13;
   float pele=smoothstep(.025,.16,c.r-c.b)*smoothstep(.018,.13,c.r-c.g);
   float protecaoRosto=smoothstep(protecao-.025,protecao+.025,y);
   float roupa=mix(.80,1.34,pele)+bordo*.48;
   float paredeLivre=.17*(1.-sombra(lamp.xy,.25));
   float intensidade=lamp.w*campo*mix(paredeLivre,roupa,a)*protecaoRosto;
   expo*=vec3(1.)+tinta*intensidade*.95;
   extra+=tinta*intensidade*.10;
  }else if(op==1.){
   float aceso=retorno+.44*perto+.25*longe;
   expo*=mix(vec3(1.),vec3(1.)+tinta*aceso*mix(.10,.55,a),lamp.w);
   extra+=tinta*lamp.w*aceso*(.022+.108*a);
  }else if(op==2.){
   float luz=(.94*retorno+.29*perto+.14*longe)*(1.-a);
   expo*=mix(vec3(1.),vec3(1.)+tinta*luz*.42,lamp.w);
   extra+=tinta*luz*lamp.w*.15;
  }
 }
 // Exposição em luminância. A compressão das altas luzes conserva a textura.
 vec3 delta=(expo-1.)*c;
 vec3 pos=max(delta,vec3(0.));
 vec3 folga=max(1.-c,vec3(.001));
 vec3 rgb=c+min(delta,vec3(0.))+folga*(1.-exp(-pos*(1.-Y*Y)/folga));
 rgb+=min(ganho*extra,vec3(.95))*(1.-rgb);
 outColor=vec4(clamp(rgb,0.,1.),1.);
}`;
let motor;
function criar(){
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL 2 indisponível');
 const p=gl.createProgram();
 for(const [tipo,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const s=gl.createShader(tipo);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 const u=Object.fromEntries(['plano','distancia','aspecto','lamp','op','tinta','protecao','rostoU','salaU'].map(k=>[k,gl.getUniformLocation(p,k)]));
 const tex=['filme','mask','glyph'].map((nome,i)=>{
  gl.uniform1i(gl.getUniformLocation(p,nome),i);
  const q=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,q);
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  return q;
 });
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();motor=null});
 return {cv,gl,u,tex,glyph:document.createElement("canvas")};
}
export function aplicar(ctx,mask,estado,tx,t,W,fonte,projetar=null){
 const {cv,gl,u,tex}=motor ||= criar(), tela=ctx.canvas;
 if(gl.isContextLost())throw Error('GPU indisponível');
 if(cv.width!==tela.width||cv.height!==tela.height){cv.width=tela.width;cv.height=tela.height;gl.viewport(0,0,cv.width,cv.height)}
 const {glyph}=motor;let emissao=null;
 if(tx){
   const h=Math.round(cv.height*512/cv.width);
   if(glyph.width!==512||glyph.height!==h){glyph.width=512;glyph.height=h}
   const g=glyph.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,512,h);
   g.scale(512/W,512/W);
   if(projetar)emissao=projetar(g);
   else titulo(g,{...tx,saida:'nenhuma'},t,W,h*W/512,fonte);
 }
 for(let i=0;i<3;i++){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);
  if((i===1&&!mask)||(i===2&&!tx))gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i===2?glyph:i?mask:tela);
  if(!i){const nitido=!(estado.sala?.[0]>0);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,nitido?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);if(nitido)continue}
  gl.generateMipmap(gl.TEXTURE_2D);
 }
 const {modo,lado,f,forca,desloc}=estado;
 gl.uniform4fv(u.rostoU,estado.rosto||[.5,.32,.4,9]);gl.uniform2fv(u.salaU,estado.sala||[0,0]);
 gl.uniform4f(u.plano,modo,lado,f,forca);gl.uniform1f(u.distancia,desloc);gl.uniform1f(u.aspecto,cv.height/cv.width);
 if(projetar){
   const e=emissao;
   const fase=(t-tx.de)/Math.max(.1,tx.roteiro.entrada);
   const forca=(e?.alpha||0)*(tx.potencia??.8)*(.68+.45*sino((fase-.95)/.38));
   gl.uniform4f(u.lamp,e?.x??0,e?.y??0,e?.raio??.12,forca);
   gl.uniform1f(u.op,3);gl.uniform1f(u.protecao,tx.roteiro.protecao||0);
 }else{
 const lum=tx?luzTexto(tx,t).ganho:0;
 gl.uniform4f(u.lamp,tx?.x??0,tx?.y??0,tx?Math.max(.12,Math.min(.56,tx.tam/W*(1+.16*tx.texto.length))):.2,lum);
 gl.uniform1f(u.op,tx?.anim==='lampada'?1:2);
 }
 const cor=/^#[0-9a-f]{6}$/i.test(tx?.cor)?tx.cor:'#ffffff';
 gl.uniform3fv(u.tinta,[1,3,5].map((x,i)=>parseInt(cor.slice(x,x+2),16)/255*[1,.88,.71][i]));
 gl.drawArrays(gl.TRIANGLES,0,3);
 if(gl.getError()!==gl.NO_ERROR)throw Error("Falha ao compor a luz nesta resolução.");
 ctx.save();ctx.resetTransform();ctx.drawImage(cv,0,0);ctx.restore();
}

// Centro horizontal do tronco em uma banda abaixo dos ombros. A mediana reduz
// a influência das mãos. Só desloca a palavra, nunca modifica o valor salvo.
const banda = {cv:null};
export function ancora(tx,mask){
 if(!tx?.segueTronco||tx.anim!=='lampada'||!mask)return tx;
 if(!banda.cv){banda.cv=document.createElement('canvas');banda.cv.width=96;banda.cv.height=18}
 const g=banda.cv.getContext('2d',{willReadFrequently:true});
 g.clearRect(0,0,96,18);g.drawImage(mask,0,.35*mask.height,mask.width,.16*mask.height,0,0,96,18);
 const d=g.getImageData(0,0,96,18).data,centros=[];
 for(let y=0;y<18;y++){
   let a=0,b=95;
   while(a<b&&d[(96*y+a)*4+3]<180)a++;
   while(b>a&&d[(96*y+b)*4+3]<180)b--;
   if(b-a>16&&b-a<89)centros.push((a+b+1)/192);
 }
 if(centros.length<7)return tx;
 const cx=centros.sort((a,b)=>a-b)[centros.length>>1];
 return {...tx,x:sat(tx.x+.78*Math.max(-.18,Math.min(.18,cx-.5)))};
}
