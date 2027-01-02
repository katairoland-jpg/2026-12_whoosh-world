import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import {MAT,tagColour} from './shapes.js'
// Reads Overture Maps tiles. The game uses it live, the collector (tools/collect.mjs) uses it to make small files
const tile=b=>new VectorTile(new PbfReader(new Uint8Array(b)))
export function readBuildings(b){const t=tile(b),out=[],par={},L=n=>{const l=t.layers[n],o=[];if(l)for(let i=0;i<l.length;i++)o.push(l.feature(i));return[o,l?4096/l.extent:1]}
  const[P,ps]=L('building_part'),[Bu,bs]=L('building');const add=(f,s,part)=>{const q=f.properties;if(q.is_underground||f.type!==3||q.level<0)return;const g=f.loadGeometry();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const r of g)for(const p of r){p.x*=s;p.y*=s;if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y}
    out.push({p:{ov:1,part,render_height:q.height||(q.num_floors?q.num_floors*3.15+(q.roof_height||1):0),render_min_height:q.min_height||(q.min_floor?q.min_floor*3.15:0),floors:q.num_floors,rs:q.roof_shape||(!part&&/^(church|chapel|cathedral|barn|farm|house|detached)$/.test(q.class||'')&&!q.is_underground&&/^(church|chapel|cathedral)$/.test(q.class)?'gabled':undefined),rhh:q.roof_height,rd:q.roof_direction,ro:q.roof_orientation,rc:tagColour(q.roof_color)||MAT[q.roof_material],rm:q.roof_material,wc:tagColour(q.facade_color)||MAT[q.facade_material],wm:q.facade_material,cls:q.class||par[q.building_id],shape:q.roof_shape,sub:q.subtype},t:3,g,x0,y0,x1,y1})}
  for(const f of Bu)if(f.properties.has_parts)par[f.properties.id]=f.properties.class
  // the parts replace the outline only where they really stand on most of it: counted on a grid of points, so parts that overlap count once and a courtyard not at all. Parts without a height take the one of their building
  const own={},pa={},inside=(g,x,y)=>{let c=false;for(const r of g)for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i].y>y!==r[j].y>y&&x<(r[j].x-r[i].x)*(y-r[i].y)/(r[j].y-r[i].y)+r[i].x)c=!c;return c};for(const f of Bu)if(f.properties.has_parts)own[f.properties.id]=f.properties.height||(f.properties.num_floors||0)*3.15
  for(const f of P){const q=f.properties;if(!(q.height||q.num_floors))q.height=Math.min(own[q.building_id]||9,16);if(!((q.min_height||0)>4||q.min_floor>1)&&!q.is_underground)(pa[q.building_id]??=[]).push(f);add(f,ps,1)}
  const covered=(f,l)=>{const k=bs/ps,g=f.loadGeometry(),G=l.map(e=>[e.loadGeometry(),e.bbox()]),[x0,y0,x1,y1]=f.bbox();let n=0,c=0;for(let j=0;j<16;j++)for(let i=0;i<16;i++){const x=x0+(x1-x0)*(i+.5)/16,y=y0+(y1-y0)*(j+.5)/16;if(!inside(g,x,y))continue;n++;const X=x*k,Y=y*k;if(G.some(([e,q])=>X>=q[0]&&X<=q[2]&&Y>=q[1]&&Y<=q[3]&&inside(e,X,Y)))c++}return n?c/n:1}
  for(const f of Bu){const q=f.properties;if(q.has_parts&&pa[q.id]){if(covered(f,pa[q.id])>.45)continue;q.height=Math.min(q.height||12,16)}add(f,bs,0)}
  return out}
// Houses the live map has and Overture lost, mostly outlines drawn only as building:part with no building around them (the 12 floors of the university in Veszprem).
// The live map puts all houses of one height into one shape, so it is taken apart first. have: what Overture gave, map: the houses of the live map, mk: metres in one unit
// Only with a height of two floors or more: the live map does not say what lies under the ground, and underground garages come without a height or with one floor
export function missed(have,map,mk){const out=[],G=new Map(),K=v=>v>>8,cells=(f,fn)=>{for(let v=K(f.y0);v<=K(f.y1);v++)for(let u=K(f.x0);u<=K(f.x1);u++)fn(u+','+v)},inside=(g,x,y)=>{let c=false;for(const r of g)for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i].y>y!==r[j].y>y&&x<(r[j].x-r[i].x)*(y-r[i].y)/(r[j].y-r[i].y)+r[i].x)c=!c;return c}
  for(const f of have)cells(f,k=>{const l=G.get(k);l?l.push(f):G.set(k,[f])})
  for(const f of map){const p=f.p,h=p.render_height;if(f.t!==3||p.hide_3d||!(h>=6)||p.render_min_height>4)continue;const polys=[];let sg=0
    for(const r of f.g){if(r.length<4)continue;let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j].x-r[i].x)*(r[i].y+r[j].y);if(!sg)sg=Math.sign(s)||1;s*sg>0||!polys.length?polys.push([r]):polys[polys.length-1].push(r)}
    for(const g of polys){const b=withBox({ov:1,render_height:h,wc:tagColour(p.colour)},3,g),w=b.x1-b.x0,d=b.y1-b.y0;if(w*d*mk*mk<40||b.x1<0||b.y1<0||b.x0>4096||b.y0>4096)continue
      const near=new Set();cells(b,k=>{for(const q of G.get(k)||[])if(q.x0<b.x1&&q.x1>b.x0&&q.y0<b.y1&&q.y1>b.y0)near.add(q)})
      let n=0,c=0;for(let j=0;j<8;j++)for(let i=0;i<8;i++){const x=b.x0+w*(i+.5)/8,y=b.y0+d*(j+.5)/8;if(!inside(g,x,y))continue;n++;for(const q of near)if(inside(q.g,x,y)){c++;break}}
      if(n&&c<n*.3&&n/64*w*d*mk*mk>=40)out.push(b)}}
  return out}
const KEEP=/^(crossing|traffic_signals|platform|artwork|memorial|statue|monument|fountain|flagpole|bollard|bus_stop|ferris_wheel|tree|tree_row|fence|wall|city_wall|retaining_wall|hedge|power_tower|power_pole|power_line|minor_line|generator|water_tower|mobile_phone_tower|communication_tower|observation|observation_tower|cooling|cooling_tower|chimney|silo|storage_tank|street_lamp|bench|waste_basket|fire_hydrant|post_box|pitch)$/
export function readSmall(b){const t=tile(b),out=[];for(const n of['infrastructure','land','land_use']){const l=t.layers[n];if(l)for(let i=0;i<l.length;i++){const f=l.feature(i),q=f.properties;if(!KEEP.test(q.class)||q.level<0)continue;let g={};try{g=JSON.parse(q.source_tags||'{}')}catch(e){}const s=8192/l.extent;out.push({c:q.class,h:+q.height||0,s:g,t:f.type,g:f.loadGeometry().map(r=>r.map(p=>({x:p.x*s,y:p.y*s})))})}}return out}
// a zoom 13 list cut to one zoom 14 tile
export const cut=(l,x,y)=>{const ox=(x&1)*4096,oy=(y&1)*4096;return l.map(f=>({...f,g:f.g.map(r=>r.map(p=>({x:p.x-ox,y:p.y-oy})))})).filter(f=>f.g.some(r=>r.some((p,i)=>IN(p)||i&&/_line$/.test(f.c)&&cross(r[i-1],p))))}
const IN=p=>p.x>-400&&p.y>-400&&p.x<4496&&p.y<4496,cross=(a,b)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/400);for(let i=1;i<n;i++)if(IN({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}))return 1}
/* the files of the collector: whole numbers, every point as a step from the one before */
export const pack=g=>g.map(r=>{let a=0,b=0;const o=[];for(const p of r){const x=Math.round(p.x),y=Math.round(p.y);o.push(x-a,y-b);a=x;b=y}return o})
export const unpack=g=>g.map(r=>{let a=0,b=0;const o=[];for(let i=0;i<r.length;i+=2)o.push({x:a+=r[i],y:b+=r[i+1]});return o})
export const withBox=(p,t,g)=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const r of g)for(const q of r){if(q.x<x0)x0=q.x;if(q.x>x1)x1=q.x;if(q.y<y0)y0=q.y;if(q.y>y1)y1=q.y}return{p,t,g,x0,y0,x1,y1}}
// widths in metres for streets the map gives no width for, the same ones the collector uses
export const WIDE={residential:5.6,living_street:4.6,unclassified:5.4,road:5,pedestrian:6,service:3.6,track:2.6,path:1.4,footway:1.9,steps:2.2,cycleway:2.2,bridleway:1.6,busway:6.5,raceway:10,minor:5.4},ONE={motorway:10.6,trunk:8,primary:6.8,secondary:6,tertiary:4.8},TWO={motorway:14,trunk:9,primary:8,secondary:7.2,tertiary:6.4}
export const SC=['path','track','service','minor','raceway','busway','tertiary','secondary','primary','trunk','motorway','transit','rail'],SURF=['','sett','unpaved','paving']
