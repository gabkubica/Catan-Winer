/* Terroir · arte: paletas, formas e peças desenhadas em SVG (estética Winer) */
'use strict';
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
  ouro:     {bg:'#fbf0c9', a:'#e9b92f', b:'#f7dc7e', c:'#a8780e'},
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
  ouro:    {pal:'ouro',      nome:'Ouro'},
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

/* ícone simples de recurso (centro x,y; tamanho s) */
function glyph(res,x,y,s,c,bg){
  switch(res){
    case 'madeira': return `<path d="M${f(x)} ${f(y-s*.5)}L${f(x+s*.32)} ${f(y+s*.05)}L${f(x+s*.18)} ${f(y+s*.05)}L${f(x+s*.4)} ${f(y+s*.35)}L${f(x-s*.4)} ${f(y+s*.35)}L${f(x-s*.18)} ${f(y+s*.05)}L${f(x-s*.32)} ${f(y+s*.05)}Z" fill="${c}"/><rect x="${f(x-s*.06)}" y="${f(y+s*.33)}" width="${f(s*.12)}" height="${f(s*.17)}" fill="${c}"/>`;
    case 'argila': { let o=''; const bw=s*.36,bh=s*.2; [[-.5,.05],[.5,.05],[0,-.2]].forEach(([i,j])=>{o+=`<rect x="${f(x-bw/2+i*bw*1.08)}" y="${f(y+j*s*1.1)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bh*.22)}" fill="${c}"/>`;}); return o; }
    case 'la': return sheep(x-s*.12,y,s*.32,c,bg);
    case 'trigo': return stalk(x,y+s*.48,s*.95,c);
    case 'pedra': return `<path d="M${f(x-s*.48)} ${f(y+s*.32)}L${f(x-s*.12)} ${f(y-s*.4)}L${f(x+s*.12)} ${f(y+s*.02)}L${f(x+s*.24)} ${f(y-s*.16)}L${f(x+s*.48)} ${f(y+s*.32)}Z" fill="${c}"/>`;
    case 'deserto': return circ(x,y,s*.3,c);
    case 'ouro': return star(x,y,s*.42,c);
  }
  return '';
}

/* filtro de granulado */
function grainDef(id,seed=3){
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="${seed}" stitchTiles="stitch"/><feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 .16"/></filter>`;
}

const hexPts=(cx,cy,R)=>Array.from({length:6},(_,i)=>{const a=Math.PI/180*(60*i-30);return [cx+R*Math.cos(a),cy+R*Math.sin(a)];});
const hexPath=(cx,cy,R,rr=0)=>{ // hexágono com cantos levemente arredondados
  const P=hexPts(cx,cy,R); if(!rr) return 'M'+P.map(p=>p.map(f).join(' ')).join('L')+'Z';
  let d=''; for(let i=0;i<6;i++){const a=P[(i+5)%6],b=P[i],c=P[(i+1)%6]; const k=rr/R;
    const p1=[b[0]+(a[0]-b[0])*k,b[1]+(a[1]-b[1])*k], p2=[b[0]+(c[0]-b[0])*k,b[1]+(c[1]-b[1])*k];
    d+=(i?'L':'M')+f(p1[0])+' '+f(p1[1])+'Q'+f(b[0])+' '+f(b[1])+' '+f(p2[0])+' '+f(p2[1]);} return d+'Z';
};

/* ---------- jogadores: 4 cores bem diferentes entre si e dos terrenos ---------- */
const PLAYERS = {
  rosa:  {cor:'#e0457b', fundo:'#fbe3ea', texto:'#fffaf2', traco:'#221c1e', nome:'Rosa'},
  azul:  {cor:'#2f6fd6', fundo:'#dde8fa', texto:'#fffaf2', traco:'#221c1e', nome:'Azul'},
  branco:{cor:'#fffaf2', fundo:'#f4ede0', texto:'#221c1e', traco:'#221c1e', nome:'Branco'},
  preto: {cor:'#2a2326', fundo:'#e2dbd6', texto:'#fffaf2', traco:'#fffaf2', nome:'Preto'},
  laranja:{cor:'#f28b25', fundo:'#fde7cf', texto:'#221c1e', traco:'#221c1e', nome:'Laranja'},
  turquesa:{cor:'#1fb3aa', fundo:'#d3f1ee', texto:'#221c1e', traco:'#221c1e', nome:'Turquesa'},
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
    case 'ouro':
      for(let i=0;i<10;i++){const an=Math.PI*(1.05+i*.09),r1=s*.2,r2=s*.32;o+=`<path d="M${f(W*.5+Math.cos(an)*r1)} ${f(H*.5+Math.sin(an)*r1)}L${f(W*.5+Math.cos(an)*r2)} ${f(H*.5+Math.sin(an)*r2)}" stroke="${CREAM}" stroke-width="${f(s*.02)}" stroke-linecap="round"/>`;}
      o += circ(W*.5,H*.5,s*.16,p.b)+ring(W*.5,H*.5,s*.11,CREAM,s*.015);
      o += hill(W,H,H*.62,[[W*.75,H*.08,W*.35]],mid);
      o += `<path d="M0 ${f(H*.8)}Q${f(W*.3)} ${f(H*.68)} ${f(W*.55)} ${f(H*.78)}T${f(W)} ${f(H*.74)}L${f(W)} ${f(H)}L0 ${f(H)}Z" fill="${dark}"/>`;
      o += `<path d="M0 ${f(H*.86)}Q${f(W*.3)} ${f(H*.76)} ${f(W*.55)} ${f(H*.85)}T${f(W)} ${f(H*.82)}" fill="none" stroke="${p.b}" stroke-width="${f(s*.05)}" stroke-linecap="round"/>`;
      [[.3,.7],[.62,.66],[.8,.72]].forEach(([x,y],k)=>o+=star(W*x,H*y,s*(.05+k*.01),CREAM));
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

function predioV2(x,y,j,tipo,R){
  const P=PLAYERS[j], k=R/48;
  if(tipo==='cidade'){
    const s=1.25*k, d=`M${f(x-17*s)} ${f(y+11*s)}L${f(x-17*s)} ${f(y-3*s)}L${f(x-5*s)} ${f(y-3*s)}L${f(x-5*s)} ${f(y-9*s)}L${f(x+4*s)} ${f(y-18*s)}L${f(x+13*s)} ${f(y-9*s)}L${f(x+13*s)} ${f(y+11*s)}Z`;
    return `<path d="${d}" fill="${P.cor}" stroke="${P.traco}" stroke-width="${f(3*k)}" stroke-linejoin="round"/><rect x="${f(x+1*s)}" y="${f(y-7*s)}" width="${f(6*s)}" height="${f(6*s)}" rx="${f(1.5*s)}" fill="${P.traco}"/>`;
  }
  const s=1.12*k, d=`M${f(x-10*s)} ${f(y+9*s)}L${f(x-10*s)} ${f(y-3*s)}L${f(x)} ${f(y-13*s)}L${f(x+10*s)} ${f(y-3*s)}L${f(x+10*s)} ${f(y+9*s)}Z`;
  return `<path d="${d}" fill="${P.cor}" stroke="${P.traco}" stroke-width="${f(3*k)}" stroke-linejoin="round"/>`;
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

/* peça para botões de construção */
function pecaIcone(tipo, j, s=40){
  const P=PLAYERS[j];
  if(tipo==='estrada') return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}"><path d="M${s*.18} ${s*.72}L${s*.82} ${s*.28}" stroke="${P.traco}" stroke-width="${s*.24}" stroke-linecap="round"/><path d="M${s*.18} ${s*.72}L${s*.82} ${s*.28}" stroke="${P.cor}" stroke-width="${s*.14}" stroke-linecap="round"/></svg>`;
  if(tipo==='carta') return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}"><rect x="${s*.24}" y="${s*.12}" width="${s*.52}" height="${s*.74}" rx="${s*.08}" fill="#fffaf2" stroke="#221c1e" stroke-width="2.5"/>${star(s*.5,s*.46,s*.16,'#7a1f35')}</svg>`;
  return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">${predioV2(s*.5,s*.58,j,tipo,tipo==='cidade'?s*1.55:s*1.9)}</svg>`;
}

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


/* ---------- peças das expansões ---------- */
function nevoaSVG(x,y,R,id){
  let o=`<path d="${hexPath(x,y,R-1.5,R*.1)}" fill="#d9dde6"/>`;
  o+=cloud(x-R*.55,y-R*.25,R*.16,'#eef0f4')+cloud(x-R*.05,y+R*.2,R*.2,'#c7cdd9')+cloud(x-R*.6,y+R*.45,R*.12,'#eef0f4');
  o+=`<text x="${f(x+R*.32)}" y="${f(y-R*.12)}" text-anchor="middle" class="num" style="font-size:${f(R*.42)}px" fill="#8b93a6">?</text>`;
  return o;
}
function piratSVG(s){
  return `<g><path d="M${f(-s*.55)} ${f(s*.05)}L${f(s*.55)} ${f(s*.05)}L${f(s*.36)} ${f(s*.38)}L${f(-s*.36)} ${f(s*.38)}Z" fill="#221c1e" stroke="#fffaf2" stroke-width="2"/><path d="M${f(-s*.02)} ${f(-s*.62)}L${f(-s*.02)} ${f(s*.05)}" stroke="#221c1e" stroke-width="2.5"/><path d="M${f(-s*.02)} ${f(-s*.58)}L${f(-s*.48)} ${f(-s*.05)}L${f(-s*.02)} ${f(-s*.05)}Z" fill="#d23a2a" stroke="#221c1e" stroke-width="2" stroke-linejoin="round"/><path d="M${f(s*.04)} ${f(-s*.5)}L${f(s*.42)} ${f(-s*.05)}L${f(s*.04)} ${f(-s*.05)}Z" fill="#d23a2a" stroke="#221c1e" stroke-width="2" stroke-linejoin="round"/>${circ(-s*.18,-s*.3,s*.07,'#fffaf2')}</g>`;
}
/* cavaleiro: escudo na cor do jogador; pontinhos = nível; apagado = inativo */
function cavaleiroSVG(x,y,cor,nivel,ativo,s=14){
  const P=PLAYERS[cor];
  const d=`M${f(x-s)} ${f(y-s*.9)}L${f(x+s)} ${f(y-s*.9)}L${f(x+s)} ${f(y+s*.1)}Q${f(x+s)} ${f(y+s*.9)} ${f(x)} ${f(y+s*1.2)}Q${f(x-s)} ${f(y+s*.9)} ${f(x-s)} ${f(y+s*.1)}Z`;
  let o=`<path d="${d}" fill="${ativo?P.cor:'#fffaf2'}" stroke="${ativo?P.traco:P.cor==='#fffaf2'?'#221c1e':P.cor}" stroke-width="${ativo?3:3.5}" stroke-linejoin="round"/>`;
  for(let i=0;i<nivel;i++) o+=circ(x+(i-(nivel-1)/2)*s*.62,y-s*.05,s*.2,ativo?P.traco:(P.cor==='#fffaf2'?'#221c1e':P.cor));
  return o;
}
function muralhaSVG(x,y,R){ return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R*.42)}" fill="none" stroke="#221c1e" stroke-width="${f(R*.13)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(R*.42)}" fill="none" stroke="#c9b48a" stroke-width="${f(R*.08)}" stroke-dasharray="${f(R*.12)} ${f(R*.06)}"/>`; }
function peixeSVG(x,y,s,c='#fffaf2'){ return `<path d="M${f(x-s)} ${f(y)}Q${f(x-s*.2)} ${f(y-s*.7)} ${f(x+s*.5)} ${f(y)}Q${f(x-s*.2)} ${f(y+s*.7)} ${f(x-s)} ${f(y)}Z" fill="${c}"/><path d="M${f(x+s*.45)} ${f(y)}L${f(x+s)} ${f(y-s*.45)}L${f(x+s)} ${f(y+s*.45)}Z" fill="${c}"/>`; }
