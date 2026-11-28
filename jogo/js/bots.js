/* Terroir · bots. Jogam com as mesmas regras e só usam informação pública
   (contagem de cartas de todos + o que dá para deduzir das jogadas). */
'use strict';

const PERFIS = {
  sommelier:   {nome:'Sommelier',   estilo:'paciente · mira cidades',   peso:{madeira:.9,argila:.85,la:.95,trigo:1.3,pedra:1.35}, cidade:1.35, aldeia:1,   estrada:.85, carta:1.05, porto:.9,  margem:.15},
  mercadora:   {nome:'Mercadora',   estilo:'troca muito · portos',      peso:{madeira:1,argila:1,la:1.05,trigo:1.05,pedra:1},     cidade:1.05, aldeia:1.05,estrada:.95, carta:.95, porto:1.9, margem:-.05},
  desbravador: {nome:'Desbravador', estilo:'estradas · expansão',       peso:{madeira:1.15,argila:1.15,la:1,trigo:1,pedra:.92},   cidade:1,    aldeia:1.2, estrada:1.15,carta:.9,  porto:1,   margem:.12},
  estrategista:{nome:'Estrategista',estilo:'cartas · ataque',           peso:{madeira:.95,argila:.95,la:1.1,trigo:1.1,pedra:1.15},cidade:1.05, aldeia:1,   estrada:.9,  carta:1.5, porto:1,   margem:.1},
};

const Bot = {
  perfil(G,j){ return PERFIS[G.jogadores[j].perfil] || PERFIS.sommelier; },

  /* produção esperada em pontinhos por recurso */
  producao(G,j,extraV=null){
    const p=vazio();
    const soma=(vk,mult)=>G.V.get(vk).tiles.forEach(id=>{ const t=G.tiles[id]; if(t.num && t.id!==G.ladrao) p[t.res]+=PIPS(t.num)*mult; });
    Object.entries(G.edif).forEach(([vk,e])=>{ if(e.j===j) soma(vk, e.tipo==='cidade'?2:1); });
    if(extraV) soma(extraV,1);
    return p;
  },

  /* quanto vale uma esquina para o jogador j */
  valorVertice(G,j,vk){
    const P=this.perfil(G,j), v=G.V.get(vk), prod=this.producao(G,j);
    let s=0; const novos=new Set();
    v.tiles.forEach(id=>{ const t=G.tiles[id]; if(!t.num) return; let x=PIPS(t.num)*P.peso[t.res]*G.escassez[t.res]; if(t.id===G.ladrao) x*=.5; s+=x; if(prod[t.res]===0) novos.add(t.res); });
    s += novos.size*1.4;
    const temAlgo = RECURSOS.some(r=>prod[r]>0);
    if(v.porto){
      if(v.porto==='3:1') s += 1.1*P.porto;
      else { const depois=prod[v.porto]+v.tiles.reduce((a,id)=>a+(G.tiles[id].res===v.porto?PIPS(G.tiles[id].num):0),0); s += Math.min(3.5, depois/3.2)*P.porto; }
    }
    if(!temAlgo && v.tiles.length<3) s*=.9;
    return s;
  },

  /* ---------- fundação ---------- */
  fundacao(G,j){
    const cands=lugaresAldeia(G,j,true);
    let best=null, bs=-1;
    cands.forEach(vk=>{ const s=this.valorVertice(G,j,vk)+Math.random()*.3; if(s>bs){bs=s;best=vk;} });
    return best;
  },
  estradaFundacao(G,j,origem){
    let best=null, bs=-1;
    lugaresEstrada(G,j,origem).forEach(ek=>{
      const e=G.E.get(ek), outro=e.a===origem?e.b:e.a;
      let s=0; G.V.get(outro).adj.forEach(n=>{ if(n!==origem && livreDistancia(G,n)) s=Math.max(s,this.valorVertice(G,j,n)); });
      s += Math.random()*.2;
      if(s>bs){bs=s;best=ek;}
    });
    return best;
  },

  /* melhor esquina alcançável com estradas (busca em largura até 3 trechos) */
  expansao(G,j){
    const inicio=new Set();
    Object.entries(G.edif).forEach(([vk,e])=>{ if(e.j===j) inicio.add(vk); });
    Object.keys(G.estr).forEach(ek=>{ if(G.estr[ek]===j){ const e=G.E.get(ek); [e.a,e.b].forEach(v=>{ const ed=G.edif[v]; if(!ed||ed.j===j) inicio.add(v); }); } });
    const dist=new Map(), prim=new Map(), fila=[];
    inicio.forEach(v=>{ dist.set(v,0); prim.set(v,null); fila.push(v); });
    let best=null;
    while(fila.length){
      const v=fila.shift(), d=dist.get(v);
      if(d>0 && livreDistancia(G,v)){
        const val=this.valorVertice(G,j,v)/(d+.6);
        if(!best || val>best.val) best={vk:v, dist:d, primeira:prim.get(v), val, bruto:this.valorVertice(G,j,v)};
      }
      if(d>=3) continue;
      const ed=G.edif[v]; if(d>0 && ed && ed.j!==j) continue;
      for(const ek of G.V.get(v).arestas){
        const dono=G.estr[ek]; if(dono!==undefined && dono!==j) continue;
        const e=G.E.get(ek), n=e.a===v?e.b:e.a; const custo = dono===j?0:1;
        const nd=d+custo; if(dist.has(n) && dist.get(n)<=nd) continue;
        dist.set(n,nd); prim.set(n, prim.get(v) || (custo?ek:null));
        if(custo) fila.push(n); else fila.unshift(n);
      }
    }
    return best;
  },

  /* ---------- objetivos ---------- */
  objetivos(G,j){
    const P=this.perfil(G,j), mao=G.jogadores[j].mao, prod=this.producao(G,j), out=[];
    const turnos = custo => RECURSOS.reduce((s,r)=>{ const f=Math.max(0,(custo[r]||0)-mao[r]); return s + (f ? f/Math.max(.06, prod[r]/36) : 0); },0);
    const add=(tipo,alvo,val)=>{ const c=CUSTO[tipo], t=turnos(c); out.push({tipo,alvo,val,custo:c,t,score:val/(1+t*.22)}); };
    if(restam(G,j,'cidade')>0) lugaresCidade(G,j).forEach(vk=>{ let pp=0; G.V.get(vk).tiles.forEach(id=>{ const t=G.tiles[id]; if(t.num&&t.id!==G.ladrao) pp+=PIPS(t.num)*P.peso[t.res]; }); add('cidade',vk,(2.4+pp*.2)*P.cidade); });
    if(restam(G,j,'aldeia')>0) lugaresAldeia(G,j).forEach(vk=>add('aldeia',vk,(2+this.valorVertice(G,j,vk)*.22)*P.aldeia));
    const ex=this.expansao(G,j);
    const temAldeiaPronta = out.some(o=>o.tipo==='aldeia');
    if(ex && ex.primeira && restam(G,j,'estrada')>0 && restam(G,j,'aldeia')>0 && !temAldeiaPronta) add('estrada',ex.primeira,(2+ex.bruto*.22)*P.estrada/(ex.dist+.4)*1.05);
    // corrida pela maior estrada
    if(restam(G,j,'estrada')>0){
      const L=G.comprimentos||[], meu=L[j]||0, dono=G.maiorEstrada, alvoL=dono===null?5:(L[dono]+1);
      if(dono!==j && alvoL-meu<=2 && meu>=3){ const e=this.estradaQueAlonga(G,j); if(e) add('estrada',e,(2.2/(alvoL-meu))*P.estrada); }
    }
    if(G.baralho.length) { let v=1.25*P.carta; const dono=G.maiorExercito, k=G.jogadores[j].cavaleiros; if(dono!==j && k>=1 && (dono===null||G.jogadores[dono].cavaleiros-k<=1)) v+=.5; add('carta',null,v); }
    out.sort((a,b)=>b.score-a.score);
    return out;
  },
  estradaQueAlonga(G,j){
    const antes=estradaMaisLonga(G,j); let best=null, bl=antes;
    lugaresEstrada(G,j).forEach(ek=>{ G.estr[ek]=j; const l=estradaMaisLonga(G,j); delete G.estr[ek]; if(l>bl){bl=l;best=ek;} });
    return best;
  },

  /* valor de cada recurso agora (para trocar, descartar) */
  valores(G,j){
    const mao=G.jogadores[j].mao, objs=this.objetivos(G,j), top=objs[0], prod=this.producao(G,j), P=this.perfil(G,j);
    const v={};
    RECURSOS.forEach(r=>{
      const c=top?(top.custo[r]||0):0;
      let x = c>mao[r] ? 2.3 : c>0 ? 1.4 : .85 - Math.min(.45,Math.max(0,mao[r]-1)*.12);
      // segundo objetivo também conta um pouco
      if(objs[1] && (objs[1].custo[r]||0)>mao[r]) x+=.35;
      if(prod[r]<3) x*=1.18;
      x*=P.peso[r];
      v[r]=x;
    });
    return v;
  },
  /* valor líquido de uma troca para j (recebe rec, dá dar) com retorno decrescente */
  valorTroca(G,j,dar,rec){
    const v=this.valores(G,j), mao=G.jogadores[j].mao;
    let s=0;
    RECURSOS.forEach(r=>{ for(let i=0;i<(rec[r]||0);i++) s+=v[r]*Math.pow(.8,i); });
    RECURSOS.forEach(r=>{ for(let i=0;i<(dar[r]||0);i++){ const sobra=mao[r]-i; s-=v[r]*(sobra<=1?1.25:1); } });
    return s;
  },

  /* ---------- responder a uma proposta ----------
     j recebe `rec` e dá `dar`; `de` é quem propôs */
  responder(G,j,de,dar,rec){
    if(!temRec(G.jogadores[j].mao,dar)) return {tipo:'recusa'};
    const P=this.perfil(G,j), vpDe=pontos(G,de,true), vpEu=pontos(G,j,true);
    if(vpDe>=META-2) return {tipo:'recusa'};
    let margem=P.margem + (vpDe>=vpEu+2 ? .6 : 0) + (vpDe>=7?.4:0);
    const net=this.valorTroca(G,j,dar,rec);
    if(net>margem) return {tipo:'aceita'};
    // contraproposta: pede mais 1 de algo que quer, ou dá 1 a menos
    if(net>-1.6){
      const v=this.valores(G,j);
      if(total(dar)>1){ for(const r of RECURSOS){ if(dar[r]){ const d2={...dar}; d2[r]--; if(this.valorTroca(G,j,d2,rec)>margem) return {tipo:'contra', dar:d2, rec:{...rec}}; } } }
      const ordem=RECURSOS.slice().sort((a,b)=>v[b]-v[a]);
      for(const r of ordem){ if(dar[r]) continue; const r2={...rec}; r2[r]=(r2[r]||0)+1; if(total(r2)<=total(dar)+2 && this.valorTroca(G,j,dar,r2)>margem) return {tipo:'contra', dar:{...dar}, rec:r2}; }
    }
    return {tipo:'recusa'};
  },

  /* ---------- descarte (7) ---------- */
  descarte(G,j,n){
    const mao={...G.jogadores[j].mao}, out=vazio(), top=this.objetivos(G,j)[0], v=this.valores(G,j);
    for(let i=0;i<n;i++){
      let pior=null, pv=1e9;
      RECURSOS.forEach(r=>{ if(!mao[r]) return; const precisa = top && (top.custo[r]||0)>=mao[r]; const x=v[r]*(precisa?1.6:1)+(mao[r]===1?.3:0); if(x<pv){pv=x;pior=r;} });
      mao[pior]--; out[pior]++;
    }
    return out;
  },

  /* ---------- nuvem: onde pôr e de quem roubar ---------- */
  ladrao(G,j){
    let best=null, bs=-1e9;
    G.tiles.forEach(t=>{
      if(t.id===G.ladrao) return;
      let s=0, temVitima=false;
      G.V.forEach(v=>{ if(!v.tiles.includes(t.id)) return; const e=G.edif[v.key]; if(!e) return;
        const peso=e.tipo==='cidade'?2:1;
        if(e.j===j) s-=PIPS(t.num)*peso*2.2;
        else { const vp=pontos(G,e.j,true); s+=PIPS(t.num)*peso*(1+vp*.15); if(total(G.jogadores[e.j].mao)>0) temVitima=true; } });
      if(temVitima) s+=1.5;
      s+=Math.random()*.2;
      if(s>bs){bs=s;best=t.id;}
    });
    return best;
  },
  vitima(G,j,tile){
    const vs=vitimasPossiveis(G,j,tile); if(!vs.length) return null;
    return vs.sort((a,b)=>(pontos(G,b,true)*2+total(G.jogadores[b].mao)*.4)-(pontos(G,a,true)*2+total(G.jogadores[a].mao)*.4))[0];
  },
  ladraoMeAtrapalha(G,j){
    let p=0; G.V.forEach(v=>{ if(!v.tiles.includes(G.ladrao)) return; const e=G.edif[v.key]; if(e&&e.j===j) p+=PIPS(G.tiles[G.ladrao].num)*(e.tipo==='cidade'?2:1); });
    return p>=4;
  },
  querCavaleiro(G,j){
    if(!podeJogarDev(G,j,'cavaleiro')) return false;
    if(this.ladraoMeAtrapalha(G,j)) return true;
    const dono=G.maiorExercito, k=G.jogadores[j].cavaleiros+1;
    if(dono!==j && k>=3 && (dono===null || k>G.jogadores[dono].cavaleiros)) return true;
    return false;
  },
};

if(typeof module!=='undefined') module.exports={Bot,PERFIS};
