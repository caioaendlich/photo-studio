// Texto autoral sobre a montagem. Independente do áudio, da legenda e do recorte manual.
const limitar=(v,a,b)=>Math.min(b,Math.max(a,v));
const simples=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const ponte=/^(a|o|as|os|um|uma|de|da|do|das|dos|no|na|nos|nas|em|com|que|e|eu|nao|nem|meu|minha|seu|sua|por|para|pra|pelo|pela|sem|ou|mas|se|ao|aos|te|me|mais|menos|ate)$/;
const termina=w=>/[.!?…]["”’)]*$/.test(w);
const pausa=w=>/[,;:]["”’)]*$/.test(w);
const chars=s=>[...s].length;
const tempo=s=>.55+Math.max(chars(s)/17,s.split(' ').length*.255)+(termina(s)?.20:pausa(s)?.12:0);

// A quebra minimiza palavras órfãs. Não separar uma negação, uma unidade ou o nome de um método.
function ligadas(a,b) {
  return ponte.test(simples(a)) || /^(light touch|bar hd|barra hd|acido hialuronico|toxina botulinica|sao paulo|luz natural|laser fracionado|laser co2|qualidade da)$/.test(simples(a)+' '+simples(b))
   || (/\d$/.test(a)&&/^(ml|mg|mm|cm|anos|dias|horas|%)\b/i.test(b));
}
// A animação tem orçamento próprio. O tempo de leitura começa depois da última letra.
export function ritmo(texto){
  const n=texto.trim().split(/\s+/).length;
  const entrada=.25+.05*Math.min(n-1,5),saida=.14;
  const leitura=Math.max(1,chars(texto)/19,n*.21);
  const minimo=entrada+leitura+saida;
  return {entrada,leitura,saida,minimo,peso:Math.max(tempo(texto),minimo+.06)};
}
const segundos=(v,minimo=false)=>(minimo?Math.ceil(10*v-1e-6)/10:v).toFixed(1).replace('.',',')+' s';
function janelas(planos){
  return planos.map(({ini,d,ov},i)=>{
    const entrada=(planos[i-1]?.ov||0)/2;
    return {ini:ini+entrada,d:d-entrada-(ov||0)/2};
  });
}
export function planejar(texto,planos,ajustar){
  const n=chars(texto);
  if(!n)return {aviso:''};
  if(n>600)return {aviso:'Você colou '+n+' caracteres. Retire '+(n-600)+' para chegar a 600. O texto continua inteiro aqui.'};
  if(/\S{27}/u.test(texto))return {aviso:'Divida a palavra muito longa para caber na tela.'};
  let frases=blocos(texto);
  let plano=montar(frases,planos,ajustar);
  const j=janelas(planos),total=j.reduce((s,p)=>s+p.d,0);
  const minimo=frases.reduce((s,f)=>s+f.minimo,0);
  if(!plano&&total>=minimo){
    // Outra quebra, apenas se não romper um grupo protegido, abre novas possibilidades.
    for(const limite of [26,21,17]){
      const tentativa=blocos(texto,limite);
      if(tentativa.some((f,k)=>k<tentativa.length-1&&!termina(f.texto)&&
        ligadas(f.texto.split(' ').at(-1),tentativa[k+1].texto.split(' ')[0])))continue;
      plano=montar(tentativa,planos,ajustar);
      if(plano){frases=tentativa;break}
    }
  }
  if(!plano){
    let k=0,livre=j[0]?.d||0;
    for(const f of frases){
      while(k<j.length&&livre+1e-6<f.minimo)livre=j[++k]?.d||0;
      if(k===j.length){
        const falta=minimo-total;
        const motivo=falta>1e-6?'Faltam pelo menos '+segundos(falta,true)+' de vídeo. ':'Há tempo no total, mas os cortes interrompem a leitura. ';
        return {aviso:motivo+'“'+f.texto+'” precisa de '+segundos(f.minimo,true)+' seguidos. Encurte, mude a quebra ou acrescente um take.'};
      }
      livre-=f.minimo;
    }
    return {aviso:'Aumente a duração disponível em um dos takes.'};
  }
  const duracao=plano.planos.at(-1).ini+plano.planos.at(-1).d;
  const livre=Math.max(0,duracao-plano.eventos.reduce((s,e)=>s+e.ate-e.de,0));
  const resumo=frases.length+(frases.length===1?' bloco':' blocos')+' · '+segundos(duracao)+' de montagem'+
    (livre>=.1?' · '+segundos(livre)+' só de imagem':'');
  return {plano,resumo,aviso:'',livre,duracao};
}

export function blocos(texto,limite=34){
  const out=[];
  for(const linha of texto.trim().split(/\r?\n+/)){
    const ws=linha.match(/\S+/gu)||[];
    if(!ws.length)continue;
    const custo=Array(ws.length+1).fill(Infinity),ate=[];
    custo[ws.length]=0;
    for(let i=ws.length-1;i>=0;i--){
      for(let j=i;j<Math.min(i+7,ws.length);j++){
        const s=ws.slice(i,j+1).join(' '),n=chars(s),fim=j+1===ws.length;
        if(n>limite&&j>i)break;
        let c=1+((n-21)/13)**2+(n>28?.5:0);
        if(!fim&&ligadas(ws[j],ws[j+1]))c+=9;
        if(!fim&&pausa(ws[j]))c-=.85;
        if(j===i&&!termina(ws[j])&&ws.length>1)c+=1.7;
        if(c+custo[j+1]<custo[i]){custo[i]=c+custo[j+1];ate[i]=j+1}
        if(termina(ws[j]))break;
      }
    }
    for(let i=0;i<ws.length;i=ate[i]){
      const s=ws.slice(i,ate[i]).join(' ');
      out.push({texto:s,...ritmo(s)});
    }
  }
  return out;
}

// Partição contígua por take, sem atravessar cortes. Permite um intervalo de imagem limpa.
export function distribuir(frases,planos){
  const n=frases.length,ac=[0],min=[0];
  for(const f of frases){ac.push(ac.at(-1)+f.peso);min.push(min.at(-1)+(f.minimo??ritmo(f.texto).minimo))}
  const total=planos.reduce((v,p)=>v+p.d,0),ideal=ac[n];
  if(!n||!total||total<min[n]-1e-6)return [];
  let custo=Array(n+1).fill(Infinity);custo[0]=0;
  const passos=[];
  for(const p of planos){
    const novo=Array(n+1).fill(Infinity),prev=[];
    for(let j=0;j<=n;j++)for(let i=j;i>=0;i--){
      if(min[j]-min[i]>p.d+1e-6)break;
      const q=ac[j]-ac[i];
      // Se sobra imagem, repartir os silêncios. Uma frase só ganha contexto antes e depois.
      const intervalo=n===1?.5:((i+j-1)/2)/(n-1);
      const posicao=(p.ini+p.d/2)/total;
      const respiro=i===j?0:Math.abs(posicao-intervalo)*Math.min(2,Math.max(0,total-ideal));
      const v=custo[i]+(q-p.d*ideal/total)**2/(p.d+.2)+(j===i?.45:0)+respiro;
      if(v<novo[j]){novo[j]=v;prev[j]=i}
    }
    passos.push(prev);custo=novo;
  }
  if(!Number.isFinite(custo[n]))return [];
  const eventos=[];
  for(let k=planos.length-1,j=n;k>=0;k--){
    const i=passos[k][j],p=planos[k];
    if(i!==j){
      const tempo=Math.min(p.d,(ac[j]-ac[i])*1.24);
      const pausa=Math.min(.105,Math.max(0,tempo-(ac[j]-ac[i]))/Math.max(1,j-i));
      const margem=Math.min(.11,Math.max(0,(tempo-(ac[j]-ac[i])-pausa*(j-i-1))/2));
      const sobra=Math.max(0,tempo-min[j]+min[i]-pausa*(j-i-1)-2*margem);
      let t=p.ini+margem+(p.d-tempo)*(n===1?.5:i===0?.12:j===n?.88:.5);
      for(let a=i;a<j;a++){
        const fim=t+(min[a+1]-min[a])+sobra*frases[a].peso/(ac[j]-ac[i]);
        eventos.push({...frases[a],de:t,ate:Math.min(fim,p.ini+p.d),k});t=fim+pausa;
      }
    }
    j=i;
  }
  return eventos.sort((a,b)=>a.de-b.de);
}

// Máscara por contraste de cor contra a periferia. Limita o recorte a uma região
// conexa. Não supõe que toda diferença de cor represente uma pessoa ou uma mão.
const dist=(d,i,r,g,b)=>Math.max(Math.abs(d[i]-r),Math.abs(d[i+1]-g),Math.abs(d[i+2]-b));
export function objeto(d,w,h,alfa=null,alvo=null){
  const hist=new Map(),n=w*h;
  for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
    if(x>w*.1&&x<w*.9&&y>h*.11&&y<h*.89)continue;
    const i=(y*w+x)*4,key=(d[i]>>5)*64+(d[i+1]>>5)*8+(d[i+2]>>5),v=hist.get(key)||[0,0,0,0];
    v[0]++;for(let a=0;a<3;a++)v[1+a]+=d[i+a];hist.set(key,v);
  }
  const bg=[...hist.values()].sort((a,b)=>b[0]-a[0])[0];
  if(!bg||bg[0]<n*.006)return null;
  const r=bg[1]/bg[0],g=bg[2]/bg[0],b=bg[3]/bg[0];
  const map=new Uint8Array(n),queue=new Int32Array(n);
  for(let i=0;i<n;i++)if(dist(d,4*i,r,g,b)>53)map[i]=1;
  let best=null,nota=-Infinity;
  for(let i=0;i<n;i++){
    if(!map[i])continue;
    let u=0,v=1,x1=w,x2=0,y1=h,y2=0,cor=0,humano=0;
    queue[0]=i;map[i]=0;
    while(u<v){
      const j=queue[u++],x=j%w,y=(j/w)|0;
      x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
      cor+=dist(d,j*4,r,g,b);
      if(alfa&&alfa[j*4+3]>135)humano++;
      if(x&&map[j-1]){map[j-1]=0;queue[v++]=j-1}
      if(x+1<w&&map[j+1]){map[j+1]=0;queue[v++]=j+1}
      if(y&&map[j-w]){map[j-w]=0;queue[v++]=j-w}
      if(y+1<h&&map[j+w]){map[j+w]=0;queue[v++]=j+w}
    }
    if(v<n*.022||v>n*.52||humano>v*.45||cor/v<70||x2-x1<w*.11||y2-y1<h*.09||
       x2-x1>w*.96||y2-y1>h*.97||v<(x2-x1)*(y2-y1)*.22)continue;
    const box=[x1/w,y1/h,x2/w,y2/h];
    const delta=alvo?box.reduce((sum,q,i)=>sum+Math.abs(q-alvo[i]),0):0;
    if(delta>.54)continue;
    const score=Math.sqrt(v/n)-delta;
    if(score>nota){nota=score;best={box,indices:queue.slice(0,v),r,g,b}}
  }
  return best;
}

// A superfície de uma mesa, tecido ou horizonte pode atravessar a largura toda.
// Procura uma borda contínua em colunas independentes. O consenso rejeita reflexos
// localizados. Recalcular só perto da altura prevista durante a entrada.
export function superficie(d,w,h,alfa=null,prevista=null){
  const centro=prevista==null?null:Math.round(prevista*h);
  const de=Math.max(3,centro==null?Math.floor(.238*h):centro-Math.ceil(h*.08));
  const ate=Math.min(h-3,centro==null?Math.floor(.77*h):centro+Math.ceil(h*.08));
  const pontos=[],hist=new Float32Array(h),raio=Math.ceil(.035*h);
  for(let x=0;x<w;x++){
    let melhor=0,pos=0;
    for(let y=de;y<ate;y++){
      const i=((y-2)*w+x)*4,j=i+16*w;
      if(alfa&&alfa[i+3]>135)continue;
      const forca=dist(d,i,d[j],d[j+1],d[j+2]);
      const nota=Math.min(160,forca)/(1+(centro==null?(y-de)*4:Math.abs(y-centro)*12)/h);
      if(forca>34&&nota>melhor){melhor=nota;pos=y}
    }
    pontos.push(pos);
    if(pos&&x>w*.08&&x<w*.92)
      for(let y=pos-raio;y<=pos+raio;y++)hist[y]+=1-Math.abs(y-pos)/(raio+1);
  }
  let pico=de;
  for(let y=de+1;y<ate;y++)if(hist[y]>hist[pico])pico=y;
  if(hist[pico]<w*(centro==null?.32:.23))return null;
  const perfil=pontos.map((y,x)=>{
    const vizinhos=pontos.slice(Math.max(0,x-3),x+4).filter(v=>Math.abs(v-pico)<raio*1.7).sort((a,b)=>a-b);
    return vizinhos[vizinhos.length>>1]||pico;
  });
  return {y:pico/h,perfil};
}

// Ombro, silhueta ou objeto conduzem a entrada. O texto termina em área livre.
export function palco(amostras,alturas,larg,faixa){
  const lista=amostras.length?amostras:[{}];
  let best;
  const obj=lista.find(a=>a.obj)?.obj;
  const base=lista.filter(a=>a.obj&&obj&&a.obj.every((q,k)=>Math.abs(q-obj[k])<.16));
  const estavel=base.length>=Math.max(2,Math.ceil(lista.length*.62));
  const possiveis=[];
  const trilha=trajeto(lista);
  if(estavel||trilha){
    const box=trilha?trilha[Math.floor((trilha.length-1)*.5)]:[0,1,2,3].map(i=>base.reduce((s,a)=>s+a.obj[i],0)/base.length);
    for(const [k,dir] of [[1,1],[3,-1]]){
      const limite=trilha?(dir===1?Math.min(...trilha.map(b=>b[k])):Math.max(...trilha.map(b=>b[k]))):box[k];
      const y=limite-dir*.077;
      if(y>=.224&&y<=.735)possiveis.push({y,dir,box,trilha,amostras:lista.length});
    }
  }
  const alturasBorda=lista.map(a=>a.superficie).filter(Number.isFinite);
  if(alturasBorda.length>=Math.max(2,Math.ceil(lista.length*.7))&&(Math.max(...alturasBorda)-Math.min(...alturasBorda)<.16||
      (Math.max(...alturasBorda)-Math.min(...alturasBorda)<.24&&alturasBorda.every((v,i)=>i===0||Math.abs(v-alturasBorda[i-1])<.046)))){
    const borda=Math.min(...alturasBorda);
    if(borda>=.238)possiveis.push({y:Math.max(.193,borda-.074),dir:1,
      superficie:lista.map(a=>a.superficie??null),compacto:borda<.295});
  }
  for(const a of [...possiveis,...alturas.map(y=>({y,dir:1}))]){
    const {y,box}=a,f=faixa(y,.17),margem=a.compacto?.046:.062;
    if(y<f.topo+margem||y>f.base-margem)continue;
    const faixaY=alturas.reduce((k,q)=>Math.abs(q-y)<Math.abs(k-y)?q:k);
    const largura=Math.min(larg,f.dir-f.esq-.024);
    const x=limitar(box?(box[0]+box[2])/2:.5,f.esq+.012+largura/2,f.dir-.012-largura/2);
    const risco=lista.some(q=>q.pose?.some(p=>p&&Math.abs(p.y-y)<.113&&Math.abs(p.x-x)<largura/2+.055));
    const max=k=>Math.max(0,...lista.map(q=>q[faixaY]?.[k]||0));
    const pessoa=max('pessoa'),pele=max('pele'),luz=max('luz');
    const atras=!a.superficie&&!box&&!risco&&pessoa>.035&&pessoa<.26&&pele<.09;
    const custo=(risco?16:0)+pele*5+pessoa*1.45+max('bordas')+max('movimento')*.48+
      Math.abs(y-.40)*.42-(box?.65:a.superficie?.58:atras?.19:0);
    if(!best||custo<best.custo)best={...a,custo,x,larg:largura,atras,claro:luz>.70};
  }
  return best;
}

// Duas linhas com pesos diferentes, entrada em cascata e repouso comum.
export function linhas(s,estreito=false){
  const ws=s.trim().split(/\s+/);
  if(estreito&&ws.length===2)return [[ws[0]],[ws[1]]];
  if(ws.length<2||chars(s)<12)return [ws];
  let ponto=1,custo=Infinity;
  for(let i=1;i<ws.length;i++){
    const a=ws.slice(0,i).join(' '),b=ws.slice(i).join(' ');
    const v=Math.abs(chars(a)*.68-chars(b))+(ligadas(ws[i-1],ws[i])?11:0)+(chars(b)>16?6:0);
    if(v<custo){ponto=i;custo=v}
  }
  return [ws.slice(0,ponto),ws.slice(ponto)];
}

export function emite(tx){
  return tx.anim==='cineBroll'&&tx.roteiro?.direcao&&['lampada','corpoFeixe'].includes(tx.roteiro.efeito)
    && !['oco','janela'].includes(tx.estilo);
}
export function desenhar(g,tx,t,W,H,fonte,tinta,luz,soFonte=false){
  const data=tx.roteiro,rows=linhas(tx.caixaAlta?tx.texto.toUpperCase():tx.texto,data.estreito);
  const n=rows.flat().length,dur=Math.max(.05,tx.ate-tx.de),s=(t-tx.de)/dur;
  const max=tx.larg*W,dir=data.dir||1,cor=tx.cor;
  const luzAtiva=data.efeito==='lampada'||data.efeito==='corpoFeixe';
  const entrada=data.entrada?Math.min(data.entrada,dur*.47):0;
  const estado=posicao(tx,t),fase=estado.fase;
  const fim=tx.saida==='sumir'?limitar((tx.ate-t)/(entrada?(data.saida||.14):Math.min(.24,.18*dur)),0,1):1;
  const curva=p=>1-(1-limitar(p,0,1))**3;
  const dx=estado.x*W,dy=estado.y*H;let origem=null;
  g.save();g.translate(dx,dy);g.rotate(tx.rot*Math.PI/180);g.scale(estado.escala,estado.escala);
  g.textAlign='left';g.textBaseline='middle';
  let indice=0,altura=0,ext=0;
  const specs=rows.map((words,j)=>{
    const lead=rows.length>1&&!j,face=lead?7:tx.fonte;
    let size=tx.tam*(lead?.55:1);
    g.font=fonte(face,size);
    size*=Math.min(1,max/Math.max(1,g.measureText(words.join(' ')).width+words.length*2));
    g.font=fonte(face,size);ext=Math.max(ext,g.measureText(words.join(' ')).width);
    altura+=size*1.08;
    return {face,words,size};
  });
  if(entrada&&!data.partida)g.translate(deslocamento(data,fase,(t-tx.de)/entrada,estado.x,ext*estado.escala/W)*W/estado.escala,0);
  let top=-altura/2;
  for(const {words,face,size} of specs){
    g.font=fonte(face,size);
    const space=g.measureText(' ').width,larg=words.map(w=>g.measureText(w).width);
    const width=larg.reduce((a,b)=>a+b,0)+(words.length-1)*space;
    ext=Math.max(ext,width);
    let x=tx.alinh==='left'?-max/2:tx.alinh==='right'?max/2-width:-width/2;
    const y=top+size*.54;top+=size*1.08;
    words.forEach((w,k)=>{
      // Artigos e preposições acompanham a palavra seguinte.
      const passo=k>0&&ponte.test(simples(words[k-1]))?indice-.83:indice;
      const atraso=passo/Math.max(1,n-1);
      const u=entrada?limitar(((t-tx.de)/entrada-.38*atraso)/.62,0,1):0;
      const p=entrada?u*u*(3-2*u):curva((s-.185*atraso)/.31);
      const borda=data.superficie?.find(Number.isFinite);
      const limite=data.trilha?caixaNoInstante(data,fase)[dir===1?1:3]:null;
      const curso=limite!=null?Math.max(.07,(limite-tx.y)*dir+.02)*H-dir*y:
        borda?Math.max(.055,borda-tx.y+.018)*H-y:data.box?H*.107:size*.56;
      const folga=(dir>0?.82-tx.y:tx.y-.145)*H-dir*y-size*.55;
      const desloca=data.partida||data.maos?0:dir*(1-p)*Math.max(0,Math.min(curso,folga));
      g.save();
      g.globalAlpha=fim*limitar(p*2.3,0,1);
      const principal=indice===data.foco;
      if(principal&&data.efeito==='corpoSombra'){
        g.shadowColor='rgba(0,0,0,.62)';g.shadowBlur=size*.16;
        g.shadowOffsetX=-luz.x*size*.15*(1-p);g.shadowOffsetY=-luz.y*size*.15*(1-p);
      }
      const escala=principal&&/Crescer|Alargar|Espessar|Alongar|inflar/.test(data.efeito)?.81+.19*p:
        principal&&data.efeito==='corpoReduzir'?1+.08*(1-p):.964+.036*p;
      g.translate(x+larg[k]/2,y+desloca-dir*(1-fim)*8);
      g.scale(escala,escala);
      if(soFonte){
        if(principal){
          const tr=g.getTransform();
          origem={x:tr.e/g.canvas.width,y:tr.f/g.canvas.height,alpha:g.globalAlpha,
            raio:limitar((larg[k]*.44+size*.45)*estado.escala/W,.10,.30)};
          g.fillStyle='#fff';g.fillText(w,-larg[k]/2,0);
        }
        g.restore();indice++;x+=larg[k]+space;return;
      }
      // O WebKit desloca a sombra de fillText com escala fracionária.
      // Usar tamanho em pixels físicos e guardar só a rotação da palavra.
      let tintaPx=size,xTinta=-larg[k]/2;
      if(data.direcao){
        const tr=g.getTransform(),fator=Math.hypot(tr.a,tr.b);
        tintaPx=size*fator;
        g.setTransform(tr.a/fator,tr.b/fator,tr.c/fator,tr.d/fator,tr.e,tr.f);
        g.font=fonte(face,tintaPx);
        xTinta=-g.measureText(w).width/2;
      }
      if(principal&&luzAtiva&&(!data.direcao||tx.potencia!==0)){
        const raio=tintaPx*1.75,brilho=g.createRadialGradient(0,0,0,0,0,raio);
        brilho.addColorStop(0,'rgba(255,247,228,'+(.16*Math.sin(Math.PI*p))+')');
        brilho.addColorStop(1,'rgba(255,247,228,0)');
        g.fillStyle=brilho;g.fillRect(-raio,-raio,2*raio,2*raio);
        g.shadowColor='rgba(255,247,228,'+(.75*Math.sin(Math.PI*p))+')';
        g.shadowBlur=tintaPx*.33;g.fillStyle=cor;g.fillText(w,xTinta,0);
        g.shadowBlur=0;
      }
      tinta(g,w,xTinta,0,tintaPx,cor,luz,tx.estilo);
      g.restore();indice++;x+=larg[k]+space;
    });
  }
  g.restore();
  return soFonte?origem:{id:tx.id,cx:dx,cy:dy,rot:tx.rot*Math.PI/180,w:ext*estado.escala,h:altura*estado.escala};
}

// Em uma montagem nova, dá ao texto a duração de leitura e reserva um respiro.
// Calcula primeiro sem tocar nas mídias, para que cancelar preserve todos os cortes.
export function montar(frases,originais,ajustar){
  const total=frases.reduce((s,f)=>s+f.peso,0);
  const alocar=planos=>distribuir(frases,janelas(planos));
  if(ajustar&&originais.length&&originais.every(p=>!p.ov)){
    const curtos=originais.map(p=>({...p,d:Math.min(p.d,Math.max(1.65,1.16*total/originais.length))}));
    let s=0;
    for(const p of curtos){p.ini=s;s+=p.d}
    let eventos=alocar(curtos);
    if(!eventos.length)eventos=alocar(originais);
    if(!eventos.length)return null;
    s=0;
    const planos=originais.map((p,k)=>{
      const peso=eventos.reduce((s,e)=>s+(e.k===k?e.peso:0),0);
      const d=Math.min(p.d,peso?peso*1.12:1.15);
      const ini=s;s+=d;return {...p,ini,d};
    });
    const remontados=alocar(planos);
    if(remontados.length)return {planos,eventos:remontados};
  }
  const eventos=alocar(originais);
  return eventos.length?{planos:originais,eventos}:null;
}

// Guardar só energia visual e luminosidade por célula, nunca imagens do take no projeto.
export function mapa(d,w,h,alfa){
  const out=new Float32Array(24*32*3);
  for(let y=1;y<h;y+=2)for(let x=1;x<w;x+=2){
    const i=(y*w+x)*4,j=(Math.floor(y*32/h)*24+Math.floor(x*24/w))*3;
    const l=(d[i]*.213+d[i+1]*.715+d[i+2]*.072)/255;
    const borda=dist(d,i,d[i-4],d[i-3],d[i-2])+dist(d,i,d[i-w*4],d[i-w*4+1],d[i-w*4+2]);
    out[j]+=l;
    out[j+1]+=Math.min(2,borda/90)+Math.max(0,l-.68)*3+(alfa?alfa[i+3]/255:0);
    out[j+2]++;
  }
  return out;
}
export function eixo(cena,amostras,largura,faixa,integrar=false){
  if(!amostras.length||cena.box||cena.atras||largura>.59)return cena;
  const f=faixa(cena.y,.17),larg=Math.min(cena.larg,largura+.025);
  const ini=f.esq+.015+larg/2,fim=f.dir-.015-larg/2;
  let melhor=Infinity,opcao=cena;
  for(const x of [limitar(.5,ini,fim),ini,fim]){
    let nota=0,tom=0;
    for(const q of amostras){
      let peso=0,cor=0,n=0;
      for(let y=Math.floor((cena.y-.047)*32);y<Math.ceil((cena.y+.047)*32);y++)
        for(let k=Math.floor((x-largura/2)*24);k<Math.ceil((x+largura/2)*24);k++){
          const j=(y*24+k)*3;
          cor+=q.mapa[j];peso+=q.mapa[j+1];n+=q.mapa[j+2];
        }
      nota+=peso/Math.max(n,1);tom+=cor/Math.max(n,1);
    }
    nota=nota/amostras.length+Math.abs(x-.5)*.24;
    if(nota<melhor){
      melhor=nota;
      // Se a faixa livre é lateral, manter a margem externa e liberar o eixo da ação.
      const sobFeixe=Math.abs(x-.5)>.14&&cena.y<.35&&larg<(integrar ? .53 : .4);
      let util=sobFeixe?larg*.85:larg;
      if(integrar&&sobFeixe){
        // Uma expansão tardia pode sumir na média. Examinar a pior amostra de
        // cada coluna desde a margem livre, sem perseguir o reflexo a cada quadro.
        const esq=x<.5,borda=x+(esq?-1:1)*larg/2;
        for(let k=0;k<12;k++){
          const distancia=k/24-(esq?borda:1-borda);
          if(distancia<.21||distancia>util+.025)continue;
          if(amostras.some(q=>{
            let energia=0,n=0;
            for(let y=Math.floor((cena.y-.05)*32);y<Math.ceil((cena.y+.05)*32);y++){
              const j=(y*24+(esq?k:23-k))*3;
              energia+=q.mapa[j+1];n+=q.mapa[j+2];
            }
            return energia>.42*Math.max(1,n);
          })){util=Math.max(.21,distancia-.018);break}
        }
      }
      opcao={...cena,x:x+Math.sign(x-.5)*(larg-util)/2,
        larg:x===.5?cena.larg:util,claro:tom/amostras.length>.69};
    }
  }
  return opcao;
}

// Uma pista de movimento pertence ao plano do objeto. Rejeitar saltos de identidade.
const meio=b=>(b[0]+b[2])/2;
function vizinhos(a,b){
  return Math.abs(meio(b)-meio(a))<.14 && Math.abs(b[1]-a[1])<.095 &&
    Math.abs(b[3]-a[3])<.095 && Math.abs((b[2]-b[0])-(a[2]-a[0]))<.12;
}
export function trajeto(amostras){
  const caminho=[];
  for(const q of amostras){
    if(!q.obj||caminho.length&&!vizinhos(caminho.at(-1),q.obj))break;
    caminho.push(q.obj);
  }
  if(caminho.length<3||caminho.length<amostras.length*.72)return null;
  return caminho.map((b,i)=>b.map((v,k)=>
    !i||i===caminho.length-1?v:(caminho[i-1][k]+2*v+caminho[i+1][k])/4));
}
export function caixaNoInstante(dados,fase){
  const a=dados.trilha;
  if(!a?.length)return dados.box;
  const t=limitar(fase*(dados.amostras||a.length)-.5,0,a.length-1),i=Math.floor(t);
  return a[i].map((v,k)=>v+(a[Math.min(i+1,a.length-1)][k]-v)*(t-i));
}
export function deslocamento(dados,fase,progresso,x,largura){
  if(!dados.trilha||progresso>=1)return 0;
  const delta=meio(caixaNoInstante(dados,fase))-meio(dados.box);
  // Acompanhar só durante a entrada. A palavra se desprende e repousa.
  const u=limitar((progresso-.48)/.52,0,1);
  const folga=Math.max(0,Math.min(x-.097,.812-x)-largura/2);
  return limitar(delta,-Math.min(.105,folga),Math.min(.105,folga))*(1-u*u*(3-2*u));
}

// Localizar o acento visual sem áudio. Os limites são dados pelo texto e pelo corte.
// A falta de um pico confiável preserva o enquadramento temporal de partida.
export function instante(dados,d,base,esq,dir,efeito,entrada){
  if(dados.length<4||dir-esq<.08||d/dados.length>.55)return base;
  const sinais=dados.map((a,i)=>{
    if(i===0)return 0;
    const b=dados[i-1],delta=(a.lum||0)-(b.lum||0);
    const luz=efeito==='corpoSombra'?Math.max(0,-delta):
      ['lampada','corpoFeixe'].includes(efeito)?Math.max(0,delta):Math.abs(delta)*.42;
    const movimento=a.obj&&b.obj&&vizinhos(a.obj,b.obj)?Math.abs(meio(a.obj)-meio(b.obj))+Math.abs(a.obj[1]-b.obj[1]):0;
    const superficie=Number.isFinite(a.superficie)&&Number.isFinite(b.superficie)?Math.abs(a.superficie-b.superficie):0;
    // Um flash, corte interno ou tremor de quadro inteiro não é uma abertura.
    if(Math.abs(delta)>.33||(a.agitacao||0)>.76)return 0;
    const iluminacao=['lampada','corpoFeixe','corpoSombra'].includes(efeito);
    if(iluminacao)return Math.min(.24,luz)*1.6+Math.min(.12,movimento)*.10;
    return Math.min(.24,luz)+Math.min(.12,movimento)+Math.min(.08,superficie)*.65+
      Math.min(.2,Math.max(0,(a.agitacao||0)-(b.agitacao||0)))*.21;
  });
  const mediana=[...sinais].sort((a,b)=>a-b)[Math.floor(sinais.length*.5)];
  let melhor=base,nota=Math.max(.024,mediana*1.35);
  for(let i=1;i<dados.length;i++){
    const alvo=i*d/dados.length-entrada*.58;
    const pos=limitar(alvo,esq,dir);
    if(Math.abs(pos-alvo)>.15)continue;
    const v=sinais[i]-.02*Math.abs(pos-base)/Math.max(.2,dir-esq)-Math.abs(pos-alvo)*.18;
    if(v>nota){nota=v;melhor=pos}
  }
  return melhor;
}

// Um trecho automático pode ser reaberto até o limite do original. Se o usuário
// já mudou uma borda, velocidade ou ordem, passam a valer as escolhas dele.
export function fontes(planos,registro){
  if(!registro||registro.length!==planos.length||planos.some(({c,ov},i)=>{
    const r=registro[i];
    return ov||c.id!==r.id||c.media!==r.media||c.ini!==r.de||c.fim!==r.ate||c.vel!==r.vel;
  }))return null;
  let t=0;
  return planos.map((p,i)=>{
    const {ini,fim}=registro[i],d=(fim-ini)/p.c.vel;
    const original={...p,ini:t,d,c:{...p.c,ini,fim}};t+=d;
    return original;
  });
}

// O tórax é o plano de repouso. Os pulsos e as juntas dos dedos delimitam o
// primeiro plano. Armazenamos só as posições usadas, sem imagens ou rosto.
const suave=x=>{x=limitar(x,0,1);return x*x*(3-2*x)};
const interp=(a,b,u)=>a+(b-a)*u;
const mediana=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
export function lerGesto(p){
  if(!p?.[11]||!p[12]||!p[15]||!p[16])return null;
  const ombro=Math.abs(p[11].x-p[12].x),altura=(p[11].y+p[12].y)*.5;
  if(ombro<.19||ombro>.88||altura<.17||altura>.62)return null;
  const maos=[0,1].map(i=>{
    const pulso=p[15+i],ponta=p[19+i]||p[17+i]||p[21+i];
    if(!ponta||[pulso,ponta].some(v=>v.x<.025||v.x>.975||v.y<altura-.045||v.y>.795))return null;
    return [pulso.x,pulso.y,ponta.x,ponta.y];
  });
  if(maos.some(m=>!m))return null;
  maos.sort((a,b)=>a[0]-b[0]);
  const [a,b]=maos;
  if(b[0]-a[0]<.16||Math.abs(a[3]-b[3])>.115)return null;
  const x=(a[2]+b[2])/2,y=(a[3]+b[3])/2;
  if(Math.abs(x-(p[11].x+p[12].x)*.5)>ombro*.45||y<altura+.048)return null;
  return {x,y,vao:b[2]-a[2],maos,altura};
}
export function abertura(dados,d,esq,dir,entrada){
  if(dados.length<4||d/dados.length>.31)return null;
  let melhor=null,nota=0;
  for(let i=1;i<dados.length-1;i++){
    const a=dados[i-1].gesto,b=dados[i].gesto,c=dados[i+1].gesto;
    if(!a||!b||!c||c.vao<.245||Math.abs(a.x-c.x)>.135)continue;
    const t=(i+.5)*d/dados.length-entrada*.55;
    const ganho=c.vao-a.vao;
    if(ganho<.078||b.vao<a.vao-.025||t<esq-.10||t>dir+.10)continue;
    const valor=ganho+Math.min(.5,c.vao)*.33;
    if(valor>nota){nota=valor;melhor=limitar(t,esq,dir)}
  }
  return melhor;
}
export function entreMaos(lista,largura,duas){
  const quadros=lista.map(q=>q.gesto);
  const validos=quadros.filter(Boolean);
  if(validos.length<Math.max(3,quadros.length*.62)||!quadros.slice(0,2).some(Boolean))return null;
  const abertos=validos.filter(g=>g.vao>.23);
  if(abertos.length<Math.max(2,quadros.length*.32)||largura>.62)return null;
  const x=mediana(abertos.map(g=>g.x)),maior=mediana(abertos.map(g=>g.vao));
  if(Math.max(...validos.map(g=>Math.abs(x-g.x)))>.145)return null;
  const larguraUtil=Math.min(.54,maior+.076,2*Math.min(x-.102,.805-x));
  if(larguraUtil<.22||larguraUtil<largura*.69)return null;
  const y=mediana(abertos.map(g=>g.y))-(duas?.096:.069);
  if(y<.254||y>.68||y<mediana(validos.map(g=>g.altura))+.032)return null;
  if(lista.some(q=>q.pose?.some(p=>p&&Math.abs(p.y-y)<.105&&Math.abs(p.x-x)<larguraUtil/2+.04)))return null;
  const trilha=quadros.map(g=>g?g.maos.flat().map(q=>Math.round(q*10000)/10000):null);
  return {x,y,larg:larguraUtil,dir:1,maos:trilha,claro:false,atras:false};
}
export function maosEm(maos,fase){
  if(!maos?.length)return null;
  const u=limitar(fase*maos.length-.5,0,maos.length-1),i=Math.floor(u);
  const a=maos[i],b=maos[Math.ceil(u)];
  if(!a||!b)return u-i<.5?a:b;
  return a.map((q,k)=>interp(q,b[k],u-i));
}
// A cor só é avaliada perto dos pulsos. A máscara segue a imagem do próprio quadro.
export function recorteMaos(pixels,w,h,pontos){
  for(let i=0;i<w*h;i++){
    const j=4*i,x=(i%w+.5)/w,y=((i/w|0)+.5)/h;
    let peso=0;
    for(let k=0;k<pontos.length;k+=4){
      const u=x-pontos[k],v=(y-pontos[k+1])*h/w;
      const dx=pontos[k+2]-pontos[k],dy=(pontos[k+3]-pontos[k+1])*h/w;
      const p=limitar((u*dx+v*dy)/(dx*dx+dy*dy+.00001),-.16,1.43);
      peso=Math.max(peso,1-suave((Math.hypot(u-p*dx,v-p*dy)-.049)/.047));
    }
    const r=pixels[j],g=pixels[j+1],b=pixels[j+2];
    const pele=suave((r-b-6)/18)*suave((r-g-2)/12)*suave((r-31)/34);
    pixels[j+3]=Math.round(255*peso*pele);
  }
}
// A ligação usa duas margens do corte. Mantém a leitura de cada frase em seu take.
export function ligarCortes(textos,planos){
  for(let i=1;i<textos.length;i++){
    const a=textos[i-1],b=textos[i],ra=a.roteiro,rb=b.roteiro;
    const k=ra.take;
    if(rb.take!==k+1||!planos[k+1]||planos[k].ov||b.de-a.ate>.39||b.de<a.ate-.001)continue;
    const corte=planos[k+1].ini;
    if(a.ate>corte+.001||b.de<corte-.001)continue;
    if(![ra,rb].some(r=>r.maos||r.trilha||r.superficie||r.box))continue;
    const ancora=(t,fase)=>{
      const r=t.roteiro,mao=maosEm(r.maos,fase),cx=caixaNoInstante(r,fase);
      const altura=fase?r.superficie?.at(-1):r.superficie?.[0];
      if(mao)return centroMao(mao);
      if(cx)return [meio(cx),cx[r.dir===1?1:3]];
      return [t.x,altura??t.y];
    };
    const de=ancora(a,1),para=ancora(b,0);
    if(rb.superficie)para[0]=de[0];
    else if(ra.superficie)de[0]=para[0];
    if(Math.abs(de[1]-para[1])>.205||Math.abs(de[0]-para[0])>.36)continue;
    const x=limitar((de[0]+para[0])/2,.097+.285*Math.max(a.larg,b.larg),.812-.285*Math.max(a.larg,b.larg));
    const y=limitar((de[1]+para[1])/2,.22,.73);
    if([a,b].some(t=>Math.abs(t.x-x)>(t.roteiro.estreito&&t.roteiro.superficie?.length ? .31 : .25)||Math.abs(t.y-y)>.32||t.roteiro.rostos?.some(([fx,fy])=>
        Math.abs(x-fx)<.21&&Math.abs(y-fy)<.087)))continue;
    const ponto=[x,y],fim=a.ate,inicio=b.de;
    // Preencher somente o intervalo que já era livre, sem cortar uma palavra.
    ra.chegada=ponto;rb.partida=ponto;ra.saida=.14+corte-fim;
    rb.entrada+=inicio-corte;a.ate=corte;b.de=corte;
  }
}
export function posicao(tx,t){
  const r=tx.roteiro,v=volume(tx,t),fase=v?.fase??limitar((t-tx.de)/Math.max(.05,tx.ate-tx.de),0,1);
  const abriu=suave((t-tx.de)/Math.max(.01,r.entrada||.3));
  const saiu=tx.saida==='sumir'?suave(1-(tx.ate-t)/(r.saida||.14)):0;
  const mao=maosEm(r.maos,fase);
  const origem=r.partida||(mao?centroMao(mao):null);
  const destino=r.chegada;
  const eixo=interp(interp(origem?.[0]??tx.x,tx.x,abriu),destino?.[0]??tx.x,saiu);
  const y=interp(interp(origem?.[1]??tx.y,tx.y,abriu),destino?.[1]??tx.y,saiu);
  const inicio=r.partida ? .54 : mao?.length===4 ? .52 : mao?limitar((mao[6]-mao[2])*2.3,.46,.85):1;
  const escala=interp(inicio,1,abriu)*(1-(destino?.46:0)*saiu);
  if(v){
    const h=linhas(tx.texto,r.estreito).length>1 ? .079 : .05;
    const yy=limitar(y+v.y,.145+h,.82-h);
    const dir=yy+h>=.54?.82:.91;
    const tam=Math.min(escala*v.escala,(dir-.09)/tx.larg);
    const margem=tx.larg*tam/2;
    return {x:limitar(eixo+v.x,.09+margem,dir-margem),y:yy,escala:tam,fase,abriu,saiu};
  }
  const m=tx.larg*escala/2;
  const x=(origem||destino)&&abriu-saiu<1?limitar(eixo,.09+m,(y+.065>=.54?.82:.91)-m):eixo;
  return {x,y,escala,fase,abriu,saiu};
}

// Ao escolher o segundo trecho, comparar sua primeira superfície com o fim
// do gesto anterior. Uma superfície contínua oferece a largura inteira.
export function buscarPassagem(anterior,busca,duracao,folga,sobra,d){
  const r=anterior?.roteiro;
  if(!r||!busca.length||sobra<.12)return null;
  const mao=maosEm(r.maos,1),caixa=caixaNoInstante(r,1);
  const fim=mao?centroMao(mao)[1]:caixa?caixa[r.dir===1?1:3]:r.superficie?.at(-1);
  if(!Number.isFinite(fim))return null;
  const passo=duracao/busca.length;
  if(passo>.51)return null;
  let melhor=null,menor=Infinity;
  for(let i=0;i<busca.length-1;i++){
    const a=busca[i],b=busca[i+1],t=(i+.5)*passo-folga;
    if(t<-.11||t>sobra||!Number.isFinite(a.superficie)||!Number.isFinite(b.superficie)||
      Math.abs(a.superficie-b.superficie)>.06||Math.abs(a.superficie-fim)>.19)continue;
    const trecho=busca.slice(i,i+Math.ceil(d/passo));
    const estaveis=trecho.filter(q=>Number.isFinite(q.superficie)&&q.superficie>=.238);
    if(estaveis.length<trecho.length*.75)continue;
    const custo=Math.abs(a.superficie-fim)+Math.abs(t-sobra*.3)*.032+
      (a.agitacao||0)*.14+(1-estaveis.length/trecho.length)*.2;
    if(custo<menor){menor=custo;melhor=limitar(t,0,sobra)}
  }
  return melhor;
}

// V4. Movimento relativo em duas camadas. O fundo é estimado por correspondência
// de pequenos cantos fora da pessoa e do objeto. Só guardamos o movimento.
export function movimentoFundo(a,b,w,h,mascara,box){
  if(!a||!b)return null;
  const pares=[],raio=5;
  for(let y=10;y<h-10;y+=17)for(let x=10;x<w-10;x+=15){
    const j=4*(y*w+x);
    if(mascara?.[j+3]>40||box&&x/w>box[0]-.045&&x/w<box[2]+.045&&y/h>box[1]-.03&&y/h<box[3]+.03)continue;
    // Desprezar planos lisos e bordas sem informação em um dos eixos.
    if(Math.abs(b[j+9]-b[j-7])<10||Math.abs(b[j+8*w+1]-b[j-8*w+1])<10)continue;
    let melhor=Infinity,segundo=Infinity,u=0,v=0;
    for(let dv=-raio;dv<=raio;dv++)for(let du=-raio;du<=raio;du++){
      const dif=4*(dv*w+du);let erro=0;
      for(let i=-2;i<=2&&erro<segundo;i++){
        let k=j+4*(i*w-2)+1;
        for(let l=0;l<5;l++,k+=4)erro+=Math.abs(b[k]-a[k-dif]);
      }
      if(erro<melhor){segundo=melhor;melhor=erro;u=du;v=dv}
      else if(erro<segundo)segundo=erro;
    }
    if(melhor<330&&segundo>melhor*1.22+12)pares.push([u,v,x,y]);
  }
  if(pares.length<5)return null;
  const u=mediana(pares.map(p=>p[0])),v=mediana(pares.map(p=>p[1]));
  const bons=pares.filter(p=>Math.hypot(p[0]-u,p[1]-v)<1.6);
  if(bons.length<Math.max(5,pares.length*.64))return null;
  const dispersao=k=>Math.max(...bons.map(p=>p[k]))-Math.min(...bons.map(p=>p[k]));
  if(dispersao(2)<w*.3||dispersao(3)<h*.23)return null;
  return [u/w,v/h];
}

// Relógio da captura, independente do prolongamento feito ao ligar dois takes.
export function fasePlano(tx,t){
  const p=tx.roteiro.plano;
  if(!p)return limitar((t-tx.de)/Math.max(.05,tx.ate-tx.de),0,1);
  return limitar((t-tx.de+p.offset)/p.d,0,1);
}
function amostraPlano(lista,fase){
  const n=lista.length,u=limitar(fase*n-.5,0,n-1),i=Math.floor(u);
  // Interpolação cúbica com tangentes limitadas. Evita frear em cada amostra.
  const t=u-i;
  const tangente=(a,b)=>a*b>0?2*a*b/(a+b):0;
  return lista[i].map((a,k)=>{
    const b=lista[Math.min(i+1,n-1)][k],delta=b-a;
    const m=tangente(a-lista[Math.max(0,i-1)][k],delta);
    const f=tangente(delta,lista[Math.min(i+2,n-1)][k]-b);
    return a+delta*suave(t)+t*(1-t)*((1-t)*m-t*f);
  });
}
export function prepararPlano(tx,amostras,offset,d){
  const r=tx.roteiro,n=amostras.length;
  if(!r.direcao||n<3||d/n>.36||!r.automatico)return;
  const maos=r.maos&&r.maos.filter(Boolean).length>=n*.75;
  const obj=r.trilha?.length===n,superficie=r.superficie?.filter(Number.isFinite).length>=n*.8;
  const camera=amostras.filter(q=>q.fundo).length>=(n-1)*.68;
  if(!(maos||obj||superficie||camera))return;
  const area=b=>Math.sqrt((b[2]-b[0])*(b[3]-b[1]));
  const ref=obj?mediana(r.trilha.map(area)):1;
  const altura=superficie?mediana(r.superficie.filter(Number.isFinite)):0;
  let x=0,y=0;
  const gestos=maos?r.maos.filter(Boolean).map(centroMao):[];
  const centro=maos?[0,1].map(k=>mediana(gestos.map(g=>g[k]))):null;
  const bruto=amostras.map((q,i)=>{
    if(camera&&i&&q.fundo){x+=q.fundo[0];y+=q.fundo[1]}
    const box=obj?r.trilha[i]:null;
    const z=box?limitar(area(box)/ref-1,-.3,.3):0;
    if(maos){
      const m=r.maos[i]?centroMao(r.maos[i]):centro;
      return [x,y,(m[0]-centro[0])*.64,(m[1]-centro[1])*.8,0];
    }
    const dx=box?meio(box)-meio(r.box):0;
    const dy=box?(box[1]+box[3]-r.box[1]-r.box[3])/2:superficie?(r.superficie[i]??altura)-altura:0;
    return [x,y,dx,dy,z];
  });
  const refF=bruto[Math.floor(n/2)];
  const pista=bruto.map((p,i)=>p.map((v,k)=>{
    const suave=(2*v+(bruto[i-1]?.[k]??v)+(bruto[i+1]?.[k]??v))*.25;
    return Math.round((suave-(k<2?refF[k]:0))*10000)/10000;
  }));
  if(!(maos||obj||superficie)&&!pista.some(p=>Math.abs(p[0])+Math.abs(p[1])>.01))return;
  const leitura=ritmo(tx.texto).leitura;
  const inicio=tx.de+r.entrada,fim=tx.ate-(r.saida||.14);
  const folga=Math.max(0,fim-inicio-leitura);
  // Reservar um intervalo ininterrupto. Se houver uma passagem inevitável,
  // antecipar ou atrasar a janela para longe dela sem cortar a frase.
  const meiaAltura=(linhas(tx.texto,r.estreito).length===2 ? .88 : .55)*tx.tam/1920+.012;
  // Conservar a posição aprovada se a deriva aproximaria as letras de um rosto.
  if(r.rostos?.some(([fx,fy])=>Math.abs(tx.y-fy)<meiaAltura+.096&&Math.abs(tx.x-fx)<tx.larg/2+.099)){
    for(const a of pista)a.fill(0);
  }
  const risco=amostras.map((q,i)=>{
    const m=maos?r.maos[i]:null,box=obj?r.trilha[i]:null;
    if(m)return (m.length===4?[0]:[0,4]).some(k=>Math.min(m[k+1],m[k+3])<tx.y+meiaAltura+.049&&
      Math.max(m[k+1],m[k+3])>tx.y-meiaAltura-.049&&
      Math.min(m[k],m[k+2])<tx.x+tx.larg/2+.08&&Math.max(m[k],m[k+2])>tx.x-tx.larg/2-.08);
    if(box)return box[0]<tx.x+tx.larg/2+.02&&box[2]>tx.x-tx.larg/2-.02&&
      box[1]<tx.y+meiaAltura&&box[3]>tx.y-meiaAltura;
    return superficie&&q.superficie!=null&&q.superficie<tx.y+meiaAltura;
  });
  let melhor=0,custo=Infinity;
  for(let i=0;i<=8;i++){
    const t=inicio-tx.de+folga*i/8;
    const valor=risco.filter((v,j)=>v&&j*d/n-offset<t+leitura&&(j+1)*d/n-offset>t).length+.01*Math.abs(i-4);
    if(valor<custo){melhor=t;custo=valor}
  }
  r.plano={pista,offset,d,de:melhor,ate:melhor+leitura,recorte:!!(maos||obj||superficie),maos:!!maos};
  tx.profundidade=1;
}
export function volume(tx,t){
  const r=tx.roteiro,p=r.plano,forca=limitar(tx.profundidade??1,0,1);
  if(!p||!forca)return null;
  const fase=fasePlano(tx,t),dt=t-tx.de;
  const [fx,fy,dx,dy,z]=amostraPlano(p.pista,fase);
  const abertura=suave(dt/r.entrada),saida=suave((tx.ate-t)/(r.saida||.14));
  const emCena=abertura*saida;
  const dist=Math.max(p.de-dt,dt-p.ate,0);
  const passagem=suave(dist/.115);
  const ganho=forca*emCena;
  // Movimento do fundo e fração do movimento diferencial do primeiro plano.
  // O repouso tem paralaxe limitada. Na passagem a palavra está mais distante.
  return {fase,passagem,recorte:p.recorte,
    x:limitar(fx*.62+(dx-fx)*.16,-.048,.048)*ganho,
    y:limitar(fy*.60+(dy-fy)*.16,-.024,.024)*ganho,
    escala:1+forca*(z*.14*emCena-.085*(1-emCena)),
    distancia:limitar(.54+z*.82+.31*(1-emCena),.24,1)};
}

// Um gesto conduzido por uma única mão requer continuidade do mesmo braço.
// Não alternar entre direita e esquerda quando as duas mãos se cruzam.
export function lerMaoAtiva(p){
  const a=p?.[11],b=p?.[12];
  if(!a||!b||Math.abs(a.x-b.x)<.19)return null;
  const ombro=(a.y+b.y)/2;
  return [0,1].map(i=>{
    const u=p[15+i],v=p[19+i]||p[17+i];
    if(!u||!v||v.y<ombro+.065||v.y>.71||v.x<.065||v.x>.935||
       Math.hypot(u.x-v.x,(u.y-v.y)*1.78)>.28)return null;
    return [u.x,u.y,v.x,v.y];
  });
}
export function maoAtiva(lista,largura){
  if(largura>.62||lista.length<5)return null;
  for(const i of [0,1]){
    const trilha=lista.map(a=>a.ativa?.[i]||null);
    const ativos=trilha.filter(Boolean);
    if(!trilha[0]||!trilha[1]||ativos.length<lista.length*.8)continue;
    const isolada=lista.filter((a,j)=>trilha[j]&&(!a.ativa[1-i]||a.ativa[1-i][3]>trilha[j][3]+.135));
    if(isolada.length<lista.length*.56)continue;
    const saltos=ativos.slice(1).map((q,k)=>Math.hypot(q[2]-ativos[k][2],1.78*(q[3]-ativos[k][3])));
    if(Math.max(...saltos)>.235||Math.max(...saltos)<.025)continue;
    const x=limitar(.5+(mediana(ativos.map(a=>a[2]))-.5)*.25,.385,.565);
    const y=mediana(ativos.map(a=>a[3]))-.077;
    const larg=Math.min(.58,2*Math.min(x-.105,.805-x));
    if(y<.31||y>.64||larg<largura*.76)continue;
    if(lista.some(q=>q.pose?.some(p=>p&&Math.abs(p.y-y)<.112&&Math.abs(p.x-x)<larg/2+.05)))continue;
    // Interpolar uma ausência isolada. Uma sequência ausente não inventa gesto.
    for(let j=1;j<trilha.length-1;j++)if(!trilha[j]&&trilha[j-1]&&trilha[j+1])
      trilha[j]=trilha[j-1].map((v,k)=>(v+trilha[j+1][k])/2);
    return {x,y,larg,dir:1,claro:false,atras:false,maos:trilha.map(a=>a?.map(v=>Math.round(v*1e4)/1e4)??null)};
  }
  return null;
}
function centroMao(m){
  return m.length===4?[m[2],m[3]]:[(m[2]+m[6])*.5,(m[3]+m[7])*.5];
}
