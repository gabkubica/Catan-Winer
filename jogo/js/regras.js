/* Terroir · regras clássicas (sem DOM). Estado da partida = G. */
'use strict';

const CUSTO = {
  estrada:{madeira:1,argila:1},
  aldeia:{madeira:1,argila:1,la:1,trigo:1},
  cidade:{trigo:2,pedra:3},
  carta:{la:1,trigo:1,pedra:1},
  navio:{madeira:1,la:1},
};
const LIMITE = {estrada:15, aldeia:5, cidade:4, navio:15};
const DEV_INFO = {
  cavaleiro:{nome:'Cavaleiro',          desc:'Mova a nuvem e roube 1 carta.'},
  ponto:    {nome:'Ponto de vitória',   desc:'Vale 1 ponto. Fica escondida.'},
  estradas: {nome:'Construir estradas', desc:'Construa 2 estradas grátis.'},
  fartura:  {nome:'Ano de fartura',     desc:'Pegue 2 recursos do banco.'},
  monopolio:{nome:'Monopólio',          desc:'Todos te dão um recurso.'},
};
const NOME_RES = {madeira:'madeira',argila:'argila',la:'lã',trigo:'trigo',pedra:'pedra'};

/* dados de verdade: dois d6 independentes, sorteio criptográfico sem viés */
function d6(){
  const c = (typeof crypto!=='undefined' && crypto.getRandomValues) ? crypto : null;
  if(!c) return 1+Math.floor(Math.random()*6);
  const b=new Uint8Array(1);
  do { c.getRandomValues(b); } while(b[0]>=252);  // 252 = 6*42: descarta o resto para não viciar
  return 1 + (b[0]%6);
}
function aleatorio(n){ // inteiro em [0,n) sem viés
  const c = (typeof crypto!=='undefined' && crypto.getRandomValues) ? crypto : null;
  if(!c) return Math.floor(Math.random()*n);
  const b=new Uint32Array(1), lim=Math.floor(0x100000000/n)*n;
  do { c.getRandomValues(b); } while(b[0]>=lim);
  return b[0]%n;
}
function embaralharReal(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=aleatorio(i+1);[a[i],a[j]]=[a[j],a[i]];} return a; }

const vazio = () => ({madeira:0,argila:0,la:0,trigo:0,pedra:0});
const total = m => RECURSOS.reduce((s,r)=>s+(m[r]||0),0);
const temRec = (m,c) => RECURSOS.every(r=>(m[r]||0)>=(c[r]||0));

function novaPartida({formato='classico', seed=1, jogadores, navios=null, exp={}}){
  const grande = jogadores.length>4;
  const ex = {...EXP_PADRAO, ...exp};
  const mapa = gerarMapa(formato, seed, {grande, ouro:ex.ouro, nevoa:ex.nevoa, pescadores:ex.pescadores});
  if(navios===false){ ex.pirata=false; ex.nevoa=false; }
  const {V,E} = montarGrafo(mapa);
  const k = grande?1:0;
  const baralho = embaralharReal([].concat(Array(14+6*k).fill('cavaleiro'),Array(5).fill('ponto'),Array(2+k).fill('estradas'),Array(2+k).fill('fartura'),Array(2+k).fill('monopolio')));
  const G = {
    mapa, V, E, tiles: mapa.tiles,
    jogadores: jogadores.map((p,i)=>({id:i, ...p, mao:vazio(), dev:[], cavaleiros:0, pub:{...vazio(),unk:0}})),
    edif: {}, estr: {}, navios: {}, ilhasDe: jogadores.map(()=>new Set()), bonusIlha: jogadores.map(()=>0), usaNavios: navios===null ? mapa.navios : !!navios, banco: grande?{madeira:24,argila:24,la:24,trigo:24,pedra:24}:{madeira:19,argila:19,la:19,trigo:19,pedra:19},
    baralho, ladrao: mapa.ladrao, vez: 0, turno: 0, rodada: 0,
    fase: 'fundacao', rolou: false, devJogada: false, dados: null,
    maiorEstrada: null, maiorExercito: null, vencedor: null, log: [],
    estatDados: {2:0,3:0,4:0,5:0,6:0,7:0,8:0,9:0,10:0,11:0,12:0},
    exp: ex, cav:{barbaros:0, ataques:0, knights:{}, muralhas:{}, defensor:jogadores.map(()=>0)}, peixes:jogadores.map(()=>0),
    pesqueiros: mapa.pesqueiros||[], mestrePorto:null, pirata:null, nevoa:new Set(mapa.escondidos||[]), navioTurno:{}, moveuNavio:-1,
  };
  if(!G.usaNavios){ G.exp.pirata=false; G.exp.nevoa=false; G.nevoa=new Set(); }
  if(G.exp.pirata && mapa.mar.length){ let best=0, bd=-1; mapa.mar.forEach(([q,r],i)=>{ const [x,y]=hx(q,r), d=Math.hypot(x-mapa.cx,y-mapa.cy); if(d>bd){bd=d;best=i;} }); G.pirata=best; }
  G.escassez = calcEscassez(G);
  return G;
}

function calcEscassez(G){
  const s={}; RECURSOS.forEach(r=>s[r]=0);
  G.tiles.forEach(t=>{ if(t.num) s[t.res]+=PIPS(t.num); });
  const media = RECURSOS.reduce((a,r)=>a+s[r],0)/5;
  const out={}; RECURSOS.forEach(r=>out[r]=Math.max(.75,Math.min(1.6, media/Math.max(1,s[r]))));
  return out;
}

function log(G, txt, j=null, tipo=null){ G.log.push({txt, j, t:(G.log.length?G.log[G.log.length-1].t+1:0), turno:G.turno, tipo}); if(G.log.length>200) G.log.shift(); }

/* ---------- rastreio público (o que todo mundo pode deduzir) ---------- */
function pubGanha(G,j,r,n=1){ G.jogadores[j].pub[r]+=n; }
function pubPerde(G,j,r,n=1){ const p=G.jogadores[j].pub; for(let i=0;i<n;i++){ if(p[r]>0) p[r]--; else if(p.unk>0) p.unk--; } }

/* ---------- banco ---------- */
function receber(G,j,r,n=1,publico=true){ const k=Math.min(n,G.banco[r]); G.banco[r]-=k; G.jogadores[j].mao[r]+=k; if(publico) pubGanha(G,j,r,k); return k; }
function pagar(G,j,custo){ RECURSOS.forEach(r=>{ const n=custo[r]||0; G.jogadores[j].mao[r]-=n; G.banco[r]+=n; pubPerde(G,j,r,n); }); }

/* ---------- contagens ---------- */
const ilhaDoVertice = (G,vk) => { const t=G.V.get(vk).tiles[0]; return t===undefined?-1:G.tiles[t].ilha; };
const bonusIlhaValido = (G,j,vk) => G.usaNavios && G.mapa.nIlhas>1 && !G.ilhasDe[j].has(ilhaDoVertice(G,vk));
const contar = (G,j,tipo) => tipo==='estrada' ? Object.values(G.estr).filter(x=>x===j).length : tipo==='navio' ? Object.values(G.navios).filter(x=>x===j).length : Object.values(G.edif).filter(e=>e.j===j&&e.tipo===tipo).length;
const restam = (G,j,tipo) => LIMITE[tipo]-contar(G,j,tipo);

/* ---------- posições válidas ---------- */
function livreDistancia(G,vk){ const v=G.V.get(vk); return !G.edif[vk] && v.adj.every(a=>!G.edif[a]); }
function tocaRede(G,j,vk){ return G.V.get(vk).arestas.some(e=>G.estr[e]===j || G.navios[e]===j); }
const arestaLivre = (G,ek) => G.estr[ek]===undefined && G.navios[ek]===undefined;
function podeAldeia(G,j,vk,fundacao=false){
  if(!G.V.has(vk) || !G.V.get(vk).tiles.length || !livreDistancia(G,vk) || cavaleiroEm(G,vk)) return false;
  if(restam(G,j,'aldeia')<=0) return false;
  const vis=G.V.get(vk).tiles.filter(id=>!escondido(G,id)).length;
  if(fundacao ? vis<G.V.get(vk).tiles.length : vis===0) return false;
  return fundacao || tocaRede(G,j,vk);
}
function podeCidade(G,j,vk){ const e=G.edif[vk]; return !!e && e.j===j && e.tipo==='aldeia' && restam(G,j,'cidade')>0; }
function podeEstrada(G,j,ek,origem=null){
  if(!G.E.has(ek) || !arestaLivre(G,ek)) return false;
  const e=G.E.get(ek);
  if(!e.terra || restam(G,j,'estrada')<=0) return false;
  if(origem) return e.a===origem || e.b===origem;   // fundação: encosta na aldeia recém-posta
  return [e.a,e.b].some(vk=>{
    const ed=G.edif[vk];
    if(ed && ed.j===j) return true;
    if(bloqueiaOutro(G,j,vk)) return false;        // edifício ou cavaleiro de outro bloqueia a passagem
    return G.V.get(vk).arestas.some(x=>x!==ek && G.estr[x]===j);
  });
}
function podeNavio(G,j,ek,origem=null){
  if(!G.usaNavios || !G.E.has(ek) || !arestaLivre(G,ek)) return false;
  const e=G.E.get(ek);
  if(!e.agua || restam(G,j,'navio')<=0 || arestaNoPirata(G,ek)) return false;
  if(origem) return e.a===origem || e.b===origem;
  return [e.a,e.b].some(vk=>{
    const ed=G.edif[vk];
    if(ed && ed.j===j) return true;
    if(bloqueiaOutro(G,j,vk)) return false;
    return G.V.get(vk).arestas.some(x=>x!==ek && G.navios[x]===j);   // navio só continua de navio (ou de aldeia)
  });
}
const lugaresNavio = (G,j,origem=null) => G.usaNavios ? [...G.E.keys()].filter(k=>podeNavio(G,j,k,origem)) : [];
const lugaresAldeia = (G,j,fund=false) => [...G.V.keys()].filter(k=>podeAldeia(G,j,k,fund));
const lugaresCidade = (G,j) => Object.keys(G.edif).filter(k=>podeCidade(G,j,k));
const lugaresEstrada = (G,j,origem=null) => [...G.E.keys()].filter(k=>podeEstrada(G,j,k,origem));

/* ---------- construção ---------- */
function construir(G,j,tipo,alvo,{gratis=false, fundacao=false}={}){
  if(!gratis && !fundacao) pagar(G,j,CUSTO[tipo]);
  const nome=G.jogadores[j].nome;
  if(tipo==='estrada'){ G.estr[alvo]=j; recalcMaiorEstrada(G); const e=G.E.get(alvo); revelarPerto(G,j,[e.a,e.b]); }
  else if(tipo==='navio'){ G.navios[alvo]=j; G.navioTurno[alvo]=G.turno; recalcMaiorEstrada(G); const e=G.E.get(alvo); revelarPerto(G,j,[e.a,e.b]); }
  else if(tipo==='cavaleiro'){ G.cav.knights[alvo]={j,nivel:1,ativo:false,turno:G.turno}; recalcMaiorEstrada(G); }
  else if(tipo==='promover'){ G.cav.knights[alvo].nivel++; }
  else if(tipo==='ativar'){ const k=G.cav.knights[alvo]; k.ativo=true; k.turno=G.turno; }
  else if(tipo==='muralha'){ G.cav.muralhas[alvo]=true; }
  else if(tipo==='aldeia'){ G.edif[alvo]={j,tipo:'aldeia'}; recalcMaiorEstrada(G);
    const ilha=ilhaDoVertice(G,alvo);
    if(fundacao) G.ilhasDe[j].add(ilha);
    else if(bonusIlhaValido(G,j,alvo)){ G.ilhasDe[j].add(ilha); G.bonusIlha[j]++; log(G, `${nome} chegou a uma ilha nova (+1 ponto)`, j); } }
  else if(tipo==='cidade'){ G.edif[alvo]={j,tipo:'cidade'}; }
  if(tipo==='aldeia'||tipo==='cidade') recalcMestrePorto(G);
  const txt={estrada:'construiu uma estrada',navio:'construiu um navio',aldeia:'construiu uma aldeia',cidade:'construiu uma cidade',cavaleiro:'recrutou um cavaleiro',promover:'promoveu um cavaleiro',ativar:'ativou um cavaleiro',muralha:'ergueu uma muralha'}[tipo];
  if(!fundacao) log(G, `${nome} ${txt}`, j);
  checarVitoria(G);
}
/* recursos da 2ª aldeia na fundação */
function recursosIniciais(G,j,vk){
  const got=[];
  G.V.get(vk).tiles.forEach(id=>{ const t=G.tiles[id]; if(t.res!=='deserto'){ if(receber(G,j,t.res)) got.push(t.res); } });
  return got;
}

/* ---------- cartas de desenvolvimento ---------- */
function comprarCarta(G,j){
  if(!G.baralho.length) return null;
  pagar(G,j,CUSTO.carta);
  const tipo=G.baralho.pop();
  G.jogadores[j].dev.push({tipo, turno:G.turno});
  log(G, `${G.jogadores[j].nome} comprou uma carta de desenvolvimento`, j);
  checarVitoria(G);
  return tipo;
}
function podeJogarDev(G,j,tipo){
  if(G.devJogada || tipo==='ponto' || G.vez!==j || G.fase!=='jogo') return false;
  return G.jogadores[j].dev.some(d=>d.tipo===tipo && d.turno<G.turno);
}
function gastarDev(G,j,tipo){
  const P=G.jogadores[j], i=P.dev.findIndex(d=>d.tipo===tipo && d.turno<G.turno);
  P.dev.splice(i,1); G.devJogada=true;
  log(G, `${P.nome} jogou ${DEV_INFO[tipo].nome}`, j);
}
function jogarMonopolio(G,j,r){
  gastarDev(G,j,'monopolio'); let n=0;
  G.jogadores.forEach(p=>{ if(p.id!==j && p.mao[r]){ n+=p.mao[r]; G.jogadores[j].mao[r]+=p.mao[r]; p.mao[r]=0; p.pub[r]=0; } });
  pubGanha(G,j,r,n);
  log(G, `${G.jogadores[j].nome} levou ${n} de ${NOME_RES[r]} de todo mundo`, j);
  return n;
}
function jogarFartura(G,j,r1,r2){ gastarDev(G,j,'fartura'); receber(G,j,r1); receber(G,j,r2); }
function jogarCavaleiroInicio(G,j){ gastarDev(G,j,'cavaleiro'); G.jogadores[j].cavaleiros++; recalcMaiorExercito(G); checarVitoria(G); }

/* ---------- dados e produção ---------- */
function produzir(G,soma){
  const ganhos = G.jogadores.map(()=>vazio());
  const pedido = vazio();
  G.tiles.forEach(t=>{
    if(t.num!==soma || t.id===G.ladrao || escondido(G,t.id)) return;
    G.V.forEach(v=>{ if(!v.tiles.includes(t.id)) return; const e=G.edif[v.key]; if(!e) return; const n=e.tipo==='cidade'&&!G.geada?2:1;
      if(t.res==='ouro'){ ganhos[e.j].ouro=(ganhos[e.j].ouro||0)+n; return; }
      ganhos[e.j][t.res]+=n; pedido[t.res]+=n; });
  });
  // falta no banco: se mais de um jogador pediria, ninguém recebe; se só um, recebe o que houver
  RECURSOS.forEach(r=>{
    if(pedido[r]<=G.banco[r]) return;
    const quem = ganhos.map((g,i)=>g[r]>0?i:-1).filter(i=>i>=0);
    if(quem.length>1) quem.forEach(i=>ganhos[i][r]=0); else if(quem.length===1) ganhos[quem[0]][r]=G.banco[r];
  });
  ganhos.forEach((g,j)=>RECURSOS.forEach(r=>{ if(g[r]) receber(G,j,r,g[r]); }));
  return ganhos;
}
function registrarDados(G,d1,d2){ G.dados=[d1,d2]; G.ultimosDados=[d1,d2]; G.rolou=true; G.estatDados[d1+d2]++; log(G, `${G.jogadores[G.vez].nome} rolou ${d1+d2}`, G.vez); }

/* ---------- ladrão (nuvem) ---------- */
const limiteMao = (G,j) => 7 + (exp(G,'cavaleiros') ? 2*muralhas(G,j) : 0);
function descartesNecessarios(G){ return G.jogadores.map(p=>({j:p.id, n: total(p.mao)>limiteMao(G,p.id) ? Math.floor(total(p.mao)/2) : 0})).filter(x=>x.n>0); }
function descartar(G,j,cartas){ RECURSOS.forEach(r=>{ const n=cartas[r]||0; G.jogadores[j].mao[r]-=n; G.banco[r]+=n; pubPerde(G,j,r,n); }); log(G, `${G.jogadores[j].nome} descartou ${total(cartas)} cartas`, j); }
function vitimasPossiveis(G,j,tileId){
  const s=new Set();
  G.V.forEach(v=>{ if(v.tiles.includes(tileId)){ const e=G.edif[v.key]; if(e && e.j!==j && total(G.jogadores[e.j].mao)>0) s.add(e.j); } });
  return [...s];
}
function moverLadrao(G,j,tileId){ G.ladrao=tileId; const t=G.tiles[tileId]; log(G, `${G.jogadores[j].nome} levou a nuvem para ${t.res==='deserto'?'o deserto':NOME_RES[t.res]+' '+t.num}`, j); }
function roubar(G,j,v){
  const V=G.jogadores[v], cartas=[]; RECURSOS.forEach(r=>{ for(let i=0;i<V.mao[r];i++) cartas.push(r); });
  if(!cartas.length) return null;
  const r=cartas[aleatorio(cartas.length)];
  V.mao[r]--; G.jogadores[j].mao[r]++;
  // para os outros, a carta é desconhecida
  if(V.pub.unk>0) V.pub.unk--; else { let mx=null; RECURSOS.forEach(x=>{ if(V.pub[x]>0 && (!mx||V.pub[x]>V.pub[mx])) mx=x; }); if(mx) V.pub[mx]--; }
  G.jogadores[j].pub.unk++;
  G.ultimoRoubo={j,v,r,t:(G.ultimoRoubo?G.ultimoRoubo.t:0)+1};
  log(G, `${G.jogadores[j].nome} roubou 1 carta de ${V.nome}`, j);
  return r;
}

/* ---------- comércio ---------- */
function taxa(G,j,r){
  let t=4;
  G.V.forEach(v=>{ const e=G.edif[v.key]; if(e && e.j===j && v.porto){ if(v.porto===r) t=Math.min(t,2); else if(v.porto==='3:1') t=Math.min(t,3); } });
  return t;
}
function portosDe(G,j){ const s=new Set(); G.V.forEach(v=>{ const e=G.edif[v.key]; if(e&&e.j===j&&v.porto) s.add(v.porto); }); return [...s]; }
/* troca com o banco: cada recurso dado em múltiplos da taxa; créditos = total recebido */
function validaTrocaBanco(G,j,dar,rec){
  let cred=0;
  for(const r of RECURSOS){ const n=dar[r]||0; if(!n) continue; const t=taxa(G,j,r); if(n%t) return false; if(G.jogadores[j].mao[r]<n) return false; cred+=n/t; }
  const tr=total(rec); if(!tr || cred!==tr) return false;
  if(RECURSOS.some(r=>(dar[r]||0)&&(rec[r]||0))) return false;
  return RECURSOS.every(r=>(rec[r]||0)<=G.banco[r]);
}
function trocarBanco(G,j,dar,rec){
  RECURSOS.forEach(r=>{ const n=dar[r]||0; if(n){ G.jogadores[j].mao[r]-=n; G.banco[r]+=n; pubPerde(G,j,r,n);} });
  RECURSOS.forEach(r=>{ const n=rec[r]||0; if(n) receber(G,j,r,n); });
  log(G, `${G.jogadores[j].nome} trocou com o banco`, j);
}
function trocarJogadores(G,a,b,daA,daB){
  RECURSOS.forEach(r=>{ const n=daA[r]||0; if(n){ G.jogadores[a].mao[r]-=n; G.jogadores[b].mao[r]+=n; pubPerde(G,a,r,n); pubGanha(G,b,r,n);} });
  RECURSOS.forEach(r=>{ const n=daB[r]||0; if(n){ G.jogadores[b].mao[r]-=n; G.jogadores[a].mao[r]+=n; pubPerde(G,b,r,n); pubGanha(G,a,r,n);} });
  log(G, `${G.jogadores[a].nome} trocou com ${G.jogadores[b].nome}`, a);
}

/* ---------- maior estrada / maior exército ---------- */
/* rota mais longa: estradas e navios; troca de estrada para navio só passando por uma aldeia/cidade sua */
function estradaMaisLonga(G,j){
  const tipoDe = ek => G.estr[ek]===j ? 'e' : G.navios[ek]===j ? 'n' : null;
  const minhas = Object.keys(G.estr).filter(e=>G.estr[e]===j).concat(Object.keys(G.navios).filter(e=>G.navios[e]===j));
  if(!minhas.length) return 0;
  const bloq = vk => { const e=G.edif[vk]; return e && e.j!==j; };
  const meu = vk => { const e=G.edif[vk]; return e && e.j===j; };
  let best=0;
  const usadas=new Set();
  const dfs=(vk,len,ult)=>{ if(len>best) best=len; if(len>0 && bloq(vk)) return;
    for(const ek of G.V.get(vk).arestas){ const t=tipoDe(ek); if(!t || usadas.has(ek)) continue; if(ult && t!==ult && !meu(vk)) continue;
      usadas.add(ek); const e=G.E.get(ek); dfs(e.a===vk?e.b:e.a, len+1, t); usadas.delete(ek); } };
  const pontas=new Set(); minhas.forEach(ek=>{ const e=G.E.get(ek); pontas.add(e.a); pontas.add(e.b); });
  pontas.forEach(vk=>dfs(vk,0,null));
  return best;
}
function recalcMaiorEstrada(G){
  const L=G.jogadores.map(p=>estradaMaisLonga(G,p.id)); G.comprimentos=L;
  const atual=G.maiorEstrada, mx=Math.max(...L);
  if(atual!==null && L[atual]>=5 && L[atual]===mx) return;           // dono mantém (empate não tira)
  const lideres=L.map((v,i)=>v===mx?i:-1).filter(i=>i>=0);
  const antes=atual;
  if(mx>=5 && lideres.length===1) G.maiorEstrada=lideres[0];
  else G.maiorEstrada=null;                                          // empate entre outros: ninguém
  if(G.maiorEstrada!==antes && G.maiorEstrada!==null) log(G, `${G.jogadores[G.maiorEstrada].nome} pegou a maior estrada (${mx})`, G.maiorEstrada);
}
function recalcMaiorExercito(G){
  const dono=G.maiorExercito, nDono = dono===null ? 2 : G.jogadores[dono].cavaleiros;
  let melhor=dono, n=nDono;
  G.jogadores.forEach(p=>{ if(p.cavaleiros>n){ melhor=p.id; n=p.cavaleiros; } });
  if(melhor!==dono){ G.maiorExercito=melhor; log(G, `${G.jogadores[melhor].nome} pegou o maior exército (${n})`, melhor); }
}

/* ---------- pontos ---------- */
function pontos(G,j,publico=false){
  let p=0; Object.values(G.edif).forEach(e=>{ if(e.j===j) p+= e.tipo==='cidade'?2:1; });
  if(G.maiorEstrada===j) p+=2; if(G.maiorExercito===j) p+=2;
  p+=G.bonusIlha[j]||0;
  if(G.cav) p+=G.cav.defensor[j]||0;
  if(G.mestrePorto===j) p+=2;
  if(!publico) p+=G.jogadores[j].dev.filter(d=>d.tipo==='ponto').length;
  return p;
}
const META = 10;
function checarVitoria(G){
  if(G.vencedor!==null || G.fase!=='jogo') return;
  const j=G.vez; if(pontos(G,j)>=META){ G.vencedor=j; G.fase='fim'; log(G, `${G.jogadores[j].nome} venceu com ${pontos(G,j)} pontos!`, j); }
}
