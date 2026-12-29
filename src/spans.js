// Bridges and the ramps that lead to them. Every map square plans the same bridge from the same roads (its own and those of the four squares beside it),
// so deck, road and ramp meet, also where a bridge crosses the edge of a square.
// A bridge over a road or a railway gets the room it needs. Its ends rise with it, and the roads that lead there climb a ramp.
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
export const RAMP=75
const ROOM=c=>c==='rail'?6.4:/path|track|transit/.test(c)?3.8:5.5
// the pieces of a line inside the square 0..4096
function clip(g){const out=[];let cur=null;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],dx=b.x-a.x,dy=b.y-a.y;let t0=0,t1=1,ok=true;for(const[p,q]of[[-dx,a.x],[dx,4096-a.x],[-dy,a.y],[dy,4096-a.y]]){if(!p){if(q<0){ok=false;break}continue}const r=q/p;if(p<0){if(r>t1){ok=false;break}if(r>t0)t0=r}else{if(r<t0){ok=false;break}if(r<t1)t1=r}}
    if(!ok||t1<=t0&&(dx||dy)){cur=null;continue}const P=t=>t<=0?a:t>=1?b:{x:a.x+dx*t,y:a.y+dy*t};if(!cur||t0>0){cur=[P(t0)];out.push(cur)}cur.push(P(t1));if(t1<1)cur=null}
  return out.filter(l=>l.length>1)}
const near=(a,b,x,y)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return[Math.hypot(a.x+dx*t-x,a.y+dy*t-y),t]}
// sides: [{T, ox, oy}] the squares beside this one, ox and oy -1, 0 or 1. gh: height of the ground, also outside. wide: width of a road, known: is it drawn at all
export function planSpans({T,sides,mk,gh,wide,known}){
  const L=[],no={any:false,has:()=>false,top:()=>null,lift:()=>0},isBr=f=>f.p.brunnel==='bridge'&&f.L>0
  for(const{T:t,ox,oy}of[{T,ox:0,oy:0},...sides])for(const f of t?.transportation||[]){if(f.t!==2||f.p.brunnel==='tunnel'||!known(f.p.class))continue
    if(ox&&(ox>0?f.x0>750:f.x1<3346)||oy&&(oy>0?f.y0>750:f.y1<3346))if(!isBr(f))continue
    for(const g of f.g)for(const l of clip(g))L.push({f,br:isBr(f),c:f.p.class,g:ox||oy?l.map(q=>({x:q.x+ox*4096,y:q.y+oy*4096})):l})}
  if(!L.some(l=>l.br))return no
  // points that belong together get one number. On the edge of a square the two sides are rounded differently, so a little play is allowed
  const ids=new Map(),edge=[];let nid=0;const id=q=>{const e=[0,4096].some(v=>Math.abs(q.x-v)<.02||Math.abs(q.y-v)<.02);if(e){for(const[x,y,i]of edge)if(Math.abs(x-q.x)<3&&Math.abs(y-q.y)<3)return i;edge.push([q.x,q.y,nid]);return nid++}const k=Math.round(q.x)*20011+Math.round(q.y);let i=ids.get(k);if(i===undefined)ids.set(k,i=nid++);return i}
  for(const l of L){l.a=id(l.g[0]);l.b=id(l.g[l.g.length-1])}
  const touch=new Map(),add=(i,v)=>{let a=touch.get(i);if(!a)touch.set(i,a=[]);a.push(v)};for(const l of L)if(l.br){add(l.a,l);if(l.b!==l.a)add(l.b,l)}
  // ends where a road on the ground goes on
  const land=new Set();for(const l of L)if(!l.br)for(const q of l.g){const i=id(q);if(touch.has(i))land.add(i)}
  // pieces of one bridge become one line
  const B=[],used=new Set();const go=(l,i)=>{const o=[];let cur=l,at=i;for(;;){const n=touch.get(at);if(land.has(at)||n.length!==2)break;const m=n[0]===cur?n[1]:n[0];if(m===cur||used.has(m)||m.c!==l.c)break;used.add(m);o.push(m.a===at?m.g:[...m.g].reverse());at=m.a===at?m.b:m.a;cur=m}return[o,at]}
  for(const l of L){if(!l.br||used.has(l))continue;used.add(l);const[f,b]=go(l,l.b),[k,a]=go(l,l.a);const g=[];for(const p of[...k.map(p=>[...p].reverse()).reverse(),l.g,...f])for(const q of p){const e=g[g.length-1];if(!e||Math.hypot(e.x-q.x,e.y-q.y)>.6)g.push(q)}
    if(g.length<2)continue;const d=[0];let len=0;for(let i=1;i<g.length;i++)d.push(len+=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y)*mk);if(len<14)continue
    const o={g,d,len,a,b,c:l.c,x0:1e9,y0:1e9,x1:-1e9,y1:-1e9,arch:Math.min(6,len*.045)};for(const q of g){o.x0=Math.min(o.x0,q.x);o.x1=Math.max(o.x1,q.x);o.y0=Math.min(o.y0,q.y);o.y1=Math.max(o.y1,q.y)}B.push(o)}
  if(!B.length)return no
  // height of every end: the ground where a road goes on, in the air where only bridges meet or the bridge runs on out of sight
  const H=new Map(),air=new Map();for(const o of B)for(const[i,q]of[[o.a,o.g[0]],[o.b,o.g[o.g.length-1]]]){if(H.has(i))continue;const g=gh(q.x,q.y),far=q.x<-4090||q.y<-4090||q.x>8186||q.y>8186,up=!land.has(i)&&(far||B.filter(p=>p.a===i||p.b===i).length>1);H.set(i,up?g+7:g);if(up)air.set(i,g)}
  for(let k=0;k<40&&air.size;k++)for(const[i,g]of air){let s=0,w=0;for(const o of B)if(o.a===i||o.b===i){const j=o.a===i?o.b:o.a;if(j===i)continue;s+=(H.get(j)+o.arch*2)/o.len;w+=1/o.len}if(w)H.set(i,Math.max(g+1,Math.min(g+14,s/w)))}
  // room for what runs below
  const rise=new Map();for(const o of B){const low=Math.min(4,o.len*.02),e0=H.get(o.a),e1=H.get(o.b);let up=0
    for(const h of L){if(h.br)continue;for(let i=1;i<h.g.length;i++){const p=h.g[i-1],q=h.g[i];if(Math.max(p.x,q.x)<o.x0||Math.min(p.x,q.x)>o.x1||Math.max(p.y,q.y)<o.y0||Math.min(p.y,q.y)>o.y1)continue;const ux=q.x-p.x,uy=q.y-p.y
        for(let j=1;j<o.g.length;j++){const m=o.g[j-1],vx=o.g[j].x-m.x,vy=o.g[j].y-m.y,D=vx*uy-vy*ux;if(Math.abs(D)<1e-6)continue;const t=((p.x-m.x)*uy-(p.y-m.y)*ux)/D,u=((p.x-m.x)*vy-(p.y-m.y)*vx)/D;if(t<0||t>1||u<0||u>1)continue
          const s=o.d[j-1]+(o.d[j]-o.d[j-1])*t,w=wide(h.f)*.55+1,top=gh(m.x+vx*t,m.y+vy*t)+ROOM(h.c);if(s<3||s>o.len-3)continue;for(const z of[Math.max(0,s-w),s,Math.min(o.len,s+w)])up=Math.max(up,top-e0-(e1-e0)*z/o.len-low*Math.sin(Math.PI*z/o.len))}}}
    if(up>.3){o.arch=low;for(const i of[o.a,o.b])rise.set(i,Math.max(rise.get(i)||0,Math.min(7,up)))}}
  // the ramps: how far every road point is from a raised end, along the roads
  const S=[],cell=new Map(),ck=(x,y)=>Math.floor(x/128)*4001+Math.floor(y/128)
  if(rise.size){const E=new Map(),link=(i,j,l)=>{let e=E.get(i);if(!e)E.set(i,e=[]);e.push([j,l])},G=[];for(const l of L)if(!l.br&&l.c!=='path'){const n=l.g.map(id);for(let i=1;i<n.length;i++){const w=Math.hypot(l.g[i].x-l.g[i-1].x,l.g[i].y-l.g[i-1].y)*mk;link(n[i-1],n[i],w);link(n[i],n[i-1],w);G.push([l.g[i-1],l.g[i],n[i-1],n[i],w,l.c])}}
    const R=new Map();for(const[k,r]of rise){const D=new Map([[k,0]]),Q=[[0,k]];while(Q.length){Q.sort((a,b)=>b[0]-a[0]);const[d,n]=Q.pop();if(d>D.get(n))continue;for(const[m,l]of E.get(n)||[]){const e=d+l;if(e<RAMP&&e<(D.get(m)??1e9)){D.set(m,e);Q.push([e,m])}}}for(const[n,d]of D){let a=R.get(n);if(!a)R.set(n,a=[]);a.push([r,d])}}
    const up=(n,s)=>{let h=0;for(const[r,d]of R.get(n)||[])if(d+s<RAMP)h=Math.max(h,r*(1-ss(0,RAMP,d+s)));return h}
    for(const i of new Set(B.flatMap(o=>[o.a,o.b])))H.set(i,H.get(i)+Math.max(rise.get(i)||0,up(i,0)))
    for(const[a,b,i,j,w,c]of G){if(!R.has(i)&&!R.has(j))continue;const s={a,b,c,h:t=>Math.max(up(i,w*t),up(j,w*(1-t)))};S.push(s);for(let u=Math.floor((Math.min(a.x,b.x)-3)/128);u<=Math.floor((Math.max(a.x,b.x)+3)/128);u++)for(let v=Math.floor((Math.min(a.y,b.y)-3)/128);v<=Math.floor((Math.max(a.y,b.y)+3)/128);v++){const k=u*4001+v;let e=cell.get(k);if(!e)cell.set(k,e=[]);e.push(s)}}}
  const inn=(x,y)=>x>=0&&y>=0&&x<=4096&&y<=4096,find=(c,x,y)=>{let b=null,m=3;for(const o of B){if(o.c!==c||x<o.x0-3||x>o.x1+3||y<o.y0-3||y>o.y1+3)continue;for(let i=1;i<o.g.length;i++){const d=near(o.g[i-1],o.g[i],x,y)[0];if(d<m){m=d;b=o}}}return b}
  const memo=new Map(),of=(f,g)=>{if(memo.has(g))return memo.get(g);let o=null;if(isBr(f))for(const l of clip(g)){const k=l.length>>1,a=l[k-1],b=l[k];o=find(f.p.class,(a.x+b.x)/2,(a.y+b.y)/2);if(o)break}memo.set(g,o);return o}
  return{any:S.length>0,has:(f,g)=>!!of(f,g),
    // height of the deck at a point of the line, or null where this square has nothing to draw
    top(f,g){const o=of(f,g);if(!o)return null;const e0=H.get(o.a),e1=H.get(o.b);return(x,y)=>{let m=1e9,s=0;for(let i=1;i<o.g.length;i++){const[d,t]=near(o.g[i-1],o.g[i],x,y);if(d<m){m=d;s=o.d[i-1]+(o.d[i]-o.d[i-1])*t}}return Math.max(e0+(e1-e0)*s/o.len+o.arch*Math.sin(Math.PI*s/o.len),gh(x,y)+.35)}},
    // how much a road on the ground is lifted at one of its points
    lift(f,x,y){if(!S.length||f.p.class==='path')return 0;let m=2.5,h=0;for(const s of cell.get(ck(x,y))||[]){if(s.c!==f.p.class)continue;const[d,t]=near(s.a,s.b,x,y);if(d<m-.01){m=d;h=s.h(t)}else if(d<2.5&&d<m+.01)h=Math.max(h,s.h(t))}return h}}}
