// Are roads level from side to side on a hillside? node tools/level-check.mjs
import {levelRoads} from '../src/level.js'
const mk=.4,road=(c,w,pts,brunnel)=>({t:2,p:{class:c,w,brunnel},g:[pts.map(([x,y])=>({x,y}))]}),RANK={service:1,minor:2,primary:5}
const H=(x,y)=>100+x*mk*.3+y*mk*.05,set=(fs,f=H)=>levelRoads(fs,f,mk,{half:f=>f.p.w/2,rank:f=>RANK[f.p.class],tall:1.35})(f) // 30 % across the roads, 5 % along them
const bad=[],ok=(c,t)=>{console.log(c?'ok  ':'BAD ',t);if(!c)bad.push(t)},near=(a,b,e=.05)=>Math.abs(a-b)<=e
const street=road('minor',6,[[1000,0],[1000,1000],[1000,3000]]),side=road('minor',6,[[1000,1000],[1400,1000]]),h=set([street,side])
const across=(h,y,x=1000,w=4.5)=>Math.max(...[-w,-w/2,w/2,w].map(m=>Math.abs(h(x+m/mk,y)-h(x,y))))
ok(across(h,400)<.01,'a street is level from edge to edge');ok(near(h(1000,400),H(1000,400)),'its middle keeps the height of the land')
ok(near(h(1000,2000)-h(1000,1900),H(1000,2000)-H(1000,1900)),'it still climbs along its length')
ok(near(h(1000+30/mk,400),H(1000+30/mk,400)),'30 m away the land is untouched')
ok(across(h,1000)<.05&&across(h,990)<.05,'a side street does not tilt the street it joins')
let step=0;for(let m=0;m<60;m+=.5)step=Math.max(step,Math.abs(h(1000+(m+.5)/mk,1000)-h(1000+m/mk,1000)));ok(step<.5,'the side street has no step, steepest half metre '+step.toFixed(2)+' m')
const big=set([road('primary',8,[[1000,0],[1000,3000]]),road('minor',6,[[600,1000],[1400,1000]])]);ok(across(big,1000,1000,5)<.01,'a small road that crosses joins the large one')
// two squares side by side see the same road, each cut off 64 units outside its own edge
const g=x=>H(x,500)+Math.sin(x/90),a=set([road('minor',6,[[3000,480],[4160,520]])],(x,y)=>g(x)+y*.1),b=set([road('minor',6,[[-64,515.586],[900,548.828]])],(x,y)=>g(x+4096)+y*.1);let gap=0;for(let y=440;y<600;y+=4)gap=Math.max(gap,Math.abs(a(4096,y)-b(0,y)));ok(gap<.1,'the edges of two squares meet, gap '+gap.toFixed(3)+' m')
const dip=(x,y)=>100-5*Math.exp(-(((x-1000)*mk/4)**2)),br=set([road('minor',6,[[500,500],[975,500]]),road('minor',6,[[975,500],[1025,500]],'bridge'),road('minor',6,[[1025,500],[1500,500]])],dip);ok(br(1000,500)<97,'a stream under a bridge is not filled up')
console.log(bad.length?bad.length+' BAD':'all ok');process.exit(bad.length?1:0)
