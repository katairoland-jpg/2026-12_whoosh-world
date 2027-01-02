import {clip} from './spans.js'
// Road tunnels, for any tunnel on the globe. One plain standard form: a level roadway, upright walls, a flat ceiling with slanted corners, lamps.
// The map only says "this road is a tunnel". How high it lies has to be found, and every map square has to find the same answer by itself:
// 1. it follows each of its tunnels from square to square until the real ends, where a road on the ground or a bridge goes on
// 2. the roadway runs from end to end in one line, and goes deeper where there is not enough land above it (flat towns, rivers, the sea)
// 3. where an end has to lie lower than the land, the road outside goes down to it in an open cutting. The cutting follows the roads, so side streets go along
// 4. right behind a bridge there is no room for a cutting: the end keeps the height of the bridge
// The land is not bent for this. main.js leaves out the pieces of ground inside a tunnel or a cutting (holes)
// SLOPE: how steep a cutting is, REACH: how far it may go, MANY: squares we follow a tunnel, HIGH: room inside, CLR: from the roadway to the land above
export const SLOPE=.09,REACH=200,MANY=60,HIGH=5.6,SIDE=1
const CLR=7.4,STEP=12,U=4096,ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},soft=d=>d<-1.2?0:d>1.2?d:(d+1.2)**2/4.8
// a way through a house or under a roof is no tunnel: a short piece (larger roads: under 30 m, and not on the border of a square, where it may be longer) that the map does not put on a lower layer. It stays on the ground
export const passage=(f,mk)=>{if(f.p.brunnel!=='tunnel'||+f.p.layer<0)return false;const lane=/^(service|minor|track)$/.test(f.p.class);return f.g.every(g=>{if(!lane&&g.some(q=>q.x<=1||q.y<=1||q.x>=U-1||q.y>=U-1))return false;let l=0;for(let i=1;i<g.length;i++)l+=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y);return l*mk<(lane?60:30)})}
const NONE={any:false,tubes:[],cuts:[],sink:()=>0,sinkAt:()=>0}
class Heap{constructor(){this.a=[]}get size(){return this.a.length}
  push(k,v){const a=this.a;let i=a.length;a.push([k,v]);while(i){const p=i-1>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}}
  pop(){const a=this.a,t=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[i][0]<=a[c][0])break;[a[c],a[i]]=[a[i],a[c]];i=c}}return t}}
// shortest ways: from some points, along E, up to max. stop(n): a point the way does not go through
const flood=(E,from,max,stop)=>{const D=new Map(),by=new Map(),H=new Heap();for(const[n,e,o]of from)if(e<(D.get(n)??1e9)){D.set(n,e);by.set(n,o??n);H.push(e,n)}
  while(H.size){const[e,n]=H.pop();if(e>D.get(n)||e&&stop?.(n))continue;for(const[m,w]of E.get(n)||[]){const f=e+w;if(f<=max&&f<(D.get(m)??1e9)){D.set(m,f);by.set(m,by.get(n));H.push(f,m)}}}return{D,by}}
// load(dx, dy): the roads of the square dx, dy steps away. height(dx, dy): its heights, asked with the coordinates of this square.
// bridges(dx, dy): the plan of the bridges of that square (spans.js). mk: metres in one unit, wide(f): width of a road, drive(f): can a car use it
export async function planTunnels({load,height,bridges,mk,wide,drive}){
  const tiles=new Map(),L=[],K=(a,b)=>a+','+b,X=[],Y=[],LA=new Map(),TA=new Map(),hasBr=new Set(),nearBridge=new Map(),seam=new Map(),ids=new Map(),R=(REACH+60)/mk
  const take=async(dx,dy)=>{const k=K(dx,dy);if(tiles.has(k))return;tiles.set(k,null);let fs=null;try{fs=await load(dx,dy)}catch(e){}tiles.set(k,{ok:!!fs,fs:fs||[],dx,dy})}
  const ring=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];await Promise.all(ring.map(a=>take(...a)))
  const isT=f=>f.t===2&&f.p.brunnel==='tunnel'&&drive(f)&&!passage(f,mk)
  if(![...tiles.values()].some(t=>t.fs.some(f=>isT(f)&&f.g.some(g=>g.some(q=>{const x=q.x+t.dx*U,y=q.y+t.dy*U;return x>-R&&y>-R&&x<U+R&&y<U+R}))||isT(f)&&!t.dx&&!t.dy)))return NONE
  const link=(E,a,b,w)=>{if(a===b)return;for(const[i,j]of[[a,b],[b,a]]){let e=E.get(i);if(!e)E.set(i,e=[]);e.push([j,w])}},node=(x,y)=>{X.push(x);Y.push(y);return X.length-1}
  const onEdge=q=>Math.abs(q.x/U-Math.round(q.x/U))*U<.02||Math.abs(q.y/U-Math.round(q.y/U))*U<.02
  // roads on the ground get a point every 9 m, the same ones roads() in worker.js takes, so the floor of a cutting never looks through the roadway
  const enter=t=>{if(t.in)return;t.in=1;const ls=[],ends=new Map();for(const f of t.fs){if(f.t!==2||!drive(f))continue;const k=isT(f)?1:f.p.brunnel==='bridge'&&f.L>0?2:0;for(const g0 of f.g)for(const p of clip(g0)){const g=[];p.forEach((q,i)=>{const a={x:q.x+t.dx*U,y:q.y+t.dy*U},b=g[g.length-1];if(b){const w=Math.hypot(a.x-b.x,a.y-b.y)*mk;if(w<.01&&i<p.length-1)return;const n=Math.ceil(w/(k?STEP:9));for(let j=1;j<n;j++)g.push({x:b.x+(a.x-b.x)*j/n,y:b.y+(a.y-b.y)*j/n,mid:1})}g.push(a)});if(g.length>1)ls.push({k,f,g0,c:f.p.class,g,t,w:wide(f)*.55,layer:+f.p.layer||0})}}
    // points on the border of two squares are rounded on both sides, so the closest ones are paired
    for(const l of ls)for(const q of[l.g[0],l.g[l.g.length-1]])if(onEdge(q)){const k=l.c+q.x.toFixed(2)+','+q.y.toFixed(2);if(!ends.has(k))ends.set(k,{x:q.x,y:q.y,c:l.c,i:-1})}
    const P=[],cell=q=>[Math.floor(q.x/16),Math.floor(q.y/16)];for(const e of ends.values()){const[u,v]=cell(e);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const o of seam.get(K(u+a,v+b))||[])if(o.c===e.c&&!o.m){const d=Math.hypot(o.x-e.x,o.y-e.y);if(d<8)P.push([d,e,o])}}
    P.sort((a,b)=>a[0]-b[0]);for(const[,e,o]of P)if(e.i<0&&!o.m){e.i=o.i;o.m=e.m=1}for(const e of ends.values()){if(e.i<0)e.i=node(e.x,e.y);const k=K(...cell(e));seam.has(k)?seam.get(k).push(e):seam.set(k,[e])}
    for(const l of ls){l.n=l.g.map((q,i)=>{if(q.mid)return node(q.x,q.y);if((!i||i===l.g.length-1)&&onEdge(q)){const e=ends.get(l.c+q.x.toFixed(2)+','+q.y.toFixed(2));if(e)return e.i}const k=K(Math.round(q.x*2),Math.round(q.y*2));let n=ids.get(k);if(n===undefined)ids.set(k,n=node(q.x,q.y));return n})
      l.s=[0];l.x0=l.y0=1e9;l.x1=l.y1=-1e9;l.g.forEach((q,i)=>{if(i){const w=Math.hypot(q.x-l.g[i-1].x,q.y-l.g[i-1].y)*mk;l.s.push(l.s[i-1]+w);if(l.k<2)link(l.k?TA:LA,l.n[i-1],l.n[i],w)}l.x0=Math.min(l.x0,q.x);l.x1=Math.max(l.x1,q.x);l.y0=Math.min(l.y0,q.y);l.y1=Math.max(l.y1,q.y)})
      if(l.k===2){hasBr.add(l.n[0]);hasBr.add(l.n[l.n.length-1])}L.push(l)}
    // an end that meets nothing may only miss it by a little: the map joins lines without always keeping the point on the other one
    for(const l of ls)if(l.k===1)for(const i of[l.n[0],l.n[l.n.length-1]]){if(TA.get(i).length>1||LA.has(i)||hasBr.has(i)||onEdge({x:X[i],y:Y[i]}))continue;let b=null,m=10/mk;for(const o of ls){if(o===l)continue;const lim=o.k===1?1.5/mk:m;if(X[i]<o.x0-m||X[i]>o.x1+m||Y[i]<o.y0-m||Y[i]>o.y1+m)continue;for(let j=0;j<o.n.length;j++){const d=Math.hypot(o.g[j].x-X[i],o.g[j].y-Y[i]);let e=d;if(j){const A=o.g[j-1],ex=o.g[j].x-A.x,ey=o.g[j].y-A.y,t=Math.max(0,Math.min(1,((X[i]-A.x)*ex+(Y[i]-A.y)*ey)/(ex*ex+ey*ey||1)));e=Math.hypot(A.x+ex*t-X[i],A.y+ey*t-Y[i])}if(e<Math.min(m,lim)){m=e;b=[o,j,d]}}}
        if(b){const[o,j,d]=b,n=o.n[j];if(n===i)continue;if(o.k===2){hasBr.add(i);nearBridge.set(i,o)}else link(o.k?TA:LA,i,n,d*mk)}}}
  for(const a of ring)enter(tiles.get(K(...a)))
  // 1. follow the tunnels to their ends. Around an end all roads have to be known as far as a cutting may reach
  const inBox=l=>l.x1>-R&&l.x0<U+R&&l.y1>-R&&l.y0<U+R,isP=n=>TA.has(n)&&(LA.has(n)||hasBr.has(n));let comps=[]
  for(let round=0;round<MANY+4;round++){comps=[];const seen=new Map(),want=new Set(),ask=(a,b)=>{const k=K(a,b);if(!tiles.has(k))want.add(k)}
    for(const l of L){if(l.k!==1||!inBox(l)||seen.has(l.n[0]))continue;const C={n:[],t:new Set(),w:new Set()},Q=[l.n[0]];seen.set(l.n[0],C);while(Q.length){const n=Q.pop();C.n.push(n);const u=Math.floor(X[n]/U),v=Math.floor(Y[n]/U);C.t.add(K(u,v));for(const[m]of TA.get(n))if(!seen.has(m)){seen.set(m,C);Q.push(m)}
          if(isP(n)){for(const a of[-1,0,1])for(const b of[-1,0,1]){const p=Math.floor((X[n]+a*R)/U),q=Math.floor((Y[n]+b*R)/U);if(!tiles.has(K(p,q)))C.w.add(K(p,q))}}
          else if(TA.get(n).length<2&&onEdge({x:X[n],y:Y[n]}))for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const k=K(Math.floor((X[n]+a)/U),Math.floor((Y[n]+b)/U));if(!tiles.has(k))C.w.add(k)}}
      C.mega=C.t.size>MANY;comps.push(C);if(!C.mega)for(const k of C.w)want.add(k)}
    if(!want.size)break;const w=[...want].map(k=>k.split(',').map(Number));await Promise.all(w.map(a=>take(...a)));for(const a of w)enter(tiles.get(K(...a)))}
  const HT=new Map();{const need=new Set(ring.map(a=>K(...a)));for(const C of comps)for(const n of C.n)need.add(K(Math.floor(X[n]/U),Math.floor(Y[n]/U)));await Promise.all([...need].map(async k=>{try{const h=await height(...k.split(',').map(Number));if(h)HT.set(k,h)}catch(e){}}))}
  const gh=(x,y)=>(HT.get(K(Math.floor(x/U),Math.floor(y/U)))||HT.get('0,0')||(()=>0))(x,y),G=new Map(),g=n=>{let h=G.get(n);if(h===undefined)G.set(n,h=gh(X[n],Y[n]));return h}
  // the height a bridge or its ramp has at an end of a tunnel
  const BP=new Map(),plan=(u,v)=>{const k=K(u,v);if(!BP.has(k))BP.set(k,bridges(u,v).catch(()=>null));return BP.get(k)}
  const byEnd=new Map();for(const l of L)if(l.k!==1)for(const n of l.k?[l.n[0],l.n[l.n.length-1]]:l.n){const a=byEnd.get(n);a?a.push(l):byEnd.set(n,[l])}
  const raised=async(n,l)=>{const P=await plan(l.t.dx,l.t.dy);if(!P)return 0;const x=X[n]-l.t.dx*U,y=Y[n]-l.t.dy*U;if(l.k===2){
    // Retain the actual source line even for a clipped or slightly offset portal.
    const top=P.top(l.f,l.g0)
    return top?top(x,y)-g(n):0
  }return P.lift(l.f,x,y)}
  // 2. the height line of each tunnel
  const Z=new Map(),DT=new Map(),PT=new Map() // Z: height of the roadway, DT: metres to the next end, PT: what an end does to the roads outside
  for(const C of comps){C.p=C.n.filter(isP).sort((a,b)=>X[a]-X[b]||Y[a]-Y[b])
    await Promise.all(C.p.map(async n=>{const br=hasBr.has(n),out=flood(LA,[[n,0]],REACH,m=>m!==n&&(hasBr.has(m)||isP(m))),bar=[...out.D].filter(([m])=>m!==n&&(hasBr.has(m)||isP(m))).map(([m])=>[m,0]),room=br?0:bar.reduce((m,[q])=>Math.min(m,out.D.get(q)),1e9)
      // how much the road is already raised here
      const ls=byEnd.get(n)||[],bl=ls.find(l=>l.k===2)||nearBridge.get(n),up=bl?await raised(n,bl):room<1e9&&ls.length?await raised(n,ls[0]):0
      // the height data rounds off the slope around the entrance, so the road would climb a bump right before it. It goes in level with the road outside
      let bump=0;if(!br&&up<.05)for(const[m,e]of out.D)if(e<=60)bump=Math.max(bump,g(n)-g(m)-.06*e);let cap=Math.min(40,.12*room);bump=Math.min(bump,10,cap);
      // The ground can climb much faster than the road between a bridge
      // and a tunnel. Work backwards from low points along the road graph.
      // Keep other portals, decks and the edge of the survey fixed.
      let grade
      if(!br&&up<.05&&bar.some(([m])=>hasBr.has(m))&&ls.some(l=>l.c==='motorway'||l.c==='trunk')){
        const slope=.12,from=[],edge=[],links=new Map()
        for(const m of out.D.keys()){
          // A seed's cost is its elevation expressed in metres of travel.
          // The cheapest path gives the highest profile below the terrain
          // that still respects the design grade from every lower point.
          from.push([m,g(m)/slope])
          links.set(m,(LA.get(m)||[]).filter(([v])=>out.D.has(v)))
          if(m!==n&&(isP(m)||(LA.get(m)||[]).some(([v])=>!out.D.has(v))))edge.push([m,0])
        }
        const low=flood(links,from,Infinity).D
        for(const [m] of bar)if(hasBr.has(m)&&g(m)-low.get(m)*slope>.03)edge.push([m,0])
        const limit=flood(links,edge,Infinity).D
        // Fade the excavation before any unsurveyed side road (1:4 batter).
        const drop=m=>Math.max(0,Math.min(40,g(m)-low.get(m)*slope,.25*(limit.get(m)??Infinity)))
        if(drop(n)>bump+.15){
          grade=new Map()
          for(const m of out.D.keys())grade.set(m,drop(m))
          bump=grade.get(n)
          cap=bump
        }
      }
      PT.set(n,{n,D:out.D,bar,up,cap,bump,grade,z:g(n)+up-bump})}))
    const near=flood(TA,C.p.map(n=>[n,0]),1e9);for(const[n,e]of near.D)DT.set(n,e)
    const base=new Map();if(C.mega){for(const n of C.n){const e=DT.get(n)??1e9,p=PT.get(near.by.get(n));base.set(n,g(n)-(p?Math.min(9.5,Math.max(0,g(p.n)-p.z)+SLOPE*e):9.5))}for(const n of C.p)base.set(n,PT.get(n).z)}
    else{ // lines between the ends and the forks. A fork gets the balance of the lines that meet there
      const key=new Set(C.n.filter(n=>isP(n)||TA.get(n).length!==2));if(!key.size)key.add(C.n[0]);const ch=[],done=new Set();for(const a of key)for(const[b,w]of TA.get(a)){if(done.has(K(a,b)))continue;const l=[a],s=[0];let p=a,q=b,e=w;for(;;){l.push(q);s.push(s[s.length-1]+e);done.add(K(p,q));done.add(K(q,p));if(key.has(q))break;const nx=TA.get(q).find(([m])=>m!==p);if(!nx)break;p=q;[q,e]=nx}ch.push([l,s])}
      const fix=C.p.map(n=>PT.get(n).z),m=fix.length?fix.reduce((a,b)=>a+b,0)/fix.length:C.n.reduce((a,n)=>a+g(n),0)/C.n.length,at=new Map();for(const n of key)at.set(n,PT.get(n)?.z??m);const J=[...key].filter(n=>!PT.has(n)),of=new Map(J.map(n=>[n,[]]));for(const[l,s]of ch){const a=l[0],b=l[l.length-1],w=1/Math.max(1,s[s.length-1]);if(a===b)continue;of.get(a)?.push([b,w]);of.get(b)?.push([a,w])}
      for(let k=0;k<600;k++){let mv=0;for(const n of J){const a=of.get(n);if(!a.length)continue;let s=0,w=0;for(const[b,q]of a){s+=at.get(b)*q;w+=q}const v=s/w;mv=Math.max(mv,Math.abs(v-at.get(n)));at.set(n,v)}if(mv<.003)break}
      C.len=new Map();for(const[l,s]of ch){const T=s[s.length-1],a=at.get(l[0]),b=at.get(l[l.length-1])??a;l.forEach((n,i)=>{if(!key.has(n)||!base.has(n))base.set(n,a+(b-a)*s[i]/(T||1));C.len.set(n,T)})}}
    C.base=base}
  // where another road crosses above, or another tunnel lies between: more room
  const more=new Map();for(const C of comps){C.ns=new Set(C.n)}
  {const T1=L.filter(l=>l.k===1),near=(l,o)=>o.x1>=l.x0&&o.x0<=l.x1&&o.y1>=l.y0&&o.y0<=l.y1;for(const l of T1){if(!DT.has(l.n[0]))continue;for(const o of L){if(o===l||!near(l,o)||o.k===2||o.k===1&&o.layer<=l.layer)continue
        for(let i=1;i<l.g.length;i++){if(!o.k&&DT.get(l.n[i-1])>26&&DT.get(l.n[i])>26)continue;const a=l.g[i-1],b=l.g[i],vx=b.x-a.x,vy=b.y-a.y;for(let j=1;j<o.g.length;j++){const p=o.g[j-1],q=o.g[j],ux=q.x-p.x,uy=q.y-p.y,D=vx*uy-vy*ux;if(Math.abs(D)<1e-9)continue;const t=((p.x-a.x)*uy-(p.y-a.y)*ux)/D,u=((p.x-a.x)*vy-(p.y-a.y)*vx)/D;if(t<=.001||t>=.999||u<0||u>1)continue
            for(const n of[l.n[i-1],l.n[i]])if(!isP(n))more.set(n,Math.max(more.get(n)||0,o.k?HIGH+1.5:.01))}}}}}
  for(const C of comps){const E=new Map(),H=new Heap();for(const n of C.n){const e=DT.get(n)??1e9,x=more.get(n);if(isP(n)||!(x||e>=Math.min(22,.4*(C.len?.get(n)??1e9))))continue;const d=C.base.get(n)-(g(n)-CLR-(x||0));if(d>.05){E.set(n,d);H.push(-d,n)}}
    while(H.size){const[k,n]=H.pop();if(-k<E.get(n))continue;for(const[m,w]of TA.get(n)){const d=-k-SLOPE*w;if(d>.02&&d>(E.get(m)||0)){E.set(m,d);H.push(-d,m)}}}
    // an end can only go down as far as the roads outside have room for it
    const lim=flood(TA,C.p.map(n=>{const p=PT.get(n);return[n,Math.max(0,p.cap-p.bump)/.12]}),1e9).D;for(const[n,e]of lim)if((E.get(n)||0)>e*.12)E.set(n,e*.12)
    for(let k=0;k<4;k++){const F=new Map();for(const n of C.n){if(isP(n))continue;let s=2*(E.get(n)||0),w=2;for(const[m]of TA.get(n)){s+=E.get(m)||0;w++}F.set(n,s/w)}for(const[n,v]of F)E.set(n,v)}
    for(const n of C.n)Z.set(n,C.base.get(n)-(E.get(n)||0))
    for(const n of C.p){const p=PT.get(n),d=p.bump+(E.get(n)||0);p.zP=g(n)-d;p.on=!hasBr.has(n)&&d>.15&&p.cap>.05;p.z1=g(n)+p.up-(p.on?Math.min(soft(d),p.cap):0)}
    const by=flood(TA,C.p.map(n=>[n,0]),40);const add=[];for(const[n,e]of by.D){const p=PT.get(by.by.get(n)),T=Math.min(30,.5*(C.len?.get(n)??60));add.push([n,(p.z1-Z.get(p.n))*(1-ss(0,T,e))])}for(const[n,v]of add)Z.set(n,Z.get(n)+v)}
  // 3. how far the roads outside go down
  const SK=new Map();for(const p of PT.values()){if(!p.on)continue
    if(p.grade){
      for(const [n,v] of p.grade)if(v>(SK.get(n)||.03))SK.set(n,v)
      continue
    }
    const B=p.bar.length?flood(LA,p.bar,1e9).D:null;for(const[n,e]of p.D){const d=g(n)-(p.zP+SLOPE*e);let v=e?soft(d)*(1-ss(REACH*.6,REACH,e)):g(n)+p.up-p.z1;if(B)v=Math.min(v,.12*(B.get(n)??1e9));if(v>(SK.get(n)||.03))SK.set(n,v)}}
  // two roadways side by side share one height, except right at their ends
  const T0=L.filter(l=>l.k===1&&Z.has(l.n[0])&&l.x1>-400&&l.x0<U+400&&l.y1>-400&&l.y0<U+400),at=(l,i,t)=>{const a=Z.get(l.n[i-1]),b=Z.get(l.n[i]);return a+(b-a)*t}
  for(const l of T0){l.z=l.n.map(n=>Z.get(n));l.mate=T0.filter(o=>o!==l&&o.x1>l.x0-60&&o.x0<l.x1+60&&o.y1>l.y0-60&&o.y0<l.y1+60)}
  const near=(a,b,x,y)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return[Math.hypot(a.x+dx*t-x,a.y+dy*t-y)*mk,t]}
  for(const l of T0){l.z2=l.g.map((q,i)=>{const z=l.z[i],k0=ss(0,24,DT.get(l.n[i])??99);if(!k0||!l.mate.length)return z;const A=l.g[Math.max(0,i-1)],B=l.g[Math.min(l.g.length-1,i+1)],ux=B.x-A.x,uy=B.y-A.y,ul=Math.hypot(ux,uy)||1;let b=null,m=1e9;for(const o of l.mate){const W=l.w+o.w+2.5;if(q.x<o.x0-W/mk||q.x>o.x1+W/mk||q.y<o.y0-W/mk||q.y>o.y1+W/mk)continue;for(let j=1;j<o.g.length;j++){const[d,t]=near(o.g[j-1],o.g[j],q.x,q.y);if(d>=W||d>=m)continue;const vx=o.g[j].x-o.g[j-1].x,vy=o.g[j].y-o.g[j-1].y;if(Math.abs(vx*uy-vy*ux)>.25*ul*Math.hypot(vx,vy))continue;const zo=at(o,j,t),k=ss(0,24,(DT.get(o.n[j-1])??99)*(1-t)+(DT.get(o.n[j])??99)*t);if(Math.abs(zo-z)<(o.layer===l.layer?4:2.5)){m=d;b=(zo-z)/2*k*(1-ss(W-2,W,d))}}}return z+(b||0)*k0})}
  const ends=new Map(),dirs=(l,z)=>l.n.forEach((n,i)=>{if(i&&i<l.n.length-1)return;const o=i?i-1:1,x=l.g[i].x-l.g[o].x,y=l.g[i].y-l.g[o].y,k=Math.hypot(x,y)||1;let a=ends.get(n);if(!a)ends.set(n,a=[]);a.push([l,x/k,y/k])})
  const S0=L.filter(l=>!l.k&&l.x1>-60&&l.x0<U+60&&l.y1>-60&&l.y0<U+60&&l.n.some(n=>SK.has(n)));for(const l of[...T0,...S0])dirs(l)
  // the bridges' ramps have their own say about the height of a road on the ground
  const Pl=await plan(0,0),own=l=>l.t.dx===0&&l.t.dy===0
  const mk1=(l,z)=>({own:own(l),f:l.f,c:l.c,w:l.w,layer:l.layer,g:l.g,s:l.s,z,tip:[0,1].map(e=>{const n=l.n[e?l.n.length-1:0],a=ends.get(n).find(o=>o[0]===l),o=ends.get(n).filter(o=>o[0]!==l).sort((p,q)=>p[1]*a[1]+p[2]*a[2]-q[1]*a[1]-q[2]*a[2])[0];return o&&o[1]*a[1]+o[2]*a[2]<-.6?[a[1]-o[1],a[2]-o[2]]:null}),port:[0,1].map(e=>{const n=l.n[e?l.n.length-1:0];return isP(n)})})
  const tubes=T0.map(l=>mk1(l,l.z2)),cuts=S0.map(l=>{const d=l.n.map(n=>SK.get(n)||0),li=l.g.map((q,i)=>d[i]&&Pl?.any?Pl.lift(l.f,q.x,q.y):0);return{...mk1(l,l.n.map((n,i)=>g(n)+li[i]-d[i])),d:d.map((v,i)=>v-li[i])}})
  const cell=new Map();for(const l of S0)for(let i=1;i<l.g.length;i++){const a=l.g[i-1],b=l.g[i];for(let u=Math.floor((Math.min(a.x,b.x)-8)/128);u<=Math.floor((Math.max(a.x,b.x)+8)/128);u++)for(let v=Math.floor((Math.min(a.y,b.y)-8)/128);v<=Math.floor((Math.max(a.y,b.y)+8)/128);v++){const k=u*100003+v;cell.has(k)?cell.get(k).push([l,i]):cell.set(k,[[l,i]])}}
  const look=(x,y,c,far)=>{let m=far,r=0;for(const[l,i]of cell.get(Math.floor(x/128)*100003+Math.floor(y/128))||[]){if(c&&l.c!==c)continue;const[d,t]=near(l.g[i-1],l.g[i],x,y);if(d<m){m=d;r=(SK.get(l.n[i-1])||0)*(1-t)+(SK.get(l.n[i])||0)*t}}return r}
  return{any:!!(tubes.length||cuts.length),tubes,cuts,comps,ends:[...PT.values()].map(p=>({...p,xy:[X[p.n],Y[p.n]]})),
    // metres a road on the ground lies lower than the land: on its middle line, and for what lies on it (rails, zebra crossings)
    sink:(f,x,y)=>cell.size?look(x,y,f.p.class,2.5):0,sinkAt:(x,y,r=4)=>cell.size?look(x,y,null,r):0}}

/* ---------- the shapes: tubes, entrances, cuttings with walls ---------- */
// V(x, y, height, normal east, north, up, colour, kind): a corner, tri(x, y): the list of triangles for this place. ground(x, y): the land. road(class): its colour
// Gives back holes [x, y, h, x, y, h, half width, 1 for a tube]: there main.js leaves out the land. And rings for the parapets
export function buildTunnels(P,{V,tri,ground,mk,road}){
  const holes=[],solid=[],WALL=[198,194,186],CEIL=[150,148,144],FACE=[172,168,160],LAMP=[255,244,214],T=.45,CUT=4.3,IN=1.15
  const quad=(x,y,p,n,c,t=0)=>{const a=p.map(q=>V(q[0],q[1],q[2],...n,c,t));tri(x,y).push(a[0],a[1],a[2],a[0],a[2],a[3])}
  // all rooms, to leave out a wall where the next roadway is
  const segs=[];for(const l of[...P.tubes.map(l=>[l,1]),...P.cuts.map(l=>[l,0])])for(let i=1;i<l[0].g.length;i++){const[q,tube]=l;if(!tube&&q.d[i]<=.03&&q.d[i-1]<=.03)continue;segs.push([q,q.g[i-1],q.g[i],q.z[i-1],q.z[i],q.w+SIDE,tube])}
  const open=(me,x,y,z,tol=.25)=>{for(const[q,a,b,za,zb,w]of segs){if(q===me)continue;const W=(w-tol)/mk;if(x<Math.min(a.x,b.x)-W||x>Math.max(a.x,b.x)+W||y<Math.min(a.y,b.y)-W||y>Math.max(a.y,b.y)+W)continue;const dx=b.x-a.x,dy=b.y-a.y,t=((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1);if(t<-.02||t>1.02)continue;if(Math.hypot(a.x+dx*t-x,a.y+dy*t-y)<W&&Math.abs(za+(zb-za)*t-z)<3.2)return true}return false}
  // a second tube right above this one
  const above=(x,y,z)=>{let m=99;for(const[,a,b,za,zb,w]of segs){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1))),h=za+(zb-za)*t-z;if(h>3.2&&h<m&&Math.hypot(a.x+dx*t-x,a.y+dy*t-y)*mk<w+2)m=h}return m-.2}
  const sections=(l,step)=>{const o=[],N=l.g.length;let last=-1e9;for(let i=0;i<N;i++){if(i&&i<N-1&&l.s[i]-last<step*.5&&(!l.d||l.d[i]>.03===l.d[i-1]>.03))continue;last=l.s[i];const A=l.g[Math.max(0,i-1)],B=l.g[Math.min(N-1,i+1)],q=l.g[i],e=!i?l.tip[0]&&l.tip[0].map(v=>-v):i===N-1?l.tip[1]:null;let d1=[q.x-A.x,q.y-A.y],d2=[B.x-q.x,B.y-q.y];const n1=Math.hypot(...d1)||1,n2=Math.hypot(...d2)||1;let dx=(i?d1[0]/n1:0)+(i<N-1?d2[0]/n2:0),dy=(i?d1[1]/n1:0)+(i<N-1?d2[1]/n2:0);if(e)[dx,dy]=e;const k=Math.hypot(dx,dy)||1;dx/=k;dy/=k;const c=i?(d1[0]*dx+d1[1]*dy)/n1:(d2[0]*dx+d2[1]*dy)/n2,m=Math.min(1.4,1/Math.max(.5,Math.abs(c)))
      o.push({x:q.x,y:q.y,z:l.z[i],s:l.s[i],d:l.d?.[i],dx,dy,m,at(v){return[this.x-this.dy*v*this.m/mk,this.y+this.dx*v*this.m/mk]}})}return o}
  // long straight pieces become one hole
  const hole=(S,w,tube,use)=>{for(let i=0;i<S.length-1;){if(!use(S[i],S[i+1])){i++;continue}let j=i+1;const a=S[i];for(;j<S.length-1&&j-i<12&&use(S[j],S[j+1]);j++){const b=S[j+1],L=Math.hypot(b.x-a.x,b.y-a.y)||1;let ok=1;for(let k=i+1;k<=j;k++){const c=S[k],t=((c.x-a.x)*(b.x-a.x)+(c.y-a.y)*(b.y-a.y))/L/L;if(Math.abs((c.x-a.x)*(b.y-a.y)-(c.y-a.y)*(b.x-a.x))/L*mk>.2||Math.abs(a.z+(b.z-a.z)*t-c.z)>.3)ok=0}if(!ok)break}const b=S[j];holes.push(a.x,a.y,a.z,b.x,b.y,b.z,w,tube);i=j}}
  for(const l of P.tubes){if(!l.own)continue;const w=l.w+SIDE,S=sections(l,6),c=road(l.c);for(const q of S){q.gr=[-w-T,0,w+T].map(o=>ground(...q.at(o)));q.lo=Math.min(...q.gr);q.hi=Math.max(...q.gr);q.w=[-1,1].map(s=>!open(l,...q.at(s*(w+.1)),q.z))}
    hole(S,w+T*.8,1,(a,b)=>Math.min(a.lo-a.z,b.lo-b.z)<HIGH+4);let lamp=0
    for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],[ax,ay]=[a.x,a.y],P4=(u,hu,v,hv)=>[[...a.at(u),a.z+hu],[...b.at(u),b.z+hu],[...b.at(v),b.z+hv],[...a.at(v),a.z+hv]]
      quad(ax,ay,P4(-w,-.12,w,-.12),[0,0,1],c);const W=[0,1].map(k=>a.w[k]&&b.w[k]),cl=W[0]?w-IN:w,cr=W[1]?w-IN:w;quad(ax,ay,P4(-cl,HIGH,cr,HIGH),[0,0,-1],CEIL)
      for(const k of[0,1])if(W[k]){const s=k?1:-1,n=[a.dy*s,a.dx*s,0];quad(ax,ay,P4(s*w,-.3,s*w,CUT),n,WALL);quad(ax,ay,P4(s*w,CUT,s*(w-IN),HIGH),[n[0]*.7,n[1]*.7,-.7],WALL);quad(ax,ay,P4(s*(w-.01),.9,s*(w-.01),1.15),n,[226,178,60])}
      // where the land does not cover it, the tube shows from outside
      if(Math.min(a.lo-a.z,b.lo-b.z)<HIGH+.9){quad(ax,ay,P4(-w-T,HIGH+.8,w+T,HIGH+.8),[0,0,1],FACE);for(const k of[0,1])if(W[k]){const s=k?1:-1,o=s*(w+T),A=a.at(o),B=b.at(o);quad(ax,ay,[[...A,Math.min(a.lo,a.z)-.6],[...B,Math.min(b.lo,b.z)-.6],[...B,b.z+HIGH+.8],[...A,a.z+HIGH+.8]],[-a.dy*s,-a.dx*s,0],FACE)}}
      if(b.s>=lamp){lamp=b.s+10;const L=Math.hypot(b.x-a.x,b.y-a.y)*mk||1,t=Math.min(1,2.6/L),E=(o,k)=>{const p=a.at(o),q=b.at(o);return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,a.z+(b.z-a.z)*k+HIGH-.05]};for(const o of w>6?[-w*.5,w*.5]:[0])quad(ax,ay,[E(o-.16,0),E(o-.16,t),E(o+.16,t),E(o+.16,0)],[0,0,-1],LAMP,.2)}}
    // the entrance: a frame of concrete, as high as the land behind it
    for(const e of[0,1]){if(!l.port[e])continue;const q=S[e?S.length-1:0],s=e?1:-1,n=[q.dx*s,-q.dy*s,0],[x,y]=[q.x,q.y],top=Math.max(HIGH+1.3,Math.min(14,q.hi-q.z+.9)),lid=Math.min(top,above(x,y,q.z)),F=(a,ha,b,hb)=>quad(x,y,[[...q.at(a),q.z+ha],[...q.at(b),q.z+ha],[...q.at(b),q.z+hb],[...q.at(a),q.z+hb]],n,FACE),J=1.3
      F(-w-(q.w[0]?J:0),HIGH,w+(q.w[1]?J:0),lid);for(const k of[0,1])if(q.w[k]){const r=k?1:-1;F(r*w,-1.2,r*(w+J),HIGH);const A=q.at(r*w),B=q.at(r*(w-IN));quad(x,y,[[...A,q.z+CUT],[...A,q.z+HIGH],[...B,q.z+HIGH],[...B,q.z+HIGH]],n,FACE)}}}
  for(const l of P.cuts){if(!l.own)continue;const w=l.w+SIDE,S=sections(l,6),c=road(l.c),on=(a,b)=>a.d>.03||b.d>.03;for(const q of S){q.w=[-1,1].map(s=>!open(l,...q.at(s*(w+.1)),q.z));q.rim=[-1,1].map(s=>Math.max(ground(...q.at(s*(w+.15))),ground(...q.at(s*(w+.5)))))}
    hole(S,w+.1,0,on)
    for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];if(!on(a,b))continue;const[x,y]=[a.x,a.y],Q=(u,ha,hb,v,ka,kb)=>[[...a.at(u),ha],[...b.at(u),hb],[...b.at(v),kb],[...a.at(v),ka]];quad(x,y,Q(-w-.1,a.z-.12,b.z-.12,w+.1,a.z-.12,b.z-.12),[0,0,1],c)
      for(const k of[0,1]){if(!a.w[k]||!b.w[k])continue;const s=k?1:-1,da=a.rim[k]-a.z,db=b.rim[k]-b.z;if(Math.max(da,db)<.1)continue;const par=d=>.1+.85*ss(.6,1.5,d),ta=Math.max(a.z,a.rim[k])+par(da),tb=Math.max(b.z,b.rim[k])+par(db),n=[a.dy*s,a.dx*s,0]
        quad(x,y,Q(s*w,a.z-.3,b.z-.3,s*w,ta,tb),n,WALL);quad(x,y,Q(s*w,ta,tb,s*(w+.4),ta,tb),[0,0,1],FACE);quad(x,y,Q(s*(w+.4),a.rim[k]-.6,b.rim[k]-.6,s*(w+.4),ta,tb),[-n[0],-n[1],0],FACE)
        if(Math.min(da,db)>1.5)solid.push({r:[a.at(s*(w-.05)),b.at(s*(w-.05)),b.at(s*(w+.45)),a.at(s*(w+.45))],b:Math.min(a.rim[k],b.rim[k])-.25,t:Math.min(ta,tb)})}}}
  return{holes,solid}}
