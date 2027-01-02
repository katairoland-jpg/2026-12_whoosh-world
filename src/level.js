// Roads lie level from side to side, also on a hillside: the ground is cut away above them and filled up below them.
// Along its length a road still climbs as the land does. Everything asks the same heights (land, road surface, houses, trees, bridges),
// so it is done once, in the heights themselves. Every map square finds the same answer by itself, from the roads it sees:
// 1. across the road the height is the one of its middle line, as far as the asphalt, the shoulder and one cell of the land reach
// 2. next to that the land may leave the road height only as fast as a bank of earth does, so cut and fill end by themselves
// 3. where roads meet, the larger one keeps its height, of two equal ones the one that goes straight on. The other one joins it
const REACH=12,EDGE=2.6,STEP=4,GIVE=22,PAD=64,CELL=32,NC=(4096+2*PAD)/CELL
// how far the land may lie above or below the road, x metres beside its level part
const bank=x=>.67*x*(x/(x+.8)+x/8)
// fs: the roads of a square, in units of 0..4096. H(px, py): height of the land in metres. mk: metres in one unit
// Gives back a function: it takes the heights of a piece of land, which may be finer than H, and returns them with the roads in it
// half(f): half the width of the asphalt, rank(f): undefined for what is no road, tall: how much the game stretches heights
export function levelRoads(fs,H,mk,{half,rank,tall=1}){
  const at=new Map(),L=[],key=q=>Math.round(q.x)*9000+Math.round(q.y),holes=new Set(),inside=q=>q.x>-PAD&&q.y>-PAD&&q.x<4096+PAD&&q.y<4096+PAD
  for(const f of fs){if(f.t!==2||!f.p.brunnel||f.p.brunnel==='ford')continue;for(const g of f.g)if(g.length>1)for(const q of[g[0],g[g.length-1]])holes.add(key(q))}
  for(const f of fs){const r=rank(f);if(f.t!==2||r===undefined||f.p.brunnel&&f.p.brunnel!=='ford')continue;for(const g0 of f.g){const g=g0.filter((q,i)=>!i||q.x!==g0[i-1].x||q.y!==g0[i-1].y);if(g.length<2)continue
      const s=[0];for(let i=1;i<g.length;i++)s.push(s[i-1]+Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y)*mk)
      const l={g,s,r,w:half(f)+EDGE,give:[]};L.push(l);g.forEach((q,i)=>{const k=key(q);let a=at.get(k);if(!a)at.set(k,a=[]);for(const e of[-1,1]){const o=g[i+e];if(!o)continue;const d=Math.hypot(o.x-q.x,o.y-q.y);a.push({l,i,e,x:(o.x-q.x)/d,y:(o.y-q.y)/d})}})}}
  // 3. who gives way at a junction
  for(const a of at.values()){if(a.length<3)continue;const top=Math.max(...a.map(q=>q.l.r)),T=a.filter(q=>q.l.r===top);let m=null,best=9
    for(const p of T)for(const q of T.length>1?T:a){if(p===q)continue;const c=p.x*q.x+p.y*q.y+1e-4*Math.abs(p.x+.3*p.y-q.x-.3*q.y);if(c<best){best=c;m=[p,q]}}
    for(const q of a)if(!m.includes(q)){const s=q.l.s[q.i];q.l.give.push(q.e<0?[s-GIVE,s]:[s,s+GIVE])}}
  if(!L.length)return own=>own
  // the pieces, cut where a road begins to give way
  const cells=Array.from({length:NC*NC},()=>null),ci=v=>Math.max(0,Math.min(NC-1,Math.floor((v+PAD)/CELL)))
  for(const l of L){const{g,s,w}=l,end=[holes.has(key(g[0])),holes.has(key(g[g.length-1]))],R=(w+REACH)/mk
    for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],len=s[i]-s[i-1],cut=[0,1];for(const v of l.give)for(const e of v){const t=(e-s[i-1])/len;if(t>.001&&t<.999)cut.push(t)}cut.sort((p,q)=>p-q)
      for(let j=1;j<cut.length;j++){const t0=cut[j-1],t1=cut[j];if(t1-t0<1e-4)continue;const m=s[i-1]+(t0+t1)/2*len,ax=a.x+(b.x-a.x)*t0,ay=a.y+(b.y-a.y)*t0,dx=(b.x-a.x)*(t1-t0),dy=(b.y-a.y)*(t1-t0)
        const x0=Math.min(ax,ax+dx)-R,x1=Math.max(ax,ax+dx)+R,y0=Math.min(ay,ay+dy)-R,y1=Math.max(ay,ay+dy)+R;if(x1<-PAD||y1<-PAD||x0>4096+PAD||y0>4096+PAD)continue
        const q={ax,ay,dx,dy,l2:dx*dx+dy*dy,len:len*(t1-t0),w,r2:R*R,x0,x1,y0,y1,p:l.r*2+(l.give.some(v=>m>v[0]&&m<v[1])?0:1),h:null,e0:end[0]&&i===1&&!t0,e1:end[1]&&i===g.length-1&&t1===1}
        for(let v=ci(y0);v<=ci(y1);v++)for(let u=ci(x0);u<=ci(x1);u++){
          // only the cells the road really comes near
          const cx=(u+.5)*CELL-PAD,cy=(v+.5)*CELL-PAD,t=Math.max(0,Math.min(1,((cx-ax)*dx+(cy-ay)*dy)/q.l2));if(Math.hypot(ax+dx*t-cx,ay+dy*t-cy)>R+CELL*.71)continue;(cells[v*NC+u]??=[]).push(q)}}}}
  for(const c of cells)c?.sort((p,q)=>p.p-q.p)
  // the height of the middle line, every few metres, after the larger roads have shaped the land there. Worked out when somebody asks
  const line=q=>{const n=Math.max(1,Math.ceil(q.len/STEP)),h=q.h=new Float32Array(n+1);for(let i=0;i<=n;i++)h[i]=ask(H,q.ax+q.dx*i/n,q.ay+q.dy*i/n,q.p);return h}
  const hold=(h,m,e)=>{const b=bank(e)/tall;return h>m+b?m+b:h<m-b?m-b:h}
  function ask(own,x,y,over){let h=own(x,y);if(x<=-PAD||y<=-PAD||x>=4096+PAD||y>=4096+PAD)return h;const c=cells[ci(y)*NC+ci(x)];if(!c)return h
    // from the smallest road to the largest, so the largest has the last word. Roads of one rank share the height, the nearer one counts more
    let p=-1,W=0,S=0,E=1e9;for(let a=0;a<c.length;a++){const q=c[a];if(q.p<=over||x<q.x0||x>q.x1||y<q.y0||y>q.y1)continue
      const t0=((x-q.ax)*q.dx+(y-q.ay)*q.dy)/q.l2,t=t0<0?0:t0>1?1:t0,ex=q.ax+q.dx*t-x,ey=q.ay+q.dy*t-y,d2=ex*ex+ey*ey;if(d2>=q.r2)continue;const d=Math.sqrt(d2)*mk
      let e=d>q.w?d-q.w:0;if(t0<0&&q.e0)e+=-t0*q.len*1.5;else if(t0>1&&q.e1)e+=(t0-1)*q.len*1.5 // at a bridge or a tunnel the bank ends with the road
      if(e>=REACH)continue;if(q.p!==p){if(W)h=hold(h,S/W,E);W=S=0;E=1e9;p=q.p}
      const l=q.h||line(q),n=l.length-1,k=t*n,i=Math.min(n-1,k|0),v=l[i]+(l[i+1]-l[i])*(k-i),u=d/(q.w+REACH),z=(1-u)/(u+.1),w=z*z*z*z+1e-9;W+=w;S+=w*v;if(e<E)E=e}
    return W?hold(h,S/W,E):h}
  return own=>(x,y)=>ask(own,x,y,-1)}
