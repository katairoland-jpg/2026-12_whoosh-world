// Real map data for the audit, read from open data that anyone may use, and turned into the squares the game asks for:
// streets, houses and water from Overture (OpenStreetMap), heights from AWS Terrain Tiles and Mapterhorn. No key, nothing is stored in the repository.
import fs from 'node:fs'
import path from 'node:path'
import {PMTiles} from 'pmtiles'
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'

const BUCKET='https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/'
const HEIGHTS='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'
const FINE='https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn/planet.pmtiles'
const E=4096

/* ---------- writing a vector tile ---------- */
const int=n=>{const o=[];while(n>127){o.push(n%128|128);n=Math.floor(n/128)}o.push(n);return o}
const field=(key,bytes)=>[int(key*8+2),int(bytes.length),bytes].flat()
const number=(key,n)=>[...int(key*8),...int(n)]
const text=s=>[...Buffer.from(s)]
const zig=n=>(n<<1^n>>31)>>>0
function geometry(type,rings){
  const o=[];let x=0,y=0
  for(const ring of rings){
    const r=type===3?ring.slice(0,-1):ring
    if(r.length<2)continue
    o.push(...int(9),...int(zig(r[0].x-x)),...int(zig(r[0].y-y)));({x,y}=r[0])
    o.push(...int((r.length-1)*8+2))
    for(const p of r.slice(1)){o.push(...int(zig(p.x-x)),...int(zig(p.y-y)));({x,y}=p)}
    if(type===3)o.push(15)
  }
  return o
}
function layer(name,features){
  const keys=[],values=[],o=[number(15,2),field(1,text(name))]
  for(const [type,props,geom] of features){
    const tags=[]
    for(const k in props){
      if(!keys.includes(k))keys.push(k)
      if(!values.includes(props[k]))values.push(props[k])
      tags.push(...int(keys.indexOf(k)),...int(values.indexOf(props[k])))
    }
    o.push(field(2,[...field(2,tags),...number(3,type),...field(4,geometry(type,geom))]))
  }
  for(const k of keys)o.push(field(3,text(k)))
  for(const v of values)o.push(field(4,typeof v==='string'?field(1,text(v)):number(6,v<0?-2*v-1:2*v)))
  o.push(number(5,E))
  return Buffer.from(field(3,o.flat()))
}
const json=v=>{try{return JSON.parse(v||'[]')||[]}catch{return[]}}
const CLASS={residential:'minor',unclassified:'minor',living_street:'minor',footway:'path',steps:'path',pedestrian:'path',path:'path',cycleway:'path',unknown:'service'}

/* ---------- the source ---------- */
export async function openTiles(cache=process.env.TILE_CACHE){
  const list=await(await fetch(BUCKET+'?list-type=2&prefix=tiles/&delimiter=/')).text()
  const release=[...list.matchAll(/<Prefix>(tiles\/\d[^<]+)<\/Prefix>/g)].map(m=>m[1]).sort().at(-1)
  if(!release)throw Error('No map release found')
  const src=Object.fromEntries(['transportation','base','buildings'].map(k=>[k,new PMTiles(BUCKET+release+k+'.pmtiles')])),fine=new PMTiles(FINE)
  const once=(map,key,make)=>{if(!map.has(key))map.set(key,make());return map.get(key)}

  // every layer of one square, also from a coarser square when the source stops earlier
  async function read(kind,z,x,y){
    const s=Math.max(0,z-(kind==='base'?13:14)),f=2**s,t=await src[kind].getZxy(z-s,x>>s,y>>s),o={}
    if(!t)return o
    const ox=x%f*E,oy=y%f*E
    for(const [name,l] of Object.entries(new VectorTile(new PbfReader(new Uint8Array(t.data))).layers)){
      o[name]=[]
      for(let i=0;i<l.length;i++){
        const q=l.feature(i),g=q.loadGeometry().map(r=>r.map(p=>({x:Math.round(p.x*f-ox),y:Math.round(p.y*f-oy)})))
        const near=r=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of r){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.y);d=Math.max(d,p.y)}return a<E+64&&b>-64&&c<E+64&&d>-64}
        if(g.some(near))o[name].push([q.type,q.properties,g])
      }
    }
    return o
  }
  const roadSquares=new Map(),wholeRoads=new Map(),roads=(x,y)=>once(roadSquares,x+'/'+y,()=>read('transportation',14,x,y))

  // Bridges and tunnels are given as a part of the whole road, from 0 to 1, so the road is put together across the squares first
  const closest=(q,l)=>{let b=[1e9];for(let i=1;i<l.length;i++){const A=l[i-1],dx=l[i].x-A.x,dy=l[i].y-A.y,t=Math.max(0,Math.min(1,((q.x-A.x)*dx+(q.y-A.y)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(A.x+dx*t-q.x,A.y+dy*t-q.y);if(d<b[0])b=[d,i,t]}return b}
  const lengths=l=>{const s=[0];for(let i=1;i<l.length;i++)s.push(s[i-1]+Math.hypot(l[i].x-l[i-1].x,l[i].y-l[i-1].y));return s}
  const whole=(id,x0,y0)=>once(wholeRoads,id,async()=>{
    const seen=new Set(),todo=[[x0,y0]],parts=[]
    while(todo.length&&seen.size<120){
      const [a,b]=todo.pop(),k=a+'/'+b
      if(seen.has(k))continue
      seen.add(k)
      for(const [,p,g] of (await roads(a,b)).segment||[])if(p.id===id)for(const l of g){
        parts.push(l.map(q=>({x:q.x+a*E,y:q.y+b*E})))
        for(const q of l){if(q.x<=0)todo.push([a-1,b]);if(q.x>=E)todo.push([a+1,b]);if(q.y<=0)todo.push([a,b-1]);if(q.y>=E)todo.push([a,b+1])}
      }
    }
    let line=parts.shift()
    for(let grown=true;grown&&parts.length;){
      grown=false
      for(let k=0;k<parts.length&&!grown;k++){
        const l=parts[k],end=closest(line.at(-1),l),start=closest(line[0],l)
        if(end[0]<3){line=line.concat(l.slice(end[1]));grown=true}else if(start[0]<3){line=l.slice(0,start[1]).concat(line);grown=true}
        if(grown)parts.splice(k,1)
      }
    }
    const s=lengths(line)
    return{length:s.at(-1),at(l){const mid=l.length>>1,n=closest(l[mid],line);return s[n[1]-1]+(s[n[1]]-s[n[1]-1])*n[2]-lengths(l)[mid]}}
  })
  async function streets(z,x,y){
    const out=[]
    for(const [type,p,g] of (await read('transportation',z,x,y)).segment||[]){
      if(type!==2||p.subtype==='water')continue
      const base={class:p.subtype==='rail'?'rail':CLASS[p.class]||p.class}
      if(/"heading":"backward"/.test(p.access_restrictions||'')&&/"access_type":"denied"/.test(p.access_restrictions))base.oneway=1
      const flags=[...json(p.road_flags),...json(p.rail_flags)],levels=json(p.level_rules)
      const info=m=>{const q={...base},on=f=>!f.between||m>=f.between[0]&&m<=f.between[1],all=flags.filter(on).flatMap(f=>f.values),lv=levels.find(on)?.value
        if(all.includes('is_tunnel'))q.brunnel='tunnel';else if(all.includes('is_bridge'))q.brunnel='bridge'
        if(lv)q.layer=lv
        return q}
      const cuts=[...new Set([...flags,...levels].flatMap(q=>q.between||[]))].filter(v=>v>0&&v<1).sort((a,b)=>a-b)
      if(!cuts.length||z!==14){out.push([2,info(.5),g]);continue}
      const w=await whole(p.id,x,y)
      for(const l of g){
        if(l.length<2)continue
        const s=lengths(l),from0=w.at(l.map(q=>({x:q.x+x*E,y:q.y+y*E}))),ends=[...cuts.map(v=>v*w.length-from0).filter(v=>v>1&&v<s.at(-1)-1),s.at(-1)]
        let run=[l[0]],i=1,from=0
        for(const e of ends){
          while(i<l.length-1&&s[i]<e-.01)run.push(l[i++])
          const t=(e-s[i-1])/(s[i]-s[i-1]||1),q={x:Math.round(l[i-1].x+(l[i].x-l[i-1].x)*t),y:Math.round(l[i-1].y+(l[i].y-l[i-1].y)*t)}
          run.push(q);out.push([2,info((from0+(from+e)/2)/w.length),[run]]);run=[q];from=e
        }
      }
    }
    return out
  }
  async function map(z,x,y){
    const b=await read('base',z,x,y),o=[],put=(name,l)=>{if(l.length)o.push(layer(name,l))},area=(l,test,props)=>(l||[]).filter(f=>f[0]===3&&test(f[1])).map(f=>[3,props(f[1]),f[2]])
    put('landcover',[...area(b.land,p=>/beach|sand/.test(p.class||p.subtype),()=>({class:'sand',subclass:'beach'})),
      ...area(b.land,p=>/forest|wood/.test(p.class||p.subtype),()=>({class:'wood',subclass:'wood'})),
      ...area(b.land_use,p=>/park|garden|grass/.test(p.class),()=>({class:'grass',subclass:'park'}))])
    put('water',area(b.water,p=>p.class!=='swimming_pool',p=>({class:p.subtype==='ocean'?'ocean':'lake'})))
    if(z>=10)put('transportation',await streets(z,x,y))
    return Buffer.concat(o)
  }
  async function make(kind,z,x,y){
    if(kind==='t')return map(z,x,y)
    if('bam'.includes(kind)){const t=await({b:src.buildings,a:src.base,m:fine})[kind].getZxy(z,x,y);return Buffer.from(t?.data||[])}
    const r=await fetch(`${HEIGHTS}${z}/${x}/${y}.png`)
    if(r.status===403||r.status===404)return Buffer.alloc(0)
    if(!r.ok)throw Error('Heights answer '+r.status)
    return Buffer.from(await r.arrayBuffer())
  }
  const done=new Map(),stats={release,served:0,failed:0}
  if(cache)fs.mkdirSync(cache,{recursive:true})
  // kind: t streets and land, b houses, a other land, e heights, m fine heights
  return{stats,get:(kind,z,x,y)=>once(done,[kind,z,x,y].join('_'),async()=>{
    const file=cache&&path.join(cache,[release.replace(/\W/g,''),kind,z,x,y].join('_'))
    if(file&&fs.existsSync(file))return fs.readFileSync(file)
    for(let i=0;;i++)try{
      const b=await make(kind,z,x,y)
      stats.served++
      if(file)fs.writeFileSync(file,b)
      return b
    }catch(e){if(i===2){stats.failed++;stats.last=e.message.slice(0,160);return null}await new Promise(r=>setTimeout(r,500*(i+1)))}
  })}
}
