/* =========================================================
   Terroir v2 · peças, gerador de mapas e tabuleiro
   Usa as formas de ../pecas.js (cenas, glifos, granulado).
   ========================================================= */

/* ---------- jogadores: 4 cores bem diferentes entre si e dos terrenos ---------- */
const PLAYERS = {
  rosa:  {cor:'#e0457b', fundo:'#fbe3ea', texto:'#fffaf2', traco:'#221c1e', nome:'Rosa'},
  azul:  {cor:'#2f6fd6', fundo:'#dde8fa', texto:'#fffaf2', traco:'#221c1e', nome:'Azul'},
  branco:{cor:'#fffaf2', fundo:'#f4ede0', texto:'#221c1e', traco:'#221c1e', nome:'Branco'},
  preto: {cor:'#2a2326', fundo:'#e2dbd6', texto:'#fffaf2', traco:'#fffaf2', nome:'Preto'},
};

/* ---------- terreno: fusão do Cartaz (cor chapada) com os desenhos do Papel ---------- */
function cenaF(res, W, H, seed){
  const p = PAL[RES[res].pal], s=Math.min(W,H), R=rng(seed*31+7);
  const mid = mix(p.a,p.c,.45), dark = p.c;
  let o = `<rect width="${W}" height="${H}" fill="${p.a}"/>`;
  switch(res){
    case 'madeira':
      o += circ(W*R.rr(.64,.72),H*.3,s*.08,CREAM);
      o += hill(W,H,H*.68,[[W*.3,H*.1,W*.4]],mid);
      o += pine(W*.36,H*.72,H*.4,p.b,mid)+pine(W*.56,H*.78,H*.5,dark,dark)+pine(W*.74,H*.74,H*.34,p.b,mid);
      o += hill(W,H,H*.84,[[W*.5,H*.03,W*.5]],dark);
      break;
    case 'argila':
      o += circ(W*.42,H*.46,s*.19,p.b)+ring(W*.42,H*.46,s*.14,CREAM,s*.018);
      o += hill(W,H,H*.64,[[W*.75,H*.1,W*.35]],mid);
      o += hill(W,H,H*.78,[[W*.25,H*.06,W*.35]],dark);
      for(let r=0;r<2;r++) for(let i=0;i<3-r;i++){ const bw=s*.13,bh=s*.065; o+=`<rect x="${f(W*.5-bw*1.55+i*bw*1.08+r*bw*.54)}" y="${f(H*.74-r*bh*1.15)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bh*.25)}" fill="${CREAM}"/>`; }
      break;
    case 'la':
      o += cloud(W*.2,H*.26,s*.05,CREAM)+cloud(W*.62,H*.19,s*.04,CREAM);
      o += hill(W,H,H*.6,[[W*.2,H*.1,W*.4],[W*.85,H*.06,W*.3]],mid);
      o += hill(W,H,H*.78,[[W*.7,H*.05,W*.45]],dark);
      o += sheep(W*.38,H*.62,s*.09,CREAM,dark)+sheep(W*.64,H*.75,s*.075,CREAM,'#221c1e');
      break;
    case 'trigo':
      for(let i=0;i<9;i++){const a=Math.PI*(1.08+i*.105),r1=s*.24,r2=s*.35;o+=`<path d="M${f(W*.5+Math.cos(a)*r1)} ${f(H*.62+Math.sin(a)*r1)}L${f(W*.5+Math.cos(a)*r2)} ${f(H*.62+Math.sin(a)*r2)}" stroke="${p.b}" stroke-width="${f(s*.022)}" stroke-linecap="round"/>`;}
      o += circ(W*.5,H*.62,s*.19,CREAM);
      o += hill(W,H,H*.64,[],dark);
      for(let i=0;i<5;i++) o += stalk(W*(.28+i*.11),H*(.9-(i%2)*.04),H*R.rr(.24,.3),p.b);
      break;
    case 'pedra':
      o += circ(W*.75,H*.26,s*.06,CREAM);
      o += `<path d="M${f(W*.06)} ${f(H*.8)}L${f(W*.37)} ${f(H*.28)}L${f(W*.64)} ${f(H*.8)}Z" fill="${p.b}"/>`;
      o += `<path d="M${f(W*.37)} ${f(H*.28)}L${f(W*.29)} ${f(H*.42)}L${f(W*.34)} ${f(H*.4)}L${f(W*.39)} ${f(H*.44)}L${f(W*.45)} ${f(H*.41)}Z" fill="${CREAM}"/>`;
      o += `<path d="M${f(W*.38)} ${f(H*.86)}L${f(W*.67)} ${f(H*.4)}L${f(W*.98)} ${f(H*.86)}Z" fill="${dark}"/>`;
      o += `<path d="M${f(W*.67)} ${f(H*.4)}L${f(W*.6)} ${f(H*.51)}L${f(W*.65)} ${f(H*.49)}L${f(W*.69)} ${f(H*.53)}L${f(W*.74)} ${f(H*.51)}Z" fill="${CREAM}"/>`;
      o += hill(W,H,H*.84,[[W*.4,H*.03,W*.5]],mid);
      break;
    case 'deserto':
      o += circ(W*.6,H*.4,s*.16,CREAM);
      o += hill(W,H,H*.62,[[W*.25,H*.1,W*.4]],p.b);
      o += hill(W,H,H*.78,[[W*.78,H*.08,W*.4]],dark);
      o += birds(2,W*.24,H*.3,s*.03,dark);
      break;
  }
  return o;
}

/* ---------- geometria hexagonal (pontudo em cima) ---------- */
const DIRS = [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]; // vizinho pela aresta k
const hx = (q,r)=>[SQ3*(q+r/2), 1.5*r];                  // centro em unidades de R
const vtx = (q,r,k)=>{ const [x,y]=hx(q,r), a=Math.PI/180*(60*k-30); return [x+Math.cos(a), y+Math.sin(a)]; };
const vkey = ([x,y])=>Math.round(x*100)+','+Math.round(y*100);

/* ---------- formatos de ilha (19 terrenos, regras clássicas) ---------- */
function fromAscii(rows){ const out=[]; rows.forEach((row,r)=>[...row].forEach((ch,c)=>{ if(ch==='#') out.push([c-(r-(r&1))/2, r]); })); return out; }
const FORMATOS = {
  classico:   {nome:'Clássico',     desc:'A ilha de sempre',               coords: coords()},
  serra:      {nome:'Serra',        desc:'Comprida, com muita costa',      coords: fromAscii(['######.','#######','######.'])},
  crescente:  {nome:'Lua crescente',desc:'Um arco aberto para o mar',      coords: fromAscii(['..####..','.####...','###.....','.####...','..####..'])},
  duas:       {nome:'Duas ilhas',   desc:'Um estreito no meio',            coords: fromAscii(['.##...###','###...###','.##...###','..#...##.'])},
  arquipelago:{nome:'Arquipélago',  desc:'Ilhotas: portos valem ouro',     coords: fromAscii(['###...##','##...###','...##...','##...###','.#....#.'])},
};

/* ---------- gerador de mapas ---------- */
const BAG_RES = ['madeira','madeira','madeira','madeira','argila','argila','argila','la','la','la','la','trigo','trigo','trigo','trigo','pedra','pedra','pedra','deserto'];
const BAG_NUM = [2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
const BAG_PORT = ['3:1','3:1','3:1','3:1','madeira','argila','la','trigo','pedra'];
const PIPS = n => n ? 6-Math.abs(7-n) : 0;
function shuffle(a, R){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(R.r()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

function gerarMapa(formato='classico', seed=1, regras={}){
  const R = rng(seed);
  const C = FORMATOS[formato].coords;
  // centraliza
  const cx = C.reduce((s,[q,r])=>s+hx(q,r)[0],0)/C.length, cy = C.reduce((s,[q,r])=>s+hx(q,r)[1],0)/C.length;
  const land = new Map(C.map(([q,r])=>[q+','+r,true]));
  const nb = (q,r)=>DIRS.map(([dq,dr])=>[q+dq,r+dr]).filter(([a,b])=>land.has(a+','+b));
  let tiles;
  for(let tent=0; tent<4000; tent++){
    const rs = shuffle(BAG_RES,R), ns = shuffle(BAG_NUM,R); let ni=0;
    tiles = C.map(([q,r],i)=>({q,r,res:rs[i],num: rs[i]==='deserto'?0:ns[ni++]}));
    const at = new Map(tiles.map(t=>[t.q+','+t.r,t]));
    let ok = true;
    for(const t of tiles){
      for(const [a,b] of nb(t.q,t.r)){ const u=at.get(a+','+b);
        if((t.num===6||t.num===8)&&(u.num===6||u.num===8)) ok=false;          // 6 e 8 nunca vizinhos
        if(regras.semRepetir!==false && t.num && t.num===u.num) ok=false;     // mesmo número não encosta
      }
      if(regras.agrupar===false){ const same=nb(t.q,t.r).filter(([a,b])=>at.get(a+','+b).res===t.res).length; if(same>=2) ok=false; }
    }
    if(ok) break;
  }
  // costa: arestas que dão para o mar, em volta da ilha
  const coast=[];
  tiles.forEach(t=>DIRS.forEach(([dq,dr],k)=>{ if(!land.has((t.q+dq)+','+(t.r+dr))){ const a=vtx(t.q,t.r,k), b=vtx(t.q,t.r,(k+1)%6); const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2; coast.push({q:t.q,r:t.r,k,ang:Math.atan2(my-cy,mx-cx),a,b}); }}));
  coast.sort((u,v)=>u.ang-v.ang);
  const off = Math.floor(R.r()*coast.length), ports=[], used=new Set();
  const step = coast.length/9;
  for(let i=0;i<9;i++){
    let j = Math.round(off+i*step)%coast.length, tries=0;
    while(tries<coast.length && (used.has(vkey(coast[j].a))||used.has(vkey(coast[j].b)))){ j=(j+1)%coast.length; tries++; }
    const e=coast[j]; used.add(vkey(e.a)); used.add(vkey(e.b));
    // marca vizinhas para portos não encostarem
    ports.push({...e});
  }
  const ptypes = shuffle(BAG_PORT,R); ports.forEach((p,i)=>p.tipo=ptypes[i]);
  const desert = tiles.find(t=>t.res==='deserto');
  return {formato, seed, tiles, ports, robber:[desert.q,desert.r], cx, cy};
}

/* ---------- grafo de vértices (para colocar peças) ---------- */
function grafo(mapa){
  const V=new Map();
  mapa.tiles.forEach(t=>{ for(let k=0;k<6;k++){ const p=vtx(t.q,t.r,k), key=vkey(p); if(!V.has(key)) V.set(key,{key,x:p[0],y:p[1],tiles:[],adj:new Set()}); V.get(key).tiles.push(t); }
    for(let k=0;k<6;k++){ const a=vkey(vtx(t.q,t.r,k)), b=vkey(vtx(t.q,t.r,(k+1)%6)); V.get(a).adj.add(b); V.get(b).adj.add(a); } });
  V.forEach(v=>{ v.pips=v.tiles.reduce((s,t)=>s+PIPS(t.num),0); v.res=new Set(v.tiles.filter(t=>t.num).map(t=>t.res)); });
  return V;
}

/* fase de fundação simulada: cada um escolhe o melhor lugar livre (ordem 1-2-3-4-4-3-2-1) */
function fundar(mapa, ordem, extras={}){
  const V=grafo(mapa), pecas=[], estradas=[], tomado=new Set();
  const livre = v => !tomado.has(v.key) && [...v.adj].every(k=>!tomado.has(k));
  const temRes = {};
  const seq = ordem.concat(ordem.slice().reverse());
  seq.forEach(j=>{
    temRes[j]=temRes[j]||new Set();
    let best=null, bs=-1;
    V.forEach(v=>{ if(!livre(v)) return; const div=[...v.res].filter(r=>!temRes[j].has(r)).length; const sc=v.pips+div*1.6+(v.tiles.length===3?.5:0); if(sc>bs){bs=sc;best=v;} });
    tomado.add(best.key); best.res.forEach(r=>temRes[j].add(r));
    pecas.push({v:best.key,j,tipo:'aldeia'});
    // estrada para o vizinho mais promissor
    let bn=null,bns=-1; best.adj.forEach(k=>{ const n=V.get(k); const sc=[...n.adj].reduce((s,kk)=>s+(V.get(kk).pips||0),0); if(sc>bns){bns=sc;bn=n;} });
    estradas.push({a:best.key,b:bn.key,j});
  });
  // crescimento: algumas estradas e cidades a mais
  (extras.estradas||[]).forEach(([j,n])=>{ for(let i=0;i<n;i++){ const minhas=estradas.filter(e=>e.j===j); const ponta=minhas[minhas.length-1]; const v=V.get(ponta.b); const usados=new Set(estradas.map(e=>[e.a,e.b].sort().join('|'))); let nx=null,sc=-1; v.adj.forEach(k=>{ if(usados.has([v.key,k].sort().join('|'))) return; const s=V.get(k).pips+(tomado.has(k)?-9:0); if(s>sc){sc=s;nx=k;} }); if(nx) estradas.push({a:v.key,b:nx,j}); } });
  (extras.cidades||[]).forEach(j=>{ const p=pecas.find(p=>p.j===j&&p.tipo==='aldeia'); if(p) p.tipo='cidade'; });
  (extras.aldeias||[]).forEach(j=>{ const minhas=estradas.filter(e=>e.j===j); for(const e of minhas.slice().reverse()){ const v=V.get(e.b); if(livre(v)){ tomado.add(v.key); pecas.push({v:v.key,j,tipo:'aldeia'}); break; } } });
  return {V, pecas, estradas};
}

/* ---------- desenho do tabuleiro ---------- */
function desenhaPorto(p, R, ox, oy, mapa){
  const [tx,ty]=hx(p.q,p.r); const a=p.a, b=p.b; const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2;
  const dx=mx-tx, dy=my-ty, L=Math.hypot(dx,dy); const bx=mx+dx/L*.78, by=my+dy/L*.78;
  const X=v=>f(ox+v*R), Y=v=>f(oy+v*R);
  const isGen = p.tipo==='3:1', pal = isGen?null:PAL[RES[p.tipo].pal];
  let o='';
  // píer: duas pranchas até os vértices
  [a,b].forEach(v=>{ o+=`<path d="M${X(v[0])} ${Y(v[1])}L${X(bx)} ${Y(by)}" stroke="#221c1e" stroke-width="${f(R*.15)}" stroke-linecap="round"/><path d="M${X(v[0])} ${Y(v[1])}L${X(bx)} ${Y(by)}" stroke="#e9d3a8" stroke-width="${f(R*.09)}" stroke-linecap="round" stroke-dasharray="${f(R*.07)} ${f(R*.035)}"/>`; });
  // pontos de atracação (os dois vértices que usam o porto)
  [a,b].forEach(v=>{ o+=`<circle cx="${X(v[0])}" cy="${Y(v[1])}" r="${f(R*.085)}" fill="#fffaf2" stroke="#221c1e" stroke-width="${f(R*.035)}"/>`; });
  // selo
  const rr=R*.34;
  o+=`<circle cx="${X(bx)}" cy="${Y(by)}" r="${f(rr+R*.05)}" fill="#221c1e"/>`;
  o+=`<circle cx="${X(bx)}" cy="${Y(by)}" r="${f(rr)}" fill="${isGen?'#fffaf2':pal.a}"/>`;
  if(isGen) o+=`<text x="${X(bx)}" y="${f(oy+by*R+R*.1)}" text-anchor="middle" class="porto-t" style="font-size:${f(R*.27)}px" fill="#221c1e">3:1</text>`;
  else { o+=glyph(p.tipo, ox+bx*R, oy+by*R-R*.02, rr*1.15, CREAM, pal.a);
    o+=`<rect x="${f(ox+bx*R-R*.22)}" y="${f(oy+by*R+rr*.62)}" width="${f(R*.44)}" height="${f(R*.24)}" rx="${f(R*.12)}" fill="#221c1e"/><text x="${X(bx)}" y="${f(oy+by*R+rr*.62+R*.175)}" text-anchor="middle" class="porto-t" style="font-size:${f(R*.17)}px" fill="#fffaf2">2:1</text>`; }
  return o;
}

function predioV2(x,y,j,tipo,R){
  const P=PLAYERS[j], k=R/54;
  if(tipo==='cidade'){
    const s=1.25*k, d=`M${f(x-17*s)} ${f(y+11*s)}L${f(x-17*s)} ${f(y-3*s)}L${f(x-5*s)} ${f(y-3*s)}L${f(x-5*s)} ${f(y-9*s)}L${f(x+4*s)} ${f(y-18*s)}L${f(x+13*s)} ${f(y-9*s)}L${f(x+13*s)} ${f(y+11*s)}Z`;
    return `<path d="${d}" fill="${P.cor}" stroke="${P.traco}" stroke-width="${f(3*k)}" stroke-linejoin="round"/><rect x="${f(x+1*s)}" y="${f(y-7*s)}" width="${f(6*s)}" height="${f(6*s)}" rx="${f(1.5*s)}" fill="${P.traco}"/>`;
  }
  const s=1.12*k, d=`M${f(x-10*s)} ${f(y+9*s)}L${f(x-10*s)} ${f(y-3*s)}L${f(x)} ${f(y-13*s)}L${f(x+10*s)} ${f(y-3*s)}L${f(x+10*s)} ${f(y+9*s)}Z`;
  return `<path d="${d}" fill="${P.cor}" stroke="${P.traco}" stroke-width="${f(3*k)}" stroke-linejoin="round"/>`;
}

/* opts: R, mar (desenha o mar), pecas/estradas (de fundar), destaqueNum, ladrao, mini */
function tabuleiroV2(mapa, opts={}){
  const R = opts.R||66, mini=!!opts.mini;
  const pts = mapa.tiles.flatMap(t=>{const [x,y]=hx(t.q,t.r);return [[x-1,y-1.1],[x+1,y+1.1]];}).concat(mapa.ports.map(p=>{const [tx,ty]=hx(p.q,p.r);const mx=(p.a[0]+p.b[0])/2,my=(p.a[1]+p.b[1])/2;const dx=mx-tx,dy=my-ty,L=Math.hypot(dx,dy);return [mx+dx/L*1.2,my+dy/L*1.2];}));
  const minx=Math.min(...pts.map(p=>p[0])), maxx=Math.max(...pts.map(p=>p[0])), miny=Math.min(...pts.map(p=>p[1])), maxy=Math.max(...pts.map(p=>p[1]));
  const pad = opts.pad!=null?opts.pad:.15;
  const W=(maxx-minx+pad*2)*R, H=(maxy-miny+pad*2)*R, ox=(-minx+pad)*R, oy=(-miny+pad)*R;
  const P=([x,y])=>[ox+x*R, oy+y*R];
  const g=uid('g'), cl=uid('cl');
  let defs = grainDef(g,7), body='';
  if(opts.mar){ body+=`<rect width="${f(W)}" height="${f(H)}" rx="${f(R*.4)}" fill="#24497e"/>`; const Rr=rng(mapa.seed+3); for(let i=0;i<(mini?10:40);i++) body+=pill(Rr.rr(0,W),Rr.rr(0,H),Rr.rr(R*.4,R*.9),R*.09,i%3?'#2f5d99':'#3f74b8'); }
  // praia
  mapa.tiles.forEach(t=>{ const [x,y]=P(hx(t.q,t.r)); body+=`<path d="${hexPath(x,y,R*1.2,R*.22)}" fill="#f3e6cc"/>`; });
  mapa.tiles.forEach(t=>{ const [x,y]=P(hx(t.q,t.r)); body+=`<path d="${hexPath(x,y,R*1.08,R*.16)}" fill="#e8d6b0"/>`; });
  // portos
  if(!mini) mapa.ports.forEach(p=>body+=desenhaPorto(p,R,ox,oy,mapa));
  else mapa.ports.forEach(p=>{ const [tx,ty]=hx(p.q,p.r);const mx=(p.a[0]+p.b[0])/2,my=(p.a[1]+p.b[1])/2;const dx=mx-tx,dy=my-ty,L=Math.hypot(dx,dy); const [X,Y]=P([mx+dx/L*.5,my+dy/L*.5]); body+=circ(X,Y,R*.32,p.tipo==='3:1'?CREAM:PAL[RES[p.tipo].pal].a); });
  // terrenos
  mapa.tiles.forEach((t,i)=>{ const [x,y]=P(hx(t.q,t.r)); const id=cl+'h'+i; defs+=`<clipPath id="${id}"><path d="${hexPath(x,y,R-1.5,R*.1)}"/></clipPath>`;
    body+=`<g clip-path="url(#${id})"><g transform="translate(${f(x-R)} ${f(y-R)})">${mini?`<rect width="${2*R}" height="${2*R}" fill="${PAL[RES[t.res].pal].a}"/>`:cenaF(t.res,2*R,2*R,i+1)}</g>${mini?'':`<rect x="${f(x-R)}" y="${f(y-R)}" width="${f(2*R)}" height="${f(2*R)}" filter="url(#${g})"/>`}</g>`; });
  // dados: escurece quem não produz
  if(opts.destaqueNum){ mapa.tiles.forEach(t=>{ const [x,y]=P(hx(t.q,t.r)); if(t.num!==opts.destaqueNum) body+=`<path d="${hexPath(x,y,R-1.5,R*.1)}" fill="#161113" opacity=".55"/>`; else body+=`<path d="${hexPath(x,y,R-4,R*.1)}" fill="none" stroke="#fffaf2" stroke-width="${f(R*.09)}"/>`; }); }
  // fichas de número
  if(!mini) mapa.tiles.forEach(t=>{ if(!t.num) return; const [x,y0]=P(hx(t.q,t.r)); const y=y0+R*.3;
    const hot=t.num===6||t.num===8, pips=PIPS(t.num), big=opts.destaqueNum===t.num, rr=R*(big?.36:.28);
    const tc=hot?'#d23a2a':'#221c1e';
    body+=circ(x,y,rr+R*.035,'#221c1e')+circ(x,y,rr,CREAM);
    body+=`<text x="${f(x)}" y="${f(y+rr*.22)}" text-anchor="middle" class="num" style="font-size:${f(rr*(hot?1.08:.95))}px" fill="${tc}">${t.num}</text>`;
    for(let k=0;k<pips;k++) body+=circ(x+(k-(pips-1)/2)*rr*.24,y+rr*.6,rr*.08,tc); });
  // nuvem de chuva (ladrão)
  if(mapa.robber && !mini){ const [x,y]=P(hx(...mapa.robber)); body+=`<g>${cloud(x-R*.38,y-R*.28,R*.15,'#221c1e')}${[0,1,2].map(k=>pill(x-R*.28+k*R*.22,y-R*.06+(k%2)*R*.07,R*.06,R*.16,'#221c1e')).join('')}</g>`; }
  // estradas e prédios
  const V = opts.V;
  (opts.estradas||[]).forEach(e=>{ const a=V.get(e.a), b=V.get(e.b); const A=P([a.x+(b.x-a.x)*.17,a.y+(b.y-a.y)*.17]), B=P([b.x+(a.x-b.x)*.17,b.y+(a.y-b.y)*.17]); const pl=PLAYERS[e.j];
    body+=`<path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}" stroke="${pl.traco}" stroke-width="${f(R*.2)}" stroke-linecap="round"/><path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}" stroke="${pl.cor}" stroke-width="${f(R*.12)}" stroke-linecap="round"/>`; });
  (opts.pecas||[]).forEach(p=>{ const v=V.get(p.v); const [x,y]=P([v.x,v.y]); body+=predioV2(x,y,p.j,p.tipo,R); });
  // lugares possíveis
  (opts.possiveis||[]).forEach(k=>{ const v=V.get(k); const [x,y]=P([v.x,v.y]); body+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(R*.15)}" fill="#fffaf2" opacity=".9" stroke="#221c1e" stroke-width="2" stroke-dasharray="4 3"/>`; });
  return {svg:`<svg class="tab" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}" height="${f(H)}"><defs>${defs}</defs>${body}</svg>`, W, H, P};
}

/* avatar v2: retrato chapado na cor do jogador */
function avatarV2(j, s=48, v=0){
  const P=PLAYERS[j], id=uid('av'), g=uid('g');
  const fg = j==='branco' ? '#d99a2b' : P.cor, bg = j==='preto' ? '#cfc6c0' : P.fundo, dk = mix(fg,'#000000',.22);
  let b='';
  if(v===0) b = circ(s*.5,s*.6,s*.24,fg)+hill(s,s,s*.74,[[s*.3,s*.08,s*.4]],dk);
  if(v===1) b = moon(s*.46,s*.44,s*.2,fg,bg)+star(s*.72,s*.3,s*.06,fg)+hill(s,s,s*.78,[],dk);
  if(v===2) b = [0,1,2].map(k=>`<path d="M${f(s*(.2+k*.3)-s*.13)} ${f(s)}L${f(s*(.2+k*.3)-s*.13)} ${f(s*.55)}A${f(s*.13)} ${f(s*.13)} 0 0 1 ${f(s*(.2+k*.3)+s*.13)} ${f(s*.55)}L${f(s*(.2+k*.3)+s*.13)} ${f(s)}Z" fill="${k===1?fg:dk}"/>`).join('')+circ(s*.5,s*.27,s*.09,fg);
  if(v===3) b = `<path d="M${f(s*.1)} ${f(s*.82)}L${f(s*.42)} ${f(s*.3)}L${f(s*.7)} ${f(s*.82)}Z" fill="${fg}"/><path d="M${f(s*.45)} ${f(s*.86)}L${f(s*.7)} ${f(s*.48)}L${f(s*.98)} ${f(s*.86)}Z" fill="${dk}"/>`+circ(s*.76,s*.26,s*.08,fg);
  return `<svg class="avatar" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}"><defs><clipPath id="${id}"><circle cx="${s/2}" cy="${s/2}" r="${s/2}"/></clipPath>${grainDef(g)}</defs><g clip-path="url(#${id})"><rect width="${s}" height="${s}" fill="${bg}"/>${b}<rect width="${s}" height="${s}" filter="url(#${g})"/></g><circle cx="${s/2}" cy="${s/2}" r="${s/2-1.5}" fill="none" stroke="#221c1e" stroke-width="3"/></svg>`;
}

/* carta grande (mão) no estilo fusão */
function cartaV2(res, w, h, n, extra=''){
  const id=uid('c'), g=uid('g');
  return `<svg class="carta" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><clipPath id="${id}"><rect x="2" y="2" width="${w-4}" height="${h-4}" rx="11"/></clipPath>${grainDef(g)}</defs>
  <rect x="1" y="1" width="${w-2}" height="${h-2}" rx="12" fill="#221c1e"/>
  <g clip-path="url(#${id})"><rect width="${w}" height="${h}" fill="${CREAM}"/><g transform="translate(0 -4)">${cenaF(res,w,h*.8,5)}</g><rect width="${w}" height="${h}" filter="url(#${g})"/></g>
  <text x="${w/2}" y="${h-9}" text-anchor="middle" class="carta-nome" fill="#221c1e">${RES[res].nome}</text>
  ${n!=null?`<circle cx="${w-14}" cy="15" r="12" fill="#221c1e"/><text x="${w-14}" y="19.5" text-anchor="middle" class="carta-n" fill="${CREAM}">${n}</text>`:''}${extra}</svg>`;
}

/* ícone de recurso com contorno */
function iconeV2(res, s=22){
  const p=PAL[RES[res].pal];
  return `<svg class="ico" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">${circ(s/2,s/2,s/2,'#221c1e')}${circ(s/2,s/2,s/2-1.6,p.a)}${glyph(res,s/2,s/2+s*.02,s*.58,CREAM,p.a)}</svg>`;
}

/* dado chapado */
function dadoV2(n,s=60,rot=0){
  const P={1:[[.5,.5]],2:[[.28,.28],[.72,.72]],3:[[.28,.28],[.5,.5],[.72,.72]],4:[[.28,.28],[.72,.28],[.28,.72],[.72,.72]],5:[[.28,.28],[.72,.28],[.5,.5],[.28,.72],[.72,.72]],6:[[.28,.26],[.72,.26],[.28,.5],[.72,.5],[.28,.74],[.72,.74]]}[n];
  return `<svg class="dado" viewBox="-4 -4 ${s+8} ${s+12}" width="${s+8}" height="${s+12}" style="transform:rotate(${rot}deg)"><rect y="5" width="${s}" height="${s}" rx="${s*.24}" fill="#221c1e"/><rect width="${s}" height="${s}" rx="${s*.24}" fill="#fffaf2" stroke="#221c1e" stroke-width="3"/>${P.map(([x,y])=>circ(x*s,y*s,s*.085,(n===1?'#d23a2a':'#221c1e'))).join('')}</svg>`;
}

/* peça para botões de construção */
function pecaIcone(tipo, j, s=40){
  const P=PLAYERS[j];
  if(tipo==='estrada') return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}"><path d="M${s*.18} ${s*.72}L${s*.82} ${s*.28}" stroke="${P.traco}" stroke-width="${s*.24}" stroke-linecap="round"/><path d="M${s*.18} ${s*.72}L${s*.82} ${s*.28}" stroke="${P.cor}" stroke-width="${s*.14}" stroke-linecap="round"/></svg>`;
  if(tipo==='carta') return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}"><rect x="${s*.24}" y="${s*.12}" width="${s*.52}" height="${s*.74}" rx="${s*.08}" fill="#fffaf2" stroke="#221c1e" stroke-width="2.5"/>${star(s*.5,s*.46,s*.16,'#7a1f35')}</svg>`;
  return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">${predioV2(s*.5,s*.58,j,tipo,tipo==='cidade'?s*1.55:s*1.9)}</svg>`;
}
