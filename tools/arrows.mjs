// Lane arrows from OpenStreetMap (turn:lanes) for the collected places: docs/arrows, one small file for each zoom 14 square.
// Runs on GitHub ("Collect lane arrows") and only when somebody starts it. A place that is there already is not asked again
import fs from'fs';import{gzipSync,gunzipSync}from'zlib';import{overpass,street,wait,log}from'./osm.mjs'
const E=process.env,OUT=E.OUT||'docs/arrows',P=JSON.parse(fs.readFileSync(E.WORLD||'docs/world/index.json')).places,T0=Date.now(),MAX=(+E.MINUTES||200)*6e4
// where people drive on the left
const LEFT=new Set('London|Dublin|Edinburgh|Cape Town|Nairobi|Delhi|Agra|Mumbai|Bangkok|Singapore|Hong Kong|Tokyo|Kyoto|Sydney|Oxford|Cambridge|Bath|York|Liverpool|Zanzibar|Jaipur|Varanasi|Amritsar|Borobudur|Osaka|Himeji|Nara|Hiroshima|Melbourne|Queenstown|Kuala Lumpur|Auckland|Kathmandu|Valletta'.split('|'))
const N=16384,tx=lo=>(lo+180)/360*N,ty=la=>{const r=la*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*N}
fs.mkdirSync(OUT,{recursive:true});let ix={places:[],tiles:[]};try{ix=JSON.parse(fs.readFileSync(OUT+'/index.json'))}catch(e){}
const have=new Set(ix.tiles),done=new Set(ix.places),CODE={left:1,slight_left:1,sharp_left:1,through:2,right:4,slight_right:4,sharp_right:4,reverse:8}
const lanes=v=>v.split('|').map(l=>l.split(';').reduce((c,t)=>c|(CODE[t.trim()]||0),0))
export function arrows(ways,left){const out=[],starts=new Map();for(const w of ways)for(const end of[0,1]){const id=w.nodes[end?w.nodes.length-1:0];starts.set(id,[...(starts.get(id)||[]),[w,end]])}
  for(const w of ways){const t=w.tags,s=street(w);if(!s||!w.geometry||s.f&1)continue;const one=s.f&2,rev=t.oneway==='-1',jobs=[];if(one)jobs.push([t['turn:lanes']||t['turn:lanes:forward']||t['turn:lanes:backward'],rev]);else jobs.push([t['turn:lanes:forward'],false],[t['turn:lanes:backward'],true])
    for(const[v,back]of jobs){if(!v)continue;const L=lanes(v);if(!L.some(Boolean)||L.length>9)continue;const n=L.length,all=one?n:Math.max(n+1,parseInt(t.lanes)||0,lanes(t['turn:lanes:forward']||'').length+lanes(t['turn:lanes:backward']||'').length),wd=s.w*1.1,lw=wd/all;if(lw<1.7)continue
      const pts=(back?[...w.geometry].reverse():w.geometry).map(q=>[tx(q.lon),ty(q.lat)]),mk=40075016.7*Math.cos(w.geometry[0].lat*Math.PI/180)/N
      // the same arrows go on in the next piece of the street: then this end is no junction
      const id=w.nodes[back?0:w.nodes.length-1],on=(starts.get(id)||[]).some(([o,e])=>o!==w&&[o.tags['turn:lanes'],o.tags['turn:lanes:forward'],o.tags['turn:lanes:backward']].includes(v))
      let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])*mk
      const spot=d=>{for(let i=pts.length-1,r=d;i>0;i--){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])*mk;if(r<=l&&l>0){const f=1-r/l;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(b[0]-a[0])*mk/l,(b[1]-a[1])*mk/l]}r-=l}return null}
      for(const d of on?[Math.min(30,len/2)]:len<22?[len/2]:len<44?[13]:[13,38]){if(d<7)continue;const q=spot(d);if(!q)continue;const[x,y,dx,dy]=q;L.forEach((c,i)=>{if(!c)return;const u=one?-wd/2+(i+.5)*lw:left?-wd/2+(i+.5)*lw:wd/2-(n-i-.5)*lw;out.push([x-dy*u/mk,y+dx*u/mk,Math.atan2(dy,dx),c])})}}}
  return out}
if(process.argv[1]?.endsWith('arrows.mjs')){const save=()=>fs.writeFileSync(OUT+'/index.json',JSON.stringify({v:Date.now(),from:'OpenStreetMap contributors (ODbL)',places:[...done],tiles:[...have].sort()}))
  let todo=P.filter(p=>!done.has(p[0])),total=0;log(P.length,'places,',todo.length,'to do');for(let round=1;round<4&&todo.length&&Date.now()-T0<MAX;round++){const again=[];for(const p of todo){if(Date.now()-T0>MAX){again.push(p);continue}const[name,lat,lon,r]=p,k=Math.cos(lat*Math.PI/180),d=r/111.32,bb=[lat-d,lon-d/k,lat+d,lon+d/k].map(v=>v.toFixed(5)).join(',')
      try{const el=await overpass(`[out:json][timeout:90][bbox:${bb}];(way[highway]["turn:lanes"];way[highway]["turn:lanes:forward"];way[highway]["turn:lanes:backward"];);out body geom;`),A=arrows(el.filter(e=>e.type==='way'),LEFT.has(name)),by=new Map();for(const[x,y,an,c]of A){const id=(x|0)+'/'+(y|0);if(!by.has(id))by.set(id,[]);by.get(id).push([Math.round((x-(x|0))*40960)/10,Math.round((y-(y|0))*40960)/10,Math.round(an*1000)/1000,c])}
        for(const[id,l]of by){const f=OUT+'/'+id.replace('/','_')+'.gz',m=new Map((have.has(id)&&fs.existsSync(f)?JSON.parse(gunzipSync(fs.readFileSync(f))):[]).concat(l).map(a=>[Math.round(a[0]/3)+','+Math.round(a[1]/3),a]));fs.writeFileSync(f,gzipSync(JSON.stringify([...m.values()]),{level:9}));have.add(id)}
        done.add(name);total+=A.length;log(name+':',el.length,'streets,',A.length,'arrows'+(LEFT.has(name)?', left':''));save()}catch(e){again.push(p);log('!! '+name+': '+e.message)}await wait(E.WAIT?0:1500)}todo=again}
  save();log('done',done.size,'places',have.size,'squares',total,'new arrows',todo.length?'missing: '+todo.map(p=>p[0]).join(', '):'')}
