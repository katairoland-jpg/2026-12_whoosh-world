import world from '../data/world.json'
import hungary from '../data/hungary-rinks.json'
// Ice rinks of the world, straight from OpenStreetMap. Each region is asked for once and then kept in the browser for 60 days.
const HOSTS=new URLSearchParams(location.search).get('overpass')?.split(',')||['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter']
const BOX={'Hungary and neighbours':[44,9,50,23],'West Europe':[34,-25,50,9],'Britain and the North Sea':[50,-25,61,9],'Germany and Poland':[50,9,55.5,24.5],'South-east Europe':[34,9,44,45],'Romania and Ukraine':[44,23,52,41],'Scandinavia':[55.5,4,72,20],'Finland and the Baltics':[53,20,72,32],'Quebec and Ontario East':[43.6,-80,60,-57],'North-east USA':[37,-80,43.6,-66],'Ontario and Great Lakes':[41,-96,60,-80],'Canadian prairies':[48,-115,62,-96],'British Columbia':[48,-141,62,-115],'Western USA':[24,-125,48,-96],'Southern USA':[24,-96,41,-74],'Alaska and the far north':[60,-180,84,-50],'Western Russia':[52,32,82,60],'Siberia':[41,60,82,105],'Far East':[41,105,82,180],'China, Japan and Korea':[18,95,41,155],'Middle East and India':[0,34,41,95],'South-east Asia':[-12,95,18,155],'Australia and New Zealand':[-60,95,-12,180],'Africa':[-40,-20,34,55],'Latin America':[-60,-120,24,-30]}
const D=Math.PI/180,pip=(r,x,y)=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if(r[i+1]>y!==r[j+1]>y&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c}
const flat=r=>{const b=r.slice();let o=0;for(let i=2;i<r.length;i+=2){const d=r[i]-r[i-2];if(Math.abs(d)>9000)o-=Math.sign(d)*18000;b[i]=r[i]+o}return b} // unroll shapes at the date line
const cb=world.countries.map(([n,p])=>[n,p.map(r0=>{const r=flat(r0);let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<r.length;i+=2){a=Math.min(a,r[i]);c=Math.max(c,r[i]);b=Math.min(b,r[i+1]);d=Math.max(d,r[i+1])}return[r,a,b,c,d]})])
export const at=(la,lo)=>{const y=la*50;for(const[n,p]of cb)for(const[r,a,b,c,d]of p)if(y>=b&&y<=d)for(const x of[lo*50,lo*50+18000,lo*50-18000])if(x>=a&&x<=c&&pip(r,x,y))return n}
export function countryOf(la,lo){for(const d of[0,.06,.2,.5])for(const[a,b]of d?[[d,0],[-d,0],[0,d],[0,-d]]:[[0,0]]){const c=at(la+a,lo+b);if(c)return c}return'Elsewhere'}
// raw map objects -> [name, lat, lon, flags (1 hockey, 2 indoor), bearing, length, width]
export function digest(els){const R=[]
  for(const e of els){const t=e.tags||{},sp=(t.sport||'').split(';').map(s=>s.trim()),hk=sp.includes('ice_hockey')
    if(!hk&&t.sport&&!sp.some(s=>/ice_skating|hockey|bandy|skating|multi/.test(s)))continue // curling or ice stock only
    if(t.disused==='yes'||t.abandoned==='yes'||t.shop||t.office||t.club&&!t.leisure)continue
    const g=(e.geometry||(e.members||[]).filter(m=>m.geometry&&m.role!=='inner').flatMap(m=>m.geometry)).filter(Boolean);let la=e.lat,lo=e.lon,br=-1,L=0,W=0
    if(la==null){if(g.length<3)continue;la=lo=0;for(const p of g){la+=p.lat/g.length;lo+=p.lon/g.length}const c=Math.cos(la*D),m=g.map(p=>[(p.lon-lo)*111320*c,(p.lat-la)*111320]);let best=1e12,mx=0,my=0
      for(let i=0;i<m.length-1;i++){const a=Math.atan2(m[i+1][0]-m[i][0],m[i+1][1]-m[i][1]),s=Math.sin(a),o=Math.cos(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[x,y]of m){const u=x*s+y*o,v=x*o-y*s;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
        const A=u1-u0,B=v1-v0;if(A*B<best){best=A*B;const p=(u0+u1)/2,q=(v0+v1)/2;mx=p*s+q*o;my=p*o-q*s;L=Math.max(A,B);W=Math.min(A,B);br=((a/D+(A>=B?0:90))%180+180)%180}}la+=my/111320;lo+=mx/111320/c}
    const sheet=L>18&&L<85&&W>9&&W<50,inside=t.building||/sports_centre|stadium/.test(t.leisure||'')||t.indoor==='yes'||t.covered==='yes'
    R.push([(t.name||'').slice(0,60),+la.toFixed(5),+lo.toFixed(5),(hk?1:0)|(inside?2:0),sheet?Math.round(br):-1,sheet?Math.round(L):0,sheet?Math.round(W):0])}
  return R.sort((a,b)=>(b[0]?2:0)+(b[3]&1)-(a[0]?2:0)-(a[3]&1))}
export const Rinks={list:[],grid:new Map(),total:0,done:0,of:Object.keys(BOX).length,now:'',failed:0,version:0,countries:new Map()}
const cell=(la,lo)=>Math.floor(la*2)*1000+Math.floor(lo*2),id=(la,lo)=>Math.round(la*1e4)+','+Math.round(lo*1e4)
export const near=(la,lo,span=1)=>{const o=[];for(let j=-span;j<=span;j++)for(let i=-span;i<=span;i++){const g=Rinks.grid.get(cell(la+j/2,lo+i/2));if(g)o.push(...g)}return o}
let seen=new Set();try{seen=new Set(JSON.parse(localStorage.whooshRinks||'[]'))}catch(e){}
export const visit=r=>{r.v=1;seen.add(r.id);try{localStorage.whooshRinks=JSON.stringify([...seen])}catch(e){}Rinks.version++}
export const visited=()=>Rinks.list.reduce((s,r)=>s+(r.v?1:0),0)
function take(rows){for(const[n,la,lo,f,br,L,W]of rows){const c=Math.cos(la*D);let hit=null;for(const q of near(la,lo))if(Math.hypot((q.la-la)*111320,(q.lo-lo)*111320*c)<(q.arena?170:90)){hit=q;break}
    if(hit){hit.f|=f;if(L&&!hit.L&&!hit.arena)Object.assign(hit,{br,L,W,la,lo});continue} // several sheets in one venue count once
    const k=id(la,lo),r={n:n||(f&1?'Hockey rink':'Ice rink'),la,lo,f,br,L,W,id:k,v:seen.has(k)?1:0,c:countryOf(la,lo)};Rinks.list.push(r);const g=cell(la,lo);Rinks.grid.has(g)?Rinks.grid.get(g).push(r):Rinks.grid.set(g,[r]);Rinks.countries.set(r.c,(Rinks.countries.get(r.c)||0)+1)}Rinks.version++}
// Hungary is built in, so its ice halls are there from the first second
take(hungary.map(r=>r.slice()));for(const r of Rinks.list)r.arena=hungary.some(h=>h[5]>0&&h[1]===r.la&&h[2]===r.lo)?1:0
const db=()=>new Promise((y,n)=>{const r=indexedDB.open('whoosh',1);r.onupgradeneeded=()=>r.result.createObjectStore('rinks');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)})
const tx=(d,m,f)=>new Promise(y=>{const q=f(d.transaction('rinks',m).objectStore('rinks'));q.onsuccess=()=>y(q.result);q.onerror=()=>y(null)})
const sleep=s=>new Promise(r=>setTimeout(r,s*1000))
let started=false
export async function loadRinks(la,lo){if(started)return;started=true
  let d=null;try{d=await db()}catch(e){}
  const far=k=>{const b=BOX[k],y=Math.max(b[0]-la,la-b[2],0),x=Math.max(b[1]-lo,lo-b[3],0);return Math.hypot(x*Math.cos(la*D),y)},todo=[]
  for(const k of Object.keys(BOX).sort((a,b)=>far(a)-far(b))){const c=d&&await tx(d,'readonly',s=>s.get(k));if(c&&c.rows){take(c.rows);Rinks.done++;if(Date.now()-c.t<60*864e5)continue;Rinks.done--}todo.push(k)}
  for(let round=0;todo.length&&round<40;round++){const k=todo.shift(),b=BOX[k];Rinks.now=k
    const q=`[out:json][timeout:120][bbox:${b[0]},${b[1]},${b[2]},${b[3]}];(nwr["sport"~"ice_hockey"];nwr["leisure"="ice_rink"];);out tags geom qt;`
    try{const c=new AbortController(),t=setTimeout(()=>c.abort(),130000),r=await fetch(HOSTS[Math.floor(round/3)%HOSTS.length],{method:'POST',body:new URLSearchParams({data:q}),signal:c.signal});if(!r.ok){clearTimeout(t);throw Error(r.status)}const j=await r.json();clearTimeout(t);if(j.remark)throw Error(j.remark)
      const rows=digest(j.elements);take(rows);Rinks.done++;Rinks.failed=0;if(d)tx(d,'readwrite',s=>s.put({t:Date.now(),rows},k));await sleep(2)}
    catch(e){Rinks.failed++;todo.splice(Math.min(2,todo.length),0,k);await sleep(Math.min(45,6+Rinks.failed*5))}}
  Rinks.now='';Rinks.version++}
