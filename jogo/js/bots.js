/* Terroir · bots.
   Cada decisão compara quantas rodadas faltariam para chegar a 10 pontos (ETV:
   "estimativa de tempo até a vitória") depois de cada jogada possível.
   Os bots só usam informação pública sobre os outros: contagem de cartas,
   o que produzem e o que dá para deduzir das jogadas. */
'use strict';

const PERFIS = {
  sommelier:   {nome:'Sommelier',   estilo:'paciente · mira cidades',   peso:{madeira:.9,argila:.85,la:.95,trigo:1.3,pedra:1.35}, cidade:1.35, aldeia:1,   estrada:.85, carta:1.05, porto:.9,  margem:.15},
  mercadora:   {nome:'Mercadora',   estilo:'troca muito · portos',      peso:{madeira:1,argila:1,la:1.05,trigo:1.05,pedra:1},     cidade:1.05, aldeia:1.05,estrada:.95, carta:.95, porto:1.9, margem:-.05},
  desbravador: {nome:'Desbravador', estilo:'estradas · expansão',       peso:{madeira:1.15,argila:1.15,la:1,trigo:1,pedra:.92},   cidade:1,    aldeia:1.2, estrada:1.15,carta:.9,  porto:1,   margem:.12},
  estrategista:{nome:'Estrategista',estilo:'cartas · ataque',           peso:{madeira:.95,argila:.95,la:1.1,trigo:1.1,pedra:1.15},cidade:1.05, aldeia:1,   estrada:.9,  carta:1.5, porto:1,   margem:.1},
};

/* ajustes finos (calibrados em simulação contra a versão anterior) */
const K = {t:.22, top:.6, bancoSoCompleta:false, propostas:1, alivia:true, cid:.85, ald:1, est:1, carta:1, olhar:.8};

/* ouro vale um pouco de cada recurso */
function somaRes(p,res,v){ if(res==='ouro') RECURSOS.forEach(r=>p[r]+=v*.26); else p[res]+=v; }

const Bot = {
  perfil(G,j){ return PERFIS[G.jogadores[j].perfil] || PERFIS.sommelier; },

  /* pontinhos de produção por recurso (para a interface e para os bots) */
  producao(G,j){
    const p=vazio();
    Object.entries(G.edif).forEach(([vk,e])=>{ if(e.j!==j) return; const m=e.tipo==='cidade'?2:1; G.V.get(vk).tiles.forEach(id=>{ const t=G.tiles[id]; if(t.num && t.id!==G.ladrao && !escondido(G,id)) somaRes(p,t.res,PIPS(t.num)*m); }); });
    return p;
  },
  prodVertice(G,vk,ladraoConta=.4){
    const p=vazio();
    G.V.get(vk).tiles.forEach(id=>{ const t=G.tiles[id]; if(t.num && !escondido(G,id)) somaRes(p,t.res,PIPS(t.num)*(t.id===G.ladrao?ladraoConta:1)); });
    return p;
  },

  /* ---------- utilidade de uma produção (usada na fundação) ---------- */
  util(G,j,prod,portos){
    const P=this.perfil(G,j);
    let u=0, tipos=0;
    RECURSOS.forEach(r=>{ const p=prod[r]; if(p>0) tipos++; u += G.escassez[r]*P.peso[r]*(p - .03*p*p); });
    if(prod.madeira>0 && prod.argila>0) u+=1.3;
    if(prod.trigo>0 && prod.pedra>0) u+=1.6;
    if(prod.la>0 && prod.trigo>0 && prod.pedra>0) u+=.5;
    u += tipos*.45;
    (portos||[]).forEach(t=>{ if(t==='3:1') u+=1.0*(P.porto||1); else u+=Math.min(3.5,.32*prod[t])*(P.porto||1); });
    return u;
  },
  somaProd(a,b){ const o=vazio(); RECURSOS.forEach(r=>o[r]=(a[r]||0)+(b[r]||0)); return o; },

  /* ---------- fundação ---------- */
  fundacao(G,j){
    const minhas=Object.entries(G.edif).filter(([,e])=>e.j===j).map(([vk])=>vk);
    const cands=lugaresAldeia(G,j,true);
    const base=minhas.reduce((p,vk)=>this.somaProd(p,this.prodVertice(G,vk,1)),vazio());
    const portosBase=minhas.map(vk=>G.V.get(vk).porto).filter(Boolean);
    const u0=this.util(G,j,base,portosBase);
    const ganho = vk => { const v=G.V.get(vk); return this.util(G,j,this.somaProd(base,this.prodVertice(G,vk,1)), v.porto?portosBase.concat(v.porto):portosBase)-u0; };
    let best=null, bs=-1e9;
    if(minhas.length===0){
      // olha adiante: quantas escolhas os outros fazem antes da minha 2ª aldeia
      const n=G.jogadores.length, pos=G.ordem.indexOf(j), outrosAntes=2*(n-1-pos);
      const generico=cands.map(vk=>({vk,u:this.util(G,j,this.prodVertice(G,vk,1),[])})).sort((a,b)=>b.u-a.u);
      cands.forEach(vk=>{
        const p1=this.prodVertice(G,vk,1), v=G.V.get(vk), port1=v.porto?[v.porto]:[];
        const proib=new Set([vk,...v.adj]);
        const restantes=generico.filter(x=>!proib.has(x.vk)).slice(outrosAntes);
        let seg=0; const u1=this.util(G,j,p1,port1);
        restantes.slice(0,14).forEach(x=>{ const v2=G.V.get(x.vk); const u=this.util(G,j,this.somaProd(p1,this.prodVertice(G,x.vk,1)),v2.porto?port1.concat(v2.porto):port1)-u1; if(u>seg) seg=u; });
        const s=u1+K.olhar*seg+Math.random()*.05;
        if(s>bs){bs=s;best=vk;}
      });
    } else {
      cands.forEach(vk=>{ const s=ganho(vk)+Math.random()*.05; if(s>bs){bs=s;best=vk;} });
    }
    return best;
  },
  /* peça que sai da aldeia na fundação: estrada ou navio */
  estradaFundacao(G,j,origem){
    const ops=lugaresEstrada(G,j,origem).map(ek=>({tipo:'estrada',ek})).concat(lugaresNavio(G,j,origem).map(ek=>({tipo:'navio',ek})));
    let best=ops[0], bs=-1e9;
    const val = vk => { const v=G.V.get(vk); return v.tiles.length && livreDistancia(G,vk) ? this.util(G,j,this.prodVertice(G,vk,1),v.porto?[v.porto]:[]) : -1; };
    ops.forEach(o=>{
      const e=G.E.get(o.ek), outro=e.a===origem?e.b:e.a;
      let s=-1;
      if(o.tipo==='estrada'){ G.V.get(outro).adj.forEach(n=>{ if(n!==origem) s=Math.max(s,val(n)); }); }
      else { // navio: procura terra a até 3 trechos de mar
        const vis=new Set([origem,outro]), fila=[[outro,1]];
        while(fila.length){ const [v,d]=fila.shift(); G.V.get(v).adj.forEach(n=>{ if(vis.has(n)) return; const ek=ekey(v,n); if(!G.E.get(ek).agua) return; vis.add(n); s=Math.max(s,val(n)*Math.pow(.8,d)); if(d<3) fila.push([n,d+1]); }); }
        s-=.6;
      }
      s+=Math.random()*.05;
      if(s>bs){bs=s;best=o;}
    });
    return best;
  },

  /* ---------- esquinas alcançáveis (estrada ou navio) ---------- */
  alcance(G,j){
    const out=new Map();
    const busca=(modo,maxD)=>{
      const dist=new Map(), prim=new Map(), fila=[];
      const ini=v=>{ if(!dist.has(v)){ dist.set(v,0); prim.set(v,null); fila.push(v); } };
      Object.entries(G.edif).forEach(([vk,e])=>{ if(e.j===j) ini(vk); });
      const meus = modo==='estrada'?G.estr:G.navios;
      Object.keys(meus).forEach(ek=>{ if(meus[ek]!==j) return; const e=G.E.get(ek); [e.a,e.b].forEach(v=>{ const ed=G.edif[v]; if(!ed||ed.j===j) ini(v); }); });
      while(fila.length){
        const v=fila.shift(), d=dist.get(v);
        const vv=G.V.get(v);
        if(vv.tiles.length && livreDistancia(G,v)){
          const atual=out.get(v); if(!atual || d<atual.d) out.set(v,{vk:v,d,via:modo,primeira:prim.get(v)});
        }
        if(d>=maxD) continue;
        const ed=G.edif[v]; if(d>0 && ed && ed.j!==j) continue;
        for(const ek of vv.arestas){
          const E=G.E.get(ek);
          if(modo==='estrada' ? !E.terra : !E.agua) continue;
          const dono = modo==='estrada'?G.estr[ek]:G.navios[ek];
          const outroDono = modo==='estrada'?G.navios[ek]:G.estr[ek];
          if(dono!==undefined && dono!==j) continue;
          if(dono===undefined && outroDono!==undefined) continue;
          const n=E.a===v?E.b:E.a, custo=dono===j?0:1, nd=d+custo;
          if(dist.has(n) && dist.get(n)<=nd) continue;
          dist.set(n,nd); prim.set(n, prim.get(v) || (custo?ek:null));
          if(custo) fila.push(n); else fila.unshift(n);
        }
      }
    };
    if(restam(G,j,'estrada')>0) busca('estrada',3);
    if(G.usaNavios && restam(G,j,'navio')>0) busca('navio',6);
    return [...out.values()];
  },

  /* ---------- valor de uma esquina para o jogador ---------- */
  valorVertice(G,j,vk){
    const P=this.perfil(G,j), v=G.V.get(vk), prod=this.producao(G,j);
    let s=0; const novos=new Set();
    v.tiles.forEach(id=>{ const t=G.tiles[id]; if(escondido(G,id)){ s+=2.8; return; } if(!t.num) return; let x=PIPS(t.num)*(t.res==='ouro'?1.3:P.peso[t.res]*G.escassez[t.res]); if(t.id===G.ladrao) x*=.5; s+=x; if(t.res!=='ouro' && prod[t.res]===0) novos.add(t.res); });
    s += novos.size*1.4;
    if(bonusIlhaValido(G,j,vk)) s += 7;
    if(v.porto){
      if(v.porto==='3:1') s += 1.1*P.porto;
      else { const depois=prod[v.porto]+v.tiles.reduce((a,id)=>a+(G.tiles[id].res===v.porto?PIPS(G.tiles[id].num):0),0); s += Math.min(3.5, depois/3.2)*P.porto; }
    }
    return s;
  },

  /* ---------- objetivos, do mais vantajoso ao menos ---------- */
  objetivos(G,j){
    const P=this.perfil(G,j), mao=G.jogadores[j].mao, prod=this.producao(G,j), out=[];
    const turnos = custo => RECURSOS.reduce((s,r)=>{ const f=Math.max(0,(custo[r]||0)-mao[r]); return s + (f ? f/Math.max(.06, prod[r]/36) : 0); },0);
    const add=(tipo,alvo,val)=>{ const c=CUSTO[tipo], t=turnos(c); out.push({tipo,alvo,val,custo:c,t,score:val/(1+t*K.t)}); };
    if(restam(G,j,'cidade')>0) lugaresCidade(G,j).forEach(vk=>{ let pp=0; G.V.get(vk).tiles.forEach(id=>{ const t=G.tiles[id]; if(t.num&&t.id!==G.ladrao) pp+=PIPS(t.num)*P.peso[t.res]; }); add('cidade',vk,(2.4+pp*.2)*P.cidade*K.cid); });
    if(restam(G,j,'aldeia')>0) lugaresAldeia(G,j).forEach(vk=>add('aldeia',vk,(2+this.valorVertice(G,j,vk)*.22)*P.aldeia*K.ald));
    const temAldeiaPronta = out.some(o=>o.tipo==='aldeia');
    if(!temAldeiaPronta && restam(G,j,'aldeia')>0){
      let ex=null;
      this.alcance(G,j).forEach(s=>{ if(!s.primeira) return; const b=this.valorVertice(G,j,s.vk), d=s.d*(s.via==='navio'?1.15:1), v=b/(d+.6); if(!ex||v>ex.v) ex={...s,bruto:b,v,dd:d}; });
      if(ex){ const ok = ex.via==='estrada' ? podeEstrada(G,j,ex.primeira) : podeNavio(G,j,ex.primeira); if(ok) add(ex.via,ex.primeira,(2+ex.bruto*.22)*P.estrada/(ex.dd+.4)*1.05*K.est); }
    }
    if(restam(G,j,'estrada')>0){
      const L=G.comprimentos||[], meu=L[j]||0, dono=G.maiorEstrada, alvoL=dono===null?5:(L[dono]+1);
      if(dono!==j && alvoL-meu<=2 && meu>=3){ const e=this.estradaQueAlonga(G,j); if(e) add('estrada',e,(2.2/(alvoL-meu))*P.estrada); }
    }
    if(exp(G,'cavaleiros')) this.objCavaleiros(G,j,add);
    if(G.baralho.length){ let v=1.25*P.carta*K.carta; const dono=G.maiorExercito, k=G.jogadores[j].cavaleiros; if(dono!==j && k>=1 && (dono===null||G.jogadores[dono].cavaleiros-k<=1)) v+=.5; add('carta',null,v); }
    out.sort((a,b)=>b.score-a.score);
    return out;
  },

  /* cavaleiros, ativação, promoção e muralhas */
  objCavaleiros(G,j,add){
    const meu=nCidades(G,j), perto=G.cav.barbaros/PASSOS_BARBAROS;
    const cidades=G.jogadores.reduce((s,p)=>s+nCidades(G,p.id),0);
    const def=G.jogadores.map(p=>forcaAtiva(G,p.id)), defesa=def.reduce((a,b2)=>a+b2,0);
    const comCidade=G.jogadores.filter(p=>nCidades(G,p.id)>0).map(p=>p.id);
    const souFraco = meu>0 && def[j]<=Math.min(...comCidade.map(i=>def[i]));
    const risco = (defesa<cidades && souFraco) ? 2 : 1;
    const minhas=meusCavaleiros(G,j), inativos=minhas.filter(([,k])=>!k.ativo);
    const urg = (.4+perto*1.6)*(meu>0?1:.35)*risco;
    const tentarDefensor = defesa>=cidades-1 && def[j]>=Math.max(...def)-1 ? .5 : 0;
    inativos.forEach(([vk])=>add('ativar',vk,(1.1*urg+tentarDefensor)*(perto>=.4?1:.5)));
    if(inativos.length===0 || minhas.length<2){ const l=lugaresDe(G,j,podeCavaleiro); if(l.length){ const vk=l.sort((a,b2)=>G.V.get(b2).tiles.length-G.V.get(a).tiles.length)[0]; add('cavaleiro',vk,1.3*urg+tentarDefensor); } }
    minhas.filter(([vk])=>podePromover(G,j,vk)).slice(0,1).forEach(([vk])=>add('promover',vk,.7*urg));
    if(meu>0){ const l=lugaresDe(G,j,podeMuralha); if(l.length) add('muralha',l[0],(total(G.jogadores[j].mao)>=6?1.2:.6)+(perto>.6&&souFraco?.8:0)); }
  },

  /* valor de cada recurso agora (para trocar e descartar) */
  valores(G,j){
    const mao=G.jogadores[j].mao, objs=this.objetivos(G,j), top=objs[0], prod=this.producao(G,j), P=this.perfil(G,j);
    const v={};
    RECURSOS.forEach(r=>{
      const c=top?(top.custo[r]||0):0;
      let x = c>mao[r] ? 2.3 : c>0 ? 1.4 : .85 - Math.min(.45,Math.max(0,mao[r]-1)*.12);
      if(objs[1] && (objs[1].custo[r]||0)>mao[r]) x+=.35;
      if(prod[r]<3) x*=1.18;
      x*=P.peso[r];
      v[r]=x;
    });
    return v;
  },
  valorTroca(G,j,dar,rec){
    const v=this.valores(G,j), mao=G.jogadores[j].mao;
    let s=0;
    RECURSOS.forEach(r=>{ for(let i=0;i<(rec[r]||0);i++) s+=v[r]*Math.pow(.8,i); });
    RECURSOS.forEach(r=>{ for(let i=0;i<(dar[r]||0);i++){ const sobra=mao[r]-i; s-=v[r]*(sobra<=1?1.25:1); } });
    return s;
  },

  /* ---------- a melhor jogada agora ---------- */
  melhorAcao(G,j){
    const P=G.jogadores[j], mao=P.mao, objs=this.objetivos(G,j);
    if(!objs.length) return null;
    const top=objs[0];
    for(const o of objs){
      if(o.score < top.score*K.top) break;
      if(temRec(mao,o.custo)) return {tipo:o.tipo, alvo:o.alvo, trocas:[]};
    }
    // troca com o banco rumo ao objetivo principal
    const sobra=r=>mao[r]-(top.custo[r]||0);
    for(const r of RECURSOS){
      if((top.custo[r]||0)<=mao[r] || !G.banco[r]) continue;
      const opc=RECURSOS.filter(x=>x!==r && sobra(x)>=taxa(G,j,x)).sort((a,b)=>sobra(b)/taxa(G,j,b)-sobra(a)/taxa(G,j,a));
      if(K.bancoSoCompleta){ const falta=RECURSOS.reduce((s,y)=>s+Math.max(0,(top.custo[y]||0)-mao[y]),0); if(falta>1) return null; }
      if(opc.length){ const x=opc[0], dar=vazio(), rec=vazio(); dar[x]=taxa(G,j,x); rec[r]=1; return {tipo:'banco', trocas:[{dar,rec}]}; }
    }
    return null;
  },
  /* fim do turno com mão cheia: gasta para não perder metade no 7 */
  aliviarMao(G,j){
    const mao=G.jogadores[j].mao; if(!K.alivia || total(mao)<=7) return null;
    const objs=this.objetivos(G,j);
    for(const o of objs){ if(temRec(mao,o.custo)) return {tipo:o.tipo, alvo:o.alvo, trocas:[]}; }
    if(G.baralho.length && temRec(mao,CUSTO.carta)) return {tipo:'carta', alvo:null, trocas:[]};
    return null;
  },

  estradaQueAlonga(G,j){
    const antes=estradaMaisLonga(G,j); let best=null, bl=antes;
    lugaresEstrada(G,j).forEach(ek=>{ G.estr[ek]=j; const l=estradaMaisLonga(G,j); delete G.estr[ek]; if(l>bl){bl=l;best=ek;} });
    return best;
  },

  /* ---------- propor troca aos outros ---------- */
  proposta(G,j){
    const P=G.jogadores[j], mao=P.mao, top=this.objetivos(G,j)[0]; if(!top) return null;
    const falta=[]; RECURSOS.forEach(r=>{ const f=(top.custo[r]||0)-mao[r]; if(f>0) falta.push([r,f]); });
    const nFalta=falta.reduce((s,[,f])=>s+f,0);
    if(!falta.length || nFalta>2) return null;
    const sobra=r=>mao[r]-(top.custo[r]||0);
    const sobras=RECURSOS.filter(r=>sobra(r)>0).sort((a,b)=>sobra(b)-sobra(a));
    if(!sobras.length) return null;
    const dar=vazio(), rec=vazio(); rec[falta[0][0]]=1; dar[sobras[0]]=1;
    return {dar,rec};
  },
  provavelTem(G,k,r){ const p=G.jogadores[k].pub; return p[r]>0 || (p.unk>0 && this.producao(G,k)[r]>0) || (total(G.jogadores[k].mao)>=3 && this.producao(G,k)[r]>0); },

  /* ---------- responder a uma proposta ----------
     j dá `dar` e recebe `rec`; `de` propôs */
  responder(G,j,de,dar,rec){
    if(!temRec(G.jogadores[j].mao,dar)) return {tipo:'recusa'};
    const P=this.perfil(G,j), vpDe=pontos(G,de,true), vpEu=pontos(G,j,true);
    if(vpDe>=META-2) return {tipo:'recusa'};
    let margem=P.margem + (vpDe>=vpEu+2 ? .6 : 0) + (vpDe>=7?.4:0);
    const net=this.valorTroca(G,j,dar,rec);
    if(net>margem) return {tipo:'aceita'};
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

  /* ---------- nuvem ---------- */
  ladrao(G,j){
    const vps=G.jogadores.map(p=>pontos(G,p.id,true)), lider=Math.max(...vps.filter((_,i)=>i!==j));
    let best=null, bs=-1e9;
    G.tiles.forEach(t=>{
      if(!podeNuvemEm(G,j,t.id)) return;
      let s=0, vit=false;
      G.V.forEach(v=>{ if(!v.tiles.includes(t.id)) return; const e=G.edif[v.key]; if(!e) return; const m=e.tipo==='cidade'?2:1;
        if(e.j===j) s-=PIPS(t.num)*m*2.5;
        else { const w=.6+vps[e.j]*.18+(vps[e.j]===lider?.5:0); s+=PIPS(t.num)*m*w; if(total(G.jogadores[e.j].mao)>0) vit=true; } });
      if(vit) s+=1.2;
      s+=Math.random()*.1;
      if(s>bs){bs=s;best=t.id;}
    });
    if(best===null){ const d=G.tiles.find(t=>t.res==='deserto'&&t.id!==G.ladrao)||G.tiles.find(t=>t.id!==G.ladrao); best=d.id; bs=0; }
    this._notaNuvem=bs;
    return best;
  },
  ladraoOuPirata(G,j){
    const t=this.ladrao(G,j), sn=this._notaNuvem;
    if(!exp(G,'pirata') || G.pirata===null) return {tipo:'nuvem',t};
    let bm=null, bp=-1;
    G.mapa.mar.forEach(([q,r],m)=>{ if(m===G.pirata) return; let s=0; arestasDoHex(q,r).forEach(ek=>{ const d=G.navios[ek]; if(d!==undefined){ s+= d===j?-3:1+pontos(G,d,true)*.15; } }); if(vitimasPirata(G,j,m).length) s+=1.5; if(s>bp){bp=s;bm=m;} });
    return bm!==null && bp>=2.5 && bp>sn*.5 ? {tipo:'pirata',m:bm} : {tipo:'nuvem',t};
  },
  escolherOuro(G,j,n){
    const v=this.valores(G,j), out=[], mao={...G.jogadores[j].mao};
    for(let i=0;i<n;i++){ const r=RECURSOS.filter(x=>G.banco[x]>0).sort((a,b2)=>v[b2]/(1+(mao[b2]-G.jogadores[j].mao[b2])*.6)-v[a]/(1+(mao[a]-G.jogadores[j].mao[a])*.6))[0]||'trigo'; out.push(r); mao[r]++; }
    return out;
  },
  expulsar(G,j){
    if(!exp(G,'cavaleiros') || this.ladraoMeAtrapalha(G,j)<3) return null;
    return lugaresDe(G,j,podeExpulsar)[0]||null;
  },
  usarPeixes(G,j){
    if(!exp(G,'pescadores')) return null;
    const n=G.peixes[j]; if(n<2) return null;
    if(n>=7 && G.baralho.length) return 'carta';
    if(n>=5 && (restam(G,j,'estrada')>0) && this.alcance(G,j).some(s=>s.d>=1)) return 'estrada';
    const top=this.objetivos(G,j)[0];
    if(n>=4 && top){ const falta=RECURSOS.reduce((s,r)=>s+Math.max(0,(top.custo[r]||0)-G.jogadores[j].mao[r]),0); if(falta===1) return 'recurso'; }
    if(n>=2 && this.ladraoMeAtrapalha(G,j)>=4) return 'nuvem';
    return null;
  },
  vitima(G,j,tile){
    const vs=vitimasPossiveis(G,j,tile); if(!vs.length) return null;
    const sc=k=>pontos(G,k,true)*1.5+Math.min(8,total(G.jogadores[k].mao))*.35;
    return vs.sort((a,b)=>sc(b)-sc(a))[0];
  },
  ladraoMeAtrapalha(G,j){
    let p=0; G.V.forEach(v=>{ if(!v.tiles.includes(G.ladrao)) return; const e=G.edif[v.key]; if(e&&e.j===j) p+=PIPS(G.tiles[G.ladrao].num)*(e.tipo==='cidade'?2:1); });
    return p;
  },
  querCavaleiro(G,j){
    if(!podeJogarDev(G,j,'cavaleiro')) return false;
    if(this.ladraoMeAtrapalha(G,j)>=3) return true;
    const dono=G.maiorExercito, k=G.jogadores[j].cavaleiros+1;
    if(dono!==j && k>=3 && (dono===null || k>G.jogadores[dono].cavaleiros)) return true;
    // segura cavaleiro só se ainda não ajuda; se a mão está cheia de cavaleiros, joga
    return G.jogadores[j].dev.filter(d=>d.tipo==='cavaleiro'&&d.turno<G.turno).length>=2;
  },

  /* ---------- cartas de desenvolvimento (fora o cavaleiro) ---------- */
  devs(G,j){
    const P=G.jogadores[j], tem=t=>podeJogarDev(G,j,t);
    if(tem('monopolio')){
      let best=null, bn=0; const v=this.valores(G,j);
      RECURSOS.forEach(r=>{ const est=G.jogadores.reduce((s,p)=>s+(p.id===j?0:p.pub[r]+p.pub.unk*.15),0)*v[r]; if(est>bn){bn=est;best=r;} });
      if(best && bn>=4.5) return {tipo:'monopolio',r:best};
    }
    if(tem('fartura')){
      const top=this.objetivos(G,j)[0];
      if(top){ const falta=[]; RECURSOS.forEach(r=>{ for(let i=P.mao[r];i<(top.custo[r]||0);i++) falta.push(r); });
        if(falta.length && falta.length<=2){ const v=this.valores(G,j); while(falta.length<2) falta.push(RECURSOS.slice().sort((a,b)=>v[b]-v[a])[0]); if(G.banco[falta[0]]&&G.banco[falta[1]]) return {tipo:'fartura',rs:falta}; } }
    }
    if(tem('estradas') && (restam(G,j,'estrada')>=1||restam(G,j,'navio')>=1)){
      if(this.alcance(G,j).some(s=>s.d>=1)) return {tipo:'estradas'};
    }
    return null;
  },
  /* para a carta de 2 estradas: a melhor estrada/navio agora */
  melhorPecaGratis(G,j){
    const o=this.objetivos(G,j).find(x=>x.tipo==='estrada'||x.tipo==='navio');
    if(o) return [o.tipo,o.alvo];
    const e=this.estradaQueAlonga(G,j)||lugaresEstrada(G,j)[0]; return e?['estrada',e]:null;
  },
};

if(typeof module!=='undefined') module.exports={};
