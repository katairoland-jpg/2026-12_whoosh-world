// Measured heights for houses the map gives no height for: Google Open Buildings 2.5D Temporal (CC BY 4.0), made from Sentinel-2 pictures.
// Covers Africa, South and South-East Asia, Latin America. Writes docs/tall: one byte (half metres, 0 = not known) for each building of a collected square, in the order of its file in docs/world.
// node tools/tall.mjs [place ...]   CHECK=1 compares with the heights the map knows and writes nothing. Needs: npm i --no-save geotiff@2.1.3
import fs from'fs';import{gzipSync,gunzipSync}from'zlib';import{fromUrl}from'geotiff'
const E=process.env,B='https://storage.googleapis.com/open-buildings-temporal-data/',API='https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o',YEAR=E.YEAR||'2023',OUT='docs/tall',log=(...a)=>console.log(...a),wait=ms=>new Promise(r=>setTimeout(r,ms))
const N=16384,C=40075016.686,lonOf=x=>x/N*360-180,latOf=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/N)))*180/Math.PI
const again=async f=>{for(let i=0;;i++)try{return await f()}catch(e){if(i>3)throw e;await wait(1000*2**i)}},json=u=>again(async()=>{const r=await fetch(u);if(!r.ok)throw Error(r.status+' '+u);return r.json()})
// latitude, longitude to metres in a UTM zone
function utm(la,lo,epsg){const z=epsg%100,S=epsg%1000>=700,a=6378137,f=1/298.257223563,k=.9996,e=f*(2-f),p=la*Math.PI/180,l=(lo-(z*6-183))*Math.PI/180,q=e/(1-e),n=a/Math.sqrt(1-e*Math.sin(p)**2),t=Math.tan(p)**2,c=q*Math.cos(p)**2,A=Math.cos(p)*l
  const M=a*((1-e/4-3*e*e/64-5*e**3/256)*p-(3*e/8+3*e*e/32+45*e**3/1024)*Math.sin(2*p)+(15*e*e/256+45*e**3/1024)*Math.sin(4*p)-35*e**3/3072*Math.sin(6*p))
  return[k*n*(A+(1-t+c)*A**3/6+(5-18*t+t*t+72*c-58*q)*A**5/120)+5e5,k*(M+n*Math.tan(p)*(A*A/2+(5-t+9*c+4*c*c)*A**4/24+(61-58*t+t*t+600*c-330*q)*A**6/720))+(S?1e7:0)]}
// where every picture lies: [zone, left, top, size in metres, file]
async function index(){const f='node_modules/.cache/tall-'+YEAR+'.json';if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f));const L=[];let t='';do{const j=await json(`${API}?prefix=v1/manifests/&fields=items(name),nextPageToken&maxResults=1000&pageToken=${encodeURIComponent(t)}`);L.push(...j.items.map(i=>i.name).filter(n=>n.includes('_'+YEAR+'_')));t=j.nextPageToken}while(t)
  const o=new Map();let at=0;await Promise.all([...Array(8)].map(async()=>{while(at<L.length){const n=L[at++],j=await json(B+n),e=+n.match(/EPSG_(\d+)/)[1],p=j.uriPrefix.replace('gs://open-buildings-temporal-data/','');for(const s of j.tilesets)for(const q of s.sources){const a=q.affineTransform;o.set(p+q.uris[0],[e,a.translateX,a.translateY,q.dimensions.width*a.scaleX,p+q.uris[0]])}}}))
  const r=[...o.values()];fs.mkdirSync('node_modules/.cache',{recursive:true});fs.writeFileSync(f,JSON.stringify(r));return r}
const I=await index(),ix=JSON.parse(fs.readFileSync('docs/world/index.json')),asked=process.argv.slice(2),Z={};for(const q of I)(Z[q[0]]??=[]).push(q);log(I.length,'pictures')
const open=new Map(),tif=f=>{if(!open.has(f)){if(open.size>12)open.delete(open.keys().next().value);open.set(f,again(()=>fromUrl(B+f)))}return open.get(f)},STEP=2
// heights of one map square as a function of latitude and longitude, or null
async function square(x,y){const la=latOf(y+.5),lo=lonOf(x+.5),half=C*Math.cos(la*Math.PI/180)/N/2*1.08,P=[]
  for(const e in Z){if(Math.abs(lo-((e%100)*6-183))>3.4||(e%1000>=700)!==(la<0))continue;const[cx,cy]=utm(la,lo,+e);for(const q of Z[e]){const x0=Math.max(q[1],cx-half),x1=Math.min(q[1]+q[3],cx+half),y1=Math.min(q[2],cy+half),y0=Math.max(q[2]-q[3],cy-half);if(x1-x0<4||y1-y0<4)continue
      const t=await tif(q[4]),s=q[3]/(await t.getImage()).getWidth(),win=[(x0-q[1])/s,(q[2]-y1)/s,(x1-q[1])/s,(q[2]-y0)/s].map(Math.round),w=Math.round((x1-x0)/STEP),h=Math.round((y1-y0)/STEP);const d=(await again(()=>t.readRasters({window:win,width:w,height:h,samples:[1]})))[0];P.push({e:+e,x0,y1,w,h,d})}}
  return P.length?(a,o)=>{for(const p of P){const[u,v]=utm(a,o,p.e),i=Math.floor((u-p.x0)/STEP),j=Math.floor((p.y1-v)/STEP);if(i<0||j<0||i>=p.w||j>=p.h)continue;const z=p.d[j*p.w+i];if(z>=0&&z<=120)return z}return null}:null}
const inside=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i][1]>y!==r[j][1]>y&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c}
// the height of one house: the upper part of what is measured inside its outline, because the picture is blurred at the walls
export function measure(ring,x,y,at){const q=[];let a=0,b=0;for(let i=0;i<ring.length;i+=2)q.push([a+=ring[i],b+=ring[i+1]]);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of q){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}const S=[];for(let j=0;j<7;j++)for(let i=0;i<7;i++){const X=x0+(x1-x0)*(i+.5)/7,Y=y0+(y1-y0)*(j+.5)/7;if(!inside(q,X,Y))continue;const h=at(latOf(y+Y/4096),lonOf(x+X/4096));if(h!=null)S.push(h)}
  if(S.length<4)return 0;S.sort((a,b)=>a-b);return S[Math.floor(S.length*.75)]}
if(!E.CHECK)fs.mkdirSync(OUT,{recursive:true});let n=0,bytes=0,done=new Set();let was={};try{const j=JSON.parse(fs.readFileSync(OUT+'/index.json'));for(const t of j.tiles)done.add(t);if(typeof j.from==='object')was=j.from}catch(e){}
const todo=[];for(const t of ix.tiles){const[x,y]=t.split('/').map(Number),la=latOf(y+.5),lo=lonOf(x+.5);if(la>35||la<-58)continue;if(asked.length&&!ix.places.some(p=>asked.includes(p[0])&&Math.hypot((p[1]-la)*111,(p[2]-lo)*111*Math.cos(la*Math.PI/180))<(E.CHECK?1.6:p[3]*1.5+1)))continue;todo.push([x,y])}
log(todo.length,'squares');let at=0,sumAll=[];await Promise.all([...Array(+E.JOBS||6)].map(async()=>{while(at<todo.length){const[x,y]=todo[at++];try{const f=await square(x,y);if(!f)continue
  const J=JSON.parse(gunzipSync(fs.readFileSync(`docs/world/${x}_${y}.gz`))),o=new Uint8Array(J.b.length);let any=0
  J.b.forEach(([p,g],i)=>{const known=p.render_height&&Math.abs(p.render_height-5)>.01;if(p.part||known&&!E.CHECK||p.cls==='roof')return;const h=measure(g[0],x,y,f);if(h<1.5)return;if(E.CHECK&&known&&p.render_height>3)sumAll.push([x,y,i,h,p.render_height]);any++;o[i]=Math.min(255,Math.round(h*2))})
  if(any&&!E.CHECK){const z=gzipSync(o,{level:9});fs.writeFileSync(`${OUT}/${x}_${y}.gz`,z);bytes+=z.length;n+=any;done.add(x+'/'+y)}}catch(e){log('!!',x,y,e.message)}}}))
if(E.CHECK)fs.writeFileSync(E.CHECK,JSON.stringify(sumAll));else fs.writeFileSync(OUT+'/index.json',JSON.stringify({v:Date.now(),world:ix.v,from:{...was,google:'Google Open Buildings 2.5D Temporal '+YEAR+' (CC BY 4.0), made with Copernicus Sentinel data'},tiles:[...done].sort()}))
log(E.CHECK?sumAll.length+' compared':`${done.size} squares, ${n} houses, ${(bytes/1024).toFixed(0)} KB`)
