/* Terroir · geometria, formatos de ilha e gerador de mapas (sem DOM) */
'use strict';

const SQ3 = Math.sqrt(3);
const RECURSOS = ['madeira','argila','la','trigo','pedra'];
const DIRS = [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]; // vizinho pela aresta k (k liga o vértice k ao k+1)
const hx = (q,r)=>[SQ3*(q+r/2), 1.5*r];
const vtxPt = (q,r,k)=>{ const [x,y]=hx(q,r), a=Math.PI/180*(60*k-30); return [x+Math.cos(a), y+Math.sin(a)]; };
const vkey = ([x,y])=>Math.round(x*100)+','+Math.round(y*100);
const ekey = (a,b)=> a<b ? a+'|'+b : b+'|'+a;
const PIPS = n => n ? 6-Math.abs(7-n) : 0;
const hk = (q,r)=>q+','+r;
const hdist = (a,b)=>(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[0]+a[1]-b[0]-b[1]))/2;

/* aleatoriedade com semente (só para gerar mapas; os dados usam crypto) */
function rngSeed(seed){ let a=seed>>>0; const r=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; return {r, rr:(x,y)=>x+(y-x)*r(), ri:n=>Math.floor(r()*n)}; }
function embaralhar(a, R){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(R.r()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

function coordsHex(n=2){ const out=[]; for(let r=-n;r<=n;r++) for(let q=Math.max(-n,-r-n);q<=Math.min(n,-r+n);q++) out.push([q,r]); return out; }
function fromAscii(rows){ const out=[]; rows.forEach((row,r)=>[...row].forEach((ch,c)=>{ if(ch==='#') out.push([c-(r-(r&1))/2, r]); })); return out; }
const anel = n => coordsHex(n).filter(c=>hdist(c,[0,0])===n);

/* ---------- formatos gerados ---------- */
function continente(R, n=20){
  const s=new Set([hk(0,0)]), lista=[[0,0]];
  while(lista.length<n){
    const front=new Map();
    lista.forEach(([q,r])=>DIRS.forEach(([dq,dr])=>{ const k=hk(q+dq,r+dr); if(s.has(k)) return; const c=[q+dq,r+dr]; const viz=DIRS.filter(([a,b])=>s.has(hk(c[0]+a,c[1]+b))).length; front.set(k,{c,w:Math.pow(viz,2.2)+.15}); }));
    const arr=[...front.values()], tot=arr.reduce((a,x)=>a+x.w,0); let x=R.r()*tot;
    for(const it of arr){ x-=it.w; if(x<=0){ s.add(hk(...it.c)); lista.push(it.c); break; } }
  }
  return lista;
}
function arquipelagoAleatorio(R, n=21){
  const ilhas=[], ocup=new Map(); let total=0;
  const nIlhas=3+R.ri(3);
  const tamanhos=[]; let resto=n; for(let i=0;i<nIlhas;i++){ const t=i===nIlhas-1?resto:Math.max(3,Math.round(n/nIlhas+R.rr(-2,2))); tamanhos.push(Math.min(t,resto-(nIlhas-1-i)*3)); resto-=tamanhos[i]; }
  const livre=(c,id)=>!ocup.has(hk(...c)) && DIRS.every(([a,b])=>{ const o=ocup.get(hk(c[0]+a,c[1]+b)); return o===undefined||o===id; });
  for(let i=0;i<nIlhas;i++){
    let centro=null;
    for(let t=0;t<400&&!centro;t++){ const c=[R.ri(9)-4,R.ri(7)-3]; if(hdist(c,[0,0])>4) continue; if(livre(c,i) && [...ocup.keys()].every(k=>{ const [q,r]=k.split(',').map(Number); return hdist([q,r],c)>=3; })) centro=c; }
    if(!centro) continue;
    ocup.set(hk(...centro),i); const lista=[centro];
    for(let t=0;t<200 && lista.length<tamanhos[i];t++){ const b=lista[R.ri(lista.length)], d=DIRS[R.ri(6)], c=[b[0]+d[0],b[1]+d[1]]; if(livre(c,i)){ ocup.set(hk(...c),i); lista.push(c); } }
    ilhas.push(...lista);
  }
  return ilhas;
}

const FORMATOS = {
  classico:    {nome:'Clássico',       desc:'A ilha de sempre.',                    coords:()=>coordsHex(2)},
  serra:       {nome:'Serra',          desc:'Comprida, com muita costa.',           coords:()=>fromAscii(['######.','#######','######.'])},
  crescente:   {nome:'Lua crescente',  desc:'Um arco aberto para o mar.',           coords:()=>fromAscii(['..####..','.####...','###.....','.####...','..####..'])},
  estrela:     {nome:'Estrela',        desc:'Seis braços: cada ponta é disputada.', coords:()=>coordsHex(1).concat(...DIRS.map(([q,r])=>[[2*q,2*r],[3*q,3*r]]))},
  atol:        {nome:'Atol',           desc:'Um anel com uma lagoa no meio.',       navios:true, coords:()=>anel(2).concat(anel(3).filter((c,i)=>i%2===0))},
  rio:         {nome:'Rio',            desc:'Um canal corta a ilha ao meio.',       navios:true, coords:()=>coordsHex(3).filter(([q,r])=>r!==0 && Math.abs(r)<=2 && hdist([q,r],[0,0])<=3)},
  duas:        {nome:'Duas ilhas',     desc:'Um estreito no meio.',                 navios:true, coords:()=>fromAscii(['.##...###','###...###','.##...###','..#...##.'])},
  ampulheta:   {nome:'Ampulheta',      desc:'Duas metades ligadas por um istmo.',   coords:()=>coordsHex(1).map(([q,r])=>[q-2,r]).concat(coordsHex(1).map(([q,r])=>[q+3,r-1]),[[0,0],[1,-1],[1,0],[0,1],[-1,-2],[2,1]])},
  arquipelago: {nome:'Arquipélago',    desc:'Ilhotas: portos e navios valem ouro.', navios:true, coords:()=>fromAscii(['###...##','##...###','...##...','##...###','.#....#.'])},
  continente:  {nome:'Continente surpresa', desc:'Uma ilha nova, sorteada do zero.', gerado:true, coords:(R,g)=>continente(R,g?28+R.ri(3):19+R.ri(3))},
  ilhas:       {nome:'Ilhas surpresa', desc:'Várias ilhas sorteadas: precisa de navio.', gerado:true, navios:true, coords:(R,g)=>arquipelagoAleatorio(R,g?31:21)},
  grande:      {nome:'Grande',          desc:'A ilha maior, para 5 ou 6 jogadores.', soGrande:true, coords:()=>fromAscii(['..###..','.####..','.#####.','######.','.#####.','.####..','..###..'])},
};

/* ---------- bolsas de terrenos e números para n terrenos ---------- */
function bolsas(n){
  const des = n>=27?2:1, m=n-des, base={madeira:4,argila:3,la:4,trigo:4,pedra:3};
  const q={}; let soma=0; RECURSOS.forEach(r=>{ q[r]=Math.max(2,Math.floor(base[r]*m/18)); soma+=q[r]; });
  const ordem=['madeira','trigo','la','argila','pedra','madeira','trigo','la','argila','pedra'];
  for(let i=0;soma<m;i++){ q[ordem[i%ordem.length]]++; soma++; }
  for(let i=0;soma>m;i++){ const r=ordem[ordem.length-1-(i%ordem.length)]; if(q[r]>2){ q[r]--; soma--; } }
  const res=[]; RECURSOS.forEach(r=>{ for(let i=0;i<q[r];i++) res.push(r); }); for(let i=0;i<des;i++) res.push('deserto');
  let num=[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
  const extra=[5,9,4,10,6,8,3,11,5,9,4,10];
  for(let i=0;num.length<m;i++) num.push(extra[i%extra.length]);
  const tirar=[2,12,3,11,4,10,5,9];
  for(let i=0;num.length>m;i++){ const k=num.indexOf(tirar[i%tirar.length]); if(k>=0) num.splice(k,1); }
  return {res,num};
}
const BAG_PORT = ['3:1','3:1','3:1','3:1','madeira','argila','la','trigo','pedra'];

const codigoDe = seed => 'TRR-'+(seed>>>0).toString(36).toUpperCase().padStart(4,'0');
const seedDe = cod => { const m=String(cod).trim().toUpperCase().replace(/^TRR-?/,''); const n=parseInt(m,36); return Number.isFinite(n)?n:null; };

/* ilhas = grupos de terrenos ligados */
function ilhasDe(coords){
  const s=new Map(coords.map((c,i)=>[hk(...c),i])), id=new Array(coords.length).fill(-1); let n=0;
  coords.forEach((c,i)=>{ if(id[i]>=0) return; const fila=[i]; id[i]=n; while(fila.length){ const k=fila.pop(), [q,r]=coords[k]; DIRS.forEach(([a,b])=>{ const j=s.get(hk(q+a,r+b)); if(j!==undefined && id[j]<0){ id[j]=n; fila.push(j); } }); } n++; });
  return {id, n};
}

function gerarMapa(formato='classico', seed=1, opts={}){
  let F = FORMATOS[formato] || FORMATOS.classico;
  if(opts.grande && !F.gerado) F=FORMATOS.grande;
  const R = rngSeed(seed*2654435761 + formato.length*977);
  let C = F.coords(rngSeed(seed*7919+13), !!opts.grande);
  // remove repetidos
  const vistos=new Set(); C=C.filter(c=>{ const k=hk(...c); if(vistos.has(k)) return false; vistos.add(k); return true; });
  const land = new Set(C.map(c=>hk(...c)));
  const nb = (q,r)=>DIRS.map(([dq,dr])=>[q+dq,r+dr]).filter(([a,b])=>land.has(hk(a,b)));
  const {res:BR, num:BN} = bolsas(C.length);
  let tiles = null, melhor=null, mp=1e9;
  for(let tent=0; tent<6000; tent++){
    const rs = embaralhar(BR,R), ns = embaralhar(BN,R); let ni=0;
    const tt = C.map(([q,r],i)=>({id:i,q,r,res:rs[i],num: rs[i]==='deserto'?0:ns[ni++]}));
    const at = new Map(tt.map(t=>[hk(t.q,t.r),t]));
    let pen=0;
    for(const t of tt){
      const viz = nb(t.q,t.r).map(([a,b])=>at.get(hk(a,b)));
      for(const u of viz){
        if((t.num===6||t.num===8)&&(u.num===6||u.num===8)) pen+=5;
        if(t.num && t.num===u.num) pen+=2;
      }
      if(viz.filter(u=>u.res===t.res).length>=2) pen+=1;
    }
    if(pen<mp){ mp=pen; melhor=tt; }
    if(pen===0){ break; }
  }
  tiles = melhor;
  const cx = C.reduce((s,[q,r])=>s+hx(q,r)[0],0)/C.length, cy = C.reduce((s,[q,r])=>s+hx(q,r)[1],0)/C.length;
  // mar: tudo a 1 hexágono da terra, mais os canais e lagoas a 2 hexágonos
  const mar1=new Set(), mar=[];
  C.forEach(([q,r])=>DIRS.forEach(([a,b])=>{ const k=hk(q+a,r+b); if(!land.has(k) && !mar1.has(k)){ mar1.add(k); mar.push([q+a,r+b]); } }));
  const mar2=new Set();
  mar.slice().forEach(([q,r])=>DIRS.forEach(([a,b])=>{ const c=[q+a,r+b], k=hk(...c); if(land.has(k)||mar1.has(k)||mar2.has(k)) return; const viz=DIRS.filter(([x,y])=>mar1.has(hk(c[0]+x,c[1]+y))).length; if(viz>=3){ mar2.add(k); mar.push(c); } }));
  // costa e portos
  const costa=[];
  tiles.forEach(t=>DIRS.forEach(([dq,dr],k)=>{ if(!land.has(hk(t.q+dq,t.r+dr))){ const a=vtxPt(t.q,t.r,k), b=vtxPt(t.q,t.r,(k+1)%6); const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2; costa.push({q:t.q,r:t.r,k,ang:Math.atan2(my-cy,mx-cx),a,b,d:Math.hypot(mx-cx,my-cy)}); }}));
  costa.sort((u,v)=>u.ang-v.ang);
  const nPortos = Math.min(BAG_PORT.length+(opts.grande?2:0), Math.floor(costa.length/3));
  const off = R.ri(costa.length), portos=[], usados=new Set(), step=costa.length/nPortos;
  for(let i=0;i<nPortos;i++){
    let j=Math.round(off+i*step)%costa.length, tries=0;
    const bloqueado = e => usados.has(vkey(e.a))||usados.has(vkey(e.b));
    while(tries<costa.length && bloqueado(costa[j])){ j=(j+1)%costa.length; tries++; }
    if(tries>=costa.length) break;
    const e=costa[j]; usados.add(vkey(e.a)); usados.add(vkey(e.b));
    portos.push({...e});
  }
  const tipos = embaralhar(BAG_PORT.concat(nPortos>9?['3:1','3:1']:[]),R); portos.forEach((p,i)=>p.tipo=tipos[i]);
  const deserto = tiles.find(t=>t.res==='deserto');
  const ilhas = ilhasDe(C);
  tiles.forEach((t,i)=>t.ilha=ilhas.id[i]);
  const tam=new Array(ilhas.n).fill(0); ilhas.id.forEach(i=>tam[i]++); const principal=tam.indexOf(Math.max(...tam));
  // rios de ouro: dois terrenos, de preferência fora da ilha principal
  if(opts.ouro){
    const cand=embaralhar(tiles.filter(t=>t.res!=='deserto' && t.num!==6 && t.num!==8),R).sort((a,b)=>(a.ilha===principal)-(b.ilha===principal));
    cand.slice(0,2).forEach(t=>t.res='ouro');
  }
  // névoa: tudo fora da ilha principal começa escondido
  let escondidos=[];
  if(opts.nevoa && ilhas.n>1){ // a(s) maior(es) ilha(s) aparecem até ter uns 12 terrenos à vista
    const ordem=[...Array(ilhas.n).keys()].sort((a,b)=>tam[b]-tam[a]), vis=new Set(); let n=0;
    for(const i of ordem){ if(n>=12 && vis.size) break; vis.add(i); n+=tam[i]; }
    if(vis.size<ilhas.n) escondidos=tiles.filter(t=>!vis.has(t.ilha)).map(t=>t.id); }
  // pesqueiros: arestas de costa livres de porto, com números
  let pesqueiros=[];
  if(opts.pescadores){
    const livres=costa.filter(e=>!usados.has(vkey(e.a))&&!usados.has(vkey(e.b)));
    const nums=embaralhar([4,5,6,8,9,10],R), us=new Set(), passo=Math.max(1,Math.floor(livres.length/6));
    for(let i=0;i<livres.length && pesqueiros.length<6;i+=passo){ const e=livres[(i+R.ri(passo))%livres.length]; if(us.has(vkey(e.a))||us.has(vkey(e.b))) continue; us.add(vkey(e.a)); us.add(vkey(e.b)); pesqueiros.push({...e,num:nums[pesqueiros.length]}); }
  }
  return {formato, seed, codigo:codigoDe(seed), tiles, portos, mar, nIlhas:ilhas.n, ladrao: deserto?deserto.id:0, cx, cy, navios: !!F.navios || ilhas.n>1, escondidos, pesqueiros, grande:!!opts.grande};
}

/* grafo de vértices e arestas (terra e mar) */
function montarGrafo(mapa){
  const V=new Map(), E=new Map();
  const hexes = mapa.tiles.map(t=>({q:t.q,r:t.r,terra:t.id})).concat(mapa.mar.map(([q,r])=>({q,r,terra:-1})));
  hexes.forEach(h=>{
    for(let k=0;k<6;k++){ const p=vtxPt(h.q,h.r,k), key=vkey(p);
      if(!V.has(key)) V.set(key,{key,x:p[0],y:p[1],tiles:[],mar:0,adj:[],arestas:[],porto:null});
      const v=V.get(key); if(h.terra>=0) v.tiles.push(h.terra); else v.mar++; }
    for(let k=0;k<6;k++){ const a=vkey(vtxPt(h.q,h.r,k)), b=vkey(vtxPt(h.q,h.r,(k+1)%6)), e=ekey(a,b);
      if(!E.has(e)){ E.set(e,{key:e,a,b,tiles:[],mar:0}); V.get(a).adj.push(b); V.get(b).adj.push(a); V.get(a).arestas.push(e); V.get(b).arestas.push(e); }
      const ed=E.get(e); if(h.terra>=0) ed.tiles.push(h.terra); else ed.mar++; }
  });
  E.forEach(e=>{ e.terra = e.tiles.length>0; e.agua = e.mar>0 || e.tiles.length===1; });
  mapa.portos.forEach(p=>{ [p.a,p.b].forEach(pt=>{ const v=V.get(vkey(pt)); if(v) v.porto=p.tipo; }); });
  return {V,E};
}

if(typeof module!=='undefined') module.exports={};
