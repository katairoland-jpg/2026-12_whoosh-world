import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import earcut from 'earcut'
import village from '../data/szentkiralyszabadja.json'
import {R,C,EX,latOf,lonOf,mxOf,myOf,dirOf,basisOf,hash} from './geo.js'

let cfg,world,marks
const ELEV_MAX=12

/* ---------- small caches and loading ---------- */
class LRU{constructor(n){this.n=n;this.m=new Map()}
  get(k,make){let v=this.m.get(k);if(v!==undefined)this.m.delete(k);else v=make();this.m.set(k,v)
    if(this.m.size>this.n)this.m.delete(this.m.keys().next().value);return v}}
const vts=new LRU(14),elevs=new LRU(14)
const url=(t,z,x,y)=>t.replace('{z}',z).replace('{x}',x).replace('{y}',y)
async function get(u){for(let i=0;;i++){try{const r=await fetch(u)
  if(r.status===404||r.status===204)return null
  if(!r.ok)throw Error(r.status);return r}catch(e){if(i>2)throw e;await new Promise(s=>setTimeout(s,500*2**i))}}}

// Szentkiralyszabadja: building outlines traced from the municipality's own regulation plan (SZT belterulet, 2023).
// OpenStreetMap houses that match one of them are replaced, anything newer on OpenStreetMap stays.
const VIL=village.map(p=>p.map(([a,o])=>[mxOf(o/1e6*Math.PI/180)*16384,myOf(a/1e6*Math.PI/180)*16384])),VB=[1e9,1e9,0,0]
for(const p of VIL)for(const[a,b]of p){VB[0]=Math.min(VB[0],Math.floor(a));VB[1]=Math.min(VB[1],Math.floor(b));VB[2]=Math.max(VB[2],Math.floor(a));VB[3]=Math.max(VB[3],Math.floor(b))}
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i].y>y!==r[j].y>y&&x<(r[j].x-r[i].x)*(y-r[i].y)/(r[j].y-r[i].y)+r[i].x)c=!c;return c},mid=r=>{let a=0,b=0;for(const p of r){a+=p.x;b+=p.y}return[a/r.length,b/r.length]}
const boxed=o=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const r of o.g)for(const p of r){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}return Object.assign(o,{x0,y0,x1,y1})}
function official(out,x,y){const mine=[];for(const p of VIL){const r=p.map(([a,b])=>({x:(a-x)*4096,y:(b-y)*4096}));if(r.every(q=>q.x<-80||q.x>4176||q.y<-80||q.y>4176))continue
    let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j].x-r[i].x)*(r[i].y+r[j].y);const m2=Math.abs(s/2)*(C*Math.cos(47.057*Math.PI/180)/16384/4096)**2;if(s<0)r.reverse()
    mine.push(boxed({p:{render_height:m2<34?2.9:m2<62?3.7:m2>900?9:5.1+(m2%7)*.2,own:1},t:3,g:[[...r,{...r[0]}]]}))}
  const keep=[];for(const f of out.building||[]){const polys=[];let sg=0;for(const r of f.g){let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j].x-r[i].x)*(r[i].y+r[j].y);if(!sg)sg=Math.sign(s)||1;s*sg>0||!polys.length?polys.push([r]):polys[polys.length-1].push(r)}
    const g=[];for(const q of polys){const[cx,cy]=mid(q[0]);if(!mine.some(m=>cx>m.x0-60&&cx<m.x1+60&&cy>m.y0-60&&cy<m.y1+60&&(inRing(m.g[0],cx,cy)||inRing(q[0],...mid(m.g[0])))))g.push(...q)}
    if(g.length)keep.push(boxed({...f,g}))}
  out.building=[...keep,...mine]}
const vectorTile=(z,x,y)=>vts.get(z+'/'+x+'/'+y,()=>get(url(cfg.tiles,z,x,y)).then(async r=>{
  if(!r)return{none:1}
  const b=await r.arrayBuffer();if(!b.byteLength)return{none:1}
  const t=new VectorTile(new PbfReader(new Uint8Array(b))),out={}
  for(const n of['landcover','landuse','water','waterway','aeroway','transportation','building','place','mountain_peak','boundary','poi']){
    const l=t.layers[n];if(!l)continue
    const a=out[n]=[],s=4096/l.extent
    for(let i=0;i<l.length;i++){const f=l.feature(i),g=f.loadGeometry();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9
      for(const r of g)for(const p of r){p.x*=s;p.y*=s;if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y}
      const o={p:f.properties,t:f.type,g,x0,y0,x1,y1}
      if(n==='transportation'&&o.t===2&&o.p.brunnel==='bridge'&&!/path|track|pier/.test(o.p.class)){let L=0;for(const r of g)for(let q=1;q<r.length;q++)L+=Math.hypot(r[q].x-r[q-1].x,r[q].y-r[q-1].y);o.L=L}
      a.push(o)}}
  if(z===14&&x>=VB[0]&&x<=VB[2]&&y>=VB[1]&&y<=VB[3])official(out,x,y)
  return out}).catch(e=>{vts.m.delete(z+'/'+x+'/'+y);throw e}))

const elevTile=(z,x,y)=>elevs.get(z+'/'+x+'/'+y,()=>get(url(cfg.elev,z,x,y)).then(async r=>{
  if(!r)return null
  const im=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  const c=new OffscreenCanvas(256,256),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,256,256);im.close()
  const d=g.getImageData(0,0,256,256).data,h=new Float32Array(65536)
  for(let i=0;i<65536;i++)h[i]=Math.max(0,d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768)
  return h}).catch(()=>{elevs.m.delete(z+'/'+x+'/'+y);return null}))

async function heights(z,x,y){ // sampler in world mercator 0..1
  const ez=Math.min(ELEV_MAX,Math.max(0,z-2)),k=2**(z-ez),ex=Math.floor(x/k),ey=Math.floor(y/k),h=await elevTile(ez,ex,ey),n=2**ez
  if(!h)return()=>0
  return(mx,my)=>{let u=(mx*n-ex)*256-.5,v=(my*n-ey)*256-.5
    u=u<0?0:u>254.999?254.999:u;v=v<0?0:v>254.999?254.999:v
    const i=u|0,j=v|0,a=u-i,b=v-j,o=j*256+i
    return(h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[o+256]*(1-a)+h[o+257]*a)*b}}

/* ---------- climate colours: what the ground looks like before the map is drawn on it ---------- */
const DRY=[[23,5,11,24],[22,46,11,13],[31,60,7,13],[41,62,6,11],[42,100,6,16],[27,71,5,5],[-25,134,9,16],[-23,15,8,5],[-24,-69,9,3],[34,-114,7,8],[28,-105,6,5],[-42,-69,8,4],[-23,22,5,6],[39,-113,4,5],[9,46,5,4]]
const COL={lush:[118,217,70],jungle:[52,190,84],sav:[226,214,74],desert:[255,196,92],taiga:[84,190,104],tundra:[176,214,150],ice:[242,250,255]}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=ss(0,1,x-i),b=ss(0,1,y-j)
  return(hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b}
function climate(la,lo){
  const n=vn(lo*.35+99,la*.35+99)+.5*vn(lo*1.3,la*1.3)-.75,A=Math.abs(la+n*3)
  let c=mix(COL.jungle,COL.lush,ss(12,30,A))
  c=mix(c,COL.sav,.75*ss(7,12,A)*(1-ss(17,24,A)))
  c=mix(c,COL.taiga,ss(52,58,A));c=mix(c,COL.tundra,ss(64,69,A))
  let d=0;for(const e of DRY){const r=((la-e[0])/e[2])**2+((lo-e[1])/e[3])**2;if(r<2.2)d=Math.max(d,1-ss(.55,1.35,r+n*.7))}
  c=mix(c,COL.sav,Math.min(1,d*2)*.8);c=mix(c,COL.desert,ss(.35,.85,d))
  let ice=ss(74,80,A);if(la<-60)ice=1
  if(la>59&&lo>-60&&lo<-18)ice=Math.max(ice,1-ss(.7,1.1,((la-73)/10)**2+((lo+41)/15)**2))
  return mix(c,COL.ice,ice)}
export const bright=(rgb,k)=>rgb.map(v=>Math.max(0,Math.min(255,v*k)))

// true where a hand-built landmark stands, so the map's own version is left out
function atMark(mx,my,only){const k=C*Math.cos(latOf(my));for(const m of marks){if(only&&!m[6])continue;const e=(mx-m[0])*k,n=(m[1]-my)*k
  if(m[3]){const s=Math.sin(m[5]),c=Math.cos(m[5]);if(Math.abs(e*c-n*s)<m[3]&&Math.abs(e*s+n*c)<m[4])return true}else if(e*e+n*n<m[2]*m[2])return true}return false}
/* ---------- ground painter ---------- */
const WATER='#1cb4f5'
const COVER={wood:'#35b04f',grass:'#8fe34f',farmland:'#e9e06a',ice:'#f0faff',sand:'#ffe08c',wetland:'#74d3a2',rock:'#cdbccb'}
const USE={residential:'#f4dfb4',suburb:'#f4dfb4',neighbourhood:'#f4dfb4',quarter:'#f4dfb4',commercial:'#ffd8bf',retail:'#ffd8bf',industrial:'#ddd0ee',railway:'#cfc3dc',garages:'#ddd0ee',cemetery:'#9fdc86',hospital:'#ffcdd5',school:'#ffe9a0',university:'#ffe9a0',college:'#ffe9a0',kindergarten:'#ffe9a0',library:'#ffe9a0',military:'#d8d6a4',stadium:'#a6e87c',pitch:'#58d068',track:'#ff8d63',playground:'#ffb9e0',zoo:'#a8ec7a',theme_park:'#ffc4e6',dam:'#d5cfd8',quarry:'#d9c0a4',bus_station:'#ddd0ee'}
const ROAD={ // real width in m, smallest width in px, fill, edge, first zoom
  motorway:[17,2.2,'#ff8420','#c95600',5],trunk:[14,2,'#ffa22b','#cf7200',6],primary:[12,1.7,'#ffd03a','#d29500',7],
  secondary:[10,1.4,'#ffe685','#cfae45',9],tertiary:[9,1.1,'#fbf7ff','#b9aed3',11],minor:[7,.8,'#f7f3ff','#b9aed3',12],
  service:[4.5,.5,'#ece6f6','#c4bbd8',14],track:[3,.6,'#e2b46a',0,14],path:[2.4,.5,'#ffe3b0',0,15],
  rail:[4,.9,'#7a6a90',0,9],transit:[3,.7,'#a08fb8',0,13],busway:[7,.8,'#f7f3ff','#b9aed3',12],raceway:[9,1,'#ff9db0','#c25',12]}
const ORDER=['path','track','service','minor','raceway','busway','tertiary','secondary','primary','trunk','motorway','transit','rail']
const SUN=[.62,.5] // baked shadow direction, east and north, away from the sun

function ringPath(rings,sx,sy,k){const p=new Path2D();for(const r of rings){if(r.length<4)continue
  for(let i=0;i<r.length;i+=2){const x=(mxOf(r[i]/50*Math.PI/180)-sx)*k,y=(myOf(r[i+1]/50*Math.PI/180)-sy)*k;i?p.lineTo(x,y):p.moveTo(x,y)}}return p}

function ground(g,S,z,x,y){ // climate wash
  const n=2**z,W=z<5?64:z<10?24:8,c=new OffscreenCanvas(W,W),q=c.getContext('2d'),im=q.createImageData(W,W)
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const la=latOf((y+(j+.5)/W)/n)*57.29578,lo=lonOf((x+(i+.5)/W)/n)*57.29578,k=climate(la,lo),o=(j*W+i)*4
    im.data[o]=k[0];im.data[o+1]=k[1];im.data[o+2]=k[2];im.data[o+3]=255}
  q.putImageData(im,0,0);g.imageSmoothingEnabled=true;g.drawImage(c,0,0,S,S)}

async function paint(z,x,y,S){
  const vt=z<5?null:await vectorTile(Math.min(z,14),x>>Math.max(0,z-14),y>>Math.max(0,z-14)),c0=performance.now()
  const cv=new OffscreenCanvas(S,S),g=cv.getContext('2d',{alpha:false}),labels=[]
  ground(g,S,z,x,y);g.lineJoin='round'
  const vz=Math.min(z,14),k=2**(z-vz),vx=Math.floor(x/k),vy=Math.floor(y/k),T=z<5?null:await vectorTile(vz,vx,vy)
  if(!T||T.none){ // far away: built-in world outline, no download
    const n=2**z,k=S*n,sx=x/n,sy=y/n
    const land=ringPath(world.land,sx,sy,k),inv=new Path2D();inv.rect(-9,-9,S+18,S+18);inv.addPath(land)
    g.fillStyle=COVER.ice;g.fill(ringPath(world.ice,sx,sy,k))
    g.strokeStyle='#ffffff66';g.lineWidth=1;g.stroke(ringPath(world.borders,sx,sy,k))
    g.strokeStyle=WATER;g.lineWidth=z<3?.6:1.3;g.stroke(ringPath(world.rivers,sx,sy,k))
    g.fillStyle=WATER;g.fill(inv,'evenodd');g.fill(ringPath(world.lakes,sx,sy,k))
    g.strokeStyle='#fff0b8';g.lineWidth=z<3?.8:1.6;g.stroke(land)
    return{bm:cv.transferToImageBitmap(),labels,cpu:performance.now()-c0}}
  const sc=S*k/4096,ox=(x-vx*k)*S,oy=(y-vy*k)*S
  const lat=latOf((y+.5)/2**z),mpp=C*Math.cos(lat)/2**z/S
  const pad=(40/mpp+6)/sc,bx0=ox/sc-pad,by0=oy/sc-pad,bx1=(ox+S)/sc+pad,by1=(oy+S)/sc+pad
  const vis=f=>f.x1>bx0&&f.x0<bx1&&f.y1>by0&&f.y0<by1
  const add=(p,f,dx=0,dy=0)=>{for(const r of f.g)for(let i=0;i<r.length;i++){const a=r[i].x*sc-ox+dx,b=r[i].y*sc-oy+dy;if(!i)p.moveTo(a,b);else if(f.t===3&&i===r.length-1)p.closePath();else p.lineTo(a,b)}}
  const group=(l,key,ok)=>{const m=new Map();for(const f of T[l]||[]){if(!vis(f)||(ok&&!ok(f)))continue;const q=key(f);if(q==null)continue;let p=m.get(q);if(!p)m.set(q,p=new Path2D());add(p,f)}return m}

  // land cover, big things first
  const use=group('landuse',f=>f.p.class,f=>f.t===3)
  for(const c of['residential','suburb','neighbourhood','quarter','military','industrial','commercial','retail','railway','university','college','hospital','school'])if(use.has(c)){g.fillStyle=USE[c];g.fill(use.get(c))}
  const cover=group('landcover',f=>f.p.class,f=>f.t===3)
  if(cover.has('farmland')){const p=cover.get('farmland');g.fillStyle=COVER.farmland;g.globalAlpha=.75;g.fill(p);g.globalAlpha=1
    if(z>=10){ // patchwork fields, fixed to the real ground
      g.save();g.clip(p);const cell=z>=13?230:z>=12?460:920,pal=['#ffe25a','#c8ea55','#9fdf4e','#f7cf4a','#e6ec7a','#86d650','#ffd98a','#d5e35e']
      const w=S*mpp,X0=x*w,Y0=y*w,a=.42,ca=Math.cos(a),sa=Math.sin(a),t=(X,Y)=>[X*ca+Y*sa,-X*sa+Y*ca]
      const cs=[t(X0,Y0),t(X0+w,Y0),t(X0,Y0+w),t(X0+w,Y0+w)],u0=Math.floor(Math.min(...cs.map(c=>c[0]))/cell),u1=Math.max(...cs.map(c=>c[0]))/cell,v0=Math.floor(Math.min(...cs.map(c=>c[1]))/cell/1.7),v1=Math.max(...cs.map(c=>c[1]))/cell/1.7
      if((u1-u0)*(v1-v0)<6000){g.translate(-X0/mpp,-Y0/mpp);g.rotate(a)
        for(let i=u0;i<=u1;i++)for(let j=v0;j<=v1;j++){const h=hash(i,j);g.fillStyle=pal[h*8|0];g.globalAlpha=.85;const off=(hash(i,7)*cell)/mpp
          const X=i*cell/mpp,Y=j*cell*1.7/mpp+off,Wd=cell/mpp,Hd=cell*1.7/mpp;g.fillRect(X,Y,Wd,Hd)
          if(z>=14){g.globalAlpha=.16;g.fillStyle='#7a6a00';const st=Math.max(6/mpp,3);if(h*17%1>.4)for(let q=st;q<Wd;q+=st*2)g.fillRect(X+q,Y,st*.7,Hd)}}}
      g.restore();g.globalAlpha=1}}
  for(const c of['grass','wetland','sand','rock','wood','ice'])if(cover.has(c)){g.fillStyle=COVER[c];g.fill(cover.get(c))}
  if(cover.has('wood')&&z>=12){g.save();g.clip(cover.get('wood'));const st=z>=15?22/mpp:Math.max(10,40/mpp),w=S*mpp // leafy blobs
    for(let i=0;i<S/st+1;i++)for(let j=0;j<S/st+1;j++){const a=Math.round(x*w/(st*mpp))+i,b=Math.round(y*w/(st*mpp))+j,h=hash(a,b);g.fillStyle=h>.5?'#2a9b48':'#4cc55c';g.globalAlpha=.55;g.beginPath();g.arc((i+h)*st,(j+hash(b,a))*st,st*(.25+h*.3),0,7);g.fill()}
    g.restore();g.globalAlpha=1}
  for(const c of['cemetery','stadium','zoo','theme_park','playground','pitch','track'])if(use.has(c)){g.fillStyle=USE[c];g.fill(use.get(c));if(c==='pitch'&&z>=15){g.strokeStyle='#fff';g.lineWidth=.5/mpp;g.stroke(use.get(c))}}

  // water
  const ww=group('waterway',f=>f.p.class==='river'?'river':f.p.class==='canal'?'canal':'stream',f=>f.p.brunnel!=='tunnel')
  g.strokeStyle=WATER;g.lineCap='round'
  for(const[c,p]of ww){g.lineWidth=c==='river'?Math.max(12/mpp,z<8?.8:1.6):c==='canal'?Math.max(8/mpp,1):Math.max(3/mpp,.7);if(c==='river'||z>11)g.stroke(p)}
  const wa=group('water',()=>1,f=>f.p.brunnel!=='tunnel').get(1)
  if(wa){if(z>=7){g.strokeStyle='#fff0b8';g.lineWidth=z>=14?7/mpp:Math.min(4,2+(z-7)*.3);g.stroke(wa)}g.fillStyle=WATER;g.fill(wa)}
  const bd=z<9&&group('boundary',f=>f.p.maritime?null:1,f=>f.p.admin_level===2).get(1)
  if(bd){g.setLineDash([6,4]);g.strokeStyle='#ffffffb0';g.lineWidth=1.6;g.stroke(bd);g.setLineDash([])}

  // airports
  const ae=group('aeroway',f=>f.t===3?'area':f.p.class,f=>f.t!==1)
  if(ae.has('area')){g.fillStyle='#d6d0e2';g.fill(ae.get('area'))}
  for(const[c,w]of[['taxiway',18],['runway',50]])if(ae.has(c)){g.strokeStyle='#8d84a3';g.lineCap='butt';g.lineWidth=Math.max(w/mpp,1.4);g.stroke(ae.get(c));if(c==='runway'&&z>=13){g.setLineDash([30/mpp,20/mpp]);g.strokeStyle='#fff';g.lineWidth=Math.max(1.6/mpp,.7);g.stroke(ae.get(c));g.setLineDash([])}}

  // roads: soft shadow for bridges, edges, fills, markings
  const cls=f=>{const c=f.p.class;return ROAD[c]?c:c==='minor_construction'||c==='bridge'||c==='pier'?null:c&&c.startsWith('mini')?'minor':null}
  const own=f=>z>=12&&f.L&&f.g.some(r=>{const q=r[r.length>>1],a=r[0],b=r[r.length-1],w=2**vz;return atMark((vx+q.x/4096)/w,(vy+q.y/4096)/w,1)||atMark((vx+(a.x+b.x)/8192)/w,(vy+(a.y+b.y)/8192)/w,1)})
  const over=z>=15,deck=f=>f.L*C*Math.cos(lat)/2**vz/4096>=14
  const plaza=group('transportation',()=>1,f=>f.t===3).get(1);if(plaza&&z>=14){g.fillStyle='#f3e6d2';g.fill(plaza)}
  const rd=group('transportation',cls,f=>f.t===2&&f.p.brunnel!=='tunnel'&&!(over&&deck(f))&&!own(f)&&z>=ROAD[cls(f)]?.[4])
  const wd=c=>{const r=ROAD[c];return Math.max(r[0]*1.1/mpp,r[1]*(z<9?.75:1))}
  if(over){const br=group('transportation',cls,f=>f.t===2&&deck(f));g.lineCap='butt';g.strokeStyle='#28306044';for(const[c,p]of br){g.lineWidth=wd(c)*1.2;g.stroke(p)}}
  g.lineCap='round'
  for(const c of ORDER)if(rd.has(c)&&ROAD[c][3]&&z>=10){g.strokeStyle=ROAD[c][3];g.lineWidth=wd(c)+Math.max(1.6/mpp,1);g.stroke(rd.get(c))}
  for(const c of ORDER)if(rd.has(c)){const p=rd.get(c),w=wd(c);g.strokeStyle=ROAD[c][2]
    if(c==='path'&&z>=16)g.setLineDash([3/mpp,3.4/mpp]);g.lineWidth=w;if(c!=='transit'||z<15)g.stroke(p);g.setLineDash([])
    if(c==='transit'&&z>=15){g.lineCap='butt';g.strokeStyle='#8f82aa';g.lineWidth=1.9/mpp;g.stroke(p);g.strokeStyle='#ebe5f6';g.lineWidth=1.45/mpp;g.stroke(p);g.lineCap='round'}
    if(c==='rail'&&z>=14){g.lineCap='butt';g.setLineDash([1.1/mpp,1.7/mpp]);g.strokeStyle='#c9a27c';g.lineWidth=w*.95;g.stroke(p);g.setLineDash([]);g.strokeStyle='#5c4e74';g.lineWidth=w*.45;g.stroke(p);g.strokeStyle='#a797bd';g.lineWidth=w*.25;g.stroke(p);g.lineCap='round'}}
  if(z>=16){g.lineCap='butt';g.setLineDash([3.2/mpp,3.6/mpp]);g.strokeStyle='#ffffff';g.lineWidth=.32/mpp
    for(const c of['tertiary','secondary','primary','trunk','motorway'])if(rd.has(c)){g.strokeStyle=c==='tertiary'?'#c9bfe0':'#fff';g.stroke(rd.get(c))}g.setLineDash([])}

  // buildings: cast shadow, plus a flat footprint for views where the 3D ones are not loaded
  if(z>=13&&T.building){const sh=new Path2D(),fp=new Path2D();let any=0
    for(const f of T.building){if(!vis(f)||f.p.hide_3d)continue;any=1
      if(z>=15){const h=Math.min(45,f.p.render_height||6)*.55/mpp;for(let s=1;s<=3;s++){const q=new Path2D();add(q,f,SUN[0]*h*s/3,-SUN[1]*h*s/3);sh.addPath(q)}}
      add(fp,f)}
    if(any){if(z>=15){g.fillStyle='#35306a3d';g.fill(sh)}g.fillStyle=z>=15?'#c9b7a8':'#ef8a63';g.globalAlpha=z===13?.55:1;g.fill(fp);g.globalAlpha=1}}

  for(const f of T.place||[]){const c=f.p.class;if(!/city|town|village|suburb|island/.test(c))continue
    const q=f.g[0][0],a=q.x*sc-ox,b=q.y*sc-oy;if(a<0||b<0||a>=S||b>=S)continue
    labels.push([f.p['name:latin']||f.p.name_en||f.p.name,latOf((y+b/S)/2**z),lonOf((x+a/S)/2**z),c,f.p.rank||20])}
  if(z>=10)for(const f of T.mountain_peak||[]){const q=f.g[0][0],a=q.x*sc-ox,b=q.y*sc-oy;if(f.p.class!=='peak'&&f.p.class!=='volcano'||a<0||b<0||a>=S||b>=S||!f.p.ele)continue
    labels.push([(f.p['name:latin']||f.p.name_en||f.p.name)+' '+Math.round(f.p.ele)+' m',latOf((y+b/S)/2**z),lonOf((x+a/S)/2**z),'peak',f.p.rank||9])}
  const bm=cv.transferToImageBitmap();return{bm,labels,cpu:performance.now()-c0}}

/* ---------- ground mesh ---------- */
async function node({z,x,y,N,S}){
  const[H,tex]=await Promise.all([heights(z,x,y),paint(z,x,y,S)]),n=2**z,M=N+1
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
  const drop=Math.min(60000,C/n*.02+3) // skirts hide seams between detail levels
  for(let s=0;s<4;s++)for(let i=0;i<M;i++){const o=s===0?i:s===1?(M-1)*M+i:s===2?i*M:i*M+M-1,t=M*M+s*M+i
    for(let c=0;c<3;c++)pos[t*3+c]=pos[o*3+c]-cd[c]*drop;for(let c=0;c<4;c++)nor[t*4+c]=nor[o*4+c];hh[t]=hh[o]}
  return[{cpu:tex.cpu,cen,pos,nor,hh,h,rad:Math.sqrt(rad)+drop,bm:tex.bm,labels:tex.labels,lat:cla},[pos.buffer,nor.buffer,hh.buffer,h.buffer,tex.bm]]}

/* ---------- 3D detail: buildings, bridges, trees ---------- */
const hex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)]
const WALL=['#ffd25e','#fff0c4','#ffb27a','#ff8d76','#ffe9a3','#9adcff','#ffc2cf','#c9f090','#fdf6e8','#ffcf8f','#b9a4ff','#86e6cc','#ffe07a','#fbe3c0'].map(hex)
const ROOF=['#ee5230','#f2683a','#e0452f','#f57f45','#d8503c','#e95b52','#3f8fd0','#8a5fbf'].map(hex)
const TALL=['#4fc3f7','#7fd8ff','#5ce0d0','#ffe27a','#ff9d7a','#b7c4ff','#f4f8ff','#6fb6ff'].map(hex)
const FLAT=['#f3e9dc','#e4dcef','#d5ecf5','#ffe3c2','#cfe9c4'].map(hex)

async function detail({x,y,maxTrees}){
  const z=14,n=2**z,[T,H]=await Promise.all([vectorTile(z,x,y),heights(z,x,y)])
  const c0=performance.now(),cla=latOf((y+.5)/n),clo=lonOf((x+.5)/n),B=basisOf(cla,clo),mk=C*Math.cos(cla)/n/4096
  const h0=H((x+.5)/n,(y+.5)/n)*EX,cen=B.u.map(v=>v*(R+h0))
  const gh=(px,py)=>H((x+px/4096)/n,(y+py/4096)/n)*EX
  let cap=1<<15,pos=new Float32Array(cap*3),nor=new Int8Array(cap*4),col=new Uint8Array(cap*4),aux=new Float32Array(cap*3),vn=0,idx=[]
  const grow=()=>{cap*=2;const a=new Float32Array(cap*3);a.set(pos);pos=a;const b=new Int8Array(cap*4);b.set(nor);nor=b;const c=new Uint8Array(cap*4);c.set(col);col=c;const d=new Float32Array(cap*3);d.set(aux);aux=d}
  // px,py tile units; h metres above sea; ne,nn,nu normal in east/north/up; u window column, a height above base, t wall height (0 = plain)
  const V=(px,py,h,ne,nn,nu,c,u,a,t)=>{if(vn===cap)grow()
    const my=(y+py/4096)/n,mx=(x+px/4096)/n,la=latOf(my),lo=lonOf(mx),cl=Math.cos(la),r=R+h,i=vn*3,j=vn*4
    pos[i]=cl*Math.cos(lo)*r-cen[0];pos[i+1]=Math.sin(la)*r-cen[1];pos[i+2]=-cl*Math.sin(lo)*r-cen[2]
    for(let k=0;k<3;k++)nor[j+k]=127*(B.e[k]*ne+B.n[k]*nn+B.u[k]*nu)
    col[j]=c[0];col[j+1]=c[1];col[j+2]=c[2];col[j+3]=255;aux[i]=u;aux[i+1]=a;aux[i+2]=t;return vn++}
  const ghost=x===9010
  const solids=[] // for bumping and landing: rings in metres east/north of tile centre
  const ex=p=>(p-2048)*mk, ny=p=>(2048-p)*mk
  const near=(px,py)=>atMark((x+px/4096)/n,(y+py/4096)/n)

  function building(rings,p){ // rings: outer then holes, points {x,y}
    const clean=[]
    for(const r0 of rings){let r=r0.slice(0,-1).filter((a,i,q)=>{const b=q[(i+1)%q.length];return Math.hypot(a.x-b.x,a.y-b.y)*mk>.35})
      if(r.length>4)r=r.filter((b,i,q)=>{const a=q[(i+q.length-1)%q.length],c=q[(i+1)%q.length],cr=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);return Math.abs(cr)/(Math.hypot(c.x-a.x,c.y-a.y)+.01)*mk>.12})
      if(r.length>=3)clean.push(r);else if(!clean.length)return}
    const area=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=ex(r[j].x)*ny(r[i].y)-ex(r[i].x)*ny(r[j].y);return s/2}
    let A=0;clean.forEach((r,i)=>{const a=area(r);if((a>0)!==(i===0))r.reverse();A+=i?-Math.abs(a):Math.abs(a)})
    if(A<7)return
    const o=clean[0];let cx=0,cy=0;for(const q of o){cx+=q.x;cy+=q.y}cx/=o.length;cy/=o.length
    if(cx<0||cy<0||cx>=4096||cy>=4096){if(o.every(q=>q.x<=0||q.y<=0||q.x>=4096||q.y>=4096))return}
    if(near(cx,cy)||p.own&&(cx<0||cy<0||cx>=4096||cy>=4096))return
    const dead=ghost&&(x+cx/4096)>9010.2&&(x+cx/4096)<9010.75&&(y+cy/4096)>5756.95&&(y+cy/4096)<5757.45
    const jit=.02+hash(Math.round(cx*3),Math.round(cy*3))*.16/mk
    clean.forEach((r,k)=>{const q=r.map((b,i)=>{const a=r[(i+r.length-1)%r.length],c=r[(i+1)%r.length],l1=Math.hypot(b.x-a.x,b.y-a.y)||1,l2=Math.hypot(c.x-b.x,c.y-b.y)||1,nx=(b.y-a.y)/l1+(c.y-b.y)/l2,ny2=-(b.x-a.x)/l1-(c.x-b.x)/l2;return{x:b.x+nx*jit*.5,y:b.y+ny2*jit*.5}});clean[k]=q})
    const seed=(x*4096+Math.round(cx))|0,sd2=(y*4096+Math.round(cy))|0,rn=hash(seed,sd2),rn2=hash(sd2,seed)
    const gc=gh(cx,cy);let gl=gc;for(const q of o)gl=Math.min(gl,gh(q.x,q.y))
    const known=p.render_height&&Math.abs(p.render_height-5)>.01 // 5 m is the map's "height unknown": guess from the shape instead
    const guess=A<110?4.4:A<260?6.2:clean.length>1||o.length>8?A>6000?9:10.5+rn*5:A>3500?8:7.5
    const ht=Math.max(2.6,known?p.render_height:guess)+rn2*.35,mn=p.render_min_height||0,base=mn>0?gc+mn:gl-1.5,total=ht
    let wc=ht>38?TALL[rn*8|0]:WALL[rn*14|0]
    if(typeof p.colour==='string'&&/^#[0-9a-f]{6}$/i.test(p.colour)){const c=hex(p.colour),m=(c[0]+c[1]+c[2])/3;wc=c.map(v=>Math.max(40,Math.min(255,(m+(v-m)*1.7)*1.12+14)))}
    let rc=ht>32||A>2600&&ht<16&&clean.length===1?FLAT[rn2*5|0]:ROOF[rn2<.95?rn2/.95*6|0:6+(rn2*90|0)%2]
    if(dead){wc=[[196,190,186],[178,176,172],[208,200,188],[186,180,190]][rn*4|0];rc=[150,146,150]} // the abandoned Soviet garrison
    // roof type
    let kind='flat',rh=0,ins=null,E0=0
    if(ht<34&&mn===0){
      if(o.length===4&&clean.length===1){const L=o.map((a,i)=>{const b=o[(i+1)%4];return[ex(b.x)-ex(a.x),ny(b.y)-ny(a.y)]}),l=L.map(v=>Math.hypot(...v))
        if(Math.abs(L[0][0]*L[1][0]+L[0][1]*L[1][1])<.25*l[0]*l[1]&&Math.abs(l[0]-l[2])<.25*l[0]+1){E0=l[0]>=l[1]?0:1;const sh=Math.min(l[0],l[1]);if(sh<19&&A<900){kind='gable';rh=Math.min(sh*.42,ht*.62,6.5)}}}
      if(kind==='flat'&&(A<9000||clean.length>1)&&!(A>2600&&ht<9))for(const d of[3.6,2,1.1]){
        ins=clean.map(r=>r.map((b,i)=>{const a=r[(i+r.length-1)%r.length],c=r[(i+1)%r.length]
          let ux=ex(b.x)-ex(a.x),uy=ny(b.y)-ny(a.y),vx=ex(c.x)-ex(b.x),vy=ny(c.y)-ny(b.y);const l1=Math.hypot(ux,uy)||1,l2=Math.hypot(vx,vy)||1;ux/=l1;uy/=l1;vx/=l2;vy/=l2
          let mx=-uy-vy,my=ux+vx;const q=1+ux*vx+uy*vy;if(q<.25)return null;return{x:b.x+mx*d/q/mk,y:b.y-my*d/q/mk}}))
        const ok=ins.every((r,k)=>r.every((b,i)=>{const c=r[(i+1)%r.length],a0=clean[k][i],c0=clean[k][(i+1)%r.length];return b&&c&&((c.x-b.x)*(c0.x-a0.x)+(c.y-b.y)*(c0.y-a0.y))>0}))
        if(ok){kind='mansard';rh=d*.95;break}}}
    const top=gc+Math.max(ht-rh,2.2),wh=top-(mn>0?base:gc)
    // walls
    for(const r of clean)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy);if(l<.05)continue
      const ne=dy/l,nn=-dx/l,cols=l<2.2?0:Math.max(1,Math.round(l/3.3)),off=(mn>0?0:base-gc),t=cols?wh:0
      const v0=V(a.x,a.y,base,ne,nn,0,wc,0,off,t);V(b.x,b.y,base,ne,nn,0,wc,cols,off,t);V(b.x,b.y,top,ne,nn,0,wc,cols,wh,t);V(a.x,a.y,top,ne,nn,0,wc,0,wh,t)
      idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
    const capAt=(rs,h,c)=>{const flat=[],hs=[];rs.forEach((r,k)=>{if(k)hs.push(flat.length/2);for(const q of r)flat.push(q.x,-q.y)})
      const t=earcut(flat,hs),v0=vn;for(let i=0;i<flat.length;i+=2)V(flat[i],-flat[i+1],h,0,0,1,c,0,wh+rh,0)
      for(let i=0;i<t.length;i+=3){const a=t[i],b=t[i+1],q=t[i+2],w=(flat[b*2]-flat[a*2])*(flat[q*2+1]-flat[a*2+1])-(flat[b*2+1]-flat[a*2+1])*(flat[q*2]-flat[a*2]);w>0?idx.push(v0+a,v0+b,v0+q):idx.push(v0+a,v0+q,v0+b)}}
    if(kind==='gable'){const q=[0,1,2,3].map(i=>o[(i+E0)%4]),m=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),r1=m(q[1],q[2]),r0=m(q[3],q[0])
      const side=(a,b,c,d)=>{const dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy)||1,w=Math.hypot(ex(c.x)-ex(b.x),ny(c.y)-ny(b.y))||1,k=Math.hypot(rh,w)
        const v=[rh/k*dy/l,-rh/k*dx/l,w/k],v0=V(a.x,a.y,top,...v,rc,0,wh,0);V(b.x,b.y,top,...v,rc,0,wh,0);V(c.x,c.y,top+rh,...v,rc,0,wh+rh,0);V(d.x,d.y,top+rh,...v,rc,0,wh+rh,0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}
      side(q[0],q[1],r1,r0);side(q[2],q[3],r0,r1)
      const end=(a,b,c)=>{const dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy)||1,v=[dy/l,-dx/l,0],v0=V(a.x,a.y,top,...v,wc,0,wh,0);V(b.x,b.y,top,...v,wc,0,wh,0);V(c.x,c.y,top+rh,...v,wc,0,wh+rh,0);idx.push(v0,v0+1,v0+2)}
      end(q[1],q[2],r1);end(q[3],q[0],r0)}
    else if(kind==='mansard'){clean.forEach((r,k)=>r.forEach((a,i)=>{const b=r[(i+1)%r.length],c=ins[k][(i+1)%r.length],d=ins[k][i],dx=ex(b.x)-ex(a.x),dy=ny(b.y)-ny(a.y),l=Math.hypot(dx,dy)||1,v=[.69*dy/l,-.69*dx/l,.72]
        const v0=V(a.x,a.y,top,...v,rc,0,wh,0);V(b.x,b.y,top,...v,rc,0,wh,0);V(c.x,c.y,top+rh,...v,rc,0,wh+rh,0);V(d.x,d.y,top+rh,...v,rc,0,wh+rh,0);idx.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}));capAt(ins,top+rh,rc.map(v=>v*.93+12))}
    else capAt(clean,top,rc)
    solids.push({r:clean.map(r=>r.flatMap(q=>[ex(q.x),ny(q.y)])),b:mn>0?base:-1e4,t:top+(kind==='gable'?rh*.5:rh)})}

  for(const f of T.building||[]){if(f.t!==3||f.p.hide_3d)continue
    let cur=null,sg=0;const flush=()=>{if(cur)try{building(cur,f.p)}catch(e){}}
    for(const r of f.g){if(r.length<4)continue;let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j].x-r[i].x)*(r[i].y+r[j].y)
      if(!sg)sg=Math.sign(s)||1;if(s*sg>0||!cur){flush();cur=[r]}else cur.push(r)}flush()}

  // bridges as raised decks you can fly under and stand on
  let bi=0
  for(const f of T.transportation||[]){if(!(f.L*mk>=14)||!ROAD[f.p.class])continue
    for(const g of f.g){let L=0;const d=[0];for(let i=1;i<g.length;i++)d.push(L+=Math.hypot(g[i].x-g[i-1].x,g[i].y-g[i-1].y)*mk)
      if(L<5)continue
      const mid=g[g.length>>1];if(near((g[0].x+g[g.length-1].x)/2,(g[0].y+g[g.length-1].y)/2)||near(mid.x,mid.y))continue
      const inside=q=>q.x>0&&q.y>0&&q.x<4096&&q.y<4096,a0=g[0],a1=g[g.length-1],i0=inside(a0),i1=inside(a1),e0=gh(a0.x,a0.y),e1=gh(a1.x,a1.y)
      const w=ROAD[f.p.class][0]*.55+.6,c=hex(ROAD[f.p.class][2]),edge=c.map(v=>v*.62),jit=(bi++%7)*.04,arch=Math.min(6,L*.045)
      // resample long pieces so they follow the curve
      const pts=[];for(let i=0;i<g.length-1;i++){const s=Math.max(1,Math.ceil((d[i+1]-d[i])/25));for(let k=0;k<s;k++)pts.push([g[i].x+(g[i+1].x-g[i].x)*k/s,g[i].y+(g[i+1].y-g[i].y)*k/s,d[i]+(d[i+1]-d[i])*k/s])}pts.push([a1.x,a1.y,L])
      const top=pts.map(([px,py,s])=>{let h=i0&&i1?e0+(e1-e0)*s/L+arch*Math.sin(Math.PI*s/L):i0?e0+6*ss(0,60,s):i1?e1+6*ss(0,60,L-s):gh(px,py)+7;return Math.max(h,gh(px,py)+.35)+jit})
      let prev=null
      for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l
        const[px,py]=pts[i],q=w/mk,lx=px+dy*q,ly=py-dx*q,rx=px-dy*q,ry=py+dx*q,t=top[i],u=t-1.5 // left, right
        const s=[V(lx,ly,t,0,0,1,c,0,8,0),V(rx,ry,t,0,0,1,c,0,8,0),V(lx,ly,t+.5,dy,dx,.3,edge,0,8,0),V(lx,ly,u,dy,dx,0,edge,0,8,0),V(rx,ry,t+.5,-dy,-dx,.3,edge,0,8,0),V(rx,ry,u,-dy,-dx,0,edge,0,8,0),V(lx,ly,u,0,0,-1,edge,0,8,0),V(rx,ry,u,0,0,-1,edge,0,8,0)]
        if(prev){const p=prev.s;idx.push(p[0],p[1],s[1],p[0],s[1],s[0], p[2],s[2],s[3],p[2],s[3],p[3], p[4],p[5],s[5],p[4],s[5],s[4], p[6],s[6],s[7],p[6],s[7],p[7])
          solids.push({r:[[ex(prev.lx),ny(prev.ly),ex(prev.rx),ny(prev.ry),ex(rx),ny(ry),ex(lx),ny(ly)]],b:Math.min(u,prev.u),t:(t+prev.t)/2,deck:1})}
        prev={s,lx,ly,rx,ry,u,t}}}}

  // trees: paint a planting map, then scatter
  const MS=512,cv=new OffscreenCanvas(MS,MS),g=cv.getContext('2d',{willReadFrequently:true}),k=MS/4096,m2=k/mk
  const path=fs=>{const p=new Path2D();for(const f of fs)for(const r of f.g)r.forEach((q,i)=>i?p.lineTo(q.x*k,q.y*k):p.moveTo(q.x*k,q.y*k));return p}
  const pick=(l,c,t=3)=>path((T[l]||[]).filter(f=>f.t===t&&(!c||c.includes(f.p.class))))
  const fill=(p,v)=>{g.fillStyle=`rgb(${v},0,0)`;g.fill(p)},line=(p,v,w)=>{g.strokeStyle=`rgb(${v},0,0)`;g.lineWidth=w*m2;g.stroke(p)}
  g.fillStyle='rgb(6,0,0)';g.fillRect(0,0,MS,MS)
  fill(pick('landuse',['residential','suburb','neighbourhood']),70);fill(pick('landcover',['farmland']),4);fill(pick('landcover',['grass']),95);fill(pick('landuse',['cemetery','zoo','hospital','school']),130);fill(pick('landcover',['wood']),255)
  for(const c of['secondary','tertiary','minor'])line(pick('transportation',[c],2),170,ROAD[c][0]+9)
  fill(pick('landuse',['pitch','stadium','track','railway','industrial']),0);fill(pick('landcover',['sand','ice','rock']),0)
  for(const c of ORDER)line(pick('transportation',[c],2),0,ROAD[c][0]+3)
  line(pick('aeroway',null,2),0,60);const bp=pick('building');line(bp,0,5);fill(bp,0)
  for(const c of['river','canal'])line(pick('waterway',[c],2),0,14);const wp=pick('water');line(wp,0,4);fill(wp,0)
  g.fillStyle='rgb(0,0,0)';for(const f of T.poi||[])if(f.p.subclass==='ice_rink'||f.p.class==='ice_rink'){const q=f.g[0][0];g.beginPath();g.arc(q.x*k,q.y*k,38*m2,0,7);g.fill()} // no trees on the ice
  const md=g.getImageData(0,0,MS,MS).data,la=Math.abs(cla*57.3),cl=climate(cla*57.3,clo*57.3),dry=cl[0]>225&&cl[2]<120
  const G=Math.round(4096*mk/8.5),cand=[]
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){const a=hash(x*G+i,y*G+j),b=hash(y*G+j+99,x*G+i),px=(i+.15+a*.7)/G,py=(j+.15+b*.7)/G,v=md[((py*MS|0)*MS+(px*MS|0))*4]
    if(hash(i*7+x,j*13+y)*(dry&&v<200?900:v>250?390:v>150?300:560)<v&&!near(px*4096,py*4096))cand.push([px*4096,py*4096,a,b,v])}
  const keep=Math.min(1,maxTrees/Math.max(1,cand.length)),big=Math.min(1.9,1/Math.sqrt(keep)),out=[[],[],[]],cols=[[],[],[]]
  for(const[px,py,a,b,v]of cand){if(keep<1&&hash(px*9|0,py*9|0)>keep)continue
    const gz=gh(px,py),hr=gz/EX;if(hr>2300&&la>30||hr>3800)continue
    const ty=hr>950||la>57?1:la<24&&v<200?2:v>250&&hash(px|0,3)>.8?1:0
    const my=(y+py/4096)/n,mx=(x+px/4096)/n,d=dirOf(latOf(my),lonOf(mx)),r=R+gz-.15
    out[ty].push(d[0]*r-cen[0],d[1]*r-cen[1],d[2]*r-cen[2],(5.5+a*5)*(v>250?big*1.15:Math.min(big,1.2)))
    const c=ty===1?mix([28,140,86],[60,176,96],b):ty===2?mix([60,190,70],[130,215,70],b):b>.95?[255,150,190]:b>.9?[255,190,60]:mix([58,176,62],[150,220,60],b)
    cols[ty].push(c[0],c[1],c[2],a*255)}

  // solids into flat arrays with a small lookup grid
  const GR=24,span=4096*mk,cells=Array.from({length:GR*GR},()=>[]),pt=[],rs=[0],so=[0],sb=[],st=[]
  solids.forEach((s,i)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const r of s.r){for(let q=0;q<r.length;q+=2){pt.push(r[q],r[q+1]);a=Math.min(a,r[q]);c=Math.max(c,r[q]);b=Math.min(b,r[q+1]);d=Math.max(d,r[q+1])}rs.push(pt.length)}
    so.push(rs.length-1);sb.push(s.b);st.push(s.t);const ci=v=>Math.max(0,Math.min(GR-1,Math.floor((v/span+.5)*GR)))
    for(let u=ci(a);u<=ci(c);u++)for(let v=ci(b);v<=ci(d);v++)cells[v*GR+u].push(i)})
  const cs=[0],cl2=[];for(const c of cells){cl2.push(...c);cs.push(cl2.length)}
  const sol={span,GR,pt:Float32Array.from(pt),rs:Uint32Array.from(rs),so:Uint32Array.from(so),b:Float32Array.from(sb),t:Float32Array.from(st),cs:Uint32Array.from(cs),cl:Uint32Array.from(cl2)}
  const res={cpu:performance.now()-c0,cen,h0,lat:cla,lon:clo,B,count:solids.length,pos:pos.slice(0,vn*3),nor:nor.slice(0,vn*4),col:col.slice(0,vn*4),aux:aux.slice(0,vn*3),idx:Uint32Array.from(idx),trees:out.map(a=>Float32Array.from(a)),tcol:cols.map(a=>Uint8Array.from(a)),sol}
  return[res,[res.pos.buffer,res.nor.buffer,res.col.buffer,res.aux.buffer,res.idx.buffer,...res.trees.map(a=>a.buffer),...res.tcol.map(a=>a.buffer),sol.pt.buffer,sol.rs.buffer,sol.so.buffer,sol.b.buffer,sol.t.buffer,sol.cs.buffer,sol.cl.buffer]]}

onmessage=async({data:d})=>{
  if(d.init){({cfg,world,marks}=d);return}
  const t0=performance.now();try{const[r,t]=await(d.kind==='detail'?detail(d):node(d));postMessage({id:d.id,r,ms:[performance.now()-t0,r.cpu||0]},t)}
  catch(e){postMessage({id:d.id,err:String(e&&e.stack||e)})}}
