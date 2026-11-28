/* Terroir · expansões (regras, sem DOM). Cada módulo só age se estiver ligado em G.exp.
   mar aberto: pirata, ouro, mover navio · cavaleiros e bárbaros · pescadores
   mercadores: ladrão amigável, mestre do porto · eventos · névoa · mesa grande */
'use strict';

const EXP_PADRAO = {pirata:false, ouro:false, cavaleiros:false, pescadores:false, amigavel:false, mestrePorto:false, eventos:false, nevoa:false};
const EXP_INFO = {
  pirata:     {nome:'Pirata',              grupo:'Mar aberto',  desc:'No 7, você pode mover o pirata em vez da nuvem: ele bloqueia navios e rouba de quem navega por perto.', navios:true},
  ouro:       {nome:'Rios de ouro',        grupo:'Mar aberto',  desc:'Dois terrenos de ouro: quem produz neles escolhe qualquer recurso.'},
  cavaleiros: {nome:'Cavaleiros e bárbaros',grupo:'Cavaleiros', desc:'Um navio bárbaro se aproxima a cada rolagem. Cavaleiros ativos defendem a ilha; se perderem, alguém perde uma cidade.'},
  pescadores: {nome:'Pescadores',          grupo:'Mercadores',  desc:'Pesqueiros na costa dão peixes, que viram recursos, estradas ou cartas.'},
  amigavel:   {nome:'Nuvem amigável',      grupo:'Mercadores',  desc:'A nuvem não pode parar perto de quem tem 2 pontos ou menos.'},
  mestrePorto:{nome:'Mestre do porto',     grupo:'Mercadores',  desc:'Quem tiver mais pontos de porto (aldeia 1, cidade 2; mínimo 3) ganha +2 pontos.'},
  eventos:    {nome:'Cartas de evento',    grupo:'Eventos',     desc:'Um baralho de 36 cartas substitui os dados: todos os resultados saem na proporção certa, e algumas cartas trazem eventos.'},
  nevoa:      {nome:'Névoa',               grupo:'Exploradores',desc:'Só a ilha principal aparece no começo. Chegar perto de um terreno escondido revela o terreno e dá 1 recurso.', navios:true},
};
CUSTO.cavaleiro = {la:1,pedra:1};
CUSTO.promover  = {la:1,pedra:1};
CUSTO.ativar    = {trigo:1};
CUSTO.muralha   = {argila:2};

const exp = (G,k) => !!(G.exp && G.exp[k]);

/* ---------- hexágonos de mar ---------- */
function arestasDoHex(q,r){ const o=[]; for(let k=0;k<6;k++) o.push(ekey(vkey(vtxPt(q,r,k)),vkey(vtxPt(q,r,(k+1)%6)))); return o; }
function verticesDoHex(q,r){ const o=[]; for(let k=0;k<6;k++) o.push(vkey(vtxPt(q,r,k))); return o; }
function arestaNoPirata(G,ek){ if(!exp(G,'pirata') || G.pirata===null || G.pirata===undefined) return false; const [q,r]=G.mapa.mar[G.pirata]; return arestasDoHex(q,r).includes(ek); }

/* ---------- ocupação de esquinas (edifícios e cavaleiros) ---------- */
const cavaleiroEm = (G,vk) => G.cav && G.cav.knights[vk];
function bloqueiaOutro(G,j,vk){ const e=G.edif[vk]; if(e && e.j!==j) return true; const k=cavaleiroEm(G,vk); return !!(k && k.j!==j); }

/* ---------- névoa ---------- */
const escondido = (G,id) => !!(G.nevoa && G.nevoa.has(id));
function revelarPerto(G,j,vks){
  if(!exp(G,'nevoa') || !G.nevoa.size) return [];
  const achados=[];
  const tocados=new Set(); vks.forEach(vk=>G.V.get(vk).tiles.forEach(id=>{ if(G.nevoa.has(id)) tocados.add(id); }));
  // a primeira vista de uma ilha revela a ilha inteira (jogo rápido); o recurso vem do terreno tocado
  tocados.forEach(id=>{ const ilha=G.tiles[id].ilha; G.tiles.forEach(t=>{ if(t.ilha===ilha && G.nevoa.has(t.id)) G.nevoa.delete(t.id); }); achados.push(id); });
  achados.forEach(id=>{ const t=G.tiles[id];
    let r=t.res; if(r==='ouro') r=RECURSOS[aleatorio(5)];
    if(RECURSOS.includes(r)) receber(G,j,r);
    log(G, `${G.jogadores[j].nome} descobriu ${t.res==='deserto'?'um deserto':t.res==='ouro'?'um rio de ouro':NOME_RES[t.res]}${RECURSOS.includes(r)?` e ganhou 1 ${NOME_RES[r]}`:''}`, j, 'grande'); });
  return achados;
}

/* ---------- mestre do porto ---------- */
function pontosPorto(G,j){ let p=0; G.V.forEach(v=>{ const e=G.edif[v.key]; if(e&&e.j===j&&v.porto) p+=e.tipo==='cidade'?2:1; }); return p; }
function recalcMestrePorto(G){
  if(!exp(G,'mestrePorto')) return;
  const pts=G.jogadores.map(p=>pontosPorto(G,p.id)), dono=G.mestrePorto, min = dono===null?3:pts[dono]+1;
  let novo=dono; G.jogadores.forEach(p=>{ if(pts[p.id]>=min && pts[p.id]>(novo===null?2:pts[novo])) novo=p.id; });
  if(novo!==dono){ G.mestrePorto=novo; log(G, `${G.jogadores[novo].nome} virou mestre do porto (+2)`, novo, 'grande'); }
}

/* ---------- cavaleiros e bárbaros ---------- */
const MAX_CAV = 6, PASSOS_BARBAROS = 7;
const meusCavaleiros = (G,j) => Object.entries(G.cav.knights).filter(([,k])=>k.j===j);
const forcaAtiva = (G,j) => meusCavaleiros(G,j).reduce((s,[,k])=>s+(k.ativo?k.nivel:0),0);
const nCidades = (G,j) => Object.values(G.edif).filter(e=>e.j===j&&e.tipo==='cidade').length;
const muralhas = (G,j) => Object.keys(G.cav.muralhas).filter(vk=>G.edif[vk]&&G.edif[vk].j===j).length;
function podeCavaleiro(G,j,vk){ return exp(G,'cavaleiros') && G.V.get(vk).tiles.length>0 && !G.edif[vk] && !cavaleiroEm(G,vk) && tocaRede(G,j,vk) && meusCavaleiros(G,j).length<MAX_CAV; }
function podePromover(G,j,vk){ const k=cavaleiroEm(G,vk); return exp(G,'cavaleiros') && !!k && k.j===j && k.nivel<3 && (k.nivel<2 || nCidades(G,j)>=1); }
function podeAtivar(G,j,vk){ const k=cavaleiroEm(G,vk); return exp(G,'cavaleiros') && !!k && k.j===j && !k.ativo; }
function podeMuralha(G,j,vk){ const e=G.edif[vk]; return exp(G,'cavaleiros') && !!e && e.j===j && e.tipo==='cidade' && !G.cav.muralhas[vk] && muralhas(G,j)<3; }
function podeExpulsar(G,j,vk){ const k=cavaleiroEm(G,vk); return exp(G,'cavaleiros') && G.cav.ataques>0 && !!k && k.j===j && k.ativo && k.turno<G.turno && G.V.get(vk).tiles.includes(G.ladrao); }
const lugaresDe = (G,j,f) => [...G.V.keys()].filter(vk=>f(G,j,vk));
const nuvemLiberada = G => !exp(G,'cavaleiros') || G.cav.ataques>0;

/* avança os bárbaros; devolve o resultado do ataque, se houve */
function avancarBarbaros(G){
  G.cav.barbaros++;
  if(G.cav.barbaros<PASSOS_BARBAROS){ log(G, `Os bárbaros avançam (${G.cav.barbaros}/${PASSOS_BARBAROS})`); return null; }
  G.cav.barbaros=0; G.cav.ataques++;
  const forca=G.jogadores.reduce((s,p)=>s+nCidades(G,p.id),0);
  const def=G.jogadores.map(p=>forcaAtiva(G,p.id)), defesa=def.reduce((a,b)=>a+b,0);
  const res={forca,defesa,venceu:defesa>=forca,perderam:[],defensor:null};
  if(forca===0){ log(G,'Os bárbaros chegaram, mas não há cidades para atacar', null, 'grande'); }
  else if(res.venceu){
    const mx=Math.max(...def), top=def.map((v,i)=>v===mx?i:-1).filter(i=>i>=0);
    if(top.length===1){ G.cav.defensor[top[0]]++; res.defensor=top[0]; log(G, `Ilha defendida! ${G.jogadores[top[0]].nome} é o defensor (+1 ponto)`, top[0], 'grande'); }
    else { top.forEach(i=>{ receber(G,i,RECURSOS[aleatorio(5)]); }); log(G, 'Ilha defendida! Os melhores defensores ganham 1 recurso cada', null, 'grande'); }
  } else {
    const comCidade=G.jogadores.filter(p=>nCidades(G,p.id)>0).map(p=>p.id);
    const mn=Math.min(...comCidade.map(i=>def[i]));
    comCidade.filter(i=>def[i]===mn).forEach(i=>{
      const cid=Object.keys(G.edif).filter(vk=>G.edif[vk].j===i&&G.edif[vk].tipo==='cidade');
      const comMuro=cid.find(vk=>G.cav.muralhas[vk]);
      if(comMuro){ delete G.cav.muralhas[comMuro]; log(G, `Os bárbaros derrubaram a muralha de ${G.jogadores[i].nome}`, i, 'grande'); }
      else { G.edif[cid[0]]={j:i,tipo:'aldeia'}; res.perderam.push(i); log(G, `Os bárbaros saquearam uma cidade de ${G.jogadores[i].nome}`, i, 'grande'); }
    });
  }
  Object.values(G.cav.knights).forEach(k=>k.ativo=false);
  return res;
}

/* ---------- pescadores ---------- */
const PEIXE_OPCOES = [
  {n:2, id:'nuvem',   nome:'Mandar a nuvem embora', desc:'A nuvem volta para o deserto.'},
  {n:3, id:'roubar',  nome:'Roubar 1 carta',         desc:'De quem você escolher.'},
  {n:4, id:'recurso', nome:'1 recurso do banco',     desc:'Você escolhe qual.'},
  {n:5, id:'estrada', nome:'1 estrada grátis',       desc:'Ou navio, se houver.'},
  {n:7, id:'carta',   nome:'1 carta de desenvolvimento', desc:'Do monte.'},
];
function pescar(G,soma){
  if(!exp(G,'pescadores')) return [];
  const ganhos=G.jogadores.map(()=>0);
  (G.pesqueiros||[]).forEach(p=>{ if(p.num!==soma) return; [p.a,p.b].forEach(pt=>{ const e=G.edif[vkey(pt)]; if(e) ganhos[e.j]+=e.tipo==='cidade'?2:1; }); });
  ganhos.forEach((n,j)=>{ if(n){ G.peixes[j]+=n; log(G, `${G.jogadores[j].nome} pescou ${n} peixe${n>1?'s':''}`, j); } });
  return ganhos;
}
function gastarPeixes(G,j,id){ const o=PEIXE_OPCOES.find(x=>x.id===id); G.peixes[j]-=o.n; log(G, `${G.jogadores[j].nome} trocou ${o.n} peixes: ${o.nome.toLowerCase()}`, j, 'grande'); }

/* ---------- cartas de evento (substituem os dados) ---------- */
const EVENTOS = [
  {id:'farto',    nome:'Ano farto',        desc:'Cada um ganha 1 recurso que já produz.'},
  {id:'calmaria', nome:'Mar calmo',        desc:'Quem tem mais portos ganha 1 recurso.'},
  {id:'torneio',  nome:'Torneio',          desc:'Quem jogou mais cavaleiros ganha 1 recurso.'},
  {id:'foge',     nome:'A nuvem se dissipa',desc:'A nuvem volta para o deserto.'},
  {id:'vizinhos', nome:'Boa vizinhança',   desc:'Quem tem mais cartas dá 1 para quem tem menos.'},
  {id:'epidemia', nome:'Geada',            desc:'Nesta rolagem, cidades produzem como aldeias.'},
];
function montarBaralhoEventos(){
  const c=[]; for(let a=1;a<=6;a++) for(let b=1;b<=6;b++) c.push({d1:a,d2:b,ev:null});
  const idx=embaralharReal([...Array(36).keys()]).filter(i=>c[i].d1+c[i].d2!==7).slice(0,8);
  idx.forEach((i,k)=>c[i].ev=EVENTOS[k%EVENTOS.length].id);
  return embaralharReal(c);
}
function tirarCarta(G){
  if(!G.evBaralho || G.evBaralho.length<6){ G.evBaralho=montarBaralhoEventos(); log(G,'O baralho de eventos foi embaralhado'); }
  return G.evBaralho.pop();
}
function aplicarEvento(G,id){
  const ev=EVENTOS.find(e=>e.id===id); if(!ev) return;
  log(G, `Evento: ${ev.nome}. ${ev.desc}`, null, 'grande');
  const mais=(f)=>{ const v=G.jogadores.map(p=>f(p)), mx=Math.max(...v); if(mx<=0) return []; return v.map((x,i)=>x===mx?i:-1).filter(i=>i>=0); };
  if(id==='farto') G.jogadores.forEach(p=>{ const pr=Bot.producao(G,p.id); const rs=RECURSOS.filter(r=>pr[r]>0); if(rs.length) receber(G,p.id,rs[aleatorio(rs.length)]); });
  if(id==='calmaria'){ const t=mais(p=>pontosPorto(G,p.id)); if(t.length===1) receber(G,t[0],RECURSOS[aleatorio(5)]); }
  if(id==='torneio'){ const t=mais(p=>p.cavaleiros); if(t.length===1) receber(G,t[0],RECURSOS[aleatorio(5)]); }
  if(id==='foge'){ const d=G.tiles.find(t=>t.res==='deserto'); if(d) G.ladrao=d.id; }
  if(id==='vizinhos'){ const tot=G.jogadores.map(p=>total(p.mao)), mx=Math.max(...tot), mn=Math.min(...tot); if(mx-mn>=2){ const a=tot.indexOf(mx), b=tot.indexOf(mn); const rs=RECURSOS.filter(r=>G.jogadores[a].mao[r]>0); const r=rs[aleatorio(rs.length)]; G.jogadores[a].mao[r]--; G.jogadores[b].mao[r]++; pubPerde(G,a,r); pubGanha(G,b,r); } }
  if(id==='epidemia') G.geada=true;
}

/* ---------- nuvem (amigável) e pirata ---------- */
function podeNuvemEm(G,j,tid){
  const t=G.tiles[tid];
  if(tid===G.ladrao || escondido(G,tid)) return false;
  if(t.res==='deserto' || !exp(G,'amigavel')) return true;
  let ok=true;
  G.V.forEach(v=>{ if(!v.tiles.includes(tid)) return; const e=G.edif[v.key]; if(e && e.j!==j && pontos(G,e.j,true)<=2) ok=false; });
  return ok;
}
function vitimasPirata(G,j,m){
  const [q,r]=G.mapa.mar[m], s=new Set();
  arestasDoHex(q,r).forEach(ek=>{ const d=G.navios[ek]; if(d!==undefined && d!==j && total(G.jogadores[d].mao)>0) s.add(d); });
  return [...s];
}
function moverPirata(G,j,m){ G.pirata=m; log(G, `${G.jogadores[j].nome} levou o pirata para outro trecho de mar`, j); }

/* ---------- mover navio (uma vez por turno) ---------- */
function navioAberto(G,j,ek){
  if(G.navios[ek]!==j) return false;
  const e=G.E.get(ek);
  return [e.a,e.b].some(vk=>{ const ed=G.edif[vk]; if(ed&&ed.j===j) return false; return !G.V.get(vk).arestas.some(x=>x!==ek && G.navios[x]===j); });
}
function podeMoverNavio(G,j,ek){ return G.usaNavios && G.moveuNavio!==G.turno && navioAberto(G,j,ek) && (G.navioTurno[ek]===undefined || G.navioTurno[ek]<G.turno) && !arestaNoPirata(G,ek); }
function destinosNavio(G,j,ek){ const d=G.navios[ek]; delete G.navios[ek]; const l=lugaresNavio(G,j).filter(x=>x!==ek); G.navios[ek]=d; return l; }
function moverNavio(G,j,de,para){ delete G.navios[de]; G.navios[para]=j; G.navioTurno[para]=G.turno; G.moveuNavio=G.turno; recalcMaiorEstrada(G); const e=G.E.get(para); revelarPerto(G,j,[e.a,e.b]); log(G, `${G.jogadores[j].nome} moveu um navio`, j); }
