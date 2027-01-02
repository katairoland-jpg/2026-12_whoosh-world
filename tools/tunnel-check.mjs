// Checks the plan of the tunnels (src/tunnels.js) without map servers: node tools/tunnel-check.mjs
// Made-up roads in made-up land: through a hill, under a flat street, under water, straight off a bridge, twin tubes, a fork, a way through a house.
// Asks: do all squares find the same heights, is there land above, is nothing too steep, does the road outside meet the entrance
import {planTunnels,HIGH} from '../src/tunnels.js';import {planSpans} from '../src/spans.js';import {gate} from '../src/gates.js'
const mk=.35,U=4096,W={motorway:11,secondary:8,minor:6,service:4},wide=f=>W[f.p.class]||3,M=v=>v/mk,bad=[]
const ok=(c,t)=>{console.log(c?'ok  ':'BAD ',t);if(!c)bad.push(t)}
// ways: [class, kind, layer, [x, y in metres...]]. The world is a plane, square 0,0 starts at 0,0
function world(ways,H){const S=U*mk,load=(ox,oy)=>async(a,b)=>{const X=(ox+a)*U,Y=(oy+b)*U,o=[];for(const[c,kind,layer,pts]of ways){const g=[];let cur=null;for(let i=1;i<pts.length;i++){const p=pts[i-1].map(M),q=pts[i].map(M),dx=q[0]-p[0],dy=q[1]-p[1];let t0=0,t1=1;for(const[d,e]of[[-dx,p[0]-X+64],[dx,X+U+64-p[0]],[-dy,p[1]-Y+64],[dy,Y+U+64-p[1]]]){if(!d){if(e<0)t1=-1}else if(d<0)t0=Math.max(t0,e/d);else t1=Math.min(t1,e/d)}
        if(t1<=t0){cur=null;continue}const P=t=>({x:Math.round(p[0]+dx*t-X),y:Math.round(p[1]+dy*t-Y)});if(!cur||t0>0){cur=[P(t0)];g.push(cur)}cur.push(P(t1));if(t1<1)cur=null}
      if(!g.length)continue;const f={t:2,g,p:{class:c,brunnel:kind||undefined,layer}};if(kind==='bridge')f.L=g.reduce((s,r)=>{for(let i=1;i<r.length;i++)s+=Math.hypot(r[i].x-r[i-1].x,r[i].y-r[i-1].y);return s},0);o.push(f)}return o}
  const height=(ox,oy)=>async()=>(x,y)=>H((ox*U+x)*mk,(oy*U+y)*mk),spans=(x,y)=>planSpans({load:load(x,y),height:height(x,y),mk,wide,known:()=>true})
  return{S,plan:(x,y)=>planTunnels({load:load(x,y),height:height(x,y),bridges:(a,b)=>spans(x+a,y+b),mk,wide,drive:f=>!!W[f.p.class]}),H}}
const steep=l=>{let m=0;for(let i=1;i<l.z.length;i++){const d=l.s[i]-l.s[i-1];if(d>2)m=Math.max(m,Math.abs(l.z[i]-l.z[i-1])/d)}return m}
async function look(name,ways,H,{squares=[[0,0],[1,0]],clear=25,max=.16,tubes=1}={}){const w=world(ways,H),P=[];for(const[x,y]of squares)P.push([x,y,await w.plan(x,y)]);const own=P.flatMap(([x,y,p])=>p.tubes.filter(l=>l.own).map(l=>[x,y,l]))
  ok(own.length>=tubes,`${name}: ${own.length} pieces of tunnel`);if(!own.length)return P
  // the same piece of road, seen from two squares
  let d=0,n=0;for(const[x,y,p]of P)for(const[X,Y,q]of P)if(x!==X||y!==Y)for(const l of p.tubes)for(const o of q.tubes)l.g.forEach((a,i)=>o.g.forEach((b,j)=>{if(l.f.p.class===o.f.p.class&&Math.hypot((x-X)*U+a.x-b.x,(y-Y)*U+a.y-b.y)<1.01&&l.layer===o.layer){n++;d=Math.max(d,Math.abs(l.z[i]-o.z[j]))}}));if(n)ok(d<.15,`${name}: squares agree, ${d.toFixed(3)} m apart at ${n} points`)
  let m=1e9,s=0;for(const[x,y,l]of own){s=Math.max(s,steep(l));const e=P[0][2].ends;l.g.forEach((q,i)=>{const X=x*U+q.x-squares[0][0]*U,Y=y*U+q.y-squares[0][1]*U,far=Math.min(...e.map(p=>{const g=p.xy;return Math.hypot(g[0]-X,g[1]-Y)*mk}));if(far>clear)m=Math.min(m,H((x*U+q.x)*mk,(y*U+q.y)*mk)-l.z[i])})}
  ok(m>HIGH+.8,`${name}: ${m.toFixed(1)} m of land above the roadway, ${clear} m behind the entrance`);ok(s<max,`${name}: steepest ${(s*100).toFixed(1)} %`)
  // the road outside goes on at the height of the entrance
  let gap=0,c=0;for(const[,,p]of P)for(const l of p.tubes)for(const e of[0,1])if(l.port[e]){const a=l.g[e?l.g.length-1:0],z=l.z[e?l.g.length-1:0];for(const o of p.cuts)o.g.forEach((b,i)=>{if(Math.hypot(a.x-b.x,a.y-b.y)<.6){c++;gap=Math.max(gap,Math.abs(o.z[i]-z))}})}ok(gap<.05,`${name}: ${c} roads meet an entrance, ${gap.toFixed(3)} m off`)
  let cs=0,cn=0;for(const[x,y,p]of P)for(const l of p.cuts){cs=Math.max(cs,steep(l));cn=Math.max(cn,steep({s:l.s,z:l.g.map(q=>H((x*U+q.x)*mk,(y*U+q.y)*mk))}))}ok(cs<Math.max(max,cn),`${name}: steepest cutting ${(cs*100).toFixed(1)} %, the land there ${(cn*100).toFixed(1)} %`);return P}
const T='tunnel',flat=()=>100,hill=(x,y)=>100+90*Math.exp(-((x-1400)**2+(y-700)**2)/260**2)
await look('hill',[['secondary','',0,[[100,700],[1100,700]]],['secondary',T,-1,[[1100,700],[1400,730],[1750,700]]],['secondary','',0,[[1750,700],[2700,700]]]],hill)
await look('flat street',[['secondary','',0,[[300,700],[1400,700]]],['secondary',T,-1,[[1400,700],[1445,700]]],['secondary','',0,[[1445,700],[2500,700]]],['motorway','',0,[[1422,0],[1422,1400]]],['minor','',0,[[1370,700],[1370,1300]]]],flat,{clear:12})
await look('under the sea',[['motorway','',0,[[0,700],[700,700]]],['motorway',T,-1,[[700,700],[2600,710]]],['motorway','',0,[[2600,710],[3300,700]]]],x=>x<800?(800-x)*.05:x>2500?(x-2500)*.05:0,{squares:[[0,0],[1,0],[2,0]]})
await look('straight off a bridge',[['motorway','',0,[[0,700],[500,700]]],['motorway','bridge',1,[[500,700],[1200,700]]],['motorway',T,-1,[[1200,700],[1600,700]]],['motorway','bridge',1,[[1600,700],[2300,700]]],['motorway','',0,[[2300,700],[2800,700]]]],x=>x<480||x>2320?60:x>1150&&x<1650?60+70*Math.sin(Math.PI*(x-1150)/500):0,{clear:45})
await look('twin tubes',[0,11].flatMap(d=>[['motorway','',0,[[100,700+d],[1100,700+d]]],['motorway',T,-1,[[1100,700+d],[1750,700+d]]],['motorway','',0,[[1750,700+d],[2700,700+d]]]]),(x,y)=>hill(x,y)+(y-700)*.2)
await look('fork',[['secondary','',0,[[100,700],[1100,700]]],['secondary',T,-1,[[1100,700],[1400,700]]],['secondary',T,-1,[[1400,700],[1750,620]]],['secondary',T,-1,[[1400,700],[1750,800]]],['secondary','',0,[[1750,620],[2700,620]]],['secondary','',0,[[1750,800],[2700,800]]]],hill)
await look('long one',[['motorway','',0,[[-9000,700],[-8000,700]]],['motorway',T,-1,[[-8000,700],[9000,720]]],['motorway','',0,[[9000,720],[9900,720]]]],x=>Math.abs(x-500)<8500?200+1500*Math.cos((x-500)/8500*Math.PI/2):200,{squares:[[-3,0],[0,0],[1,0],[6,0]]})
{const P=await world([['service',T,undefined,[[700,700],[720,700]]],['service','',0,[[600,700],[700,700]]]],flat).plan(0,0);ok(!P.any,'a way through a house is no tunnel')}
{const a=async(c,x)=>(await world([[c,T,undefined,[[700,700],[x,700]]],[c,'',0,[[600,700],[700,700]]],[c,'',0,[[x,700],[900,700]]]],flat).plan(0,0)).any;ok(!await a('motorway',720)&&await a('motorway',760),'a main road goes through a house on the ground, but a longer piece is a tunnel')}
{const box=(x0,y0,x1,y1)=>[[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1},{x:x0,y:y0}]],f={p:{render_height:20},t:3,g:box(0,0,40,40),x0:0,y0:0,x1:40,y1:40},tube=(z,tun)=>[0,1,2,3].map(i=>({q:[{x:i*10,y:26},{x:i*10,y:14},{x:i*10+10,y:14},{x:i*10+10,y:26}],b:z-.5,t:z,car:true,tun})),on=(r,z)=>r.some(q=>q.x0<20&&q.x1>20&&q.y0<20&&q.y1>20&&100+(q.p.render_min_height||0)-(q.p.render_min_height?0:1.5)<z+6&&100+q.p.render_height>z)
  for(const[z,tun,t]of[[100,6.5,'on the ground'],[97,8.5,'in a shallow tube'],[92.5,8.5,'just under the cellar']]){const r=gate(f,tube(z,tun),{mk:1,gh:()=>100});ok(r&&!on(r,z)&&r.some(q=>q.p.render_height>=19),'a house over the road '+t+' is open and still stands')}
  ok(!gate(f,tube(80,8.5),{mk:1,gh:()=>100}),'a house high above a tunnel stays as it is')}
// A rounded map can leave a small gap at a bridge. Keep the matched line, not
// the first geometry of a multipart feature or the ground above the entrance.
for(const gap of [0,1,6,12]){
  const line=(x,X,y)=>[{x,y},{x:X,y}]
  const left=line(100,500,500),other=line(100,500,505),right=line(900,1100,500)
  const bridge={t:2,p:{class:'motorway',brunnel:'bridge'},L:1000,g:[other,left,right]}
  const tunnel={t:2,p:{class:'motorway',brunnel:T,layer:-1},g:[line(500+gap,900,500)]}
  const plan=await planTunnels({mk:.5,wide,drive:()=>true,load:async(x,y)=>x||y?[]:[bridge,tunnel],
    height:async()=>()=>55,bridges:async()=>({top:(f,g)=>()=>g===other?49:42})})
  const [tube]=plan.tubes
  ok(tube.port.every(Boolean)&&tube.z[0]===42&&tube.z.at(-1)===42,'bridge height across a '+gap*.5+' m map gap')
}
// A short motorway approach under a steep hill. The entrance cannot simply
// follow the terrain, which rises much faster than a car can climb.
{
  const road=(kind,x,X,z)=>({t:2,p:{class:'motorway',brunnel:kind,layer:kind===T?-2:1},g:[[{x,y:500},{x:X,y:500}]],L:X-x,z})
  const ways=[road('bridge',100,500,40),road('',500,750),road(T,750,1100),road('',1100,1300),road('bridge',1300,1500,70)]
  const ground=x=>x<=500?40:x<=750?40+Math.sqrt((x-500)/250)*45:x<1100?110:70+25*(1300-x)/200
  const p=await planTunnels({mk:.5,wide,drive:()=>true,load:async(x,y)=>x||y?[]:ways,
    height:async()=>ground,bridges:async()=>({any:true,top:f=>()=>f.z,lift:()=>0})})
  const [tube]=p.tubes
  const outside=ways.filter(f=>!f.p.brunnel).map(f=>f.g[0].map(q=>ground(q.x)-p.sink(f,q.x,q.y)))
  const slope=Math.max(...[tube,...p.cuts].map(steep))
  ok(slope<.16,'bridge approaches and tunnel stay below 16% grade, measured '+(100*slope).toFixed(2)+'%')
  ok(Math.abs(outside[0][1]-tube.z[0])<.01&&Math.abs(outside[1][0]-tube.z.at(-1))<.01&&outside[0][0]===40&&outside[1][1]===70,'cuttings meet both decks and tunnel ends')
}
if(bad.length){console.log('\n'+bad.length+' faults');process.exit(1)}
