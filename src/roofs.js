// Roofs for the houses the map knows only as an outline (96 of 100). Two steps:
//   plan()  reads the house and its neighbours: which walls it shares, flat or sloped, gable or hip, how steep
//   skel()  builds the roof over any outline, also with corners and courtyards. Every edge moves inwards (straight skeleton),
//           edges that stand still (share 0) become gables. What it cannot solve it leaves to the simpler roofs: null
const EPS=1e-6
// rings: outer one counter-clockwise, holes clockwise, metres. w[i]: 1 sloped, 0 upright, for all edges in order.
// prof: s1 slope up to the distance tb from the edge, s2 behind it, max: height where a flat top begins
// the quick way first, then once more with every step looked at again
export const skel=(rings,w,o)=>{const a=solve(rings,w,o,0);return a||a===0?a||null:solve(rings,w,o,1)}
function solve(rings,w,{s1,tb=1e9,s2=s1,max=1e9,most=170},exact=0){
  const h=t=>t<=tb?t*s1:tb*s1+(t-tb)*s2,tMax=max<=tb*s1?max/s1:tb+(max-tb*s1)/Math.max(s2,1e-4),F=[],caps=[];let rev=0
  let A=[],k=0,area=0,top=0
  for(const r of rings){const n=r.length,vs=r.map(p=>({x:p[0],y:p[1]}));for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.02)return null;area+=(a[0]*b[1]-b[0]*a[1])/2
      const v=vs[i];v.e={i:k,w:w[k],nx:-(b[1]-a[1])/l,ny:(b[0]-a[0])/l};k++;v.n=vs[(i+1)%n];v.n.p=v}A.push(...vs)}
  if(A.length>most)return 0 // the work grows with the square of the corners
  // how fast a corner moves: it stays on both of its edges
  const speed=v=>{v.r=++rev;const a=v.p.e,b=v.e,d=a.nx*b.ny-a.ny*b.nx,dot=a.nx*b.nx+a.ny*b.ny;v.bend=-d;if(Math.abs(d)<1e-5){if(dot<0||Math.abs(a.w-b.w)>.01){v.vx=v.vy=0;return dot<0}v.vx=a.nx*a.w;v.vy=a.ny*a.w;return true}
    v.vx=(a.w*b.ny-b.w*a.ny)/d;v.vy=(b.w*a.nx-a.w*b.nx)/d;return true}
  for(const v of A)if(!speed(v))return null
  let t=0;const pt=v=>[v.x,v.y,t]
  // L and R: the two sides of the roof face that grows over the edge v.e
  for(const v of A){v.L=[pt(v)];v.R=[pt(v.n)]}
  const close=v=>{const q=[...v.R];for(let i=v.L.length-1;i>=0;i--)q.push(v.L[i]);const o=[];for(const p of q){const a=o[o.length-1];if(!a||Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])>.01)o.push(p)}while(o.length>1&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1],o[0][2]-o[o.length-1][2])<.01)o.pop();if(o.length>2)F.push({e:v.e,q:o})}
  const go=T=>{const d=T-t;if(d>0)for(const v of A){v.x+=v.vx*d;v.y+=v.vy*d}t=Math.max(t,T)}
  const restart=()=>{for(const v of A){v.L.push(pt(v));v.R.push(pt(v.n))}for(const v of A)close(v);for(const v of A){v.L=[pt(v)];v.R=[pt(v.n)]}}
  let broke=tb>=tMax
  for(let guard=0;A.length&&guard<600;guard++){
    let T=1e9,E=null
    for(const v of A){const u=v.n,ux=v.e.ny,uy=-v.e.nx,L=(u.x-v.x)*ux+(u.y-v.y)*uy,r=(u.vx-v.vx)*ux+(u.vy-v.vy)*uy;if(L<1e-4&&r<=EPS||r<-EPS){const x=t+Math.max(0,L<1e-4?0:-L/r);if(x<T-1e-7){T=x;E=[v]}}}
    // an inner corner may run into an edge. What it hits first is kept until one of the two changes, that saves most of the time
    for(const v of A){if(!(v.bend>1e-4))continue;let k=v.hit;if(!k||exact||k.r!==v.r||k.s&&(k.s.dead||k.a!==k.s.r||k.n!==k.s.n||k.b!==k.n.r)){k=v.hit={T:1e9,s:null,r:v.r};for(const s of A){if(s===v||s.n===v||s===v.p)continue;const e=s.e,d=(v.x-s.x)*e.nx+(v.y-s.y)*e.ny;if(d<-1e-4)continue;const c=e.w-(v.vx*e.nx+v.vy*e.ny);if(c<EPS||d>c*(k.T-t))continue;const q=Math.max(0,d)/c,X=v.x+v.vx*q,Y=v.y+v.vy*q,ux=e.ny,uy=-e.nx,a=(X-s.x-s.vx*q)*ux+(Y-s.y-s.vy*q)*uy,b=(s.n.x+s.n.vx*q-X)*ux+(s.n.y+s.n.vy*q-Y)*uy;if(a<-1e-3||b<-1e-3)continue;k.T=t+q;k.s=s;k.a=s.r;k.n=s.n;k.b=s.n.r}}
      if(k.s&&k.T<T-1e-6){T=Math.max(t,k.T);E=[v,k.s]}}
    if(!broke&&T>tb){go(tb);restart();broke=true;continue}
    if(!E||T>=tMax){if(tMax>1e8)return null;go(tMax);for(const v of A){v.L.push(pt(v));v.R.push(pt(v.n))}for(const v of A)close(v);top=h(t)
      const seen=new Set();for(const v of A){if(seen.has(v))continue;const r=[];let u=v,g=0;do{seen.add(u);r.push([u.x,u.y]);u=u.n}while(u!==v&&g++<99);if(r.length>2)caps.push(r)}A=[];break}
    go(T);top=Math.max(top,h(t))
    if(E.length===1){const v=E[0],u=v.n;v.dead=1;const P=[(v.x+u.x)/2,(v.y+u.y)/2,t];v.R.push(P);v.L.push(P);close(v);const p=v.p
      A=A.filter(q=>q!==v);if(p===u){p.L.push(P);p.R.push(P);close(p);A=A.filter(q=>q!==p);continue}
      // the edge is gone, its two neighbours meet: u takes the place of both
      p.R.push(P);u.L.push(P);u.x=P[0];u.y=P[1];p.n=u;u.p=p
      if(u.n===p){const a=pt(u),b=pt(p);u.L.push(a);u.R.push(b);p.L.push(b);p.R.push(a);close(u);close(p);A=A.filter(q=>q!==u&&q!==p);continue}
      if(!speed(u))return null}
    else{const[v,s]=E;v.dead=1;const P=pt(v),p=v.p,n=v.n,sn=s.n
      // the corner v runs into the edge s: the outline falls into two, or a courtyard opens
      const a={x:P[0],y:P[1],e:v.e,L:[...v.L,P],R:v.R},b={x:P[0],y:P[1],e:s.e}
      p.R.push(P);s.L.push(pt(s));s.R.push(pt(sn));close(s)
      s.L=[pt(s)];s.R=[P];b.L=[P];b.R=[pt(sn)]
      s.n=a;a.p=s;a.n=n;n.p=a;p.n=b;b.p=p;b.n=sn;sn.p=b
      A=A.filter(q=>q!==v);A.push(a,b)
      for(const q of[a,b])if(q.n.n===q&&A.includes(q)){const o=q.n,x=pt(q),y=pt(o);q.L.push(x);q.R.push(y);o.L.push(y);o.R.push(x);close(q);close(o);A=A.filter(z=>z!==q&&z!==o)}
      for(const q of[a,b])if(A.includes(q)&&!speed(q))return null}}
  if(A.length)return null
  // the proof: all pieces together cover the outline exactly once
  let sum=0;const ar=q=>{let s=0;for(let i=0,j=q.length-1;i<q.length;j=i++)s+=q[j][0]*q[i][1]-q[i][0]*q[j][1];return s/2}
  for(const f of F)if(f.e.w>0){const a=ar(f.q);if(a<-.05)return null;sum+=a}for(const c of caps)sum+=ar(c)
  if(Math.abs(sum-area)>Math.max(.4,area*.012))return null
  // and no corner leaves the outline: a gable is upright, so its area above says nothing about a corner that shot away
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of rings[0]){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
  const out=p=>!(p[0]>x0-.2&&p[0]<x1+.2&&p[1]>y0-.2&&p[1]<y1+.2);if(F.some(f=>f.q.some(out))||caps.some(c=>c.some(out)))return null
  for(const f of F)for(const p of f.q)p[2]=h(p[2])
  return{F,caps,top}}

// How people build: slope of the roof, share of gables, share of flat roofs (free-standing houses, rows in a town, large or high blocks)
const S={central:[.78,.62,.03,.06,.8],german:[.85,.78,.04,.08,.75],med:[.38,.4,.08,.14,.7],isles:[.3,.3,.86,.9,.97],paris:[.8,.6,.04,.05,.8],brick:[.8,.72,.03,.12,.85],dutch:[1,.85,.05,.14,.85],nordic:[.7,.85,.04,.1,.7],east:[.55,.6,.06,.2,.85],us:[.55,.5,.04,.9,.95],adobe:[.2,.3,.62,.9,.97],latin:[.38,.5,.4,.62,.93],arab:[.3,.3,.95,.97,.99],morocco:[.3,.3,.96,.98,.99],africa:[.35,.5,.14,.5,.93],india:[.4,.4,.84,.92,.98],tropic:[.5,.42,.15,.45,.93],china:[.5,.55,.35,.5,.93],japan:[.5,.45,.12,.4,.97],aus:[.5,.35,.05,.6,.93]}
const FLATTOWN=/^(Greece|Cyprus|N. Cyprus|Malta|South Korea|North Korea|Hong Kong|Taiwan|Singapore|Macao)$/
const BLOCKS=/apart|office|commerc|industr|retail|hospital|school|univers|parking|warehouse|supermarket|hangar|stadium|sports|train|transport|civic|hotel|public|medical|education|entertain/
// h: {A,ht,cls,share (walls shared with a neighbour, 0..1 of each edge), L: lengths, W: half width of the box, rn,rn2, k region, land, la, lo}
export function plan(h){const{k,land,A,ht,cls='',share,L,W,N,rn,rn2}=h,s=S[k]||S.central,n=L.length,row=share.some(v=>v>.5),big=!row&&(ht>12.5||A>700)||ht>30||BLOCKS.test(cls)&&!row&&(ht>9||A>450)
  let flat=big?s[4]:row?s[3]:s[2];if(FLATTOWN.test(land)&&!/house|detached|hut/.test(cls))flat=Math.max(flat,row||ht>7?.93:.45)
  if(land==='Spain'&&(h.lo>-.6||h.la<38.8))flat=Math.max(flat,row?.72:.5);if(land==='Turkey'&&big)flat=.55;if(k==='paris'&&big)flat=.45;if(W>17&&!h.hole)flat=1;if(/museum|palace|castle|manor|monastery|convent|library|theat|opera|government|historic|townhall|town_hall|religious/.test(cls)&&!/arab|morocco|india|africa/.test(k))flat=ht<30?.06:.6;if(/^(church|chapel|cathedral|barn|farm)/.test(cls))flat=0
  if(rn2<flat||ht<2.5)return{flat:1}
  const w=new Array(n).fill(1);let s1=s[0]*(.88+.24*rn),tb=1e9,s2,max=Math.min(9,Math.max(2.2,ht*.62))
  if(/garage|shed|hut|service/.test(cls)){s1=Math.min(s1,.35)}
  if(row){for(let i=0;i<n;i++)if(share[i]>.5)w[i]=0
    // old Dutch houses are narrow and deep: the gable looks at the street and the roof falls to the neighbours
    if(k==='dutch'&&n===4&&w[0]+w[1]+w[2]+w[3]===2&&w[0]===w[2]){const a=w[0]?0:1,wide=(L[a]+L[a+2])/2,deep=(L[1-a]+L[3-a])/2;if(wide<9.5&&deep>wide*1.15){w[a]=w[a+2]=0;w[1-a]=w[3-a]=1}}
    if(w.every(v=>!v))w.fill(1)
    // the grey roofs of Paris: almost upright first, then nearly flat
    if(k==='paris'&&ht>9){s1=2.7;tb=1.05;s2=.3;max=4.4}}
  else if(k==='paris'&&ht>10){s1=2.4;tb=1.1;s2=.32;max=4.2}
  else if(rn<s[1]||/barn|farm|church|chapel/.test(cls)){ // gables stand at the ends of the wings: short walls between two outer corners
    const ends=[];for(let i=0;i<N;i++){const a=(i+N-1)%N,b=(i+1)%N;if(h.turn[i]>.8&&h.turn[b]>.8&&L[i]<15&&L[i]<Math.min(L[a],L[b])*1.02)ends.push(i)}
    ends.sort((a,b)=>L[a]-L[b]);for(const i of ends)if(w[(i+N-1)%N]&&w[(i+1)%N])w[i]=0}
  // edges that run on in one line belong together
  for(let i=0;i<N;i++){const j=(i+1)%N;if(Math.abs(h.turn[j])<.12&&w[i]!==w[j]){const z=L[i]>L[j]?w[i]:w[j];w[i]=w[j]=z}}
  // phones: the steep part only, and a flat top on houses with many corners. From above that is hard to tell apart and costs no more than the old roofs
  if(h.low){if(tb<1e8){max=tb*s1;tb=1e9}else if(n>10)max=Math.min(max,2.6)}
  if(!tb||tb>1e8){const run=Math.min(W,14);if(s1*run>max)s1=Math.max(.3,Math.min(s1,max/run));}
  return{w,s1,tb,s2,max,most:h.grand?170:32}}

// flat roofs are gravel, felt, concrete or white paint, never roof tiles
const F={dark:[[96,98,102],[118,118,120],[138,136,132],[108,104,100],[152,148,142]],light:[[196,192,184],[176,172,166],[212,208,200],[160,158,154],[186,180,170]],sand:[[214,196,164],[202,182,150],[224,208,180],[190,172,146],[208,200,186]],white:[[236,234,226],[226,222,212],[242,240,234],[216,210,198],[230,226,216]]}
export const flatColour=(k,r)=>{const f=F[/arab|morocco|adobe/.test(k)?'sand':/isles/.test(k)?'white':/med|latin|india|africa|tropic|aus|us/.test(k)?'light':'dark'];return f[r*997%1*f.length|0]}

// who stands where in a map square: at() finds a house at a point, height() the usual height of the nearest houses of about the same size and how far to trust it:
// where the map knows only a few heights they are mostly those of the large and famous houses
export function neighbours(B,mk){const G=new Map(),K=new Map(),key=(a,b)=>a*4096+b,put=(m,k,f)=>{const l=m.get(k);l?l.push(f):m.set(k,[f])}
  for(const f of B){if(f.p.part||f.p.cls==='roof')continue;for(let u=f.x0>>6;u<=f.x1>>6;u++)for(let v=f.y0>>6;v<=f.y1>>6;v++)put(G,key(u,v),f)
    if(/garage|shed|hut|greenhouse|church|chapel|cathedral|mosque|temple/.test(f.p.cls||''))continue;const h=f.p.render_height,ok=h&&Math.abs(h-5)>.02;let a=0;const r=f.g[0];for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j].x*r[i].y-r[i].x*r[j].y;a=Math.abs(a/2)*mk*mk;if(a>40)put(K,key((f.x0+f.x1)/2>>8,(f.y0+f.y1)/2>>8),[(f.x0+f.x1)/2,(f.y0+f.y1)/2,Math.log(a),ok?h:0])}
  const inR=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i].y>y!==r[j].y>y&&x<(r[j].x-r[i].x)*(y-r[i].y)/(r[j].y-r[i].y)+r[i].x)c=!c;return c}
  return{at:(x,y,cx,cy)=>{for(const f of G.get(key(x>>6,y>>6))||[])if(x>f.x0&&x<f.x1&&y>f.y0&&y<f.y1&&!inR(f.g[0],cx,cy)&&inR(f.g[0],x,y))return f;return null},
    height:(x,y,A)=>{const a=Math.log(A),l=[];let all=0,known=0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const q of K.get(key((x>>8)+u,(y>>8)+v))||[]){const s=Math.abs(q[2]-a);if(s<.9&&++all&&q[3]){known++;const d=((q[0]-x)**2+(q[1]-y)**2)*(1+s)**2;let i=l.length;if(i===7&&d>=l[6][0])continue;if(i<7)l.push(0);else i=6;while(i&&l[i-1][0]>d){l[i]=l[i-1];i--}l[i]=[d,q[3]]}}
      if(l.length<3)return null;const h=l.map(q=>q[1]).sort((p,q)=>p-q);return[h[h.length>>1],Math.min(1,known/all*2.5)]}}}
