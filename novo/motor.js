// Motor de imagem. Uma cena só para foto, take e fala: chão (imagem), pessoa (recorte), palavra atrás, palavra na frente e luz.
// Tudo é somado em luz linear, para a palavra receber a luz do lugar em vez de parecer colada.
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const CAB = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
vec3 lin(vec3 c){ return pow(max(c,0.), vec3(2.2)); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;
const FS = {
  // parede sem a pessoa: cor * (1-recorte), com o peso no alfa
  parede: CAB + `uniform sampler2D base, masc; void main(){ float m = texture(masc,v).r; vec3 b = lin(texture(base,v).rgb); float w = 1.-smoothstep(.05,.5,m); o = vec4(b*w, w); }`,
  junta: CAB + `uniform sampler2D masc, tras, frente; void main(){ o = vec4(texture(masc,v).r, texture(tras,v).a, texture(frente,v).a, 1.); }`,
  borra: CAB + `uniform sampler2D a; uniform vec2 d; uniform float s; void main(){ vec4 c = vec4(0.); float t = 0.; for(int i=-10;i<=10;i++){ float x = float(i)*.3*s; float w = exp(-.5*x*x/(s*s)); c += texture(a, v + d*x)*w; t += w; } o = c/t; }`,
  cena: CAB + `
uniform sampler2D base, masc, tras, frente, parede, perto, longe;
uniform vec2 px, dirLuz, rosto; uniform float raioRosto, temPessoa;
uniform vec3 ajuste;            // claridade, contraste, calor
uniform float escuro, foco, sombra, emissao, naFrente, luzLocal, janela, tarde, t;
uniform vec4 arco; uniform float arcoGiro, arcoLigado;
uniform vec3 corLuz; uniform float base_; 
// recorte refinado pela cor da própria imagem: a borda segue o cabelo, não a grade do modelo
float recorte(vec2 u){
  if (temPessoa < .5) return 0.;
  vec3 c = texture(base,u).rgb; float s = 0., w = 0.;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 q = u + vec2(x,y)*px*3.2; vec3 d = texture(base,q).rgb - c; float k = exp(-dot(d,d)*55. - float(x*x+y*y)*.16); s += texture(masc,q).r*k; w += k; }
  return smoothstep(.12,.88, s/w);
}
float barras(vec2 u, float larg, float passo, float pen){ float x = abs(fract(u.x/passo)-.5)*passo; return 1.-smoothstep(larg-pen, larg+pen, x); }
void main(){
  vec2 u = v; float m = recorte(u);
  vec3 b = lin(texture(base,u).rgb);
  vec4 P4 = texture(parede,u); vec3 lisa = P4.rgb/max(P4.a,.02);
  vec4 S = texture(perto,u), L = texture(longe,u);
  // ajuste da imagem inteira
  vec3 ganho = exp2(ajuste.x*1.1) * vec3(1.+ajuste.z*.16, 1.+ajuste.z*.02, 1.-ajuste.z*.17);
  b *= ganho; lisa *= ganho;
  float piv = .18; vec3 bc = piv*pow(max(b,1e-5)/piv, vec3(1.+ajuste.y*.55)); b = mix(b, bc, step(.001,abs(ajuste.y)));
  vec3 muro = mix(b, lisa, foco);
  // sala: escurece com distância do rosto, translúcida, nunca um bloco preto
  vec2 dr = (u-rosto)*vec2(px.y/px.x,1.); float r = length(dr*vec2(1.,.82));
  float queda = smoothstep(raioRosto*.8, raioRosto*3.6, r);
  float salaK = mix(1., mix(.085,.018,queda), escuro);
  float corpoK = mix(1., mix(1., .16, smoothstep(raioRosto*1.05, raioRosto*3.6, r)), escuro*.85);
  muro *= salaK; vec3 gente = b*corpoK;
  // janela: sol recortado na parede, com penumbra; no corpo entra pouco e no rosto quase nada
  if (janela > .001 || tarde > .001) {
    vec2 g = (u - vec2(.5,.62))*vec2(px.y/px.x,1.); g = mat2(.94,.34,-.22,.97)*g; 
    float viva = .004*sin(t*.35);
    float vao = smoothstep(-.02,.05,g.x+.36+viva)*(1.-smoothstep(.34,.42,g.x+viva))*smoothstep(-.50,-.42,g.y)*(1.-smoothstep(.26,.35,g.y));
    float caix = 1.-.82*max(barras(g+vec2(.05+viva,0.),.011,.25,.008), barras(g.yx+vec2(.02,0.),.011,.27,.009));
    float sol = vao*caix; float longeRosto = smoothstep(raioRosto*.7, raioRosto*2., r);
    vec3 quente = vec3(1.18,.98,.74);
    muro *= mix(vec3(1.), mix(vec3(.50,.52,.60), quente*1.75, sol), janela);
    gente *= mix(vec3(1.), mix(vec3(.80,.81,.86), quente*1.28, sol), janela*mix(.18,.8,longeRosto));
    float lado = smoothstep(-.1,1.1, dot(u-.5, -dirLuz)+.5);
    muro *= mix(vec3(1.), mix(vec3(.42,.36,.42), vec3(1.42,.98,.60), lado), tarde);
    gente *= mix(vec3(1.), mix(vec3(.74,.70,.78), vec3(1.22,1.0,.80), lado), tarde*.7);
  }
  // palavra de trás: mesma luz da parede, sombra na direção da luz da sala
  vec4 T = texture(tras,u); float ta = T.a;
  float sT = texture(perto, u - dirLuz*px*22.).g, sT2 = texture(longe, u - dirLuz*px*46.).g;
  muro *= 1. - sombra*(1.-emissao)*clamp(sT*.55 + sT2*.45,0.,.8);
  float local = clamp(lum(lisa)*salaK/max(luzLocal,.01), .55, 1.28);
  vec3 letra = lin(T.rgb/max(ta,.001)) * mix(1., local, .55);
  float sobreLetra = max(texture(perto, u - dirLuz*px*16.).r*.62, texture(longe, u - dirLuz*px*30.).r*.38);
  letra *= 1. - .5*sombra*sobreLetra*(1.-emissao);
  // palavra como fonte de luz: a parede e o contorno do corpo recebem, o rosto não apaga
  vec3 acesa = mix(vec3(1.), corLuz, .5)*1.04;
  letra = mix(letra, acesa, emissao);
  vec3 alb = b/max(.10, luzLocal);
  float brilho = (mix(S.g,0.,naFrente)*.35 + mix(L.g,L.b,naFrente)*1.25)*emissao;
  muro += min(alb, vec3(1.2))*corLuz*brilho*.62;
  float beira = (1.-smoothstep(.55,1.,L.r))*.9 + .10;
  gente += b/max(.12,luzLocal)*corLuz*(L.g*beira*.55 + naFrente*(L.b*1.1 + S.b*.5))*emissao;
  // arco: fino em cima, largo embaixo, atrás da cabeça e à frente do corpo
  vec3 luzArco = vec3(0.); float frenteArco = 0.;
  if (arcoLigado > .001) {
    vec2 q = (u - arco.xy)*vec2(1., px.x/px.y); float cs = cos(arcoGiro), sn = sin(arcoGiro); q = mat2(cs,-sn,sn,cs)*q;
    vec2 n = q/vec2(arco.z, arco.w*px.x/px.y); float k = length(n); float d = (k-1.)*mix(arco.w, arco.z, abs(n.x)/max(k,.001));
    float baixo = smoothstep(.35,-1., n.y); float e = mix(.0026,.0155, baixo*baixo);
    float dentro = max(-d,0.), fora = max(d,0.);
    vec3 cor = vec3(1.,.97,.93)*exp(-d*d/(e*e*.10))*1.5
      + vec3(1.,.36,.10)*exp(-pow(fora/(e*1.7),1.25))*.95*step(0.,d)
      + vec3(.16,.34,1.)*exp(-pow(dentro/(e*2.9),1.1))*1.1*(1.-step(0.,d));
    float aberto = smoothstep(0.,.12, arcoLigado*1.12 - abs(atan(n.x, n.y))/3.1416);
    luzArco = cor*aberto; frenteArco = smoothstep(.05,-.45,n.y);
    float clima = exp(-abs(d)/(e*9.+.02))*baixo*aberto;
    muro += vec3(.03,.06,.20)*clima; gente += b*vec3(.25,.45,1.6)*clima*.5;
    muro += luzArco*(1.-frenteArco);
  }
  // palavra e pessoa
  vec3 c = mix(muro, letra, ta);
  c += (lisa*.0);
  float volta = (1.-m)*0.; 
  vec3 borda = mix(gente, lisa*salaK, smoothstep(.0,.55,1.-m)*.35);
  c = mix(c, borda, m);
  c += luzArco*frenteArco*arcoLigado;
  // apoio de leitura só onde existe texto na frente
  float sF = texture(perto, u - vec2(.35,-1.)*px*9.).b, sF2 = texture(longe, u - vec2(.2,-1.)*px*14.).b;
  c *= 1. - base_*(1.-emissao*naFrente)*clamp(sF*.42 + sF2*.62, 0., .66);
  vec4 F = texture(frente,u); c = mix(c, lin(F.rgb/max(F.a,.001))*mix(1.,1.25,emissao*naFrente), F.a);
  c = mix(c, 1.-exp(-(c-.8)*1.6)*.2 , smoothstep(.8,1.0,c)*.5);
  float gr = fract(sin(dot(u*vec2(917.3,1511.7)+fract(t), vec2(12.9898,78.233)))*43758.5453)-.5;
  o = vec4(pow(clamp(c,0.,1.), vec3(1./2.2)) + gr/255., 1.);
}` };

export class Motor {
  constructor(tela) {
    this.tela = tela;
    const gl = this.gl = tela.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Este aparelho não abriu o motor de imagem (WebGL 2).');
    this.prog = {}; for (const k in FS) this.prog[k] = this.#programa(FS[k]);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.flut = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    this.tx = {}; this.fb = {}; this.versao = {};
  }
  #programa(fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, u };
  }
  #textura(nome, fonte, versao) { // só sobe para a placa quando o conteúdo mudou
    const gl = this.gl; let t = this.tx[nome];
    if (!t) { t = this.tx[nome] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
    if (versao !== undefined && this.versao[nome] === versao) return t; this.versao[nome] = versao;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (fonte) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return t;
  }
  #alvo(nome, w, h) {
    const gl = this.gl; let f = this.fb[nome]; if (f && f.w === w && f.h === h) return f; if (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    if (this.flut) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return this.fb[nome] = { t, f: fb, w, h };
  }
  #passa(prog, alvo, tex, val = {}) {
    const gl = this.gl, { p, u } = this.prog[prog]; gl.bindFramebuffer(gl.FRAMEBUFFER, alvo ? alvo.f : null); gl.viewport(0, 0, alvo ? alvo.w : this.tela.width, alvo ? alvo.h : this.tela.height); gl.useProgram(p);
    let i = 0; for (const k in tex) if (u[k]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(u[k][0], i++); }
    for (const k in val) if (u[k]) { const x = val[k], l = u[k][0]; typeof x === 'number' ? gl.uniform1f(l, x) : x.length === 2 ? gl.uniform2fv(l, x) : x.length === 3 ? gl.uniform3fv(l, x) : gl.uniform4fv(l, x); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  #borrar(nome, w, h, sigma) { const a = this.fb[nome], b = this.#alvo(nome + '_', w, h); this.#passa('borra', b, { a: a.t }, { d: [1 / w, 0], s: sigma }); this.#passa('borra', a, { a: b.t }, { d: [0, 1 / h], s: sigma }); }
  // q: { base, masc, tras, frente } com versões; c: parâmetros da cena
  desenhar(q, c) {
    const W = this.tela.width, H = this.tela.height, w = Math.round(W / 4), h = Math.round(H / 4), w8 = Math.round(W / 8), h8 = Math.round(H / 8), e = W / 1080;
    const base = this.#textura('base', q.base, q.vBase), masc = this.#textura('masc', q.masc, q.vMasc), tras = this.#textura('tras', q.tras, q.vTras), frente = this.#textura('frente', q.frente, q.vFrente);
    this.#passa('parede', this.#alvo('parede', w, h), { base, masc }); this.#borrar('parede', w, h, Math.max(1.5, (c.foco > .01 ? 6 + 20 * c.foco : 14) * e / 4 * 1.6));
    const perto = this.#alvo('perto', w, h); this.#passa('junta', perto, { masc, tras, frente }); 
    const longe = this.#alvo('longe', w8, h8); this.#passa('junta', longe, { masc, tras, frente }); this.#borrar('perto', w, h, Math.max(.8, 9 * e / 4)); this.#borrar('longe', w8, h8, Math.max(1.5, 62 * e / 8));
    this.#passa('cena', null, { base, masc, tras, frente, parede: this.fb.parede.t, perto: this.fb.perto.t, longe: this.fb.longe.t }, { px: [1 / W * (W / 1080), 1 / H * (H / 1920)], ...c });
  }
}
