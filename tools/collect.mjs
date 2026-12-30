// Collects open map data for the places in data/collect.json and writes one small file for each map square into docs/world.
// Runs on GitHub (Actions, "Collect the world") and only when somebody starts it. node tools/collect.mjs [place ...]
import fs from'fs';import{gzipSync}from'zlib';import{PMTiles}from'pmtiles';import{build}from'esbuild';import{execSync}from'child_process';import{overpass,street,wait,log}from'./osm.mjs'
await build({entryPoints:['src/over.js'],bundle:true,format:'esm',platform:'node',outfile:'node_modules/.cache/over.mjs',logLevel:'error'})
const{readBuildings,readSmall,cut,pack,SC}=await import('../node_modules/.cache/over.mjs')
const E=process.env,OUT=E.OUT||'docs/world',cfg=JSON.parse(fs.readFileSync(E.PLACES||'data/collect.json')),asked=process.argv.slice(2).flatMap(a=>a.split(',')).map(s=>s.trim()).filter(Boolean),only=asked.length?asked:cfg.only||[]
const S3='https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/'
const N=16384,tx=lo=>(lo+180)/360*N,ty=la=>{const r=la*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*N},lonOf=x=>x/N*360-180,latOf=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/N)))*180/Math.PI
let rel='';const src={}
async function overture(theme,z,x,y){const t=E['TILES_'+theme.toUpperCase()];if(t){const r=await fetch(t.replace('{z}',z).replace('{x}',x).replace('{y}',y));return r.status===200?Buffer.from(await r.arrayBuffer()):null}
  if(!rel){rel=[...(await(await fetch(S3+'?list-type=2&prefix=tiles/&delimiter=/')).text()).matchAll(/<Prefix>tiles\/([^<\/]+)\//g)].map(m=>m[1]).sort().pop();log('Overture',rel)}
  src[theme]??=new PMTiles(S3+'tiles/'+rel+'/'+theme+'.pmtiles');for(let i=0;;i++)try{return(await src[theme].getZxy(z,x,y))?.data||null}catch(e){if(i>3)throw e;await wait(2000*2**i)}}
const SMALL=['leaf_type','height','material','fence_type','generator:source','generator:method','man_made','sport','artwork_type','memorial','shelter','direction']
async function place(p){const t0=Date.now(),k=Math.cos(p.lat*Math.PI/180),d=p.r/111.32,la0=p.lat-d,la1=p.lat+d,lo0=p.lon-d/k,lo1=p.lon+d/k,X0=Math.floor(tx(lo0)),X1=Math.floor(tx(lo1)),Y0=Math.floor(ty(la1)),Y1=Math.floor(ty(la0)),bb=[latOf(Y1+1),lonOf(X0),latOf(Y0),lonOf(X1+1)].map(v=>v.toFixed(5)).join(',')
  const el=await overpass(`[out:json][timeout:90][maxsize:900000000][bbox:${bb}];(way[highway][highway!~"^(proposed|construction|razed|abandoned|corridor|elevator|platform|rest_area|services)$"][footway!~"^(sidewalk|crossing|access_aisle)$"][indoor!=yes];way[railway~"^(rail|light_rail|tram|subway|narrow_gauge|funicular|monorail|platform)$"];node[highway~"^(crossing|traffic_signals)$"];);out body geom;`)
  const W=el.filter(e=>e.type==='way'),ST=W.map(street).filter(Boolean),PF=W.filter(w=>w.tags.railway==='platform'&&w.geometry?.length>1),near=new Map(),at=(q)=>[(tx(q.lon)),(ty(q.lat))]
  for(const s of ST)if(s.nd&&!/path|track/.test(s.c))s.nd.forEach((id,i)=>{if(!near.has(id))near.set(id,[s,i])})
  const X=[],TL=[];for(const e of el)if(e.type==='node'){const h=near.get(e.id);if(!h)continue;const[s,i]=h,a=s.g[Math.max(0,i-1)],b=s.g[Math.min(s.g.length-1,i+1)],[ax,ay]=at(a),[bx,by]=at(b),an=Math.round(Math.atan2(by-ay,bx-ax)*100)/100,[x,y]=at(e),t=e.tags,m=t['crossing:markings']||t.crossing||''
    if(t.highway==='traffic_signals'||m==='traffic_signals'||t['crossing:signals']==='yes')TL.push([x,y,an,s.w]);if(t.highway==='crossing'&&!/^(no|unmarked|informal)$/.test(m)||t.crossing==='traffic_signals')X.push([x,y,an,s.w])}
  const all=ST.map(s=>({...s,q:s.g.map(at)})),plat=PF.map(w=>({q:w.geometry.map(at),a:w.nodes[0]===w.nodes[w.nodes.length-1]}));let bytes=0,files=0,kinds={}
  for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const L=q=>({x:(q[0]-x)*4096,y:(q[1]-y)*4096}),IN=(a,b)=>Math.max(a.x,b.x)>-160&&Math.min(a.x,b.x)<4256&&Math.max(a.y,b.y)>-160&&Math.min(a.y,b.y)<4256,s=[]
    for(const o of all){let run=[];const put=()=>{if(run.length>1)s.push([SC.indexOf(o.c),Math.round(o.w*10),o.f,o.n,o.s,pack([run])[0]]);run=[]};for(let i=1;i<o.q.length;i++){const a=L(o.q[i-1]),b=L(o.q[i]);if(IN(a,b)){if(!run.length)run.push(a);run.push(b)}else put()}put()}
    const pt=l=>l.map(([a,b,c,w])=>[Math.round((a-x)*4096),Math.round((b-y)*4096),c,w]).filter(q=>q[0]>-40&&q[1]>-40&&q[0]<4136&&q[1]<4136),[B,A]=await Promise.all([overture('buildings',14,x,y),overture('base',13,x>>1,y>>1)])
    const b=B?readBuildings(B).map(f=>{const q={...f.p};delete q.ov;for(const k in q)if(q[k]===undefined||q[k]===0||q[k]===null||k==='shape')delete q[k];if(q.rc)q.rc=q.rc.map(Math.round);if(q.wc)q.wc=q.wc.map(Math.round);if(q.render_height)q.render_height=Math.round(q.render_height*10)/10;return[q,pack(f.g)]}):[]
    const i=(A?cut(readSmall(A).filter(f=>!/^(crossing|traffic_signals|platform)$/.test(f.c)),x,y):[]).map(f=>{const g={};for(const k of SMALL)if(f.s[k])g[k]=String(f.s[k]).slice(0,24);kinds[f.c]=(kinds[f.c]||0)+1;return[f.c,f.h,g,f.t,pack(f.g)]})
    for(const o of plat){const g=o.q.map(L);if(g.some(q=>q.x>0&&q.y>0&&q.x<4096&&q.y<4096))i.push(['platform',0,{},o.a?3:2,pack([g])])}for(const q of pt(TL))i.push(['traffic_signals',0,{a:q[2],w:q[3]},1,[[q[0],q[1]]]])
    const z=gzipSync(JSON.stringify({s,x:pt(X),i,b}),{level:9});fs.writeFileSync(`${OUT}/${x}_${y}.gz`,z);bytes+=z.length;files++;have.add(x+'/'+y)}
  log(`${p.name}: ${files} squares, ${(bytes/1024).toFixed(0)} KB, ${ST.length} streets and rails, ${X.length} crossings, ${TL.length} lights, trees ${kinds.tree||0}, ${((Date.now()-t0)/1000)|0} s`);done.push([p.name,p.lat,p.lon,p.r,files,bytes])}
fs.mkdirSync(OUT,{recursive:true});let have=new Set(),done=[],old={};try{old=JSON.parse(fs.readFileSync(OUT+'/index.json'))}catch(e){}if(only.length){(old.tiles||[]).forEach(t=>have.add(t))}
const list=cfg.places.map(a=>({name:a[0],lat:a[1],lon:a[2],r:a[3]})).filter(p=>!only.length||only.includes(p.name)),save=()=>{const keep=only.length?(old.places||[]).filter(q=>!done.some(d=>d[0]===q[0])):[];fs.writeFileSync(OUT+'/index.json',JSON.stringify({v:Date.now(),from:'OpenStreetMap contributors (ODbL), Overture Maps '+rel,places:[...keep,...done],tiles:[...have].sort()}))}
// stop in time and save: what is left comes in the next run
const T0=Date.now(),MAX=(+E.MINUTES||280)*6e4,late=()=>Date.now()-T0>MAX
// every 25 places or 40 minutes the files go to the repository, so a run that breaks loses little
let sentN=0,sentT=Date.now();function send(last){if(!E.PUSH||done.length===sentN||!last&&done.length-sentN<25&&Date.now()-sentT<24e5)return;try{const sh=c=>execSync(c,{stdio:'pipe'}).toString();sh('git add '+OUT);sh('git commit -m "Collected map data: '+done.length+' places"');for(let i=0;;i++)try{sh('git pull --rebase --autostash origin main && git push origin HEAD:main');break}catch(e){if(i>4)throw e;execSync('sleep 10')}sentN=done.length;log('== saved',sentN,'places')}catch(e){log('== not saved yet:',String(e.stderr||e.message).slice(0,300))}sentT=Date.now()}
// a place that is already there with the same size is not asked again, unless it is named by hand
const there=new Set(asked.length||!only.length?[]:(old.places||[]).map(q=>q[0]+q[3]));let todo=list.filter(p=>!there.has(p.name+p.r)),bad=[];log(list.length,'places,',todo.length,'to do')
for(let round=1;round<4&&todo.length;round++){if(round>1)log('-- round',round,':',todo.length,'left');const again=[];for(const p of todo){if(late()){again.push(p);continue}try{await place(p);save();send()}catch(e){again.push(p);log('!! '+p.name+': '+e.message)}await wait(E.WAIT?0:2500)}todo=again;if(late())break}
bad=todo.map(p=>p.name);send(1)
// files that belong to no place any more
for(const f of fs.readdirSync(OUT))if(f.endsWith('.gz')&&!have.has(f.slice(0,-3).replace('_','/')))if(!bad.length)fs.unlinkSync(OUT+'/'+f)
log('done',done.length,'places',have.size,'squares',(done.reduce((s,d)=>s+d[5],0)/1048576).toFixed(1)+' MB',bad.length?'missing: '+bad.join(', '):'');if(!done.length&&bad.length)process.exit(1)
