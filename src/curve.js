// Curves for roads, tracks, paths and rails, for any place on the globe.
// The map only knows corner points with straight lines between them. Every corner becomes a small arc that begins and ends on the two lines beside it,
// so a straight road stays exactly where it is and nothing swings out to the other side.
// 1. Where lines meet, the most important one (then the straightest) is the main line. It may also be two lines that end there: the map cuts a road wherever its name or surface changes
// 2. The main line gets its arc, all others move onto it, so crossings stay closed and keep sharing one exact point
// 3. A square knows nothing of the next one. So nothing changes on the edge itself: an arc ends before it, and a line that moved onto an arc is back in its old place there
// 4. Everybody else finds crossings by points at the same place, rounded to one unit. So a new point never lands where another one is: it is left out, or a road would be tied to the rail beside it
// OFF: how far the middle may leave the corner in metres, free and where others join. CUT: how far from the corner an arc may begin
// STEP: one piece of an arc turns about this much, twice that on a footpath
export const OFF=2.5,OFFJ=1.2,CUT=22,STEP=.26
const RANK={path:0,track:1,service:2,busway:3,raceway:3,minor:3,tertiary:4,secondary:5,primary:6,trunk:7,motorway:8,transit:9,rail:10}
// how far it is from p to the edge of the square in direction d, along one axis
const edge=(p,d)=>{let m=1e9;if(d)for(let e=0;e<=4096;e+=4096){const t=(e-p)/d;if(t>=0&&t<m)m=t}return m}
// an arm of a corner: a line, its point there, and the way to the next point
const arm=(l,i,d)=>{const a=l.g[i],b=l.g[i+d],x=b.x-a.x,y=b.y-a.y,n=Math.hypot(x,y);return{l,i,d,x:x/n,y:y/n,n}},cos=(a,b)=>-(a.x*b.x+a.y*b.y) // 1: straight on
const FLAT=.9945,BACK=-.98 // under 6 degrees nobody sees a corner, and a road that turns back on itself has no arc
// fs: the features of a square, mk: metres in one unit. Changes their lines in place. A square without any road (sea, desert) has no list: it gets an empty one
export function curveRoads(fs=[],mk){const L=[],N=new Map(),MANY=[],NEW=new Set(),key=q=>Math.round(q.x)*9000+Math.round(q.y)
  // most points belong to one line only, so a place with a single line costs one number: line * 65536 + point. Places with more lines: -1 - index in MANY
  for(const f of fs){const r=RANK[f.p.class];if(f.t!==2||r===undefined)continue;for(let k=0;k<f.g.length;k++){let g=f.g[k];for(let i=1;i<g.length;i++)if(g[i].x===g[i-1].x&&g[i].y===g[i-1].y){g=g.filter((q,i)=>!i||q.x!==f.g[k][i-1].x||q.y!==f.g[k][i-1].y);break}
      if(g.length<2||g.length>65535)continue;const l=L.length;L.push({f,k,g,r,at:null})
      for(let i=0;i<g.length;i++){const id=key(g[i]),me=l*65536+i,o=N.get(id);if(o===undefined)N.set(id,me);else if(o<0)MANY[-1-o].push(me);else N.set(id,-MANY.push([o,me]))}}}
  // at: the new place of a point, or an array of points instead of it: [before, the middle, after]
  const put=(l,i,side,v)=>{const s=(l.at??=new Map()).get(i)||[null,null,null];s[side]=v;l.at.set(i,s)}
  const open=q=>{const k=key(q);if(N.has(k)||NEW.has(k))return false;NEW.add(k);return true}
  const bend=(A,B,n)=>{const c=cos(A,B);if(c>FLAT||c<BACK)return
    const free=!n||n.length===2&&(A.l!==B.l||A.i!==B.i),d=Math.min(CUT,2*(free?OFF:OFFJ)/Math.sqrt((1-c)/2))/mk,p=A.l.g[A.i],reach=q=>Math.min(d,q.n/2,edge(p.x,q.x),edge(p.y,q.y)),da=reach(A),db=reach(B);if(Math.min(da,db)*mk<.3)return
    const ax=p.x+A.x*da,ay=p.y+A.y*da,bx=p.x+B.x*db,by=p.y+B.y*db,m=Math.max(1,Math.min(5,Math.ceil(Math.acos(c)/(A.l.r?STEP:STEP*2)/2))),pt=t=>{const u=1-t;return{x:u*u*ax+2*u*t*p.x+t*t*bx,y:u*u*ay+2*u*t*p.y+t*t*by}},mid=pt(.5);if(key(mid)!==key(p)&&!open(mid))return
    if(n)for(const o of n){const l=L[o/65536|0],i=o%65536;put(l,i,1,mid);if(l===A.l&&i===A.i||l===B.l&&i===B.i)continue
      for(const k of[-1,1])if(l.g[i+k]){const q=arm(l,i,k),e=Math.min(edge(p.x,q.x),edge(p.y,q.y)),t=Math.min(e,12/mk);if(e<q.n){const s={x:p.x+q.x*t,y:p.y+q.y*t};if(open(s))put(l,i,1+k,[s])}}}
    else put(A.l,A.i,1,mid)
    const a=[],b=[];for(let i=0;i<m;i++){const u=pt(i/m/2),v=pt(1-i/m/2);if(open(u))a.push(u);if(open(v))b.push(v)}put(A.l,A.i,1+A.d,a);put(B.l,B.i,1+B.d,b)} // each from the line towards the middle
  for(const o of N.values())if(o>=0){const l=L[o/65536|0],i=o%65536,g=l.g;if(!i||i===g.length-1)continue;const a=g[i-1],p=g[i],b=g[i+1],x=p.x-a.x,y=p.y-a.y,u=b.x-p.x,v=b.y-p.y,s=x*u+y*v;if(s>0&&s*s>FLAT*FLAT*(x*x+y*y)*(u*u+v*v))continue;bend(arm(l,i,-1),arm(l,i,1))}
  for(const n of MANY){let best=-1e9,A,B;const ends=[];for(const o of n){const l=L[o/65536|0],i=o%65536;if(i&&i<l.g.length-1){const a=arm(l,i,-1),b=arm(l,i,1),s=l.r*10+cos(a,b)+.5;if(s>best){best=s;A=a;B=b}}else ends.push(arm(l,i,i?-1:1))}
    for(let i=0;i<ends.length;i++)for(let j=0;j<i;j++){const a=ends[i],b=ends[j],c=cos(a,b),ra=a.l.r,rb=b.l.r;if(ra>8!==rb>8||n.length>2&&c<.5)continue;const s=Math.min(ra,rb)*10+c;if(s>best){best=s;A=a;B=b}}
    if(A)bend(A,B,n)}
  for(const l of L){if(!l.at)continue;const o=[];for(let i=0;i<l.g.length;i++){const s=l.at.get(i);if(!s){o.push(l.g[i]);continue}if(s[0])o.push(...s[0]);o.push(s[1]);if(s[2])for(let j=s[2].length-1;j>=0;j--)o.push(s[2][j])}l.f.g[l.k]=o}
  return fs}
