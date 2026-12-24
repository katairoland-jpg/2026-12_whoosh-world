// Turns Natural Earth (public domain) into one small file used for the far-away globe and the minimap.
import fs from 'fs'; import * as topo from 'topojson-client'
const J=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)))
const q=r=>{const o=[];let px,py;for(const [x,y] of r){const a=Math.round(x*50),b=Math.round(y*50);if(a!==px||b!==py)o.push(a,b);px=a;py=b}return o}
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]
const lines=g=>g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[]
const L=J('../node_modules/world-atlas/land-50m.json'),C=J('../node_modules/world-atlas/countries-50m.json')
const land=[];for(const f of topo.feature(L,L.objects.land).features)for(const p of polys(f.geometry))for(const r of p){const a=q(r);if(a.length>8)land.push(a)}
const lakes=[];for(const f of J('lakes.json').features)if(f.properties.scalerank<=3)for(const p of polys(f.geometry)){const a=q(p[0]);if(a.length>10)lakes.push(a)}
const rivers=[];for(const f of J('rivers_lake_centerlines.json').features)if(f.properties.scalerank<=5)for(const l of lines(f.geometry)){const a=q(l);if(a.length>6)rivers.push(a)}
const ice=[];for(const f of J('glaciated_areas.json').features)for(const p of polys(f.geometry)){const a=q(p[0]);if(a.length>40)ice.push(a)}
const borders=lines(topo.mesh(C,C.objects.countries,(a,b)=>a!==b)).map(q).filter(a=>a.length>4)
const cities=J('populated_places_simple.json').features.map(f=>{const p=f.properties;return[p.name,+p.latitude.toFixed(3),+p.longitude.toFixed(3),p.scalerank,p.adm0name]}).sort((a,b)=>a[3]-b[3])
fs.writeFileSync(new URL('world.json',import.meta.url),JSON.stringify({land,lakes,rivers,ice,borders,cities}))
console.log(land.length,lakes.length,rivers.length,ice.length,borders.length,cities.length,fs.statSync(new URL('world.json',import.meta.url)).size)
// country outlines (coarse, finer around Hungary) so each rink knows its country
{const f=new URL('world.json',import.meta.url),w=JSON.parse(fs.readFileSync(f)),A=J('../node_modules/world-atlas/countries-110m.json'),B=C,fine=new Set(['Hungary','Austria','Slovakia','Slovenia','Croatia','Serbia','Romania','Ukraine','Czechia','Germany','Switzerland','Italy','Poland','Liechtenstein','Monaco','Andorra','San Marino','Luxembourg','Singapore','Hong Kong','Bahrain','Denmark','Estonia','Latvia','Lithuania','Finland','Sweden','Norway'])
const a=topo.feature(A,A.objects.countries).features,b=topo.feature(B,B.objects.countries).features,has=new Set(a.map(x=>x.properties.name))
w.countries=[...a.filter(x=>!fine.has(x.properties.name)),...b.filter(x=>fine.has(x.properties.name)||!has.has(x.properties.name)&&polys(x.geometry).length<4)].map(x=>[x.properties.name,polys(x.geometry).map(p=>q(p[0])).filter(r=>r.length>7)])
fs.writeFileSync(f,JSON.stringify(w));console.log('countries',w.countries.length,fs.statSync(f).size)}
