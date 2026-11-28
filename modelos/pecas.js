/* =========================================================
   Terroir · peças visuais (modelos)
   Estética Winer: formas chapadas, uma paleta por imagem,
   granulado de papel. Tudo desenhado em SVG por código.
   ========================================================= */

const PAL = {
  tomate:   {bg:'#f6d9cf', a:'#e0563b', b:'#f3a58f', c:'#a8351f'},
  mostarda: {bg:'#f4ead3', a:'#d99a2b', b:'#efc96e', c:'#9a6a14'},
  oliva:    {bg:'#e4e8d2', a:'#7d8f3e', b:'#bac77f', c:'#4f5e22'},
  menta:    {bg:'#d8eedf', a:'#3a9563', b:'#9ad3ae', c:'#1f6440'},
  petroleo: {bg:'#d3e8e5', a:'#2b8279', b:'#8cc7bf', c:'#175650'},
  ceu:      {bg:'#dce7f3', a:'#3f74b8', b:'#9dbde4', c:'#24497e'},
  lavanda:  {bg:'#e5e1f3', a:'#6a5cb3', b:'#b3aae0', c:'#443a85'},
  ameixa:   {bg:'#ecd8e7', a:'#8e3f7c', b:'#cf9ac2', c:'#5e2452'},
  rosa:     {bg:'#f6dde1', a:'#d25a74', b:'#eea3b2', c:'#9c3550'},
  terracota:{bg:'#f1dfd2', a:'#b85f36', b:'#e2a684', c:'#7e3c1e'},
  areia:    {bg:'#f6eedc', a:'#e3b867', b:'#efd9a6', c:'#b98a3a'},
};
const CREAM = '#fffaf2', INK = '#221c1e', WINE = '#7a1f35';

/* recursos: paleta + nome */
const RES = {
  madeira: {pal:'menta',     nome:'Madeira'},
  argila:  {pal:'terracota', nome:'Argila'},
  la:      {pal:'oliva',     nome:'Lã'},
  trigo:   {pal:'mostarda',  nome:'Trigo'},
  pedra:   {pal:'lavanda',   nome:'Pedra'},
  deserto: {pal:'areia',     nome:'Deserto'},
};

/* jogadores */
const JOG = {
  voce:  {cor:'#7a1f35', claro:'#f3e1e5', nome:'Você'},
  ceu:   {cor:'#3f74b8', claro:'#dce7f3', nome:'Sommelier'},
  tinta: {cor:'#2a2326', claro:'#e7ddd1', nome:'Mercadora'},
  creme: {cor:'#fffaf2', claro:'#f4ead3', nome:'Desbravador', borda:'#9a6a14'},
};

/* ---------- utilidades ---------- */
function rng(seed){ let a=seed>>>0; const r=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; return {r, rr:(x,y)=>x+(y-x)*r()}; }
const f = n => Math.round(n*10)/10;
function mix(hex,to,k){ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(hex),B=p(to); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join(''); }
let UID = 0; const uid = p => p + (++UID);

/* ---------- formas ---------- */
const bump = u => Math.abs(u)>=1 ? 0 : (Math.cos(Math.PI*u)+1)/2;
function hill(W,H,base,bumps,col){
  const y=x=>base-bumps.reduce((s,[px,h,sp])=>s+h*bump((x-px)/sp),0);
  let d=`M0 ${H}L0 ${f(y(0))}`; for(let i=1;i<=40;i++){const x=W*i/40; d+=`L${f(x)} ${f(y(x))}`;}
  return `<path d="${d}L${W} ${H}Z" fill="${col}"/>`;
}
const circ=(x,y,r,c)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/>`;
const ring=(x,y,r,c,w)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="none" stroke="${c}" stroke-width="${f(w)}"/>`;
const pill=(x,y,w,h,c)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(h/2)}" fill="${c}"/>`;
function star(x,y,r,c){return `<path d="M${f(x)} ${f(y-r)}Q${f(x+r*.12)} ${f(y-r*.12)} ${f(x+r)} ${f(y)}Q${f(x+r*.12)} ${f(y+r*.12)} ${f(x)} ${f(y+r)}Q${f(x-r*.12)} ${f(y+r*.12)} ${f(x-r)} ${f(y)}Q${f(x-r*.12)} ${f(y-r*.12)} ${f(x)} ${f(y-r)}Z" fill="${c}"/>`;}
function birds(n,x,y,s,c){let o='';for(let i=0;i<n;i++){const bx=x+i*s*5,by=y+(i%2?-s:s*.4);o+=`<path d="M${f(bx)} ${f(by)}q${f(s)} ${f(-s)} ${f(2*s)} 0q${f(s)} ${f(-s)} ${f(2*s)} 0" fill="none" stroke="${c}" stroke-width="${f(Math.max(1.2,s*.45))}" stroke-linecap="round"/>`;}return o;}
function cloud(x,y,s,c){return `<g fill="${c}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}"/><circle cx="${f(x+s*1.35)}" cy="${f(y-s*.6)}" r="${f(s*1.3)}"/><circle cx="${f(x+s*2.7)}" cy="${f(y+s*.05)}" r="${f(s*.95)}"/><rect x="${f(x-s*1.5)}" y="${f(y-s*.05)}" width="${f(s*5.4)}" height="${f(s*1.05)}" rx="${f(s*.52)}"/></g>`;}
function pine(x,base,h,c,trunk){const w=h*.42;let o=`<rect x="${f(x-h*.04)}" y="${f(base-h*.16)}" width="${f(h*.08)}" height="${f(h*.18)}" fill="${trunk}"/>`;for(let i=0;i<3;i++){const t=base-h*.12-i*h*.26,ww=w*(1-i*.24);o+=`<path d="M${f(x-ww)} ${f(t)}L${f(x)} ${f(t-h*.42)}L${f(x+ww)} ${f(t)}Z" fill="${c}"/>`;}return o;}
function sheep(x,y,s,body,head){return `<g>${pill(x-s*.9,y+s*.55,s*.22,s*.7,head)}${pill(x+s*.6,y+s*.55,s*.22,s*.7,head)}<g fill="${body}"><circle cx="${f(x-s*.6)}" cy="${f(y+.1*s)}" r="${f(s*.62)}"/><circle cx="${f(x+s*.1)}" cy="${f(y-s*.25)}" r="${f(s*.72)}"/><circle cx="${f(x+s*.75)}" cy="${f(y+s*.1)}" r="${f(s*.6)}"/><rect x="${f(x-s*1.1)}" y="${f(y)}" width="${f(s*2.3)}" height="${f(s*.75)}" rx="${f(s*.37)}"/></g><ellipse cx="${f(x+s*1.35)}" cy="${f(y-s*.05)}" rx="${f(s*.38)}" ry="${f(s*.46)}" fill="${head}"/></g>`;}
function stalk(x,base,h,c){let o=`<path d="M${f(x)} ${f(base)}L${f(x)} ${f(base-h)}" stroke="${c}" stroke-width="${f(h*.06)}" stroke-linecap="round"/>`;for(let i=0;i<4;i++){const y=base-h*.45-i*h*.14;o+=`<ellipse cx="${f(x-h*.07)}" cy="${f(y)}" rx="${f(h*.05)}" ry="${f(h*.1)}" transform="rotate(-28 ${f(x-h*.07)} ${f(y)})" fill="${c}"/><ellipse cx="${f(x+h*.07)}" cy="${f(y)}" rx="${f(h*.05)}" ry="${f(h*.1)}" transform="rotate(28 ${f(x+h*.07)} ${f(y)})" fill="${c}"/>`;}return o+`<ellipse cx="${f(x)}" cy="${f(base-h*1.02)}" rx="${f(h*.045)}" ry="${f(h*.09)}" fill="${c}"/>`;}
function moon(x,y,r,c,bg){return circ(x,y,r,c)+circ(x+r*.42,y-r*.28,r*.86,bg);}

/* ---------- cenas (W×H) ----------
   modo: 'papel' (dia), 'noite', 'cartaz' (um símbolo só) */
function cena(res, W, H, seed, modo='papel'){
  const R = rng(seed*7919+11);
  let p = {...PAL[RES[res].pal]};
  const night = modo==='noite';
  if (night){ const dk='#161113'; p = {bg:mix(p.c,dk,.55), a:mix(p.a,dk,.18), b:mix(p.b,dk,.42), c:mix(p.c,dk,.1)}; }
  if (modo==='cartaz') return cartaz(res,W,H,p);
  const sky = (x,y,r) => night ? moon(x,y,r*.8,CREAM,p.bg)+star(x-r*2.2,y+r*.6,r*.35,CREAM)+star(x+r*1.6,y+r*1.5,r*.25,CREAM)
                               : circ(x,y,r,p.b);
  let o = `<rect width="${W}" height="${H}" fill="${p.bg}"/>`;
  const s = Math.min(W,H);
  switch(res){
    case 'madeira':
      o += sky(W*R.rr(.62,.74),H*.3,s*.09);
      o += hill(W,H,H*.7,[[W*.3,H*.12,W*.4],[W*.8,H*.08,W*.3]],p.b);
      o += pine(W*.34,H*.74,H*.42,p.a,p.c)+pine(W*.56,H*.78,H*.5,p.c,p.c)+pine(W*.74,H*.76,H*.34,p.a,p.c);
      o += hill(W,H,H*.84,[[W*.5,H*.04,W*.5]],p.c);
      break;
    case 'argila':
      o += circ(W*.42,H*.5,s*.2,p.a)+ring(W*.42,H*.5,s*.15,CREAM,s*.018);
      o += hill(W,H,H*.66,[[W*.75,H*.12,W*.35]],p.b);
      o += hill(W,H,H*.76,[[W*.25,H*.08,W*.35]],p.a);
      o += hill(W,H,H*.86,[],p.c);
      for(let r=0;r<2;r++) for(let i=0;i<3-r;i++){ const bw=s*.13, bh=s*.065; o+=`<rect x="${f(W*.5-bw*1.55+i*bw*1.08+r*bw*.54)}" y="${f(H*.78-r*bh*1.15)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bh*.25)}" fill="${night?mix(CREAM,p.bg,.25):CREAM}"/>`; }
      break;
    case 'la':
      o += night ? sky(W*.7,H*.28,s*.09) : cloud(W*.18,H*.27,s*.05,CREAM)+cloud(W*.62,H*.2,s*.04,CREAM);
      o += hill(W,H,H*.62,[[W*.2,H*.1,W*.4],[W*.85,H*.06,W*.3]],p.b);
      o += hill(W,H,H*.78,[[W*.7,H*.06,W*.45]],p.a);
      o += sheep(W*.36,H*.66,s*.085,CREAM,p.c)+sheep(W*.62,H*.8,s*.07,CREAM,p.c);
      break;
    case 'trigo':
      for(let i=0;i<9;i++){const a=Math.PI*(1.08+i*.105),r1=s*.24,r2=s*.35;o+=`<path d="M${f(W*.5+Math.cos(a)*r1)} ${f(H*.64+Math.sin(a)*r1)}L${f(W*.5+Math.cos(a)*r2)} ${f(H*.64+Math.sin(a)*r2)}" stroke="${night?p.b:p.b}" stroke-width="${f(s*.02)}" stroke-linecap="round"/>`;}
      o += night ? moon(W*.5,H*.5,s*.13,CREAM,p.bg) : circ(W*.5,H*.64,s*.2,p.a);
      o += hill(W,H,H*.66,[],p.c);
      for(let i=0;i<5;i++) o += stalk(W*(.28+i*.11),H*(.9-(i%2)*.04),H*R.rr(.24,.3),p.b);
      break;
    case 'pedra':
      o += sky(W*.74,H*.26,s*.07);
      o += `<path d="M${f(W*.08)} ${f(H*.8)}L${f(W*.38)} ${f(H*.3)}L${f(W*.64)} ${f(H*.8)}Z" fill="${p.a}"/>`;
      o += `<path d="M${f(W*.38)} ${f(H*.3)}L${f(W*.3)} ${f(H*.43)}L${f(W*.35)} ${f(H*.41)}L${f(W*.4)} ${f(H*.45)}L${f(W*.46)} ${f(H*.43)}Z" fill="${CREAM}"/>`;
      o += `<path d="M${f(W*.4)} ${f(H*.84)}L${f(W*.67)} ${f(H*.42)}L${f(W*.96)} ${f(H*.84)}Z" fill="${p.c}"/>`;
      o += `<path d="M${f(W*.67)} ${f(H*.42)}L${f(W*.6)} ${f(H*.53)}L${f(W*.65)} ${f(H*.51)}L${f(W*.69)} ${f(H*.55)}L${f(W*.74)} ${f(H*.53)}Z" fill="${CREAM}"/>`;
      o += hill(W,H,H*.82,[[W*.4,H*.03,W*.5]],p.b);
      break;
    case 'deserto':
      o += night ? moon(W*.62,H*.36,s*.12,CREAM,p.bg) : circ(W*.6,H*.42,s*.17,p.a);
      o += hill(W,H,H*.64,[[W*.25,H*.1,W*.4]],p.b);
      o += hill(W,H,H*.78,[[W*.78,H*.08,W*.4]],p.a);
      if(!night) o += birds(2,W*.26,H*.3,s*.03,p.c);
      break;
  }
  return o;
}

/* versão cartaz: cor chapada + um símbolo grande */
function cartaz(res,W,H,p){
  const s=Math.min(W,H), cx=W/2, cy=H*.34;
  let o = `<rect width="${W}" height="${H}" fill="${p.a}"/>` + circ(cx,H*1.06,s*.55,p.c);
  const g = glyph(res, cx, cy, s*.34, CREAM, p.a);
  return o + g;
}

/* ícone simples de recurso (centro x,y; tamanho s) */
function glyph(res,x,y,s,c,bg){
  switch(res){
    case 'madeira': return `<path d="M${f(x)} ${f(y-s*.5)}L${f(x+s*.32)} ${f(y+s*.05)}L${f(x+s*.18)} ${f(y+s*.05)}L${f(x+s*.4)} ${f(y+s*.35)}L${f(x-s*.4)} ${f(y+s*.35)}L${f(x-s*.18)} ${f(y+s*.05)}L${f(x-s*.32)} ${f(y+s*.05)}Z" fill="${c}"/><rect x="${f(x-s*.06)}" y="${f(y+s*.33)}" width="${f(s*.12)}" height="${f(s*.17)}" fill="${c}"/>`;
    case 'argila': { let o=''; const bw=s*.36,bh=s*.2; [[-.5,.05],[.5,.05],[0,-.2]].forEach(([i,j])=>{o+=`<rect x="${f(x-bw/2+i*bw*1.08)}" y="${f(y+j*s*1.1)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bh*.22)}" fill="${c}"/>`;}); return o; }
    case 'la': return sheep(x-s*.12,y,s*.32,c,bg);
    case 'trigo': return stalk(x,y+s*.48,s*.95,c);
    case 'pedra': return `<path d="M${f(x-s*.48)} ${f(y+s*.32)}L${f(x-s*.12)} ${f(y-s*.4)}L${f(x+s*.12)} ${f(y+s*.02)}L${f(x+s*.24)} ${f(y-s*.16)}L${f(x+s*.48)} ${f(y+s*.32)}Z" fill="${c}"/>`;
    case 'deserto': return circ(x,y,s*.3,c);
  }
  return '';
}

/* filtro de granulado */
function grainDef(id,seed=3){
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="${seed}" stitchTiles="stitch"/><feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 .16"/></filter>`;
}

/* ---------- carta de recurso (para a mão) ---------- */
function carta(res, w, h, n, modo='papel'){
  const id=uid('c'); const g=uid('g');
  const sc = modo==='cartaz' ? cartaz(res,w,h*.78,PAL[RES[res].pal]) : cena(res,w,h*.78,5,modo);
  const dark = modo==='noite';
  return `<svg class="carta" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><clipPath id="${id}"><rect width="${w}" height="${h}" rx="10"/></clipPath>${grainDef(g)}</defs>
  <g clip-path="url(#${id})"><rect width="${w}" height="${h}" fill="${dark?'#2a2225':CREAM}"/>${sc}<rect width="${w}" height="${h}" filter="url(#${g})"/></g>
  <text x="${w/2}" y="${h-8}" text-anchor="middle" class="carta-nome" fill="${dark?'#f4ece6':INK}">${RES[res].nome}</text>
  ${n!=null?`<g><circle cx="${w-13}" cy="13" r="11" fill="${dark?'#f4ece6':INK}"/><text x="${w-13}" y="17.5" text-anchor="middle" class="carta-n" fill="${dark?INK:CREAM}">${n}</text></g>`:''}</svg>`;
}

/* ícone pequeno (bolinha) */
function icone(res, s=22, modo='papel'){
  const p=PAL[RES[res].pal];
  return `<svg class="ico" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">${circ(s/2,s/2,s/2,p.a)}${glyph(res,s/2,s/2+s*.02,s*.62,CREAM,p.a)}</svg>`;
}

/* ---------- tabuleiro ---------- */
const SQ3 = Math.sqrt(3);
const MAPA = [ // linhas de cima para baixo (q,r axiais)
  ['pedra',10],['la',2],['madeira',9],
  ['trigo',12],['argila',6],['la',4],['argila',10],
  ['trigo',9],['madeira',11],['deserto',0],['madeira',3],['pedra',8],
  ['madeira',8],['pedra',3],['trigo',4],['la',5],
  ['argila',5],['trigo',6],['la',11],
];
function coords(){ const out=[]; for(let r=-2;r<=2;r++) for(let q=Math.max(-2,-r-2);q<=Math.min(2,-r+2);q++) out.push([q,r]); return out; }
const hexPts=(cx,cy,R)=>Array.from({length:6},(_,i)=>{const a=Math.PI/180*(60*i-30);return [cx+R*Math.cos(a),cy+R*Math.sin(a)];});
const hexPath=(cx,cy,R,rr=0)=>{ // hexágono com cantos levemente arredondados
  const P=hexPts(cx,cy,R); if(!rr) return 'M'+P.map(p=>p.map(f).join(' ')).join('L')+'Z';
  let d=''; for(let i=0;i<6;i++){const a=P[(i+5)%6],b=P[i],c=P[(i+1)%6]; const k=rr/R;
    const p1=[b[0]+(a[0]-b[0])*k,b[1]+(a[1]-b[1])*k], p2=[b[0]+(c[0]-b[0])*k,b[1]+(c[1]-b[1])*k];
    d+=(i?'L':'M')+f(p1[0])+' '+f(p1[1])+'Q'+f(b[0])+' '+f(b[1])+' '+f(p2[0])+' '+f(p2[1]);} return d+'Z';
};

function tabuleiro(opts){
  const {modo='papel', R=66, pecas=[], estradas=[], ladrao=null, destaque=[]} = opts;
  const night = modo==='noite', poster = modo==='cartaz';
  const Rs = R*5.75, W = Rs*2+R*.6, H = Rs*SQ3+R*.6, ox=W/2, oy=H/2;
  const px=(q,r)=>[ox+R*SQ3*(q+r/2), oy+R*1.5*r];
  const sea = night ? {bg:'#10282a',a:'#1d4c4a',b:'#173b3a',c:'#0c1e1f'} : poster ? {bg:'#24497e',a:'#3f74b8',b:'#2f5d99',c:'#1b3a66'} : PAL.petroleo;
  const sand = night ? '#3a3027' : poster ? CREAM : '#f3e6cc';
  const g=uid('g'), cl=uid('cl');
  // mar: hexágono deitado, cantos arredondados (o contorno natural da ilha)
  const seaPath = (()=>{ const P=Array.from({length:6},(_,i)=>{const a=Math.PI/3*i;return [ox+Rs*Math.cos(a),oy+Rs*Math.sin(a)];}); const rr=R*.9;
    let d=''; for(let i=0;i<6;i++){const a=P[(i+5)%6],b=P[i],c=P[(i+1)%6],k=rr/Rs; d+=(i?'L':'M')+f(b[0]+(a[0]-b[0])*k)+' '+f(b[1]+(a[1]-b[1])*k)+'Q'+f(b[0])+' '+f(b[1])+' '+f(b[0]+(c[0]-b[0])*k)+' '+f(b[1]+(c[1]-b[1])*k);} return d+'Z'; })();
  let o = `<svg class="tab" viewBox="0 0 ${f(W)} ${f(H)}"><defs>${grainDef(g,7)}<clipPath id="${cl}"><path d="${seaPath}"/></clipPath>`;
  const C = coords();
  C.forEach(([q,r],i)=>{ const [x,y]=px(q,r); o+=`<clipPath id="${cl}h${i}"><path d="${hexPath(x,y,R-2,7)}"/></clipPath>`; });
  o += `</defs><path d="${seaPath}" fill="${sea.bg}"/><g clip-path="url(#${cl})">`;
  // ondas no mar
  const Rr=rng(42);
  for(let i=0;i<60;i++){ const x=Rr.rr(0,W), y=Rr.rr(0,H); const d=Math.hypot(x-ox,(y-oy)*1.15); if(d<R*4.7) continue; o+=pill(x,y,Rr.rr(26,60),6,i%3?sea.b:sea.a); }
  if(night){ for(let i=0;i<18;i++){const x=Rr.rr(0,W),y=Rr.rr(0,H); if(Math.hypot(x-ox,y-oy)<R*4.8) continue; o+=star(x,y,Rr.rr(3,6),'#fffaf2aa');} }
  // praia
  C.forEach(([q,r])=>{ const [x,y]=px(q,r); o+=`<path d="${hexPath(x,y,R+14,14)}" fill="${sand}"/>`; });
  // portos
  const portos = [[[0,-3],'3:1'],[[2,-3],'la'],[[3,-2],'3:1'],[[3,0],'pedra'],[[1,2],'3:1'],[[-1,3],'trigo'],[[-3,3],'3:1'],[[-3,1],'argila'],[[-2,-1],'madeira']];
  portos.forEach(([[q,r],t])=>{ const [x,y]=px(q,r); const dx=x-ox, dy=y-oy, L=Math.hypot(dx,dy); const k=(L-R*0.58)/L; const X=ox+dx*k, Y=oy+dy*k;
    o+=`<g>${circ(X,Y,17,poster?CREAM:CREAM)}${t==='3:1'?`<text x="${f(X)}" y="${f(Y+4.5)}" text-anchor="middle" class="porto">3:1</text>`:glyph(t,X,Y,18,PAL[RES[t].pal].a,CREAM)}</g>`; });
  // peças de terreno
  C.forEach(([q,r],i)=>{ const [x,y]=px(q,r); const [res,num]=MAPA[i];
    o+=`<g clip-path="url(#${cl}h${i})"><g transform="translate(${f(x-R)} ${f(y-R)})">${cena(res,2*R,2*R,i+1,modo)}</g></g>`;
  });
  o += `<path d="${seaPath}" filter="url(#${g})"/>`;
  // destaque (lugares possíveis)
  destaque.forEach(([q,r,k])=>{ const [x,y]=px(q,r); const v=hexPts(x,y,R)[k]; o+=`<circle cx="${f(v[0])}" cy="${f(v[1])}" r="9" fill="none" stroke="${CREAM}" stroke-width="2.5" stroke-dasharray="3 3"/>`; });
  // fichas de número
  C.forEach(([q,r],i)=>{ const [x,y]=px(q,r); const [res,num]=MAPA[i]; if(!num) return;
    const hot = num===6||num===8, pips=6-Math.abs(7-num);
    const tc = poster ? (hot?'#e0563b':INK) : (hot?'#c2412a':INK);
    const ty = y+R*.3;
    o+=circ(x,ty,R*.27,night?'#f4ece6':CREAM);
    o+=`<text x="${f(x)}" y="${f(ty+R*.06)}" text-anchor="middle" class="num" style="font-size:${f(R*(hot?.3:.26))}px" fill="${tc}">${num}</text>`;
    for(let k=0;k<pips;k++) o+=circ(x+(k-(pips-1)/2)*R*.065,ty+R*.15,R*.022,tc);
  });
  // ladrão = nuvem de chuva
  if(ladrao){ const [x,y]=px(...ladrao); const cc=night?'#f4ece6':INK; o+=`<g opacity=".93">${cloud(x-R*.36,y-R*.2,R*.13,cc)}${[0,1,2].map(k=>pill(x-R*.28+k*R*.2,y-R*.02+(k%2)*R*.06,R*.05,R*.14,cc)).join('')}</g>`; }
  // estradas
  estradas.forEach(([q,r,k,j])=>{ const [x,y]=px(q,r); const P=hexPts(x,y,R); const a=P[k],b=P[(k+1)%6]; const c=JOG[j];
    const t=.16, A=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], B=[b[0]+(a[0]-b[0])*t,b[1]+(a[1]-b[1])*t];
    o+=`<path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}" stroke="${c.borda||CREAM}" stroke-width="13" stroke-linecap="round"/><path d="M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(B[1])}" stroke="${c.cor}" stroke-width="8" stroke-linecap="round"/>`; });
  // aldeias e cidades
  pecas.forEach(([q,r,k,j,tipo])=>{ const [x,y]=px(q,r); const v=hexPts(x,y,R)[k]; o+=predio(v[0],v[1],JOG[j],tipo); });
  o += `</g></svg>`;
  return o;
}
function predio(x,y,j,tipo){
  const s = tipo==='cidade'?1.2:1, st=j.borda||CREAM;
  if(tipo==='cidade'){
    const d=`M${f(x-17*s)} ${f(y+11*s)}L${f(x-17*s)} ${f(y-3*s)}L${f(x-5*s)} ${f(y-3*s)}L${f(x-5*s)} ${f(y-9*s)}L${f(x+4*s)} ${f(y-18*s)}L${f(x+13*s)} ${f(y-9*s)}L${f(x+13*s)} ${f(y+11*s)}Z`;
    return `<path d="${d}" fill="${j.cor}" stroke="${st}" stroke-width="3" stroke-linejoin="round"/>`+circ(x+4*s,y-6*s,2.6,st);
  }
  const d=`M${f(x-10)} ${f(y+9)}L${f(x-10)} ${f(y-3)}L${f(x)} ${f(y-13)}L${f(x+10)} ${f(y-3)}L${f(x+10)} ${f(y+9)}Z`;
  return `<path d="${d}" fill="${j.cor}" stroke="${st}" stroke-width="3" stroke-linejoin="round"/>`;
}

/* avatar dos bots: quadrinho redondo na cor do jogador */
function avatar(j, s=44, modo='papel', variante=0){
  const c=JOG[j]; const id=uid('av'), g=uid('g');
  const bg = modo==='noite' ? mix(c.cor==='#fffaf2'?'#9a6a14':c.cor,'#161113',.6) : c.claro;
  const fg = c.cor==='#fffaf2' ? '#d99a2b' : (j==='tinta' && modo==='noite') ? '#c6bab6' : c.cor;
  let body='';
  if(variante===0) body = circ(s*.5,s*.6,s*.24,fg)+hill(s,s,s*.74,[[s*.3,s*.08,s*.4]],mix(fg,'#000000',.18));
  if(variante===1) body = moon(s*.46,s*.44,s*.2,fg,bg)+star(s*.72,s*.3,s*.06,fg)+hill(s,s,s*.78,[],mix(fg,'#000000',.18));
  if(variante===2) body = [0,1,2].map(k=>`<path d="M${f(s*(.2+k*.3)-s*.13)} ${f(s)}L${f(s*(.2+k*.3)-s*.13)} ${f(s*.55)}A${f(s*.13)} ${f(s*.13)} 0 0 1 ${f(s*(.2+k*.3)+s*.13)} ${f(s*.55)}L${f(s*(.2+k*.3)+s*.13)} ${f(s)}Z" fill="${k===1?fg:mix(fg,'#000000',.18)}"/>`).join('')+circ(s*.5,s*.27,s*.09,fg);
  if(variante===3) body = `<path d="M${f(s*.1)} ${f(s*.82)}L${f(s*.42)} ${f(s*.3)}L${f(s*.7)} ${f(s*.82)}Z" fill="${fg}"/><path d="M${f(s*.45)} ${f(s*.86)}L${f(s*.7)} ${f(s*.48)}L${f(s*.98)} ${f(s*.86)}Z" fill="${mix(fg,'#000000',.18)}"/>`+circ(s*.76,s*.26,s*.08,fg);
  return `<svg class="avatar" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}"><defs><clipPath id="${id}"><circle cx="${s/2}" cy="${s/2}" r="${s/2}"/></clipPath>${grainDef(g)}</defs><g clip-path="url(#${id})"><rect width="${s}" height="${s}" fill="${bg}"/>${body}<rect width="${s}" height="${s}" filter="url(#${g})"/></g></svg>`;
}

/* dado */
function dado(n,s=46,cor=CREAM,pip=WINE){
  const P={1:[[.5,.5]],2:[[.28,.28],[.72,.72]],3:[[.28,.28],[.5,.5],[.72,.72]],4:[[.28,.28],[.72,.28],[.28,.72],[.72,.72]],5:[[.28,.28],[.72,.28],[.5,.5],[.28,.72],[.72,.72]],6:[[.28,.26],[.72,.26],[.28,.5],[.72,.5],[.28,.74],[.72,.74]]}[n];
  return `<svg class="dado" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}"><rect width="${s}" height="${s}" rx="${s*.24}" fill="${cor}"/>${P.map(([x,y])=>circ(x*s,y*s,s*.085,pip)).join('')}</svg>`;
}

/* posição de exemplo de uma partida em andamento */
const EXEMPLO = {
  pecas: [
    [0,-1,3,'voce','cidade'],[0,-1,5,'voce','aldeia'],[0,1,2,'voce','aldeia'],
    [1,0,0,'ceu','cidade'],[1,0,2,'ceu','aldeia'],[1,-2,0,'ceu','aldeia'],
    [-2,1,4,'tinta','aldeia'],[-2,1,0,'tinta','cidade'],[-2,2,3,'tinta','aldeia'],
    [2,0,0,'creme','aldeia'],[2,0,2,'creme','aldeia'],[-1,2,3,'creme','aldeia'],
  ],
  estradas: [
    [0,-1,3,'voce'],[0,-1,4,'voce'],[0,-1,5,'voce'],[0,-1,0,'voce'],[0,1,1,'voce'],
    [1,0,0,'ceu'],[1,0,1,'ceu'],[1,-2,5,'ceu'],[1,-2,0,'ceu'],
    [-2,1,4,'tinta'],[-2,1,5,'tinta'],[-2,2,2,'tinta'],
    [2,0,0,'creme'],[2,0,1,'creme'],[-1,2,3,'creme'],[2,0,5,'creme'],
  ],
  ladrao: [0,-1],
  destaque: [[0,-1,1],[0,1,0]],
};
