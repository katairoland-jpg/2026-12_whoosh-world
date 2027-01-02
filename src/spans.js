// Bridges, viaducts and the ramps that lead to them, for any bridge on the globe.
// Every map square has to find the same height for the same bridge, or the pieces do not meet. So a square never guesses:
// 1. it follows each of its bridges from square to square until the real ends, where a road on the ground goes on
// 2. the deck runs from end to end in one line. Where only bridges meet, high above the ground, the heights are balanced between them
// 3. what crosses needs room: a road, a railway or a lower bridge (the map's layer says which one is on top). The missing metres
//    are added around the crossing and fade out along the roads, which gives ramps on both sides
//    Two decks above each other (a motorway with the railway below it, a street under an elevated road) need the same room all along
// 4. networks too large to follow (elevated roads through a whole city) ride at a fixed height for each layer, which every square knows by itself
// REACH: how far a lift may fade out, SLOPE: how steep a bridge may get by itself, MANY: squares we follow a bridge
export const REACH=230,SLOPE=.075,MANY=22
const CELL=64 // side of one cell of the quick search by place, in map units
const fade=n=>Math.max(90,Math.min(REACH,n*22))
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},U=4096,LO=-900,HI=U+900
const ROOM=c=>c==='rail'?6.6:/path|track|transit/.test(c)?4:5.7
// the pieces of a line inside the square 0..4096
export function clip(g){const out=[];let cur=null;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],dx=b.x-a.x,dy=b.y-a.y;let t0=0,t1=1,ok=true;for(const[p,q]of[[-dx,a.x],[dx,U-a.x],[-dy,a.y],[dy,U-a.y]]){if(!p){if(q<0){ok=false;break}continue}const r=q/p;if(p<0){if(r>t1){ok=false;break}if(r>t0)t0=r}else{if(r<t0){ok=false;break}if(r<t1)t1=r}}
    if(!ok||t1<=t0){cur=null;continue}const P=t=>t<=0?a:t>=1?b:{x:a.x+dx*t,y:a.y+dy*t};if(!cur||t0>0){cur=[P(t0)];out.push(cur)}cur.push(P(t1));if(t1<1)cur=null}
  return out.filter(l=>l.length>1)}
const near=(a,b,x,y)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return[Math.hypot(a.x+dx*t-x,a.y+dy*t-y),t]}
const NONE={any:false,mk:[],has:()=>false,top:()=>null,lift:()=>0,piers:()=>[],bridges:0}
// load(dx, dy): the roads of the square dx, dy steps away, in its own coordinates. height(dx, dy): its heights, asked with the coordinates of this square
// mk: metres in one unit, wide: width of a road, known: is this kind drawn at all
// marks: hand-built bridges (Chain Bridge, Golden Gate...): {i, x, y middle, ux, uy direction, h half length in metres, w half width, clear metres above the water}
export async function planSpans({load,height,mk,wide,known,marks=[]}){
  const isBr=f=>f.p.brunnel==='bridge'&&f.L>0,tiles=new Map(),L=[],BR=[],K=(a,b)=>a+','+b
  const ids=new Map(),seam=new Map();let nid=0
  // points that belong together get one number. On the edge of a square both sides are rounded in their own way, so the points of a new
  // square are paired with those already there, the closest pairs first (two tracks may run three metres apart)
  const onEdge=q=>Math.abs(q.x/U-Math.round(q.x/U))*U<.02||Math.abs(q.y/U-Math.round(q.y/U))*U<.02,sk=q=>K(Math.floor(q.x/16),Math.floor(q.y/16)),fk=q=>q.x.toFixed(2)+','+q.y.toFixed(2)
  const pair=(ls,t)=>{const mine=new Map(),P=[];for(const l of ls)for(const q of l.g)if(onEdge(q)){const k=l.c+fk(q);if(!mine.has(k))mine.set(k,{x:q.x,y:q.y,c:l.c,t,i:-1})}
    for(const e of mine.values()){const u=Math.floor(e.x/16),v=Math.floor(e.y/16);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const o of seam.get(K(u+a,v+b))||[])if(o.c===e.c&&!o.m){const d=Math.hypot(o.x-e.x,o.y-e.y);if(d<8)P.push([d,e,o])}}
    P.sort((a,b)=>a[0]-b[0]);for(const[,e,o]of P)if(e.i<0&&!o.m){e.i=o.i;e.m=o.m=true}for(const e of mine.values()){if(e.i<0)e.i=nid++;const k=sk(e);let a=seam.get(k);if(!a)seam.set(k,a=[]);a.push(e)}return mine}
  const id=(q,c,mine)=>{const e=onEdge(q)&&mine.get(c+fk(q));if(e)return e.i;const k=(Math.round(q.x)+2097152)*4194304+Math.round(q.y)+2097152;let i=ids.get(k);if(i===undefined)ids.set(k,i=nid++);return i}
  const touch=new Map(),land=new Set()
  const take=async(dx,dy)=>{const k=K(dx,dy);if(tiles.has(k))return;tiles.set(k,null);let fs=null;try{fs=await load(dx,dy)}catch(e){}tiles.set(k,{ok:!!fs,fs,dx,dy})}
  const enter=(dx,dy)=>{const k=K(dx,dy),t=tiles.get(k);if(!t||t.in)return;t.in=1;const ls=[];for(const f of t.fs||[]){if(f.t!==2||f.p.brunnel==='tunnel'||!known(f.p.class))continue;const br=isBr(f),c=f.p.class;for(const g0 of f.g)for(const p of clip(g0)){const g=dx||dy?p.map(q=>({x:q.x+dx*U,y:q.y+dy*U})):p,l={br,c,g,t:k,dx,dy,w:wide(f)*.55,layer:+f.p.layer||0,x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};for(const q of g){if(q.x<l.x0)l.x0=q.x;if(q.x>l.x1)l.x1=q.x;if(q.y<l.y0)l.y0=q.y;if(q.y>l.y1)l.y1=q.y}ls.push(l)}}
    const mine=pair(ls,k);for(const l of ls){l.n=l.g.map(q=>id(q,l.c,mine));L.push(l);if(l.br){l.k=BR.length;BR.push(l);for(const i of new Set([l.n[0],l.n[l.n.length-1]])){let a=touch.get(i);if(!a)touch.set(i,a=[]);a.push(l)}}else if(l.c!=='path')for(const i of l.n)land.add(i)}
    t.fs=null}
  const ring=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];await Promise.all(ring.map(a=>take(...a)));for(const a of ring)enter(...a)
  const inBox=l=>l.x1>LO&&l.x0<HI&&l.y1>LO&&l.y0<HI;if(!BR.some(inBox))return NONE
  const ends=l=>[[l.n[0],l.g[0]],[l.n[l.n.length-1],l.g[l.g.length-1]]]
  // a bridge that joins another one in the middle: which piece it lies on
  const joint=(i,q,me)=>{for(const l of BR){if(l===me||q.x<l.x0-3||q.x>l.x1+3||q.y<l.y0-3||q.y>l.y1+3)continue;for(let k=1;k<l.g.length;k++)if(near(l.g[k-1],l.g[k],q.x,q.y)[0]<2.5)return[l,k]}return null}
  // 1. follow the bridges
  let comps=[];for(let round=0;round<60;round++){comps=[];const seen=new Set(),want=new Set();for(const l0 of BR){if(seen.has(l0)||!inBox(l0))continue;const C={l:[],t:new Set(),join:new Map(),open:[]},Q=[l0];seen.add(l0);while(Q.length){const l=Q.pop();C.l.push(l);C.t.add(l.t);const go=m=>{if(!seen.has(m)){seen.add(m);Q.push(m)}}
          for(const[i,q]of ends(l)){if(land.has(i))continue;const a=touch.get(i);for(const m of a)go(m);if(a.length<2){const j=joint(i,q,l);if(j){C.join.set(i,j);go(j[0]);continue}
              // the bridge leaves the squares we know
              const sx=Math.abs(q.x-l.dx*U)<.05?-1:Math.abs(q.x-l.dx*U-U)<.05?1:0,sy=Math.abs(q.y-l.dy*U)<.05?-1:Math.abs(q.y-l.dy*U-U)<.05?1:0;if(sx||sy){const k=K(l.dx+sx,l.dy+sy);if(!tiles.has(k))C.open.push([l.dx+sx,l.dy+sy]);else if(!tiles.get(k).ok)(C.cut??=new Set()).add(i)}}}
          // somebody may join this one in the middle
          for(const m of BR)if(!seen.has(m)&&m.x1>l.x0-3&&m.x0<l.x1+3&&m.y1>l.y0-3&&m.y0<l.y1+3)for(const[i,q]of ends(m))if(!land.has(i)&&touch.get(i).length<2&&l.g.some((p,k)=>k&&near(l.g[k-1],p,q.x,q.y)[0]<2.5)){C.join.set(i,joint(i,q,m));go(m);break}}
      C.mega=C.t.size>MANY;comps.push(C);if(!C.mega)for(const o of C.open)want.add(K(...o))}
    if(!want.size)break;const w=[...want].map(k=>k.split(',').map(Number));await Promise.all(w.map(a=>take(...a)));for(const a of w)enter(...a)}
  // heights of the ground, also far away under the other end
  const HT=new Map(),need=new Set(ring.map(a=>K(...a)));for(const C of comps)if(!C.mega)for(const l of C.l)need.add(l.t);await Promise.all([...need].map(async k=>{try{const h=await height(...k.split(',').map(Number));if(h)HT.set(k,h)}catch(e){}}))
  const h0=HT.get('0,0')||(()=>0),gh=(x,y)=>(HT.get(K(Math.floor(x/U),Math.floor(y/U)))||h0)(x,y)
  // the ground without its bumps, the same for every square
  const calm=(x,y)=>{let s=0;const e=110/mk;for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]])s+=gh(x+a*e,y+b*e);return s/9}
  // 2. pieces of one bridge become one line
  // ground that reaches higher than the deck (a hill, or a bridge that the height data took for ground): the deck climbs over it, but early enough.
  // Where one end lies much higher than the other, the lower one is raised. If that starts right at an end, the road before it climbs along
  // The whole width counts, not only the middle: the height data often still has the old dam, a wall or the bridge itself in it, a little to the side.
  // Close to an end the deck keeps the height of the road it meets
  const over=(o,base,ends)=>{const n=Math.max(1,Math.ceil(o.len/6)),E=new Float64Array(n+1),st=o.len/n;let k=0,any=0;for(const[m,d]of o.parts){const l=m.g.length;for(let q=1;q<l;q++){const i=d?q:l-q,a=m.at[d?i-1:i],b=m.at[d?i:i-1];while(k<=n&&k*st<=b+1e-6){const t=b>a?(k*st-a)/(b-a):0,p=m.g[d?i-1:i],e=m.g[d?i:i-1],x=p.x+(e.x-p.x)*t,y=p.y+(e.y-p.y)*t;if(!o.C.mega||x>LO&&x<HI&&y>LO&&y<HI){const b0=base(k*st,x,y);const g0=gh(x,y);let v=g0+.03-b0;{const W=(m.w+.6)/mk/(Math.hypot(e.x-p.x,e.y-p.y)||1),c=ss(0,10,Math.min(k*st,o.len-k*st));if(c>0)for(const u of[-1,-.5,.5,1]){const d=gh(x-(e.y-p.y)*W*u,y+(e.x-p.x)*W*u)-g0;if(d>0)v=Math.max(v,g0+Math.min(d,8)*c+.3-b0)}}if(ends){const[A,Z]=ends;v=Math.max(v,Math.min(8,(A>Z?A-SLOPE*1.1*k*st:Z-SLOPE*1.1*(o.len-k*st))-b0))}if(v>.05){E[k]=v;any=1}}k++}}}
    if(any){for(let i=1;i<=n;i++)E[i]=Math.max(E[i],E[i-1]-SLOPE*st);for(let i=n-1;i>=0;i--)E[i]=Math.max(E[i],E[i+1]-SLOPE*st)
      // round tops and hollows, so a car does not take off. What the land still has above the deck goes down in carve()
      const S0=new Float64Array(n+2);for(let i=0;i<=n;i++)S0[i+1]=S0[i]+E[i];for(let i=1;i<n;i++){const w=Math.min(8,i,n-i);E[i]=(S0[i+w+1]-S0[i-w])/(2*w+1)}}
    o.end=any?[[o.a,E[0]],[o.b,E[n]]]:[];o.bump=any?s=>{const u=Math.max(0,Math.min(n-1e-6,s/st)),i=u|0;return E[i]+(E[Math.min(n,i+1)]-E[i])*(u-i)}:null}
  const B=[],H=new Map();for(const C of comps){const used=new Set(),nodeOff=new Map(),mine=[]
    const walk=(l,i)=>{const o=[];let cur=l,at=i;for(;;){const n=touch.get(at);if(land.has(at)||n.length!==2||C.mega&&n[0].layer!==n[1].layer)break;const m=n[0]===cur?n[1]:n[0];if(m===cur||used.has(m)||m.c!==l.c)break;used.add(m);const f=m.n[0]===at;o.push([m,f]);at=f?m.n[m.n.length-1]:m.n[0];cur=m}return[o,at]}
    for(const l of C.l){if(used.has(l))continue;used.add(l);const[f,b]=walk(l,l.n[l.n.length-1]),[k,a]=walk(l,l.n[0]),parts=[...k.map(([m,d])=>[m,!d]).reverse(),[l,true],...f],o={a,b,C,c:l.c,layer:l.layer||1,parts,len:0};for(const[m,d]of parts){m.o=o;m.at=[];const g=d?m.g:[...m.g].reverse();let s=o.len;const v=[s];for(let i=1;i<g.length;i++)v.push(s+=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y)*mk);m.at=d?v:v.reverse();o.len=s;o.w=m.w}mine.push(o)}
    const place=(j,x,y)=>{const[l,k]=j,t=near(l.g[k-1],l.g[k],x,y)[1];return[l.o,l.at[k-1]+(l.at[k]-l.at[k-1])*t]}
    const spot=new Map();for(const l of C.l)for(const[i,q]of ends(l))spot.set(i,q)
    for(const o of mine)for(const i of[o.a,o.b])if(!H.has(i)){const q=spot.get(i);H.set(i,gh(q.x,q.y))}
    if(C.mega){const off=n=>2.6+6.6*Math.min(4,Math.max(1,n));for(const o of mine)for(const i of[o.a,o.b]){const v=land.has(i)?0:touch.get(i).length<2&&!C.join.has(i)?off(o.layer):Math.min(nodeOff.get(i)??99,off(C.join.has(i)?C.join.get(i)[0].layer||1:o.layer));nodeOff.set(i,v)}
      // nobody climbs faster than the slope allows
      for(let k=0;k<40;k++){let mv=0;for(const o of mine)for(const[i,j]of[[o.a,o.b],[o.b,o.a]]){const v=nodeOff.get(j)+SLOPE*o.len;if(v<nodeOff.get(i)-.01){nodeOff.set(i,v);mv=1}}if(!mv)break}
      for(const o of mine){const own=off(o.layer),A=nodeOff.get(o.a),Z=nodeOff.get(o.b);o.base=(s,x,y)=>{const g=gh(x,y),v=Math.min(own,A+SLOPE*s,Z+SLOPE*(o.len-s)),k=ss(0,6,v);return calm(x,y)*k+g*(1-k)+v};over(o,o.base,null)}}
    else{const air=[],loose=[];for(const i of spot.keys()){if(land.has(i))continue;const n=mine.filter(o=>o.a===i||o.b===i),j=C.join.get(i);if(j){const q=spot.get(i);air.push([i,null,place(j,q.x,q.y)])}else if(C.cut?.has(i))H.set(i,H.get(i)+9);else if(n.length>1)air.push([i,n]);else if(n.length)loose.push([i,n])}
      const settle=()=>{const fix=[...H].filter(([i])=>spot.has(i)&&!air.some(a=>a[0]===i));if(!air.length||!fix.length)return;const m=fix.reduce((s,a)=>s+a[1],0)/fix.length;for(const a of air)H.set(a[0],m)
        for(let k=0;k<400;k++){let mv=0;for(const[i,n,j]of air){let v;if(j){const[o,s]=j;v=H.get(o.a)+(H.get(o.b)-H.get(o.a))*s/o.len}else{let s=0,w=0;for(const o of n){const e=o.a===i?o.b:o.a;if(e===i)continue;s+=H.get(e)/o.len;w+=1/o.len}if(!w)continue;v=s/w}mv=Math.max(mv,Math.abs(v-H.get(i)));H.set(i,v)}if(mv<.004)break}}
      settle()
      // an end that hangs in the air because the map stops there goes to the ground only if that is not too steep
      {const up=loose.filter(([i,[o]])=>{const e=o.a===i?o.b:o.a;return e!==i&&Math.abs(H.get(e)-H.get(i))>.12*o.len});if(up.length&&[...spot.keys()].some(i=>land.has(i))){for(const u of up)air.push(u);settle()}}
      for(let k=0;k<40;k++){let mv=0;for(const[i,n]of air)if(n)for(const o of n){const e=o.a===i?o.b:o.a,v=H.get(e)-.1*o.len;if(e!==i&&v>H.get(i)+.02){H.set(i,v);mv=1}}if(!mv)break}
      for(const o of mine){const A=H.get(o.a),Z=H.get(o.b),arch=land.has(o.a)&&land.has(o.b)?Math.min(5,o.len*.014):0,line=s=>A+(Z-A)*s/o.len+arch*Math.sin(Math.PI*s/o.len)
        over(o,line,land.has(A<Z?o.a:o.b)?[A,Z]:null);o.base=(s,x,y)=>line(s)+.3*ss(0,14,Math.min(s,o.len-s))}}
    B.push(...mine)}
  // A hand-built bridge has one height line for everything on it: the highest of the map's roads there, raised in the middle until it has its real clearance.
  // The model is bent to this line (main.js), and every road, tram and path on it takes the same height. So there is never a second level
  const MK=[],along=(m,x,y)=>[((x-m.x)*m.ux+(y-m.y)*m.uy)*mk,((y-m.y)*m.ux-(x-m.x)*m.uy)*mk],NF=32
  for(const m of marks){const F=new Float64Array(NF+1).fill(-1e9);let got=0,low=1e9
    for(const l of BR){if(!l.o||l.o.len<14||l.c==='path')continue;for(let i=1;i<l.g.length;i++){const p=l.g[i-1],q=l.g[i],[a0,b0]=along(m,p.x,p.y),[a1,b1]=along(m,q.x,q.y);if(Math.abs(a1-a0)<Math.abs(b1-b0)||Math.min(Math.abs(b0),Math.abs(b1))>m.w+4)continue
        for(let k=Math.max(0,Math.ceil((Math.min(a0,a1)/m.h+1)*NF/2));k<=Math.min(NF,Math.floor((Math.max(a0,a1)/m.h+1)*NF/2));k++){const t=((k*2/NF-1)*m.h-a0)/(a1-a0);if(Math.abs(b0+(b1-b0)*t)>m.w)continue;const s=l.at[i-1]+(l.at[i]-l.at[i-1])*t,h=l.o.base(s,p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t)+(l.o.bump?l.o.bump(s):0);if(h>F[k])F[k]=h}}}
    for(let k=0;k<=NF;k++){if(F[k]>-1e8)got++;const a=(k*2/NF-1)*m.h/mk;low=Math.min(low,gh(m.x+m.ux*a,m.y+m.uy*a))}if(got<NF*.4)continue
    for(let k=0;k<=NF;k++)if(F[k]<-1e8){let a=k,b=k;while(a>=0&&F[a]<-1e8)a--;while(b<=NF&&F[b]<-1e8)b++;F[k]=a<0?F[b]:b>NF?F[a]:F[a]+(F[b]-F[a])*(k-a)/(b-a)}
    for(let r=0;r<4;r++){const G=F.slice();for(let k=1;k<NF;k++)F[k]=(G[k-1]+2*G[k]+G[k+1])/4}
    const up=Math.max(0,low+m.clear-F[NF/2]);for(let k=0;k<=NF;k++)F[k]+=up*Math.sin(Math.PI*k/NF)**2
    MK.push({...m,F,low,at:a=>{const u=Math.max(0,Math.min(NF-1e-6,(a/m.h+1)*NF/2)),k=u|0;return F[k]+(F[k+1]-F[k])*(u-k)}})}
  const onMark=(x,y)=>{let b=null;for(const m of MK){const[a,s]=along(m,x,y),w=(1-ss(m.w-2,m.w+4,Math.abs(s)))*(1-ss(0,60,Math.abs(a)-m.h));if(w>0&&(!b||w>b[1]))b=[m.at(a),w,m]}return b}
  // ends of pieces in the middle of the bridge are no shore
  const inner=new Set();if(MK.length)for(const l of BR)for(const[i,q]of ends(l))for(const m of MK){const[a,s]=along(m,q.x,q.y);if(Math.abs(a)<m.h-20&&Math.abs(s)<m.w-4)inner.add(i)}
  // a street that leaves such a bridge in the middle (Margaret Island) starts at its height
  if(MK.length)for(const o of B){o.fx=[0,0];const[l0,d0]=o.parts[0],[l1,d1]=o.parts[o.parts.length-1],A=d0?l0.g[0]:l0.g[l0.g.length-1],Z=d1?l1.g[l1.g.length-1]:l1.g[0];[[o.a,A,0],[o.b,Z,o.len]].forEach(([i,q,s],k)=>{if(land.has(i))return;const f=onMark(q.x,q.y);if(f&&f[1]>.5)o.fx[k]=f[0]-o.base(s,q.x,q.y)-(o.bump?o.bump(s):0)})}
  // 3. room for what crosses
  // a lifted end gives the road beside it a ramp, but where the land rises by itself the road does not climb on top of that (z: height of the end)
  // for every point: which lifts reach it, and how far they are along the roads. up: hills at the end of a bridge, at: crossings
  const up=new Map(),at=new Map()
  const Nr=L.filter(l=>l.x1>LO-300&&l.x0<HI+300&&l.y1>LO-300&&l.y0<HI+300&&(!l.br||l.o)),dem=[],pt=(l,i,t)=>[l.g[i-1].x+(l.g[i].x-l.g[i-1].x)*t,l.g[i-1].y+(l.g[i].y-l.g[i-1].y)*t],sAt=(l,i,t)=>l.at[i-1]+(l.at[i]-l.at[i-1])*t,rough=(l,i,t)=>{let h=l.o?.bump?l.o.bump(sAt(l,i,t)):0;const a=up.get(l.n[i-1]),b=up.get(l.n[i]);if(a||b){const w=Math.hypot(l.g[i].x-l.g[i-1].x,l.g[i].y-l.g[i-1].y)*mk,p=pt(l,i,t),g=l.o?l.o.base(sAt(l,i,t),...p):gh(...p),v=(d,e)=>{h=Math.max(h,Math.min(d.need*(1-ss(0,fade(d.need),e)),d.z+e*.03-g))};for(const[d,e]of a||[])v(d,e+w*t);for(const[d,e]of b||[])v(d,e+w*(1-t))}return h},baseAt=(l,i,t)=>{const p=pt(l,i,t);return(l.o?l.o.base(sAt(l,i,t),...p):gh(...p))+rough(l,i,t)}
  const same=(p,q)=>Math.abs(p.x-q.x)<1.6&&Math.abs(p.y-q.y)<1.6
  for(const l of Nr){if(!l.br||!inBox(l)||l.o.len<14)continue;for(const h of Nr){if(h===l||h.x1<l.x0||h.x0>l.x1||h.y1<l.y0||h.y0>l.y1||h.br&&(h.o.len<14||h.k<l.k&&inBox(h)))continue
      for(let j=1;j<l.g.length;j++){const m=l.g[j-1],e=l.g[j],vx=e.x-m.x,vy=e.y-m.y,ax=Math.min(m.x,e.x),bx=Math.max(m.x,e.x),ay=Math.min(m.y,e.y),by=Math.max(m.y,e.y);for(let i=1;i<h.g.length;i++){const p=h.g[i-1],q=h.g[i];if(p.x<ax&&q.x<ax||p.x>bx&&q.x>bx||p.y<ay&&q.y<ay||p.y>by&&q.y>by)continue;const ux=q.x-p.x,uy=q.y-p.y,D=vx*uy-vy*ux;if(Math.abs(D)<.26*Math.hypot(vx,vy)*Math.hypot(ux,uy)||!D)continue
            const t=((p.x-m.x)*uy-(p.y-m.y)*ux)/D,u=((p.x-m.x)*vy-(p.y-m.y)*vx)/D;if(t<0||t>1||u<0||u>1||same(p,m)||same(p,e)||same(q,m)||same(q,e))continue
            const X=m.x+vx*t,Y=m.y+vy*t;if(X<LO||Y<LO||X>HI||Y>HI)continue;let hi=[l,j,t],lo=[h,i,u];const s=sAt(l,j,t);if(!h.br&&(s<3||s>l.o.len-3))continue
            if(h.br){const dl=l.layer&&h.layer?l.layer-h.layer:0,dh=baseAt(l,j,t)-baseAt(h,i,u);if(dl<0||!dl&&(dh<-.5||dh<=.5&&(l.o.len<h.o.len-.5||Math.abs(l.o.len-h.o.len)<=.5&&l.x0+l.y0<h.x0+h.y0)))[hi,lo]=[lo,hi]}
            // A quay, a lane or a path that passes right at the shore end of a long bridge: the heights do not know that it lies lower there. Full room would lift
            // the whole bridge head with all its streets. So it gets just enough for a car, and where both are nearly level they simply cross
            let room=ROOM(lo[0].c)+(lo[0].br?.6:0);const sm=/^(service|minor|track|path)$/.test(lo[0].c),E0=sm?40:25;if(!lo[0].br&&hi[0]===l&&l.o.len>(sm?60:100)&&(sm||lo[0].c!=='rail'&&l.c!=='rail')&&(s<E0&&land.has(l.o.a)||l.o.len-s<E0&&land.has(l.o.b))){room=Math.min(room,2.8);const gap=baseAt(...hi)-baseAt(...lo),e=Math.min(land.has(l.o.a)?s:1e9,land.has(l.o.b)?l.o.len-s:1e9);if(gap<1.2||gap<room-.05*e)continue}
            dem.push({hi,lo,hw:lo[0].w+1.5,room,need:0})}}}}
  // decks above each other: the same way, one inside the outline of the other, and the map puts them on different layers
  const lay=l=>l.layer||(l.br?1:0);for(const l of Nr){if(!l.br||l.o.len<40)continue;for(const h of Nr){if(h===l||h.c==='path'||lay(h)>=lay(l)||h.br&&h.o.len<40||h.x1<l.x0-30||h.x0>l.x1+30||h.y1<l.y0-30||h.y0>l.y1+30)continue
      const side=Math.max(l.w,h.w)*.75/mk;for(let j=1;j<l.g.length;j++){const m=l.g[j-1],e=l.g[j],w=Math.hypot(e.x-m.x,e.y-m.y),n=Math.max(1,Math.ceil(w*mk/30));if(w<.5)continue;for(let k=0;k<n;k++){const t=(k+.5)/n,X=m.x+(e.x-m.x)*t,Y=m.y+(e.y-m.y)*t;if(X<LO||Y<LO||X>HI||Y>HI)continue;const s=sAt(l,j,t);if(!h.br&&(s<25||s>l.o.len-25))continue
            let b=null,md=side;for(let i=1;i<h.g.length;i++){const p=h.g[i-1],q=h.g[i];if(Math.min(p.x,q.x)>X+md||Math.max(p.x,q.x)<X-md||Math.min(p.y,q.y)>Y+md||Math.max(p.y,q.y)<Y-md)continue;const[d,u]=near(p,q,X,Y),v=Math.hypot(q.x-p.x,q.y-p.y);if(d<md&&v>.01&&Math.abs((e.x-m.x)*(q.y-p.y)-(e.y-m.y)*(q.x-p.x))<.26*w*v){md=d;b=[h,i,u]}}
            if(b)dem.push({hi:[l,j,t],lo:b,hw:16,room:ROOM(h.c)+(h.br?.6:0),need:0,st:1})}}}}
  const bumps=[];for(const o of B)for(const[i,v]of o.end||[])if(v>.2){let q=null;for(const[l]of o.parts)for(const e of ends(l))if(e[0]===i)q=e[1];bumps.push({o,i,need:v,z:o.base(i===o.a?0:o.len,q.x,q.y)+v})}
  if(dem.length||bumps.length){const E=new Map(),link=(i,j,w)=>{let e=E.get(i);if(!e)E.set(i,e=[]);e.push([j,w])};for(const l of Nr)if(l.c!=='path')for(let i=1;i<l.n.length;i++){const w=Math.hypot(l.g[i].x-l.g[i-1].x,l.g[i].y-l.g[i-1].y)*mk;link(l.n[i-1],l.n[i],w);link(l.n[i],l.n[i-1],w)}
    // a bridge that joins in the middle belongs to the piece it lies on
    for(const C of comps)for(const[i,j]of C.join){if(!j)continue;const[l,k]=j;let q=null;for(const m of touch.get(i)||[])for(const e of ends(m))if(e[0]===i)q=e[1];if(!q)continue;const t=near(l.g[k-1],l.g[k],q.x,q.y)[1],w=Math.hypot(l.g[k].x-l.g[k-1].x,l.g[k].y-l.g[k-1].y)*mk;link(i,l.n[k-1],w*t);link(l.n[k-1],i,w*t);link(i,l.n[k],w*(1-t));link(l.n[k],i,w*(1-t))}
    const flood=(D,Q,max)=>{while(Q.length){Q.sort((a,b)=>b[0]-a[0]);const[e,n]=Q.pop();if(e>D.get(n))continue;for(const[m,v]of E.get(n)||[]){const f=e+v;if(f<max&&f<(D.get(m)??1e9)){D.set(m,f);Q.push([f,m])}}}return D}
    for(const d of bumps)for(const[n,e]of flood(new Map([[d.i,0]]),[[0,d.i]],fade(d.need))){let a=up.get(n);if(!a)up.set(n,a=[]);a.push([d,e])}
    dem.forEach((d,k)=>{const[l,i,t]=d.hi,w=Math.hypot(l.g[i].x-l.g[i-1].x,l.g[i].y-l.g[i-1].y)*mk,max=REACH+d.hw,D=new Map(),Q=[];for(const[n,e]of[[l.n[i-1],w*t],[l.n[i],w*(1-t)]])if(e<max&&e<(D.get(n)??1e9)){D.set(n,e);Q.push([e,n])}flood(D,Q,max)
      // two roads that meet a little further on are not above each other
      if(d.st){if(D.has(d.lo[0].n[d.lo[1]-1])||D.has(d.lo[0].n[d.lo[1]])){d.off=1;return}l.o.st=1}
      for(const[n,e]of D){let a=at.get(n);if(!a)at.set(n,a=[]);a.push([k,e])}((l.dm??=new Map()).get(i)||l.dm.set(i,[]).get(i)).push([k,t])})}
  const field=(l,i,t)=>{if(!dem.length)return 0;const w=Math.hypot(l.g[i].x-l.g[i-1].x,l.g[i].y-l.g[i-1].y)*mk;let h=0;const v=(k,e)=>{const d=dem[k];if(d.need>0)h=Math.max(h,d.need*(1-ss(0,fade(d.need),Math.max(0,e-d.hw))))};for(const[k,e]of at.get(l.n[i-1])||[])v(k,e+w*t);for(const[k,e]of at.get(l.n[i])||[])v(k,e+w*(1-t));for(const[k,q]of l.dm?.get(i)||[])v(k,Math.abs(q-t)*w);return h}
  for(let p=0;p<6;p++){let mv=0;for(const d of dem){if(d.off)continue;const m=baseAt(...d.lo)+field(...d.lo)+d.room-baseAt(...d.hi)-field(...d.hi);if(m>.02){d.need=Math.min(24,d.need+m);mv=1}}if(!mv)break}
  // quick search by place
  const cell=new Map(),put=(l,i)=>{const a=l.g[i-1],b=l.g[i],m=Math.max(4,(l.w+3)/mk);for(let u=Math.floor((Math.min(a.x,b.x)-m)/CELL);u<=Math.floor((Math.max(a.x,b.x)+m)/CELL);u++)for(let v=Math.floor((Math.min(a.y,b.y)-m)/CELL);v<=Math.floor((Math.max(a.y,b.y)+m)/CELL);v++){const k=u*100003+v;let e=cell.get(k);if(!e)cell.set(k,e=[]);e.push([l,i])}};let any=false
  for(const l of Nr){if(l.x1<-200||l.x0>U+200||l.y1<-200||l.y0>U+200)continue;if(l.br){if(l.o.len>=14)for(let i=1;i<l.g.length;i++)put(l,i)}else if(l.c!=='path')for(let i=1;i<l.g.length;i++){put(l,i);if(at.has(l.n[i-1])||at.has(l.n[i])||up.has(l.n[i-1])||up.has(l.n[i]))any=true}}
  const find=(c,br,x,y)=>{let b=null,m=4;for(const[l,i]of cell.get(Math.floor(x/CELL)*100003+Math.floor(y/CELL))||[]){if(l.br!==br||l.c!==c)continue;const[d,t]=near(l.g[i-1],l.g[i],x,y);if(d<m-.001){m=d;b=[l,i,t]}}return b}
  // the pieces of our own square that belong to a line. Never by place alone: where two bridges cross, both are there
  const mine=BR.filter(l=>l.t==='0,0'&&l.o),memo=new Map(),of=(f,g)=>{if(!isBr(f))return null;if(memo.has(g))return memo.get(g);let r=[];for(const p of clip(g)){const a=p[0],b=p[p.length-1],eq=(q,e)=>Math.abs(q.x-e.x)<.3&&Math.abs(q.y-e.y)<.3;let l=mine.find(l=>l.c===f.p.class&&l.g.length===p.length&&eq(l.g[0],a)&&eq(l.g[l.g.length-1],b));if(!l){const k=p.length>>1,e=find(f.p.class,true,(p[k-1].x+p[k].x)/2,(p[k-1].y+p[k].y)/2);l=e&&e[0]}if(l&&l.o.len>=14){let s=0,b=0,m=1e9;for(let i=1;i<g.length;i++){const[d,t]=near(g[i-1],g[i],a.x,a.y),w=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y);if(d<m-.01){m=d;b=s+w*t}s+=w}const c=[0];for(let i=1;i<l.g.length;i++)c.push(c[i-1]+Math.hypot(l.g[i].x-l.g[i-1].x,l.g[i].y-l.g[i-1].y));r.push([l,b,c])}}if(!r.length)r=null;memo.set(g,r);return r}
  // two roadways side by side on the same level are one bridge: both take the higher of the two heights, except right at their own ends, where the street begins
  const mates=new Map(),mate=l=>{let a=mates.get(l);if(!a){const u=[l.g[l.g.length-1].x-l.g[0].x,l.g[l.g.length-1].y-l.g[0].y],U0=Math.hypot(...u)||1;a=l.br&&l.o&&!l.o.C.mega&&l.o.len>=30&&l.c!=='path'?Nr.filter(m=>{if(m===l||!m.br||!m.o||m.o===l.o||m.o.C.mega||m.o.len<30||m.c==='path'||m.layer!==l.layer||(m.c==='rail')!==(l.c==='rail'))return false;const R=(l.w+m.w+12)/mk;if(m.x1<l.x0-R||m.x0>l.x1+R||m.y1<l.y0-R||m.y0>l.y1+R)return false;const v=[m.g[m.g.length-1].x-m.g[0].x,m.g[m.g.length-1].y-m.g[0].y];return Math.abs(u[0]*v[1]-u[1]*v[0])<.12*U0*(Math.hypot(...v)||1)}):[];mates.set(l,a)}return a}
  const deck=(l,i,t)=>{let h=baseAt(l,i,t)+field(l,i,t);const o=l.o;if(l.br&&o){const M=mate(l);if(M.length){const s=sAt(l,i,t),k0=ss(0,16,Math.min(s,o.len-s)),[x,y]=pt(l,i,t);let b=0;if(k0>0)for(const m of M)for(let q=1;q<m.g.length;q++){const[d,u]=near(m.g[q-1],m.g[q],x,y);if(d*mk>l.w+m.w+12||u<=0&&q===1&&d*mk>m.w+l.w+14)continue;const z=sAt(m,q,u),k=ss(0,16,Math.min(z,m.o.len-z))*k0;if(k>0)b=Math.max(b,Math.min(6,baseAt(m,q,u)+field(m,q,u)-h)*k)}h+=b}}if(!MK.length||!l.br||!o)return h;const s=sAt(l,i,t),e=o.len-s,[x,y]=pt(l,i,t);if(o.fx){h+=o.fx[0]*(1-ss(0,80,s))+o.fx[1]*(1-ss(0,80,e))}
    const f=onMark(x,y);if(!f)return h;const a=l.g[i-1],b=l.g[i],v=Math.hypot(b.x-a.x,b.y-a.y)||1;if(Math.abs((b.x-a.x)*f[2].ux+(b.y-a.y)*f[2].uy)/v<.7)return h
    // where it meets the street on land it has the height of the land
    const at0=q=>land.has(q)&&!inner.has(q),k=f[1]*(at0(o.a)?ss(0,Math.min(40,o.len/3),s):1)*(at0(o.b)?ss(0,Math.min(40,o.len/3),e):1);return h+(f[0]-h)*k}
  return{any,bridges:B.length,comps,dem,mk:MK.map(m=>({i:m.i,F:Array.from(m.F),low:m.low})),
    has:(f,g)=>!!of(f,g),
    // is there another deck right below?
    slim:(f,g)=>!!of(f,g)?.some(r=>r[0].o.st),
    // height of the deck at a point of the line, or null where this square has nothing to draw
    // s: metres from the start of the line, so a spiral that crosses itself keeps its levels apart
    top(f,g){const r=of(f,g);if(!r)return null;return(x,y,s)=>{let b=null,m=1e9;for(const[l,s0,c]of r)for(let i=1;i<l.g.length;i++){let[d,t]=near(l.g[i-1],l.g[i],x,y);if(s!==undefined)d+=Math.abs(s0+c[i-1]+(c[i]-c[i-1])*t-s/mk)*.05;if(d<m-1e-6){m=d;b=[l,i,t]}}
        // a little outside of the square: go on along the same bridge
        if(m>3)for(const o of new Set(r.map(l=>l[0].o)))for(const[l]of o.parts)if(x>l.x0-40&&x<l.x1+40&&y>l.y0-40&&y<l.y1+40)for(let i=1;i<l.g.length;i++){const[d,t]=near(l.g[i-1],l.g[i],x,y);if(d<m-2){m=d;b=[l,i,t]}}return deck(...b)}},
    why(f,g,x,y){const r=of(f,g);let b=null,m=1e9;for(const[l]of r)for(let i=1;i<l.g.length;i++){const[d,t]=near(l.g[i-1],l.g[i],x,y);if(d<m){m=d;b=[l,i,t]}}const[l,i,t]=b;return'base '+l.o.base(sAt(l,i,t),x,y).toFixed(1)+' rough '+rough(l,i,t).toFixed(1)+' field '+field(l,i,t).toFixed(1)+' s '+sAt(l,i,t).toFixed(0)+'/'+l.o.len.toFixed(0)+(l.o.C.mega?' mega':'')+(land.has(l.o.a)?' La':'')+(land.has(l.o.b)?' Lb':'')},
    // how much a road on the ground is lifted at one of its points
    lift(f,x,y){if(!any||f.p.class==='path')return 0;const e=find(f.p.class,false,x,y);return e?field(...e)+rough(...e):0},
    // how far the bank of a ramp may reach, in metres from the middle of the road, on the left (-1) and the right (1): up to the next road that it would cover.
    // h: height of the ramp, w: half its width, tilt: metres outwards for each metre down. A road as high as the slope there (a fork, a roundabout on the same ramp) is no limit
    beside(f,x,y,dx,dy,h,w,tilt){const o=[99,99],e=find(f.p.class,false,x,y),me=e&&e[0],reach=w+20,R=reach/mk;for(let u=Math.floor((x-R)/CELL);u<=Math.floor((x+R)/CELL);u++)for(let v=Math.floor((y-R)/CELL);v<=Math.floor((y+R)/CELL);v++)for(const[l,i]of cell.get(u*100003+v)||[]){if(l===me)continue;const a=l.g[i-1],b=l.g[i],t=near(a,b,x,y)[1],px=(a.x+(b.x-a.x)*t-x)*mk,py=(a.y+(b.y-a.y)*t-y)*mk,al=px*dx+py*dy,si=-px*dy+py*dx,q=Math.abs(si),far=q-l.w
        // a road that goes on from this one lies ahead, not beside. High bridges above do not matter
        if(Math.abs(al)>5||q<1||l.c==='rail'&&f.p.class!=='rail'&&q<wide(f)*.5||far>reach)continue;const z=deck(l,i,t);if(l.br&&z>h+3||h-Math.max(0,far-w)/tilt<=z+.3)continue;const k=si>0?1:0;o[k]=Math.min(o[k],Math.max(.3,far-.4))}return o},
    // where pillars stand: [x, y, direction, top, ground, half width]. Evenly spread over the whole bridge, so every square has its own share.
    // A pillar steps aside for a road, a track or a lower bridge below
    piers(){const out=[],spot=(o,s)=>{for(const[l]of o.parts){const lo=Math.min(l.at[0],l.at[l.at.length-1]),hi=Math.max(l.at[0],l.at[l.at.length-1]);if(s<lo||s>hi)continue;for(let i=1;i<l.g.length;i++){const a=l.at[i-1],b=l.at[i];if((s-a)*(s-b)>0||a===b)continue;return[l,i,(s-a)/(b-a)]}}return null}
      const free=(o,x,y,h)=>!(cell.get(Math.floor(x/CELL)*100003+Math.floor(y/CELL))||[]).some(([l,i])=>{if(l.o===o)return false;const[d,t]=near(l.g[i-1],l.g[i],x,y);return d*mk<l.w+1.6&&(!l.br||deck(l,i,t)<h-2)})
      for(const o of B){if(o.len<30)continue;const n=Math.max(1,Math.round(o.len/(o.len>1000?115:o.len>300?62:36)));for(let k=0;k<n;k++)for(const e of[0,6,-6,12,-12,17,-17]){const s=o.len*(k+.5)/n+e;if(s<6||s>o.len-6)continue;const r=spot(o,s);if(!r)continue;const[l,i]=r,p=pt(...r);if(p[0]<-90||p[1]<-90||p[0]>U+90||p[1]>U+90)break;const h=deck(...r);if(!free(o,...p,h)){
            // a deck right below: two posts, one on each side
            if(o.st&&e===0){const a=l.g[i-1],b=l.g[i],v=Math.hypot(b.x-a.x,b.y-a.y)||1,z=(l.w+.2)/mk;for(const k of[-1,1]){const X=p[0]-(b.y-a.y)/v*z*k,Y=p[1]+(b.x-a.x)/v*z*k;if(X>=0&&Y>=0&&X<U&&Y<U&&free(o,X,Y,h))out.push([X,Y,Math.atan2(b.y-a.y,b.x-a.x),h,gh(X,Y),1])}}
            continue}if(p[0]>=0&&p[1]>=0&&p[0]<U&&p[1]<U)out.push([p[0],p[1],Math.atan2(l.g[i].y-l.g[i-1].y,l.g[i].x-l.g[i-1].x),h,gh(...p),l.w]);break}}
      return out}}}
