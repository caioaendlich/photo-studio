// Quais palavras merecem ir para a tela, em qualquer assunto.
// Até 31/12/2026 o app só destacava termos de uma lista clínica: num vídeo de fim de ano não achava nada (Caio, 03:20).
// Aqui a escolha vem da própria fala: palavra que carrega o sentido, dita com mais força ou mais devagar, número, nome, fim de
// frase. É hierarquia, não proibição: a palavra fraca só perde a vez.
const limpa = w => String(w).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
// As palavras de costura da fala: aparecem em qualquer assunto e sozinhas não dizem nada.
const COSTURA = new Set(('a o as os um uma uns umas e ou mas porem entao que se de do da dos das em no na nos nas num numa ao aos pelo pela pelos pelas por para pra pro com sem sob sobre ate entre desde contra como quando onde quem qual quais quanto quanta quantos quantas porque pois assim tambem ja ainda so somente apenas muito muita muitos muitas mais menos bem mal tao tanto tanta todo toda todos todas tudo nada algo alguem ninguem cada outro outra outros outras mesmo mesma mesmos mesmas proprio propria eu tu voce voces ele ela eles elas nos gente me te lhe meu minha meus minhas seu sua seus suas teu tua dele dela deles delas nosso nossa nossos nossas este esta estes estas esse essa esses essas aquele aquela aqueles aquelas isto isso aquilo deste desta destes destas desse dessa desses dessas disso disto neste nesta nesse nessa nisso daquele daquela aqui ali la ca ai agora hoje ontem amanha depois antes sempre nunca nao sim nem talvez logo cedo tarde dentro fora perto longe vez vezes tipo ne ta to tava ah oh oi ola ok olha olhem veja vejam vamos vamo bora ' +
  'ser sou es e somos sao era eram foi foram fui fosse seja sejam sera serao seria sendo sido estar estou esta estao estamos estava estavam esteve estive esteja estando estado ter tenho tem temos tinha tinham teve tive tenha tera teria tendo tido haver ha houve havia ir vou vai vamos vao ia iam indo ido va fazer faco faz fazem fazemos fez fiz fizeram fizemos feito feita feitos feitas fazendo faca poder posso pode podem podemos podia pude possa poderia querer quero quer querem queremos queria quis queira dizer digo diz dizem disse dito dizendo falar falo fala falam falou falei falando ver vejo ve veem viu vi visto vendo dar dou da dao deu dei dado dando ficar fico fica ficam ficou fiquei ficando saber sei sabe sabem soube deixar deixa deixo deixou deixar vir venho vem vim veio vindo passar passa passou achar acho acha achei chegar chega chegou colocar coloca coloquei botar bota pegar pega peguei tomar toma comecar comeca comecou continuar continua precisar preciso precisa precisam gostar gosto gosta adoro adorei conseguir consigo consegue consegui trazer trouxe levar leva levou usar uso usa usei usando mostrar mostra acontecer acontece acontecendo parecer parece ' +
  'repara repare reparem imagina imagine lembra lembre presta preste confere confira acompanha acompanhe segue comenta coisa coisas jeito parte lado lugar hora dia dias pessoa pessoas pessoal tempo exemplo caso forma maneira verdade fato questao pouco pouca poucos poucas primeiro primeira segundo segunda ultimo ultima ultimos ultimas novo nova novos novas grande grandes pequeno pequena melhor pior maior menor bom boa bons boas legal super demais claro certo certa realmente finalmente pouquinho bastante simplesmente basicamente exatamente justamente inclusive enfim aproveitar vira virou').split(' '));
// Adjetivo que cresce junto do nome: "último dia", "melhor versão".
const ABRE = new Set('ultimo ultima ultimos ultimas primeiro primeira primeiros primeiras novo nova novos novas melhor pior maior menor grande grandes proximo proxima segundo segunda terceiro terceira unico unica bom boa feliz'.split(' '));
const FORTES = new Set('incrivel incriveis maravilhoso maravilhosa maravilhosos maravilhosas segredo erro erros atencao cuidado resultado resultados diferenca mudou transformar medo sonho sonhos gratidao obrigado obrigada parabens ferias festa familia amor vida ano saude confianca natural naturalidade beleza rosto pele tecnica metodo ciencia seguranca dinheiro gratis exclusivo proibido urgente impressionante absurdo perfeito perfeita'.split(' '));
// Expressões que valem inteiras: a palavra sozinha é comum, a expressão é o assunto.
const EXPR = new Set('ultimo dia|primeiro dia|ano novo|feliz ano novo|fim de ano|final de ano|feliz natal|boas festas|boa noticia|muito obrigado|muito obrigada|primeira vez|ultima vez|antes e depois|dia a dia|passo a passo|sem dor|sem corte|sem cirurgia|sem filtro|de verdade|meu sonho|minha familia|minha mae|meu pai|novo comeco|nova fase|nova clinica|novo consultorio|ultima chance|poucas vagas|vagas abertas|agenda aberta|bom dia|boa noite|vida real'.split('|'));
const verboComum = k => /(ndo|aram|eram|iram|avam|iamos|amos|emos|imos|ou|ei)$/.test(k) || /[aei]r$/.test(k);

// força de cada palavra no som, comparada com as vizinhas: quanto acima do volume da fala e quanto mais devagar foi dita
export function forcaNoSom(ws, energia) {
  const E = ws.map(w => energia ? energia(w) : 0), D = ws.map(w => (w.ate - w.de) / Math.max(2, limpa(w.w).length)), media = (a, i, r) => { let s = 0, n = 0; for (let k = Math.max(0, i - r); k <= Math.min(a.length - 1, i + r); k++) if (k !== i && a[k] > 0) { s += a[k]; n++; } return n ? s / n : 0; };
  return ws.map((w, i) => { const e = E[i] > 0 ? 20 * Math.log10(E[i] / (media(E, i, 8) || E[i])) : 0, d = Math.log2(D[i] / (media(D, i, 8) || D[i]) || 1); return Math.max(-1.5, Math.min(3, e / 3)) + Math.max(-1, Math.min(1.5, d)); });
}

// planos: takes na linha do tempo [{ ini, fim }]. Devolve candidatos do mais forte ao mais fraco.
export function candidatosGerais(ws, planos, { energia = null, duvida = () => false } = {}) {
  const som = forcaNoSom(ws, energia), K = ws.map(w => limpa(w.w)), vezes = new Map(), out = []; for (const k of K) if (k.length > 4) vezes.set(k, (vezes.get(k) || 0) + 1);
  for (const { c, ini, d, fim } of planos) {
    const I = ws.map((w, i) => i).filter(i => ws[i].de >= ini && ws[i].de < fim); let nega = false;
    for (let a = 0, b; a < I.length; a = b) {
      b = a + 1; while (b < I.length && !/[.!?…;]["”»)]*$/.test(ws[I[b - 1]].w) && ws[I[b]].de - ws[I[b - 1]].ate <= .6) b++; const F = I.slice(a, b), fimF = ws[I[b]]?.de ?? fim; nega = false;
      F.forEach((i, p) => {
        for (const n of [4, 3, 2]) { const g = F.slice(p, p + n); if (g.length < n || !EXPR.has(g.map(x => K[x]).join(' ')) || g.slice(0, -1).some(x => /[,.:;!?]$/.test(ws[x].w))) continue;
          const u = ws[g[n - 1]], texto = g.map(x => ws[x].w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%°]+$/gu, '')).join(' '), de = Math.max(ini, ws[i].de - .08); out.push({ c, ini, d, de, ate: Math.max(Math.min(fimF, Math.max(u.ate + .55, de + 1.5 + texto.length * .03)), Math.min(fim, de + 1.2)), texto, termo: g.map(x => K[x]).join(' '), valor: 7 + Math.max(...g.map(x => som[x])) + n * .3 }); break; }
        const k = K[i], w = ws[i], cru = w.w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%°]+$/gu, ''); if (p && /[,:]$/.test(ws[F[p - 1]].w)) nega = false; if (/^(nao|nem|nunca|jamais|sem)$/.test(k)) { nega = true; return; } if (!k || nega || duvida(w)) return;
        const num = /\d/.test(k), nome = !num && p > 0 && /^\p{Lu}/u.test(cru), costura = COSTURA.has(k); if (costura && !num || !num && !nome && k.length < 4) return;
        let v = (num ? 5 : Math.min(k.length, 9) * .45) + (nome ? 3 : 0) + (FORTES.has(k) ? 2.2 : 0) + (vezes.get(k) > 1 ? 1 : 0) + (!num && !nome && verboComum(k) ? -2.4 : 0) - (/mente$/.test(k) ? 1.5 : 0) + som[i] * 1.3 + (p === F.length - 1 || /[,:]$/.test(w.w) ? 1 : 0) - (p === 0 && F.length > 3 ? .6 : 0);
        // nome composto: número ou "último" antes puxa o nome seguinte; nome próprio de duas palavras vai inteiro
        let i0 = i, i1 = i; const ant = F[p - 1], seg = F[p + 1], solta = x => !/[,.:;!?]$/.test(ws[x].w);
        if (ant !== undefined && solta(ant) && (ABRE.has(K[ant]) || /^\d+$/.test(K[ant]) || nome && /^\p{Lu}/u.test(ws[ant].w) && p > 1) && K[ant].length + k.length <= 16) { i0 = ant; v += ABRE.has(K[ant]) ? 1.2 : 1.6; }
        else if (num && seg !== undefined && solta(i) && !COSTURA.has(K[seg]) && K[seg].length + k.length <= 14) { i1 = seg; v += 1; }
        const u = ws[i1], texto = ws.slice(i0, i1 + 1).map(x => x.w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%°]+$/gu, '')).join(' '), de = Math.max(ini, ws[i0].de - .08), ate = Math.min(fimF, Math.max(u.ate + .55, de + 1.5 + texto.length * .03)); if (texto.length > 18 || ate - de < 1 && Math.min(fim, de + 1.2) - de < 1) return;
        out.push({ c, ini, d, de, ate: Math.max(ate, Math.min(fim, de + 1.2)), texto, termo: K.slice(i0, i1 + 1).join(' '), valor: v });
      });
    }
  }
  out.sort((a, b) => b.valor - a.valor || a.de - b.de); const vistos = new Set();   // a mesma palavra não volta, nem um pedaço de um destaque já escolhido
  return out.filter(o => { const partes = o.termo.split(' ').filter(k => k.length > 3 || /\d/.test(k)); if (partes.some(k => vistos.has(k))) return false; partes.forEach(k => vistos.add(k)); return true; });
}

// "dois mil e vinte e seis" vira 2026. Número pequeno solto continua por extenso, como na escrita.
const U = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, meia: 6, sete: 7, oito: 8, nove: 9 }, T = { dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19 }, DZ = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 }, CN = { cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400, quinhentos: 500, quinhentas: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
export function numeros(ws) {
  const out = [], ks = ws.map(w => limpa(w.w)), junto = i => i + 1 < ws.length && !/[,.;:!?…]$/.test(ws[i].w) && ws[i + 1].de - ws[i].ate < .6;
  for (let i = 0; i < ws.length; i++) {
    // centena, dezena e unidade, nesta ordem, cada uma no máximo uma vez, com "e" no meio
    let j = i, soma = 0, bloco = 0, casa = 4, n = 0, fim = -1, mil = false;
    for (;;) { const k = ks[j]; if (k === 'cento' && ks[j - 1] === 'por') break; let v = 0, c = 0; if (k === 'meia') v = 0; else if (CN[k]) { v = CN[k]; c = 3; } else if (DZ[k]) { v = DZ[k]; c = 2; } else if (T[k]) { v = T[k]; c = 1; } else if (U[k]) { v = U[k]; c = 1; }
      if (v && c < casa && !(c === 1 && v > 9 && casa === 2)) { bloco += v; casa = c; n++; fim = j; } else if (k === 'mil' && !mil) { soma = (bloco || 1) * 1000; bloco = 0; casa = 4; mil = true; n++; fim = j; } else break;
      if (!junto(j)) break; j++; if (ks[j] === 'e' && junto(j) && (CN[ks[j + 1]] || DZ[ks[j + 1]] || T[ks[j + 1]] || U[ks[j + 1]])) j++; }
    const total = soma + bloco, vale = fim >= 0 && (n > 1 && !(mil && n === 2 && !bloco) || n === 1 && total >= 10 && total < 1000);
    const pct = fim >= 0 && ks[fim + 1] === 'por' && ks[fim + 2] === 'cento' && junto(fim) && junto(fim + 1); if (!vale && !pct) { out.push(ws[i]); continue; }
    if (pct) fim += 2; const p = (ws[fim].w.match(/[^\p{L}\p{N}]+$/u) || [''])[0], ano = total >= 1900 && total < 2100, tx = total >= 1000 && !ano ? total.toLocaleString('pt-BR') : String(total); out.push({ ...ws[i], w: tx + (pct ? '%' : '') + p, ate: ws[fim].ate }); i = fim;
  }
  return out;
}
