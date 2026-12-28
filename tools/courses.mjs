// Finds the exact course of the rivers in src/learn-data.js on the world map and writes data/courses.json: name -> [lon, lat, ...] in 1/50 degree
import {RIVERS} from '../src/learn-data.js';import fs from 'fs'
const w=JSON.parse(fs.readFileSync('data/world.json')),D=Math.PI/180,km=(a,b)=>{const x=Math.sin((b[0]-a[0])*D/2)**2+Math.cos(a[0]*D)*Math.cos(b[0]*D)*Math.sin((b[1]-a[1])*D/2)**2;return 12742*Math.asin(Math.sqrt(x))}
const P=[],E=[],ends=[];for(const r of w.rivers){const o=P.length;for(let i=0;i<r.length;i+=2){P.push([r[i+1]/50,r[i]/50]);E.push([]);const k=P.length-1;if(k>o){const d=km(P[k],P[k-1]);E[k].push([k-1,d]);E[k-1].push([k,d])}}ends.push(o,P.length-1)}
for(const a of ends)for(let b=0;b<P.length;b++)if(b!==a&&Math.abs(P[a][0]-P[b][0])<.5&&Math.abs(P[a][1]-P[b][1])<1){const d=km(P[a],P[b]);if(d<40){E[a].push([b,d*3+1]);E[b].push([a,d*3+1])}}
const path=(a,b)=>{const g=new Map([[a,0]]),from=new Map(),open=new Set([a]),done=new Set();while(open.size){let q=-1,m=1e12;for(const k of open)if(g.get(k)<m){m=g.get(k);q=k}if(q===b)break;open.delete(q);done.add(q);if(m>4000)return null;for(const[n,d]of E[q])if(!done.has(n)&&m+d<(g.get(n)??1e12)){g.set(n,m+d);from.set(n,q);open.add(n)}}if(!g.has(b))return null;const o=[b];while(o[0]!==a)o.unshift(from.get(o[0]));return o}
const out={};for(const[n,,len,...p]of RIVERS){const at=p.map(q=>{let m=1e9,k=-1;P.forEach((s,i)=>{const d=km(q,s);if(d<m){m=d;k=i}});return m<70?k:-1}),line=[];let miss=0
  for(let i=1;i<p.length;i++){const s=at[i-1]>=0&&at[i]>=0?path(at[i-1],at[i]):null,ok=s&&s.slice(1).reduce((a,k,j)=>a+km(P[k],P[s[j]]),0)<km(p[i-1],p[i])*3+80;if(!ok)miss++;line.push(...ok?s.map(k=>P[k]):[p[i-1],p[i]])}
  const o=[];for(const[a,b]of line){const x=Math.round(b*50),y=Math.round(a*50);if(o.length<2||o[o.length-2]!==x||o[o.length-1]!==y)o.push(x,y)}
  let l=0;for(let i=2;i<o.length;i+=2)l+=km([o[i-1]/50,o[i-2]/50],[o[i+1]/50,o[i]/50]);out[n]=o;console.log(n,'points',o.length/2,'missing parts',miss,'length on the map',l|0,'real',len)}
fs.writeFileSync('data/courses.json',JSON.stringify(out));console.log(JSON.stringify(out).length)
