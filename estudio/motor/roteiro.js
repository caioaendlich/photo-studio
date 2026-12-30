import * as BR from '../../video-roteiro.js';
import { tela } from './cena.js';
import { P, layout, ls, durC, clamp, W, novoId, st } from './estado.js';
import { limparTermo, ideiaStory, termosStory, analisarClipe, ALTURAS_STORY, faixaInstagram } from './palavras.js';
import { parar, irPara } from './som.js';
import { fonteCss } from './texto.js';
import { seg, segmentador, detectorRosto } from './recorte.js';
import { progresso, commit, atualizarTudo, status, aviso } from './ganchos.js';

// Story escrito. Não cria palavras de legenda nem depende do áudio do take.
const contornoBR=document.createElement('canvas');
contornoBR.width=180;
contornoBR.height=320;
const pincelBR=contornoBR.getContext('2d',{willReadFrequently:true});
function mascaraBroll(dados,fase){
  const {superficie}=dados,box=BR.caixaNoInstante(dados,fase);
  const {width:w,height:h}=contornoBR;
  pincelBR.drawImage(tela,0,0,w,h);
  const frame=pincelBR.getImageData(0,0,w,h);
  if(dados.maos){
    const pontos=BR.maosEm(dados.maos,fase);
    if(!pontos)return null;
    BR.recorteMaos(frame.data,w,h,pontos);
    pincelBR.putImageData(frame,0,0);return contornoBR;
  }
  if(superficie){
    const prevista=superficie[Math.floor(fase*superficie.length)]??superficie.find(Number.isFinite);
    const borda=BR.superficie(frame.data,w,h,null,prevista);
    if(!borda)return null;
    pincelBR.clearRect(0,0,w,h);pincelBR.beginPath();pincelBR.moveTo(0,h);
    borda.perfil.forEach((y,x)=>pincelBR.lineTo(x,y));
    pincelBR.lineTo(w,h);pincelBR.closePath();pincelBR.fill();
    return contornoBR;
  }
  const objeto=BR.objeto(frame.data,w,h,null,box);
  if(!objeto)return null;
  frame.data.fill(0);
  for(const i of objeto.indices)frame.data[i*4+3]=255;
  pincelBR.putImageData(frame,0,0);
  return contornoBR;
}
function fontesRoteiro(){
  if(P.textos.some(t=>!t.roteiro)||P.camadas.length||P.palavras.length||P.musica)return null;
  const planos=layout();
  if(P.brollTexto?.novo&&!planos.some(p=>p.ov))return planos;
  return BR.fontes(planos,P.brollTexto?.fontes);
}
function planoRoteiro(texto,ajustarCortes){
  const fontes=fontesRoteiro(),ajustar=!!fontes&&ajustarCortes,planos=ajustar?fontes:layout();
  const {plano,resumo,aviso}=BR.planejar(texto.trim(),planos,ajustar),fim=planos.at(-1);
  const cabeNosOriginais=!plano&&aviso&&fontes&&!ajustar&&fontes.some((p,i)=>p.d>planos[i].d+.05)&&!!BR.planejar(texto,fontes,true).plano;
  return {resumo:resumo||(fim.ini+fim.d).toFixed(1).replace('.',',')+' s de vídeo · '+[...texto.trim()].length+' de 600 letras',
    aviso:aviso+(cabeNosOriginais?' Este texto cabe se os cortes se ajustarem a ele.':''),podeAjustar:!!fontes,plano:plano?{texto:texto.trim(),ajustar,...plano}:null};
}
function intencaoBR(texto){
  const palavras=texto.split(/\s+/).map(limparTermo);
  let foco=0,efeito='neutro',nota=-1;
  for(let i=0;i<palavras.length;i++)for(let n=1;n<=Math.min(3,palavras.length-i);n++){
    const termo=palavras.slice(i,i+n).join(' '),acao=ideiaStory(termo);
    const valor=(acao!=='neutro'?14:0)+(termosStory.get(termo)||0)+n*.01;
    if(valor>nota&&(acao!=='neutro'||termosStory.has(termo))){
      nota=valor;foco=i;efeito=acao;
    }
  }
  return {foco,efeito};
}
async function montarRoteiro({texto,ajustarCortes,mudo,direcao=true}){
  if(st.montando||st.ouvindo)return;
  const {plano}=planoRoteiro(texto,ajustarCortes);if(!plano)return;
  const original=P;
  st.cancelar=false;st.montando=true;parar();
  const textos=[],cortes=[],pistas=[];
  const corpo=direcao&&ls('ms-video-sem-recorte')!=='1'?{}:null;
  try{
    progresso('Texto na cena','Lendo luz e profundidade…',.04);
    await Promise.all([document.fonts.load(fonteCss(7,64)),document.fonts.load(fonteCss(1,118))]).catch(()=>{});
    const recorte=ls('ms-video-sem-recorte')!=='1'&&!!(seg||await segmentador());
    if(recorte&&!st.cancelar)await detectorRosto();
    for(const [k,{c,d,ini}] of plano.planos.entries()){
      if(st.cancelar||original!==P)return;
      const entradas=plano.eventos.filter(e=>e.k===k);
      const sobra=Math.max(0,durC(c)-d);
      let deslocamento=sobra*.3;
      progresso('Texto na cena','Luz e movimento · take '+(k+1)+' de '+plano.planos.length,.1+.85*k/plano.planos.length);
      if(entradas.length&&plano.ajustar&&sobra>.3&&durC(c)<=12){
        const busca=await analisarClipe(c,false,corpo,'busca');
        if(st.cancelar||original!==P)return;
        const e=entradas[0],folga=e.de-ini;
        const momento=BR.abertura(busca,durC(c),folga,folga+sobra,e.entrada)??BR.instante(busca,durC(c),deslocamento+folga,folga,folga+sobra,intencaoBR(e.texto).efeito,e.entrada);
        const anterior=textos.at(-1);
        const trechoLigado=direcao&&anterior?.roteiro.take===k-1&&e.de-anterior.ate<=.39?
          BR.buscarPassagem(anterior,busca,durC(c),folga,sobra,d):null;
        deslocamento=trechoLigado??clamp(momento-folga,0,sobra);
      }
      const inicio=c.ini+deslocamento*c.vel;
      const corte=sobra<.00001?{ini:c.ini,fim:c.fim}:{ini:inicio,fim:Math.min(c.fim,inicio+d*c.vel)};
      if(mudo)corte.vol=0;
      cortes.push(corte);
      if(!entradas.length)continue;
      const dados=await analisarClipe({...c,...corte},recorte,corpo,true);
      if(st.cancelar||original!==P)return;
      if(!dados.length)throw Error('Não consegui ler o take '+(k+1)+'. Confira a mídia no editor.');
      for(const e of entradas){
        const {texto,entrada}=e,intencao=intencaoBR(texto);
        const dur=e.ate-e.de;
        let de=e.de;
        // Se o corte é fixo e há silêncio, deslocar o bloco inteiro, preservando a leitura.
        if(entradas.length===1&&d-dur>.35){
          const inicio=ini+(plano.planos[k-1]?.ov||0)/2;
          const fim=ini+d-(plano.planos[k].ov||0)/2;
          const esq=Math.max(inicio,e.de-.8)-ini,dir=Math.min(fim-dur,e.de+.8)-ini;
          de=ini+(BR.abertura(dados,d,esq,dir,entrada)??BR.instante(dados,d,e.de-ini,esq,dir,intencao.efeito,entrada));
        }
        const ate=de+dur;
        const trecho=dados.filter((_,i)=>ini+i*d/dados.length<ate&&ini+(i+1)*d/dados.length>de);
        if(direcao){
          const passo=d/dados.length,origem=ini+dados.indexOf(trecho[0])*passo;
          pistas.push({origem,d:trecho.length*passo,amostras:trecho.map(({fundo,superficie})=>({fundo,superficie}))});
        }
        const cena=BR.palco(trecho,ALTURAS_STORY,.70,faixaInstagram);
        const tam=cena.compacto?91:118;
        const larg=Math.max(...BR.linhas(texto).map((ws,j,linhas)=>{
          const fina=linhas.length>1&&!j;
          pincelBR.font=fonteCss(fina?7:1,tam*(fina?.55:1));
          return pincelBR.measureText(ws.join(' ')).width/W;
        }));
        const g=BR.entreMaos(trecho,larg,BR.linhas(texto).length>1)||(direcao&&BR.maoAtiva(trecho,larg))||BR.eixo(cena,trecho,larg,faixaInstagram,direcao);
        const estreito=direcao&&!g.maos&&g.larg<larg*.74&&g.y>.235&&texto.trim().split(/\s+/).length===2;
        const rostos=trecho.flatMap(q=>q.pose||[]).filter(Boolean).map(p=>[p.x,p.y]);
        const pessoa=!!g.maos||!!rostos.length||trecho.some(q=>q[.45]?.pessoa>.22&&q[.28]?.pessoa>.12);
        const protecao=rostos.length?Math.min(.9,.03+Math.max(...rostos.map(q=>q[1]))):pessoa?.38:0;
        textos.push({id:novoId('t'),texto,de,ate,manual:true,fonte:1,tam,larg:g.larg,x:g.x,y:g.y,
          cor:g.claro?'#151619':'#ffffff',cor2:'#000000',estilo:'suave',alinh:'center',rot:0,
          caixaAlta:false,atras:g.atras,sombraPlano:'fundo',anim:'cineBroll',saida:'sumir',
          roteiro:{...intencao,entrada,automatico:true,dir:g.dir,box:g.box,superficie:g.superficie,
            direcao,estreito,maos:g.maos,take:k,rostos,corpo:pessoa&&recorte,protecao,
            trilha:g.trilha,amostras:g.amostras}});
      }
    }
    if(st.cancelar||original!==P)return;
    if(direcao){
      BR.ligarCortes(textos,plano.planos);
      textos.forEach((tx,i)=>{
        const p=pistas[i];
        BR.prepararPlano(tx,p.amostras,tx.de-p.origem,p.d);
      });
    }
    const fontes=plano.ajustar?plano.planos.map(({c},i)=>({
      id:c.id,media:c.media,vel:c.vel,ini:c.ini,fim:c.fim,de:cortes[i].ini,ate:cortes[i].fim
    })):P.brollTexto?.fontes;
    P.clipes.forEach((c,k)=>Object.assign(c,cortes[k]));
    const atuais=layout();
    for(const tx of textos){
      const r=tx.roteiro,i=r.take;
      if(r.plano)r.plano.origem={i,valor:referenciaBR(tx,atuais[i])};
      delete r.rostos;delete r.take;
    }
    P.textos=P.textos.filter(t=>!t.roteiro).concat(textos);
    P.brollTexto={texto:plano.texto,fontes,direcao};
    st.sel=null;commit();atualizarTudo();irPara(textos[0].de+(textos[0].ate-textos[0].de)*.56);
    status('Texto na cena pronto. Toque nele para editar.');
  }catch(err){
    if(P===original)await aviso('O texto não entrou',err.message);
  }finally{
    corpo?.modelo?.close();st.montando=false;progresso();
  }
}

function referenciaBR(tx,l){
  if(!l)return null;
  const c=l.c;
  return JSON.stringify([c.id,c.media,c.ini,c.fim,c.vel,c.zoom,c.x,c.y,c.rot,c.modo,
    P.formato,Math.round(l.ini*1000),Math.round(tx.de*1000),Math.round(tx.ate*1000)]);
}
function soltarCena(tx){
  const r=tx?.roteiro;
  if(!r)return;
  if(r.plano){delete r.trilha;delete r.box;delete r.superficie;delete r.automatico;}
  delete r.maos;delete r.partida;delete r.chegada;delete r.plano;delete tx.profundidade;
}

export { contornoBR, pincelBR, mascaraBroll, fontesRoteiro, planoRoteiro, intencaoBR, montarRoteiro, referenciaBR, soltarCena };
