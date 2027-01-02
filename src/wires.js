// Power lines: which pylon or pole stands where, and which wire runs from which to which. worker.js draws the plan.
// The map gives lines and supports separately, cut into squares, with some bends left out and some supports not mapped. One rule keeps it whole:
// a wire always runs from one support to the next and ends at a tip of both. Where the map has a bend or an end but nothing to hold it, a support is added.
// What can't be held at both ends is not drawn. Squares know nothing of each other, so everything here comes out the same whoever works it out:
// a support belongs to the square it stands in, a wire to the square of its western end.
const Z=4096,BUF=128 // the map cuts lines this far outside a zoom 13 square
// where wires hold on, metres sideways and up: lower left, lower right, upper left, upper right. Three wires where a pole is at one end
export const TIPS={tower:[[-7.4,20.5],[7.4,20.5],[-4.9,27.5],[4.9,27.5]],gantry:[[-3.4,11],[3.4,11],[-1.2,11],[1.2,11]]},TIPS3={tower:[[-7.4,20.5],[7.4,20.5],[0,32]],gantry:[[-3.4,11],[3.4,11],[0,11]],tall:[[-1.6,15.6],[1.6,15.6],[0,17]],pole:[[-.8,7.58],[.8,7.58],[0,8.1]]}
export const isPower=f=>f.c==='power_line'||f.c==='minor_line'||f.t===1&&(f.c==='power_tower'||f.c==='power_pole')
const sq=p=>[Math.floor(p.x/Z),Math.floor(p.y/Z)],len=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
// things in a grid, to find what is near
const grid=(R,C=64)=>{const m=new Map(),k=(u,v)=>u+','+v;return{add(p){const q=k(Math.floor(p.x/C),Math.floor(p.y/C));m.has(q)?m.get(q).push(p):m.set(q,[p])},
  near(x,y){let b=null,d=R;const u=Math.floor(x/C),v=Math.floor(y/C);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of m.get(k(u+i,v+j))||[]){const e=Math.hypot(p.x-x,p.y-y);if(e<d||e===d&&b&&(p.x<b.x||p.x===b.x&&p.y<b.y)){d=e;b=p}}return b},
  along(a,b){const s=new Set(),n=Math.ceil(len(a,b)/C)+1;for(let i=0;i<=n;i++){const u=Math.floor((a.x+(b.x-a.x)*i/n)/C),v=Math.floor((a.y+(b.y-a.y)*i/n)/C);for(let p=-1;p<2;p++)for(let q=-1;q<2;q++)for(const o of m.get(k(u+p,v+q))||[])s.add(o)}return[...s]}}}
// which squares a piece of line touches, and whether it touches the middle one
const through=(a,b)=>{const s=new Map(),n=Math.ceil(len(a,b)/256)+1;for(let i=0;i<=n;i++){const q=sq({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n});s.set(q+'',q)}return s}

/* x, y: the square. mk: metres for one unit. load(a,b): power features of the square a to the right and b down, or null.
   spot(a,b): finds a free place beside the road for a pole there, or null. hide(x,y): a hand-built landmark stands here */
export async function planWires({x,y,mk,load,spot,hide=()=>0}){
  const S=new Map(),take=async l=>{let any=0;await Promise.all(l.map(async([a,b])=>{const k=a+','+b;if(S.has(k)||S.size>12&&Math.max(Math.abs(a),Math.abs(b))>1||S.size>20)return;S.set(k,null);any=1;S.set(k,await load(a,b))}));return any},has=p=>!!S.get(sq(p)+'')
  // pieces of line as the map has them. cut: the map ends here only because its square ends
  const pieces=()=>{const out=new Map();for(const[k,l]of S){if(!l)continue;const[a,b]=k.split(',').map(Number),gx=Math.floor((x+a)/2),gy=Math.floor((y+b)/2),x0=(gx*2-x)*Z-BUF,y0=(gy*2-y)*Z-BUF,rim=p=>p.x<=x0||p.y<=y0||p.x>=x0+2*Z+2*BUF||p.y>=y0+2*Z+2*BUF
      for(const f of l)if(f.t===2)for(const g of f.g){let p=null;for(const q0 of g){const q={x:q0.x+a*Z,y:q0.y+b*Z};q.cut=rim(q);if(p){if(len(p,q)<1)continue;const flip=p.x>q.x||p.x===q.x&&p.y>q.y,[A,B]=flip?[q,p]:[p,q],id=gx+','+gy+'|'+A.x+','+A.y+','+B.x+','+B.y,big=f.c==='power_line',o=out.get(id);if(o)o.big||=big;else out.set(id,{a:A,b:B,big,g:gx+','+gy,own:p=>p.x>=x0+BUF&&p.y>=y0+BUF&&p.x<x0+BUF+2*Z&&p.y<y0+BUF+2*Z})}p=q}}}
    return[...out.values()].sort((p,q)=>p.a.x-q.a.x||p.a.y-q.a.y||p.b.x-q.b.x||p.b.y-q.b.y)}
  // the two halves of a piece that a square border has cut
  const join=P=>{const H=P.filter(p=>p.a.cut!==p.b.cut).map(p=>({p,e:p.a.cut?p.b:p.a,c:p.a.cut?p.a:p.b})),out=[];for(const h of H)for(const k of H){if(k.p.g<=h.p.g||k.p.big!==h.p.big)continue;const L=len(h.e,k.e),ux=(k.e.x-h.e.x)/L,uy=(k.e.y-h.e.y)/L,at=q=>[(q.x-h.e.x)*ux+(q.y-h.e.y)*uy,Math.abs((q.x-h.e.x)*uy-(q.y-h.e.y)*ux)],[s,d]=at(h.c),[t,e]=at(k.c);if(!(L>1)||d>5||e>5||s<=0||t>=L||s>L+5||t<-5||t-s>2*Z)continue;out.push({a:h.e,b:k.e,big:h.p.big,h:h.p,k:k.p})}return out}
  await take([[0,0]]);if(!S.get('0,0'))return null
  let P=pieces(),J=[];for(let r=0;r<4;r++){const want=new Map(),add=m=>m.forEach((q,k)=>want.set(k,q));for(const p of[...P,...J]){const t=through(p.a,p.b);if(t.has('0,0')){add(t)}}
    // next to them only what is short or cut matters
    for(const p of P)if(len(p.a,p.b)*mk<60&&(through(p.a,p.b).size>1))for(const q of[p.a,p.b])if(has(q))add(through(p.a,p.b))
    // a pylon without a line: a long piece may cross this square with both ends far away
    if(r===0&&S.get('0,0').some(f=>f.c==='power_tower'&&inBox(f.g[0][0])&&!P.some(p=>off(f.g[0][0],p)<12)))for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)want.set(i+','+j,[i,j])
    if(!await take([...want.values()]))break;P=pieces();J=join(P)}

  // supports the map has, each from its own square
  const M=grid(8),pts=[];for(const[k,l]of S){if(!l)continue;const[a,b]=k.split(',').map(Number);for(const f of l)if(f.t===1){const q=f.g[0]?.[0];if(q&&inBox(q))pts.push({x:q.x+a*Z,y:q.y+b*Z,map:1,tower:f.c==='power_tower',wood:f.s?.material})}}
  pts.sort((p,q)=>p.x-q.x||p.y-q.y);const nodes=[];for(const p of pts)if(!nodes.length||!M.near(p.x,p.y)){p.dir=[];p.big=p.n=0;M.add(p);nodes.push(p)}
  // bends and ends of the lines. The square they lie in has the exact place
  const E=grid(6),node=q=>{const m=M.near(q.x,q.y)||E.near(q.x,q.y);if(m)return m;const n={x:q.x,y:q.y,map:0,dir:[],big:0,n:0};E.add(n);nodes.push(n);return n}
  for(const own of[1,0])for(const p of P)for(const q of[p.a,p.b])if(!q.cut&&!!p.own(q)===!!own)node(q)
  const unit=(a,b)=>{const l=len(a,b);return[(b.x-a.x)/l,(a.y-b.y)/l]},links=new Map(),bus=(a,b,big)=>big&&!a.map&&!b.map&&len(a,b)*mk<60
  // supports that stand along a straight piece hold it too: the map leaves out bends that are nearly straight
  const chain=(p,A,B)=>{const a=A||p.a,b=B||p.b,L=len(p.a,p.b),l=[];for(const o of M.along(p.a,p.b)){if(o===A||o===B)continue;const t=((o.x-p.a.x)*(p.b.x-p.a.x)+(o.y-p.a.y)*(p.b.y-p.a.y))/L/L;if(t>0&&t<1&&off(o,p)<SLACK&&len(o,a)>9&&len(o,b)>9)l.push([t,o])}return[A,...l.sort((u,v)=>u[0]-v[0]).map(v=>v[1]),B]}
  for(const p of P){const A=p.a.cut?null:node(p.a),B=p.b.cut?null:node(p.b);if(A===B&&A)continue;const c=chain(p,A,B),u=unit(p.a,p.b),w=[-u[0],-u[1]]
    c.forEach((n,i)=>{if(!n||!p.own(n))return;for(const[o,d]of[[i?c[i-1]:undefined,w],[i<c.length-1?c[i+1]:undefined,u]]){if(o===undefined||o&&bus(n,o,p.big))continue;if(p.big&&!n.big){n.big=1;n.dir=[]}if(p.big||!n.big)n.dir.push(d);n.n++}})
    for(let i=1;i<c.length;i++)if(c[i-1]&&c[i])link(c[i-1],c[i],p.big)}
  for(const p of J){const c=chain(p,node(p.a),node(p.b));for(let i=1;i<c.length;i++)link(c[i-1],c[i],p.big)}
  function link(a,b,big){if(a===b||bus(a,b,big))return;if(a.x>b.x||a.x===b.x&&a.y>b.y)[a,b]=[b,a];a.id??=a.x+','+a.y;b.id??=b.x+','+b.y;const k=a.id+'|'+b.id,o=links.get(k);if(o)o.big||=big;else links.set(k,{a,b,big})}
  // an invented support right beside a real one is not needed: its wires go to the real one
  for(const l of[...links.values()].sort((p,q)=>len(p.a,p.b)-len(q.a,q.b))){if(l.a.map===l.b.map||len(l.a,l.b)*mk>(l.big?25:7))continue;const[u,s]=l.a.map?[l.b,l.a]:[l.a,l.b];if(!u.to)u.to=s}
  const real=n=>n.to||n,all=new Map();for(const l of links.values()){const a=real(l.a),b=real(l.b);if(a===b)continue;const s=a.x<b.x||a.x===b.x&&a.y<b.y?[a,b]:[b,a],k=s[0].id+'|'+s[1].id,o=all.get(k);if(o)o.big||=l.big;else all.set(k,{a:s[0],b:s[1],big:l.big})}

  // which way a support looks: its arms halve the angle between its two straightest wires
  for(const n of nodes){if(n.to)continue;const d=[...n.dir].sort((p,q)=>p[0]-q[0]||p[1]-q[1]);let b=null,m=2;for(let i=0;i<d.length;i++)for(let j=i+1;j<d.length;j++){const k=d[i][0]*d[j][0]+d[i][1]*d[j][1];if(k<m-1e-6){m=k;b=[d[i],d[j]]}}
    let s=[1,0];if(d.length){const e=b&&m<.9?[b[0][0]+b[1][0],b[0][1]+b[1][1]]:[0,0],l=Math.hypot(...e);s=l>.02?[e[0]/l,e[1]/l]:[d[0][1],-d[0][0]]}n.s=s
    n.kind=n.map?n.tower?'tower':n.big?'tall':'pole':n.big?n.n>1?'tower':'gantry':'pole';n.at={x:n.x,y:n.y};n.gone=!!hide(n.x,n.y)||!has(n)}
  // poles step aside for the road
  const F=new Map(),used=new Set([...all.values()].flatMap(l=>[l.a,l.b])),inner=n=>n.x>=0&&n.y>=0&&n.x<Z&&n.y<Z;const mine=[...all.values()].filter(l=>inner(l.a)),need=new Set([...mine.flatMap(l=>[l.a,l.b]),...nodes.filter(inner)])
  for(const n of need)if(!n.to&&!n.gone&&(n.kind==='pole'||n.kind==='tall')){const[a,b]=sq(n),k=a+','+b;if(!F.has(k))F.set(k,await spot(a,b));const f=F.get(k),q=f&&aside(f,n.x-a*Z,n.y-b*Z,mk,used.has(n));if(q)n.at={x:q[0]+a*Z,y:q[1]+b*Z};else n.gone=true}
  const spans=[];for(const l of mine){const{a,b}=l;if(a.gone||b.gone)continue;const four=TIPS[a.kind]&&TIPS[b.kind],T=four?TIPS:TIPS3,E2=(b.at.x-a.at.x)*mk,N=(a.at.y-b.at.y)*mk,L=Math.hypot(E2,N);if(L<1)continue
    const end=n=>{const k=(n.s[0]*N-n.s[1]*E2>=0?1:-1);return T[n.kind].map(([o,h])=>[n.at.x+n.s[0]*o*k/mk,n.at.y-n.s[1]*o*k/mk,h])}
    spans.push({a,b,L,big:l.big&&(a.kind!=='pole'&&b.kind!=='pole'),p:end(a),q:end(b)})}
  return{nodes:nodes.filter(n=>inner(n)&&!n.to&&!n.gone&&(n.map||used.has(n))),spans,loaded:S.size}
}
const SLACK=10,inBox=q=>q.x>=0&&q.y>=0&&q.x<Z&&q.y<Z
const off=(o,p)=>{const dx=p.b.x-p.a.x,dy=p.b.y-p.a.y,t=Math.max(0,Math.min(1,((o.x-p.a.x)*dx+(o.y-p.a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.a.x+dx*t-o.x,p.a.y+dy*t-o.y)}
// the nearest place that is not on a road. A pole that holds wires looks further
function aside(free,x,y,mk,wired){const q=free(x,y,1);if(q||!wired)return q;for(let r=3;r<=18;r+=3)for(let i=0;i<12;i++){const a=i*.5236,u=x+Math.cos(a)*r/mk,v=y+Math.sin(a)*r/mk;if(free(u,v))return[u,v]}return null}
