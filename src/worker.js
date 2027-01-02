import {climate,mix,ss,vn} from './climate.js'
import {planSpans} from './spans.js'
import {planTunnels,buildTunnels,passage,SIDE} from './tunnels.js'
import {curveRoads} from './curve.js'
import {levelRoads} from './level.js'
import {shoreOf,waterLine,BANK} from './shore.js'
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import earcut from 'earcut'
import {PMTiles,FetchSource} from 'pmtiles'
import {gate} from './gates.js'
import {EOX,fill as picUrl,photoOf} from './photo-sources.js'
import {bare,reach} from './bare.js'
import {readBuildings,readSmall,missed,cut,unpack,withBox,SC,WIDE,ONE,TWO} from './over.js'
import {planWires,isPower} from './wires.js'
import {region,isMuslimStyle,box as obox,planes,roofAt,pieces,breaks,PROFILE} from './shapes.js'
import {skel,plan,flatColour,neighbours} from './roofs.js'
import village from '../data/szentkiralyszabadja.json'
import plotData from '../data/szentkiralyszabadja-plots.json'
import {R,C,EX,latOf,lonOf,mxOf,myOf,dirOf,basisOf,hash} from './geo.js'

let cfg,world,marks,shapes
const ELEV_MAX=12

/* ---------- small caches and loading ---------- */
class LRU{constructor(n){this.n=n;this.m=new Map()}
  get(k,make){let v=this.m.get(k);if(v!==undefined)this.m.delete(k);else v=make();this.m.set(k,v)
    if(this.m.size>this.n)this.m.delete(this.m.keys().next().value);return v}}
const vts=new LRU(14),elevs=new LRU(14)
// how much each phone may keep, by its memory step (src/memory.js)
const keepLess=m=>{const a=[[9,9,5,2,3,2,1,40,3],[6,7,4,2,2,1,1,24,2],[4,6,3,1,2,1,1,18,2]][m-1];[vts,elevs,fines,ovs,cols,bases,eyes,nets,plans].forEach((c,i)=>{c.n=a[i]});levels.n=digs.n=m>1?2:3}
const url=(t,z,x,y)=>t.replace('{z}',z).replace('{x}',x).replace('{y}',y)
async function get(u){for(let i=0;;i++){try{const r=await fetch(u)
  if(r.status===404||r.status===204)return null
  if(!r.ok)throw Error(r.status);return r}catch(e){if(i>2)throw e;await new Promise(s=>setTimeout(s,500*2**i))}}}

// Szentkiralyszabadja: building outlines traced from the municipality's own regulation plan (SZT belterulet, 2023).
// OpenStreetMap houses that match one of them are replaced, anything newer on OpenStreetMap stays.
// Only a flight to the village needs them, so the first tile there works them out. VB, the squares it lies in, is cheap and always there
const once=f=>{let v;return()=>v??=f()},VIL=once(()=>village.map(p=>p.map(([a,o])=>[mxOf(o/1e6*Math.PI/180)*16384,myOf(a/1e6*Math.PI/180)*16384])))
const VB=(()=>{let a0=1e9,a1=-1e9,o0=1e9,o1=-1e9;for(const p of village)for(const[a,o]of p){if(a<a0)a0=a;if(a>a1)a1=a;if(o<o0)o0=o;if(o>o1)o1=o}const X=o=>Math.floor(mxOf(o/1e6*Math.PI/180)*16384),Y=a=>Math.floor(myOf(a/1e6*Math.PI/180)*16384);return[X(o0),Y(a1),X(o1),Y(a0)]})()
// plots with a house on them get a garden: fence on the street side with a gate, hedge or wire on the others, a path, vegetable beds
const PLOTS=once(()=>{const M=C*Math.cos(47.057*Math.PI/180)/16384,houses=VIL().map(p=>{let a=0,b=0;for(const q of p){a+=q[0];b+=q[1]}return[a/p.length,b/p.length,p]})
  const all=plotData.map(([e,p],i)=>({e,i,g:p.map(([a,o])=>[mxOf(o/1e6*Math.PI/180)*16384,myOf(a/1e6*Math.PI/180)*16384])})),ins=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i][1]>y!==r[j][1]>y&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c}
  const segs=[],bins=new Map(),cell=v=>Math.floor(v*M/60) // fences by squares of 60 m: a double one can only be in the same or the next square
  const twice=(mx,my)=>{for(let i=cell(mx)-1;i<=cell(mx)+1;i++)for(let j=cell(my)-1;j<=cell(my)+1;j++)for(const d of bins.get(i+','+j)||[]){const dx=d[2]-d[0],dy=d[3]-d[1],q=Math.max(0,Math.min(1,((mx-d[0])*dx+(my-d[1])*dy)/(dx*dx+dy*dy)));if(Math.hypot(d[0]+dx*q-mx,d[1]+dy*q-my)*M<1.6)return true}return false}
  for(const p of all){let bx=1e9,by=1e9,cx=-1e9,cy=-1e9;for(const[u,v]of p.g){if(u<bx)bx=u;if(u>cx)cx=u;if(v<by)by=v;if(v>cy)cy=v}p.h=houses.filter(h=>h[0]>=bx&&h[0]<=cx&&h[1]>=by&&h[1]<=cy&&ins(p.g,h[0],h[1]));if(!p.h.length)continue;let big=p.h[0],ba=0;for(const h of p.h){let s=0;const r=h[2];for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j][0]-r[i][0])*(r[i][1]+r[j][1]);if(Math.abs(s)>ba){ba=Math.abs(s);big=h}}
    const n=p.g.length;let front=-1,fd=1e9;for(let i=0;i<n;i++)if(p.e>>i&1){const a=p.g[i],b=p.g[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1])*M;if(L<5)continue;const t=Math.max(.2,Math.min(.8,((big[0]-a[0])*(b[0]-a[0])+(big[1]-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2))),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,d=Math.hypot(x-big[0],y-big[1]);if(d<fd){fd=d;front=i;p.gate=[x,y,t,L]}}
    p.front=front;p.house=big
    for(let i=0;i<n;i++){const a=p.g[i],b=p.g[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1])*M;if(L<1.5)continue;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,st=p.e>>i&1
      if(!st&&twice(mx,my))continue
      const bin=cell(mx)+','+cell(my);bins.has(bin)||bins.set(bin,[]);bins.get(bin).push([a[0],a[1],b[0],b[1]]);const ty=st?0:1+(hash(p.i,i)*3|0),col=hash(p.i,77)
      if(i===front){const g=2/L,t=p.gate[2];segs.push([a,[a[0]+(b[0]-a[0])*(t-g),a[1]+(b[1]-a[1])*(t-g)],0,col],[[a[0]+(b[0]-a[0])*(t+g),a[1]+(b[1]-a[1])*(t+g)],b,0,col])}else segs.push([a,b,ty,col])}
    // beds: the free corner furthest from any house
    let x0=1e9,y0=1e9,x1=0,y1=0;for(const q of p.g){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
    p.beds=[];const f=p.g[Math.max(0,front)],f2=p.g[(Math.max(0,front)+1)%n],an=Math.atan2(f2[1]-f[1],f2[0]-f[0]),c=Math.cos(an),s=Math.sin(an);for(let q=0;q<26&&p.beds.length<2;q++){const x=x0+(x1-x0)*hash(p.i,q*2+100),y=y0+(y1-y0)*hash(p.i,q*2+101),w=(3+3*hash(p.i,q+300))/M,h=(2.2+2*hash(p.i,q+400))/M
      if([[-1,-1],[1,-1],[1,1],[-1,1]].every(([u,v])=>ins(p.g,x+(u*w*c-v*h*s)*1.25,y+(u*w*s+v*h*c)*1.25))&&p.h.every(k=>Math.hypot(k[0]-x,k[1]-y)*M>13)&&(!p.gate||Math.hypot(p.gate[0]-x,p.gate[1]-y)*M>12)&&p.beds.every(k=>Math.hypot(k[0]-x,k[1]-y)*M>12))p.beds.push([x,y,w,h,an,hash(p.i,q)])}}
  return{built:all.filter(p=>p.h.length),empty:all.filter(p=>!p.h.length),segs}})
const W2=b=>b?b.W:0
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i].y>y!==r[j].y>y&&x<(r[j].x-r[i].x)*(y-r[i].y)/(r[j].y-r[i].y)+r[i].x)c=!c;return c},mid=r=>{let a=0,b=0;for(const p of r){a+=p.x;b+=p.y}return[a/r.length,b/r.length]}
const boxed=o=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const r of o.g)for(const p of r){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}return Object.assign(o,{x0,y0,x1,y1})}
function official(out,x,y){const mine=[];for(const p of VIL()){const r=p.map(([a,b])=>({x:(a-x)*4096,y:(b-y)*4096}));if(r.every(q=>q.x<-80||q.x>4176||q.y<-80||q.y>4176))continue
    let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j].x-r[i].x)*(r[i].y+r[j].y);const m2=Math.abs(s/2)*(C*Math.cos(47.057*Math.PI/180)/16384/4096)**2;if(s<0)r.reverse()
    mine.push(boxed({p:{render_height:m2<34?2.9:m2<62?3.7:m2>900?9:5.1+(m2%7)*.2,own:1},t:3,g:[[...r,{...r[0]}]]}))}
  const keep=[];for(const f of out.building||[]){const polys=[];let sg=0;for(const r of f.g){let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j].x-r[i].x)*(r[i].y+r[j].y);if(!sg)sg=Math.sign(s)||1;s*sg>0||!polys.length?polys.push([r]):polys[polys.length-1].push(r)}
    const g=[];for(const q of polys){const[cx,cy]=mid(q[0]);if(!mine.some(m=>cx>m.x0-60&&cx<m.x1+60&&cy>m.y0-60&&cy<m.y1+60&&(inRing(m.g[0],cx,cy)||inRing(q[0],...mid(m.g[0])))))g.push(...q)}
    if(g.length)keep.push(boxed({...f,g}))}
  out.building=[...keep,...mine];out.vil=1}
// a square nobody collected: the streets of the live map get the usual width of their kind
const live=T=>{for(const f of T.transportation||[]){const p=f.p,c=p.class;if(f.t!==2||!RD.test(c)||p.w)continue;const o=p.oneway===1||p.oneway===-1;if(c==='rail'||c==='transit')p.w=1.4;else p.w=p.ramp?5:(o?ONE[c]:TWO[c])||(c==='service'&&/driveway|alley|parking_aisle/.test(p.service||'')?2.9:WIDE[p.subclass]||WIDE[c]||4);if(p.surface==='unpaved'&&/minor|service/.test(c))p.surf=2;if(c==='minor'&&p.subclass==='pedestrian'){p.surf=3;p.nos=1}}}
// crossings and traffic lights of the live map get the direction and the width of the street they lie on
function onStreet(T,ST,mk){if(T.cross||!ST)return;const X=[],P=ST.filter(f=>f.t===1&&(f.c==='crossing'||f.c==='traffic_signals'));T.cross=X;if(!P.length)return;const G=new Map(),K=v=>Math.floor(v/128);for(const f of T.transportation||[])if(f.t===2&&/^(motorway|trunk|primary|secondary|tertiary|minor|service)$/.test(f.p.class)&&f.p.brunnel!=='tunnel')for(const g of f.g)for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],s=[a.x,a.y,b.x,b.y,rwd(f)*1.1];for(let u=K(Math.min(a.x,b.x));u<=K(Math.max(a.x,b.x));u++)for(let v=K(Math.min(a.y,b.y));v<=K(Math.max(a.y,b.y));v++){const k=u+','+v;G.has(k)?G.get(k).push(s):G.set(k,[s])}}
  for(const f of P){const q=f.g[0][0];if(q.x<-40||q.y<-40||q.x>4136||q.y>4136)continue;let bd=4/mk,be=null;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const s of G.get((K(q.x)+u)+','+(K(q.y)+v))||[]){const dx=s[2]-s[0],dy=s[3]-s[1],t=Math.max(0,Math.min(1,((q.x-s[0])*dx+(q.y-s[1])*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(s[0]+dx*t-q.x,s[1]+dy*t-q.y);if(d<bd){bd=d;be=[Math.atan2(dy,dx),s[4]]}}
    if(!be){f.c='';continue}const m=f.s['crossing:markings']||f.s.crossing||'';if(f.c==='traffic_signals'||m==='traffic_signals'||f.s['crossing:signals']==='yes')Object.assign(f.s,{a:be[0],w:be[1]});if(f.c==='crossing'&&!/^(no|unmarked|informal)$/.test(m))X.push([q.x,q.y,...be]);if(f.c==='crossing'&&f.s.a!==undefined)f.c='traffic_signals'}}
const RD=/^(motorway|trunk|primary|secondary|tertiary|minor|service|track|path|busway|raceway|rail|transit)$/
const vectorTile=(z,x,y)=>vts.get(z+'/'+x+'/'+y,()=>get(url(cfg.tiles,z,x,y)).then(async r=>{
  const b=r&&await r.arrayBuffer(),has=z===14&&cfg.world?.set?.has(x+'/'+y);if(!b?.byteLength&&!has)return{none:1}
  const t=b?.byteLength?new VectorTile(new PbfReader(new Uint8Array(b))):{layers:{}},out={}
  for(const n of['landcover','landuse','water','waterway','aeroway','transportation','building','place','mountain_peak','boundary','poi','transportation_name','water_name']){
    const l=t.layers[n];if(!l)continue
    const a=out[n]=[],s=4096/l.extent
    for(let i=0;i<l.length;i++){const f=l.feature(i),g=f.loadGeometry();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9
      for(const r of g)for(const p of r){p.x*=s;p.y*=s;if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y}
      const o={p:f.properties,t:f.type,g,x0,y0,x1,y1}
      if(n==='transportation'&&o.t===2&&o.p.brunnel==='bridge'&&!/path|track|pier/.test(o.p.class)){let L=0;for(const r of g)for(let q=1;q<r.length;q++)L+=Math.hypot(r[q].x-r[q-1].x,r[q].y-r[q-1].y);o.L=L}
      a.push(o)}}
  if(z===14){const w=await collected(x,y);if(w?.s){live(out);out.transportation=(out.transportation||[]).filter(f=>f.t!==2||!RD.test(f.p.class)||f.p.brunnel==='tunnel').concat(streets(w));out.cross=w.x;out.own=1;if(!out.building&&w.b)out.building=w.b.map(([p,g])=>withBox(p,3,unpack(g)))}else live(out)}
  if(z===14)curved(onto(out.transportation,x,y),y)
  if(z===14&&x>=VB[0]&&x<=VB[2]&&y>=VB[1]&&y<=VB[3])official(out,x,y)
  return out}).catch(e=>{vts.m.delete(z+'/'+x+'/'+y);throw e}))

// Overture Maps: the same buildings with their real roof forms, colours, materials and parts. If it does not answer, the simple ones stay
const ovs=new LRU(4);let ovP=null
const overture=(z,x,y)=>ovs.get(x+'/'+y,()=>(async()=>{const w=await collected(x,y);if(w?.b){const t=cfg.tall?.set.has(x+'/'+y)?await inTime(fetch(cfg.tall.url+x+'_'+y+'.gz?v='+cfg.tall.v).then(gunzip).catch(()=>null),4000):null;return w.b.map(([p,g],i)=>{const m=t?.length===w.b.length&&t[i]?t[i]/2:0,k=p.render_height;return withBox({ov:1,...p,...(m&&k&&Math.abs(k-5)>.01?{render_height:m}:{mh:m})},3,unpack(g))})}let b;if(cfg.ov.includes('{z}')){const r=await get(url(cfg.ov,z,x,y));b=r&&await r.arrayBuffer()}else{ovP??=new PMTiles(cfg.ov);b=(await ovP.getZxy(z,x,y))?.data}
    return b&&b.byteLength?readBuildings(b):[]})().catch(e=>{ovs.m.delete(x+'/'+y);return null}))
const inTime=(p,ms)=>Promise.race([p,new Promise(s=>setTimeout(()=>s(null),ms))])
// the files of the collector (docs/world): one for each map square of the places in data/collect.json, small enough for a phone in the middle of a big city
const gunzip=async r=>{if(!r.ok)throw Error(r.status);const b=new Uint8Array(await r.arrayBuffer());return b[0]===31&&b[1]===139?new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):b}
const cols=new LRU(6),collected=(x,y)=>cfg.world?.set?.has(x+'/'+y)?cols.get(x+'/'+y,()=>(async()=>{const r=await fetch(cfg.world.url+x+'_'+y+'.gz?v='+cfg.world.v);if(!r.ok)throw Error(r.status);const b=new Uint8Array(await r.arrayBuffer());return JSON.parse(b[0]===31&&b[1]===139?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(b))})().catch(e=>{cols.m.delete(x+'/'+y);return null})):null
// streets and rails of a collected square, in the form of the map tiles
const streets=w=>w.s.map(([c,wd,fl,ln,sf,g])=>{const o=withBox({class:SC[c],w:wd/10,oneway:fl&2?1:0,brunnel:fl&1?'bridge':undefined,nos:fl&4?1:0,wire:fl&8?1:0,lanes:ln,surf:sf},2,unpack([g]));if(fl&1&&c>1){let L=0;for(const r of o.g)for(let q=1;q<r.length;q++)L+=Math.hypot(r[q].x-r[q-1].x,r[q].y-r[q-1].y);o.L=L}return o})
class Capped extends FetchSource{getBytes(o,l,...r){return l>cfg.big?Promise.reject(Error('too big')):super.getBytes(o,l,...r)}}
const bases=new LRU(3);let baP=null
const base13=(x,y)=>bases.get(x+'/'+y,()=>(async()=>{let b;if(cfg.ba.includes('{z}')){const r=await get(url(cfg.ba,13,x,y));b=r&&await r.arrayBuffer()}else{baP??=new PMTiles(new Capped(cfg.ba));b=(await baP.getZxy(13,x,y))?.data}
    return b&&b.byteLength?readSmall(b):[]})().catch(e=>{if(e.message!=='too big')bases.m.delete(x+'/'+y);return null}))
const street=async(x,y)=>{const w=await collected(x,y);if(w)return w.i.map(([c,h,s,t,g])=>({c,h,s,t,g:unpack(g)}));const l=await base13(x>>1,y>>1);return l&&cut(l,x,y)}
// the picture of a whole detail tile, read as numbers: roof colours, and where trees stand
const eyes=new LRU(2),eye=(z,x,y,land,low)=>eyes.get(x+'/'+y,()=>(async()=>{const s=photoOf(land,z,x,y)||EOX,sat=s===EOX,up=sat?0:low?1:2,n=2**up,N=n*256,c=new OffscreenCanvas(N,N),g=c.getContext('2d',{willReadFrequently:true}),one=async(i,j)=>{const r=await fetch(cfg.sat?url(cfg.sat,z+up,x*n+i,y*n+j):picUrl(s,z+up,x*n+i,y*n+j));if(!r.ok)throw Error(r.status);const b=await createImageBitmap(await r.blob());g.drawImage(b,i*256,j*256,256,256);b.close()}
    const l=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)l.push(one(i,j));await Promise.all(l);const d=g.getImageData(0,0,N,N).data;c.width=c.height=0;return{d,N,sat,gain:s.gain,at:(px,py)=>{const i=((Math.max(0,Math.min(4095,py))/4096*N|0)*N+(Math.max(0,Math.min(4095,px))/4096*N|0))*4;return[d[i],d[i+1],d[i+2]]}}})().catch(e=>{eyes.m.delete(x+'/'+y);return null}))
const leafy=(c,sat)=>{const l=(c[0]*.3+c[1]*.6+c[2]*.1);return sat?l<54&&c[1]>=c[0]&&c[1]>c[2]+4:l<104&&l>18&&c[1]>=c[0]+2&&c[1]>c[2]+7},blank=c=>c[0]>250&&c[1]>250&&c[2]>250||c[0]+c[1]+c[2]<6

// one canvas for each size, used again and again: iPhones are slow to give back the memory of canvases that are thrown away
const CV={},pixels=(im,n)=>{const g=CV[n]??=new OffscreenCanvas(n,n).getContext('2d',{willReadFrequently:true});g.clearRect(0,0,n,n);g.drawImage(im,0,0,n,n);im.close();return g.getImageData(0,0,n,n).data}
let store=null,puts=0,okE=0,badE=0;try{store=caches.open('whoosh-heights-1')}catch(e){}
async function keep(u){const c=store&&await store.catch(()=>null);if(!c)return get(u);const h=await c.match(u).catch(()=>null);if(h)return h;const r=await get(u);if(r){c.put(u,r.clone()).catch(()=>{});if(++puts%60===0)c.keys().then(k=>{for(let i=0;i<k.length-1000;i++)c.delete(k[i])}).catch(()=>{})}return r}
const elevTile=(z,x,y)=>elevs.get(z+'/'+x+'/'+y,()=>keep(url(cfg.elev,z,x,y)).then(async r=>{
  okE++;if(!r)return null
  const im=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),d=pixels(im,256),h=new Float32Array(65536)
  for(let i=0;i<65536;i++)h[i]=Math.max(0,d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768)
  return h}).catch(e=>{if(!okE&&++badE>5)return null;elevs.m.delete(z+'/'+x+'/'+y);throw e})) // no network: fail, the game asks again later. Heights blocked from the start: fly over flat land

async function grid(tile,ez,Z,z,x,y,none){ // sampler in world mercator 0..1, from pictures of Z x Z heights
  const O=Z-1,k=2**(z-ez),ex=Math.floor(x/k),ey=Math.floor(y/k),n=2**ez
  // tiles at the rim of a height picture also need its neighbours, otherwise the ground has a step there
  const L=x%k===0?-1:0,Rt=(x+1)%k===0?1:0,Tp=y%k===0?-1:0,Bt=(y+1)%k===0?1:0,nb=Array(9).fill(null),load=[];for(let b=Tp;b<=Bt;b++)for(let a=L;a<=Rt;a++){if(ey+b<0||ey+b>=n)continue;load.push(tile(ez,((ex+a)%n+n)%n,ey+b).then(h=>{nb[(b+1)*3+a+1]=h},e=>{if(!a&&!b)throw e}))}
  await Promise.all(load);const h=nb[4];if(!h)return none?null:()=>0
  const px=(i,j)=>{const a=i<0?-1:i>O?1:0,b=j<0?-1:j>O?1:0;if(a||b){const q=nb[(b+1)*3+a+1];if(q)return q[(j-b*Z)*Z+i-a*Z];i=i<0?0:i>O?O:i;j=j<0?0:j>O?O:j}return h[j*Z+i]}
  return(mx,my)=>{let u=(mx*n-ex)*Z-.5,v=(my*n-ey)*Z-.5
    u=u<-1?-1:u>Z-.001?Z-.001:u;v=v<-1?-1:v>Z-.001?Z-.001:v
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    if(i<0||j<0||i>=O||j>=O)return(px(i,j)*(1-a)+px(i+1,j)*a)*(1-b)+(px(i,j+1)*(1-a)+px(i+1,j+1)*a)*b
    const o=j*Z+i;return(h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[o+Z]*(1-a)+h[o+Z+1]*a)*b}}
// Fine heights: national laser scans, put together by Mapterhorn. Used only where they cover the ground: cfg.fine has one bit for each zoom 12 square.
// The two sources meet softly: the weight goes from 0 to 1 across one square, and is the same at every zoom
const fines=new LRU(8),fineTile=(z,x,y)=>fines.get(z+'/'+x+'/'+y,()=>keep(url(cfg.fineUrl,z,x,y)).then(async r=>{if(!r)return null
  const im=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),d=pixels(im,512),h=new Float32Array(262144);for(let i=0;i<262144;i++)h[i]=Math.max(0,d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768);return h}).catch(e=>{fines.m.delete(z+'/'+x+'/'+y);return null}))
const covered=(x,y)=>{if(y<0||y>4095)return 0;const i=y*4096+(x&4095);return cfg.fine[i>>3]>>(i&7)&1},corner=(x,y)=>covered(x-1,y-1)&covered(x,y-1)&covered(x-1,y)&covered(x,y)
const share=(mx,my)=>{const u=mx*4096,v=my*4096,i=Math.floor(u),j=Math.floor(v),a=ss(0,1,u-i),b=ss(0,1,v-j);return(corner(i,j)*(1-a)+corner(i+1,j)*a)*(1-b)+(corner(i,j+1)*(1-a)+corner(i+1,j+1)*a)*b}
// 0 no fine heights in this tile, 1 only fine heights, .5 both
function fineIn(z,x,y){if(!cfg.fine||z<10)return 0;const k=4096/2**z,x0=Math.floor(x*k+1e-9),x1=Math.ceil((x+1)*k-1e-9),y0=Math.floor(y*k+1e-9),y1=Math.ceil((y+1)*k-1e-9);let on=0,off=0;for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)corner(i,j)?on++:off++;return!on?0:off?.5:1}
// Where no laser scan exists, the heights come from satellites. These saw the roofs of a city, not its streets: src/bare.js takes the houses out of the ground.
// One piece of land is worked out for each square of zoom 12 to 14, finer squares use the one of zoom 14. All of them read the same zoom 12 pictures, so they agree at their edges
const RIM=4,bares=new LRU(6),bareOf=(z,x,y)=>bares.get(z+'/'+x+'/'+y,()=>(async()=>{
  // usual height of the houses (zoom 16 squares), two squares more on each side
  const k=2**(16-z),W=k+4,hs=new Float32Array(W*W),near=new Map(),at=(i,j)=>[((x*k+i-2)%65536+65536)%65536,y*k+j-2];for(let j=0;j<W;j+=W-1)for(let i=0;i<W;i+=W-1){const[a,b]=at(i,j),q=(a>>8)+'/'+(b>>8);if(!near.has(q))near.set(q,usual(a>>8,b>>8))}
  for(const[q,p]of near)near.set(q,await p);let town=0;for(let j=0;j<W;j++)for(let i=0;i<W;i++){const[a,b]=at(i,j),h=near.get((a>>8)+'/'+(b>>8));if(h&&(hs[j*W+i]=h[(b&255)*256+(a&255)]/2)>2)town=1}
  if(!town)return null
  const n=2**(12-z)*256,m=C*Math.cos(latOf((y+.5)/2**z))/1048576,pad=reach(m)+RIM,N=n+2*pad,X=x*n-pad,Y=y*n-pad,A=new Float32Array(N*N),B=new Float32Array(N*N).fill(NaN),jobs=[]
  for(let ty=Math.max(0,Y>>8);ty<=Math.min(4095,(Y+N-1)>>8);ty++)for(let tx=X>>8;tx<=(X+N-1)>>8;tx++){const each=f=>{for(let j=Math.max(Y,ty*256);j<Math.min(Y+N,ty*256+256);j++)for(let i=Math.max(X,tx*256);i<Math.min(X+N,tx*256+256);i++)f((j-Y)*N+i-X,i-tx*256,j-ty*256)},wx=(tx+4096)%4096
    jobs.push(elevTile(12,wx,ty).then(h=>h&&each((o,i,j)=>{A[o]=h[j*256+i]})),cfg.fineUrl&&fineTile(12,wx,ty).then(h=>h&&each((o,i,j)=>{const q=(j*512+i)*2;B[o]=(h[q]+h[q+1]+h[q+512]+h[q+513])/4})))}
  await Promise.all(jobs);for(let i=0;i<N*N;i++)if(B[i]!==B[i])B[i]=A[i] // the second survey did not answer: the first one alone
  const h=bare(A,B,N,m,hs,W,i=>(i-pad+.5)/16+1.5),S=1048576
  return(mx,my)=>{const u=mx*S-X-.5,v=my*S-Y-.5,i=Math.floor(u),j=Math.floor(v);if(i<pad-RIM||j<pad-RIM||i>N-pad+RIM-2||j>N-pad+RIM-2)return NaN;const a=u-i,b=v-j,o=j*N+i;return(h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[o+N]*(1-a)+h[o+N+1]*a)*b}})().catch(e=>{bares.m.delete(z+'/'+x+'/'+y);throw e}))
async function seen(z,x,y){const k=2**Math.max(0,z-14),[A,G]=await Promise.all([grid(elevTile,Math.min(ELEV_MAX,Math.max(0,z-2)),256,z,x,y),z<12||!cfg.high?null:bareOf(Math.min(14,z),Math.floor(x/k),Math.floor(y/k))]);return G?(mx,my)=>{const h=G(mx,my);return h===h?h:A(mx,my)}:A}
async function heights(z,x,y){const f=fineIn(z,x,y);if(!f)return seen(z,x,y)
  const[A,F]=await Promise.all([f<1?seen(z,x,y):null,grid(fineTile,Math.min(cfg.low||z<14?12:13,z-2),512,z,x,y,1)]);if(!F)return A||seen(z,x,y)
  return A?(mx,my)=>{const k=share(mx,my);return k<=0?A(mx,my):k>=1?F(mx,my):A(mx,my)*(1-k)+F(mx,my)*k}:F}

export const bright=(rgb,k)=>rgb.map(v=>Math.max(0,Math.min(255,v*k)))

// true where a hand-built landmark stands, so the map's own version is left out
function atMark(mx,my,only,pad=0){const k=C*Math.cos(latOf(my));for(const m of marks){if(only&&!m[6])continue;const e=(mx-m[0])*k,n=(m[1]-my)*k
  if(m[3]){const s=Math.sin(m[5]),c=Math.cos(m[5]);if(Math.abs(e*c-n*s)<m[3]+pad&&Math.abs(e*s+n*c)<m[4])return true}else if(e*e+n*n<m[2]*m[2])return true}return false}
/* ---------- ground painter ---------- */
const WATER='#1cb4f5',FLATS='#1cb4c2' // land that the map draws inside the sea: it falls dry at low tide. The ground shader knows this colour
// one colour for each kind of field. flowers.js finds the crop by its colour, so the greens have less blue than any meadow
const FIELDS=['#e3cd76','#abd040','#88bc38','#d6bb62','#c9c46c','#7cb432','#bb9870','#dcc88a','#efdc3c','#9ac63e']
const COVER={wood:'#3f8f49',grass:'#97c95e',farmland:'#d6cb7c',ice:'#f0f7fb',sand:'#ecd9a4',wetland:'#86b888',rock:'#b9b1ab'}
const SUB={scrub:'#86ad5e',heath:'#b3a56c',meadow:'#a6cd66',grassland:'#a9c968',vineyard:'#9cb85f',orchard:'#a4cc68',allotments:'#a9c574',marsh:'#8fb27a',park:'#93cc62',golf_course:'#8ccb5c'}
const USE={residential:'#e9dfc4',suburb:'#e9dfc4',neighbourhood:'#e9dfc4',quarter:'#e9dfc4',commercial:'#eddccb',retail:'#eddccb',industrial:'#d9d2dc',railway:'#c9c2cc',garages:'#d9d2dc',cemetery:'#9cc982',hospital:'#ffcdd5',school:'#ffe9a0',university:'#ffe9a0',college:'#ffe9a0',kindergarten:'#ffe9a0',library:'#ffe9a0',military:'#d8d6a4',stadium:'#a5d47c',pitch:'#63bd62',track:'#ff8d63',playground:'#ffb9e0',zoo:'#a6d47c',theme_park:'#ffc4e6',dam:'#d5cfd8',quarry:'#d9c0a4',bus_station:'#ddd0ee'}
const ROAD={ // real width in m, smallest width in px, fill, edge, first zoom
  motorway:[17,2.2,'#ff8420','#c95600',5],trunk:[14,2,'#ffa22b','#cf7200',6],primary:[12,1.7,'#ffd03a','#d29500',7],
  secondary:[10,1.4,'#ffe685','#cfae45',9],tertiary:[9,1.1,'#dcd4ea','#a99dc6',11],minor:[7,.8,'#d5cce5','#a99dc6',12],
  service:[4.5,.5,'#cdc4de','#ada2c8',14],track:[3,.6,'#e2b46a',0,14],path:[2.4,.5,'#ffe3b0',0,15],
  rail:[4,.9,'#7a6a90',0,9],transit:[3,.7,'#a08fb8',0,13],busway:[7,.8,'#d5cce5','#b9aed3',12],raceway:[9,1,'#ff9db0','#c25',12]}
const ASPH={motorway:'#b7b2c0',trunk:'#bcb7c4',primary:'#c2bdca',secondary:'#c8c3d0',tertiary:'#cec9d6',minor:'#d1cbd8',service:'#cbc5d2',busway:'#d1cbd8',track:'#cfae78',path:'#e6d6b0'}
const ORDER=['path','track','service','minor','raceway','busway','tertiary','secondary','primary','trunk','motorway','transit','rail']
// width of a street in metres, divided by the 1.1 the painter adds for map tiles without a measured width
const rwd=f=>f.p.w?(f.p.class==='rail'?3.2:f.p.class==='transit'?2.4:f.p.w)/1.1:ROAD[f.p.class]?.[0]||3
const SUN=[.62,.5] // baked shadow direction, east and north, away from the sun

function ringPath(rings,sx,sy,k){const p=new Path2D();for(const r of rings){if(r.length<4)continue
  for(let i=0;i<r.length;i+=2){const x=(mxOf(r[i]/50*Math.PI/180)-sx)*k,y=(myOf(r[i+1]/50*Math.PI/180)-sy)*k;i?p.lineTo(x,y):p.moveTo(x,y)}}return p}

function ground(g,S,z,x,y){ // climate wash
  const n=2**z,W=z<5?64:z<10?24:8,c=new OffscreenCanvas(W,W),q=c.getContext('2d'),im=q.createImageData(W,W)
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const la=latOf((y+(j+.5)/W)/n)*57.29578,lo=lonOf((x+(i+.5)/W)/n)*57.29578,k=climate(la,lo),o=(j*W+i)*4
    im.data[o]=k[0];im.data[o+1]=k[1];im.data[o+2]=k[2];im.data[o+3]=255}
  q.putImageData(im,0,0);g.imageSmoothingEnabled=true;g.drawImage(c,0,0,S,S)}

/* ---------- coloured country map for the races ---------- */
const LAND=['#f2856d','#f8cf57','#8fd06f','#b79ce8','#f7ab52','#f49cc2','#62c9ae','#e3cf9f'];let geo=null
function countryMap(g,S,z,x,y,al){if(!geo){const A=shapes.a.map(d=>{const p=new Float64Array(d.length);let a=0,b=0;for(let i=0;i<d.length;i+=2){a+=d[i];b+=d[i+1];p[i]=mxOf(a/shapes.u*Math.PI/180);p[i+1]=myOf(Math.max(-85.05,Math.min(85.05,b/shapes.u))*Math.PI/180)}return p}),box=l=>{let a=9,b=9,c=-9,d=-9;for(const p of l)for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1])}return[a,b,c,d]}
    geo={A,C:shapes.c.flatMap(([n,k,rs])=>rs.map(r=>({k,r,b:box(r.map(a=>A[a<0?~a:a]))}))),B:shapes.b.map(i=>({p:A[i],b:box([A[i]])}))}}
  const n=2**z,k=S*n,sx=x/n,sy=y/n,e=.0004+2/k,see=b=>b[2]>sx-e&&b[0]<sx+1/n+e&&b[3]>sy-e&&b[1]<sy+1/n+e,c=new OffscreenCanvas(S,S),q=c.getContext('2d'),paths=LAND.map(()=>[]);q.lineJoin='round'
  for(const s of geo.C){if(!see(s.b))continue;const p=new Path2D();let first=1;for(const a of s.r){const v=geo.A[a<0?~a:a],m=v.length;for(let i=0;i<m;i+=2){const j=a<0?m-2-i:i,X=(v[j]-sx)*k,Y=(v[j+1]-sy)*k;first?p.moveTo(X,Y):p.lineTo(X,Y);first=0}}p.closePath();paths[s.k].push(p)}
  const wd=Math.min(400,Math.max(z<5?0:3,.05/360*k)) // coasts here are simpler than the real water, so every land reaches out a little below it
  if(wd)paths.forEach((l,i)=>{q.strokeStyle=LAND[i];q.lineWidth=wd;for(const p of l)q.stroke(p)});
  paths.forEach((l,i)=>{q.fillStyle=LAND[i];for(const p of l)q.fill(p)});g.globalAlpha=al;g.drawImage(c,0,0);g.globalAlpha=1
  const b=new Path2D();for(const s of geo.B){if(!see(s.b))continue;for(let i=0;i<s.p.length;i+=2)i?b.lineTo((s.p[i]-sx)*k,(s.p[i+1]-sy)*k):b.moveTo((s.p[i]-sx)*k,(s.p[i+1]-sy)*k)}return b}
const frontier=(g,b,z,S)=>{const u=S/512;g.lineJoin=g.lineCap='round';g.strokeStyle='#5a4a7a';g.lineWidth=(z<4?2:z<7?4.6:7)*u;g.globalAlpha=.55;g.stroke(b);g.globalAlpha=1;g.strokeStyle='#ffffff';g.lineWidth=(z<4?1.2:z<7?2.8:4.2)*u;g.stroke(b)}

// which way the water runs: rivers on the map are drawn from the spring to the mouth, so every line knows it. A small picture per tile: direction, and where there is a river
const FS=48;function flow(T,z,mpp,sc,ox,oy,S,vis,add){const seg=[],pad=Math.max(S*.6,700/mpp),c=new OffscreenCanvas(FS,FS),q=c.getContext('2d',{willReadFrequently:true}),k=FS/S;q.scale(k,k);q.strokeStyle=q.fillStyle='#fff';q.lineCap='round'
  for(const f of T.waterway||[]){if(f.t!==2||f.p.brunnel==='tunnel'||f.p.class!=='river'&&(z<14||!vis(f)))continue;const p=new Path2D();add(p,f);q.lineWidth=Math.max(1.6/k,(f.p.class==='river'?70:14)/mpp);q.stroke(p)
    for(const r of f.g)for(let i=1;i<r.length;i++){const ax=r[i-1].x*sc-ox,ay=r[i-1].y*sc-oy,dx=r[i].x*sc-ox-ax,dy=r[i].y*sc-oy-ay,l=Math.hypot(dx,dy);if(l<.5||Math.max(ax,ax+dx)<-pad||Math.min(ax,ax+dx)>S+pad||Math.max(ay,ay+dy)<-pad||Math.min(ay,ay+dy)>S+pad)continue;seg.push([ax,ay,dx,dy,l*l,dx/l,dy/l,f.p.class==='river'?3:1])}}
  if(!seg.length)return null
  for(const f of T.water||[])if(f.t===3&&f.p.class==='river'&&f.p.brunnel!=='tunnel'&&vis(f)){const p=new Path2D();add(p,f);q.fill(p)}
  const im=q.getImageData(0,0,FS,FS).data,o=new Uint8Array(FS*FS*4),st=Math.ceil(seg.length/500);let any=0
  for(let j=0;j<FS;j++)for(let i=0;i<FS;i++){const n=(j*FS+i)*4,a=im[n+3];if(!a)continue;any=1;const x=(i+.5)/k,y=(j+.5)/k;let X=0,Y=0
    for(let s=0;s<seg.length;s+=st){const g=seg[s],t=Math.max(0,Math.min(1,((x-g[0])*g[2]+(y-g[1])*g[3])/g[4])),ex=x-g[0]-t*g[2],ey=y-g[1]-t*g[3],w=g[7]/(ex*ex+ey*ey+(8/k)**2)**1.5;X+=g[5]*w;Y+=g[6]*w}
    const l=Math.hypot(X,Y)||1;o[n]=127.5+127*X/l;o[n+1]=127.5+127*Y/l;o[n+2]=a;o[n+3]=255}
  // the empty pixels next to the river take its direction, so its edge does not shiver
  if(any)for(let r=0;r<2;r++){const p=o.slice();for(let j=0;j<FS;j++)for(let i=0;i<FS;i++){const n=(j*FS+i)*4;if(p[n+3])continue;let X=0,Y=0,m=0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+u,b=j+v;if(a<0||b<0||a>=FS||b>=FS)continue;const e=(b*FS+a)*4;if(p[e+3]){X+=p[e];Y+=p[e+1];m++}}if(m){o[n]=X/m;o[n+1]=Y/m;o[n+3]=255}}}
  return any?o:null}
// houses in the middle of a town, where they fill more than a quarter of the ground
function denseOf(T,lat){if(T.dense||T.vil||!T.building)return;const G=20,A=new Float32Array(G*G),um=C*Math.cos(lat)/2**14/4096,ar=f=>{let a=0;for(const r of f.g)for(let i=1;i<r.length;i++)a+=r[i-1].x*r[i].y-r[i].x*r[i-1].y;return Math.abs(a)/2},at=f=>{const i=Math.floor((f.x0+f.x1)/8192*G),j=Math.floor((f.y0+f.y1)/8192*G);return i<0||j<0||i>=G||j>=G?-1:j*G+i};for(const f of T.building)if(f.t===3&&!f.p.part){const k=at(f);if(k>=0)A[k]+=ar(f)}const cell=(4096/G)**2;T.dense=T.building.filter(f=>f.t===3&&A[at(f)]>cell*.27)}
// the banks of this square (shore.js). y: its number from north to south at zoom 14
const shoreIn=(T,y)=>{if(T.shore)return T.shore;const lat=latOf((y+.5)/16384);denseOf(T,lat);return shoreOf(T,C*Math.cos(lat)/16384/4096,rwd)}
async function paint(z,x,y,S,map,pol){const rc=c=>map?ROAD[c][2]:ASPH[c]||ROAD[c][2],re=c=>map?ROAD[c][3]:ROAD[c][3]&&'#9b95a8'
  const vt=z<5?null:await vectorTile(Math.min(z,14),x>>Math.max(0,z-14),y>>Math.max(0,z-14)),c0=performance.now()
  const cv=new OffscreenCanvas(S,S),g=cv.getContext('2d',{alpha:false}),labels=[]
  ground(g,S,z,x,y);g.lineJoin='round'
  const vz=Math.min(z,14),k=2**(z-vz),vx=Math.floor(x/k),vy=Math.floor(y/k),T=z<5?null:await vectorTile(vz,vx,vy)
  if(!T||T.none){ // far away: built-in world outline, no download
    const n=2**z,k=S*n,sx=x/n,sy=y/n
    const land=ringPath(world.land,sx,sy,k),inv=new Path2D();inv.rect(-9,-9,S+18,S+18);inv.addPath(land)
    g.fillStyle=COVER.ice;g.fill(ringPath(world.ice,sx,sy,k))
    if(pol)frontier(g,countryMap(g,S,z,x,y,.95),z,S);else{g.strokeStyle='#ffffff66';g.lineWidth=1;g.stroke(ringPath(world.borders,sx,sy,k))}
    g.strokeStyle=WATER;g.lineWidth=(z<3?.6:1.3)*(pol?.6:1);g.stroke(ringPath(world.rivers,sx,sy,k))
    g.fillStyle=WATER;g.fill(inv,'evenodd');g.fill(ringPath(world.lakes,sx,sy,k))
    g.strokeStyle='#fff0b8';g.lineWidth=z<3?.8:1.6;g.stroke(land)
    return{bm:cv.transferToImageBitmap(),labels,thin:[],cpu:performance.now()-c0}}
  const sc=S*k/4096,ox=(x-vx*k)*S,oy=(y-vy*k)*S
  const lat=latOf((y+.5)/2**z),mpp=C*Math.cos(lat)/2**z/S
  const pad=(40/mpp+6)/sc,bx0=ox/sc-pad,by0=oy/sc-pad,bx1=(ox+S)/sc+pad,by1=(oy+S)/sc+pad
  const vis=f=>f.x1>bx0&&f.x0<bx1&&f.y1>by0&&f.y0<by1
  // every closed outline is drawn into a path of its own first: Chrome gets slower and slower when thousands of them are closed in one path
  const add=(p,f,dx=0,dy=0)=>{const own=f.t===3;for(const r of f.g){const q=own?new Path2D():p;for(let i=0;i<r.length;i++){const a=r[i].x*sc-ox+dx,b=r[i].y*sc-oy+dy;if(!i)q.moveTo(a,b);else if(own&&i===r.length-1)q.closePath();else q.lineTo(a,b)}if(own)p.addPath(q)}}
  const group=(l,key,ok)=>{const m=new Map();for(const f of T[l]||[]){if(!vis(f)||(ok&&!ok(f)))continue;const q=key(f);if(q==null)continue;let p=m.get(q);if(!p)m.set(q,p=new Path2D());add(p,f)}return m}

  // land cover, big things first
  const use=group('landuse',f=>f.p.class,f=>f.t===3)
  for(const c of['residential','suburb','neighbourhood','quarter','military','industrial','commercial','retail','railway','university','college','hospital','school'])if(use.has(c)){g.fillStyle=T.vil&&c==='residential'?'#b7d97e':USE[c];g.fill(use.get(c))}
  // small houses stand in a garden
  if(!T.vil&&z>=14&&T.building){const q=new Path2D(),um=mpp*sc;let any=0;for(const f of T.building){if(f.t!==3||!vis(f))continue;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const v of f.g[0]){a=Math.min(a,v.x);c=Math.max(c,v.x);b=Math.min(b,v.y);d=Math.max(d,v.y)}if(Math.hypot(c-a,d-b)*um<27){add(q,f);any=1}}if(any){g.strokeStyle=g.fillStyle='#b4d67a';g.lineWidth=15/mpp;g.stroke(q)}}
  // in the middle of a town the ground between the houses is paved, not grass
  if(!T.vil&&z>=14&&T.building){denseOf(T,lat)
    if(T.dense.length){const q=new Path2D();for(const f of T.dense)if(vis(f))add(q,f);g.strokeStyle=g.fillStyle='#c2aec2';g.lineJoin='round';g.lineWidth=22/mpp;g.stroke(q);g.fill(q)}}
  const cover=group('landcover',f=>f.p.class,f=>f.t===3)
  if(cover.has('farmland')){const p=cover.get('farmland');g.fillStyle=COVER.farmland;g.globalAlpha=.75;g.fill(p);g.globalAlpha=1
    if(z>=10){ // patchwork fields, fixed to the real ground
      g.save();g.clip(p);const cell=z>=13?230:z>=12?460:920,pal=FIELDS
      const w=S*mpp,X0=x*w,Y0=y*w,a=.42,ca=Math.cos(a),sa=Math.sin(a),t=(X,Y)=>[X*ca+Y*sa,-X*sa+Y*ca]
      const cs=[t(X0,Y0),t(X0+w,Y0),t(X0,Y0+w),t(X0+w,Y0+w)],u0=Math.floor(Math.min(...cs.map(c=>c[0]))/cell),u1=Math.max(...cs.map(c=>c[0]))/cell,v0=Math.floor(Math.min(...cs.map(c=>c[1]))/cell/1.7),v1=Math.max(...cs.map(c=>c[1]))/cell/1.7
      if((u1-u0)*(v1-v0)<6000){g.translate(-X0/mpp,-Y0/mpp);g.rotate(a)
        for(let i=u0;i<=u1;i++)for(let j=v0;j<=v1;j++){const h=hash(i,j);g.fillStyle=pal[h*10|0];g.globalAlpha=.85;const off=(hash(i,7)*cell)/mpp
          const X=i*cell/mpp,Y=j*cell*1.7/mpp+off,Wd=cell/mpp,Hd=cell*1.7/mpp;g.fillRect(X,Y,Wd,Hd)
          if(z>=14){g.globalAlpha=z>=18?.12:.16;g.fillStyle='#7a6a00';const st=z>=18?.8/mpp:Math.max(6/mpp,3);if(h*17%1>.4)for(let q=st;q<Wd;q+=st*2)g.fillRect(X+q,Y,st*.7,Hd)}}}
      g.restore();g.globalAlpha=1}}
  for(const c of['grass','wetland','sand','rock','wood','ice'])if(cover.has(c)){g.fillStyle=COVER[c];g.fill(cover.get(c))}
  const sub=group('landcover',f=>SUB[f.p.subclass]&&f.p.class!=='wood'?f.p.subclass:null,f=>f.t===3)
  for(const[k,p]of sub){g.fillStyle=SUB[k];g.fill(p);if(z>=14&&(k==='vineyard'||k==='orchard')){g.save();g.clip(p);g.rotate(.42);const st=(k==='vineyard'?2.4:7)/mpp,q=Math.max(st,3),w=S*mpp,o0=(((x*w*Math.cos(.42)+y*w*Math.sin(.42))/mpp)%q+q)%q;g.fillStyle=k==='vineyard'?'#c7ab7c':'#b9d57e';g.globalAlpha=.75;for(let i=-o0-q;i<S*1.5;i+=q)g.fillRect(i,-S,q*.45,S*3);g.restore();g.globalAlpha=1}}
  if(cover.has('wood')&&z>=12){g.save();g.clip(cover.get('wood'));const st=z>=15?22/mpp:Math.max(10,40/mpp),w=S*mpp // leafy blobs
    for(let i=0;i<S/st+1;i++)for(let j=0;j<S/st+1;j++){const a=Math.round(x*w/(st*mpp))+i,b=Math.round(y*w/(st*mpp))+j,h=hash(a,b);g.fillStyle=h>.72?'#33803f':h>.45?'#4d9c50':h>.2?'#5fa957':'#417f55';g.globalAlpha=.55;g.beginPath();g.arc((i+h)*st,(j+hash(b,a))*st,st*(.25+h*.3),0,7);g.fill()}
    g.restore();g.globalAlpha=1}
  for(const c of['cemetery','stadium','zoo','theme_park','playground','pitch','track'])if(use.has(c)){g.fillStyle=USE[c];g.fill(use.get(c));if(c==='pitch'&&z>=15){g.strokeStyle='#fff';g.lineWidth=.5/mpp;g.stroke(use.get(c))}}

  if(T.vil&&z>=14){const n14=2**14,X=q=>(q[0]-vx)*4096*sc-ox,Y=q=>(q[1]-vy)*4096*sc-oy,poly=g0=>{g.beginPath();g0.forEach((q,i)=>i?g.lineTo(X(q),Y(q)):g.moveTo(X(q),Y(q)));g.closePath()},see=g0=>g0.some(q=>X(q)>-S&&X(q)<2*S&&Y(q)>-S&&Y(q)<2*S)
    const lawn=['#9ccc60','#a8d46a','#90c457','#b1d874','#a2cf66','#96c860']
    for(const p of PLOTS().empty)if(see(p.g)){poly(p.g);g.fillStyle='#b3d06f';g.fill()}
    for(const p of PLOTS().built){if(!see(p.g))continue;poly(p.g);g.fillStyle=lawn[hash(p.i,5)*6|0];g.fill();if(z<15)continue
      if(p.gate){g.strokeStyle=hash(p.i,8)>.5?'#efe2cd':'#d9d2e4';g.lineCap='round';g.lineWidth=2.4/mpp;g.beginPath();g.moveTo(X(p.gate),Y(p.gate));g.lineTo(X(p.house),Y(p.house));g.stroke()}
      if(z>=16)for(const[a,b,w,h,an,k]of p.beds){const pw=w*4096*sc,ph=h*4096*sc;g.save();g.translate(X([a,b]),Y([a,b]));g.rotate(an);g.fillStyle='#a9713f';g.fillRect(-pw,-ph,pw*2,ph*2);const rows=Math.max(2,Math.round(h*2/(1.1/(C*Math.cos(47.057*Math.PI/180)/16384))));for(let r=0;r<rows;r++){g.fillStyle=['#3fae49','#6cc644','#e8483c','#f6b32c','#58b85a'][(r+k*9|0)%5];if(z<18)g.fillRect(-pw*.94,-ph+ph*2*(r+.28)/rows,pw*1.88,ph*2*.42/rows);else{const rr=ph*.34/rows*1.5,yy=-ph+ph*2*(r+.5)/rows,n=Math.floor(pw*1.86/(rr*2.3));for(let q=0;q<n;q++){g.beginPath();g.arc(-pw*.93+rr*1.15+q*rr*2.3,yy,rr*(.8+.35*hash(q,r)),0,7);g.fill()}}}g.restore()}}}

  const fr=pol?countryMap(g,S,z,x,y,pol<1?z<7?.8:pol:z<10?.92:.6):null
  // the strip between the tides: a little more red for every step nearer to the shore, up to 55 m out. The ground shader reads it.
  // Dead straight north-south or east-west lines are cuts between map tiles or quays, not beaches. Town centres and docks keep their water
  const shore=(g,oc)=>{const p=new Path2D();let any=0;for(const f of T.water){if(f.p.class!=='ocean'||!vis(f))continue;for(const r of f.g){let on=0;for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y);if((dx<.5&&dy>12)||(dy<.5&&dx>12)||Math.max(a.x,b.x)<bx0||Math.min(a.x,b.x)>bx1||Math.max(a.y,b.y)<by0||Math.min(a.y,b.y)>by1){on=0;continue}if(!on)p.moveTo(a.x*sc-ox,a.y*sc-oy);p.lineTo(b.x*sc-ox,b.y*sc-oy);on=any=1}}}
    if(!any)return;g.save();g.clip(oc);g.lineCap=g.lineJoin='round';for(let i=0;i<11;i++){g.strokeStyle=`rgb(${32+i*4},180,245)`;g.lineWidth=2*(55-i*5)/mpp;g.stroke(p)}
    g.strokeStyle=WATER;g.lineWidth=130/mpp;for(const c of['industrial','commercial','retail','railway','military'])if(use.has(c))g.stroke(use.get(c));if(!T.vil&&z>=14&&T.dense?.length){const q=new Path2D();for(const f of T.dense)add(q,f);g.stroke(q)}g.restore()}
  // water
  let seaHere=false,dry=null; // dry: everything but the sea
  const ww=group('waterway',f=>f.p.class==='river'?'river':f.p.class==='canal'?'canal':'stream',f=>f.p.brunnel!=='tunnel')
  let fl=null;if(!map&&z>=12)fl=flow(T,z,mpp,sc,ox,oy,S,vis,add)
  g.strokeStyle=WATER;g.lineCap='round'
  // the bank: from trodden grass at the field (BANK[0]) to wet mud at the water (BANK[1]) in small steps. The ground shader reads the step from the colour (bankT in main.js). In a town a wall of stone
  const SH=!map&&z>=15?shoreIn(T,vy):null,um=C*Math.cos(lat)/2**vz/4096
  if(SH){const kinds=new Map();for(const s of SH.segs){if(Math.max(s[0],s[2])<bx0||Math.min(s[0],s[2])>bx1||Math.max(s[1],s[3])<by0||Math.min(s[1],s[3])>by1)continue;const k=s[4]+' '+s[5]+' '+(s[7]?1:0);let q=kinds.get(k);if(!q)kinds.set(k,q={h:s[4]*um,w:s[5]*um,quay:s[7],p:new Path2D()});q.p.moveTo(s[0]*sc-ox,s[1]*sc-oy);q.p.lineTo(s[2]*sc-ox,s[3]*sc-oy)}
    const n=z>=18?8:z>=16?5:3,l=[...kinds.values()];for(let i=0;i<n;i++)for(const q of l)if(!q.quay){g.strokeStyle=`rgb(${mix(BANK[0],BANK[1],(i+.5)/n).map(Math.round)})`;g.lineWidth=2*(q.h+q.w*(1-i/n))/mpp;g.stroke(q.p)}for(const q of l)if(q.quay){g.strokeStyle='#c9c0c9';g.lineWidth=2*(q.h+q.w)/mpp;g.stroke(q.p)}g.strokeStyle=WATER}
  for(const[c,p]of ww){g.lineWidth=c==='river'?Math.max(12/mpp,z<8?.8:1.6):c==='canal'?Math.max(8/mpp,1):Math.max(3/mpp,.7);if(c==='river'||z>11)g.stroke(p)}
  const wa=group('water',()=>1,f=>f.p.brunnel!=='tunnel').get(1)
  // painted shadows never lie on water: with another colour the realistic look takes it for a street
  const dryClip=()=>{if(!wa)return;const q=new Path2D();q.rect(-99,-99,S+198,S+198);q.addPath(wa);g.clip(q,'evenodd')}
  if(wa){if(z>=7&&!SH){g.strokeStyle='#fff0b8';g.lineWidth=z>=14?7/mpp:Math.min(4,2+(z-7)*.3);g.stroke(wa)}g.fillStyle=WATER;g.fill(wa);if(!map&&z>=9){const oc=group('water',f=>f.p.class==='ocean'?1:null).get(1);if(oc){seaHere=true;dry=new Path2D();dry.rect(-99,-99,S+198,S+198);dry.addPath(oc);if(z>=12)shore(g,oc);for(const c of['wetland','sand'])if(cover.has(c)){g.save();g.clip(oc);g.fillStyle=FLATS;g.fill(cover.get(c));g.restore()}}}if(z>=17&&seaHere){g.strokeStyle='#ffffffb0';g.lineWidth=.55/mpp;g.stroke(wa)}}
  if(fr)frontier(g,fr,z,S)
  const bd=!pol&&z<9&&group('boundary',f=>f.p.maritime?null:1,f=>f.p.admin_level===2).get(1)
  if(bd){g.setLineDash([6,4]);g.strokeStyle='#ffffffb0';g.lineWidth=1.6;g.stroke(bd);g.setLineDash([])}

  // airports
  const ae=group('aeroway',f=>f.t===3?'area':f.p.class,f=>f.t!==1)
  if(ae.has('area')){g.fillStyle='#d6d0e2';g.fill(ae.get('area'))}
  for(const[c,w]of[['taxiway',18],['runway',50]])if(ae.has(c)){g.strokeStyle='#8d84a3';g.lineCap='butt';g.lineWidth=Math.max(w/mpp,1.4);g.stroke(ae.get(c));if(c==='runway'&&z>=13){g.setLineDash([30/mpp,20/mpp]);g.strokeStyle='#fff';g.lineWidth=Math.max(1.6/mpp,.7);g.stroke(ae.get(c));g.setLineDash([])}}

  // roads: soft shadow for bridges, edges, fills, markings
  const cls=f=>{const c=f.p.class;return ROAD[c]?c:c==='minor_construction'||c==='bridge'||c==='pier'?null:c&&c.startsWith('mini')?'minor':null}
  const own=f=>z>=12&&(f.L||f.p.brunnel==='bridge')&&f.g.some(r=>{const q=r[r.length>>1],a=r[0],b=r[r.length-1],w=2**vz;return atMark((vx+q.x/4096)/w,(vy+q.y/4096)/w,1)||atMark((vx+(a.x+b.x)/8192)/w,(vy+(a.y+b.y)/8192)/w,1)})
  const over=z>=15,deck=f=>f.L*C*Math.cos(lat)/2**vz/4096>=14
  const plaza=group('transportation',()=>1,f=>f.t===3&&f.p.class!=='bridge'&&f.p.brunnel!=='bridge').get(1);if(plaza&&z>=14){g.fillStyle='#f3e6d2';g.fill(plaza)}
  const key=f=>{const c=cls(f);return c&&f.p.w?c+':'+Math.round(f.p.w*2)/2+':'+(f.p.nos?1:0)+':'+(f.p.surf||0)+':'+(/^(tertiary|secondary|primary|trunk|motorway|minor)$/.test(c)?(f.p.lanes||0)+(f.p.oneway?'o':''):''):c}
  // the pavements of a road bridge lie on its deck, not on the water below
  const wide=over?(T.transportation||[]).filter(f=>f.t===2&&f.L&&deck(f)):[],mpu=C*Math.cos(lat)/2**vz/4096,onDeck=f=>{if(!wide.length||f.p.class!=='path'||f.p.brunnel!=='bridge')return false;const r=f.g[0],n=r.length>>1,x=(r[n].x+r[n-1].x)/2,y=(r[n].y+r[n-1].y)/2;if((T.transportation||[]).some(q=>q.t===3&&q.p.class==='bridge'&&q.g[0]&&inRing(q.g[0],x,y)))return true;for(const q of wide)for(const g of q.g)for(let i=1;i<g.length;i++){const a=g[i-1],dx=g[i].x-a.x,dy=g[i].y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(a.x+dx*t-x,a.y+dy*t-y)*mpu<rwd(q)*.55+7.6)return true}return false}
  const rd=group('transportation',key,f=>f.t===2&&f.p.brunnel!=='tunnel'&&!onDeck(f)&&!(over&&deck(f))&&!own(f)&&z>=ROAD[cls(f)]?.[4])
  const cof=k=>k.split(':')[0],KO=ORDER.flatMap(c=>[...rd.keys()].filter(k=>cof(k)===c)),wd=k=>{const[c,w]=k.split(':'),r=ROAD[c];return Math.max((w?+w:r[0]*1.1)/mpp,r[1]*(z<9?.75:1))},SF=['','#a08aa0','#cdb48c','#c8b4c8'],fc=k=>SF[+k.split(':')[3]||0]||rc(cof(k)),side=k=>/^(minor|tertiary|secondary|primary)$/.test(cof(k))&&k.split(':')[2]!=='1'&&(cof(k)!=='primary'||k.includes(':'))
  if(over){const br=group('transportation',key,f=>f.t===2&&deck(f));g.save();dryClip()
    g.lineCap='butt';g.strokeStyle='#28306044';for(const[c,p]of br){g.lineWidth=wd(c)*1.2;g.stroke(p)}g.restore()}
  g.lineCap='round';const town=z>=17&&(T.building||[]).length>25
  if(town)for(const k of KO)if(cof(k)==='path'){const p=rd.get(k),w=k.includes(':')?+k.split(':')[1]:2.2;g.strokeStyle='#cbb9ae';g.lineWidth=(w+.3)/mpp;g.stroke(p);g.strokeStyle='#eee0d3';g.lineWidth=w/mpp;g.stroke(p)}
  if(town){for(const c of KO)if(side(c)){g.strokeStyle='#cbb9ae';g.lineWidth=wd(c)+3.7/mpp;g.stroke(rd.get(c));g.strokeStyle='#eee0d3';g.lineWidth=wd(c)+3.4/mpp;g.stroke(rd.get(c))}
    if(z>=18){g.lineCap='butt';g.strokeStyle='#d6c5b9';for(const c of KO)if(side(c)){g.setLineDash([.05/mpp,1.15/mpp]);g.lineWidth=wd(c)+3.4/mpp;g.stroke(rd.get(c))}g.setLineDash([]);g.lineCap='round'}}
  for(const c of KO)if(ROAD[cof(c)][3]&&z>=10){g.strokeStyle=z>=17?'#9a94a8':re(cof(c));g.lineWidth=wd(c)+(z>=17?.5/mpp:Math.max(1.6/mpp,1));g.stroke(rd.get(c))}
  const RL=1.435
  for(const k of KO){const c=cof(k);if(town&&c==='path')continue;const p=rd.get(k),w=wd(k),wm=w*mpp;g.strokeStyle=fc(k)
    if(c==='rail'&&z>=16){ // ballast, sleepers, two rails: each track in its real place
      g.lineCap='butt';g.strokeStyle='#a890a8';g.lineWidth=3.3/mpp;g.stroke(p);if(z>=17){g.setLineDash([.26/mpp,.40/mpp]);g.strokeStyle='#806a80';g.lineWidth=2.5/mpp;g.stroke(p);g.setLineDash([])}
      g.strokeStyle='#5c485c';g.lineWidth=(RL+.17)/mpp;g.stroke(p);g.strokeStyle='#d2bed2';g.lineWidth=(RL+.07)/mpp;g.stroke(p);g.strokeStyle='#a890a8';g.lineWidth=(RL-.07)/mpp;g.stroke(p);if(z>=17){g.setLineDash([.26/mpp,.40/mpp]);g.strokeStyle='#806a80';g.lineWidth=(RL-.09)/mpp;g.stroke(p);g.setLineDash([])}g.lineCap='round';continue}
    if(c==='path'&&z>=16)g.setLineDash([3/mpp,3.4/mpp]);g.lineWidth=w;const wade=dry&&(c==='path'||c==='track');if(wade){g.save();g.clip(dry,'evenodd')} /* walks over the mud flats would swim at high tide */if(c!=='transit'||z<15)g.stroke(p);g.setLineDash([])
    if(c==='track'&&z>=17){g.strokeStyle='#c99a55';g.lineWidth=w*.78;g.stroke(p);g.strokeStyle='#e8c07c';g.lineWidth=w*.34;g.stroke(p)}
    if(wade)g.restore()
    if(z>=16&&/^(secondary|primary|trunk|motorway)$/.test(c)){g.strokeStyle='#ffffff';g.lineWidth=w*.93;g.stroke(p);g.strokeStyle=fc(k);g.lineWidth=w*.93-.36/mpp;g.stroke(p)}
    if(c==='rail'&&z>=14){g.strokeStyle='#a08aa0';g.lineWidth=Math.max(2.6/mpp,1);g.stroke(p)}
    // lane lines from the real number of lanes
    if(z>=16&&/^(tertiary|secondary|primary|trunk|motorway|minor)$/.test(c)){const q=k.split(':')[4]||'',one=q.endsWith('o'),n=parseInt(q)||(c==='minor'?0:one?1:2);if(n>1&&wm/n>2.2){g.lineCap='butt';const off=[];for(let i=1;i<n;i++)off.push(Math.abs(i-n/2));const lw=wm*.93/n;for(const o of[...new Set(off)].sort((a,b)=>b-a)){const mid=o===0;g.strokeStyle=c==='tertiary'?'#d9d2e6':'#ffffff';if(mid){if(!(n>2&&!one))g.setLineDash([3.2/mpp,3.6/mpp]);g.lineWidth=.2/mpp;g.stroke(p)}else{g.setLineDash([3.2/mpp,3.6/mpp]);g.lineWidth=(o*lw*2+.16)/mpp;g.stroke(p);g.setLineDash([]);g.strokeStyle=fc(k);g.lineWidth=(o*lw*2-.16)/mpp;g.stroke(p)}g.setLineDash([])}g.lineCap='round'}}}
  // tram rails lie in the street, on top of everything
  if(z>=15)for(const k of KO)if(cof(k)==='transit'){const p=rd.get(k);g.lineCap='butt';g.strokeStyle='#988298';g.lineWidth=2.3/mpp;g.stroke(p);for(const[w,c]of[[RL+.2,'#5c485c'],[RL+.09,'#dcc8dc'],[RL-.09,'#5c485c'],[RL-.2,'#988298']]){g.strokeStyle=c;g.lineWidth=w/mpp;g.stroke(p)}g.lineCap='round'}
  // zebra crossings where they really are
  if(T.cross&&z>=16)for(const[qx,qy,an,w]of T.cross){const px=qx*sc-ox,py=qy*sc-oy;if(px<-20/mpp||py<-20/mpp||px>S+20/mpp||py>S+20/mpp)continue;g.save();g.translate(px,py);g.rotate(an);g.scale(1/mpp,1/mpp);const n=Math.max(3,Math.round(w/1.05));g.fillStyle='#ffffff';for(let q=0;q<n;q++)g.fillRect(-1.7,-w/2+(q+.24)*w/n,3.4,w/n*.52);g.restore()}

  // things you only see when you are close: repairs, cracks, manholes, drains, zebra crossings
  if(z>=17)for(const f of T.transportation||[]){const c=cls(f);if(f.t!==2||f.p.brunnel||!vis(f)||!/^(minor|tertiary|secondary|primary|service)$/.test(c||''))continue
    const rw=f.p.w||ROAD[c][0]*1.1,u2m=mpp*sc // tile units to metres
    for(const r of f.g){let run=0;const s0=Math.round(r[0].x*3+r[0].y*7);for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],l=Math.hypot(b.x-a.x,b.y-a.y)*u2m;if(l<.3)continue;const an=Math.atan2(b.y-a.y,b.x-a.x)
      for(let k=Math.ceil(run/7);k*7<run+l;k++){const t=(k*7-run)/l,px=(a.x+(b.x-a.x)*t)*sc-ox,py=(a.y+(b.y-a.y)*t)*sc-oy;if(px<-9/mpp||py<-9/mpp||px>S+9/mpp||py>S+9/mpp)continue
        const h=hash(s0,k),h2=hash(k,s0+5),off=(h2-.5)*rw*.6;g.save();g.translate(px,py);g.rotate(an);g.scale(1/mpp,1/mpp)
        if(town&&!T.cross&&c!=='minor'&&c!=='service'&&k%23===11){const n=Math.floor(rw/1);g.fillStyle='#ffffff';for(let q=0;q<n;q++)g.fillRect(-1.6,-rw/2+(q+.25)*rw/n,3.2,rw/n*.52)}
        else if(h<.2){g.fillStyle='#8a7fa526';g.beginPath();g.roundRect(-1-h2*1.6,off-.7,2+h2*3.2,1.4,.12);g.fill();g.strokeStyle='#8a7fa540';g.lineWidth=.05;g.stroke()}
        else if(h<.33&&z>=18){g.strokeStyle='#7d729a66';g.lineWidth=.045;g.lineJoin='round';g.beginPath();let x=-2.6,y=off;g.moveTo(x,y);for(let q=0;q<9;q++){x+=.6;y+=(hash(k*9+q,s0)-.5)*.75;g.lineTo(x,y)}g.stroke()}
        else if(h<.42&&town){g.fillStyle='#8f85a8';g.beginPath();g.arc(0,off,.36,0,7);g.fill();g.fillStyle='#b4abc8';g.beginPath();g.arc(0,off,.29,0,7);g.fill();if(z>=18){g.strokeStyle='#8f85a8';g.lineWidth=.045;for(let q=-2;q<=2;q++){g.beginPath();g.moveTo(-.22,off+q*.1);g.lineTo(.22,off+q*.1);g.stroke()}}}
        else if(h>.93&&town){const sd=h2>.5?1:-1;g.fillStyle='#6f6489';g.fillRect(-.45,sd*(rw/2-.45)-.16,.9,.32);g.fillStyle='#cfc7de';for(let q=0;q<5;q++)g.fillRect(-.38+q*.17,sd*(rw/2-.45)-.11,.07,.22)}
        g.restore()}
      run+=l}}}

  // buildings: cast shadow, plus a flat footprint for views where the 3D ones are not loaded
  if(z>=13&&T.building){const sh=new Path2D(),fp=new Path2D();let any=0
    for(const f of T.building){if(!vis(f)||f.p.hide_3d)continue;any=1
      if(z>=15){const h=Math.min(45,f.p.render_height||6)*.55/mpp;for(let s=1;s<=3;s++)add(sh,f,SUN[0]*h*s/3,-SUN[1]*h*s/3)}
      if(!(f.p.render_min_height>1.5)&&!/bridge/.test(f.p.cls||''))add(fp,f)}
    if(any){if(z>=15){g.save();dryClip();g.fillStyle='#35306a3d';g.fill(sh);g.restore()}g.fillStyle=z>=15?'#c9b7a8':'#ef8a63';g.globalAlpha=z===13?.55:1;g.fill(fp);g.globalAlpha=1}}

  if(z>=16)for(const f of T.transportation_name||[]){if(!vis(f)||f.t!==2||!f.p.name)continue;for(const r of f.g){const q=r[r.length>>1],a=q.x*sc-ox,b=q.y*sc-oy;if(a<0||b<0||a>=S||b>=S)continue;labels.push([f.p['name:latin']||f.p.name,latOf((y+b/S)/2**z),lonOf((x+a/S)/2**z),'street',9])}}
  for(const f of T.place||[]){const c=f.p.class;if(!/city|town|village|suburb|island/.test(c))continue
    const q=f.g[0][0],a=q.x*sc-ox,b=q.y*sc-oy;if(a<0||b<0||a>=S||b>=S)continue
    labels.push([cfg.hu&&f.p['name:hu']||f.p['name:latin']||f.p.name_en||f.p.name,latOf((y+b/S)/2**z),lonOf((x+a/S)/2**z),c,f.p.rank||20])}
  if(z>=10)for(const f of T.mountain_peak||[]){const q=f.g[0][0],a=q.x*sc-ox,b=q.y*sc-oy;if(f.p.class!=='peak'&&f.p.class!=='volcano'||a<0||b<0||a>=S||b>=S||!f.p.ele||!(f.p.name||f.p['name:latin']))continue
    labels.push([(cfg.hu&&f.p['name:hu']||f.p['name:latin']||f.p.name_en||f.p.name)+' '+Math.round(f.p.ele)+' m',latOf((y+b/S)/2**z),lonOf((x+a/S)/2**z),'peak',f.p.rank||9])}
  const wet=wa&&z>=13&&!map?(u,v)=>g.isPointInPath(wa,u*S,v*S):null,bm=cv.transferToImageBitmap();
  const thin=[];let thinA=0;if(!map&&z>=15)for(const f of T.waterway||[]){if(f.t!==2||f.p.brunnel==='tunnel'||!vis(f))continue;for(const r of f.g)for(let i=1;i<r.length;i++){const ax=(r[i-1].x*sc-ox)/S,ay=(r[i-1].y*sc-oy)/S,dx=(r[i].x*sc-ox)/S-ax,dy=(r[i].y*sc-oy)/S-ay,m=Math.min(64,Math.ceil(Math.hypot(dx,dy)*16));for(let q=0;q<m;q++){const u=ax+dx*(q+.5)/m,v=ay+dy*(q+.5)/m;if(u<0||v<0||u>1||v>1)continue;thin.push([u,v]);thinA+=Math.hypot(dx,dy)/m*2*waterLine(f.p.class)[0]/(S*mpp)}}}
  return{bm,sea:seaHere,labels,fl,wet,thin,thinA,cpu:performance.now()-c0}}

/* ---------- ground mesh ---------- */
async function node({z,x,y,N,S,pol}){
  const[H0,tex]=await Promise.all([roaded(z,x,y),paint(z,x,y,S,0,pol)]),n=2**z
  // close to you the water lies lower than the field, and squares with a bank get finer corners
  const wy=y>>(z-14),wx=x>>(z-14),T=z>=(cfg.low?19:18)?await vectorTile(14,wx,wy):null,sh=T&&!T.none?shoreIn(T,wy):null,k14=4096/2**(z-14),sx=(x-wx*2**(z-14))*k14,sy=(y-wy*2**(z-14))*k14,bank=!!sh&&sh.any(sx,sy,sx+k14,sy+k14)
  if(bank)N=Math.max(N,cfg.low||z<19?16:24);const M=N+1,H=bank?(a,b)=>H0(a,b)-sh.dip((a*16384-wx)*4096,(b*16384-wy)*4096)/EX:H0
  const cla=latOf((y+.5)/n),clo=lonOf((x+.5)/n),E=new Float32Array((N+3)*(N+3))
  for(let j=-1;j<=M;j++)for(let i=-1;i<=M;i++)E[(j+1)*(N+3)+i+1]=H((x+i/N)/n,(y+j/N)/n)
  const at=(i,j)=>E[(j+1)*(N+3)+i+1],h=new Float32Array(M*M);let lo=1e9,hi=-1e9
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){const v=at(i,j)*EX;h[j*M+i]=v;if(v<lo)lo=v;if(v>hi)hi=v}
  const cd=dirOf(cla,clo),cr=R+(z<6?0:(lo+hi)/2),cen=cd.map(v=>v*cr)
  const vN=M*M+4*M,pos=new Float32Array(vN*3),nor=new Int8Array(vN*4),hh=new Float32Array(vN)
  const vlo=clo*57.29578,vla=cla*57.29578,veszprem=vla>46.74&&vla<47.45&&vlo>17.05&&vlo<18.25
  const lift=z<11?1+(11-z)*1.1:veszprem?2:1.4,step=C/n/N
  let rad=0
  for(let j=0;j<M;j++){const la=latOf((y+j/N)/n),sl=Math.sin(la),cl=Math.cos(la),d=2*step*cl
    for(let i=0;i<M;i++){const o=j*M+i,l=lonOf((x+i/N)/n),so=Math.sin(l),co=Math.cos(l),r=R+h[o]
      const X=cl*co*r-cen[0],Y=sl*r-cen[1],Z=-cl*so*r-cen[2];pos[o*3]=X;pos[o*3+1]=Y;pos[o*3+2]=Z;rad=Math.max(rad,X*X+Y*Y+Z*Z)
      const ge=(at(i-1,j)-at(i+1,j))*EX*lift/d,gn=(at(i,j+1)-at(i,j-1))*EX*lift/d,q=127/Math.hypot(ge,gn,1)
      nor[o*4]=q*(-so*ge-sl*co*gn+cl*co);nor[o*4+1]=q*(cl*gn+sl);nor[o*4+2]=q*(-co*ge+sl*so*gn-cl*so);hh[o]=at(i,j)}}
  // the level of the lake or river in this tile, for the mirror
  let wl=null;if(tex.wet){const l=[];for(let j=0;j<9;j++)for(let i=0;i<9;i++){const u=(i+.5)/9,v=(j+.5)/9;if(tex.wet(u,v))l.push(H((x+u)/n,(y+v)/n)*EX)}if(l.length>2){l.sort((a,b)=>a-b);wl=[l[l.length>>1],l.length/81]}}
  // narrow water slips through that grid: take the level along its line
  if(!wl&&z>=15&&tex.thin.length){const l=tex.thin.map(q=>H((x+q[0])/n,(y+q[1])/n)*EX).sort((a,b)=>a-b);wl=[l[l.length>>1],tex.thinA,1]}
  const drop=Math.min(60000,C/n*.02+3) // skirts hide seams between detail levels
  for(let s=0;s<4;s++)for(let i=0;i<M;i++){const o=s===0?i:s===1?(M-1)*M+i:s===2?i*M:i*M+M-1,t=M*M+s*M+i
    for(let c=0;c<3;c++)pos[t*3+c]=pos[o*3+c]-cd[c]*drop;for(let c=0;c<4;c++)nor[t*4+c]=nor[o*4+c];hh[t]=hh[o]}
  return[{N,cpu:tex.cpu,cen,pos,nor,hh,h,rad:Math.sqrt(rad)+drop,bm:tex.bm,sea:tex.sea,labels:tex.labels,lat:cla,fl:tex.fl,wl},[pos.buffer,nor.buffer,hh.buffer,h.buffer,tex.bm]]}

/* ---------- 3D detail: buildings, bridges, trees ---------- */
const hex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)]
const WALL=['#ffd25e','#fff0c4','#ffb27a','#ff8d76','#ffe9a3','#9adcff','#ffc2cf','#c9f090','#fdf6e8','#ffcf8f','#b9a4ff','#86e6cc','#ffe07a','#fbe3c0'].map(hex)
const ROOF=['#ee5230','#f2683a','#e0452f','#f57f45','#d8503c','#e95b52','#3f8fd0','#8a5fbf'].map(hex)
const TALL=['#4fc3f7','#7fd8ff','#5ce0d0','#ffe27a','#ff9d7a','#b7c4ff','#f4f8ff','#6fb6ff'].map(hex)
const FLAT=['#f3e9dc','#e4dcef','#d5ecf5','#ffe3c2','#cfe9c4'].map(hex)

// famous buildings the map gives no colour for: the building at this point and its parts get the colours from data/colours.json
function paintAt(B,px,py,wc,rc,h,cls,m){let b=null,best=1e9;const far=140*m
  // the point may lie in a courtyard or in front of the house: then the nearest large building counts, homes never
  const edge=r=>{let d=1e9;for(let i=0,j=r.length-1;i<r.length;j=i++){const ax=r[j].x,ay=r[j].y,dx=r[i].x-ax,dy=r[i].y-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(ax+dx*t-px,ay+dy*t-py))}return d}
  for(const f of B){if(f.p.part||px<f.x0-far||px>f.x1+far||py<f.y0-far||py>f.y1+far)continue;const size=Math.sqrt((f.x1-f.x0)*(f.y1-f.y0))/m;if(inRing(f.g[0],px,py)&&size>16){const q=-size*.5-25;if(q<best){best=q;b=f}continue}if(size<18||/apart|residen|house|roof|garage|office|hotel|retail/.test((f.p.cls||'')+(f.p.sub||'')))continue;const d=edge(f.g[0])/m;if(d>Math.min(130,25+size*.6))continue;const q=d-size*.5;if(q<best){best=q;b=f}}
  const x0=b?b.x0:px-35*m,x1=b?b.x1:px+35*m,y0=b?b.y0:py-35*m,y1=b?b.y1:py+35*m;for(const f of B){if(f!==b){if(!f.p.part)continue;const X=(f.x0+f.x1)/2,Y=(f.y0+f.y1)/2;if(X<x0||X>x1||Y<y0||Y>y1)continue;if(b&&!inRing(b.g[0],X,Y))continue}else if(h){f.p.render_height=h;f.p.floors=0}if(cls&&!GRAND.test(f.p.cls||'')&&f.p.cls!=='roof')f.p.cls=cls;if(wc&&!f.p.wc)f.p.wc=wc;if(rc&&!f.p.rc&&!f.p.rm)f.p.rc=rc}}
// roads as line pieces in a grid of 80 x 80. Gives back the place itself where it is free, a place next to the road (move), or null
// side: metres kept free beside the road, for each class. With move the answer also has the direction of the road
const BESIDE=c=>c==='path'?.9:c==='track'?1.2:c==='rail'||c==='transit'?1.6:2.3
function offRoad(fs,mk,side=BESIDE){const N=80,k=N/4096,cells=Array.from({length:N*N},()=>[]),ci=v=>Math.max(0,Math.min(N-1,Math.floor(v*k)))
  for(const f of fs){if(f.t!==2||f.p.brunnel==='tunnel')continue;const c=f.p.class,w=(rwd(f)*.55+side(c))/mk;for(const g of f.g)for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],s=[a.x,a.y,b.x,b.y,w];if(Math.max(a.x,b.x)<-w||Math.max(a.y,b.y)<-w||Math.min(a.x,b.x)>4096+w||Math.min(a.y,b.y)>4096+w)continue
      for(let v=ci(Math.min(a.y,b.y)-w);v<=ci(Math.max(a.y,b.y)+w);v++)for(let u=ci(Math.min(a.x,b.x)-w);u<=ci(Math.max(a.x,b.x)+w);u++)cells[v*N+u].push(s)}}
  const hit=(x,y)=>{let m=null,md=0;for(const s of cells[ci(y)*N+ci(x)]){const dx=s[2]-s[0],dy=s[3]-s[1],t=Math.max(0,Math.min(1,((x-s[0])*dx+(y-s[1])*dy)/(dx*dx+dy*dy||1))),ex=x-s[0]-dx*t,ey=y-s[1]-dy*t,d=Math.hypot(ex,ey),in0=s[4]-d;if(in0>md){md=in0;m=[ex,ey,d,s,dx,dy]}}return m&&[m,md]}
  return(x,y,move)=>{const h=hit(x,y);if(!h)return[x,y];if(!move)return null;const[[ex,ey,d,s,dx,dy],by]=h;let ux=ex/d,uy=ey/d;if(d<1e-3){const l=Math.hypot(dx,dy)||1;ux=-dy/l;uy=dx/l}const q=[x+ux*(by+.3/mk),y+uy*(by+.3/mk)];return by*mk>6||hit(...q)?null:[...q,Math.atan2(-dy,dx)]}}
// a road that runs through a hand-built bridge belongs to it, also where the map has no bridge there (the towers of Tower Bridge)
const onto=(a,x,y)=>{const n=16384;for(const f of a||[]){if(f.t!==2||f.p.brunnel||/path|track|pier/.test(f.p.class))continue;for(const m of marks){if(!m[6])continue;const k=C*Math.cos(latOf(m[1])),s=Math.sin(m[5]),c=Math.cos(m[5]),h=m[4]-24;if(Math.abs((x+.5)/n-m[0])*k>h+2600||Math.abs((y+.5)/n-m[1])*k>h+2600)continue
    let lo=1e9,hi=-1e9;if(f.g.every(g=>g.every(q=>{const e=((x+q.x/4096)/n-m[0])*k,u=(m[1]-(y+q.y/4096)/n)*k,l=e*s+u*c;lo=Math.min(lo,l);hi=Math.max(hi,l);return Math.abs(e*c-u*s)<10&&Math.abs(l)<h}))&&hi-lo>.7*f.g.reduce((s,g)=>{for(let i=1;i<g.length;i++)s+=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y);return s},0)*k/n/4096){f.p.brunnel='bridge';roadLen(f);break}}}return a}
// only the roads of a square, for bridges that come from far away. A collected square has no layers, so its bridges take them from the live map
const nets=new LRU(60),netOf=(x,y)=>nets.get(x+'/'+y,()=>(async()=>{const r=await get(url(cfg.tiles,14,x,y)),b=r&&await r.arrayBuffer(),l=b?.byteLength&&new VectorTile(new PbfReader(new Uint8Array(b))).layers.transportation,a=[];if(l){const s=4096/l.extent;for(let i=0;i<l.length;i++){const f=l.feature(i);if(f.type!==2)continue;const p=f.properties;a.push(roadLen(withBox({class:p.class,brunnel:p.brunnel,layer:p.layer,oneway:p.oneway,ramp:p.ramp,service:p.service,subclass:p.subclass},2,f.loadGeometry().map(r=>r.map(q=>({x:q.x*s,y:q.y*s}))))))}}
    const w=await collected(x,y);live({transportation:a});if(!w?.s)return curved(onto(a,x,y),y)
    const own=streets(w),up=a.filter(f=>f.L&&f.p.layer>1);for(const f of own)if(f.L&&up.length){const g=f.g[0],q=g[g.length>>1],p=g[(g.length>>1)-1],mx=(q.x+p.x)/2,my=(q.y+p.y)/2;let m=9;for(const u of up)if(u.p.class===f.p.class)for(const r of u.g)for(let i=1;i<r.length;i++){const A=r[i-1],dx=r[i].x-A.x,dy=r[i].y-A.y,t=Math.max(0,Math.min(1,((mx-A.x)*dx+(my-A.y)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(A.x+dx*t-mx,A.y+dy*t-my);if(d<m){m=d;f.p.layer=u.p.layer}}}
    return curved(onto(own.concat(a.filter(f=>!RD.test(f.p.class)||f.p.brunnel==='tunnel')),x,y),y)})().catch(e=>{nets.m.delete(x+'/'+y);throw e}))
// corners become curves (src/curve.js), before anything is built on them: ground picture, bridges, trees, cars. Every reader of the roads gets the same lines
const curved=(a,y)=>{const o=curveRoads(a,C*Math.cos(latOf((y+.5)/16384))/16384/4096);for(const f of o)if(f.L)roadLen(f);return o}
const roadLen=o=>{if(o.p.brunnel==='bridge'&&!/path|track|pier/.test(o.p.class)){let L=0;for(const r of o.g)for(let q=1;q<r.length;q++)L+=Math.hypot(r[q].x-r[q-1].x,r[q].y-r[q-1].y);o.L=L}return o}
// The land with its roads cut in, level from side to side (src/level.js). From zoom 17 on: coarser land has no room for a road. Houses, trees, road surfaces
// and bridges ask for zoom 14, and the finer pieces of land take the middle lines of the roads from there, so all of them agree
const RANK={track:0,service:1,minor:2,raceway:2,busway:2,tertiary:3,secondary:4,primary:5,trunk:6,motorway:7}
const levels=new LRU(6),levelOf=(x,y)=>levels.get(x+'/'+y,()=>(async()=>{const n=16384,[H,fs]=await Promise.all([heights(14,x,y),netOf(x,y)]);return levelRoads(fs,(u,v)=>H((x+u/4096)/n,(y+v/4096)/n),C*Math.cos(latOf((y+.5)/n))/n/4096,{half:f=>rwd(f)*.55,rank:f=>RANK[f.p.class],tall:EX})})().catch(e=>{levels.m.delete(x+'/'+y);throw e}))
async function roaded(z,x,y){if(z!==14&&z<17)return heights(z,x,y);const k=2**(z-14),n=16384,X=Math.floor(x/k),Y=Math.floor(y/k),[H,lv]=await Promise.all([heights(z,x,y),levelOf(X,Y)]),f=lv((u,v)=>H((X+u/4096)/n,(Y+v/4096)/n));return(mx,my)=>f((mx*n-X)*4096,(my*n-Y)*4096)}
// the plan of all bridges and ramps in one square. detail() and roads() use the same one
const plans=new LRU(4),bridges=(x,y,mk)=>plans.get(x+'/'+y,()=>{const n=16384,X=a=>((x+a)%n+n)%n,ok=b=>y+b>=0&&y+b<n
  return planSpans({mk,wide:rwd,known:c=>ROAD[c],marks:marks.flatMap((m,i)=>{if(!m[6])return[];const u=(m[0]*n-x)*4096,v=(m[1]*n-y)*4096,r=(m[4]+300)/mk;return u<-r||v<-r||u>4096+r||v>4096+r?[]:[{i,x:u,y:v,ux:Math.sin(m[5]),uy:-Math.cos(m[5]),h:m[4]-12,w:m[3],clear:m[7]}]}),load:(a,b)=>ok(b)?inTime(netOf(X(a),y+b),9000):[],height:async(a,b)=>{if(!ok(b))return null;const H=await inTime(roaded(14,X(a),y+b),9000);return H&&((px,py)=>H(((x+px/4096)/n%1+1)%1,(y+py/4096)/n)*EX)}}).catch(e=>{plans.m.delete(x+'/'+y);throw e})})
// the plan of all tunnels and the cuttings that lead to them
const digs=new LRU(4),tunnels=(x,y,mk)=>digs.get(x+'/'+y,()=>{const n=16384,X=a=>((x+a)%n+n)%n,ok=b=>y+b>=0&&y+b<n
  return planTunnels({mk,wide:rwd,drive:f=>RANK[f.p.class]!==undefined,load:(a,b)=>ok(b)?inTime(netOf(X(a),y+b),9000):[],height:async(a,b)=>{if(!ok(b))return null;const H=await inTime(roaded(14,X(a),y+b),9000);return H&&((px,py)=>H(((x+px/4096)/n%1+1)%1,(y+py/4096)/n)*EX)},bridges:async(a,b)=>ok(b)?bridges(X(a),y+b,C*Math.cos(latOf((y+b+.5)/n))/n/4096):null}).catch(e=>{digs.m.delete(x+'/'+y);throw e})})
// only the pylons, poles and lines of a square, for wires that come from next door
const powers=new LRU(60),powerOf=(x,y)=>powers.get(x+'/'+y,()=>street(x,y).then(l=>{if(!l)throw Error('no lines');return l.filter(isPower)}).catch(e=>{powers.m.delete(x+'/'+y);return null}))
// poles next door step aside for the same roads as they do there
const verges=new LRU(6),verge=(x,y,mk)=>verges.get(x+'/'+y,()=>netOf(x,y).then(a=>offRoad(a.filter(CARS),mk,()=>.55)).catch(e=>{verges.m.delete(x+'/'+y);return null}))
const CARS=f=>f.t===2&&/^(motorway|trunk|primary|secondary|tertiary|minor|service|busway|raceway)$/.test(f.p.class)&&f.p.brunnel!=='bridge'
// the ground as detail() has it, lower beside water, so that a wire meets its pole on a river bank
const dipped=async(x,y)=>{const n=16384,[H,T]=await Promise.all([roaded(14,x,y),vectorTile(14,x,y)]),S=T.none?null:shoreIn(T,y);return S?(a,b)=>H(a,b)-S.dip((a*n-x)*4096,(b*n-y)*4096)/EX:H}
// the plan of the wires (wires.js) and the height of the ground wherever they go
async function wires(x,y,mk){const n=16384,X=a=>((x+a)%n+n)%n,ok=b=>y+b>=0&&y+b<n,hs=new Map(),W=await planWires({x,y,mk,load:(a,b)=>ok(b)?inTime(powerOf(X(a),y+b),6000):null,spot:(a,b)=>ok(b)?inTime(verge(X(a),y+b,mk),6000):null,hide:(px,py)=>atMark((x+px/4096)/n,(y+py/4096)/n)});if(!W)return null
  await Promise.all([...new Set(W.spans.flatMap(s=>[0,.25,.5,.75,1].map(t=>Math.floor((s.a.at.x+(s.b.at.x-s.a.at.x)*t)/4096)+','+Math.floor((s.a.at.y+(s.b.at.y-s.a.at.y)*t)/4096))))].map(async k=>{const[a,b]=k.split(',').map(Number);if(ok(b))hs.set(k,await inTime(dipped(X(a),y+b).catch(()=>null),6000))}))
  W.gh=(px,py)=>{const H=hs.get(Math.floor(px/4096)+','+Math.floor(py/4096));return H?H(((x+px/4096)/n%1+1)%1,(y+py/4096)/n)*EX:null};return W}
// usual height of the buildings in half metres, one number for each zoom 16 square (Global Human Settlement Layer)
const usuals=new LRU(6),usual=(x,y)=>cfg.high?.has(x+'/'+y)?usuals.get(x+'/'+y,()=>fetch(cfg.layers+'h/'+x+'_'+y+'.gz?v='+cfg.layersV).then(gunzip).catch(e=>{usuals.m.delete(x+'/'+y);return null})):null
// churches, palaces and public houses: tall arched windows, no shops and no flower boxes
const GRAND=/^(church|chapel|cathedral|monastery|mosque|temple|castle|palace|museum|library|government|courthouse|townhall|theatre|parliament|train_station|synagogue|shrine|presbytery)$/
async function detail({x,y,maxTrees,tall,ov,land,low,calm=0}){
  let tallN=0,signN=0;const SIGN=[[255,196,92],[255,150,70],[255,238,205],[96,226,255],[255,92,120],[120,255,190],[255,214,120],[190,150,255]];const lift=h=>h>30&&tall?h+(h-30)*.6:h // the bird sees high buildings even higher
  const z=14,n=2**z,[T0,HF,OV,EY,ST,UH]=await Promise.all([vectorTile(z,x,y),roaded(z,x,y),ov&&(cfg.ov||cfg.world)?inTime(overture(z,x,y),9000):null,ov&&!cfg.nosat?inTime(eye(z,x,y,land,low),6000):null,ov&&(cfg.ba||cfg.world)?inTime(street(x,y),7000):null,ov?inTime(usual(x>>6,y>>6),5000):null])
  const c0=performance.now(),cla=latOf((y+.5)/n),T=OV?.length&&!T0.vil?{...T0,building:OV.concat(missed(OV,T0.building||[],C*Math.cos(cla)/n/4096))}:T0,clo=lonOf((x+.5)/n),REG=region(land,cla*57.29578,clo*57.29578),MUS=isMuslimStyle(REG,land),B=basisOf(cla,clo),mk=C*Math.cos(cla)/n/4096
  {const P=cfg.paint?.[x+'/'+y];if(P&&T.building)for(const q of P)paintAt(T.building,...q,1/mk)}
  const SHO=T0.none?null:shoreIn(T0,y),H=(a,b)=>HF(a,b)-(SHO?SHO.dip((a*n-x)*4096,(b*n-y)*4096)/EX:0),h0=H((x+.5)/n,(y+.5)/n)*EX,cen=B.u.map(v=>v*(R+h0))
  const gh=(px,py)=>H((x+px/4096)/n,(y+py/4096)/n)*EX
  let cap=1<<15,pos=new Float32Array(cap*3),nor=new Int8Array(cap*4),col=new Uint8Array(cap*4),aux=new Float32Array(cap*3),vn=0,idx=null
  const MEM=new Float64Array(5120).fill(NaN)
  const BB=3,big9=Array.from({length:BB*BB},()=>[]),fine=Array.from({length:BB*BB},()=>[]),blk=(px,py)=>Math.max(0,Math.min(BB-1,Math.floor(px/4096*BB)))+BB*Math.max(0,Math.min(BB-1,Math.floor(py/4096*BB)))
  const grow=()=>{cap*=2;const a=new Float32Array(cap*3);a.set(pos);pos=a;const b=new Int8Array(cap*4);b.set(nor);nor=b;const c=new Uint8Array(cap*4);c.set(col);col=c;const d=new Float32Array(cap*3);d.set(aux);aux=d}
  // px,py tile units; h metres above sea; ne,nn,nu normal in east/north/up; u window column, a height above base, t wall height (0 = plain)
  const V=(px,py,h,ne,nn,nu,c,u,a,t)=>{if(vn===cap)grow()
    // the same corner comes back for every wall and roof piece that touches it: its direction on the globe is kept (MEM: x, y and the unit vector)
    const r=R+h,i=vn*3,j=vn*4,m=((px*61+py*1087|0)&1023)*5
    if(MEM[m]!==px||MEM[m+1]!==py){const la=latOf((y+py/4096)/n),lo=lonOf((x+px/4096)/n),cl=Math.cos(la);MEM[m]=px;MEM[m+1]=py;MEM[m+2]=cl*Math.cos(lo);MEM[m+3]=Math.sin(la);MEM[m+4]=-cl*Math.sin(lo)}
    pos[i]=MEM[m+2]*r-cen[0];pos[i+1]=MEM[m+3]*r-cen[1];pos[i+2]=MEM[m+4]*r-cen[2]
    const e=127*ne,w=127*nn,q=127*nu;for(let k=0;k<3;k++)nor[j+k]=Math.max(-127,Math.min(127,B.e[k]*e+B.n[k]*w+B.u[k]*q))
    col[j]=c[0];col[j+1]=c[1];col[j+2]=c[2];col[j+3]=255;aux[i]=u;aux[i+1]=a;aux[i+2]=t;return vn++}
  // nothing floats: a part may start above the ground only where another part carries it, or where a street runs through below
  const NB=neighbours(T.building||[],mk)
  const under=T.building||[],rdL=(T.transportation||[]).filter(f=>f.t===2&&f.p.brunnel!=='bridge')
  const carried=(p,o,cx,cy)=>{const m=p.render_min_height,P=[[cx,cy],...o.filter((_,i)=>i%Math.max(1,o.length>>3)===0).map(q=>[q.x+(cx-q.x)*.18,q.y+(cy-q.y)*.18])];let ok=0
    for(const[a,b]of P){if(under.some(f=>f.p!==p&&a>=f.x0&&a<=f.x1&&b>=f.y0&&b<=f.y1&&(f.p.render_min_height||0)<m-.4&&(f.p.render_height||6)>=m-1.6&&f.g[0]&&inRing(f.g[0],a,b)))ok++}
    if(ok>=P.length*.5)return true;if(m>9)return false;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of o){x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}
    for(const f of rdL)for(const g of f.g)for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i];if(Math.max(a.x,b.x)<x0||Math.min(a.x,b.x)>x1||Math.max(a.y,b.y)<y0||Math.min(a.y,b.y)>y1)continue;for(let t=.1;t<1;t+=.2)if(inRing(o,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return true}
    return false}
  const inTile=(a,b)=>a>=0&&b>=0&&a<4096&&b<4096,SPN=await bridges(x,y,mk),TUN=await tunnels(x,y,mk),PW=ST?.some(isPower)?await inTime(wires(x,y,mk).catch(()=>null),9000):null
  const ghost=x===9010
  let kind0=0 // what small boxes are made of: 0 plain, .2 shines at night
  const decks=[] // middle line of every deck and ramp in pieces: x, y, height, x, y, height, half width. The land has to stay below, see carve() in main.js
  const solids=[] // for bumping and landing: rings in metres east/north of tile centre
  const ex=p=>(p-2048)*mk, ny=p=>(2048-p)*mk
  const mine=marks.some(m=>{const k=C*Math.cos(cla),r=Math.max(m[2],m[3]+m[4])+C*Math.cos(cla)/n;return Math.abs((x+.5)/n-m[0])*k<r&&Math.abs((y+.5)/n-m[1])*k<r}),near=(px,py)=>mine&&atMark((x+px/4096)/n,(y+py/4096)/n) // most squares have no landmark at all

  const inWet=(a,b)=>(T.water||[]).some(f=>f.t===3&&a>f.x0&&a<f.x1&&b>f.y0&&b<f.y1&&f.g.reduce((c,r)=>c!==inRing(r,a,b),false))
  // small upright box: centre in tile units, bottom height, size in metres, angle
  function crate(px,py,h,w,d,t,c,an=0,topc=c){idx=fine[blk(px,py)];const s=Math.sin(an),o=Math.cos(an),q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[px+(a*w/2*o-b*d/2*s)/mk,py-(a*w/2*s+b*d/2*o)/mk])
    for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],n=[[s,-o],[o,s],[-s,o],[-o,-s]][i],v0=V(...a,h,...n,0,c,0,8,kind0);V(...b,h,...n,0,c,0,8,kind0);V(...b,h+t,...n,0,c,0,8,kind0);V(...a,h+t,...n,0,c,0,8,kind0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
    const v0=V(...q[0],h+t,0,0,1,topc,0,8,0);for(let i=1;i<4;i++)V(...q[i],h+t,0,0,1,topc,0,8,0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
  function building(rings,p){ // rings: outer then holes, points {x,y}
    const clean=[]
    for(const r0 of rings){let r=r0.slice(0,-1).filter((a,i,q)=>{const b=q[(i+1)%q.length];return Math.hypot(a.x-b.x,a.y-b.y)*mk>.35})
      if(r.length>4)r=r.filter((b,i,q)=>{const a=q[(i+q.length-1)%q.length],c=q[(i+1)%q.length],cr=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);return Math.abs(cr)/(Math.hypot(c.x-a.x,c.y-a.y)+.01)*mk>(low?.28:.12)})
      if(r.length>=3)clean.push(r);else if(!clean.length)return}
    const area=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=ex(r[j].x)*ny(r[i].y)-ex(r[i].x)*ny(r[j].y);return s/2}
    let A=0;clean.forEach((r,i)=>{const a=area(r);if((a>0)!==(i===0))r.reverse();A+=i?-Math.abs(a):Math.abs(a)})
    if(A<(p.part?.6:7))return
    const o=clean[0];let cx=0,cy=0;for(const q of o){cx+=q.x;cy+=q.y}cx/=o.length;cy/=o.length
    if(cx<0||cy<0||cx>=4096||cy>=4096){if(o.every(q=>q.x<=0||q.y<=0||q.x>=4096||q.y>=4096))return}
    if(near(cx,cy)||(p.cls==='bridge_structure'||A<900&&inWet(cx,cy)||SPN.mk.some(m=>gh(cx,cy)<m.low+2.5))&&atMark((x+cx/4096)/n,(y+cy/4096)/n,1,14)||p.own&&(cx<0||cy<0||cx>=4096||cy>=4096))return
    const dead=ghost&&(x+cx/4096)>9010.2&&(x+cx/4096)<9010.75&&(y+cy/4096)>5756.95&&(y+cy/4096)<5757.45
    const jit=.02+hash(Math.round(cx*3),Math.round(cy*3))*.16/mk
    clean.forEach((r,k)=>{const q=r.map((b,i)=>{const a=r[(i+r.length-1)%r.length],c=r[(i+1)%r.length],l1=Math.hypot(b.x-a.x,b.y-a.y)||1,l2=Math.hypot(c.x-b.x,c.y-b.y)||1,nx=(b.y-a.y)/l1+(c.y-b.y)/l2,ny2=-(b.x-a.x)/l1-(c.x-b.x)/l2;return{x:b.x+nx*jit*.5,y:b.y+ny2*jit*.5}});clean[k]=q})
    const seed=(x*4096+Math.round(cx))|0,sd2=(y*4096+Math.round(cy))|0,rn=p.rn??hash(seed,sd2),rn2=p.rn2??hash(sd2,seed)
    const gc=gh(cx,cy);let gl=gc;for(const q of o)gl=Math.min(gl,gh(q.x,q.y))
    if(p.cls==='roof'&&p.floors&&!p.syn&&Math.abs(p.render_height-(p.floors*3.15+(p.rhh||1)))<.12)p.render_height=0 // floors, but no height: a low roof over a yard
    const known=p.render_height&&Math.abs(p.render_height-5)>.01 // 5 m is the map's "height unknown": guess from the shape instead
    let guess=p.cls==='roof'?5:/garage|shed/.test(p.cls||'')?2.9:A<110?4.4:A<260?6.2:clean.length>1||o.length>8?A>6000?9:10.5+rn*5:A>3500?8:7.5
    // no height in the map: take the usual one of this neighbourhood (checked against 23,000 buildings with a known height)
    if(!known&&UH&&!p.own&&!/roof|garage|shed|house|detached|hut|farm|barn|church|chapel|mosque|temple|greenhouse/.test(p.cls||'')){const l=UH[((y*4+Math.min(3,Math.max(0,cy>>10)))&255)*256+((x*4+Math.min(3,Math.max(0,cx>>10)))&255)]/2;if(l>7.5){const t=ss(7.5,14,l);guess=guess*(1-t)+Math.max(guess,Math.min(l,34)*(.34+.62*ss(60,420,A))*(A>3500?.7:1)*(.8+.4*rn))*t}}
    // better than the usual height: what was measured for this very house (p.mh, in Europe much surer than from the satellite), and what the neighbours of about the same size have
    if(!known&&!p.part&&!p.own&&!p.syn&&p.cls!=='roof'&&(A>45||p.mh)){const a=p.mh||0,b=A<45||/garage|shed|hut|greenhouse|church|chapel|mosque|temple/.test(p.cls||'')?null:NB.height(cx,cy,A);if(b)guess+=(b[0]*(.94+.12*rn)-guess)*b[1];if(a){
      // estimates of large houses may still be far too high, so a big step above the usual height counts only in part
      const q=guess*1.25,m=a>q?a+(q-a)*.65*ss(600,1500,A):a;guess=b?m+(guess-m)*b[1]*(cla>.62?.3:.5):m}}
    const hall=p.ov&&!p.part&&known&&p.render_height>22&&A>120&&/^(church|chapel|cathedral)$/.test(p.cls||'')?p.render_height:0,h1=hall?Math.max(7,Math.min(26,hall*.4,Math.sqrt(A)*.75)):Math.max(2.6,known?p.render_height:guess)+rn2*.35,ht=lift(h1),mn=lift(p.render_min_height&&(p.syn||p.cls==='roof'||carried(p,o,cx,cy))?p.render_min_height:p.cls==='roof'?Math.max(2.4,h1-.7):0);if(h1>30)tallN++;const base=mn>0?p.syn||p.cls==='roof'?gc+mn:gl+mn-.4:gl-1.5,total=ht
    let wc=ht>38?TALL[rn*8|0]:WALL[rn*14|0]
    if(typeof p.colour==='string'&&/^#[0-9a-f]{6}$/i.test(p.colour)){const c=hex(p.colour),m=(c[0]+c[1]+c[2])/3;wc=c.map(v=>Math.max(40,Math.min(255,(m+(v-m)*1.7)*1.12+14)))}
    let rc=ht>32||A>2600&&ht<16&&clean.length===1?FLAT[rn2*5|0]:ROOF[rn2<.95?rn2/.95*6|0:6+(rn2*90|0)%2]
    if(REG&&!p.own){if(ht<=38)wc=REG.w[rn*REG.w.length|0];rc=rc!==FLAT[rn2*5|0]?REG.r[rn2*REG.r.length|0]:[[176,170,162],[150,148,146],[190,182,170],[132,130,130],[164,156,150]][rn2*5|0]}
    if(p.ov){if(p.wc)wc=p.wc;if(p.rc)rc=p.rc;else if(p.part&&p.wc&&(!p.rs||p.rs==='flat'))rc=p.wc.map(v=>v*.92)}
    // the roof has the colour it has in the picture
    if(EY&&!p.own&&!p.syn&&!p.rc&&A>(EY.sat?800:35)){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of o){x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}const S=[];for(let j=0;j<6;j++)for(let i=0;i<6;i++){const X=x0+(x1-x0)*(i+.5)/6,Y=y0+(y1-y0)*(j+.5)/6;if(!inRing(o,X,Y))continue;const c=EY.at(X,Y);if(!blank(c)&&!leafy(c,EY.sat))S.push(c)}
      if(S.length>4){S.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);const m=S.slice(S.length*.4|0,Math.ceil(S.length*.85)),c=[0,1,2].map(i=>m.reduce((s,v)=>s+v[i],0)/m.length),k=EY.sat?.4:.8,l=(c[0]+c[1]+c[2])/3;rc=rc.map((v,i)=>Math.max(30,Math.min(245,v*(1-k)+((l+(c[i]-l)*1.45)*.95)*k)))}}
    const slim=!p.ov&&h1>20&&h1<62&&mn===0&&A<95;if(slim){wc=[[244,226,190],[250,238,214],[230,206,176]][rn*3|0];rc=[[96,190,160],[206,84,56],[110,100,140]][rn2*3|0]} // church towers and chimneys, not offices
    if(p.own){wc=[[255,246,222],[255,232,178],[255,250,240],[255,221,164],[244,238,214],[255,214,190],[232,240,214],[250,226,140]][rn*8|0];rc=[[214,84,52],[226,104,62],[196,72,50],[168,82,62],[232,120,74],[150,92,78]][rn2*6|0]}
    if(dead){wc=[[196,190,186],[178,176,172],[208,200,188],[186,180,190]][rn*4|0];rc=[150,146,150]} // the abandoned Soviet garrison
    // roof type
    let kind='flat',rh=0,ins=null,E0=0
    let PL=null,fan=null,OB=null,M=null;const RS=p.ov&&({gable:'gabled','side_hipped':'hipped','quadruple_saltbox':'gabled','double_saltbox':'gabled',spherical:'dome',cone:'cone',conical:'cone'}[p.rs]||p.rs),FLT=RS==='flat'||p.cls==='roof'||!RS&&(p.part||REG&&rn2<REG.flat&&A<2600)
    if(RS&&RS!=='flat'&&p.cls!=='roof'){M=clean.map(r=>r.map(q=>[ex(q.x),ny(q.y)]));OB=obox(M[0]);const sh=OB?Math.min(OB.W,OB.L)*2:0,fill=OB?A/(4*OB.W*OB.L):0,room=Math.max(1,ht-mn)
      if(OB){const def={gabled:sh*.42,hipped:sh*.36,half_hipped:sh*.42,pyramidal:p.part?sh*.8:sh*.45,skillion:Math.min(sh*.25,2.5),gambrel:sh*.5,mansard:Math.min(4,sh*.4),saltbox:sh*.4,round:sh*.4,dome:sh*.5,onion:sh*1.15,cone:sh*.9,globe:sh}[RS]
        if(def){rh=Math.min(p.rhh||Math.min(def,ht*.55+1),room);if(/dome|onion|cone|globe/.test(RS)||RS==='pyramidal'&&(o.length!==4||fill<.93)){kind='fan';fan=PROFILE[RS]||PROFILE.cone}else if(/hipped|mansard|gabled/.test(RS)&&fill<.86&&!p.part)rh=0;else{PL=planes(RS,OB,rh,p.rd,p.ro==='across');kind=PL?'planes':'flat'}}}
      if(kind==='flat')rh=0}
    // the map knows no roof, or a sloped one over an outline that is no box: work it out from the outline and the neighbours
    let SK=null,flatRoof=0;if(kind==='flat'&&p.ov&&!p.part&&!p.syn&&!p.own&&p.cls!=='roof'&&mn===0&&(RS!=='flat')){const Mr=clean.map(r=>r.map(q=>[ex(q.x),ny(q.y)])),L=[],turn=[],share=[];for(const r of Mr)for(let i=0;i<r.length;i++){const a=r[(i+r.length-1)%r.length],b=r[i],c=r[(i+1)%r.length],l=Math.hypot(c[0]-b[0],c[1]-b[1]),l0=Math.hypot(b[0]-a[0],b[1]-a[1]);L.push(l);turn.push(((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))/(l*l0||1))}
      for(const r of clean)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/l,nn=(b.x-a.x)/l,q=.9/mk;let k=0;if(l*mk>2)for(const t of low?[.5]:[.3,.7])if(NB.at(a.x+(b.x-a.x)*t+nx*q,a.y+(b.y-a.y)*t+nn*q,cx,cy))k++;share.push(low?k:k/2)}
      const OB2=obox(Mr[0]),RP=plan({low,grand:GRAND.test(p.cls||''),A,ht,cls:p.cls||p.sub||'',share,turn,L,W:OB2?.W||9,N:Mr[0].length,hole:Mr.length>1,rn,rn2,k:REG?.k,land,la:cla*57.29578,lo:clo*57.29578,rs:RS});M=Mr
      if(RP.flat)flatRoof=1;else{SK=skel(Mr,RP.w,RP)||skel(Mr,RP.w.fill(1),RP);if(SK&&SK.top>.25){rh=Math.min(SK.top,ht-2.2);SK.k=rh/SK.top;SK.p=RP;kind='skel'}else{SK=null;if(W2(OB2)>6)flatRoof=1}}}
    if(kind==='flat'&&(RS==='flat'||flatRoof||p.part&&!p.wc)&&p.ov&&!p.syn&&!p.rc&&!p.own&&p.cls!=='roof')rc=flatColour(REG?.k,rn2)
    if(kind==='flat'&&!FLT&&!flatRoof&&ht<34&&mn===0){
      if(o.length===4&&clean.length===1){const L=o.map((a,i)=>{const b=o[(i+1)%4];return[ex(b.x)-ex(a.x),ny(b.y)-ny(a.y)]}),l=L.map(v=>Math.hypot(...v))
        if(Math.abs(L[0][0]*L[1][0]+L[0][1]*L[1][1])<.25*l[0]*l[1]&&Math.abs(l[0]-l[2])<.25*l[0]+1){E0=l[0]>=l[1]?0:1;const sh=Math.min(l[0],l[1]);if(sh<19&&A<900){kind='gable';rh=Math.min(sh*.42,ht*.62,6.5)}}}
      if(kind==='flat'&&(A<9000||clean.length>1)&&!(A>2600&&ht<9))for(const d of[3.6,2,1.1]){
        ins=clean.map(r=>r.map((b,i)=>{const a=r[(i+r.length-1)%r.length],c=r[(i+1)%r.length]
          let ux=ex(b.x)-ex(a.x),uy=ny(b.y)-ny(a.y),vx=ex(c.x)-ex(b.x),vy=ny(c.y)-ny(b.y);const l1=Math.hypot(ux,uy)||1,l2=Math.hypot(vx,vy)||1;ux/=l1;uy/=l1;vx/=l2;vy/=l2
          let mx=-uy-vy,my=ux+vx;const q=1+ux*vx+uy*vy;if(q<.25)return null;return{x:b.x+mx*d/q/mk,y:b.y-my*d/q/mk}}))
        const ok=ins.every((r,k)=>r.every((b,i)=>{const c=r[(i+1)%r.length],a0=clean[k][i],c0=clean[k][(i+1)%r.length];return b&&c&&((c.x-b.x)*(c0.x-a0.x)+(c.y-b.y)*(c0.y-a0.y))>0}))
        if(ok){kind='mansard';rh=d*.95;break}}}
    if(p.cls==='roof'&&mn>1.2&&!p.syn){const r=clean[0],st=Math.max(1,Math.ceil(r.length/8));for(let i=0;i<r.length;i+=st){const X=r[i].x+(cx-r[i].x)*.06,Y=r[i].y+(cy-r[i].y)*.06,g0=gh(X,Y),q=.22/mk;building([[{x:X-q,y:Y-q},{x:X-q,y:Y+q},{x:X+q,y:Y+q},{x:X+q,y:Y-q}]],{ov:1,syn:1,part:1,wm:'plain',render_height:base+.3-g0,wc:[176,178,182],rc:[176,178,182]})}}
    const top=mn>0||p.part?gc+Math.max(ht-rh,mn+.05):gc+Math.max(ht-rh,2.2),wh=top-(mn>0?base:gc)
    // a flat roof has a rim: its walls end a little above it. Only computers, on a phone nobody would see it
    const rim=kind==='flat'&&!low&&p.ov&&!p.part&&!p.syn&&!p.own&&A>90&&ht>6&&p.cls!=='roof'&&o.length<40?.65:0
    // walls
    idx=big9[blk(cx,cy)]
    for(const r of clean)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy);if(l<.05)continue
      const ne=dy/l,nn=-dx/l,holy=GRAND.test(p.cls||''),cols=l<2.2||slim||p.cls==='roof'||p.wm==='plain'||p.part&&(wh<2.4||A<14)||/shed|garage/.test(p.cls||'')?0:Math.max(1,Math.round(l/(holy?4.6:3.3))),off=(mn>0?0:base-gc),t=cols?holy?-wh:wh:p.wm==='metal'?.4:p.wm==='glass'?.48:p.wm==='stone'&&p.part?.3:0
      const v0=V(a.x,a.y,base,ne,nn,0,wc,0,off,t);V(b.x,b.y,base,ne,nn,0,wc,cols,off,t);V(b.x,b.y,top+rim,ne,nn,0,wc,cols,wh+rim,t);V(a.x,a.y,top+rim,ne,nn,0,wc,0,wh+rim,t)
      idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
    // shop signs that only light up at night: boards over the windows and narrow ones that stick out. The letters are invented shapes
    if(!T.vil&&!dead&&!p.own&&!slim&&mn===0&&ht>8.6&&A>120&&signN<2600&&!GRAND.test(p.cls||''))for(const r of clean)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy);if(l<7)continue;const h=hash(a.x|0,a.y|0),h2=hash(b.y|0,a.x|0);if(h>.66)continue
        const ne=dy/l,nn=-dx/l,sc=SIGN[h2*SIGN.length|0],P=(u,o)=>[a.x+(b.x-a.x)*u/l+ne*o/mk,a.y+(b.y-a.y)*u/l-nn*o/mk],keepI=idx;idx=fine[blk(cx,cy)];signN++
        const quad=(q,z,n)=>{const v0=vn;for(const[pt,y,u,v]of q)V(...pt,gc+y,n[0],n[1],0,sc,u,v,z);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
        if(h<.46){const w=Math.min(l-2,2.6+h2*3.4),u=1+(l-2-w)*((h*7)%1),y=2.95+.25*((h*13)%1),k=w/.62;quad([[P(u,.14),y,0,0],[P(u+w,.14),y,k,0],[P(u+w,.14),y+.72,k,1],[P(u,.14),y+.72,0,1]],.22,[ne,nn])}
        if(h>.36&&ht>10){const hh=Math.min(ht-5.4,2.8+h2*3),u=.8+(l-1.6)*((h*11)%1),y=4.1,k=hh/1.02;if(hh>1.6)quad([[P(u,.18),y+hh,0,0],[P(u,.18),y,k,0],[P(u,1.2),y,k,1],[P(u,1.2),y+hh,0,1]],.24,[-dx/l,-dy/l])}
        idx=keepI}
    const capAt=(rs,h,c)=>{const flat=[],hs=[];rs.forEach((r,k)=>{if(k)hs.push(flat.length/2);for(const q of r)flat.push(q.x,-q.y)})
      const t=earcut(flat,hs),v0=vn;for(let i=0;i<flat.length;i+=2)V(flat[i],-flat[i+1],h,0,0,1,c,0,wh+rh,0)
      for(let i=0;i<t.length;i+=3){const a=t[i],b=t[i+1],q=t[i+2],w=(flat[b*2]-flat[a*2])*(flat[q*2+1]-flat[a*2+1])-(flat[b*2+1]-flat[a*2+1])*(flat[q*2]-flat[a*2]);w>0?idx.push(v0+a,v0+b,v0+q):idx.push(v0+a,v0+q,v0+b)}}
    if(kind==='gable'){const q=[0,1,2,3].map(i=>o[(i+E0)%4]),m=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),r1=m(q[1],q[2]),r0=m(q[3],q[0])
      const side=(a,b,c,d)=>{const dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy)||1,w=Math.hypot(ex(c.x)-ex(b.x),ny(c.y)-ny(b.y))||1,k=Math.hypot(rh,w)
        const v=[rh/k*dy/l,-rh/k*dx/l,w/k],v0=V(a.x,a.y,top,...v,rc,0,wh,.1);V(b.x,b.y,top,...v,rc,l,wh,.1);V(c.x,c.y,top+rh,...v,rc,l,wh+rh,.1);V(d.x,d.y,top+rh,...v,rc,0,wh+rh,.1);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
      side(q[0],q[1],r1,r0);side(q[2],q[3],r0,r1)
      const end=(a,b,c)=>{const dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy)||1,v=[dy/l,-dx/l,0],v0=V(a.x,a.y,top,...v,wc,0,wh,0);V(b.x,b.y,top,...v,wc,0,wh,0);V(c.x,c.y,top+rh,...v,wc,0,wh+rh,0);idx.push(v0,v0+1,v0+2)}
      end(q[1],q[2],r1);end(q[3],q[0],r0)}
    else if(kind==='planes'){const rt=p.rm==='metal'||p.rm==='copper'?0:p.rm==='glass'?.48:p.rm==='concrete'?0:.1,W1=(X,Y,h,n,c,u,a,t)=>V(X/mk+2048,2048-Y/mk,h,n[0],n[1],n[2],c,u,a,t)
      for(const[q,Rr]of pieces(PL,M)){const g=Math.hypot(q[0],q[1]),k=Math.hypot(g,1),nn=[-q[0]/k,-q[1]/k,1/k],flat=[],hs=[];Rr.forEach((r,i)=>{if(i)hs.push(flat.length/2);for(const a of r)flat.push(a[0],a[1])});const tr=earcut(flat,hs),v0=vn;for(let i=0;i<flat.length;i+=2){const X=flat[i],Y=flat[i+1],h=Math.max(0,q[0]*X+q[1]*Y+q[2]);W1(X,Y,top+h,nn,rc,g>.01?(X*-q[1]+Y*q[0])/g:X,wh+h,rt)}
        for(let i=0;i<tr.length;i+=3){const[a,b,c]=[tr[i],tr[i+1],tr[i+2]],w=(flat[b*2]-flat[a*2])*(flat[c*2+1]-flat[a*2+1])-(flat[b*2+1]-flat[a*2+1])*(flat[c*2]-flat[a*2]);w>0?idx.push(v0+a,v0+b,v0+c):idx.push(v0+a,v0+c,v0+b)}}
      for(const r of M)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const nn=[(b[1]-a[1])/l,-(b[0]-a[0])/l,0],B2=breaks(PL,a,b);for(let j=1;j<B2.length;j++){const P1=[a[0]+(b[0]-a[0])*B2[j-1],a[1]+(b[1]-a[1])*B2[j-1]],P2=[a[0]+(b[0]-a[0])*B2[j],a[1]+(b[1]-a[1])*B2[j]],h1=roofAt(PL,...P1),h2=roofAt(PL,...P2);if(h1<.03&&h2<.03||B2[j]-B2[j-1]<1e-5)continue
          const v0=W1(...P1,top,nn,wc,0,wh,0);W1(...P2,top,nn,wc,0,wh,0);W1(...P2,top+h2,nn,wc,0,wh+h2,0);W1(...P1,top+h1,nn,wc,0,wh+h1,0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}}}
    else if(kind==='skel'){const rt=p.rm==='metal'||p.rm==='copper'||p.rm==='concrete'?0:.1
      for(const f of SK.F){const e=f.e,up=e.w===0,q=f.q,ux=e.ny,uy=-e.nx;let g=0;if(!up){let m=0,x=0;for(const a of q){const d=(a[0]-q[0][0])*e.nx+(a[1]-q[0][1])*e.ny,z=(a[2]-q[0][2])*SK.k;if(Math.abs(d)>Math.abs(x)){x=d;m=z/d}}g=m}
        const k=Math.hypot(g,1),n=up?[-e.nx,-e.ny,0]:[-e.nx*g/k,-e.ny*g/k,1/k],v0=vn;for(const a of q)V(a[0]/mk+2048,2048-a[1]/mk,top+a[2]*SK.k,n[0],n[1],n[2],up?wc:rc,up?0:a[0]*ux+a[1]*uy,wh+a[2]*SK.k,up?0:rt)
        if(q.length===3)idx.push(v0,v0+1,v0+2);else if(q.length===4&&q.every((a,i)=>{const b=q[(i+1)%4],c=q[(i+2)%4],X=p=>up?p[0]*ux+p[1]*uy:p[0],Y=p=>up?p[2]:p[1];return(X(b)-X(a))*(Y(c)-Y(b))-(Y(b)-Y(a))*(X(c)-X(b))>=0}))idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3);else{const fl=[];for(const a of q)fl.push(up?a[0]*ux+a[1]*uy:a[0],up?a[2]:a[1]);const t=earcut(fl);for(let i=0;i<t.length;i+=3){const[a,b,c]=[t[i],t[i+1],t[i+2]],w=(fl[b*2]-fl[a*2])*(fl[c*2+1]-fl[a*2+1])-(fl[b*2+1]-fl[a*2+1])*(fl[c*2]-fl[a*2]);w>0?idx.push(v0+a,v0+b,v0+c):idx.push(v0+a,v0+c,v0+b)}}}
      if(SK.caps.length){const fl=[],hs=[],ar=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return s},outer=SK.caps.filter(c=>ar(c)>0),inner=SK.caps.filter(c=>ar(c)<=0),has=(r,a)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i][1]>a[1]!==r[j][1]>a[1]&&a[0]<(r[j][0]-r[i][0])*(a[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c}
        for(const o of outer)capAt([o,...inner.filter(h=>outer.length<2||has(o,h[0]))].map(r=>r.map(a=>({x:a[0]/mk+2048,y:2048-a[1]/mk}))),top+rh,rc.map(v=>v*.93+10))}}
    else if(kind==='fan'){const r=M[0],n0=r.length;let gx=0,gy=0,ga=0;for(let i=0;i<n0;i++){const a=r[i],b=r[(i+1)%n0],k=a[0]*b[1]-b[0]*a[1];ga+=k;gx+=(a[0]+b[0])*k;gy+=(a[1]+b[1])*k}gx/=3*ga;gy/=3*ga;const rt=p.rm==='glass'?.48:rc[0]>200&&rc[2]<110?.4:p.rm==='roof_tiles'||fan===PROFILE.cone&&p.rm!=='metal'&&p.rm!=='copper'?.1:0,sm=fan!==PROFILE.cone||n0>9
      for(let k=1;k<fan.length;k++){const[r0,z0]=fan[k-1],[r1,z1]=fan[k];for(let i=0;i<n0;i++){const a=r[i],b=r[(i+1)%n0],P=(q,f)=>[gx+(q[0]-gx)*f,gy+(q[1]-gy)*f],NN=(q)=>{let e=q[0]-gx,m=q[1]-gy;const l=Math.hypot(e,m)||1,dz=(z1-z0)*rh,dr=(r0-r1)*l,k2=Math.hypot(dz,dr)||1;return[e/l*dz/k2,m/l*dz/k2,dr/k2]},mid2=[(a[0]+b[0])/2,(a[1]+b[1])/2],na=sm?NN(a):NN(mid2),nb2=sm?NN(b):NN(mid2),l=Math.hypot(b[0]-a[0],b[1]-a[1])
          const Q=(q,z,nn,u)=>V(q[0]/mk+2048,2048-q[1]/mk,top+z*rh,nn[0],nn[1],nn[2],rc,u,wh+z*rh,rt),v0=Q(P(a,r0),z0,na,0);Q(P(b,r0),z0,nb2,l);Q(P(b,r1),z1,nb2,l);Q(P(a,r1),z1,na,0);idx.push(v0,v0+1,v0+2);if(r1>0)idx.push(v0,v0+2,v0+3)}}
      if(fan[0][0]<1&&RS!=='globe')capAt(clean,top,rc)}
    else if(kind==='mansard'){clean.forEach((r,k)=>r.forEach((a,i)=>{const b=r[(i+1)%r.length],c=ins[k][(i+1)%r.length],d=ins[k][i],dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy)||1,v=[.69*dy/l,-.69*dx/l,.72]
        const al=q=>((ex(q.x)-ex(a.x))*dx+(ny(q.y)-ny(a.y))*dy)/l,v0=V(a.x,a.y,top,...v,rc,0,wh,.1);V(b.x,b.y,top,...v,rc,l,wh,.1);V(c.x,c.y,top+rh,...v,rc,al(c),wh+rh,.1);V(d.x,d.y,top+rh,...v,rc,al(d),wh+rh,.1);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}));capAt(ins,top+rh,rc.map(v=>v*.93+12))}
    else{capAt(clean,top,rc)
      if(rim){const c=wc.map(v=>v*.94);for(const r of clean)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy);if(l<.3)continue;const ne=dy/l,nn=-dx/l,v0=V(a.x,a.y,top,-ne,-nn,0,c,0,wh,0);V(b.x,b.y,top,-ne,-nn,0,c,0,wh,0);V(b.x,b.y,top+rim,-ne,-nn,0,c,0,wh,0);V(a.x,a.y,top+rim,-ne,-nn,0,c,0,wh,0);idx.push(v0+1,v0,v0+3,v0+1,v0+3,v0+2)}
        // and a large one a room for the stairs or the lift
        if(A>150&&ht>9&&inRing(o,cx,cy)&&!clean.slice(1).some(r=>inRing(r,cx,cy))){const b=OB||obox(o.map(q=>[ex(q.x),ny(q.y)]));if(b&&b.W>4){const w=Math.min(6.5,b.W*.55),d=Math.min(9,b.L*.4);if([[1,1],[1,-1],[-1,1],[-1,-1]].every(([i,j])=>inRing(o,cx+(b.u[0]*i*d*.6+b.v[0]*j*w*.6)/mk,cy-(b.u[1]*i*d*.6+b.v[1]*j*w*.6)/mk))){const keep=idx;crate(cx,cy,top-.1,d,w,2.7+rn,wc.map(v=>v*.96),Math.atan2(b.u[1],b.u[0]),rc);idx=keep}}}}}
    if(!dead&&!p.part&&!p.syn&&ht<12&&A>38&&A<340&&(kind==='gable'||kind==='mansard'||kind==='skel')&&rn2>.12){let ax=cx,ay=cy,ah=top+rh*.7;if(kind==='gable'){const m=(a,b)=>[(a.x+b.x)/2,(a.y+b.y)/2],e0=m(o[(1+E0)%4],o[(2+E0)%4]),e1=m(o[(3+E0)%4],o[E0]),t=.28+.2*rn;ax=e0[0]+(e1[0]-e0[0])*t;ay=e0[1]+(e1[1]-e0[1])*t;ah=top+rh-.35}else if(kind==='skel'){let b=null;for(const f of SK.F)for(const a of f.q)if(!b||a[2]>b[2])b=a;ax=b[0]/mk+2048;ay=2048-b[1]/mk;ah=top+b[2]*SK.k-.45}else{const q=ins[0],j=(rn*q.length)|0;ax=q[j].x*.7+cx*.3;ay=q[j].y*.7+cy*.3;ah=top+rh-.5}crate(ax,ay,ah,.62,.62,1.35,rn>.5?[222,120,86]:[240,228,214],rn*3)}
    if(p.own&&A>38){let bi=-1,bl=0,bd=1e9;o.forEach((a,i)=>{const b=o[(i+1)%o.length],l=Math.hypot(b.x-a.x,b.y-a.y)*mk;if(l<3)return;const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;let d=1e9;for(const s of PLOTS().built)if(s.gate){const dx=(s.gate[0]-x)*4096-mx,dy=(s.gate[1]-y)*4096-my;d=Math.min(d,dx*dx+dy*dy)}if(d<bd){bd=d;bi=i;bl=l}})
      if(bi>=0){const a=o[bi],b=o[(bi+1)%o.length],dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy),ne=dy/l,nn=-dx/l,t=.5,w=.62/l,P=(u,off)=>[a.x+(b.x-a.x)*u+ne*off/mk,a.y+(b.y-a.y)*u-nn*off/mk],c=[[140,84,52],[60,120,96],[176,64,56],[80,90,140]][rn*4|0],gq=gh(cx,cy);idx=fine[blk(cx,cy)];for(const[ww,h2,off,cc]of[[1.45,2.5,.05,[255,252,244]],[1,2.15,.09,c]]){const q=[P(t-w*ww,off),P(t+w*ww,off)],v0=V(...q[0],gq-.3,ne,nn,0,cc,0,8,0);V(...q[1],gq-.3,ne,nn,0,cc,0,8,0);V(...q[1],gq+h2,ne,nn,0,cc,0,8,0);V(...q[0],gq+h2,ne,nn,0,cc,0,8,0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}}}
    // the exact roof, so you can stand on it: 1 gable (a point on the ridge, the direction across it, half the width), 2 sloped rim (its width)
    let rf=null;if(kind==='gable'){const q=[0,1,2,3].map(i=>o[(i+E0)%4]),M=(a,b)=>[(ex(a.x)+ex(b.x))/2,(ny(a.y)+ny(b.y))/2],r1=M(q[1],q[2]),r0=M(q[3],q[0]),l=Math.hypot(r1[0]-r0[0],r1[1]-r0[1])||1,nx=-(r1[1]-r0[1])/l,nn=(r1[0]-r0[0])/l;rf=[1,top,rh,Math.max(.5,Math.abs((ex(q[0].x)-r0[0])*nx+(ny(q[0].y)-r0[1])*nn)),r0[0],r0[1],nx,nn]}else if(kind==='mansard')rf=[2,top,rh,rh/.95,0,0,0,0];else if(kind==='skel'){const P=SK.p;let m=0;P.w.forEach((w,i)=>{if(i<24&&!w)m+=2**i});rf=[3,top,rh,P.s1*SK.k,P.tb>1e8?1e4:P.tb,(P.s2??P.s1)*SK.k,m,0]}else if(kind==='planes'&&RS==='gabled'){const g=Math.hypot(PL[0][0],PL[0][1]);rf=[1,top,rh,rh/g,OB.c[0],OB.c[1],PL[0][0]/g,PL[0][1]/g]}
    solids.push({r:clean.map(r=>r.flatMap(q=>[ex(q.x),ny(q.y)])),b:mn>0?base:-1e4,t:top+(kind==='planes'&&!rf?rh*.5:kind==='fan'?rh*.35:rh),rf})
    // a church without mapped parts gets its tower, a mosque its dome and minaret: that is how you know a village from far away
    if(p.ov&&!p.part&&!p.syn&&mn===0&&A>70&&A<4500&&/^(church|chapel|cathedral|mosque)$/.test(p.cls||'')&&(hall||!(known&&h1>24))){const Bx=obox(clean[0].map(q=>[ex(q.x),ny(q.y)]));if(Bx){const mos=p.cls==='mosque',W=Math.min(Bx.W*2,Bx.L*2),west=Bx.u[0]>0?-1:1,s=mos?1.5:Math.max(2.6,Math.min(W*.62,p.cls==='chapel'?3.4:7)),H1=hall?hall*.68:ht*(p.cls==='chapel'?1.35:1.9)+(mos?8:5),e0=Bx.c[0]+Bx.u[0]*west*(Bx.L-s*.55)+(mos?Bx.v[0]*Bx.W*.9:0),n1=Bx.c[1]+Bx.u[1]*west*(Bx.L-s*.55)+(mos?Bx.v[1]*Bx.W*.9:0)
      const ring=(cx2,cy2,r2,k,u)=>{const a0=Math.atan2(u[1],u[0])+(k===4?Math.PI/4:0),q=[];for(let i=0;i<=k;i++){const a=a0+(i%k)/k*Math.PI*2;q.push({x:(cx2+Math.cos(a)*r2)/mk+2048,y:2048-(cy2+Math.sin(a)*r2)/mk})}return q}
      const sty=REG?.k,on=/central|east/.test(sty||'')&&rn>.35,cap=mos?'cone':on&&hall<60?'onion':'pyramidal',rh2=hall?hall*.32:mos?s*2.2:on?s*1.6:/med|latin/.test(sty||'')?s*.45:s*(1.5+rn2)
      building([ring(e0,n1,mos?s*.6:s*.707,mos?10:4,Bx.u)],{ov:1,syn:1,part:1,cls:p.cls,render_height:H1+rh2,rhh:rh2,rs:cap,wc,rc:mos?[120,140,150]:on?rn2>.5?[98,150,132]:[96,92,96]:rc,rm:on?'copper':null})
      if(mos&&!p.rs)building([ring(Bx.c[0],Bx.c[1],Bx.W*.62,16,Bx.u)],{ov:1,syn:1,part:1,render_min_height:ht-.2,render_height:ht+1.2+Bx.W*.62,rhh:Bx.W*.62,rs:'dome',wc,rc:rn2>.5?[150,176,178]:wc,rm:'metal'})}}}

  // the rule: nothing stands on a road. Small things and small houses move to its side, or go
  const RDS=(T.transportation||[]).filter(CARS),free=offRoad(RDS,mk,()=>.55),kerb=offRoad(RDS.filter(f=>f.p.class!=='service'),mk,()=>.7),stopAt=offRoad(RDS,mk,()=>2.4)
  const stops=[...(T.poi||[]).filter(f=>f.p.subclass==='bus_stop').map(f=>f.g[0][0]),...(ST||[]).filter(f=>f.t===1&&f.c==='bus_stop').map(f=>f.g[0][0])],huts=[]
  const placed=f=>{const r=f.g[0],p=f.p;if(!r||p.part||p.own||p.syn||T.vil||f.g.length>1||(f.x1-f.x0)*(f.y1-f.y0)*mk*mk>1600)return f
    let A=0;for(let i=0,j=r.length-1;i<r.length;j=i++)A+=r[j].x*r[i].y-r[i].x*r[j].y;A=Math.abs(A)/2*mk*mk;if(A>800)return f
    let ox=0,oy=0,ok=false;for(let n=0;n<5;n++){let bx=0,by=0,bd=0,bad=false;for(let i=1;i<r.length;i++)for(const t of[0,.5]){const X=r[i-1].x+(r[i].x-r[i-1].x)*t+ox,Y=r[i-1].y+(r[i].y-r[i-1].y)*t+oy;if(X<0||Y<0||X>4096||Y>4096)continue;const q=kerb(X,Y,1);if(!q){bad=true;continue}const d=Math.hypot(q[0]-X,q[1]-Y);if(d>bd){bd=d;bx=q[0]-X;by=q[1]-Y}}
      if(!bd&&!bad){ok=true;break}if(!bd||Math.hypot(ox+bx,oy+by)*mk>(A<220?9:3))break;ox+=bx;oy+=by}
    if(!ok)return A<70?null:f
    const cx=(f.x0+f.x1)/2+ox,cy=(f.y0+f.y1)/2+oy,hut=A<34&&stops.some(q=>Math.hypot(q.x-cx,q.y-cy)*mk<16);if(hut)huts.push([cx,cy]);if(!ox&&!oy&&!hut)return f
    // a hut at a bus stop is an open shelter
    return{...f,x0:f.x0+ox,x1:f.x1+ox,y0:f.y0+oy,y1:f.y1+oy,p:hut?{...p,cls:'roof',floors:0,render_height:2.7,render_min_height:0,rs:'flat',rc:[96,104,112],wc:[96,104,112]}:p,g:f.g.map(r=>r.map(q=>({x:q.x+ox,y:q.y+oy})))}}
  // a building that a bridge may run through waits until the decks are known (gates.js)
  const BRD=(T.transportation||[]).filter(f=>f.t===2&&f.L*mk>=5&&ROAD[f.p.class]),waits=[],plates=[],tubeBox=[]
  // tunnels with little land above them, cuttings and ways through houses leave their room free as well
  {const put=(g,w,z,tun=6.5)=>{for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],l=Math.hypot(b.x-a.x,b.y-a.y),X=-(b.y-a.y)/(l||1)*w/mk,Y=(b.x-a.x)/(l||1)*w/mk,za=z(a,i-1),zb=z(b,i);if(l*mk<.05||Math.min(gh(a.x,a.y)-za,gh(b.x,b.y)-zb)>14)continue;const q={q:[{x:a.x+X,y:a.y+Y},{x:a.x-X,y:a.y-Y},{x:b.x-X,y:b.y-Y},{x:b.x+X,y:b.y+Y}],b:Math.min(za,zb)-.5,t:Math.max(za,zb),car:true,tun};plates.push(q);tubeBox.push(withBox({},2,[q.q]))}}
    for(const l of TUN.tubes)put(l.g,l.w+SIDE,(q,i)=>l.z[i],8.5);for(const l of TUN.cuts)for(let i=1;i<l.g.length;i++)if(l.d[i]>.5||l.d[i-1]>.5)put([l.g[i-1],l.g[i]],l.w+SIDE,(q,j)=>l.z[i-1+j])
    for(const f of T.transportation||[])if(f.t===2&&RANK[f.p.class]!==undefined&&passage(f,mk))for(const g of f.g){const p=[g[0]];for(let i=1;i<g.length;i++){const a=g[i-1],n=Math.ceil(Math.hypot(g[i].x-a.x,g[i].y-a.y)*mk/4);for(let j=1;j<=n;j++)p.push({x:a.x+(g[i].x-a.x)*j/n,y:a.y+(g[i].y-a.y)*j/n})}put(p,rwd(f)*.55+.3,q=>gh(q.x,q.y))}}
  const draw=f=>{
    let cur=null,sg=0;const flush=()=>{if(cur)try{building(cur,f.p)}catch(e){}}
    for(const r of f.g){if(r.length<4)continue;let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j].x-r[i].x)*(r[i].y+r[j].y)
      if(!sg)sg=Math.sign(s)||1;if(s*sg>0||!cur){flush();cur=[r]}else cur.push(r)}flush()}
  for(const f0 of T.building||[]){if(f0.t!==3||f0.p.hide_3d)continue;const f=placed(f0);if(!f)continue;if(!f.p.own&&(BRD.some(b=>b.x0<f.x1&&b.x1>f.x0&&b.y0<f.y1&&b.y1>f.y0)||tubeBox.some(b=>b.x0<f.x1&&b.x1>f.x0&&b.y0<f.y1&&b.y1>f.y0)))waits.push(f);else draw(f)}

  // fences and hedges of the village
  // the plot lines and the map's roads do not always agree: never put a fence on a street
  const RS=[];if(T.vil)for(const f of T.transportation||[]){if(f.t!==2||!/^(minor|tertiary|secondary)$/.test(f.p.class))continue;const w=(rwd(f)/2+.35)/mk;for(const g of f.g)for(let i=1;i<g.length;i++)RS.push([g[i-1].x,g[i-1].y,g[i].x,g[i].y,w])}
  const onRoad=(rs,px,py)=>rs.some(([ax,ay,bx,by,w])=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-ax-dx*t,py-ay-dy*t)<w})
  if(T.vil)for(const[a,b,ty,k]of PLOTS().segs){const ax=(a[0]-x)*4096,ay=(a[1]-y)*4096,bx=(b[0]-x)*4096,by=(b[1]-y)*4096,mx=(ax+bx)/2,my=(ay+by)/2;if(mx<0||my<0||mx>=4096||my>=4096)continue
    const L=Math.hypot(bx-ax,by-ay)*mk;if(L<.8)continue;const dx=(bx-ax)/L*mk,dy=(by-ay)/L*mk,an=Math.atan2(-dy,dx),at=t=>[ax+(bx-ax)*t,ay+(by-ay)*t],rs=RS.filter(q=>Math.min(q[0],q[2])-q[4]<Math.max(ax,bx)&&Math.max(q[0],q[2])+q[4]>Math.min(ax,bx)&&Math.min(q[1],q[3])-q[4]<Math.max(ay,by)&&Math.max(q[1],q[3])+q[4]>Math.min(ay,by)),road=t=>rs.length&&onRoad(rs,...at(t))
    if(ty===1||ty===3&&k>.5){const n=Math.max(1,Math.round(L/5));for(let i=0;i<n;i++){if(road((i+.5)/n))continue;const[px,py]=at((i+.5)/n);crate(px,py,gh(px,py)-.4,L/n+.05,.75,1.55+.3*hash(i,k*999),k>.5?[70,168,74]:[96,190,84],an,k>.5?[104,200,92]:[136,214,100])}}
    else{const col=ty===0?[[255,253,246],[196,132,78],[120,186,150],[236,206,140],[176,120,92]][k*5|0]:[186,180,198],h=ty===0?1.15:1.3,n=Math.max(1,Math.round(L/2.4));for(let i=0;i<=n;i++){if(road(i/n))continue;const[px,py]=at(i/n);crate(px,py,gh(px,py)-.3,.13,.13,h+.42,col,an)}
      for(let i=0;i<n;i++){if(road(i/n)||road((i+1)/n))continue;const p=at(i/n),q=at((i+1)/n),e=-dy,f=dx,hp=gh(...p),hq=gh(...q),ne=e,nn=-f;idx=fine[blk(mx,my)];for(const[lo,hi]of ty===0?[[.28,.5],[.74,.98]]:[[.1,.16],[.6,.66],[1.12,1.18]]){const v0=V(...p,hp+lo,ne,nn,.2,col,0,8,0);V(...q,hq+lo,ne,nn,.2,col,0,8,0);V(...q,hq+hi,ne,nn,.2,col,0,8,0);V(...p,hp+hi,ne,nn,.2,col,0,8,0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
        if(ty===0&&T.vil)for(let s=1;s<5;s++){const u=[p[0]+(q[0]-p[0])*s/5,p[1]+(q[1]-p[1])*s/5],hu=hp+(hq-hp)*s/5,w=.07/L,c=[(bx-ax)*w,(by-ay)*w],v0=V(u[0]-c[0],u[1]-c[1],hu+.1,ne,nn,.2,col,0,8,0);V(u[0]+c[0],u[1]+c[1],hu+.1,ne,nn,.2,col,0,8,0);V(u[0]+c[0],u[1]+c[1],hu+h,ne,nn,.2,col,0,8,0);V(u[0]-c[0],u[1]-c[1],hu+h,ne,nn,.2,col,0,8,0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}}}}
  // street life: parked cars, lamps, bus stops, playgrounds, wells
  const nb=(T.building||[]).length?Math.min(1,solids.length/220):0;let cars=0,lamps=0,kk=0
  const CAR=[[232,62,52],[46,134,222],[255,255,255],[255,200,40],[60,60,84],[96,190,110],[236,130,50],[150,190,220]]
  const lampL=[],XYZ=(px,py,h)=>{const la=latOf((y+py/4096)/n),lo=lonOf((x+px/4096)/n),cl=Math.cos(la),r=R+h;return[cl*Math.cos(lo)*r-cen[0],Math.sin(la)*r-cen[1],-cl*Math.sin(lo)*r-cen[2]]},lampAt=(px,py,h)=>lampL.push(...XYZ(px,py,h))
  // things on the pavement: benches, bins, planters, post boxes, signs, hydrants, bollards
  const many=(c,n)=>{let k=0;if(ST)for(const f of ST)if(f.c===c&&++k>=n)return true;return false},realProps=many('bench',12),realLamps=many('street_lamp',15)
  // the drawn look (look.js) leaves out a part of the small things, always the same ones
  const thin=(px,py,k)=>calm&&hash(Math.round(px)+5,Math.round(py)+9)>=k,THIN={street_lamp:.25,bench:.15,post_box:.4,waste_basket:0,bollard:0,fire_hydrant:0}
  let props=0;const prop=(px,py,an,ux,uy,h,h2)=>{if(thin(px,py,.15)||props>380||!free(px,py)||near(px,py)||px<0||py<0||px>=4096||py>=4096)return;const g0=gh(px,py),P=(a,b)=>[px+ux*a+uy*b,py+uy*a-ux*b];props++
    if(h<.16){crate(...P(0,0),g0+.42,1.7,.46,.08,[186,112,62],an);crate(...P(0,.24),g0+.62,1.7,.07,.38,[186,112,62],an);for(const s of[-.65,.65])crate(...P(s,0),g0,.09,.42,.44,[74,72,100],an);if(h2>.4){crate(...P(1.35,0),g0,.42,.42,.8,[52,150,110],an);crate(...P(1.35,0),g0+.8,.48,.48,.08,[40,110,86],an)}}
    else if(h<.30){crate(...P(0,0),g0,1.5,.6,.5,[214,150,110],an,[120,84,60]);for(let i=0;i<5;i++)crate(...P(-.55+i*.28,(i%2-.5)*.2),g0+.48,.2,.2,.2+.12*hash(i,h*99),[[255,92,120],[255,206,60],[255,255,255],[200,120,240],[96,186,84]][(i+h2*50|0)%5],an+i)}
    else if(h<.36){crate(...P(0,0),g0,.46,.4,1.25,[222,50,44],an);crate(...P(0,0),g0+1.25,.54,.48,.12,[180,34,34],an);crate(...P(0,-.21),g0+.92,.28,.03,.06,[60,20,30],an)}
    else if(h<.50){crate(...P(0,0),g0,.08,.08,2.5,[150,150,172]);const c=[[232,58,50],[38,110,220],[255,204,40]][h2*3|0];crate(...P(0,0),g0+2,.62,.05,.62,c,an+1.571,c);crate(...P(0,0),g0+2.2,.40,.07,.2,[255,255,255],an+1.571)}
    else if(h<.66){crate(...P(0,0),g0,.3,.3,.62,[238,74,52],an);crate(...P(0,0),g0+.62,.2,.2,.14,[255,204,40],an);crate(...P(0,0),g0+.32,.52,.14,.14,[255,204,40],an)}
    else if(h<.76)for(let i=-2;i<3;i++){crate(...P(i*1.3,-.3),g0,.16,.16,.8,[92,88,122],an);crate(...P(i*1.3,-.3),g0+.8,.2,.2,.08,[255,250,240],an)}
    else if(h<.90)for(let i=0;i<3;i++){const s=.5+.35*hash(i,h*77);crate(...P(i*.8-.8,.25),g0-.1,.9*s,.8*s,1.05*s,[86,172,78],an+i,[118,204,96])}}
  if(nb>.08)for(const f of T.transportation||[]){if(f.t!==2||!/^(minor|tertiary|secondary)$/.test(f.p.class)||f.p.brunnel)continue;const rw=rwd(f)*.55
    for(const g of f.g){let acc=hash(Math.round(g[0].x),Math.round(g[0].y))*20;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],l=Math.hypot(b.x-a.x,b.y-a.y)*mk;if(l<.5)continue;const ux=(b.x-a.x)/l,uy=(b.y-a.y)/l;for(;acc<l;acc+=19){const px=a.x+ux*acc,py=a.y+uy*acc;if(px<0||py<0||px>=4096||py>=4096||near(px,py))continue;const h=hash(Math.round(px),Math.round(py)),an=Math.atan2(-uy,ux),sd=h*100%1>.5?1:-1,k=kk++
        const lx=px+uy*(rw+1),ly=py-ux*(rw+1);if(k%2===0&&lamps<420&&!realLamps){if(thin(lx,ly,.25)||!free(lx,ly))continue;lamps++;const g0=gh(lx,ly);crate(lx,ly,g0-.3,.14,.14,5.2,[120,116,146]);kind0=.2;crate(lx-uy*.7,ly+ux*.7,g0+4.8,.34,1.3,.16,[255,240,170],an);kind0=0;lampAt(lx-uy*.7,ly+ux*.7,g0+4.75)}
        else if(k%2&&!realProps)prop(px+uy*(rw+1.1),py-ux*(rw+1.1),an,ux,uy,hash(Math.round(py),Math.round(px)+3),h)
}acc-=l}}}
  for(const f of T.poi||[]){let q=f.g[0][0];const k=f.p.subclass,h=hash(Math.round(q.x),Math.round(q.y));let a=h*3.1;if(q.x<0||q.y<0||q.x>=4096||q.y>=4096||near(q.x,q.y))continue
    {const o=(k==='bus_stop'?stopAt:free)(q.x,q.y,1);if(!o)continue;q={x:o[0],y:o[1]};if(k==='bus_stop'&&o.length>2)a=o[2]}const g0=gh(q.x,q.y)
    if(k==='bus_stop'){const sx=q.x+Math.cos(a)*2.6/mk,sy=q.y-Math.sin(a)*2.6/mk;if(!huts.some(b=>Math.hypot(b[0]-q.x,b[1]-q.y)*mk<22)){crate(q.x,q.y,g0-.3,3.4,.12,2.7,[127,208,236],a);crate(q.x,q.y,g0+2.4,3.8,1.7,.16,[255,200,40],a)}if(free(sx,sy)){crate(sx,sy,g0-.2,.12,.12,2.9,[90,86,120]);crate(sx,sy,g0+2.6,.1,.75,.75,[31,107,224],a)}}
    else if(k==='playground'){crate(q.x,q.y,g0-.2,1.5,1.5,1.7,[255,200,40],a,[232,62,52]);for(const s of[-1,1])crate(q.x+s*3.4/mk,q.y+2/mk,g0-.2,.14,.14,2.5,[232,62,52]);crate(q.x,q.y+2/mk,g0+2.2,6.9,.16,.16,[46,134,222]);for(const s of[-1,1])crate(q.x+s*1.5/mk,q.y+2/mk,g0+.45,.6,.3,.08,[255,140,40]);for(let i=0;i<5;i++)crate(q.x+(1.1+i*.55)/mk,q.y,g0-.2,.56,.7,1.55-i*.3,[96,190,240])}
    else if(k==='drinking_water'||k==='fountain'){crate(q.x,q.y,g0-.2,k==='fountain'?3:.5,k==='fountain'?3:.4,k==='fountain'?.7:1.25,k==='fountain'?[226,214,240]:[46,134,222],a,k==='fountain'?[28,180,245]:[46,134,222]);if(k==='fountain')crate(q.x,q.y,g0,.6,.6,1.6,[240,232,250],a,[150,220,255])}
    else if(k==='memorial'||k==='monument'||k==='wayside_cross'){crate(q.x,q.y,g0-.3,1.7,1.7,.8,[214,202,220],a);crate(q.x,q.y,g0+.5,.8,.8,2.3,[240,230,214],a)}}

  // a bar between two points in space
  const bar=(p,h0,q,h1,w,c)=>{idx=fine[blk(Math.max(1,Math.min(4095,(p.x+q.x)/2)),Math.max(1,Math.min(4095,(p.y+q.y)/2)))];let d=[(q.x-p.x)*mk,(p.y-q.y)*mk,h1-h0];const l=Math.hypot(...d);if(l<.01)return;d=d.map(v=>v/l);const g=Math.hypot(d[0],d[1]),a=g>.02?[d[1]/g,-d[0]/g,0]:[1,0,0],e=[a[1]*d[2]-a[2]*d[1],a[2]*d[0]-a[0]*d[2],a[0]*d[1]-a[1]*d[0]]
    for(const[n,s]of[[a,e],[e,a.map(v=>-v)],[a.map(v=>-v),e.map(v=>-v)],[e.map(v=>-v),a]]){const P=(o,h,k)=>V(o.x+(n[0]+s[0]*k)*w/2/mk,o.y-(n[1]+s[1]*k)*w/2/mk,h+(n[2]+s[2]*k)*w/2,n[0],n[1],n[2],c,0,0,0),v0=P(p,h0,-1);P(q,h1,-1);P(q,h1,1);P(p,h0,1);const x=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]];x[0]*n[0]+x[1]*n[1]+x[2]*n[2]>0?idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3):idx.push(v0,v0+2,v0+1,v0,v0+3,v0+2)}}
  // the real small things, each where the map has it
  if(!T.own)onStreet(T,ST,mk);const wood=[];if(ST){const M=(q,e,m)=>({x:q.x+e/mk,y:q.y-m/mk}),IN=q=>q.x>=0&&q.y>=0&&q.x<4096&&q.y<4096&&!near(q.x,q.y)
    const round=(q,r,h0,h1,wc,o={})=>{const a=[];for(let i=0;i<=14;i++)a.push(M(q,Math.cos(i%14/14*6.2832)*r,Math.sin(i%14/14*6.2832)*r));building([a],{ov:1,syn:1,part:1,wm:'plain',render_min_height:h0,render_height:h1,wc,rc:wc,...o})}
    const steel=[150,156,164],GN=REG?.k,seen=new Set();let bars=0
    // pylons, poles and wires, as wires.js has planned them: every wire from tip to tip
    if(PW){const grey=[92,94,102],wood=GN==='us'||GN==='brick'
      for(const o of PW.nodes){const q=o.at,s=o.s,g0=gh(q.x,q.y),an=Math.atan2(s[1],s[0]),P=(a,c,h)=>[M(q,s[0]*a-s[1]*c,s[1]*a+s[0]*c),g0+h]
        if(o.kind==='tower'){const b2=3;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){bar(...P(u*b2,v*b2,-.5),...P(u*.55,v*.55,18),.26,steel);bar(...P(u*.55,v*.55,18),...P(0,0,32),.2,steel)}
          for(const[h,w]of[[4,2.45],[9,1.75],[14,1.1]]){const c=[[-w,-w],[w,-w],[w,w],[-w,w]];for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4];bar(...P(...a,h),...P(...b,h),.14,steel);if(!low)bar(...P(...a,h),...P(b[0]*.7,b[1]*.7,h+4.6),.12,steel)}}
          for(const[h,w]of[[20.5,7.4],[27.5,4.9]]){bar(...P(-w,0,h),...P(w,0,h),.24,steel);for(const u of[-1,1])bar(...P(u*w,0,h),...P(0,0,h+2.2),.16,steel)}}
        else if(o.kind==='gantry'){for(const u of[-1,1])bar(...P(u*3.6,0,-.5),...P(u*3.6,0,11.2),.3,steel);bar(...P(-3.8,0,11),...P(3.8,0,11),.3,steel)}
        else{const w=wood||/wood/.test(o.wood||''),t=o.kind==='tall';crate(q.x,q.y,g0-.4,t?.4:.26,t?.4:.26,t?17.5:8.5,w?[118,92,70]:[186,182,174]);crate(q.x,q.y,g0+(t?15.5:7.5),t?3.6:2,t?.18:.12,t?.2:.14,w?[104,82,62]:[120,122,130],an)}}
      // many wires: fewer pieces for each, never a wire that is missing at one end
      const most=low?700:2400,parts=l=>Math.max(1,Math.min(low?3:5,Math.ceil(l/(low?60:25)))),need=PW.spans.reduce((s,o)=>s+o.p.length*parts(o.L),0),less=Math.min(1,most/need)
      for(const{p,q,L,big,a,b}of PW.spans){const ha=PW.gh(a.at.x,a.at.y),hb=PW.gh(b.at.x,b.at.y);if(ha==null||hb==null)continue;const n=Math.max(L>40&&(big||less>.6)?2:1,Math.round(parts(L)*less))
        // hangs through, but stays clear of a hill between the supports
        let sag=Math.min(L*(big?.028:.014),big?9:1.1);for(const t of[.25,.5,.75]){const g=PW.gh(a.at.x+(b.at.x-a.at.x)*t,a.at.y+(b.at.y-a.at.y)*t);if(g!=null)sag=Math.min(sag,Math.max(0,(ha+p[0][2]+(hb+q[0][2]-ha-p[0][2])*t-g-(big?6:4.5))/(4*t*(1-t))))}
        p.forEach((A,i)=>{const B=q[i],at=t=>[{x:A[0]+(B[0]-A[0])*t,y:A[1]+(B[1]-A[1])*t},ha+A[2]+(hb+B[2]-ha-A[2])*t-sag*4*t*(1-t)];for(let k=0;k<n;k++)bar(...at(k/n),...at((k+1)/n),big?.10:.05,grey)})}}
    let small=0;for(const f of ST){let q=f.g[0]?.[0];if(!q||isPower(f))continue;const pt=f.t===1,q0=q;if(pt&&!/^(crossing|traffic_signals|tree|bus_stop)$/.test(f.c)){const o=free(q.x,q.y,1);if(!o)continue;q={x:o[0],y:o[1]}}const g0=pt?gh(Math.max(0,Math.min(4095,q.x)),Math.max(0,Math.min(4095,q.y))):0
      if(pt){if(!IN(q))continue;
        if(f.c==='tree'){if(wood.length<(low?500:1600))wood.push([q.x,q.y,/needle/.test(f.s.leaf_type)?1:0,+f.s.height||0])}
        else if(f.c==='generator'&&/wind/.test(f.s['generator:source']||f.s['generator:method']||'')||/wind/.test(f.s['generator:method']||'')){const H=f.h||95,white=[244,246,248],yaw=.6,u=[Math.cos(yaw),Math.sin(yaw)];round(q,2.1,0,H*.5,white);round(q,1.6,H*.5,H,white);crate(q.x,q.y,g0+H-1.6,3.4,9,3.4,white,yaw);const hub=M(q,u[1]*5.4,-u[0]*5.4),h=g0+H,ph=hash(Math.round(q.x),Math.round(q.y))*2;for(let i=0;i<3;i++){const a=ph+i*2.0944,L=H*.46,at=(k)=>[M(hub,u[0]*Math.cos(a)*L*k,u[1]*Math.cos(a)*L*k),h+Math.sin(a)*L*k];bar(...at(0),...at(.45),2.1,white);bar(...at(.45),...at(1),1.0,white)}}
        else if(f.c==='water_tower'){const w=[222,230,234];if(GN==='central'||GN==='east'){round(q,1.5,0,26,w);round(q,4.6,25,34.4,w,{rs:'globe',rhh:9.3})}else{const H=f.h||30;round(q,H*.12,0,H*.62,[214,206,192]);round(q,H*.26,H*.6,H,[226,220,208],{rs:'cone',rhh:2.2})}}
        else if(f.c==='cooling'||f.c==='cooling_tower')round(q,28,0,f.h||90,[206,204,200])
        else if(f.c==='chimney'){const H=f.h||45;round(q,Math.max(1.2,H*.03),0,H*.8,[186,116,92]);round(q,Math.max(1,H*.026),H*.8,H,[214,206,200])}
        else if(f.c==='silo'||f.c==='storage_tank')round(q,3.4,0,f.h||(f.c==='silo'?14:9),[206,210,214],{rs:'cone',rhh:1.4})
        else if(/observation/.test(f.c)){const H=f.h||18;for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]])bar(M(q,a*2.2,c*2.2),g0-.3,M(q,a*1.4,c*1.4),g0+H,.3,[142,104,72]);crate(q.x,q.y,g0+H,4,4,.25,[160,120,84]);crate(q.x,q.y,g0+H+2.3,4.6,4.6,.3,[116,82,60]);for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]])bar(M(q,a*1.7,c*1.7),g0+H,M(q,a*1.7,c*1.7),g0+H+2.4,.16,[142,104,72])}
        else if(f.c==='communication_tower'||f.c==='mobile_phone_tower'&&/mast|tower/.test(f.s.man_made||'')){const H=f.h||(f.c==='communication_tower'?55:34);const at=Math.round(q.x/6)+','+Math.round(q.y/6);if(seen.has(at))continue;seen.add(at);for(let i=0;i<7;i++){const c=i%2?[240,240,240]:[206,62,50],r=k=>1.5*(1-k*.75);for(let j=0;j<3;j++){const a=j*2.0944,p=k=>[M(q,Math.cos(a)*r(k),Math.sin(a)*r(k)),g0+H*k];bar(...p(i/7),...p((i+1)/7),.2,c)}}for(let j=0;j<3;j++){const a=j*2.0944+.5;crate(M(q,Math.cos(a)*1.1,0).x,M(q,0,Math.sin(a)*1.1).y,g0+H*.88,.35,.2,2.2,[236,238,240],a)}}
        else if(small<(low?500:1500)&&!(f.c in THIN&&thin(q0.x,q0.y,THIN[f.c]))){const a=hash(Math.round(q.x),Math.round(q.y))*3.1;small++
          if(f.c==='street_lamp'){crate(q.x,q.y,g0-.3,.14,.14,5.2,[110,112,122]);kind0=.2;crate(q.x,q.y,g0+4.8,.9,.34,.16,[255,240,190],a);kind0=0;if(lampL.length<1500)lampAt(q.x,q.y,g0+4.75)}
          else if(f.c==='traffic_signals'){const A2=+f.s.a||0,W=(+f.s.w||7)/2+.7;for(const z of[-1,1]){const o={x:q.x-Math.sin(A2)*W*z/mk,y:q.y+Math.cos(A2)*W*z/mk},h=gh(o.x,o.y);crate(o.x,o.y,h-.3,.12,.12,3.5,[92,96,100]);crate(o.x,o.y,h+2.5,.3,.26,.9,[34,36,40],-A2);for(const[u,c]of[[.62,[226,52,40]],[.34,[240,176,40]],[.06,[60,190,90]]])crate(o.x,o.y,h+2.5+u,.34,.16,.2,c,-A2)}}
          else if(/^(artwork|statue|memorial|monument)$/.test(f.c)&&!/mural|graffiti|tile|plaque|plate|stolperstein|board/.test((f.s.artwork_type||'')+(f.s.memorial||''))){const H=Math.min(12,f.h||3.4),c=a>1.5?[104,124,112]:[196,188,172];crate(q.x,q.y,g0-.3,H*.42,H*.42,H*.36+.3,[206,198,182],a);crate(q.x,q.y,g0+H*.36,H*.17,H*.13,H*.46,c,a);crate(q.x,q.y,g0+H*.60,H*.27,H*.12,H*.18,c,a);crate(q.x,q.y,g0+H*.83,H*.10,H*.10,H*.13,c,a)}
          else if(f.c==='fountain'){round(q,3,0,.6,[206,200,188]);round(q,2.7,.45,.62,[92,170,206]);round(q,.45,.5,1.9,[206,200,188]);round(q,1.1,1.8,2.05,[150,206,226])}
          else if(f.c==='flagpole'){crate(q.x,q.y,g0,.12,.12,9,[214,216,220]);const o=M(q,Math.cos(a)*.8,Math.sin(a)*.8);if(GN&&T.own&&land==='Hungary')for(const[u,c]of[[1.0,[206,42,62]],[.5,[250,250,250]],[0,[67,111,77]]])crate(o.x,o.y,g0+7.3+u,1.6,.04,.5,c,a);else crate(o.x,o.y,g0+7.3,1.6,.04,1.1,[236,238,242],a)}
          else if(f.c==='bollard')crate(q.x,q.y,g0-.1,.16,.16,.95,[72,74,80])
          else if(f.c==='bench'){crate(q.x,q.y,g0+.4,1.7,.46,.08,[150,104,66],a);crate(q.x,q.y,g0,1.4,.12,.4,[84,84,92],a);const o=M(q,-Math.sin(a)*.24,Math.cos(a)*.24);crate(o.x,o.y,g0+.55,1.7,.06,.36,[150,104,66],a)}
          else if(f.c==='waste_basket')crate(q.x,q.y,g0,.4,.4,.85,[74,96,82],a,[52,66,58])
          else if(f.c==='fire_hydrant'){crate(q.x,q.y,g0,.24,.24,.8,[196,48,40]);crate(q.x,q.y,g0+.5,.44,.12,.12,[196,48,40],a)}
          else if(f.c==='post_box')crate(q.x,q.y,g0,.5,.42,1.25,GN==='brick'||GN==='central'||GN==='japan'?[200,40,34]:GN==='us'?[44,78,140]:[240,190,30],a)}}
      else if(f.c==='platform'){if(f.t===3)building([f.g[0]],{ov:1,syn:1,part:1,wm:'plain',render_height:.8,wc:[196,190,180],rc:[206,200,190]});else for(const g of f.g)for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],l=Math.hypot(b.x-a.x,b.y-a.y)*mk,m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(l>.5&&IN(m))crate(m.x,m.y,gh(m.x,m.y)-.4,l,2.6,1.1,[196,190,180],Math.atan2(a.y-b.y,b.x-a.x),[206,200,190])}}
      else if(f.c==='tree_row')for(const g of f.g){let acc=2;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],l=Math.hypot(b.x-a.x,b.y-a.y)*mk;for(;acc<l;acc+=8.5){const p={x:a.x+(b.x-a.x)*acc/l,y:a.y+(b.y-a.y)*acc/l};if(IN(p)&&wood.length<(low?700:2200))wood.push([p.x,p.y,/needle/.test(f.s.leaf_type)?1:0,0])}acc-=l}}
      else if(/wall|fence|hedge/.test(f.c)&&!(calm&&f.c==='fence')){const cw=f.c==='city_wall',[w,h,c,tc]=cw?[2.2,f.h||8,[204,188,156],[190,174,144]]:f.c==='hedge'?[1.1,Math.min(3.5,f.h||1.8),[84,136,52],[112,164,68]]:f.c==='fence'?[.07,Math.min(3,f.h||+f.s.height||1.3),/wood/.test(f.s.fence_type||f.s.material)?[158,122,86]:[132,142,140]]:[.4,Math.min(6,f.h||+f.s.height||1.6),/brick/.test(f.s.material||'')?[164,98,76]:[190,180,160]]
        for(const g of f.g)for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],l=Math.hypot(b.x-a.x,b.y-a.y)*mk;if(l<.3)continue;const n=Math.max(1,Math.ceil(l/(f.c==='fence'?2.6:f.c==='hedge'?1.6:low?6:4))),an=Math.atan2(a.y-b.y,b.x-a.x);for(let k=0;k<n;k++){const p={x:a.x+(b.x-a.x)*(k+.5)/n,y:a.y+(b.y-a.y)*(k+.5)/n};if(!IN(p)||small>(low?1600:5200)||!free(p.x,p.y))continue;small++;const z0=gh(p.x,p.y)
            if(f.c==='fence'){const e={x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n};crate(e.x,e.y,gh(e.x,e.y)-.3,.1,.1,h+.4,c);for(const r of[.45,.95])crate(p.x,p.y,z0+h*r-.08,l/n,.05,.1,c,an)}
            else{const v=f.c==='hedge'?hash(k,Math.round(p.x)):.5,q=t=>t&&t.map(e=>e*(.86+.28*v));crate(p.x,p.y,z0-.6,l/n+(f.c==='hedge'?.5:.05),w*(.8+.4*v),h*(f.c==='hedge'?.86+.28*v:1)+.6,q(c),an+(f.c==='hedge'?(v-.5)*.5:0),q(tc||c));if(cw)for(let j=0;j<4;j++){const e={x:a.x+(b.x-a.x)*(k+(j+.25)/4)/n,y:a.y+(b.y-a.y)*(k+(j+.25)/4)/n};crate(e.x,e.y,z0+h,l/n/8,w,1,c,an)}}}}}
      else if(f.c==='pitch'&&f.t===3){const g=f.g[0].map(p=>[p.x*mk,-p.y*mk]),B2=obox(g);if(!B2)continue;const c={x:B2.c[0]/mk,y:-B2.c[1]/mk},L=B2.L-1,W=B2.W-1,sp=f.s.sport||'';if(!IN(c)||L<5||W<3)continue;const P=(s,t)=>({x:(B2.c[0]+B2.u[0]*s+B2.v[0]*t)/mk,y:-(B2.c[1]+B2.u[1]*s+B2.v[1]*t)/mk}),hh=p=>gh(Math.max(0,Math.min(4095,p.x)),Math.max(0,Math.min(4095,p.y))),wt=[248,248,244]
        const ln=(s0,t0,s1,t1)=>{const n=Math.max(1,Math.ceil(Math.hypot(s1-s0,t1-t0)/9));for(let i=0;i<n;i++){const p=P(s0+(s1-s0)*i/n,t0+(t1-t0)*i/n),q=P(s0+(s1-s0)*(i+1)/n,t0+(t1-t0)*(i+1)/n);bar(p,hh(p)+.03,q,hh(q)+.03,.14,wt)}},rect=(a,b,c2,d)=>{ln(a,b,c2,b);ln(c2,b,c2,d);ln(c2,d,a,d);ln(a,d,a,b)}
        const post=(s,t,h)=>{const p=P(s,t);bar(p,hh(p)-.2,p,hh(p)+h,.12,wt)},goal=(s,w,h)=>{post(s,-w,h);post(s,w,h);const a=P(s,-w),b=P(s,w);bar(a,hh(a)+h,b,hh(b)+h,.12,wt)}
        if(/soccer|football|handball|multi/.test(sp)||!sp&&L>35){rect(-L,-W,L,W);ln(0,-W,0,W);const r=Math.min(9.15,W*.3);for(let i=0;i<16;i++){const a=i/16*6.2832,b=(i+1)/16*6.2832;ln(Math.cos(a)*r,Math.sin(a)*r,Math.cos(b)*r,Math.sin(b)*r)}const bx=Math.min(16.5,L*.32),bw=Math.min(20.1,W*.62);for(const s of[-1,1]){rect(s*L,-bw,s*(L-bx),bw);goal(s*L,Math.min(3.66,W*.2),L>35?2.44:2)}}
        else if(/tennis/.test(sp)){const l=Math.min(11.9,L),w=Math.min(5.5,W);rect(-l,-w,l,w);ln(-l,-w*.75,l,-w*.75);ln(-l,w*.75,l,w*.75);for(const s of[-1,1])ln(s*l*.54,-w*.75,s*l*.54,w*.75);ln(-l*.54,0,l*.54,0);const a=P(0,-w-.4),b=P(0,w+.4);bar(a,hh(a)+.95,b,hh(b)+.95,.1,wt);post(0,-w-.4,1.05);post(0,w+.4,1.05)}
        else if(/basketball/.test(sp)){rect(-L,-W,L,W);ln(0,-W,0,W);for(const s of[-1,1]){rect(s*L,-2.4,s*(L-5.8),2.4);const p=P(s*(L-.3),0),q=P(s*(L-1.3),0);bar(p,hh(p)-.2,p,hh(p)+3.1,.18,[90,94,104]);bar(p,hh(p)+3.1,q,hh(p)+3.3,.12,[90,94,104]);crate(q.x,q.y,hh(p)+2.9,.06,1.8,1.05,wt,Math.atan2(B2.u[1],B2.u[0]))}}}}}

  // the wires over a railway hang on masts
  if(T.own&&ST){const M=(q,e,m)=>({x:q.x+e/mk,y:q.y-m/mk});let k=0
    for(const f of T.transportation)if(f.p.wire&&f.p.class==='rail'&&f.p.brunnel!=='tunnel')for(const g of f.g){if(k>(low?160:420))break /* a whole line or none of it, so no wire stops in the air */;let acc=20;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i],l=Math.hypot(b.x-a.x,b.y-a.y)*mk;if(l<.3)continue;const ux=(b.x-a.x)/l,uy=(b.y-a.y)/l;for(;acc<l;acc+=low?70:55){const p={x:a.x+ux*acc,y:a.y+uy*acc};if(p.x<0||p.y<0||p.x>=4096||p.y>=4096)continue;k++;const o={x:p.x+uy*3,y:p.y-ux*3},h=gh(p.x,p.y);crate(o.x,o.y,h-.3,.24,.24,7.4,[132,136,140]);bar(o,h+6.5,p,h+5.72,.09,[120,124,130])}
        if(l>6){const n=Math.ceil(l/30);for(let j=0;j<n;j++){const q={x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n},e={x:a.x+(b.x-a.x)*(j+1)/n,y:a.y+(b.y-a.y)*(j+1)/n};if(q.x>0&&q.y>0&&q.x<4096&&q.y<4096)bar(q,gh(q.x,q.y)+5.7,e,gh(e.x,e.y)+5.7,.05,[84,86,92])}}acc-=l}}}
  // How wide a bridge really is on each side of a roadway: up to the outline of the whole bridge where the map has one, over the pavements beside it,
  // and halfway to the other roadway of the same bridge, so nothing stays open between the two
  const OUT=(T.transportation||[]).filter(f=>f.t===3&&f.p.class==='bridge'),WALK=(T.transportation||[]).filter(f=>f.t===2&&f.p.class==='path'&&f.p.brunnel==='bridge'),MATE=(T.transportation||[]).filter(f=>f.L*mk>=30&&f.t===2&&ROAD[f.p.class]&&f.p.class!=='rail')
  const wings=(f,w,pts)=>{const none=pts.map(()=>[w,w,1,1]);if(f.p.class==='rail'||f.p.class==='transit'||!(f.L*mk>=14))return none
    const hit=(rings,x,y,dx,dy,max)=>{let m=max;for(const r of rings)for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],ex=b.x-a.x,ey=b.y-a.y,D=dx*ey-dy*ex;if(Math.abs(D)<.3*Math.hypot(ex,ey)||!D)continue;const t=((a.x-x)*ey-(a.y-y)*ex)/D,u=((a.x-x)*dy-(a.y-y)*dx)/D;if(t>.5&&t<m&&u>=-.001&&u<=1.001)m=t}return m}
    const R=30/mk;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}const by=a=>a.filter(q=>q!==f&&q.x0<x1+R&&q.x1>x0-R&&q.y0<y1+R&&q.y1>y0-R),out=by(OUT),walk=by(WALK),mate=by(MATE).filter(q=>(+q.p.layer||1)===(+f.p.layer||1));if(!out.length&&!walk.length&&!mate.length)return none
    const W=pts.map(([x,y],i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,inside=out.find(q=>q.g[0]&&inRing(q.g[0],x,y));return[[dy,-dx],[-dy,dx]].map(([nx,ny])=>{let e=w,rail=1,far=0,to=null;if(inside){const d=hit(inside.g,x,y,nx,ny,R)*mk;if(d<29.9)e=far=Math.max(w,d)}
        for(const q of walk){const d=hit(q.g,x,y,nx,ny,(w+7)/mk)*mk;if(d<w+6.99)e=Math.max(e,d+1.3)}
        for(const q of mate){const w2=rwd(q)*.55+.6,d=hit(q.g,x,y,nx,ny,R)*mk;if(d>Math.max(w,w2)*.9&&d<29.9&&(far>d-w2||d-w-w2<3)){const m=Math.max(w*.6,w+(d-w-w2)/2);if(m<=e||rail&&far>d-w2||e===w){if(rail||m<e){e=m;to=q}rail=0}}}
        return[e,rail,far||e>w||!rail?1:0,to&&(to.tops??=to.g.map(g=>[g,SPN.top(to,g)]))]})})
    // where the outline ends a little before the line does, the last width goes on
    for(const k of[0,1]){const v=W.map(q=>q[k]),ok=v.findIndex(q=>q[2]);if(ok<0)continue;for(let i=0;i<ok;i++)v[i]=v[ok];for(let i=ok+1;i<v.length;i++)if(!v[i][2])v[i]=v[i-1];
      // right at an end the other roadway may just be missed: the seam goes on
      for(let n=0;n<4;n++)v.map((q,i)=>q[1]&&(v[i-1]&&!v[i-1][1]?v[i-1]:v[i+1]&&!v[i+1][1]?v[i+1]:0)).forEach((q,i)=>{if(q)v[i]=q});v.forEach((q,i)=>W[i][k]=q)}
    return W.map(([a,b])=>[a[0],b[0],a[1],b[1],a[3],b[3]])}
  // bridges as raised decks you can fly under and stand on
  let bi=0
  for(const f of T.transportation||[]){if(!(f.L>0)||!ROAD[f.p.class])continue
    for(const g of f.g){let L=0;const d=[0];for(let i=1;i<g.length;i++)d.push(L+=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y)*mk)
      if(L<5)continue
      const mid=g[g.length>>1],model=near((g[0].x+g[g.length-1].x)/2,(g[0].y+g[g.length-1].y)/2)||near(mid.x,mid.y);if(model&&!SPN.mk.length)continue // a hand-built bridge stands here. Only the land under it is cut away
      const a1=g[g.length-1],topAt=SPN.top(f,g);if(!topAt)continue // it belongs to the square next door
      const w=rwd(f)*.55+.6,c=hex(ASPH[f.p.class]||ROAD[f.p.class][2]),edge=c.map(v=>v*.62),jit=(bi++%7)*.02
      // resample long pieces so they follow the curve
      const pts=[];for(let i=0;i<g.length-1;i++){const s=Math.max(1,Math.ceil((d[i+1]-d[i])/9));for(let k=0;k<s;k++)pts.push([g[i].x+(g[i+1].x-g[i].x)*k/s,g[i].y+(g[i+1].y-g[i].y)*k/s,d[i]+(d[i+1]-d[i])*k/s])}pts.push([a1.x,a1.y,L])
      const top=pts.map(([px,py,s])=>topAt(px,py,s)-.2+jit),beam=SPN.slim(f,g)?0:3.6,WG=wings(f,w,pts),PAVE=[176,171,165]
      let prev=null;idx=big9[blk(Math.max(0,Math.min(4095,mid.x)),Math.max(0,Math.min(4095,mid.y)))]
      for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l
        const[px,py]=pts[i],[wl,wr,ra,rb,ma,mb]=WG[i],ql=wl/mk,qr=wr/mk,lx=px+dy*ql,ly=py-dx*ql,rx=px-dy*qr,ry=py+dx*qr,t=top[i],u=t-1.1-Math.max(0,Math.min(beam,(t-gh(px,py)-10)*.06)) // left, right, and a thicker beam high above a valley
        // where two roadways of one bridge meet, both edges lie in the middle of the two heights
        const seam=(M,x,y)=>{let b=null,m=40/mk;for(const[g,top]of M||[])if(top)for(let k=1;k<g.length;k++){const A=g[k-1],ex=g[k].x-A.x,ey=g[k].y-A.y,q=Math.max(0,Math.min(1,((x-A.x)*ex+(y-A.y)*ey)/(ex*ex+ey*ey||1))),d=Math.hypot(A.x+ex*q-x,A.y+ey*q-y);if(d<m){m=d;b=top}}if(!b)return t;const h=b(x,y)-.2;return Math.abs(h-t)<2.5?(h+t+jit)/2:t},tl=seam(ma,lx,ly),tr=seam(mb,rx,ry)
        if(model){if(prev&&inTile((px+prev.px)/2,(py+prev.py)/2))decks.push(prev.px,prev.py,prev.t-.4,px,py,t-.4,w);prev={px,py,t};continue}
        const s=[V(px+dy*Math.min(w,wl)/mk,py-dx*Math.min(w,wl)/mk,t,0,0,1,c,0,8,0),V(px-dy*Math.min(w,wr)/mk,py+dx*Math.min(w,wr)/mk,t,0,0,1,c,0,8,0),V(lx,ly,tl+(ra?.75:0),dy,dx,.3,edge,0,8,0),V(lx,ly,u,dy,dx,0,edge,0,8,0),V(rx,ry,tr+(rb?.75:0),-dy,-dx,.3,edge,0,8,0),V(rx,ry,u,-dy,-dx,0,edge,0,8,0),V(lx,ly,u,0,0,-1,edge,0,8,0),V(rx,ry,u,0,0,-1,edge,0,8,0)]
        // the pavement, a little lighter than the road
        for(const[o,e,z]of[[wl,1,tl],[wr,-1,tr]])if(o>w+.4)s.push(V(px+dy*w/mk*e,py-dx*w/mk*e,t+.03,0,0,1,PAVE,0,8,0),V(px+dy*o/mk*e,py-dx*o/mk*e,z+.03,0,0,1,PAVE,0,8,0));else s.push(-1,-1)
        if(prev&&inTile((px+prev.px)/2,(py+prev.py)/2)){{const m=(wr-wl)/2/mk,n=(prev.wr-prev.wl)/2/mk;decks.push(prev.px-prev.dy*n,prev.py+prev.dx*n,prev.t-.12,px-dy*m,py+dx*m,t-.12,(wl+wr+prev.wl+prev.wr)/4)}const p=prev.s;idx.push(p[0],p[1],s[1],p[0],s[1],s[0], p[2],s[2],s[3],p[2],s[3],p[3], p[4],p[5],s[5],p[4],s[5],s[4], p[6],s[6],s[7],p[6],s[7],p[7]);for(const k of[8,10])if(p[k]>=0&&s[k]>=0)idx.push(...(k===8?[p[k+1],p[k],s[k],p[k+1],s[k],s[k+1]]:[p[k],p[k+1],s[k+1],p[k],s[k+1],s[k]]))}
        // both squares know the piece on their border, so a car is never without a floor there
        if(prev&&(px+prev.px)/2>-26&&(py+prev.py)/2>-26&&(px+prev.px)/2<4122&&(py+prev.py)/2<4122){
          solids.push({r:[[ex(prev.lx),ny(prev.ly),ex(prev.rx),ny(prev.ry),ex(rx),ny(ry),ex(lx),ny(ly)]],b:Math.min(u,prev.u),t:(t+prev.t)/2,deck:1})
          plates.push({q:[{x:prev.lx,y:prev.ly},{x:prev.rx,y:prev.ry},{x:rx,y:ry},{x:lx,y:ly}],b:Math.min(u,prev.u),t:Math.max(t,prev.t),car:!/^(rail|transit|path)$/.test(f.p.class)})}
        prev={s,lx,ly,rx,ry,u,t,px,py,wl,wr,dx,dy}}}}
  for(const f of waits)for(const q of gate(f,plates,{mk,gh,wet:inWet,un:h=>h>30&&tall?30+(h-30)/1.6:h})||[f])draw(q)
  // pillars below every high deck
  for(const[px,py,dir,h,g0,w]of SPN.piers()){const H1=h-1.2-g0;if(H1<3.2||near(px,py))continue;const a=Math.min(5.5,1.3+H1*.05),b=Math.min(w*1.5,11),c=[172,170,178];crate(px,py,g0-1.5,a,b,H1+1.5,c,-dir);crate(px,py,h-2.5,a+.8,Math.min(w*1.85,b+5),1.35,c,-dir)
    const s=Math.sin(-dir),o=Math.cos(-dir);solids.push({r:[[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([i,j])=>[ex(px)+(i*a*o-j*b*s)/2,ny(py)+(i*a*s+j*b*o)/2])],b:-1e4,t:h-1.2})}
  // the ramps: one bank of earth along the whole road, the road lies on top. Cross sections every 6 m, and two pieces always share one, so nothing opens in a bend.
  // The slope is free to run out, a wall holds the earth only where it would cover a lower road (SPN.beside), and the width changes slowly
  if(SPN.any){const RF=(T.transportation||[]).filter(f=>f.t===2&&f.p.brunnel!=='tunnel'&&ROAD[f.p.class]&&f.p.class!=='path'),ek=q=>Math.round(q.x)*9000+Math.round(q.y),dirTo=(a,b)=>{const l=Math.hypot(b.x-a.x,b.y-a.y)||1;return[(b.x-a.x)/l,(b.y-a.y)/l]},tips=new Map()
    for(const f of RF)for(const g of f.g)if(g.length>1)for(const[q,o]of[[g[0],g[1]],[g[g.length-1],g[g.length-2]]]){const k=ek(q);let e=tips.get(k);if(!e)tips.set(k,e=[]);e.push([g,dirTo(q,o)])}
    const bridgeEnd=new Set();for(const f of RF)for(const g of f.g)if(g.length>1&&SPN.has(f,g)){bridgeEnd.add(ek(g[0]));bridgeEnd.add(ek(g[g.length-1]))}
    // where the road goes on in the next piece of the map, both use the direction in the middle
    const joint=(g,q,d,sg)=>{let b=null,m=.6;for(const[o,u]of tips.get(ek(q))||[]){if(o===g)continue;const c=(u[0]*d[0]+u[1]*d[1])*sg;if(c>m){m=c;b=u}}if(!b)return d;const x=d[0]+b[0]*sg,y=d[1]+b[1]*sg,l=Math.hypot(x,y);return[x/l,y/l]}
    const GRASS=[134,170,72],WALL2=[158,154,150],TILT=1.5
    // the real colour of the ground there, packed into one number. The realistic look mixes it in, like the ground does
    const tint=(X,Y)=>{if(!EY)return 0;const c=EY.at(X,Y);if(blank(c))return 0;const p=c.map(v=>{let q=(v/255)**2.2*EY.gain;q/=1+.25*q;return Math.min(255,Math.round(q**(1/2.2)*255))});return p[0]*65536+p[1]*256+p[2]+1}
    for(const f of RF){const w=rwd(f)*.55+1.3,road=f.p.class==='rail'?[150,140,140]:hex(ASPH[f.p.class]||ROAD[f.p.class][2])
      for(const g of f.g){if(g.length<2||SPN.has(f,g))continue;const S=[];let L=0
        for(let i=0;i<g.length;i++){const last=i===g.length-1,d1=i?dirTo(g[i-1],g[i]):null,d2=last?null:dirTo(g[i],g[i+1]);let d,m=1;if(d1&&d2){const x=d1[0]+d2[0],y=d1[1]+d2[1],l=Math.hypot(x,y);if(l>.3){d=[x/l,y/l];m=Math.min(1.5,2/l)}else d=d2}else d=d1?joint(g,g[i],d1,1):joint(g,g[i],d2,-1)
          S.push({x:g[i].x,y:g[i].y,d,m,s:L});if(last)break;const l=Math.hypot(g[i+1].x-g[i].x,g[i+1].y-g[i].y)*mk,n=Math.max(1,Math.ceil(l/6));for(let k=1;k<n;k++)S.push({x:g[i].x+(g[i+1].x-g[i].x)*k/n,y:g[i].y+(g[i+1].y-g[i].y)*k/n,d:d2,m:1,s:L+l*k/n});L+=l}
        let some=0;for(const c of S){if(c.x<-300||c.y<-300||c.x>4396||c.y>4396)continue;const H1=SPN.lift(f,c.x,c.y)-TUN.sink(f,c.x,c.y);if(H1<.15)continue;some=1;const g0=gh(c.x,c.y),flat=ss(.15,.9,H1);c.h=g0+H1-.14
          c.at=o=>[c.x-c.d[1]*o*c.m/mk,c.y+c.d[0]*o*c.m/mk];c.top=o=>{const q=gh(...c.at(o))+H1-.14;return q+(c.h-q)*flat};c.lim=SPN.beside(f,c.x,c.y,c.d[0],c.d[1],c.h,w,TILT)}
        if(!some)continue
        for(const k of[0,1]){for(let i=1;i<S.length;i++)if(S[i].lim&&S[i-1].lim)S[i].lim[k]=Math.min(S[i].lim[k],S[i-1].lim[k]+(S[i].s-S[i-1].s)*.6);for(let i=S.length-2;i>=0;i--)if(S[i].lim&&S[i+1].lim)S[i].lim[k]=Math.min(S[i].lim[k],S[i+1].lim[k]+(S[i+1].s-S[i].s)*.6)}
        for(const c of S)if(c.at){c.side=[-1,1].map((sg,k)=>{const r=Math.min(w,c.lim[k]),e=c.at(sg*r),t=c.top(sg*r);let o=r+.3;for(let j=0;j<4;j++)o=r+Math.max(.3,Math.min(18,(t-gh(...c.at(sg*o)))*TILT));o=Math.min(o,Math.max(r+.05,c.lim[k]));const q=c.at(sg*o),z=gh(...q)-.4,run=o-r,drop=Math.max(.01,t-z),n=Math.hypot(run,drop);return{r,e,t,q,z,n:[sg*-c.d[1]*drop/n,sg*-c.d[0]*drop/n,run/n],steep:run<drop*.62&&drop>1.3}})}
        // no change of grass and wall every few metres: short pieces of one between the other go
        const put=(a,b)=>a?.side&&b?.side&&inTile((a.x+b.x)/2,(a.y+b.y)/2),wall=[0,1].map(k=>{const v=S.map((c,i)=>!!(i&&c.side&&S[i-1].side&&(c.side[k].steep||S[i-1].side[k].steep)));for(const[x,n]of[[false,4],[true,2]])for(let i=1;i<v.length;){let j=i;while(j<v.length&&v[j]===v[i])j++;if(v[i]===x&&j-i<=n&&i>1&&j<v.length)for(let q=i;q<j;q++)v[q]=!x;i=j}return v})
        const quad=(P,c,t=0,u=0)=>{const v0=vn;for(const[p,z,n]of P)V(p[0],p[1],z,...n,c,u,8,t);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)},UP=[0,0,1]
        for(let i=0;i<S.length;i++){const q=S[i],p=S[i-1];if(!q.side)continue
          if(put(p,q)){const[a,b]=p.side,[c,d]=q.side;decks.push(p.x,p.y,p.h-.1,q.x,q.y,q.h-.1,Math.min(a.r,b.r,c.r,d.r));idx=big9[blk((q.x+p.x)/2,(q.y+p.y)/2)]
            quad([[a.e,a.t,UP],[b.e,b.t,UP],[d.e,d.t,UP],[c.e,c.t,UP]],road)
            for(const k of[0,1]){const m=p.side[k],e=q.side[k],W=wall[k][i],N=s=>{if(!W)return s.n;const l=Math.hypot(s.n[0],s.n[1])||1;return[s.n[0]/l,s.n[1]/l,0]};quad([[m.q,m.z,N(m)],[m.e,m.t,N(m)],[e.e,e.t,N(e)],[e.q,e.z,N(e)]],W?WALL2:GRASS,W?0:.04,W?0:tint((m.q[0]+e.q[0])/2,(m.q[1]+e.q[1])/2))}
            solids.push({r:[[a.e,b.e,d.e,c.e].flatMap(c=>[ex(c[0]),ny(c[1])])],b:-1e4,t:(p.h+q.h)/2,deck:1})}
          // an open end, mostly under the first metre of a bridge, is closed
          for(const sg of[-1,1])if(!S[i+sg]?.side&&inTile(q.x,q.y)&&q.side.some(s=>s.t-s.z>.9)){const[a,b]=q.side,n=[q.d[0]*sg,-q.d[1]*sg,0];idx=big9[blk(q.x,q.y)];const br=bridgeEnd.has(ek(q));quad([[a.q,a.z,n],[a.e,a.t,n],[b.e,b.t,n],[b.q,b.z,n]],br?WALL2:GRASS,br?0:.04,br?0:tint(q.x,q.y))}}}}}

  // tunnels and the cuttings that lead to them. Houses, trees and lamps keep off where a tube is not covered by land
  const DUG=TUN.any?buildTunnels(TUN,{mk,ground:gh,road:c=>hex(ASPH[c]||ROAD[c][2]),V:(a,b,h,e,no,u,c,t)=>V(a,b,h,e,no,u,c,0,0,t),tri:(a,b)=>big9[blk(a,b)]}):{holes:[],solid:[]},shallow=[];for(const q of DUG.solid)solids.push({r:[q.r.flatMap(c=>[ex(c[0]),ny(c[1])])],b:q.b,t:q.t})
  for(let i=0;i<DUG.holes.length;i+=8)shallow.push({t:2,p:{class:'service',w:DUG.holes[i+6]*2},g:[[{x:DUG.holes[i],y:DUG.holes[i+1]},{x:DUG.holes[i+3],y:DUG.holes[i+4]}]]})

  // trees: paint a planting map, then scatter
  const MS=512,cv=new OffscreenCanvas(MS,MS),g=cv.getContext('2d',{willReadFrequently:true}),k=MS/4096,m2=k/mk
  const path=fs=>{const p=new Path2D();for(const f of fs)for(const r of f.g)r.forEach((q,i)=>i?p.lineTo(q.x*k,q.y*k):p.moveTo(q.x*k,q.y*k));return p}
  const pick=(l,c,t=3)=>path((T[l]||[]).filter(f=>f.t===t&&(!c||c.includes(f.p.class))))
  const fill=(p,v)=>{g.fillStyle=`rgb(${v},0,0)`;g.fill(p)},line=(p,v,w)=>{g.strokeStyle=`rgb(${v},0,0)`;g.lineWidth=w*m2;g.stroke(p)}
  g.fillStyle='rgb(6,0,0)';g.fillRect(0,0,MS,MS)
  fill(pick('landuse',['residential','suburb','neighbourhood']),70);fill(pick('landcover',['farmland']),4);fill(pick('landcover',['grass']),95);fill(pick('landuse',['cemetery','zoo','hospital','school']),130);for(const[k,v]of[['orchard',215],['vineyard',222],['scrub',228],['heath',60],['park',150]])fill(path((T.landcover||[]).filter(f=>f.t===3&&f.p.subclass===k)),v);fill(pick('landcover',['wood']),255)
  if(T.vil){const p=new Path2D();for(const q of PLOTS().built){q.g.forEach((c,i)=>{const X=(c[0]-x)*MS,Y=(c[1]-y)*MS;i?p.lineTo(X,Y):p.moveTo(X,Y)});p.closePath()}g.fillStyle='rgb(200,0,0)';g.fill(p)}
  const byW=(cs,v,ex)=>{const M=new Map();for(const f of T.transportation||[])if(f.t===2&&cs.includes(f.p.class)&&f.p.brunnel!=='tunnel'){const w=Math.round(rwd(f)*2)/2;M.has(w)?M.get(w).push(f):M.set(w,[f])}for(const[w,l]of M)line(path(l),v,w+ex)}
  byW(['secondary','tertiary','minor'],170,9)
  fill(pick('landuse',['pitch','stadium','track','railway','industrial']),0);fill(pick('landcover',['sand','ice','rock']),0)
  byW(ORDER.slice(1),0,6.5);for(const f of shallow)line(path([f]),0,f.p.w+3);byW(['path'],0,1.5)
  line(pick('aeroway',null,2),0,60);const bp=pick('building');line(bp,0,5);fill(bp,0)
  for(const c of['river','canal'])line(pick('waterway',[c],2),0,14);line(path((T.waterway||[]).filter(f=>f.t===2&&f.p.brunnel!=='tunnel'&&!/^(river|canal)$/.test(f.p.class))),0,5);const wp=pick('water');line(wp,0,4);fill(wp,0)
  g.fillStyle='rgb(0,0,0)';for(const f of T.poi||[])if(f.p.subclass==='ice_rink'||f.p.class==='ice_rink'){const q=f.g[0][0];g.beginPath();g.arc(q.x*k,q.y*k,38*m2,0,7);g.fill()} // no trees on the ice
  if(ST){g.fillStyle='rgb(0,0,0)';g.fill(path(ST.filter(f=>f.c==='pitch'&&f.t===3)))}
  const md=g.getImageData(0,0,MS,MS).data,la=Math.abs(cla*57.3),cl=climate(cla*57.3,clo*57.3),dry=cl[0]>212&&cl[1]>170&&cl[2]>112&&cl[2]<150
  // trees where the picture shows trees
  // tinted or leafless pictures show no green at all: then the map decides alone
  let gr=0;if(EY)for(let j=4;j<4096;j+=32)for(let i=4;i<4096;i+=32)gr+=leafy(EY.at(i,j),EY.sat)?1:0
  if(EY&&(EY.sat||gr>650))for(let j=0;j<MS;j++)for(let i=0;i<MS;i++){const o=(j*MS+i)*4,v=md[o];if(!v||T.vil&&v===200||v===215||v===222)continue;const c=EY.at((i+.5)*8,(j+.5)*8);if(blank(c))continue;const t=leafy(c,EY.sat);if(EY.sat){if(t&&v<230)md[o]=236;else if(!t&&v<=95)md[o]=v*.55}else md[o]=t?(v>250?255:240):v>250?110:Math.min(v,v===170?22:5)}
  // a tree the map knows stands exactly there, so nothing is planted by chance around it
  for(const[X,Y]of wood){const r=Math.ceil(6*m2),a=X*k|0,b=Y*k|0;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const u=a+i,v=b+j;if(u>=0&&v>=0&&u<MS&&v<MS)md[(v*MS+u)*4]=0}}
  const G=Math.round(4096*mk/6.6),cand=[]
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){const a=hash(x*G+i,y*G+j),b=hash(y*G+j+99,x*G+i),px=(i+.15+a*.7)/G,py=(j+.15+b*.7)/G,v=md[((py*MS|0)*MS+(px*MS|0))*4]
    if(hash(i*7+x,j*13+y)*(dry&&v<200?1400:v>250?300:T.vil&&v===200?1150:v>150?480:900)<v&&!near(px*4096,py*4096))cand.push([px*4096,py*4096,a,b,v])}
  for(let i=cand.length-1;i>0;i--){const j=hash(i,x)*(i+1)|0,t=cand[i];cand[i]=cand[j];cand[j]=t} // shuffled, so any first part of the list is an even thinning
  const keep=Math.min(1,maxTrees/Math.max(1,cand.length)),big=Math.min(1.35,1/Math.sqrt(keep)),out=Array.from({length:7},()=>[]),cols=Array.from({length:7},()=>[]);let n1=0
  for(let i=0;i<wood.length;i++){const[X,Y,t,h]=wood[i];cand.unshift([X,Y,h?Math.min(1,h/22):hash(Math.round(X),Math.round(Y)),hash(Math.round(Y),Math.round(X)),160,t+1])}
  // the rule: no tree on a road, a path or a rail. A tree the map puts there moves to the side, or goes
  const clear=offRoad((T.transportation||[]).concat(shallow),mk)
  for(let[px,py,a,b,v,fix]of cand){if(n1>=maxTrees)break;const at=clear(px,py,fix?1:0);if(!at)continue;[px,py]=at;n1++
    const gz=gh(px,py),hr=gz/EX;if(hr>2300&&la>30||hr>3800)continue
    // 0 leafy, 1 conifer, 2 palm, 3 poplar or cypress, 4 umbrella thorn, 5 bush, 6 cactus
    const q=hash(px|0,py|0),w=v>250,sav=la<23&&!w&&cl[0]>150,med=la>=30&&la<44.5&&(clo*57.3>-12&&clo*57.3<40||clo*57.3<-114);let ty=0
    if(v===222||v===228)ty=5;else if(v===215)ty=0
    else if(dry)ty=clo<-.5?q<.55?6:5:q<.35?2:5
    else if(la<24)ty=sav?q<.62?4:5:q<.28?2:0
    else if(la>57)ty=q<.78?1:q<.93?0:5
    else{const pine=w?.10+.85*ss(500,1050,hr)+(la>50?.18:0):.05+.4*ss(500,1000,hr);ty=fix?fix===2?1:0:q<pine?1:v===170&&q>.80||med&&q>.76?3:q>.93&&!w?5:0}
    const my=(y+py/4096)/n,mx=(x+px/4096)/n,d=dirOf(latOf(my),lonOf(mx)),r=R+gz-.15
    const s0=ty===5?v===222?2.1:2.2+a*2:ty===6?3.2+a*2.5:ty===3?15+a*9:ty===4?8+a*4:v===215?5:(5.5+a*5)*(w?Math.max(1.25,big)*(ty===1?1.95:1.72):T.vil&&v===200?.85:Math.min(big,1.2)*(ty===1?1.6:1.42))
    out[ty].push(d[0]*r-cen[0],d[1]*r-cen[1],d[2]*r-cen[2],s0)
    const bloom=(v===200||v===215||v===130||v===150)&&b>.93
    const c=ty===1?mix([44,100,62],[74,134,84],b):ty===2?mix([84,142,66],[126,170,78],b):ty===3?med?mix([44,88,56],[66,108,66],b):mix([88,140,64],[124,166,78],b):ty===4?mix([116,138,66],[148,160,80],b):ty===5?v===222?mix([98,146,62],[124,164,74],b):mix([98,134,72],[136,160,86],b):ty===6?mix([88,138,86],[112,158,98],b):med?mix([110,136,84],[142,160,104],b):la<24?mix([44,122,56],[88,156,70],b):bloom?mix([240,206,216],[248,240,238],a):b>.955?[196,168,78]:b<.10?[142,170,96]:mix([66,126,56],[128,172,80],b)
    cols[ty].push(c[0],c[1],c[2],a*255)}

  // solids into flat arrays with a small lookup grid
  const GR=24,span=4096*mk,cells=Array.from({length:GR*GR},()=>[]),pt=[],rs=[0],so=[0],sb=[],st=[],sf=new Float32Array(solids.length*8)
  solids.forEach((s,i)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const r of s.r){for(let q=0;q<r.length;q+=2){pt.push(r[q],r[q+1]);a=Math.min(a,r[q]);c=Math.max(c,r[q]);b=Math.min(b,r[q+1]);d=Math.max(d,r[q+1])}rs.push(pt.length)}
    so.push(rs.length-1);sb.push(s.b);st.push(s.t);if(s.rf)sf.set(s.rf,i*8);const ci=v=>Math.max(0,Math.min(GR-1,Math.floor((v/span+.5)*GR)))
    for(let u=ci(a);u<=ci(c);u++)for(let v=ci(b);v<=ci(d);v++)cells[v*GR+u].push(i)})
  const cs=[0],cl2=[];for(const c of cells){cl2.push(...c);cs.push(cl2.length)}
  const sol={span,GR,rf:sf,pt:Float32Array.from(pt),rs:Uint32Array.from(rs),so:Uint32Array.from(so),b:Float32Array.from(sb),t:Float32Array.from(st),cs:Uint32Array.from(cs),cl:Uint32Array.from(cl2)}
  // join the lists, remember where each block starts and how far it reaches
  const lists=[...big9,...fine],total=lists.reduce((s,l)=>s+l.length,0),ix=new Uint32Array(total),parts=[];let at0=0;lists.forEach((l,i)=>{if(!l.length)return;ix.set(l,at0);let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const v of l)for(let k=0;k<3;k++){const p=pos[v*3+k];if(p<a[k])a[k]=p;if(p>b[k])b[k]=p}const c=a.map((v,k)=>(v+b[k])/2);parts.push([at0,l.length,...c,Math.hypot(b[0]-c[0],b[1]-c[1],b[2]-c[2]),i>=BB*BB?1:0]);at0+=l.length})
  const res={tallN,bends:SPN.mk,decks:Float32Array.from(decks),holes:Float32Array.from(DUG.holes),lamps:Float32Array.from(lampL),parts,cpu:performance.now()-c0,cen,h0,lat:cla,lon:clo,B,count:solids.length,pos:pos.slice(0,vn*3),nor:nor.slice(0,vn*4),col:col.slice(0,vn*4),aux:aux.slice(0,vn*3),idx:ix,trees:out.map(a=>Float32Array.from(a)),tcol:cols.map(a=>Uint8Array.from(a)),sol}
  return[res,[res.decks.buffer,res.holes.buffer,res.lamps.buffer,res.pos.buffer,res.nor.buffer,res.col.buffer,res.aux.buffer,res.idx.buffer,...res.trees.map(a=>a.buffer),...res.tcol.map(a=>a.buffer),sol.rf.buffer,sol.pt.buffer,sol.rs.buffer,sol.so.buffer,sol.b.buffer,sol.t.buffer,sol.cs.buffer,sol.cl.buffer]]}

/* ---------- roads for driving: ribbons along the real road lines, with everything the wheels and the road shader need ---------- */
async function roads({x,y}){
  const z=14,n=2**z,[T,H,ST,AR]=await Promise.all([vectorTile(z,x,y),roaded(z,x,y),cfg.ba||cfg.world?inTime(street(x,y),5000):null,cfg.arrows?.set.has(x+'/'+y)?inTime(fetch(cfg.arrows.url+x+'_'+y+'.gz?v='+cfg.arrows.v).then(gunzip).then(b=>JSON.parse(new TextDecoder().decode(b))).catch(()=>null),4000):null]),c0=performance.now()
  const cla=latOf((y+.5)/n),clo=lonOf((x+.5)/n),B=basisOf(cla,clo),mk=C*Math.cos(cla)/n/4096;onStreet(T,ST,mk);const h0=H((x+.5)/n,(y+.5)/n)*EX,cen=B.u.map(v=>v*(R+h0))
  const gh=(px,py)=>H((x+px/4096)/n,(y+py/4096)/n)*EX,ex=p=>(p-2048)*mk,ny=p=>(2048-p)*mk
  const P=[],A=[],J=[],shoulder=[],asphalt=Array.from({length:8},()=>[]),qP=[],qN=[],qC=[],qA=[],qI=[]
  const xyz=(px,py,h)=>{const la=latOf((y+py/4096)/n),lo=lonOf((x+px/4096)/n),cl=Math.cos(la),r=R+h;return[cl*Math.cos(lo)*r-cen[0],Math.sin(la)*r-cen[1],-cl*Math.sin(lo)*r-cen[2]]}
  const V=(px,py,h,u,s,half,kind,e,c,rk,ln)=>{P.push(...xyz(px,py,h));A.push(u,s,half,kind);J.push(e,c,rk,ln);return P.length/3-1}
  // small things beside the road use the house shader: normal in east/north/up, m: 0 plain, .4 metal
  const quad=(q,nE,nN,nU,c,m)=>{const o=qP.length/3;for(const[a,b,h]of q){qP.push(...xyz(a,b,h));for(let k=0;k<3;k++)qN.push(127*(B.e[k]*nE+B.n[k]*nN+B.u[k]*nU));qN.push(0);qC.push(...c,255);qA.push(0,8,m)}qI.push(o,o+1,o+2,o,o+2,o+3)}
  const box=(px,py,h,w,t,c,ux,uy,m=0)=>{const a=w/2/mk,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[px+(ux*i-uy*j)*a,py+(uy*i+ux*j)*a]);for(let i=0;i<4;i++){const d=q[i],e=q[(i+1)%4],l=Math.hypot(e[0]-d[0],e[1]-d[1])||1;quad([[...d,h],[...e,h],[...e,h+t],[...d,h+t]],-(e[1]-d[1])/l*-1,-(e[0]-d[0])/l*-1,0,c,m)}quad(q.map(v=>[...v,h+t]),0,0,1,c,m)}
  // how built-up each corner of the tile is
  const TG=20,town=new Float32Array(TG*TG);for(const f of T.building||[]){const i=Math.floor((f.x0+f.x1)/8192*TG),j=Math.floor((f.y0+f.y1)/8192*TG);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(i+a>=0&&j+b>=0&&i+a<TG&&j+b<TG)town[(j+b)*TG+i+a]+=1}
  const townAt=(px,py)=>town[Math.max(0,Math.min(TG-1,Math.floor(py/4096*TG)))*TG+Math.max(0,Math.min(TG-1,Math.floor(px/4096*TG)))]
  const SPN=await bridges(x,y,mk),TUN=await tunnels(x,y,mk),use=[];for(const l of TUN.tubes)if(l.own)use.push({f:l.f,g:l.g,c:l.c,k:RANK[l.c],half:l.w,deck:false,lost:false,z:l.z,zs:l.s})
  // flag: 1 a bridge, 2 a cutting or a way through a house, 3 a tunnel. On all of them the car keeps to the road and not to the land
  for(const f of T.transportation||[]){const c=f.p.class,k=RANK[c],way=passage(f,mk);if(f.t!==2||k===undefined||f.p.brunnel==='tunnel'&&!way)continue;for(const g of f.g)if(g.length>1&&(f.L||f.p.brunnel!=='bridge'||!atMark((x+g[g.length>>1].x/4096)/16384,(y+g[g.length>>1].y/4096)/16384,1)))use.push({f,g,c,k,half:rwd(f)*.55,deck:SPN.has(f,g),lost:f.L*mk>=14,way})}
  // junctions: points where more than two road ends meet. The markings stop there
  const deg=new Map();for(const o of use)if(o.k>1)o.g.forEach((q,i)=>{const id=Math.round(q.x)*9000+Math.round(q.y);let a=deg.get(id);if(!a)deg.set(id,a=[]);a.push([o.k,o.half,i&&i<o.g.length-1?2:1])})
  const RP=[],RO=[0],RM=[],spots=[]
  if(TUN.tubes.some(l=>l.own&&l.c==='motorway'))for(const o of use)if(o.k===7&&(o.deck||o.z)){
    const g=o.g,top=o.z?null:SPN.top(o.f,g)
    if(!top&&!o.z)continue
    console.log('PORTAL '+JSON.stringify([x,y,o.deck?'bridge':'tube',o.f.p.layer,o.f.p.oneway,o.half,g.filter((q,i)=>!i||i===g.length-1||i%6===0).map(q=>[+q.x.toFixed(2),+q.y.toFixed(2),+(top?top(q.x,q.y):o.z[g.indexOf(q)]).toFixed(2)])]))
  }
  for(const o of use){const{g,half,k,deck}=o,cut=[];let L=0;const ds=[0];for(let i=1;i<g.length;i++)ds.push(L+=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y)*mk);if(L<1)continue
    if(k>1)g.forEach((q,i)=>{const a=deg.get(Math.round(q.x)*9000+Math.round(q.y));if(!a||a.reduce((s,v)=>s+v[2],0)<3)return;let w=0,big=0;for(const v of a){if(v[1]>w)w=v[1];if(v[0]>=k)big+=v[2]}cut.push([ds[i],w+2.5,big>2?w+3:0])})
    if(o.lost&&!deck)continue // a bridge that only touches this square from outside
    // the same height as the bridge deck in detail()
    const span=deck&&SPN.top(o.f,g),tube=s=>{let i=1;while(i<o.zs.length-1&&o.zs[i]<s)i++;const t=(s-o.zs[i-1])/(o.zs[i]-o.zs[i-1]||1);return o.z[i-1]+(o.z[i]-o.z[i-1])*Math.max(0,Math.min(1,t))},top=(px,py,lf,s)=>o.z?tube(s):deck?span(px,py,s)+.02:gh(px,py)+lf
    const at=[];for(let i=0;i<g.length-1;i++){const a=g[i],b=g[i+1],l=ds[i+1]-ds[i];if(l<.02)continue;const m=Math.max(1,Math.ceil(l/9));for(let q=0;q<m;q++)at.push([a.x+(b.x-a.x)*q/m,a.y+(b.y-a.y)*q/m,ds[i]+l*q/m])}at.push([g[g.length-1].x,g[g.length-1].y,L])
    let prev=null,run=[],rail=[null,null],flag=0;const flush=()=>{if(run.length>1){for(const q of run)RP.push(ex(q[0]),ny(q[1]),q[2]);RO.push(RP.length/3);RM.push(half,k,flag,o.f.p.oneway?1:0)}run=[]}
    for(let i=0;i<at.length;i++){const[px,py,s]=at[i],dug=deck||o.z?0:TUN.sink(o.f,px,py),lf=deck||o.z?0:SPN.lift(o.f,px,py)-dug,fl=o.z?3:deck?1:dug>.03||o.way?2:0;if(px<-24||py<-24||px>4120||py>4120){prev=null;rail=[null,null];flush();continue}
      const a=at[Math.max(0,i-1)],b=at[Math.min(at.length-1,i+1)],d1=[px-a[0],py-a[1]],d2=[b[0]-px,b[1]-py],l1=Math.hypot(...d1)||1,l2=Math.hypot(...d2)||1;let dx=(i?d1[0]/l1:0)+(i<at.length-1?d2[0]/l2:0),dy=(i?d1[1]/l1:0)+(i<at.length-1?d2[1]/l2:0);const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l
      const mt=i&&i<at.length-1?Math.min(1.35,1/Math.max(.5,Math.abs(d1[0]/l1*dx+d1[1]/l1*dy))):1 // wider in a bend, so the ribbon keeps its width
      let e=1,c=1;for(const q of cut){const d=Math.abs(s-q[0]);e=Math.min(e,ss(q[1],q[1]+1.2,d));if(q[2])c=Math.min(c,ss(q[2],q[2]+1.2,d))}
      const W=half/mk*mt,X=(half+1.5)/mk*mt,pt=o=>[px-dy*o,py+dx*o],h=top(px,py,lf,s),hh=q=>deck||o.z||lf>.15||dug>.03?h:gh(q[0],q[1])+lf,r=pt(W),q=pt(-W),r2=pt(X),q2=pt(-X),ln=(o.f.p.lanes&&k>2?o.f.p.oneway?Math.min(8,o.f.p.lanes):o.f.p.lanes>2?20+Math.min(10,o.f.p.lanes):0:o.f.p.oneway?k>5?3:k>3?2:1:0)+100*(o.f.p.surf||0)+(o.z?5000:0)
      const v=[V(...q2,hh(q2),-half-1.5,s,half,0,e,c,k,ln),V(...q,hh(q),-half,s,half,0,e,c,k,ln),V(...r,hh(r),half,s,half,0,e,c,k,ln),V(...r2,hh(r2),half+1.5,s,half,0,e,c,k,ln),V(...q,hh(q),-half,s,half,1,e,c,k,ln),V(px,py,h,0,s,half,1,e,c,k,ln),V(...r,hh(r),half,s,half,1,e,c,k,ln)]
      if(prev){const p=prev;if(!deck&&!o.z)shoulder.push(p[0],p[1],v[1],p[0],v[1],v[0],p[2],p[3],v[3],p[2],v[3],v[2]);asphalt[k].push(p[4],p[5],v[5],p[4],v[5],v[4],p[5],p[6],v[6],p[5],v[6],v[5])}prev=v;if(fl!==flag&&run.length){const q=[px,py,h];if(fl>flag){const l=run[run.length-1];flush();flag=fl;run=[l]}else{run.push(q);flush();flag=fl}}flag=fl;run.push([px,py,h])
      if(px<0||py<0||px>4096||py>4096)continue
      const tw=townAt(px,py)
      // guard rails where the land drops away beside the road, guide posts on open country roads
      if(k>1&&!deck&&!fl&&lf<.3)for(const sd of[0,1]){const sg=sd?1:-1,o1=pt(sg*(half+.75)/mk),o2=pt(sg*(half+8)/mk),g1=gh(...o1),need=tw<6&&e>.9&&g1-gh(...o2)>2.1;if(need){box(...o1,g1-.2,.11,.92,[150,152,154],dx,dy,.4);const p=rail[sd];if(p&&s-p[3]<14){const nE=dy*sg,nN=dx*sg;for(const[a0,a1,t]of[[.46,.56,.5],[.56,.66,-.5],[.66,.78,.5]])quad([[p[0],p[1],p[2]+a0],[...o1,g1+a0],[...o1,g1+a1],[p[0],p[1],p[2]+a1]],nE*.8,nN*.8,t,[176,180,184],.4)}rail[sd]=[...o1,g1,s]}else rail[sd]=null
        if(!need&&k>2&&k<7&&tw<3&&e>.9&&Math.floor(s/45)!==Math.floor((at[Math.max(0,i-1)][2])/45)){const o3=pt(sg*(half+.95)/mk),g3=gh(...o3);box(...o3,g3-.2,.12,.98,[238,238,234],dx,dy);box(...o3,g3+.78,.135,.17,[26,26,28],dx,dy);box(...o3,g3+.985,.12,.07,[238,238,234],dx,dy)}}
      if(!deck&&!fl&&lf<.05&&k>1&&k<6&&e>.99&&s>14&&L-s>14)spots.push([px,py,dx,dy,half,k,tw,hash(Math.round(px),Math.round(py))])}
    flush()}
  // tracks: every tram line and railway track in its own place. kind 3 lies in the street, kind 4 on gravel
  const TK=[];for(const f of T.transportation||[]){const rail=f.p.class==='rail';if(f.t!==2||!rail&&f.p.class!=='transit'||f.p.brunnel==='tunnel'||rail&&f.L*mk>=14)continue;const W=rail?1.9:1.2
    for(const g of f.g){const dk=f.L*mk>=14?SPN.top(f,g):null;if(f.L*mk>=14&&!dk)continue;let s=0,pv=null;for(let i=0;i<g.length;i++){const a=g[Math.max(0,i-1)],c2=g[Math.min(g.length-1,i+1)],l=Math.hypot(c2.x-a.x,c2.y-a.y)||1,dx=(c2.x-a.x)/l,dy=(c2.y-a.y)/l,q=g[i],nx=g[i+1],seg=nx?Math.hypot(nx.x-q.x,nx.y-q.y)*mk:0,m=Math.max(1,Math.ceil(seg/8));for(let j=0;j<(nx?m:1);j++){const px=nx?q.x+(nx.x-q.x)*j/m:q.x,py=nx?q.y+(nx.y-q.y)*j/m:q.y;if(px<-24||py<-24||px>4120||py>4120){pv=null;continue}
      const lf=SPN.lift(f,px,py)-(rail?0:TUN.sinkAt(px,py,6)),S=s+seg*j/m,p1=[px+dy*W/mk,py-dx*W/mk],p2=[px-dy*W/mk,py+dx*W/mk],h=rail?gh(px,py)+.12+lf:dk?dk(px,py,S)+.03:0,v=[V(...p1,h||gh(...p1)+lf,-W,S,W,rail?4:3,1,1,2,0),V(...p2,h||gh(...p2)+lf,W,S,W,rail?4:3,1,1,2,0)];if(pv)TK.push(pv[0],pv[1],v[1],pv[0],v[1],v[0]);pv=v}s+=seg}}}
  // zebra crossings at their real spots
  for(const[px,py,an,w]of T.cross||[]){const dx=Math.cos(an),dy=Math.sin(an),H2=w/2,at=(u,s)=>[px-dy*u/mk+dx*s/mk,py+dx*u/mk+dy*s/mk],v=[[-H2,-1.7],[H2,-1.7],[H2,1.7],[-H2,1.7]].map(([u,s])=>{const q=at(u,s);return V(...q,gh(...q)-TUN.sinkAt(px,py),u,s,H2,2,1,1,2,0)});TK.push(v[0],v[1],v[2],v[0],v[2],v[3])}
  // lane arrows, where the map knows them (docs/arrows, made by tools/arrows.mjs)
  for(const[px,py,an,code]of AR||[]){const dx=Math.cos(an),dy=Math.sin(an),v=[[-.85,-2.3],[.85,-2.3],[.85,2.3],[-.85,2.3]].map(([u,s])=>{const X=px-dy*u/mk+dx*s/mk,Y=py+dx*u/mk+dy*s/mk;return V(X,Y,gh(X,Y)-TUN.sinkAt(px,py,9),u,s,.85,5,1,1,2,code)});TK.push(v[0],v[1],v[2],v[0],v[2],v[3])}
  // parked cars: beside the road, far from each other, never in a house
  spots.sort((a,b)=>a[7]-b[7]);const cars=[],inB=(px,py)=>(T.building||[]).some(f=>f.t===3&&px>f.x0-3/mk&&px<f.x1+3/mk&&py>f.y0-3/mk&&py<f.y1+3/mk),inW=(px,py)=>(T.water||[]).some(f=>f.t===3&&px>f.x0&&px<f.x1&&py>f.y0&&py<f.y1&&f.g.reduce((c,r)=>c!==inRing(r,px,py),false))
  for(const[px,py,dx,dy,half,k,tw,h]of spots){if(cars.length>=14)break;const gap=tw>4?230:430;if(cars.some(c=>Math.hypot(c[0]-px,c[1]-py)*mk<gap))continue
    const o=(half+(tw>4?-.75:.35))/mk,qx=px-dy*o,qy=py+dx*o,g0=gh(qx,qy);if(qx<30||qy<30||qx>4066||qy>4066||inB(qx,qy)||inW(qx,qy)||Math.abs(gh(qx+dx*2/mk,qy+dy*2/mk)-gh(qx-dx*2/mk,qy-dy*2/mk))>.42||Math.abs(gh(qx-dy*2/mk,qy+dx*2/mk)-gh(qx+dy*2/mk,qy-dx*2/mk))>.42)continue
    cars.push([qx,qy,g0,Math.atan2(dx,-dy),h])}
  const cr=Float64Array.from(cars.flatMap(([a,b,h,an,q],i)=>[latOf((y+b/4096)/n),lonOf((x+a/4096)/n),h,an,hash(Math.round(a),Math.round(b)+i)]))
  const wp=[],wr=[0],wf=[0];for(const f of T.water||[]){if(f.t!==3||f.p.brunnel==='tunnel')continue;for(const r of f.g){for(const q of r)wp.push(ex(q.x),ny(q.y));wr.push(wp.length)}wf.push(wr.length-1)}
  const idx=Uint32Array.from([...shoulder,...asphalt.flat(),...TK]),res={cen,B,span:4096*mk,pos:Float32Array.from(P),rd:Float32Array.from(A),rj:Float32Array.from(J),idx,q:{pos:Float32Array.from(qP),nor:Int8Array.from(qN),col:Uint8Array.from(qC),aux:Float32Array.from(qA),idx:Uint32Array.from(qI)},rp:Float32Array.from(RP),ro:Uint32Array.from(RO),rm:Float32Array.from(RM),cars:cr,wp:Float32Array.from(wp),wr:Uint32Array.from(wr),wf:Uint32Array.from(wf),cpu:performance.now()-c0}
  return[res,[res.pos,res.rd,res.rj,res.idx,res.q.pos,res.q.nor,res.q.col,res.q.aux,res.q.idx,res.rp,res.ro,res.rm,res.cars,res.wp,res.wr,res.wf].map(a=>a.buffer)]}

// names around you with their exact place: towns, peaks, lakes, rivers
async function info({z,x,y}){const T=await vectorTile(z,x,y),n=2**z,c0=performance.now(),items=[],en=p=>p['name:en']||p.name_en||p['name:latin']||p.name,nm=p=>cfg.hu?p['name:hu']||p['name:latin']||en(p):en(p),P=q=>({la:latOf((y+q.y/4096)/n),lo:lonOf((x+q.x/4096)/n)}),ins=q=>q.x>=0&&q.y>=0&&q.x<4096&&q.y<4096
  for(const f of T.place||[])if(/^(city|town|village)$/.test(f.p.class)&&nm(f.p)&&ins(f.g[0][0]))items.push({kind:'town',name:nm(f.p),en:en(f.p),rank:f.p.rank,...P(f.g[0][0])})
  for(const f of T.mountain_peak||[])if(/peak|volcano/.test(f.p.class)&&f.p.ele&&nm(f.p)&&ins(f.g[0][0]))items.push({kind:'peak',name:nm(f.p),en:en(f.p),ele:+f.p.ele,...P(f.g[0][0])})
  for(const f of T.water_name||[]){if(!nm(f.p)||/ocean|sea/.test(f.p.class))continue;const g=f.g[0],q=g[g.length>>1];if(ins(q))items.push({kind:'lake',name:nm(f.p),en:en(f.p),...P(q)})}
  if(z>=11){const by={};for(const f of T.waterway||[]){if(f.t!==2||!nm(f.p)||!/river|stream|canal/.test(f.p.class))continue;const o=by[nm(f.p)]??={c:f.p.class,e:en(f.p),l:[]};for(const g of f.g)for(let i=0;i<g.length;i+=3)if(ins(g[i]))o.l.push(g[i])}for(const k in by){const l=by[k].l;if(l.length)items.push({kind:'river',name:k,en:by[k].e,sort:by[k].c,pts:l.filter((_,i)=>i%Math.ceil(l.length/24)===0).map(P),...P(l[l.length>>1])})}}
  return[{items,cpu:performance.now()-c0},[]]}

onmessage=async({data:d})=>{
  if(d.init){({cfg,world,marks,shapes}=d);if(cfg.mem)keepLess(cfg.mem);return}
  const t0=performance.now();try{const[r,t]=await(d.kind==='detail'?detail(d):d.kind==='roads'?roads(d):d.kind==='info'?info(d):d.kind==='map'?paint(d.z,d.x,d.y,d.S,1,d.pol).then(q=>[q,[q.bm]]):node(d));postMessage({id:d.id,r,ms:[performance.now()-t0,r.cpu||0]},t)}
  catch(e){postMessage({id:d.id,err:String(e&&e.stack||e)})}}
