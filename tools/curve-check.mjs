// Do corners become curves, and do the squares still meet? node tools/curve-check.mjs
import {curveRoads,OFF,OFFJ} from '../src/curve.js'
const mk=.4,road=(c,...g)=>({t:2,p:{class:c},g:[g.map(([x,y])=>({x,y}))]}),bad=[],ok=(c,t)=>{console.log(c?'ok  ':'BAD ',t);if(!c)bad.push(t)}
const turns=g=>g.slice(1,-1).map((q,i)=>{const a=g[i],b=g[i+2],d=Math.atan2(b.y-q.y,b.x-q.x)-Math.atan2(q.y-a.y,q.x-a.x);return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))*57.3}),sharp=g=>Math.max(0,...turns(g))
const off=(g,x,y)=>Math.min(...g.slice(1).map((b,i)=>{const a=g[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(a.x+dx*t-x,a.y+dy*t-y)*mk}))
const run=(...f)=>curveRoads(f,mk).map(f=>f.g[0]),at=(g,q)=>g.some(p=>p.x===q.x&&p.y===q.y),last=g=>g[g.length-1]
{const g=run(road('track',[500,500],[800,500],[1100,680]))[0];ok(sharp(g)<12,'a bend of 31 degrees is round, sharpest step '+sharp(g).toFixed(1));ok(off(g,800,500)<=OFF+.01,'it leaves the corner by '+off(g,800,500).toFixed(2)+' m');ok(g[0].x===500&&last(g).x===1100&&g[1].y===500,'its ends stay')}
{const g=run(road('minor',[500,500],[800,500],[1100,500]))[0];ok(g.length===3,'a straight road gets no new points')}
{const g=run(road('minor',[500,500],[800,500],[800,800]))[0];ok(sharp(g)<16,'a right angle is round, sharpest step '+sharp(g).toFixed(1))}
{const[a,b]=run(road('minor',[500,500],[800,500]),road('service',[1100,680],[800,500])),j=last(a);ok(last(b)===j&&sharp([...a,...[...b].reverse().slice(1)])<12,'a road cut in two by the map bends as one')}
{const[a,b]=run(road('minor',[500,500],[800,500],[1000,700]),road('minor',[800,500],[800,200]));ok(at(a,b[0])&&off(a,800,500)<=OFFJ+.01,'a side street stays joined')}
{const[a,b]=run(road('primary',[500,500],[800,500],[1100,500]),road('path',[800,300],[800,500],[900,700]));ok(at(a,b.find(q=>q.x===800&&q.y===500)||{})&&a.length===3,'a path does not move the road it crosses')}
{const r=road('minor',[3800,300],[4080,420],[4300,300]),l=road('minor',[-296,300],[-16,420],[204,300]),y=(g,X)=>{for(let i=1;i<g.length;i++)if(g[i-1].x<=X&&g[i].x>X){const a=g[i-1],b=g[i];return a.y+(b.y-a.y)*(X-a.x)/(b.x-a.x)}};const d=Math.abs(y(run(r)[0],4096)-y(run(l)[0],0))*mk;ok(d<.01,'two squares meet at their edge, gap '+d.toFixed(3)+' m')}
{const f=run(road('minor',[500,500],[800,500],[1100,680]),road('rail',[760,400],[766,500],[772,501],[778,503],[784,505],[820,600])),k=f.map(g=>new Set(g.map(q=>Math.round(q.x)+','+Math.round(q.y))));ok(![...k[0]].some(q=>k[1].has(q)),'two lines that never met get no common point')}
{const o=curveRoads(undefined,mk);ok(Array.isArray(o)&&!o.length,'a square without roads (sea, desert) gets an empty list')}
console.log(bad.length?bad.length+' BAD':'all ok');process.exit(bad.length?1:0)
