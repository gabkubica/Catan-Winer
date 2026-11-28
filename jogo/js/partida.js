/* Terroir · fluxo da partida (sem DOM). A interface entra pelo objeto `io`. */
'use strict';

/* io esperado:
   ritmo · sleep(ms) · mudou() · animarDados(d1,d2) · producao(soma,ganhos) · nuvem(tile)
   humanoFundacao(j) · humanoTurno(j) · humanoDescarte(j,n) · humanoLadrao(j) · humanoOferta(j,de,dar,rec)
*/
const IA = (G,j) => G.jogadores[j].ia || Bot;

async function executarPartida(G, io, retomar=false){
  const n=G.jogadores.length, ordem=G.ordem;
  const seq=ordem.concat(ordem.slice().reverse());
  for(let i=0;i<seq.length && !retomar;i++){
    const j=seq[i]; G.vez=j; G.etapaFundacao = i<n?1:2; io.mudou();
    if(G.jogadores[j].bot){
      await io.sleep(io.ritmo*1.1);
      const vk=IA(G,j).fundacao(G,j); construir(G,j,'aldeia',vk,{fundacao:true});
      if(G.etapaFundacao===2){ const got=recursosIniciais(G,j,vk); io.producao(0, G.jogadores.map((p,k)=>{ const g=vazio(); if(k===j) got.forEach(r=>g[r]++); return g; })); }
      io.mudou(); await io.sleep(io.ritmo*.7);
      let pc=IA(G,j).estradaFundacao(G,j,vk); if(typeof pc==='string') pc={tipo:'estrada',ek:pc};
      if(pc) construir(G,j,pc.tipo,pc.ek,{fundacao:true});
      io.mudou();
      log(G, `${G.jogadores[j].nome} fundou uma aldeia`, j);
    } else {
      await io.humanoFundacao(j);
    }
  }
  if(!retomar){ G.fase='jogo'; G.rodada=1; log(G,'A partida começou!'); }
  let idx = retomar ? Math.max(0,ordem.indexOf(G.vez)) : 0, continuar=retomar;
  while(G.vencedor===null){
    const j=ordem[idx];
    if(!continuar){ G.vez=j; G.turno++; G.devJogada=false; G.rolou=false; G.dados=null; G.emProcesso=false;
      if(idx===0 && G.turno>1) G.rodada++; }
    continuar=false;
    io.mudou();
    if(G.jogadores[j].bot) await (G.jogadores[j].turnoFn || turnoBot)(G,j,io);
    else await io.humanoTurno(j);
    checarVitoria(G);
    if(G.vencedor!==null || G.rodada>200) break;
    idx=(idx+1)%n;
  }
  io.mudou();
  return G.vencedor;
}

/* rolar: anima, produz e resolve o 7 */
async function rolarDados(G,j,io){
  G.emProcesso=true;
  let d1, d2, ev=null;
  if(exp(G,'eventos')){ const c=tirarCarta(G); d1=c.d1; d2=c.d2; ev=c.ev; } else { d1=d6(); d2=d6(); }
  G.dadoEvento = exp(G,'cavaleiros') ? (d6()<=2?'navio':'nada') : null;
  await io.animarDados(d1,d2,G.dadoEvento);
  registrarDados(G,d1,d2);
  const s=d1+d2;
  if(G.dadoEvento==='navio'){ const at=avancarBarbaros(G); io.mudou(); if(at) await io.sleep(io.ritmo*1.6); }
  if(s===7){ io.mudou(); await resolverSete(G,j,io); }
  else {
    const g=produzir(G,s); G.geada=false; io.producao(s,g);
    for(const p of G.jogadores){ const n=g[p.id].ouro||0; if(!n) continue;
      const rs = p.bot ? IA(G,p.id).escolherOuro(G,p.id,n) : await io.humanoOuro(p.id,n);
      rs.forEach(r=>receber(G,p.id,r)); log(G, `${p.nome} tirou ${n} do rio de ouro`, p.id); io.mudou(); }
    pescar(G,s);
  }
  if(ev){ aplicarEvento(G,ev); }
  G.emProcesso=false;
  io.mudou();
}
async function resolverSete(G,j,io){
  for(const {j:k,n} of descartesNecessarios(G)){
    if(G.jogadores[k].bot) descartar(G,k,IA(G,k).descarte(G,k,n));
    else descartar(G,k, await io.humanoDescarte(k,n));
    io.mudou();
  }
  if(!nuvemLiberada(G)){ log(G,'A nuvem só se move depois do primeiro ataque bárbaro'); return; }
  await moverNuvem(G,j,io);
}
async function moverNuvem(G,j,io){
  if(!nuvemLiberada(G)){ log(G,'A nuvem só se move depois do primeiro ataque bárbaro'); return; }
  G.emProcesso=true;
  if(G.jogadores[j].bot){
    await io.sleep(io.ritmo*.6);
    const esc = IA(G,j).ladraoOuPirata ? IA(G,j).ladraoOuPirata(G,j) : {tipo:'nuvem', t:IA(G,j).ladrao(G,j)};
    if(esc.tipo==='pirata'){ moverPirata(G,j,esc.m); io.mudou(); await io.sleep(io.ritmo*.9);
      const vs=vitimasPirata(G,j,esc.m); if(vs.length){ const v=vs.sort((a,b)=>pontos(G,b,true)-pontos(G,a,true))[0]; roubar(G,j,v); } }
    else { const t=esc.t; moverLadrao(G,j,t); io.nuvem(t); io.mudou(); await io.sleep(io.ritmo*.9);
      const v=IA(G,j).vitima(G,j,t); if(v!==null) roubar(G,j,v); }
  } else {
    await io.humanoLadrao(j);
  }
  G.emProcesso=false;
  io.mudou();
}

/* ---------- turno de um bot ---------- */
async function turnoBot(G,j,io){
  const R=io.ritmo;
  await io.sleep(R*.6);
  if(!G.rolou){
    if(Bot.querCavaleiro(G,j)){ G.emProcesso=true; jogarCavaleiroInicio(G,j); io.mudou(); await moverNuvem(G,j,io); }
    if(G.vencedor!==null) return;
    await rolarDados(G,j,io);
  }
  await io.sleep(R*.5);
  let propostas=0, bancos=0;
  for(let it=0; it<25 && G.vencedor===null; it++){
    if(!G.devJogada){
      if(Bot.querCavaleiro(G,j)){ G.emProcesso=true; jogarCavaleiroInicio(G,j); io.mudou(); await moverNuvem(G,j,io); continue; }
      const d=Bot.devs(G,j);
      if(d){
        if(d.tipo==='monopolio') jogarMonopolio(G,j,d.r);
        else if(d.tipo==='fartura') jogarFartura(G,j,d.rs[0],d.rs[1]);
        else if(d.tipo==='estradas'){ gastarDev(G,j,'estradas');
          for(let k=0;k<2;k++){ const pc=Bot.melhorPecaGratis(G,j); if(!pc) break; const [t,ek]=pc;
            if(t==='estrada' ? podeEstrada(G,j,ek) : podeNavio(G,j,ek)){ construir(G,j,t,ek,{gratis:true}); io.mudou(); await io.sleep(R*.5); } }
        }
        io.mudou(); await io.sleep(R*.6); continue;
      }
    }
    if(exp(G,'cavaleiros')){ const k=Bot.expulsar(G,j); if(k){ G.emProcesso=true; G.cav.knights[k].ativo=false; log(G, `${G.jogadores[j].nome} mandou um cavaleiro espantar a nuvem`, j, 'grande'); io.mudou(); await moverNuvem(G,j,io); continue; } }
    if(exp(G,'pescadores')){ const op=Bot.usarPeixes(G,j); if(op){ await usarPeixesBot(G,j,op,io); io.mudou(); await io.sleep(R*.6); continue; } }
    let a=Bot.melhorAcao(G,j);
    if(a && a.tipo==='banco' && (bancos>=4 || propostas<K.propostas && Bot.proposta(G,j))) a=null;
    if(a){ if(a.tipo==='banco') bancos++;
      for(const t of a.trocas){ if(!validaTrocaBanco(G,j,t.dar,t.rec)) break; trocarBanco(G,j,t.dar,t.rec); io.mudou(); await io.sleep(R*.4); }
      if(a.tipo==='banco'){ io.mudou(); continue; }
      if(!temRec(G.jogadores[j].mao,CUSTO[a.tipo])) break;
      if(a.tipo==='carta') comprarCarta(G,j); else construir(G,j,a.tipo,a.alvo);
      io.mudou(); await io.sleep(R*.8); continue;
    }
    if(propostas<K.propostas){
      const of=Bot.proposta(G,j);
      if(of){ propostas++; if(await oferecer(G,j,of.dar,of.rec,io)){ io.mudou(); await io.sleep(R*.6); continue; } continue; }
    }
    const al=Bot.aliviarMao(G,j);
    if(al){ if(al.tipo==='carta') comprarCarta(G,j); else construir(G,j,al.tipo,al.alvo); io.mudou(); await io.sleep(R*.6); continue; }
    break;
  }
  await io.sleep(R*.4);
}

/* bot oferece `dar` por `rec` a quem provavelmente tem */
async function oferecer(G,j,dar,rec,io){
  const P=G.jogadores[j], r=RECURSOS.find(x=>rec[x]), s=RECURSOS.find(x=>dar[x]);
  const alvos=G.ordem.filter(k=>k!==j && Bot.provavelTem(G,k,r));
  if(!alvos.length) return false;
  log(G, `${P.nome} oferece ${dar[s]} ${NOME_RES[s]} por 1 ${NOME_RES[r]}`, j);
  io.mudou();
  // bots respondem primeiro (é rápido); o humano só é chamado se nenhum bot topar
  for(const k of alvos.filter(k=>G.jogadores[k].bot)){
    const resp=IA(G,k).responder(G,k,j,rec,dar);
    if(resp.tipo==='aceita'){ trocarJogadores(G,j,k,dar,rec); return true; }
  }
  for(const k of alvos.filter(k=>!G.jogadores[k].bot)){
    if(!temRec(G.jogadores[k].mao,rec)) continue;
    const resp=await io.humanoOferta(k,j,dar,rec);
    if(resp==='aceita' && temRec(G.jogadores[k].mao,rec) && temRec(P.mao,dar)){ trocarJogadores(G,j,k,dar,rec); return true; }
  }
  return false;
}

/* peixes de um bot */
async function usarPeixesBot(G,j,op,io){
  gastarPeixes(G,j,op);
  if(op==='nuvem'){ const d=G.tiles.find(t=>t.res==='deserto'); G.ladrao=d?d.id:G.ladrao; }
  else if(op==='roubar'){ const vs=G.jogadores.filter(p=>p.id!==j&&total(p.mao)>0).map(p=>p.id).sort((a,b)=>pontos(G,b,true)-pontos(G,a,true)); if(vs.length) roubar(G,j,vs[0]); }
  else if(op==='recurso'){ const r=Bot.escolherOuro(G,j,1)[0]; receber(G,j,r); }
  else if(op==='estrada'){ const pc=Bot.melhorPecaGratis(G,j); if(pc){ const [t,ek]=pc; if(t==='estrada'?podeEstrada(G,j,ek):podeNavio(G,j,ek)) construir(G,j,t,ek,{gratis:true}); } }
  else if(op==='carta'){ if(G.baralho.length){ G.jogadores[j].dev.push({tipo:G.baralho.pop(),turno:G.turno}); checarVitoria(G); } }
}
