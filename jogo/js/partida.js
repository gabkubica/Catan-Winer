/* Terroir · fluxo da partida (sem DOM). A interface entra pelo objeto `io`. */
'use strict';

/* io esperado:
   sleep(ms) · mudou() · animarDados(d1,d2) · producao(soma,ganhos) · nuvem(tile)
   humanoFundacao(j,etapa) · humanoTurno(j) · humanoDescarte(j,n) · humanoLadrao(j) · humanoOferta(j,de,dar,rec)
*/

async function executarPartida(G, io){
  const n=G.jogadores.length, ordem=G.ordem;
  const seq=ordem.concat(ordem.slice().reverse());
  for(let i=0;i<seq.length;i++){
    const j=seq[i]; G.vez=j; G.etapaFundacao = i<n?1:2; io.mudou();
    if(G.jogadores[j].bot){
      await io.sleep(io.ritmo*1.1);
      const vk=Bot.fundacao(G,j); construir(G,j,'aldeia',vk,{fundacao:true});
      if(G.etapaFundacao===2){ const got=recursosIniciais(G,j,vk); io.producao(0, G.jogadores.map((p,k)=>{ const g=vazio(); if(k===j) got.forEach(r=>g[r]++); return g; })); }
      io.mudou(); await io.sleep(io.ritmo*.7);
      const ek=Bot.estradaFundacao(G,j,vk); construir(G,j,'estrada',ek,{fundacao:true}); io.mudou();
      log(G, `${G.jogadores[j].nome} fundou uma aldeia`, j);
    } else {
      await io.humanoFundacao(j);
    }
  }
  G.fase='jogo'; G.rodada=1;
  log(G,'A partida começou!');
  let idx=0;
  while(G.vencedor===null){
    const j=ordem[idx]; G.vez=j; G.turno++; G.devJogada=false; G.rolou=false; G.dados=null;
    if(idx===0 && G.turno>1) G.rodada++;
    io.mudou();
    if(G.jogadores[j].bot) await turnoBot(G,j,io);
    else await io.humanoTurno(j);
    checarVitoria(G);
    if(G.vencedor!==null) break;
    idx=(idx+1)%n;
  }
  io.mudou();
  return G.vencedor;
}

/* rolar: anima, produz e resolve o 7 */
async function rolarDados(G,j,io){
  const d1=d6(), d2=d6();
  await io.animarDados(d1,d2);
  registrarDados(G,d1,d2);
  const s=d1+d2;
  if(s===7){ io.mudou(); await resolverSete(G,j,io); }
  else { const g=produzir(G,s); io.producao(s,g); }
  io.mudou();
}
async function resolverSete(G,j,io){
  for(const {j:k,n} of descartesNecessarios(G)){
    if(G.jogadores[k].bot) descartar(G,k,Bot.descarte(G,k,n));
    else descartar(G,k, await io.humanoDescarte(k,n));
    io.mudou();
  }
  await moverNuvem(G,j,io);
}
async function moverNuvem(G,j,io){
  if(G.jogadores[j].bot){
    await io.sleep(io.ritmo*.6);
    const t=Bot.ladrao(G,j); moverLadrao(G,j,t); io.nuvem(t); io.mudou(); await io.sleep(io.ritmo*.9);
    const v=Bot.vitima(G,j,t); if(v!==null) roubar(G,j,v);
  } else {
    await io.humanoLadrao(j);
  }
  io.mudou();
}

/* ---------- turno de um bot ---------- */
async function turnoBot(G,j,io){
  const P=G.jogadores[j], R=io.ritmo;
  await io.sleep(R*.6);
  if(Bot.querCavaleiro(G,j)){ jogarCavaleiroInicio(G,j); io.mudou(); await moverNuvem(G,j,io); }
  if(G.vencedor!==null) return;
  await rolarDados(G,j,io);
  await io.sleep(R*.5);
  let trocas=0, propostas=0;
  for(let it=0; it<16 && G.vencedor===null; it++){
    // cartas de desenvolvimento
    if(!G.devJogada){
      if(Bot.querCavaleiro(G,j)){ jogarCavaleiroInicio(G,j); io.mudou(); await moverNuvem(G,j,io); continue; }
      if(await devsBot(G,j,io)) { io.mudou(); await io.sleep(R*.6); continue; }
    }
    const objs=Bot.objetivos(G,j);
    if(!objs.length) break;
    const top=objs[0];
    let fez=false;
    for(const o of objs){
      if(o.score < top.score*.6) break;
      if(temRec(P.mao,o.custo)){
        if(o.tipo==='carta') comprarCarta(G,j); else construir(G,j,o.tipo,o.alvo);
        fez=true; break;
      }
    }
    if(fez){ io.mudou(); await io.sleep(R*.8); continue; }
    if(trocas<4){ trocas++; const t=await trocaBot(G,j,top,io,propostas); if(t){ if(t==='proposta') propostas++; io.mudou(); await io.sleep(R*.6); continue; } }
    break;
  }
  await io.sleep(R*.4);
}

async function devsBot(G,j,io){
  const P=G.jogadores[j], tem=t=>podeJogarDev(G,j,t);
  if(tem('monopolio')){
    let best=null, bn=0; const v=Bot.valores(G,j);
    RECURSOS.forEach(r=>{ const est=G.jogadores.reduce((s,p)=>s+(p.id===j?0:p.pub[r]+p.pub.unk*.15),0)*v[r]; if(est>bn){bn=est;best=r;} });
    if(best && bn>=4.5){ jogarMonopolio(G,j,best); return true; }
  }
  if(tem('fartura')){
    const top=Bot.objetivos(G,j)[0];
    if(top){ const falta=[]; RECURSOS.forEach(r=>{ for(let i=P.mao[r];i<(top.custo[r]||0);i++) falta.push(r); });
      if(falta.length && falta.length<=2){ const v=Bot.valores(G,j); while(falta.length<2) falta.push(RECURSOS.slice().sort((a,b)=>v[b]-v[a])[0]); if(G.banco[falta[0]]&&G.banco[falta[1]]){ jogarFartura(G,j,falta[0],falta[1]); return true; } } }
  }
  if(tem('estradas') && restam(G,j,'estrada')>=1){
    const ex=Bot.expansao(G,j);
    if(ex && ex.dist>=1){ gastarDev(G,j,'estradas');
      for(let k=0;k<2;k++){ const e2=Bot.expansao(G,j); let ek=e2&&e2.primeira; if(!ek){ ek=Bot.estradaQueAlonga(G,j)||lugaresEstrada(G,j)[0]; } if(ek && podeEstrada(G,j,ek)) { construir(G,j,'estrada',ek,{gratis:true}); io.mudou(); await io.sleep(io.ritmo*.5);} }
      return true; }
  }
  return false;
}

/* troca do bot rumo ao objetivo `top` */
async function trocaBot(G,j,top,io,propostas){
  const P=G.jogadores[j], mao=P.mao;
  const falta=[]; RECURSOS.forEach(r=>{ const f=(top.custo[r]||0)-mao[r]; if(f>0) falta.push([r,f]); });
  if(!falta.length) return null;
  const sobra=r=>mao[r]-(top.custo[r]||0);
  // 1) banco/porto
  for(const [rf] of falta){
    const opc=RECURSOS.filter(r=>r!==rf && sobra(r)>=taxa(G,j,r)).sort((a,b)=>sobra(b)/taxa(G,j,b)-sobra(a)/taxa(G,j,a));
    if(opc.length && G.banco[rf]>0){ const r=opc[0], t=taxa(G,j,r); const dar=vazio(), rec=vazio(); dar[r]=t; rec[rf]=1; trocarBanco(G,j,dar,rec); return 'banco'; }
  }
  // 2) proposta aos outros: só se faltar pouco
  const nFalta=falta.reduce((s,[,f])=>s+f,0);
  if(propostas>=1 || nFalta>2) return null;
  const sobras=RECURSOS.filter(r=>sobra(r)>0).sort((a,b)=>sobra(b)-sobra(a));
  if(!sobras.length) return null;
  const rf=falta[0][0], dar=vazio(), rec=vazio(); rec[rf]=1; dar[sobras[0]]=1;
  if(sobra(sobras[0])>=3 && Bot.perfil(G,j).margem<.2){ /* oferta generosa */ }
  log(G, `${P.nome} quer trocar ${NOME_RES[sobras[0]]} por ${NOME_RES[rf]}`, j);
  io.mudou();
  // ordem: humano primeiro (se existir), depois bots
  const outros=G.ordem.filter(k=>k!==j);
  for(const k of outros.filter(k=>!G.jogadores[k].bot)){
    if(!temRec(G.jogadores[k].mao,rec)) continue;
    const resp=await io.humanoOferta(k,j,dar,rec);
    if(resp==='aceita' && temRec(G.jogadores[k].mao,rec) && temRec(mao,dar)){ trocarJogadores(G,j,k,dar,rec); return 'proposta'; }
  }
  for(const k of outros.filter(k=>G.jogadores[k].bot)){
    const r=Bot.responder(G,k,j,rec,dar);
    if(r.tipo==='aceita'){ trocarJogadores(G,j,k,dar,rec); return 'proposta'; }
  }
  return 'proposta';
}
