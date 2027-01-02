// What stands in the way of a bridge: the map draws a bridge tower as a filled outline, so it would become a house in the middle of the road.
// gate() takes a building that a deck runs through and gives back the pieces that leave the road free:
// 1. a tower becomes a gate: a leg on each side of all roadways, with beams high above them
// 2. what carries the bridge (an anchorage, a pier) ends below the deck
// 3. a house gets a passage: it stays on both sides, below the deck and above the cars
const ROOM=6.5
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
const inside=(g,x,y)=>g.reduce((c,r)=>c!==inRing(r,x,y),false)
// the part of a ring where n·p >= d. Rings are closed: the last point is the first one
const half=(r,nx,ny,d)=>{const o=[];for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],p=a.x*nx+a.y*ny-d,q=b.x*nx+b.y*ny-d;if(p>=0)o.push({x:a.x,y:a.y});if(p<0!==q<0){const t=p/(p-q);o.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})}}if(o.length)o.push({...o[0]});return o}
const area=r=>{let s=0;for(let i=1;i<r.length;i++)s+=r[i-1].x*r[i].y-r[i].x*r[i-1].y;return Math.abs(s)/2}
// f: the building. P: pieces of deck {q: four corners in order (left, right, right, left), b, t: bottom and top in metres, car: cars may drive there}
// tun: metres to keep free above a piece of a tunnel, a cutting or a way through a house (src/tunnels.js). Houses reach 1.5 m into the ground, so one on top of a shallow tube is opened too
// mk: metres in one unit, gh(x, y): height of the ground, un(h): the height to ask for, so that it is h metres in the end, wet(x, y): water
// Gives null where nothing has to change
export function gate(f,P,{mk,gh,un=h=>h,wet=()=>false,note}){
  const p=f.p,g=f.g,o=g[0];if(!o||o.length<4)return null
  const A=area(o)*mk*mk,cx=(f.x0+f.x1)/2,cy=(f.y0+f.y1)/2,known=p.render_height&&Math.abs(p.render_height-5)>.01,h=known?p.render_height:p.cls==='roof'?5:6.5
  const bridge=p.cls==='bridge_structure'||known&&A<900&&h>25&&wet(cx,cy),on=[];let run=0
  for(const e of P){if(!e.car&&!bridge)continue;let x=0,y=0;for(const q of e.q){x+=q.x/4;y+=q.y/4}if(x<f.x0||x>f.x1||y<f.y0||y>f.y1||!inside(g,x,y))continue
    const dx=e.q[2].x+e.q[3].x-e.q[0].x-e.q[1].x,dy=e.q[2].y+e.q[3].y-e.q[0].y-e.q[1].y,l=Math.hypot(dx,dy);if(!l)continue;on.push({e,dx:dx/l,dy:dy/l,l:l/2*mk});run+=l/2*mk}
  if(!on.length||!bridge&&run<6)return null
  // the direction of the road, from all pieces together
  let ux=0,uy=0;for(const q of on){const s=ux*q.dx+uy*q.dy<0?-1:1;ux+=q.dx*q.l*s;uy+=q.dy*q.l*s}{const l=Math.hypot(ux,uy)||1;ux/=l;uy/=l}
  let lo=1e9,hi=-1e9,low=1e9,top=-1e9;for(const{e}of on){for(const q of e.q){const v=-q.x*uy+q.y*ux;lo=Math.min(lo,v);hi=Math.max(hi,v)}low=Math.min(low,e.b);top=Math.max(top,e.t)}
  const g0=gh(cx,cy),base=p.render_min_height||0,tun=on.reduce((m,{e})=>Math.max(m,e.tun||0),0),least=tun?o.reduce((m,q)=>Math.min(m,gh(q.x,q.y)),g0):g0;if(on.every(({e})=>g0+h<(bridge?e.b:e.t+1.2)||(e.tun?least+base-1.5>e.t+e.tun:g0+base>e.t+4)))return null
  let a0=1e9,a1=-1e9;for(const q of o){const u=q.x*ux+q.y*uy;a0=Math.min(a0,u);a1=Math.max(a1,u)}
  const box=(r,q)=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const c of r[0]){x0=Math.min(x0,c.x);x1=Math.max(x1,c.x);y0=Math.min(y0,c.y);y1=Math.max(y1,c.y)}return{...f,g:r,x0,y0,x1,y1,p:q}},out=[]
  const at=(u,v)=>({x:u*ux-v*uy,y:u*uy+v*ux})
  // 1. a tower
  if(bridge&&known&&g0+h>top+10&&(a1-a0)*mk<40){const H=g0+h-top,leg=Math.min(5.5,2+h*.02)/mk
    // the legs stand outside all roadways and tracks, also those the outline does not reach
    for(let n=0;n<6;n++){let more=false;for(const e of P){let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of e.q){const u=q.x*ux+q.y*uy,v=-q.x*uy+q.y*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
        if(u1<a0||u0>a1||v1<lo-leg||v0>hi+leg||v0>=lo&&v1<=hi||(Math.max(hi,v1)-Math.min(lo,v0))*mk>60||e.t<top-20)continue;lo=Math.min(lo,v0);hi=Math.max(hi,v1);more=true}if(!more)break}
    const deep=Math.min(a1-a0,(3.5+h*.03)/mk)/2,m=(a0+a1)/2,gap=.5/mk,wc=p.wc||[142,150,158],q={...p,cls:'bridge_structure',ov:1,syn:1,part:1,wm:'plain',wc,rc:wc,rs:'flat',rhh:0,render_min_height:0}
    const rect=(u0,u1,v0,v1)=>[[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1),at(u0,v0)]]
    for(const[v0,v1]of[[lo-gap-leg,lo-gap],[hi+gap,hi+gap+leg]]){const r=rect(m-deep,m+deep,v0,v1),c=at(m,(v0+v1)/2);out.push(box(r,{...q,render_height:h+un(g0-gh(c.x,c.y))}))}
    const n=Math.max(1,Math.min(4,Math.round(H/30))),t=Math.min(4,1.5+h*.015),b0=top-g0+ROOM+2;for(let i=0;i<n;i++){const z=un(b0)+(h-t-un(b0))*(i+1)/n,c=at(m,(lo+hi)/2),d=g0-gh(c.x,c.y);out.push(box(rect(m-deep*.7,m+deep*.7,lo-gap-leg*.5,hi+gap+leg*.5),{...q,render_min_height:z+d,render_height:z+t+d}))}
    return out}
  // a small roof over the road (a toll station) is lifted until cars fit below
  if(p.cls==='roof'&&A<1500&&(hi-lo)*mk<45){const z=top-g0+ROOM;return[{...f,p:{...p,render_min_height:un(z),render_height:un(z)+Math.max(.7,Math.min(2,h-base))}}]}
  // roads that wind through a car park or a station on many levels are part of the house
  if(!bridge&&((hi-lo)*mk>45||p.cls==='roof')){note?.('inside');return null}
  // 2. what carries the bridge
  if(bridge){const z=Math.min(h,low-g0-.5);return z<2.6?[]:[{...f,p:{...p,render_height:un(z),rs:'flat',rhh:0,ov:1,part:1,wm:'plain'}}]}
  // 3. what stands beside the road stays
  const cut=(a,b)=>{const r=[];for(const q of g){const c=half(a===null?q:half(q,-uy,ux,a),uy,-ux,b===null?-1e9:-b);if(c.length>3&&area(c)*mk*mk>.5)r.push(c);else if(q===o)return null}return r}
  const rn=((Math.round(cx)*73+Math.round(cy)*151)%997)/997,rn2=((Math.round(cx)*179+Math.round(cy)*31)%991)/991,put=(r,from,to,o={})=>{if(!r||to-from<1.8)return;let x=0,y=0;const c=r[0];for(let i=1;i<c.length;i++){x+=c[i].x/(c.length-1);y+=c[i].y/(c.length-1)}const d=g0-gh(x,y);if(to+d<2.6)return;out.push(box(r,{...p,part:1,rs:'flat',rhh:0,rn,rn2,render_min_height:from?from:0,render_height:to,...o}))}
  const wide=r=>{let a=1e9,b=-1e9;for(const q of r[0]){const v=-q.x*uy+q.y*ux;a=Math.min(a,v);b=Math.max(b,v)}return(b-a)*mk}
  for(const r of[cut(null,lo-.3/mk),cut(hi+.3/mk,null)])if(r&&wide(r)>1)put(r,base,h)
  const mid=cut(lo-.3/mk,hi+.3/mk);put(mid,base,un(Math.min(h,low-g0-.5)))
  let g1=g0;if(tun&&mid){const c=mid[0];let x=0,y=0;for(let i=1;i<c.length;i++){x+=c[i].x/(c.length-1);y+=c[i].y/(c.length-1)}g1=gh(x,y)}
  put(mid,un(Math.max(base,top-g1+(tun||ROOM),tun?.05:0)),h,{syn:1,ov:1})
  return out}
