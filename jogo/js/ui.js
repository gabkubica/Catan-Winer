/* Terroir · interface: tabuleiro, painel lateral, mão, dados 3D, nuvem e janelas */
'use strict';

const $ = id => document.getElementById(id);
const HUMANO = 0;
const R = 60;
const PESSOAS = [
  {nome:'Você',        bot:false, cor:'rosa',   av:0},
  {nome:'Sommelier',   bot:true,  cor:'azul',   av:1, perfil:'sommelier'},
  {nome:'Mercadora',   bot:true,  cor:'preto',  av:2, perfil:'mercadora'},
  {nome:'Desbravador', bot:true,  cor:'branco', av:3, perfil:'desbravador'},
  {nome:'Colheiteira', bot:true,  cor:'laranja', av:0, perfil:'estrategista'},
  {nome:'Tanoeiro',    bot:true,  cor:'turquesa',av:1, perfil:'sommelier'},
];
let G = null, IO = null;
const U = { modo:null, resolve:null, fimTurno:null, origem:null, gratis:0, ocupado:false, abertos:new Set([]),
            vistos:new Set(), chips:[], realce:null, sombraDe:null, ritmo:700, ultimoRoubo:-1,
            ini:{formato:'classico', seed: aleatorio(1679616), ritmo:700, navios:null, n:4, exp:{}} };
const corDe = j => PLAYERS[G.jogadores[j].cor];
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const cel = () => window.matchMedia('(max-width: 760px)').matches;

/* ---------- fundo ---------- */
(function(){ const Rr=rngSeed(5); let o=''; for(let i=0;i<54;i++) o+=pill(Rr.rr(0,1440),Rr.rr(0,900),Rr.rr(40,110),8,i%3?'#2f5d99':'#3f74b8'); o+=birds(3,180,820,6,'#9dbde4'); $('ondas').innerHTML=o; })();
$('marca').innerHTML = `<svg viewBox="0 0 36 36" width="34" height="34"><rect x="1" y="1" width="34" height="34" rx="10" fill="#7a1f35" stroke="#221c1e" stroke-width="2"/><path d="${hexPath(18,19,12,3)}" fill="#fffaf2"/><circle cx="18" cy="21" r="5" fill="#e0563b"/><rect x="9" y="22" width="18" height="6" fill="#fffaf2"/></svg>Terroir`;

/* =========================================================
   TABULEIRO
   ========================================================= */
let B = null; // geometria do tabuleiro atual
function geometria(mapa, Rr){
  const pts=[];
  mapa.tiles.forEach(t=>{ const [x,y]=hx(t.q,t.r); pts.push([x-1,y-1.15],[x+1,y+1.15]); });
  mapa.portos.forEach(p=>{ const [tx,ty]=hx(p.q,p.r), mx=(p.a[0]+p.b[0])/2, my=(p.a[1]+p.b[1])/2, dx=mx-tx, dy=my-ty, L=Math.hypot(dx,dy); pts.push([mx+dx/L*1.22,my+dy/L*1.22]); });
  const mnx=Math.min(...pts.map(p=>p[0])), mxx=Math.max(...pts.map(p=>p[0])), mny=Math.min(...pts.map(p=>p[1])), mxy=Math.max(...pts.map(p=>p[1]));
  if(mapa.navios) (mapa.mar||[]).forEach(([q,r])=>{ const [x,y]=hx(q,r); pts.push([x-.75,y-.8],[x+.75,y+.8]); });
  const pad=.08, W=(mxx-mnx+pad*2)*Rr, H=(mxy-mny+pad*2)*Rr, ox=(-mnx+pad)*Rr, oy=(-mny+pad)*Rr;
  return {W,H,ox,oy,R:Rr,P:(x,y)=>[ox+x*Rr, oy+y*Rr]};
}
function ficha(t,x,y,Rr){
  const hot=t.num===6||t.num===8, pips=PIPS(t.num), rr=Rr*.28, tc=hot?'#d23a2a':'#221c1e';
  let o=circ(x,y,rr+Rr*.035,'#221c1e')+circ(x,y,rr,CREAM);
  o+=`<text x="${f(x)}" y="${f(y+rr*.22)}" text-anchor="middle" class="num" style="font-size:${f(rr*(hot?1.08:.95))}px" fill="${tc}">${t.num}</text>`;
  for(let k=0;k<pips;k++) o+=circ(x+(k-(pips-1)/2)*rr*.24,y+rr*.6,rr*.08,tc);
  return o;
}
function desenharBase(mapa, Rr, pre='b'){
  const g=geometria(mapa,Rr), P=g.P, gr=pre+'gr';
  let defs=grainDef(gr,7), o='';
  if(mapa.navios) mapa.mar.forEach(([q,r])=>{ const [x,y]=P(...hx(q,r)); o+=`<path d="${hexPath(x,y,Rr-3,Rr*.12)}" fill="#2b5a95" fill-opacity=".55" stroke="#4f86c9" stroke-opacity=".5" stroke-width="1.5"/>`; });
  mapa.tiles.forEach(t=>{ const [x,y]=P(...hx(t.q,t.r)); o+=`<path d="${hexPath(x,y,Rr*1.2,Rr*.22)}" fill="#f3e6cc"/>`; });
  mapa.tiles.forEach(t=>{ const [x,y]=P(...hx(t.q,t.r)); o+=`<path d="${hexPath(x,y,Rr*1.08,Rr*.16)}" fill="#e8d6b0"/>`; });
  mapa.portos.forEach(p=>o+=desenhaPorto(p,Rr,g.ox,g.oy,mapa));
  mapa.tiles.forEach(t=>{ const [x,y]=P(...hx(t.q,t.r)), id=`${pre}h${t.id}`;
    defs+=`<clipPath id="${id}"><path d="${hexPath(x,y,Rr-1.5,Rr*.1)}"/></clipPath>`;
    o+=`<g clip-path="url(#${id})"><g transform="translate(${f(x-Rr)} ${f(y-Rr)})">${cenaF(t.res,2*Rr,2*Rr,t.id+1)}</g><rect x="${f(x-Rr)}" y="${f(y-Rr)}" width="${f(2*Rr)}" height="${f(2*Rr)}" filter="url(#${gr})"/></g>`; });
  mapa.tiles.forEach(t=>{ if(!t.num) return; const [x,y]=P(...hx(t.q,t.r)); o+=ficha(t,x,y+Rr*.3,Rr); });
  (mapa.pesqueiros||[]).forEach(p=>{ const [tx,ty]=hx(p.q,p.r), mx=(p.a[0]+p.b[0])/2, my=(p.a[1]+p.b[1])/2, dx=mx-tx, dy=my-ty, L=Math.hypot(dx,dy); const [X,Y]=P(mx+dx/L*.62,my+dy/L*.62);
    [p.a,p.b].forEach(v=>{ const [vx,vy]=P(...v); o+=`<path d="M${f(vx)} ${f(vy)}L${f(X)} ${f(Y)}" stroke="#9dbde4" stroke-width="2.5" stroke-dasharray="3 4" stroke-linecap="round"/>`; });
    o+=circ(X,Y,Rr*.3,'#221c1e')+circ(X,Y,Rr*.26,'#3f74b8')+peixeSVG(X-Rr*.02,Y-Rr*.07,Rr*.13);
    const hot=p.num===6||p.num===8; o+=`<text x="${f(X)}" y="${f(Y+Rr*.17)}" text-anchor="middle" class="num" style="font-size:${f(Rr*.15)}px" fill="${hot?'#f7c6b8':'#fffaf2'}">${p.num}</text>`; });
  return {g, defs, o};
}
function montarTabuleiro(){
  const {g,defs,o}=desenharBase(G.mapa,R,'t');
  B=g;
  const s=R*.17;
  const gotas=[0,1,2,3].map(k=>`<rect class="gota" x="${f(-R*.24+k*R*.16)}" y="${f(-R*.04)}" width="${f(R*.045)}" height="${f(R*.13)}" rx="${f(R*.02)}" fill="#9dbde4" style="animation-delay:${k*.23}s"/>`).join('');
  const raio=`<path class="raio" d="M${f(R*.05)} ${f(-R*.05)}L${f(-R*.06)} ${f(R*.14)}L${f(R*.03)} ${f(R*.14)}L${f(-R*.05)} ${f(R*.32)}L${f(R*.14)} ${f(R*.08)}L${f(R*.05)} ${f(R*.08)}L${f(R*.12)} ${f(-R*.05)}Z" fill="#efc96e" stroke="#221c1e" stroke-width="2" stroke-linejoin="round"/>`;
  const nuvem=`<g id="nuvem"><g class="flutua">${gotas}${raio}${cloud(-1.2*s-R*.03,-R*.2,s*1.1,'#fffaf2')}${cloud(-1.2*s,-R*.2,s,'#221c1e')}${cloud(-1.2*s+R*.03,-R*.215,s*.55,'#3a3033')}</g></g>`;
  const svg=$('tab');
  svg.setAttribute('viewBox',`0 0 ${f(g.W)} ${f(g.H)}`);
  const pir = G.exp&&G.exp.pirata ? `<g id="pirata"><g class="flutua" style="animation-delay:-1.3s">${piratSVG(R*.62)}</g></g>` : '';
  svg.innerHTML=`<defs>${defs}</defs><g id="g-base">${o}</g><g id="g-nevoa"></g><g id="g-apaga"></g><g id="g-sombra"></g><g id="g-realce"></g><g id="g-pecas"></g><g id="g-alvos"></g>${nuvem}${pir}`;
  U.nevoaDe=null;
  const nv=$('nuvem'); nv.style.transition='none'; posNuvem(); nv.getBoundingClientRect(); nv.style.transition='';
  U.vistos=new Set(); U.sombraDe=null;
}
/* meio de uma aresta, puxado para o lado do mar; ângulo da aresta */
function meioMar(ek){
  const e=G.E.get(ek), a=G.V.get(e.a), b=G.V.get(e.b); let mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
  if(e.tiles.length===1){ const t=G.tiles[e.tiles[0]], [tx,ty]=hx(t.q,t.r), dx=mx-tx, dy=my-ty, L=Math.hypot(dx,dy); mx+=dx/L*.2; my+=dy/L*.2; }
  const [x,y]=B.P(mx,my); return [x,y,Math.atan2(b.y-a.y,b.x-a.x)];
}
function navioSVG(x,y,s,cor,traco,contorno=false){
  const hull=`M${f(x-s*.5)} ${f(y+s*.05)}L${f(x+s*.5)} ${f(y+s*.05)}L${f(x+s*.32)} ${f(y+s*.34)}L${f(x-s*.32)} ${f(y+s*.34)}Z`;
  const vela=`M${f(x-s*.02)} ${f(y-s*.55)}L${f(x-s*.02)} ${f(y-s*.02)}L${f(x-s*.4)} ${f(y-s*.02)}Z`;
  const vela2=`M${f(x+s*.06)} ${f(y-s*.45)}L${f(x+s*.06)} ${f(y-s*.02)}L${f(x+s*.34)} ${f(y-s*.02)}Z`;
  const st=`stroke="${traco}" stroke-width="${f(Math.max(1.6,s*.08))}" stroke-linejoin="round"`;
  return `<path d="${hull}" fill="${cor}" ${st}/><path d="${vela}" fill="${contorno?cor:'#fffaf2'}" ${st}/><path d="${vela2}" fill="${contorno?cor:cor}" ${st}/>`;
}
function centroTile(id){ const t=G.tiles[id]; return B.P(...hx(t.q,t.r)); }
function posNuvem(){ const [x,y]=centroTile(G.ladrao); $('nuvem').style.transform=`translate(${f(x)}px,${f(y)}px)`;
  const pr=$('pirata'); if(pr && G.pirata!==null){ const [q,r]=G.mapa.mar[G.pirata]; const [px,py]=B.P(...hx(q,r)); pr.style.transform=`translate(${f(px)}px,${f(py)}px)`; } }

function renderTabuleiro(){
  if(!B) return;
  const P=B.P;
  // sombra do terreno com a nuvem
  if(U.sombraDe!==G.ladrao || !$('g-sombra').innerHTML){
    const [x,y]=centroTile(G.ladrao), clip=`th${G.ladrao}`;
    let riscos=''; for(let i=-4;i<=4;i++) riscos+=`<path d="M${f(x+i*R*.28-R*.4)} ${f(y-R)}L${f(x+i*R*.28+R*.15)} ${f(y+R)}" stroke="#9dbde4" stroke-width="2" stroke-opacity=".35"/>`;
    $('g-sombra').innerHTML=`<g class="sombra" clip-path="url(#${clip})"><rect x="${f(x-R)}" y="${f(y-R)}" width="${f(2*R)}" height="${f(2*R)}" fill="#120e10" opacity=".66"/>${riscos}</g>`;
    U.sombraDe=G.ladrao;
  }
  posNuvem();
  // realce da rolagem
  let ap='', re='';
  if(U.realce && Date.now()-U.realce.t0<2400){
    const dl=`animation-delay:-${Date.now()-U.realce.t0}ms`;
    G.tiles.forEach(t=>{ const [x,y]=P(...hx(t.q,t.r));
      if(t.num===U.realce.s && t.id!==G.ladrao) re+=`<path d="${hexPath(x,y,R-5,R*.1)}" fill="none" stroke="#fffaf2" stroke-width="${f(R*.1)}" class="realce" style="${dl}"/>`;
      else ap+=`<path d="${hexPath(x,y,R-1.5,R*.1)}" fill="#120e10" class="apaga" style="${dl}"/>`; });
  }
  $('g-apaga').innerHTML=ap; $('g-realce').innerHTML=re;
  // peças
  let pe='';
  Object.entries(G.estr).forEach(([ek,j])=>{ const e=G.E.get(ek), a=G.V.get(e.a), b=G.V.get(e.b), c=corDe(j);
    const A=P(a.x+(b.x-a.x)*.17,a.y+(b.y-a.y)*.17), Bp=P(b.x+(a.x-b.x)*.17,b.y+(a.y-b.y)*.17);
    const novo=!U.vistos.has('e'+ek); U.vistos.add('e'+ek);
    pe+=`<g class="${novo?'novo':''}"><path d="M${f(A[0])} ${f(A[1])}L${f(Bp[0])} ${f(Bp[1])}" stroke="${c.traco}" stroke-width="${f(R*.2)}" stroke-linecap="round"/><path d="M${f(A[0])} ${f(A[1])}L${f(Bp[0])} ${f(Bp[1])}" stroke="${c.cor}" stroke-width="${f(R*.12)}" stroke-linecap="round"/></g>`; });
  Object.entries(G.edif).forEach(([vk,e])=>{ const v=G.V.get(vk), [x,y]=P(v.x,v.y), id='v'+vk+e.tipo; const novo=!U.vistos.has(id); U.vistos.add(id);
    pe+=`<g class="${novo?'novo':''}">${predioV2(x,y,G.jogadores[e.j].cor,e.tipo,R)}</g>`; });
  Object.entries(G.navios).forEach(([ek,j])=>{ const [x,y,ang]=meioMar(ek), c=corDe(j), e=G.E.get(ek), a=G.V.get(e.a), b=G.V.get(e.b); const A=P(a.x+(b.x-a.x)*.2,a.y+(b.y-a.y)*.2), Bp=P(b.x+(a.x-b.x)*.2,b.y+(a.y-b.y)*.2);
    const novo=!U.vistos.has('n'+ek); U.vistos.add('n'+ek);
    pe+=`<g class="${novo?'novo':''}"><path d="M${f(A[0])} ${f(A[1])}L${f(Bp[0])} ${f(Bp[1])}" stroke="${c.cor}" stroke-width="4" stroke-dasharray="5 5" stroke-linecap="round" opacity=".9"/>${navioSVG(x,y,R*.5,c.cor,c.traco)}</g>`; });
  if(G.cav){ Object.keys(G.cav.muralhas).forEach(vk=>{ const v=G.V.get(vk), [x,y]=P(v.x,v.y); pe=muralhaSVG(x,y,R)+pe; });
    Object.entries(G.cav.knights).forEach(([vk,k])=>{ const v=G.V.get(vk), [x,y]=P(v.x,v.y), id='k'+vk+k.nivel; const novo=!U.vistos.has(id); U.vistos.add(id); pe+=`<g class="${novo?'novo':''}">${cavaleiroSVG(x,y,G.jogadores[k.j].cor,k.nivel,k.ativo,R*.23)}</g>`; }); }
  $('g-pecas').innerHTML=pe;
  const nv=G.nevoa?[...G.nevoa].sort().join(','):'';
  if(U.nevoaDe!==nv){ U.nevoaDe=nv; $('g-nevoa').innerHTML=(G.nevoa?[...G.nevoa]:[]).map(id=>{ const t=G.tiles[id], [x,y]=P(...hx(t.q,t.r)); return nevoaSVG(x,y,R); }).join(''); }
  // alvos clicáveis
  let al='';
  const m=U.modo;
  if(m==='aldeia'||m==='fund-aldeia') lugaresAldeia(G,HUMANO,m==='fund-aldeia').forEach(vk=>{ const v=G.V.get(vk),[x,y]=P(v.x,v.y); al+=`<g class="alvo-v" data-v="${vk}"><circle cx="${f(x)}" cy="${f(y)}" r="${cel()?30:20}" fill="transparent"/><circle class="anel" cx="${f(x)}" cy="${f(y)}" r="10" fill="#fffaf2" stroke="#221c1e" stroke-width="2.5"/><circle cx="${f(x)}" cy="${f(y)}" r="3.5" fill="#e0457b"/></g>`; });
  if(m==='cidade') lugaresCidade(G,HUMANO).forEach(vk=>{ const v=G.V.get(vk),[x,y]=P(v.x,v.y); al+=`<g class="alvo-v" data-v="${vk}"><circle cx="${f(x)}" cy="${f(y)}" r="22" fill="transparent"/><circle class="anel" cx="${f(x)}" cy="${f(y)}" r="19" fill="none" stroke="#fffaf2" stroke-width="3.5" stroke-dasharray="5 4"/></g>`; });
  if(m==='estrada'||m==='fund-estrada'||m==='estrada-gratis') lugaresEstrada(G,HUMANO,m==='fund-estrada'?U.origem:null).forEach(ek=>{ const e=G.E.get(ek), a=G.V.get(e.a), b=G.V.get(e.b);
    const A=P(a.x+(b.x-a.x)*.2,a.y+(b.y-a.y)*.2), Bp=P(b.x+(a.x-b.x)*.2,b.y+(a.y-b.y)*.2), d=`M${f(A[0])} ${f(A[1])}L${f(Bp[0])} ${f(Bp[1])}`;
    al+=`<g class="alvo-e" data-e="${ek}"><path d="${d}" stroke="transparent" stroke-width="${cel()?36:24}"/><path class="tr" d="${d}" stroke="#fffaf2" stroke-opacity=".75" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 13"/></g>`; });
  if(m==='navio'||m==='fund-estrada'||m==='estrada-gratis') lugaresNavio(G,HUMANO,m==='fund-estrada'?U.origem:null).forEach(ek=>{ const [x,y]=meioMar(ek);
    al+=`<g class="alvo-e" data-n="${ek}"><circle class="tr" cx="${f(x)}" cy="${f(y)}" r="${f(R*.26)}" fill="#0e2a4f" fill-opacity=".55" stroke="#fffaf2" stroke-opacity=".85" stroke-width="2.5" stroke-dasharray="4 4"/><g opacity=".7">${navioSVG(x,y+R*.03,R*.3,'#9dbde4','#9dbde4',true)}</g></g>`; });
  const alvoV=(vk,cor='#fffaf2')=>{ const v=G.V.get(vk),[x,y]=P(v.x,v.y); return `<g class="alvo-v" data-v="${vk}"><circle cx="${f(x)}" cy="${f(y)}" r="${cel()?30:22}" fill="transparent"/><circle class="anel" cx="${f(x)}" cy="${f(y)}" r="16" fill="none" stroke="${cor}" stroke-width="3.5" stroke-dasharray="5 4"/></g>`; };
  const FV={cavaleiro:podeCavaleiro,promover:podePromover,ativar:podeAtivar,muralha:podeMuralha,expulsar:podeExpulsar};
  if(FV[m]) lugaresDe(G,HUMANO,FV[m]).forEach(vk=>al+=alvoV(vk));
  if(m==='mover-de') Object.keys(G.navios).filter(ek=>podeMoverNavio(G,HUMANO,ek)).forEach(ek=>{ const [x,y]=meioMar(ek); al+=`<g class="alvo-e" data-n="${ek}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(R*.34)}" fill="#fffaf2" fill-opacity=".15" stroke="#fffaf2" stroke-width="3" stroke-dasharray="5 4"/></g>`; });
  if(m==='mover-para') destinosNavio(G,HUMANO,U.navioOrigem).forEach(ek=>{ const [x,y]=meioMar(ek); al+=`<g class="alvo-e" data-n="${ek}"><circle class="tr" cx="${f(x)}" cy="${f(y)}" r="${f(R*.26)}" fill="#0e2a4f" fill-opacity=".55" stroke="#fffaf2" stroke-width="2.5" stroke-dasharray="4 4"/></g>`; });
  if(m==='ladrao' && G.exp.pirata && G.pirata!==null) G.mapa.mar.forEach(([q,r],i)=>{ if(i===G.pirata) return; const [x,y]=P(...hx(q,r)); al+=`<g class="alvo-t" data-m="${i}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(R*.3)}" fill="#221c1e" fill-opacity=".25" stroke="#d23a2a" stroke-width="2.5" stroke-dasharray="5 5"/></g>`; });
  if(m==='ladrao' && nuvemLiberada(G)) G.tiles.forEach(t=>{ if(!podeNuvemEm(G,HUMANO,t.id)) return; const [x,y]=P(...hx(t.q,t.r)); al+=`<g class="alvo-t" data-t="${t.id}"><path d="${hexPath(x,y,R-6,R*.1)}" fill="#fffaf2" fill-opacity=".06" stroke="#fffaf2" stroke-width="3" stroke-dasharray="7 6"/></g>`; });
  $('g-alvos').innerHTML=al;
}

/* =========================================================
   DADOS 3D
   ========================================================= */
const PIP_POS={1:[[50,50]],2:[[28,28],[72,72]],3:[[27,27],[50,50],[73,73]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[27,27],[73,27],[50,50],[27,73],[73,73]],6:[[28,25],[72,25],[28,50],[72,50],[28,75],[72,75]]};
const FACE_T={1:'translateZ(var(--h))',6:'rotateY(180deg) translateZ(var(--h))',2:'rotateY(90deg) translateZ(var(--h))',5:'rotateY(-90deg) translateZ(var(--h))',3:'rotateX(90deg) translateZ(var(--h))',4:'rotateX(-90deg) translateZ(var(--h))'};
const BASE_ROT={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
function faceSVG(n){ return `<svg viewBox="0 0 100 100">${PIP_POS[n].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${n===1?13:9.5}" fill="${n===1?'#d23a2a':'#221c1e'}"/>`).join('')}</svg>`; }
function dado3dHTML(s){ return `<div class="dado3d" style="--s:${s}px;--h:${s/2}px"><div class="cubo">${[1,2,3,4,5,6].map(n=>`<div class="face" style="transform:${FACE_T[n]}">${faceSVG(n)}</div>`).join('')}</div></div>`; }
function orientar(cubo,v,giros){
  const [bx,by]=BASE_ROT[v], rz=(Math.random()*30-15);
  cubo.style.transform=`rotateZ(${f(rz)}deg) rotateX(${bx+360*giros[0]}deg) rotateY(${by+360*giros[1]}deg)`;
}
async function animarDados(d1,d2,ev=null){
  const palco=$('palco');
  palco.classList.remove('sai');
  const dEv = ev ? `<div class="dado-ev ${ev}" id="dado-ev" title="Dado de evento">${ev==='navio'?`<svg viewBox="-20 -20 40 40" width="38" height="38">${piratSVG(26).replace(/#d23a2a/g,'#7a1f35')}</svg>`:'<span>·</span>'}</div>` : '';
  palco.innerHTML=`<div class="par">${G.exp.eventos?'<div class="etq-carta">carta de evento</div>':''}<div class="lanca a">${dado3dHTML(cel()?60:84)}</div><div class="lanca b">${dado3dHTML(cel()?60:84)}</div><div class="res" id="res-dados">${d1+d2}</div>${dEv}</div>`;
  const cubos=palco.querySelectorAll('.cubo');
  cubos.forEach(c=>{ c.style.transform=`rotateZ(${Math.random()*360}deg) rotateX(${Math.random()*360}deg) rotateY(${Math.random()*360}deg)`; });
  palco.getBoundingClientRect();
  cubos.forEach((c,i)=>{ c.classList.add('voa'); orientar(c,[d1,d2][i],[2+(Math.random()*2|0), 2+(Math.random()*2|0)]); });
  await sleep(1300);
  $('res-dados').classList.add('v'); const de=$('dado-ev'); if(de) de.classList.add('v');
  await sleep(U.ritmo>500?850:550);
  palco.classList.add('sai');
  await sleep(430);
  palco.innerHTML=''; palco.classList.remove('sai');
}
function dadoChato(n,s=34){ const P=PIP_POS[n]; return `<svg viewBox="-3 -3 106 112" width="${s}" height="${s*1.06}"><rect y="6" width="100" height="100" rx="22" fill="#221c1e"/><rect width="100" height="100" rx="22" fill="#fffaf2" stroke="#221c1e" stroke-width="5"/>${P.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${n===1?13:9.5}" fill="${n===1?'#d23a2a':'#221c1e'}"/>`).join('')}</svg>`; }

/* =========================================================
   PAINEL LATERAL
   ========================================================= */
const icoCartas = `<svg width="16" height="16" viewBox="0 0 16 16"><rect x="4.5" y="1.5" width="9" height="12" rx="2" fill="#fffaf2" stroke="#221c1e" stroke-width="1.6"/><rect x="2" y="3" width="9" height="12" rx="2" fill="#e0563b" stroke="#221c1e" stroke-width="1.6"/></svg>`;
const icoDev = `<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="1.5" width="10" height="13" rx="2" fill="#7a1f35" stroke="#221c1e" stroke-width="1.6"/>${star(8,8,3.6,'#fffaf2')}</svg>`;
const icoEspada = `<svg width="13" height="13" viewBox="0 0 13 13"><path d="M2 11 9.5 3.5M8 2h3v3M3.5 7.5l2 2" stroke="#221c1e" stroke-width="1.9" fill="none" stroke-linecap="round"/></svg>`;
const icoEstrada = `<svg width="14" height="13" viewBox="0 0 14 13"><path d="M2 10.5 12 2.5" stroke="#221c1e" stroke-width="4" stroke-linecap="round"/></svg>`;

function renderLateral(){
  $('rodada').innerHTML = G.fase==='fundacao' ? '<b>Fundação</b>' : `<b title="Ilha ${G.mapa.codigo}">Rodada ${G.rodada}</b>`;
  $('banco').innerHTML = RECURSOS.map(r=>`<span title="${RES[r].nome} no banco">${iconeV2(r,14)}${G.banco[r]}</span>`).join('')+`<span title="Cartas de desenvolvimento">${icoDev}${G.baralho.length}</span>`;
  const agora=Date.now(); U.chips=U.chips.filter(c=>agora-c.t0<2600);
  $('jogs').innerHTML = G.ordem.map(j=>{
    const p=G.jogadores[j], c=corDe(j), eu=j===HUMANO, vez=G.vez===j && G.fase!=='fim';
    const pts=pontos(G,j,!eu), perf=p.bot?(PERFIS[p.perfil]||{}).estilo:'você';
    const chips=[]; if(G.maiorEstrada===j) chips.push(`<span class="chip ouro">${icoEstrada}Maior estrada</span>`); if(G.maiorExercito===j) chips.push(`<span class="chip ouro">${icoEspada}Maior exército</span>`);
    if(G.bonusIlha[j]) chips.push(`<span class="chip ouro" title="Pontos por ilhas novas">ilha nova +${G.bonusIlha[j]}</span>`);
    chips.push(`<span class="chip" title="Cavaleiros jogados">${icoEspada}${p.cavaleiros}</span>`, `<span class="chip" title="Maior trecho de estrada">${icoEstrada}${(G.comprimentos||[])[j]||0}</span>`);
    const det=detJogador(j);
    if(cel()){ const ch=U.chips.filter(x=>x.j===j).map(x=>`<div class="ganhou ${x.cls||''}" style="animation-delay:-${agora-x.t0}ms">${x.html}</div>`).join('');
      return `<div class="jogc ${vez?'vez':''}" style="border-top-color:${c.cor==='#fffaf2'?'#d6c9ba':c.cor}" data-acao="expandir" data-j="${j}">${ch}${avatarV2(p.cor,28,p.av)}<div class="pc">${pts}</div><div class="nc">${vez?'<i>● </i>':''}${p.nome}</div><div class="cc"><span>${icoCartas}${total(p.mao)}</span><span>${icoDev}${p.dev.length}</span>${G.maiorEstrada===j?icoEstrada:''}${G.maiorExercito===j?icoEspada:''}</div></div>`; }
    const ch=U.chips.filter(x=>x.j===j).map(x=>`<div class="ganhou ${x.cls||''}" style="animation-delay:-${agora-x.t0}ms">${x.html}</div>`).join('');
    return `<div class="jog ${vez?'vez':''} ${U.abertos.has(j)?'aberto':''}" data-acao="expandir" data-j="${j}">${ch}
      <div class="l1"><span class="cor" style="background:${c.cor}"></span>${avatarV2(p.cor,38,p.av)}
        <div class="nm"><b>${p.nome}</b><small>${vez?'<i>● jogando</i> · ':''}${perf}</small></div>
        <div class="ct"><div class="cnt" title="Cartas na mão">${icoCartas}<b>${total(p.mao)}</b></div><div class="cnt" title="Cartas de desenvolvimento">${icoDev}<b>${p.dev.length}</b></div></div>
        <div class="pts" title="Pontos">${pts}</div></div>
      <div class="l2">${chips.join('')}<span class="chip" style="margin-left:auto">${U.abertos.has(j)?'menos ▴':'mais ▾'}</span></div>${det}</div>`;
  }).join('');
  // registro
  if(cel()) return;
  const lg=$('log'), noFim=lg.scrollTop+lg.clientHeight>=lg.scrollHeight-30;
  let ultT=null; lg.innerHTML = G.log.slice(-80).map(e=>{ const c=e.j!==null?corDe(e.j).cor:'#7d7174'; const nome=e.j!==null?G.jogadores[e.j].nome:''; const t=nome&&e.txt.startsWith(nome)?`<b>${nome}</b>${e.txt.slice(nome.length)}`:e.txt; let cab=''; if(e.turno!==undefined && e.turno!==ultT && e.turno>0){ ultT=e.turno; cab=`<div class="log-cab">Turno ${e.turno}</div>`; } return `${cab}<div class="${e.tipo==='grande'?'lg-g':''}"><span class="c" style="background:${c}"></span>${t}</div>`; }).join('');
  if(noFim) lg.scrollTop=lg.scrollHeight;
}
function detJogador(j){
  const prod=Bot.producao(G,j), nums=[...new Set(Object.entries(G.edif).filter(([,e])=>e.j===j).flatMap(([vk])=>G.V.get(vk).tiles.map(id=>G.tiles[id].num).filter(Boolean)))].sort((a,b)=>a-b);
  const portos=portosDe(G,j);
  return `<div class="det">
      <div class="lin"><span class="rot">Produz no</span>${nums.length?nums.map(n=>`<span class="fn ${n===6||n===8?'q':''}">${n}</span>`).join(''):'—'}</div>
      <div class="lin"><span class="rot">Recursos</span>${RECURSOS.filter(r=>prod[r]).map(r=>`<span class="chip">${iconeV2(r,14)}${prod[r]}</span>`).join('')||'—'}</div>
      <div class="lin"><span class="rot">Portos</span>${portos.length?portos.map(t=>`<span class="chip">${t==='3:1'?'3:1':iconeV2(t,14)+'2:1'}</span>`).join(''):'nenhum'}</div>
      <div class="lin"><span class="rot">Restam</span><span class="chip">${restam(G,j,'estrada')} estradas</span><span class="chip">${restam(G,j,'aldeia')} aldeias</span><span class="chip">${restam(G,j,'cidade')} cidades</span>${G.usaNavios?`<span class="chip">${restam(G,j,'navio')} navios</span>`:''}</div></div>`;
}
function chip(j,html,cls=''){ U.chips.push({j,html,cls,t0:Date.now()}); }

/* =========================================================
   BASE: mão, cartas de desenvolvimento, construir, dados
   ========================================================= */
const minhaVez = () => G && G.fase==='jogo' && G.vez===HUMANO && G.vencedor===null;
const podeAgir = () => minhaVez() && G.rolou && !U.ocupado && !U.modo;
function podeConstruir(t){
  if(!podeAgir()) return false;
  const m=G.jogadores[HUMANO].mao;
  if(!temRec(m,CUSTO[t])) return false;
  if(t==='carta') return G.baralho.length>0;
  if(t==='estrada') return lugaresEstrada(G,HUMANO).length>0;
  if(t==='aldeia') return lugaresAldeia(G,HUMANO).length>0;
  if(t==='cidade') return lugaresCidade(G,HUMANO).length>0;
  if(t==='navio') return lugaresNavio(G,HUMANO).length>0;
}
function renderBase(){
  const P=G.jogadores[HUMANO], m=P.mao;
  const mao = RECURSOS.map(r=>`<button class="cr ${m[r]?'':'zero'} ${U.pula&&U.pula.has(r)?'pula':''}" data-acao="carta-res" data-r="${r}" title="${RES[r].nome}: clique para trocar">${cel()?cartaV2(r,48,66,m[r]):cartaV2(r,62,88,m[r])}</button>`).join('');
  const tipos=['cavaleiro','estradas','fartura','monopolio','ponto'];
  const devs = tipos.map(t=>{ const cs=P.dev.filter(d=>d.tipo===t); if(!cs.length) return ''; const pode=podeJogarDev(G,HUMANO,t)&&!U.ocupado&&!U.modo&&G.vencedor===null; const nova=cs.every(d=>d.turno===G.turno)&&t!=='ponto';
    return `<button class="dv ${t==='ponto'?'ponto':''} ${pode?'pode':''} ${nova?'nova':''}" data-acao="jogar-dev" data-t="${t}" title="${DEV_INFO[t].nome}: ${DEV_INFO[t].desc}">${devIcone(t)}${DEV_INFO[t].nome}${cs.length>1?`<span class="q">${cs.length}</span>`:''}</button>`; }).join('');
  const BTS=[['estrada','Estrada']].concat(G.usaNavios?[['navio','Navio']]:[],[['aldeia','Aldeia'],['cidade','Cidade'],['carta','Carta']]);
  const cons = BTS.map(([t,n])=>{ const ok=podeConstruir(t); const rest = t==='carta'?`${G.baralho.length} no monte`:`restam ${restam(G,HUMANO,t)}`;
    return `<button class="cb ${U.modo===t?'sel':''}" data-acao="construir" data-t="${t}" ${ok||U.modo===t?'':'disabled'}>${t==='navio'?`<svg width="34" height="34" viewBox="0 0 34 34">${navioSVG(17,19,30,PLAYERS[P.cor].cor,PLAYERS[P.cor].traco)}</svg>`.replace(/width="34" height="34"/,cel()?'width="22" height="22"':'width="34" height="34"'):pecaIcone(t,P.cor,cel()?22:34)}<b>${n}</b><span class="custo">${RECURSOS.flatMap(r=>Array(CUSTO[t][r]||0).fill(r)).map(r=>iconeV2(r,13)).join('')}</span><small>${rest}</small></button>`; }).join('');
  const d=G.dados||G.ultimosDados;
  const ds=cel()?26:34;
  const evMini = G.exp.cavaleiros && G.dadoEvento ? `<span class="ev-mini ${G.dadoEvento}" title="Dado de evento">${G.dadoEvento==='navio'?'⛵':'·'}</span>` : '';
  const bandeja=`<div class="peca bandeja">${d?dadoChato(d[0],ds)+dadoChato(d[1],ds)+`<span class="soma">${d[0]+d[1]}</span>`:dadoChato(1,ds)+dadoChato(1,ds)+'<span class="soma">–</span>'}${evMini}</div>`;
  let bts='';
  const lim=limiteMao(G,HUMANO), alerta = total(m)>lim ? `<div class="alerta-mao" title="Se sair 7, você perde metade">${cel()?`${total(m)} cartas: cuidado`:`${total(m)} cartas · cuidado com o 7`}</div>` : '';
  const desf = U.desfazer && U.desfazer.turno===G.turno && podeAgir() ? `<button class="bt peq desfazer" data-acao="desfazer">↶ Desfazer</button>` : '';
  if(minhaVez() && !G.rolou) bts=`<button class="bt sol grande" data-acao="rolar" ${U.ocupado||U.modo?'disabled':''}>Rolar dados</button>`;
  else bts=`<div style="display:flex;gap:6px"><button class="bt" style="flex:1;padding:9px 8px" data-acao="comercio" ${podeAgir()?'':'disabled'}>Comércio</button><button class="bt vinho" style="flex:1;padding:9px 8px" data-acao="passar" ${podeAgir()?'':'disabled'}>Passar</button></div>`;
  $('base').innerHTML = cel()
    ? `<div class="linha-mao">${alerta}<div class="mao">${mao}</div>${devs?`<div class="devs">${devs}</div>`:''}</div><div class="construir">${cons}</div><div class="acoes">${bandeja}${bts}</div>`
    : `<div class="mao">${alerta}${mao}</div>${devs?`<div class="devs">${devs}</div>`:''}<div class="sp"></div><div class="construir">${desf}${cons}</div><div class="acoes">${bandeja}${bts}</div>`;
  renderExtras(desf);
}
function devIcone(t){
  const s=30;
  if(t==='cavaleiro') return `<svg width="${s}" height="${s}" viewBox="0 0 30 30"><path d="M6 24 21 9M18 6h6v6M9 15l6 6" stroke="#fffaf2" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  if(t==='ponto') return `<svg width="${s}" height="${s}" viewBox="0 0 30 30">${star(15,15,11,'#fffaf2')}</svg>`;
  if(t==='estradas') return `<svg width="${s}" height="${s}" viewBox="0 0 30 30"><path d="M5 22 13 14M15 18 25 8" stroke="#fffaf2" stroke-width="4.5" stroke-linecap="round"/></svg>`;
  if(t==='fartura') return `<svg width="${s}" height="${s}" viewBox="0 0 30 30">${stalk(10,27,22,'#fffaf2')}${stalk(20,27,22,'#fffaf2')}</svg>`;
  return `<svg width="${s}" height="${s}" viewBox="0 0 30 30"><circle cx="15" cy="15" r="10" fill="none" stroke="#fffaf2" stroke-width="3"/><circle cx="15" cy="15" r="4" fill="#fffaf2"/></svg>`;
}

/* aviso do topo */
function renderAviso(){
  const a=$('aviso'), j=G.vez, c=corDe(j).cor;
  let txt='', bt='', pulsa=false;
  if(G.fase==='fim'){ txt=`${G.jogadores[G.vencedor].nome} venceu!`; bt=`<button class="bt peq sol" data-acao="novo-jogo">Nova partida</button>`; }
  else if(j!==HUMANO){ txt=`${G.jogadores[j].nome} está jogando…`; pulsa=true; }
  else if(U.modo==='fund-aldeia') txt='Escolha onde fundar sua aldeia';
  else if(U.modo==='fund-estrada') txt=G.usaNavios&&lugaresNavio(G,HUMANO,U.origem).length?'Agora uma estrada ou um navio saindo dela':'Agora uma estrada saindo dela';
  else if(U.modo==='ladrao') txt=G.exp.pirata?'Mova a nuvem (terra) ou o pirata (mar)':'Escolha para onde vai a nuvem de chuva';
  else if(U.modo==='expulsar'){ txt='Escolha o cavaleiro ativo que vai espantar a nuvem'; bt=`<button class="bt peq" data-acao="cancelar">Cancelar</button>`; }
  else if(U.modo==='mover-de'){ txt='Escolha o navio (com a ponta solta) que vai se mover'; bt=`<button class="bt peq" data-acao="cancelar">Cancelar</button>`; }
  else if(U.modo==='mover-para'){ txt='Escolha para onde o navio vai'; bt=`<button class="bt peq" data-acao="cancelar">Cancelar</button>`; }
  else if(['cavaleiro','promover','ativar','muralha'].includes(U.modo)){ txt={cavaleiro:'Escolha uma esquina da sua rede para o cavaleiro',promover:'Escolha o cavaleiro para promover',ativar:'Escolha o cavaleiro para ativar (1 trigo)',muralha:'Escolha a cidade que ganha muralha'}[U.modo]; bt=`<button class="bt peq" data-acao="cancelar">Cancelar</button>`; }
  else if(U.modo==='estrada-gratis'){ txt=`${G.usaNavios?'Estrada ou navio':'Estrada'} grátis · faltam ${U.gratis}`; bt=`<button class="bt peq" data-acao="pular-gratis">Pular</button>`; }
  else if(U.modo){ txt=`Escolha onde construir: ${U.modo==='aldeia'?'aldeia':U.modo==='cidade'?'cidade (sobre uma aldeia sua)':U.modo==='navio'?'navio (no mar, saindo de uma aldeia ou de outro navio)':'estrada'}`; bt=`<button class="bt peq" data-acao="cancelar">Cancelar</button>`; }
  else if(G.fase==='fundacao') txt='Sua vez de fundar';
  else if(!G.rolou) txt='Sua vez: role os dados';
  else txt='Sua vez: construa, troque ou passe a vez';
  a.className='aviso peca'+(pulsa?' pulsa':'');
  a.innerHTML=`<span class="pt" style="background:${c}"></span>${txt}${bt}`;
}

let ultimoRender=0;
function render(){
  if(!G) return;
  renderTabuleiro(); renderLateral(); renderBase(); renderAviso();
  // avisos de roubo
  const r=G.ultimoRoubo;
  if(r && r.t!==U.ultimoRoubo){ U.ultimoRoubo=r.t;
    if(r.v===HUMANO) toast(`${G.jogadores[r.j].nome} roubou sua carta de ${RES[r.r].nome}`, 'nao');
    else if(r.j===HUMANO) toast(`Você roubou 1 ${RES[r.r].nome} de ${G.jogadores[r.v].nome}`, 'ok');
    chip(r.j,`+1 ${icoCartas}`); chip(r.v,`−1 ${icoCartas}`,'perdeu'); renderLateral(); }
  if(G.vencedor!==null && U.fimTurno){ const f=U.fimTurno; U.fimTurno=null; f(); }
  anunciosNovos(); faixaDeVez(); renderBarbaros();
  salvar();
}
function toast(txt,tipo=''){ const d=document.createElement('div'); d.className='toast peca'; if(tipo==='nao') d.style.background='#f8dcd3'; if(tipo==='ok') d.style.background='#d7eddf'; d.textContent=txt; document.body.appendChild(d); setTimeout(()=>d.remove(),2900); }

function mostrarProducao(s,ganhos){
  if(s) U.realce={s,t0:Date.now()};
  try{ voarCartas(s,ganhos); }catch(e){}
  ganhos.forEach((g,j)=>{ const t=total(g); if(!t) return; chip(j, '+'+RECURSOS.flatMap(r=>Array(g[r]).fill(r)).map(r=>iconeV2(r,14)).join('')); });
  const meu=ganhos[HUMANO]; if(meu && total(meu)){ U.pula=new Set(RECURSOS.filter(r=>meu[r])); setTimeout(()=>{ U.pula=null; },1300); }
  render();
  setTimeout(()=>{ if(G) renderTabuleiro(); }, 2500);
}


/* =========================================================
   EXPANSÕES NA TELA
   ========================================================= */
function podeExtra(t){
  if(!podeAgir()) return false;
  const m=G.jogadores[HUMANO].mao;
  if(t==='expulsar') return lugaresDe(G,HUMANO,podeExpulsar).length>0;
  if(t==='mover') return Object.keys(G.navios).some(ek=>podeMoverNavio(G,HUMANO,ek));
  if(t==='peixes') return G.peixes[HUMANO]>=2;
  const f={cavaleiro:podeCavaleiro,promover:podePromover,ativar:podeAtivar,muralha:podeMuralha}[t];
  return temRec(m,CUSTO[t]) && lugaresDe(G,HUMANO,f).length>0;
}
function renderExtras(desf){
  const el=$('extras'); if(!el) return;
  const bts=[];
  const custo=t=>RECURSOS.flatMap(r=>Array(CUSTO[t][r]||0).fill(r)).map(r=>iconeV2(r,12)).join('');
  if(G.exp.cavaleiros){
    [['cavaleiro','Cavaleiro'],['promover','Promover'],['ativar','Ativar'],['muralha','Muralha']].forEach(([t,n])=>bts.push(`<button class="bx ${U.modo===t?'sel':''}" data-acao="extra" data-t="${t}" ${podeExtra(t)||U.modo===t?'':'disabled'}>${n}<span class="custo">${custo(t)}</span></button>`));
    bts.push(`<button class="bx" data-acao="extra" data-t="expulsar" ${podeExtra('expulsar')?'':'disabled'} title="Um cavaleiro ativo ao lado da nuvem a espanta">Espantar nuvem</button>`);
  }
  if(G.usaNavios && Object.values(G.navios).includes(HUMANO)) bts.push(`<button class="bx ${U.modo==='mover-de'||U.modo==='mover-para'?'sel':''}" data-acao="extra" data-t="mover" ${podeExtra('mover')||U.modo==='mover-de'?'':'disabled'} title="Uma vez por turno">Mover navio</button>`);
  if(G.exp.pescadores) bts.push(`<button class="bx peixe" data-acao="peixes" ${podeExtra('peixes')?'':'disabled'}><svg width="18" height="12" viewBox="-10 -6 20 12">${peixeSVG(0,0,8,'#3f74b8')}</svg>${G.peixes[HUMANO]} peixes</button>`);
  if(cel() && desf) bts.unshift(desf);
  el.innerHTML=bts.join('');
  el.hidden=!bts.length;
}
function renderBarbaros(){
  const el=$('barbaros'); if(!el) return;
  if(!G || !G.exp.cavaleiros || G.fase!=='jogo'){ el.hidden=true; return; }
  el.hidden=false;
  const cid=G.jogadores.reduce((s,p)=>s+nCidades(G,p.id),0), def=G.jogadores.reduce((s,p)=>s+forcaAtiva(G,p.id),0);
  let passos=''; for(let i=0;i<PASSOS_BARBAROS;i++) passos+=`<span class="${i<G.cav.barbaros?'f':''} ${i===PASSOS_BARBAROS-1?'ult':''}"></span>`;
  el.innerHTML=`<div class="rot">Bárbaros</div><div class="trilha">${passos}</div><div class="placar-b"><span title="Força dos bárbaros = cidades na ilha">⚔ ${cid}</span><span title="Defesa = cavaleiros ativos">🛡 ${def}</span></div>`;
}
/* anúncios grandes: eventos, cartas jogadas pelos bots, ataques, descobertas */
function anunciosNovos(){
  const ult=G.log.length?G.log[G.log.length-1].t:-1;
  if(U.logVisto===undefined || U.logVisto>ult){ U.logVisto=ult; return; }
  G.log.filter(e=>e.t>U.logVisto).forEach(e=>{
    const grande = e.tipo==='grande' || (e.j!==null && e.j!==HUMANO && / jogou /.test(e.txt));
    if(grande) U.filaAnuncio=(U.filaAnuncio||[]).concat([e]);
  });
  U.logVisto=ult; mostrarAnuncio();
}
function mostrarAnuncio(){
  if(U.anuncioAtivo || !U.filaAnuncio || !U.filaAnuncio.length) return;
  const e=U.filaAnuncio.shift(), c=e.j!==null?corDe(e.j).cor:'#7a1f35';
  const d=document.createElement('div'); d.className='anuncio peca'; d.style.borderTopColor=c;
  d.innerHTML=e.txt; $('campo').appendChild(d); U.anuncioAtivo=true;
  setTimeout(()=>{ d.classList.add('sai'); setTimeout(()=>{ d.remove(); U.anuncioAtivo=false; mostrarAnuncio(); },350); }, U.ritmo>500?1900:1300);
}
function faixaDeVez(){
  if(G.fase!=='jogo' || G.vencedor!==null){ U.vezVista=G.vez; return; }
  if(U.vezVista===G.vez) return; U.vezVista=G.vez;
  const p=G.jogadores[G.vez], c=corDe(G.vez);
  const d=document.createElement('div'); d.className='faixa'; d.style.background=c.cor; d.style.color=c.texto;
  d.innerHTML=G.vez===HUMANO?'Sua vez':`Vez de ${p.nome}`; $('campo').appendChild(d); setTimeout(()=>d.remove(),1250);
}
/* cartas voando do terreno até quem produziu */
function voarCartas(s,ganhos){
  if(!s || !B) return;
  const svg=$('tab'), ctm=svg.getScreenCTM(); if(!ctm) return;
  G.tiles.forEach(t=>{ if(t.num!==s || t.id===G.ladrao || escondido(G,t.id)) return;
    const [x,y]=B.P(...hx(t.q,t.r)); const pt=svg.createSVGPoint(); pt.x=x; pt.y=y; const sp=pt.matrixTransform(ctm);
    G.V.forEach(v=>{ if(!v.tiles.includes(t.id)) return; const e=G.edif[v.key]; if(!e) return;
      const alvo = e.j===HUMANO ? document.querySelector(`#base [data-r="${t.res}"]`) || $('base') : document.querySelector(`[data-j="${e.j}"]`);
      if(!alvo) return; const r=alvo.getBoundingClientRect();
      const n=(e.tipo==='cidade'?2:1);
      for(let k=0;k<n;k++){ const c=document.createElement('div'); c.className='voa-carta'; c.innerHTML=t.res==='ouro'?`<svg width="22" height="22" viewBox="0 0 22 22">${circ(11,11,11,'#221c1e')}${circ(11,11,9.4,'#e9b92f')}${star(11,11,6,'#fffaf2')}</svg>`:iconeV2(t.res,22);
        c.style.left=sp.x+'px'; c.style.top=sp.y+'px'; document.body.appendChild(c);
        const dx=r.left+r.width/2-sp.x, dy=r.top+r.height/2-sp.y;
        c.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:0},{transform:'translate(-50%,-50%) scale(1.15)',opacity:1,offset:.2},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.8)`,opacity:.9}],{duration:900+k*120,easing:'cubic-bezier(.4,.1,.3,1)',delay:k*90}).onfinish=()=>c.remove(); } }); });
}
/* desfazer a última construção do turno */
const CAMPOS_DESF=['edif','estr','navios','banco','maiorEstrada','comprimentos','bonusIlha','mestrePorto','navioTurno','moveuNavio'];
function guardarDesfazer(){
  const s={turno:G.turno, nlog:G.log.length, mao:{...G.jogadores[HUMANO].mao}, pub:{...G.jogadores[HUMANO].pub}, ilhas:G.ilhasDe.map(x=>[...x]), nevoa:[...G.nevoa], cav:JSON.parse(JSON.stringify(G.cav))};
  CAMPOS_DESF.forEach(k=>s[k]=JSON.parse(JSON.stringify(G[k]===undefined?null:G[k])));
  U.desfazer=s;
}
function aposConstruir(){ if(U.desfazer && U.desfazer.nevoa.length!==G.nevoa.size) U.desfazer=null; }
function desfazer(){
  const s=U.desfazer; if(!s || s.turno!==G.turno) return;
  CAMPOS_DESF.forEach(k=>G[k]=s[k]); G.jogadores[HUMANO].mao=s.mao; G.jogadores[HUMANO].pub=s.pub; G.ilhasDe=s.ilhas.map(a=>new Set(a)); G.cav=s.cav;
  G.log.splice(s.nlog); U.logVisto=G.log.length?G.log[G.log.length-1].t:-1; U.desfazer=null; U.vistos=new Set(U.vistos); render(); toast('Desfeito');
}
/* escolha do ouro e uso de peixes */
function abrirOuro(n,res){
  U.janela='ouro'; U.esc=[]; U.ouroN=n; U.ouroRes=res; renderOuro();
}
function renderOuro(){
  abrir(`<div class="modal" style="max-width:600px"><div class="cab"><h2>Rio de ouro</h2></div><p>Escolha ${U.ouroN===1?'1 recurso':U.ouroN+' recursos'} do banco.</p>
    <div class="escolhas">${RECURSOS.map(r=>`<button class="escolha ${U.esc.includes(r)?'on':''}" data-acao="ouro-esc" data-r="${r}" ${G.banco[r]?'':'disabled'}>${iconeV2(r,40)}${RES[r].nome}<span class="rot">${U.esc.filter(x=>x===r).length||''}</span></button>`).join('')}</div>
    <div class="botoes"><button class="bt" data-acao="ouro-limpar">Limpar</button><button class="bt vinho" data-acao="ouro-ok" ${U.esc.length===U.ouroN?'':'disabled'}>Pegar</button></div></div>`);
}
function abrirPeixes(){
  if(!podeAgir()) return;
  U.janela='peixes';
  abrir(`<div class="modal" style="max-width:560px"><div class="cab"><h2>Peixes</h2><span class="chip">${G.peixes[HUMANO]} peixes</span><button class="bt ic x" data-acao="fechar">✕</button></div>
    <div class="peixes-op">${PEIXE_OPCOES.map(o=>`<button class="escolha" data-acao="peixe-op" data-id="${o.id}" ${G.peixes[HUMANO]>=o.n?'':'disabled'}><b>${o.n} 🐟</b>${o.nome}<span class="rot">${o.desc}</span></button>`).join('')}</div></div>`);
}

/* =========================================================
   JANELAS
   ========================================================= */
function abrir(html){ $('modal').innerHTML=`<div class="veu">${html}</div>`; }
function fechar(){ $('modal').innerHTML=''; U.janela=null; }

/* ---- comércio (banco + jogadores no mesmo lugar) ---- */
function abrirComercio(r){
  if(!podeAgir()){ toast(minhaVez()?(G.rolou?'Termine a ação atual primeiro':'Role os dados antes de trocar'):'Você só troca na sua vez'); return; }
  if(!U.troca) U.troca={dar:vazio(),rec:vazio(),resps:null};
  if(r && G.jogadores[HUMANO].mao[r]>U.troca.dar[r]){ U.troca.dar[r]++; U.troca.rec[r]=0; U.troca.resps=null; }
  U.janela='comercio'; renderComercio();
}
function renderComercio(){
  const T=U.troca, m=G.jogadores[HUMANO].mao;
  const cel=(r,lado)=>{ const n=T[lado][r], tx=taxa(G,HUMANO,r);
    const mais = lado==='dar' ? n<m[r] : true;
    return `<div class="rec ${n?'on':''}">${lado==='dar'?`<span class="tx ${tx<4?'porto':''}">${tx}:1</span>`:''}${iconeV2(r,34)}
      <div class="stp"><button data-acao="t-menos" data-l="${lado}" data-r="${r}" ${n?'':'disabled'}>−</button><b>${n}</b><button data-acao="t-mais" data-l="${lado}" data-r="${r}" ${mais?'':'disabled'}>+</button></div>
      <div class="tem">${lado==='dar'?`você tem ${m[r]}`:`banco: ${G.banco[r]}`}</div></div>`; };
  const okBanco=validaTrocaBanco(G,HUMANO,T.dar,T.rec);
  const okProp=total(T.dar)>0 && total(T.rec)>0 && temRec(m,T.dar);
  const of=o=>`<span class="of">${RECURSOS.flatMap(r=>Array(o[r]||0).fill(r)).map(r=>iconeV2(r,20)).join('')}</span>`;
  let resps='';
  if(T.resps){ resps=`<div class="resps">${T.resps.map(x=>{ const p=G.jogadores[x.k];
    let st='', ac='';
    if(x.r===null) st=`<span class="tag pens">pensando…</span>`;
    else if(x.r.tipo==='aceita'){ st=`<span class="tag sim">✓ Aceita</span>`; ac=`<button class="bt ok peq" data-acao="t-fechar" data-k="${x.k}">Trocar</button>`; }
    else if(x.r.tipo==='recusa') st=`<span class="tag nao">✕ Recusa</span>`;
    else { const pode=temRec(m,x.r.rec); st=`<span class="tag cp">↺ Contraproposta</span><span>te dá</span>${of(x.r.dar)}<span>por</span>${of(x.r.rec)}`; ac=`<button class="bt peq" data-acao="t-fechar" data-k="${x.k}" ${pode?'':'disabled'}>Aceitar</button>`; }
    return `<div class="resp">${avatarV2(p.cor,34,p.av)}<b>${p.nome}</b><div class="st">${st}</div>${ac}</div>`; }).join('')}</div>`; }
  abrir(`<div class="modal" style="max-width:760px">
    <div class="cab"><h2>Comércio</h2><button class="bt ic x" data-acao="fechar">✕</button></div>
    <div class="lados">
      <div class="lado"><div class="rot"><span>Você dá</span><span class="dica">taxa do banco em cada carta</span></div><div class="recs">${RECURSOS.map(r=>cel(r,'dar')).join('')}</div></div>
      <div class="lado"><div class="rot"><span>Você recebe</span></div><div class="recs">${RECURSOS.map(r=>cel(r,'rec')).join('')}</div></div>
    </div>${resps}
    <div class="botoes"><button class="bt" data-acao="t-limpar">Limpar</button><button class="bt ok" data-acao="t-banco" ${okBanco?'':'disabled'}>Trocar com o banco</button><button class="bt sol" data-acao="t-propor" ${okProp?'':'disabled'}>Propor aos jogadores</button></div></div>`);
}
async function proporTroca(){
  const T=U.troca, dar={...T.dar}, rec={...T.rec}, id=Symbol();
  T.id=id;
  T.resps=G.ordem.filter(k=>k!==HUMANO).map(k=>({k,r:null}));
  renderComercio();
  await Promise.all(T.resps.map(async x=>{ await sleep(350+Math.random()*900); if(U.troca!==T||T.id!==id) return; x.r=Bot.responder(G,x.k,HUMANO,rec,dar); x.dar=dar; x.rec=rec; if(U.janela==='comercio') renderComercio(); }));
}
function fecharTroca(k){
  const T=U.troca, x=T.resps.find(z=>z.k===k); if(!x||!x.r) return;
  let daH, daB;
  if(x.r.tipo==='aceita'){ daH=x.dar; daB=x.rec; } else { daH=x.r.rec; daB=x.r.dar; }
  if(!temRec(G.jogadores[HUMANO].mao,daH) || !temRec(G.jogadores[k].mao,daB)){ toast('Essa troca não é mais possível'); return; }
  trocarJogadores(G,HUMANO,k,daH,daB); U.desfazer=null;
  U.troca=null; fechar(); toast(`Troca feita com ${G.jogadores[k].nome}`,'ok');
  chip(HUMANO,'troca'); render();
}

/* ---- descarte (7) ---- */
function abrirDescarte(n,res){
  U.desc={sel:vazio(),n,res}; U.janela='descarte'; renderDescarte();
}
function renderDescarte(){
  const D=U.desc, m=G.jogadores[HUMANO].mao, t=total(D.sel);
  abrir(`<div class="modal" style="max-width:640px"><div class="cab"><h2>Descarte ${D.n} cartas</h2></div>
    <p>Saiu 7 e você tem mais de 7 cartas. Escolha quais devolver ao banco.</p>
    <div class="recs">${RECURSOS.map(r=>`<div class="rec ${D.sel[r]?'on':''}">${iconeV2(r,34)}<div class="stp"><button data-acao="d-menos" data-r="${r}" ${D.sel[r]?'':'disabled'}>−</button><b>${D.sel[r]}</b><button data-acao="d-mais" data-r="${r}" ${D.sel[r]<m[r]&&t<D.n?'':'disabled'}>+</button></div><div class="tem">tem ${m[r]}</div></div>`).join('')}</div>
    <div class="botoes"><span class="rot" style="margin-right:auto;align-self:center">${t} de ${D.n}</span><button class="bt vinho" data-acao="d-ok" ${t===D.n?'':'disabled'}>Descartar</button></div></div>`);
}

/* ---- escolha de vítima ---- */
function abrirVitima(vs,res){
  U.janela='vitima'; U.vit=res;
  abrir(`<div class="modal" style="max-width:560px"><div class="cab"><h2>De quem roubar?</h2></div><p>Você pega 1 carta aleatória da mão da pessoa.</p>
    <div class="escolhas">${vs.map(k=>{ const p=G.jogadores[k]; return `<button class="escolha" data-acao="vitima" data-k="${k}">${avatarV2(p.cor,48,p.av)}${p.nome}<span class="rot">${total(p.mao)} cartas</span></button>`; }).join('')}</div></div>`);
}

/* ---- fartura / monopólio ---- */
function abrirEscolhaRec(tipo){
  U.janela=tipo; U.esc=[];
  renderEscolhaRec();
}
function renderEscolhaRec(){
  const tipo=U.janela, n=tipo==='fartura'?2:1;
  abrir(`<div class="modal" style="max-width:600px"><div class="cab"><h2>${DEV_INFO[tipo].nome}</h2><button class="bt ic x" data-acao="fechar-esc">✕</button></div>
    <p>${tipo==='fartura'?'Escolha 2 recursos do banco (podem ser iguais).':'Escolha um recurso: todo mundo te entrega o que tiver dele.'}</p>
    <div class="escolhas">${RECURSOS.map(r=>`<button class="escolha ${U.esc.includes(r)?'on':''}" data-acao="esc" data-r="${r}" ${tipo==='fartura'&&!G.banco[r]?'disabled':''}>${iconeV2(r,40)}${RES[r].nome}${tipo==='fartura'?`<span class="rot">${U.esc.filter(x=>x===r).length||''}</span>`:''}</button>`).join('')}</div>
    <div class="botoes"><button class="bt" data-acao="esc-limpar">Limpar</button><button class="bt vinho" data-acao="esc-ok" ${U.esc.length===n?'':'disabled'}>Confirmar</button></div></div>`);
}

/* ---- oferta de um bot para você ---- */
function abrirOferta(de,dar,rec,res){
  U.janela='oferta'; U.ofe={de,dar,rec,res};
  const p=G.jogadores[de], pode=temRec(G.jogadores[HUMANO].mao,rec);
  const of=o=>`<span class="of">${RECURSOS.flatMap(r=>Array(o[r]||0).fill(r)).map(r=>iconeV2(r,30)).join('')}</span>`;
  abrir(`<div class="modal" style="max-width:520px"><div class="cab">${avatarV2(p.cor,48,p.av)}<h2>${p.nome} quer trocar</h2></div>
    <div class="lado" style="display:flex;align-items:center;justify-content:center;gap:16px;padding:16px"><div style="text-align:center"><div class="rot">Você recebe</div>${of(dar)}</div><span class="seta">⇄</span><div style="text-align:center"><div class="rot">Você dá</div>${of(rec)}</div></div>
    <div class="botoes"><button class="bt" data-acao="o-nao">Recusar</button><button class="bt ok" data-acao="o-sim" ${pode?'':'disabled'}>Aceitar</button></div></div>`);
}

/* ---- folhas do celular: jogador e registro ---- */
function abrirJogador(j){
  U.janela='jogador';
  const p=G.jogadores[j], eu=j===HUMANO;
  const chips=[]; if(G.maiorEstrada===j) chips.push(`<span class="chip ouro">${icoEstrada}Maior estrada</span>`); if(G.maiorExercito===j) chips.push(`<span class="chip ouro">${icoEspada}Maior exército</span>`); if(G.bonusIlha[j]) chips.push(`<span class="chip ouro">ilha nova +${G.bonusIlha[j]}</span>`);
  chips.push(`<span class="chip">${icoCartas}${total(p.mao)} cartas</span>`,`<span class="chip">${icoDev}${p.dev.length} desenv.</span>`,`<span class="chip">${icoEspada}${p.cavaleiros} cavaleiros</span>`,`<span class="chip">${icoEstrada}estrada ${(G.comprimentos||[])[j]||0}</span>`);
  abrir(`<div class="modal folha-jog"><div class="cab">${avatarV2(p.cor,44,p.av)}<div><h2>${p.nome}</h2><div class="rot">${p.bot?PERFIS[p.perfil].estilo:'você'}</div></div><div class="pts" style="margin-left:auto">${pontos(G,j,!eu)}</div></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${chips.join('')}</div>${detJogador(j)}
    <div class="botoes"><button class="bt" data-acao="fechar">Fechar</button></div></div>`);
}
function abrirRegistro(){
  U.janela='registro';
  const linhas=G.log.slice(-60).reverse().map(e=>{ const c=e.j!==null?corDe(e.j).cor:'#7d7174'; const nome=e.j!==null?G.jogadores[e.j].nome:''; const t=nome&&e.txt.startsWith(nome)?`<b>${nome}</b>${e.txt.slice(nome.length)}`:e.txt; return `<div><span class="c" style="background:${c}"></span>${t}</div>`; }).join('');
  abrir(`<div class="modal"><div class="cab"><h2>Registro</h2><button class="bt ic x" data-acao="fechar">✕</button></div><div class="folha-log">${linhas}</div></div>`);
}

/* =========================================================
   SALVAMENTO AUTOMÁTICO (no navegador deste aparelho)
   ========================================================= */
const CHAVE='terroir:partida:v1';
const CAMPOS=['edif','estr','navios','banco','baralho','ladrao','vez','turno','rodada','fase','rolou','devJogada','dados','ultimosDados','maiorEstrada','maiorExercito','log','estatDados','bonusIlha','ordem','comprimentos','ultimoRoubo','usaNavios','exp','cav','peixes','mestrePorto','pirata','navioTurno','moveuNavio','evBaralho','dadoEvento'];
function salvar(){
  if(!G||!IO||!IO.vivo||G.fase!=='jogo'||G.vencedor!==null||G.emProcesso||U.ocupado||U.janela||U.modo) return;
  const o={v:1,formato:G.mapa.formato,seed:G.mapa.seed,ritmo:U.ritmo,quando:Date.now()};
  CAMPOS.forEach(k=>o[k]=G[k]);
  o.ilhasDe=G.ilhasDe.map(s=>[...s]); o.nevoa=[...G.nevoa]; o.n=G.jogadores.length;
  o.jog=G.jogadores.map(p=>({mao:p.mao,dev:p.dev,cavaleiros:p.cavaleiros,pub:p.pub}));
  try{ localStorage.setItem(CHAVE, JSON.stringify(o)); }catch(e){}
}
function lerSalvo(){ try{ const s=localStorage.getItem(CHAVE); return s?JSON.parse(s):null; }catch(e){ return null; } }
function apagarSalvo(){ try{ localStorage.removeItem(CHAVE); }catch(e){} }

/* ---- menu, início e fim ---- */
function miniMapa(mapa,Rr=13){
  const g=geometria(mapa,Rr); let o='';
  mapa.tiles.forEach(t=>{ const [x,y]=g.P(...hx(t.q,t.r)); o+=`<path d="${hexPath(x,y,Rr-.8)}" fill="${PAL[RES[t.res].pal].a}"/>`; });
  return `<svg viewBox="0 0 ${f(g.W)} ${f(g.H)}">${o}</svg>`;
}
function abrirInicio(){
  U.janela='inicio';
  const I=U.ini, grande=I.n>4; if(grande && !FORMATOS[I.formato].gerado && I.formato!=='grande') I.formato='grande'; if(!grande && I.formato==='grande') I.formato='classico';
  const mapa=gerarMapa(I.formato,I.seed,{grande,ouro:I.exp.ouro,nevoa:I.exp.nevoa,pescadores:I.exp.pescadores}), F=FORMATOS[I.formato];
  const nav = I.navios===null ? mapa.navios : I.navios; mapa.navios=nav;
  const prev=desenharBase(mapa,40,'p');
  const sv=lerSalvo();
  const cont = sv ? `<div class="retomar"><div><b>Partida em andamento</b>Rodada ${sv.rodada} · ilha ${codigoDe(sv.seed)} · ${FORMATOS[sv.formato]?FORMATOS[sv.formato].nome:''}</div><button class="bt ok" data-acao="continuar">Continuar</button></div>` : '';
  abrir(`<div class="modal inicio"><div class="cab">${$('marca').innerHTML.replace('Terroir','')}<h2>Nova partida</h2></div>${cont}
    <div class="ini-grid"><div>
      <div class="rot" style="margin-bottom:8px">Formato da ilha</div>
      <div class="formas">${Object.entries(FORMATOS).filter(([k,Fm])=>grande?(Fm.gerado||k==='grande'):!Fm.soGrande).map(([k,Fm])=>`<button class="forma ${k===I.formato?'on':''}" data-acao="i-forma" data-f="${k}" title="${Fm.desc}">${miniMapa(gerarMapa(k,I.seed,{grande}))}<b>${Fm.nome}</b></button>`).join('')}</div>
      <div class="previa"><svg viewBox="0 0 ${f(prev.g.W)} ${f(prev.g.H)}"><defs>${prev.defs}</defs>${prev.o}</svg></div>
      <div class="cod"><span class="rot">Código</span><input id="i-cod" value="${codigoDe(I.seed)}" maxlength="9" spellcheck="false"><button class="bt peq" data-acao="i-usar">Usar código</button><button class="bt sol peq" data-acao="i-sortear">Sortear outra</button></div>
    </div><div>
      <div class="mapa-desc"><b>${F.nome}.</b> ${F.desc} ${mapa.tiles.length} terrenos, ${mapa.portos.length} portos${mapa.nIlhas>1?`, ${mapa.nIlhas} ilhas`:''}.</div>
      <div class="rot" style="margin:14px 0 8px">Navios</div>
      <div class="seg"><button class="${nav?'on':''}" data-acao="i-navios" data-v="1">Com navios</button><button class="${nav?'':'on'}" data-acao="i-navios" data-v="0">Sem navios</button></div>
      <p style="margin-top:8px;font-size:13px">Navio: 1 madeira + 1 lã, vai pelo mar e conta na maior estrada.${mapa.nIlhas>1?' Primeira aldeia em cada ilha nova: +1 ponto.':''}</p>
      <div class="rot" style="margin:14px 0 8px">Jogadores</div>
      <div class="seg">${[4,5,6].map(n=>`<button class="${I.n===n?'on':''}" data-acao="i-n" data-v="${n}">${n}</button>`).join('')}</div>
      <div class="bots-mini">${PESSOAS.slice(1,I.n).map(p=>`<span title="${PERFIS[p.perfil].estilo}">${avatarV2(p.cor,26,p.av)}${p.nome}</span>`).join('')}</div>
      <div class="rot" style="margin:14px 0 8px">Expansões <span style="text-transform:none;letter-spacing:0;font-weight:600">· liga só o que quiser</span></div>
      <div class="exps">${Object.entries(EXP_INFO).map(([k,x])=>{ const bloq=x.navios&&!nav; const on=!!I.exp[k]&&!bloq; return `<button class="exp ${on?'on':''}" data-acao="i-exp" data-k="${k}" ${bloq?'disabled title="Precisa de navios"':''}><span class="tg ${on?'on':''}"></span><span><b>${x.nome}</b><small>${x.grupo} · ${x.desc}</small></span></button>`; }).join('')}</div>
      <div class="rot" style="margin:14px 0 8px">Ritmo dos bots</div>
      <div class="seg"><button class="${I.ritmo===1000?'on':''}" data-acao="i-ritmo" data-v="1000">Calmo</button><button class="${I.ritmo===700?'on':''}" data-acao="i-ritmo" data-v="700">Normal</button><button class="${I.ritmo===330?'on':''}" data-acao="i-ritmo" data-v="330">Rápido</button></div>
      <div style="margin-top:20px"><button class="bt vinho grande" data-acao="i-jogar" style="width:100%">Jogar</button></div>
    </div></div></div>`);
}
function abrirMenu(){
  U.janela='menu';
  const ativas=Object.entries(EXP_INFO).filter(([k])=>G&&G.exp[k]);
  abrir(`<div class="modal" style="max-width:560px"><div class="cab"><h2>Menu</h2><button class="bt ic x" data-acao="fechar">✕</button></div>
    <div class="rot" style="margin-bottom:8px">Ritmo dos bots</div>
    <div class="seg" style="margin-bottom:14px"><button class="${U.ritmo===1000?'on':''}" data-acao="ritmo" data-v="1000">Calmo</button><button class="${U.ritmo===700?'on':''}" data-acao="ritmo" data-v="700">Normal</button><button class="${U.ritmo===330?'on':''}" data-acao="ritmo" data-v="330">Rápido</button></div>
    <p><b>Como jogar.</b> Fundação: 2 aldeias com uma estrada cada. Na sua vez: role os dados, troque e construa. No 7, quem tem mais de 7 cartas descarta metade e quem rolou move a nuvem de chuva, que para a produção do terreno, e rouba 1 carta. Toque nas suas cartas para abrir o comércio.${G&&G.usaNavios?' <b>Navios</b> (1 madeira + 1 lã) vão pelo mar; a primeira aldeia em cada ilha nova vale +1 ponto.':''}</p>
    ${ativas.length?`<div class="rot" style="margin:12px 0 6px">Expansões nesta partida</div>${ativas.map(([k,x])=>`<p style="margin-bottom:8px"><b>${x.nome}.</b> ${x.desc}${k==='cavaleiros'?' Cavaleiro: 1 lã + 1 pedra; ativar: 1 trigo; muralha (2 argila) aumenta o limite de cartas em 2. A nuvem só se move depois do primeiro ataque.':''}${k==='pescadores'?' Peixes: 2 tira a nuvem, 3 rouba, 4 recurso, 5 estrada, 7 carta.':''}</p>`).join('')}`:''}
    <div class="botoes"><button class="bt" data-acao="fechar">Continuar</button><button class="bt vinho" data-acao="novo-jogo">Nova partida</button></div></div>`);
}
function abrirFim(){
  U.janela='fim';
  const v=G.vencedor, rank=G.jogadores.map(p=>({p,pts:pontos(G,p.id)})).sort((a,b)=>b.pts-a.pts);
  abrir(`<div class="modal" style="max-width:520px"><div class="cab">${avatarV2(G.jogadores[v].cor,56,G.jogadores[v].av)}<h2>${v===HUMANO?'Você venceu!':G.jogadores[v].nome+' venceu'}</h2></div>
    <p>${G.rodada} ${G.rodada===1?"rodada":"rodadas"} na ilha ${G.mapa.codigo}.</p>
    <div class="placar">${rank.map(x=>`<div>${avatarV2(x.p.cor,32,x.p.av)}<span>${x.p.nome}</span><span>${x.pts}</span></div>`).join('')}</div>
    <div class="botoes"><button class="bt" data-acao="fechar">Ver o tabuleiro</button><button class="bt" data-acao="revanche">Mesma ilha</button><button class="bt vinho" data-acao="novo-jogo">Nova partida</button></div></div>`);
}

/* =========================================================
   PARTIDA
   ========================================================= */
function criarIO(){
  const io = {
    vivo:true, ritmo:U.ritmo,
    sleep: ms => io.vivo ? sleep(ms) : new Promise(()=>{}),
    mudou(){ if(io.vivo) render(); },
    async animarDados(d1,d2){ if(!io.vivo) return new Promise(()=>{}); await animarDados(d1,d2); },
    producao(s,g){ if(io.vivo) mostrarProducao(s,g); },
    nuvem(){},
    humanoFundacao(){ return new Promise(res=>{ U.modo='fund-aldeia'; U.resolve=res; render(); }); },
    humanoTurno(){ return new Promise(res=>{ U.fimTurno=res; U.modo=null; render(); }); },
    humanoDescarte(j,n){ return new Promise(res=>abrirDescarte(n,res)); },
    humanoLadrao(){ return new Promise(res=>{ U.modo='ladrao'; U.resolve=res; render(); }); },
    humanoOferta(k,de,dar,rec){ return new Promise(res=>abrirOferta(de,dar,rec,res)); },
    humanoOuro(j,n){ return new Promise(res=>abrirOuro(n,res)); },
  };
  return io;
}
function limparUI(){
  if(IO) IO.vivo=false;
  U.modo=null; U.resolve=null; U.fimTurno=null; U.ocupado=false; U.troca=null; U.chips=[]; U.realce=null; U.ultimoRoubo=-1; U.desfazer=null; U.logVisto=undefined; U.vezVista=undefined; U.filaAnuncio=[];
  zoomReset(); fechar();
}
function rodarPartida(retomando){
  const io=IO;
  executarPartida(G,io,retomando).then(()=>{ if(io.vivo){ apagarSalvo(); render(); setTimeout(()=>{ if(io.vivo) abrirFim(); },900); } });
}
function iniciar(formato,seed,navios=null,expOpc=null,n=null){
  limparUI(); apagarSalvo();
  n=n||U.ini.n||4; const ex=expOpc||U.ini.exp||{};
  G=novaPartida({formato,seed,jogadores:PESSOAS.slice(0,n),navios,exp:ex});
  G.mapa.navios=G.usaNavios;
  G.ordem=embaralharReal([...Array(n).keys()]);
  U.ritmo=U.ini.ritmo;
  montarTabuleiro();
  IO=criarIO();
  log(G, `Ordem: ${G.ordem.map(j=>G.jogadores[j].nome).join(' → ')}`);
  render();
  rodarPartida(false);
}
function retomar(s){
  limparUI();
  G=novaPartida({formato:s.formato,seed:s.seed,jogadores:PESSOAS.slice(0,s.n||4),navios:s.usaNavios,exp:s.exp||{}});
  CAMPOS.forEach(k=>{ if(s[k]!==undefined) G[k]=s[k]; });
  G.ilhasDe=s.ilhasDe.map(a=>new Set(a)); G.nevoa=new Set(s.nevoa||[]);
  s.jog.forEach((x,i)=>Object.assign(G.jogadores[i],x));
  G.mapa.navios=G.usaNavios; G.emProcesso=false;
  U.ritmo=s.ritmo||700;
  montarTabuleiro();
  Object.keys(G.estr).forEach(k=>U.vistos.add('e'+k)); Object.keys(G.navios).forEach(k=>U.vistos.add('n'+k)); Object.entries(G.edif).forEach(([k,e])=>U.vistos.add('v'+k+e.tipo));
  IO=criarIO();
  render();
  toast('Partida retomada','ok');
  rodarPartida(true);
}

/* ---------- zoom com pinça (celular) ---------- */
const Z={s:1,x:0,y:0,pts:new Map(),ini:null,pan:null,bloq:false};
function zoomAplicar(){ const t=$('tab'); if(!t) return; t.style.transform = Z.s>1.01 ? `translate(${f(Z.x)}px,${f(Z.y)}px) scale(${f(Z.s*100)/100})` : ''; const b=$('zoom-reset'); if(b) b.hidden = Z.s<=1.01; }
function zoomReset(){ Z.s=1; Z.x=0; Z.y=0; zoomAplicar(); }
(function(){
  const campo=$('campo');
  const lim=()=>{ const r=campo.getBoundingClientRect(), mx=(Z.s-1)*r.width/2, my=(Z.s-1)*r.height/2; Z.x=Math.max(-mx,Math.min(mx,Z.x)); Z.y=Math.max(-my,Math.min(my,Z.y)); };
  campo.addEventListener('pointerdown',e=>{ if(e.pointerType!=='touch') return; Z.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(Z.pts.size===2){ const [a,b]=[...Z.pts.values()]; Z.ini={d:Math.hypot(a.x-b.x,a.y-b.y),s:Z.s,x:Z.x,y:Z.y,mx:(a.x+b.x)/2,my:(a.y+b.y)/2}; Z.pan=null; }
    else if(Z.pts.size===1) Z.pan={x:e.clientX,y:e.clientY,ox:Z.x,oy:Z.y,moveu:false}; });
  campo.addEventListener('pointermove',e=>{ if(!Z.pts.has(e.pointerId)) return; Z.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(Z.pts.size===2 && Z.ini){ const [a,b]=[...Z.pts.values()], d=Math.hypot(a.x-b.x,a.y-b.y); Z.s=Math.max(1,Math.min(3,Z.ini.s*d/Z.ini.d)); Z.x=Z.ini.x+((a.x+b.x)/2-Z.ini.mx); Z.y=Z.ini.y+((a.y+b.y)/2-Z.ini.my); lim(); zoomAplicar(); Z.bloq=true; }
    else if(Z.pan && Z.s>1.01){ const dx=e.clientX-Z.pan.x, dy=e.clientY-Z.pan.y; if(Math.hypot(dx,dy)>8) Z.pan.moveu=true; if(Z.pan.moveu){ Z.x=Z.pan.ox+dx; Z.y=Z.pan.oy+dy; lim(); zoomAplicar(); Z.bloq=true; } } });
  const fim=e=>{ Z.pts.delete(e.pointerId); if(Z.pts.size<2) Z.ini=null; if(!Z.pts.size){ Z.pan=null; setTimeout(()=>{ Z.bloq=false; },60); } };
  campo.addEventListener('pointerup',fim); campo.addEventListener('pointercancel',fim);
})();

/* =========================================================
   CLIQUES
   ========================================================= */
$('tab').addEventListener('click', async ev=>{
  if(!G || Z.bloq) return;
  const v=ev.target.closest('[data-v]'), e=ev.target.closest('[data-e]'), t=ev.target.closest('[data-t]'), nv=ev.target.closest('[data-n]');
  const m=U.modo;
  if(v && (m==='fund-aldeia')){
    const vk=v.dataset.v; construir(G,HUMANO,'aldeia',vk,{fundacao:true});
    if(G.etapaFundacao===2){ const got=recursosIniciais(G,HUMANO,vk); const g=G.jogadores.map(()=>vazio()); got.forEach(r=>g[HUMANO][r]++); mostrarProducao(0,g); }
    U.origem=vk; U.modo='fund-estrada'; render(); return;
  }
  if(nv && m==='fund-estrada'){
    construir(G,HUMANO,'navio',nv.dataset.n,{fundacao:true}); log(G,'Você fundou uma aldeia',HUMANO);
    U.modo=null; const r=U.resolve; U.resolve=null; render(); r&&r(); return;
  }
  if(nv && m==='navio'){ guardarDesfazer(); construir(G,HUMANO,'navio',nv.dataset.n); aposConstruir(); U.modo=null; render(); return; }
  if(nv && m==='estrada-gratis'){ construir(G,HUMANO,'navio',nv.dataset.n,{gratis:true}); U.gratis--; if(U.gratis<=0||!(lugaresEstrada(G,HUMANO).length+lugaresNavio(G,HUMANO).length)){ U.modo=null; U.gratis=0; } render(); return; }
  if(e && m==='fund-estrada'){
    construir(G,HUMANO,'estrada',e.dataset.e,{fundacao:true}); log(G,'Você fundou uma aldeia',HUMANO);
    U.modo=null; const r=U.resolve; U.resolve=null; render(); r&&r(); return;
  }
  if(v && (m==='aldeia'||m==='cidade'||['cavaleiro','promover','ativar','muralha'].includes(m))){ guardarDesfazer(); construir(G,HUMANO,m,v.dataset.v); aposConstruir(); U.modo=null; render(); return; }
  if(e && m==='estrada'){ guardarDesfazer(); construir(G,HUMANO,'estrada',e.dataset.e); aposConstruir(); U.modo=null; render(); return; }
  if(v && m==='expulsar'){ G.cav.knights[v.dataset.v].ativo=false; log(G,'Você mandou um cavaleiro espantar a nuvem',HUMANO); U.modo=null; U.desfazer=null; U.ocupado=true; render(); await moverNuvem(G,HUMANO,IO); U.ocupado=false; render(); return; }
  if(nv && m==='mover-de'){ U.navioOrigem=nv.dataset.n; U.modo='mover-para'; render(); return; }
  if(nv && m==='mover-para'){ moverNavio(G,HUMANO,U.navioOrigem,nv.dataset.n); U.modo=null; U.desfazer=null; render(); return; }
  const pm=ev.target.closest('[data-m]');
  if(pm && m==='ladrao'){
    const mi=+pm.dataset.m; U.modo=null; moverPirata(G,HUMANO,mi); render(); await sleep(700);
    const vs=vitimasPirata(G,HUMANO,mi); const fim=()=>{ const r=U.resolve; U.resolve=null; render(); r&&r(); };
    if(!vs.length) fim(); else if(vs.length===1){ roubar(G,HUMANO,vs[0]); fim(); } else abrirVitima(vs,k=>{ roubar(G,HUMANO,k); fim(); });
    return;
  }
  if(e && m==='estrada-gratis'){ construir(G,HUMANO,'estrada',e.dataset.e,{gratis:true}); U.gratis--; if(U.gratis<=0||!(lugaresEstrada(G,HUMANO).length+lugaresNavio(G,HUMANO).length)){ U.modo=null; U.gratis=0; } render(); return; }
  if(t && m==='ladrao'){
    const id=+t.dataset.t; U.modo=null; moverLadrao(G,HUMANO,id); render();
    await sleep(700);
    const vs=vitimasPossiveis(G,HUMANO,id);
    const fim=()=>{ const r=U.resolve; U.resolve=null; render(); r&&r(); };
    if(!vs.length) fim();
    else if(vs.length===1){ roubar(G,HUMANO,vs[0]); fim(); }
    else abrirVitima(vs, k=>{ roubar(G,HUMANO,k); fim(); });
  }
});

document.addEventListener('click', async ev=>{
  const el=ev.target.closest('[data-acao]'); if(!el || el.disabled) return;
  const a=el.dataset.acao, d=el.dataset;
  switch(a){
    case 'menu': if(G) abrirMenu(); else abrirInicio(); break;
    case 'fechar': if(U.janela==='comercio') U.troca=null; fechar(); break;
    case 'novo-jogo': abrirInicio(); break;
    case 'revanche': iniciar(G.mapa.formato,G.mapa.seed,G.usaNavios,G.exp,G.jogadores.length); break;
    case 'expandir': { const j=+d.j; if(cel()){ abrirJogador(j); break; } U.abertos.has(j)?U.abertos.delete(j):U.abertos.add(j); renderLateral(); break; }
    case 'registro': if(G) abrirRegistro(); break;
    case 'continuar': { const s=lerSalvo(); if(s) retomar(s); break; }
    case 'zoom-reset': zoomReset(); break;
    case 'rolar':
      if(!minhaVez()||G.rolou||U.ocupado) return;
      U.desfazer=null; U.ocupado=true; render(); await rolarDados(G,HUMANO,IO); U.ocupado=false; render(); break;
    case 'passar':
      if(!podeAgir()) return; U.desfazer=null; { const f=U.fimTurno; U.fimTurno=null; f&&f(); } break;
    case 'construir': {
      const t=d.t;
      if(U.modo===t){ U.modo=null; render(); return; }
      if(!podeConstruir(t)) return;
      if(t==='carta'){ U.desfazer=null; const c=comprarCarta(G,HUMANO); toast(`Você comprou: ${DEV_INFO[c].nome}`,'ok'); render(); return; }
      U.modo=t; render(); break; }
    case 'cancelar': if(['aldeia','cidade','estrada','navio','cavaleiro','promover','ativar','muralha','expulsar','mover-de','mover-para'].includes(U.modo)){ U.modo=null; render(); } break;
    case 'pular-gratis': U.modo=null; U.gratis=0; render(); break;
    case 'jogar-dev': {
      const t=d.t; if(!podeJogarDev(G,HUMANO,t)||U.ocupado||U.modo) return;
      if(t==='cavaleiro'){ jogarCavaleiroInicio(G,HUMANO); U.ocupado=true; render(); await moverNuvem(G,HUMANO,IO); U.ocupado=false; render(); }
      else if(t==='estradas'){ gastarDev(G,HUMANO,'estradas'); U.gratis=Math.min(2,restam(G,HUMANO,'estrada')+restam(G,HUMANO,'navio')); U.modo= U.gratis&&(lugaresEstrada(G,HUMANO).length+lugaresNavio(G,HUMANO).length) ? 'estrada-gratis' : null; render(); }
      else abrirEscolhaRec(t);
      break; }
    case 'esc': { const r=d.r, n=U.janela==='fartura'?2:1; if(n===1) U.esc=[r]; else if(U.esc.length<2) U.esc.push(r); renderEscolhaRec(); break; }
    case 'esc-limpar': U.esc=[]; renderEscolhaRec(); break;
    case 'fechar-esc': fechar(); break;
    case 'esc-ok': {
      if(U.janela==='fartura') jogarFartura(G,HUMANO,U.esc[0],U.esc[1]); else { const n=jogarMonopolio(G,HUMANO,U.esc[0]); toast(`Você recebeu ${n} de ${RES[U.esc[0]].nome}`,'ok'); }
      fechar(); render(); break; }
    case 'carta-res': abrirComercio(d.r); break;
    case 'comercio': abrirComercio(null); break;
    case 't-mais': { const T=U.troca, o=d.l==='dar'?'rec':'dar'; T[d.l][d.r]++; T[o][d.r]=0; T.resps=null; renderComercio(); break; }
    case 't-menos': { const T=U.troca; T[d.l][d.r]=Math.max(0,T[d.l][d.r]-1); T.resps=null; renderComercio(); break; }
    case 't-limpar': U.troca={dar:vazio(),rec:vazio(),resps:null}; renderComercio(); break;
    case 't-banco': { const T=U.troca; if(!validaTrocaBanco(G,HUMANO,T.dar,T.rec)) return; trocarBanco(G,HUMANO,T.dar,T.rec); U.desfazer=null; U.troca=null; fechar(); toast('Troca feita com o banco','ok'); render(); break; }
    case 't-propor': proporTroca(); break;
    case 't-fechar': fecharTroca(+d.k); break;
    case 'd-mais': U.desc.sel[d.r]++; renderDescarte(); break;
    case 'd-menos': U.desc.sel[d.r]--; renderDescarte(); break;
    case 'd-ok': { const D=U.desc; fechar(); D.res(D.sel); break; }
    case 'vitima': { const f=U.vit; fechar(); f(+d.k); break; }
    case 'o-sim': { const O=U.ofe; fechar(); O.res('aceita'); break; }
    case 'o-nao': { const O=U.ofe; fechar(); O.res('recusa'); break; }
    case 'i-forma': U.ini.formato=d.f; U.ini.navios=null; abrirInicio(); break;
    case 'i-sortear': U.ini.seed=aleatorio(1679616); abrirInicio(); break;
    case 'i-usar': { const s=seedDe($('i-cod').value); if(s!==null){ U.ini.seed=s; abrirInicio(); } else toast('Código inválido'); break; }
    case 'i-ritmo': U.ini.ritmo=+d.v; abrirInicio(); break;
    case 'i-jogar': iniciar(U.ini.formato,U.ini.seed,U.ini.navios,U.ini.exp,U.ini.n); break;
    case 'i-n': U.ini.n=+d.v; abrirInicio(); break;
    case 'i-exp': U.ini.exp={...U.ini.exp,[d.k]:!U.ini.exp[d.k]}; abrirInicio(); break;
    case 'ritmo': U.ritmo=+d.v; if(IO) IO.ritmo=U.ritmo; abrirMenu(); break;
    case 'desfazer': desfazer(); break;
    case 'extra': { const t=d.t; if(U.modo===t||(t==='mover'&&(U.modo==='mover-de'||U.modo==='mover-para'))){ U.modo=null; render(); break; } if(!podeExtra(t)) break; U.modo= t==='mover'?'mover-de':t; render(); break; }
    case 'peixes': abrirPeixes(); break;
    case 'peixe-op': { const id=d.id; fechar(); gastarPeixes(G,HUMANO,id); U.desfazer=null;
      if(id==='nuvem'){ const de=G.tiles.find(t=>t.res==='deserto'); if(de) G.ladrao=de.id; render(); }
      else if(id==='roubar'){ const vs=G.jogadores.filter(p=>p.id!==HUMANO&&total(p.mao)>0).map(p=>p.id); if(vs.length) abrirVitima(vs,k=>{ roubar(G,HUMANO,k); render(); }); else render(); }
      else if(id==='recurso'){ abrirOuro(1,rs=>{ rs.forEach(r=>receber(G,HUMANO,r)); render(); }); }
      else if(id==='estrada'){ U.gratis=1; U.modo=(lugaresEstrada(G,HUMANO).length+lugaresNavio(G,HUMANO).length)?'estrada-gratis':null; render(); }
      else if(id==='carta'){ if(G.baralho.length){ const t=G.baralho.pop(); G.jogadores[HUMANO].dev.push({tipo:t,turno:G.turno}); toast(`Você pegou: ${DEV_INFO[t].nome}`,'ok'); checarVitoria(G); } render(); }
      break; }
    case 'ouro-esc': if(U.esc.length<U.ouroN){ U.esc.push(d.r); renderOuro(); } break;
    case 'ouro-limpar': U.esc=[]; renderOuro(); break;
    case 'ouro-ok': { const r=U.ouroRes, es=U.esc.slice(); fechar(); r(es); break; }
    case 'i-navios': U.ini.navios = d.v==='1'; abrirInicio(); break;
  }
});
document.addEventListener('keydown', ev=>{
  if(ev.key==='Escape'){ if(['aldeia','cidade','estrada','navio','cavaleiro','promover','ativar','muralha','expulsar','mover-de','mover-para'].includes(U.modo)){ U.modo=null; render(); } else if(['comercio','menu'].includes(U.janela)){ fechar(); } }
  if(ev.key===' ' && !U.janela && minhaVez() && !G.rolou && !U.ocupado && !U.modo){ ev.preventDefault(); document.querySelector('[data-acao="rolar"]')?.click(); }
});

let _rz=null; window.addEventListener('resize',()=>{ clearTimeout(_rz); _rz=setTimeout(()=>{ if(G) render(); },150); });

/* começa: monta uma ilha de fundo e abre a tela inicial */
G=novaPartida({formato:U.ini.formato,seed:U.ini.seed,jogadores:PESSOAS.slice(0,4)}); G.ordem=[0,1,2,3]; montarTabuleiro(); render();
G=null;
abrirInicio();
