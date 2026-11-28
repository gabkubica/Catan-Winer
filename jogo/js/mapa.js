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

/* aleatoriedade com semente (só para gerar mapas; os dados usam crypto) */
function rngSeed(seed){ let a=seed>>>0; const r=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; return {r, rr:(x,y)=>x+(y-x)*r(), ri:n=>Math.floor(r()*n)}; }
function embaralhar(a, R){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(R.r()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

function coordsHex(n=2){ const out=[]; for(let r=-n;r<=n;r++) for(let q=Math.max(-n,-r-n);q<=Math.min(n,-r+n);q++) out.push([q,r]); return out; }
function fromAscii(rows){ const out=[]; rows.forEach((row,r)=>[...row].forEach((ch,c)=>{ if(ch==='#') out.push([c-(r-(r&1))/2, r]); })); return out; }

const FORMATOS = {
  classico:   {nome:'Clássico',      desc:'A ilha de sempre.',             coords: coordsHex(2)},
  serra:      {nome:'Serra',         desc:'Comprida, com muita costa.',    coords: fromAscii(['######.','#######','######.'])},
  crescente:  {nome:'Lua crescente', desc:'Um arco aberto para o mar.',    coords: fromAscii(['..####..','.####...','###.....','.####...','..####..'])},
  duas:       {nome:'Duas ilhas',    desc:'Um estreito no meio.',          coords: fromAscii(['.##...###','###...###','.##...###','..#...##.'])},
  arquipelago:{nome:'Arquipélago',   desc:'Ilhotas: portos valem ouro.',   coords: fromAscii(['###...##','##...###','...##...','##...###','.#....#.'])},
};

const BAG_RES  = ['madeira','madeira','madeira','madeira','argila','argila','argila','la','la','la','la','trigo','trigo','trigo','trigo','pedra','pedra','pedra','deserto'];
const BAG_NUM  = [2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
const BAG_PORT = ['3:1','3:1','3:1','3:1','madeira','argila','la','trigo','pedra'];

const codigoDe = seed => 'TRR-'+(seed>>>0).toString(36).toUpperCase().padStart(4,'0');
const seedDe = cod => { const m=String(cod).trim().toUpperCase().replace(/^TRR-?/,''); const n=parseInt(m,36); return Number.isFinite(n)?n:null; };

function gerarMapa(formato='classico', seed=1){
  const R = rngSeed(seed*2654435761);
  const C = FORMATOS[formato].coords;
  const land = new Set(C.map(([q,r])=>q+','+r));
  const nb = (q,r)=>DIRS.map(([dq,dr])=>[q+dq,r+dr]).filter(([a,b])=>land.has(a+','+b));
  let tiles = null;
  for(let tent=0; tent<20000; tent++){
    const rs = embaralhar(BAG_RES,R), ns = embaralhar(BAG_NUM,R); let ni=0;
    const tt = C.map(([q,r],i)=>({id:i,q,r,res:rs[i],num: rs[i]==='deserto'?0:ns[ni++]}));
    const at = new Map(tt.map(t=>[t.q+','+t.r,t]));
    let ok = true;
    for(const t of tt){
      const viz = nb(t.q,t.r).map(([a,b])=>at.get(a+','+b));
      for(const u of viz){
        if((t.num===6||t.num===8)&&(u.num===6||u.num===8)) ok=false;
        if(t.num && t.num===u.num) ok=false;
      }
      if(viz.filter(u=>u.res===t.res).length>=2) ok=false; // evita 3 iguais juntos
      if(!ok) break;
    }
    if(ok){ tiles=tt; break; }
    if(tent===19999) tiles=tt;
  }
  // centro
  const cx = C.reduce((s,[q,r])=>s+hx(q,r)[0],0)/C.length, cy = C.reduce((s,[q,r])=>s+hx(q,r)[1],0)/C.length;
  // costa
  const costa=[];
  tiles.forEach(t=>DIRS.forEach(([dq,dr],k)=>{ if(!land.has((t.q+dq)+','+(t.r+dr))){ const a=vtxPt(t.q,t.r,k), b=vtxPt(t.q,t.r,(k+1)%6); const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2; costa.push({q:t.q,r:t.r,k,ang:Math.atan2(my-cy,mx-cx),a,b}); }}));
  costa.sort((u,v)=>u.ang-v.ang);
  const off = R.ri(costa.length), portos=[], usados=new Set(), step=costa.length/9;
  for(let i=0;i<9;i++){
    let j=Math.round(off+i*step)%costa.length, tries=0;
    const bloqueado = e => usados.has(vkey(e.a))||usados.has(vkey(e.b));
    while(tries<costa.length && bloqueado(costa[j])){ j=(j+1)%costa.length; tries++; }
    const e=costa[j]; usados.add(vkey(e.a)); usados.add(vkey(e.b));
    // afasta o próximo porto um pouco: marca os vizinhos dos vértices
    portos.push({...e});
  }
  const tipos = embaralhar(BAG_PORT,R); portos.forEach((p,i)=>p.tipo=tipos[i]);
  const deserto = tiles.find(t=>t.res==='deserto');
  return {formato, seed, codigo:codigoDe(seed), tiles, portos, ladrao: deserto.id, cx, cy};
}

/* grafo de vértices e arestas */
function montarGrafo(mapa){
  const V=new Map(), E=new Map();
  mapa.tiles.forEach(t=>{
    for(let k=0;k<6;k++){ const p=vtxPt(t.q,t.r,k), key=vkey(p);
      if(!V.has(key)) V.set(key,{key,x:p[0],y:p[1],tiles:[],adj:[],arestas:[],porto:null});
      V.get(key).tiles.push(t.id); }
    for(let k=0;k<6;k++){ const a=vkey(vtxPt(t.q,t.r,k)), b=vkey(vtxPt(t.q,t.r,(k+1)%6)), e=ekey(a,b);
      if(!E.has(e)){ E.set(e,{key:e,a,b,tiles:[]}); V.get(a).adj.push(b); V.get(b).adj.push(a); V.get(a).arestas.push(e); V.get(b).arestas.push(e); }
      E.get(e).tiles.push(t.id); }
  });
  mapa.portos.forEach(p=>{ [p.a,p.b].forEach(pt=>{ const v=V.get(vkey(pt)); if(v) v.porto=p.tipo; }); });
  return {V,E};
}

if(typeof module!=='undefined') module.exports={SQ3,RECURSOS,DIRS,hx,vtxPt,vkey,ekey,PIPS,rngSeed,embaralhar,coordsHex,FORMATOS,gerarMapa,montarGrafo,codigoDe,seedDe};
