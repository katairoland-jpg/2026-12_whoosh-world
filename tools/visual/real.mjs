// Real places: the built game flies and drives there on open map data (tiles.mjs). A plain driver follows the middle of its road.
import {PNG} from 'pngjs'
import pixelmatch from 'pixelmatch'
import {openTiles} from './tiles.mjs'
const host='https://visual.invalid'

// at: latitude, longitude, heading. metres: how far, the routes end before the next junction. via: points to pass. line: the middle of the road as the map has it, for places with many roads side by side. kmh: speed. tunnel, bridge: what the road has to be on the way
const DRIVES={
 TN02:[{name:'mont-blanc',at:[45.90104,6.86070,45],line:[[45.90104,6.86070],[45.90110,6.86085],[45.90117,6.86102],[45.90120,6.86116],[45.90122,6.86128],[45.90120,6.86156],[45.90117,6.86183],[45.90112,6.86211],[45.90100,6.86252],[45.90086,6.86287],[45.90071,6.86313],[45.90044,6.86349]],kmh:25,metres:220,tunnel:true}],
 TN03:[{name:'yerba-buena',at:[37.80670,-122.36871,42],up:70,line:[[37.80670,-122.36871],[37.80806,-122.36726],[37.80812,-122.36719],[37.80893,-122.36634],[37.81014,-122.36504],[37.81046,-122.36469],[37.81107,-122.36403],[37.81131,-122.36378],[37.81194,-122.36313],[37.81220,-122.36284],[37.81249,-122.36250],[37.81276,-122.36216]],kmh:60,metres:820,tunnel:true,bridge:true},
  {"name":"yerba-west","at":[37.8106443,-122.3645425,222],"up":70,"line":[[37.8106443,-122.3645425],[37.8101569,-122.3650736],[37.8095466,-122.3657227],[37.8089872,-122.3663235],[37.8080802,-122.3672891],[37.8070588,-122.3683834],[37.8060585,-122.3694563]],"kmh":60,"metres":535,"tunnel":true,"bridge":true}],
 TN04:[{name:'buda-castle',at:[47.49700,19.03360,60],via:[[47.49732,19.03510],[47.49775,19.0373],[47.49818,19.03956]],goal:[47.4984,19.0406],kmh:40,metres:235,tunnel:true},
  {name:'ij-amsterdam',at:[52.37330,4.91200,10],via:[[52.37365,4.91240],[52.37539,4.91220],[52.3800,4.9119],[52.38378,4.91087]],goal:[52.3850,4.9106],kmh:60,metres:880,tunnel:true}],
 RD02:[{name:'budapest-day',at:[47.5056,19.0639,45],goal:[47.5138,19.0760],kmh:40,metres:450},
  {name:'budapest-rainy-night',at:[47.5056,19.0639,45],goal:[47.5138,19.0760],kmh:40,metres:250,time:'night',weather:'rain'}],
 RD03:[{name:'country-road',at:[47.0611,17.97558,90],goal:[47.06234,17.9896],kmh:60,metres:800}],
}
const FLIGHTS={
 FL01:{from:[47.4992,19.0830],to:[47.4986,19.0468],high:75,pitch:-.16,stops:4,again:true},
 FL02:{from:[46.9555,17.9010],to:[46.9440,17.8790],high:22,pitch:-.05,stops:4,time:'evening'},
 FL04:{from:[47.0540,17.9640],to:[47.0610,17.9770],high:45,pitch:-.3,stops:3,again:true},
}
export const PLACES=[...Object.keys(DRIVES),...Object.keys(FLIGHTS),'RC01']

let source
// trouble(kind, zoom): true while a square of the map must not arrive
async function open({p,row,fail},trouble=()=>false){
 source??=openTiles()
 const tiles=await source
 row.data=tiles.stats
 await p.context().route(host+'/fixtures/**',async r=>{
  const [, ,kind,z,x,y]=new URL(r.request().url()).pathname.split('/')
  if(kind==='index')return r.fulfill({json:{tiles:[host+'/fixtures/t/{z}/{x}/{y}']}})
  if(trouble(kind,+z)){row.refused=(row.refused||0)+1;return r.abort().catch(()=>{})}
  const b=await tiles.get(kind,+z,+x,+y)
  return (b===null?r.abort():b.length?r.fulfill({body:b,contentType:kind==='e'?'image/png':'application/octet-stream'}):r.fulfill({status:404})).catch(()=>{})
 })
 // the game only warns when a square of the map can't be built: a fault in its own code must not hide there
 p.on('console',m=>{if(m.text().startsWith('PORTAL '))console.log(m.text())})
 const faults=new Set()
 p.on('console',m=>{const t=m.text().slice(0,160);if(/(Reference|Type|Range|Syntax)Error(?!: Failed to fetch)/.test(t)&&!faults.has(t)&&faults.size<5){faults.add(t);fail('A map square failed to build: '+t)}})
 const u=k=>`${host}/fixtures/${k}/{z}/{x}/{y}`
 const q=new URLSearchParams({manual:'',unlocked:'',nosat:'',q:'low',lang:'en',tilejson:host+'/fixtures/index',elev:u('e'),fine:u('m'),ov:u('b'),ba:u('a')})
 await p.goto(host+'/ergye/?'+q)
 await p.waitForFunction(()=>window.W)
 // the map credits come and go by the clock, in compared pictures they would count as a change
 await p.addStyleTag({content:'#credit{visibility:hidden}'})
 await p.evaluate(()=>{
  W.setMode('fly');W.setRealm('world')
  window.clock=performance.now();window.paint=W.ren.render
  // dry: the game goes on, only nothing is painted
  window.tick=(n,dry=true)=>{W.ren.render=dry?()=>{}:window.paint;for(let i=0;i<n;i++)W.frame(window.clock+=1000/30,1/30);W.ren.render=window.paint}
  window.pending=()=>W.want+W.det1+W.jobs+W.inbox.length+W.dinbox.length
 })
}
// waits until the map around the player has arrived
const trace=(...a)=>process.env.TRACE&&console.log(new Date().toISOString().slice(11,19),...a)
async function settle(p,row,seconds=90){
 const until=Date.now()+seconds*1000
 let quiet=0
 while(Date.now()<until){
  const left=await p.evaluate(()=>{window.tick(3);return window.pending()})
  trace('waiting for',left)
  quiet=left?0:quiet+1
  if(quiet>7)return true
  await p.waitForTimeout(60)
 }
 row.unsettled=(row.unsettled||0)+1
 return false
}
const picture=async(p,capture,name)=>{trace('picture',name);await p.evaluate(()=>window.tick(1,false));return capture(name)}
const sky=(p,time='noon',weather='clear')=>p.evaluate(([time,weather])=>Object.assign(W.SKY,{time,weather,now:weather,season:'summer'}),[time,weather])
// a picture of one colour is no picture of a place
function flat(img){let n=0,s=0,q=0;for(let i=0;i<img.data.length;i+=64){const v=img.data[i]+img.data[i+1]+img.data[i+2];n++;s+=v;q+=v*v}return Math.sqrt(q/n-(s/n)**2)<12}
const difference=(a,b)=>+(pixelmatch(a.data,b.data,new PNG({width:a.width,height:a.height}).data,a.width,a.height,{threshold:.2})/(a.width*a.height)).toFixed(4)

async function drive(x,o){
 const {p,row,capture,fail}=x
 const say=t=>fail(o.name+': '+t)
 await sky(p,o.time,o.weather)
 await p.evaluate(([at,up])=>{W.setPlace(at[0],at[1],60,at[2]);window.tick(2);W.setPlace(at[0],at[1],W.S.gnd+up,at[2])},[o.at,o.up||12])
 await settle(p,row)
 await p.evaluate(([at,up])=>{W.setPlace(at[0],at[1],W.S.gnd+up,at[2]);window.tick(4);W.DR.start()},[o.at,o.up||12])
 for(let i=0;i<300&&!await p.evaluate(()=>{window.tick(3);return W.DR.on});i++)await p.waitForTimeout(60)
 if(!await p.evaluate(()=>W.DR.on))throw Error(o.name+': the car did not start')
 await p.evaluate(()=>{W.DR.blend=1})
 await p.evaluate(({goal,via=[],line,kmh})=>{
  const way=line?line.slice(1):[...via,goal],S=W.S,D=W.DR,R=6371000,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],log=[]
  const axes=()=>{const a=S.lat,o=S.lon;return[[-Math.sin(o),0,-Math.cos(o)],[-Math.sin(a)*Math.cos(o),Math.cos(a),Math.sin(a)*Math.sin(o)]]}
  const to=g=>[(g[1]*Math.PI/180-S.lon)*Math.cos(S.lat)*R,(g[0]*Math.PI/180-S.lat)*R]
  const [e,n]=axes(),[x,y]=to(way[0])
  if(dot(S.f,e)*x+dot(S.f,n)*y<0){S.f=S.f.map(v=>-v);D.F=D.hf=S.f}
  // the game moves the car itself, only the hands on the wheel are ours
  let metres=0,hands={thr:0,steer:0,key:1,fast:0,hand:0}
  const step=window.carStep??=D.step
  D.step=dt=>step(dt,hands)
  window.driveOn=steps=>{
   for(let i=0;i<steps;i++){
    const [e,n]=axes(),[dx,dy]=to(way[0]),r=D.road,now=Math.atan2(dot(D.F,e),dot(D.F,n))
    if(way.length>1&&Math.hypot(dx,dy)<14)way.shift()
    const middle=()=>{const s=r.dx*Math.sin(now)+r.dy*Math.cos(now)<0?-1:1;return Math.atan2(r.dx*s*9+r.x,r.dy*s*9+r.y)}
    let want=Math.atan2(dx,dy),best
    if(line){
     // aim for a point on the line, a little ahead of the closest one
     const l=line.map(to);best=[1e9]
     for(let i=1;i<l.length;i++){const ax=l[i-1][0],ay=l[i-1][1],bx=l[i][0]-ax,by=l[i][1]-ay,t=Math.max(0,Math.min(1,-(ax*bx+ay*by)/(bx*bx+by*by))),d=Math.hypot(ax+bx*t,ay+by*t);if(d<best[0])best=[d,i,t]}
     let [,i,t]=best,ahead=10,len=q=>Math.hypot(l[q][0]-l[q-1][0],l[q][1]-l[q-1][1])
     while(i<l.length-1&&ahead>len(i)*(1-t)){ahead-=len(i)*(1-t);i++;t=0}
     t=Math.min(1,t+ahead/len(i))
     want=Math.atan2(l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t)
    }else if(r&&r.q<4)want=middle()
    const turn=Math.atan2(Math.sin(want-now),Math.cos(want-now))
    hands={thr:D.v*3.6<kmh?1:0,steer:Math.max(-1,Math.min(1,turn*3)),key:1,fast:0,hand:0}
    window.tick(1)
    metres+=Math.abs(D.v)/30
    log.push({m:metres,alt:S.alt,v:D.v,deck:D.road?D.road.deck:-1,q:D.road?D.road.q:99,z:D.road?D.road.z:null,air:!!D.air,dmg:D.dmg,...(line?{off:+best[0].toFixed(2),mid:D.road?+Math.hypot(D.road.x,D.road.y).toFixed(2):null,half:D.road?.h}:{})})
   }
   const l=log.at(-1)
   return{...l,left:Math.hypot(...to(way[0])),last:way.length===1}
  }
  window.driveLog=log
 },o)
 let deck,shots=0,next=0,stuck=0,l
 for(let i=0;i<700;i++){
  const before=l?.m||0
  l=await p.evaluate(()=>window.driveOn(6))
  if(i%10===0)trace(Math.round(l.m)+' m')
  await p.waitForTimeout(15)
  // pictures where the road changes, and every so often between
  if((l.deck!==deck||l.m>=next)&&shots<14){
   deck=l.deck;next=l.m+o.metres/5
   await p.evaluate(s=>{if(W.DR.inside!==s){W.DR.sit(s);W.DR.blend=1}},shots%2===1)
   await p.evaluate(()=>window.tick(1))
   const img=await picture(p,capture,`${o.name}-${String(shots++).padStart(2,'0')}-${Math.round(l.m)}m`)
   if(flat(img))say('empty picture at '+Math.round(l.m)+' m')
  }
  stuck=l.m-before<.05&&i>20?stuck+1:0
  if(stuck>15||l.m>=o.metres||l.last&&l.left<15)break
 }
 const log=await p.evaluate(()=>window.driveLog),seen=new Set(log.map(q=>q.deck))
 let jump=0,jumpAt=0,flips=0,held=0
 for(let i=1;i<log.length;i++){
  const a=log[i-1],b=log[i],d=b.m-a.m
  const h=Math.abs(b.alt-a.alt)-d*.35
  if(h>jump){jump=h;jumpAt=b.m}
  if(a.deck===b.deck)held++;else{if(held<8&&i>20)flips++;held=0}
 }
 const on=log.filter(q=>q.z!==null&&q.q<0&&!q.air)
 const wheels=Math.max(0,...on.map(q=>Math.abs(q.alt-q.z)))
 const wide=log.filter(q=>q.m>30).reduce((m,q)=>Math.max(m,q.q),-99)
 const sum={name:o.name,metres:Math.round(l.m),of:o.metres,decks:[...seen],damage:+l.dmg.toFixed(3),hits:log.filter((q,i)=>i&&q.dmg>log[i-1].dmg).slice(0,5).map(q=>Math.round(q.m)),jump:+jump.toFixed(2),jumpAt:Math.round(jumpAt),flips,wheels:+wheels.toFixed(2),offRoad:+wide.toFixed(2),inAir:log.filter(q=>q.air).length}
 console.log('DRIVE',JSON.stringify(sum))
 for(const [i,q] of log.entries())if(i&& (q.deck!==log[i-1].deck||Math.abs(q.alt-log[i-1].alt)>.4))console.log('STEP',JSON.stringify([log[i-1],q]))
 ;(row.drives??=[]).push(sum)
 if(stuck>15)say('the car got stuck after '+sum.metres+' m')
 if(l.dmg>0)say(`the car was damaged at ${sum.hits.join(', ')} m`)
 if(jump>.4)say(`the road jumps ${sum.jump} m at ${sum.jumpAt} m`)
 if(flips>2)say(`the road changes between levels ${flips} times`)
 if(wheels>.6)say(`the car stands ${sum.wheels} m off its road`)
 if(wide>1)say(`the car left the road by ${sum.offRoad} m`)
 if(o.tunnel&&!seen.has(3))say('no tunnel on the way')
 if(o.bridge&&!seen.has(1))say('no bridge on the way')
 if(process.env.TRACE)for(const q of log)if(Math.round(q.m*2)%20===0||Math.abs(q.m-(sum.hits[0]||-99))<2)console.log(JSON.stringify(q))
 await p.evaluate(()=>{W.DR.leave(1);window.tick(2)})
}

async function flight(x,o){
 const {p,row,capture,fail}=x
 const bearing=Math.atan2((o.to[1]-o.from[1])*Math.cos(o.from[0]*Math.PI/180),o.to[0]-o.from[0])*180/Math.PI
 await sky(p,o.time)
 row.stops=[]
 let first
 const stop=async (i,name)=>{
  const t=i/(o.stops-1),at=o.from.map((v,k)=>v+(o.to[k]-v)*t)
  const put=()=>p.evaluate(([at,high,b,pitch])=>{W.setPlace(at[0],at[1],W.S.gnd+high,b);window.tick(1);W.setPlace(at[0],at[1],W.S.gnd+high,b);W.S.pitch=pitch;W.S.v=[0,0,0];W.S.speed=0},[at,o.high,bearing,o.pitch])
  await put()
  if(!await settle(p,row))fail(name+': the map did not arrive in time')
  await put()
  await p.evaluate(()=>window.tick(30))
  await put()
  const img=await picture(p,capture,name)
  const s=await p.evaluate(()=>({above:Math.round(W.S.alt-W.S.gnd),ready:[...W.det.values()].filter(d=>d.st===2).length,pieces:W.pieces}))
  row.stops.push({name,...s})
  if(!s.ready)fail(name+': no houses and roads around')
  if(s.above<o.high*.5)fail(name+': the ground came too close, '+s.above+' m')
  if(flat(img))fail(name+': empty picture')
  return img
 }
 for(let i=0;i<o.stops;i++){const img=await stop(i,'stop-'+(i+1));if(!i)first=img}
 if(o.again){
  // the same place a second time has to look the same. Birds, clouds and water move a little
  const img=await stop(0,'again-1')
  row.changed=difference(first,img)
  if(row.changed>.08)fail(`the first stop looks different on the way back, ${(row.changed*100).toFixed(1)}% of the picture`)
 }
}
// The map breaks off for a while, and comes back: the place has to look as if nothing had happened
async function recovery(x){
 const {p,row,capture,fail}=x,place=[47.0575,17.9706,60,45]
 let broken=true
 await open(x,(kind,z)=>broken&&(kind==='b'||z>12))
 const put=turn=>p.evaluate(([la,lo,high,b])=>{W.setPlace(la,lo,W.S.gnd+high,b);window.tick(1);W.setPlace(la,lo,W.S.gnd+high,b);W.S.pitch=-.25;W.S.v=[0,0,0];W.S.speed=0},[...place.slice(0,3),place[3]+turn])
 const look=async name=>{await put(0);await p.evaluate(()=>window.tick(30));await put(0);return picture(p,capture,name)}
 await sky(p);await put(0)
 for(let i=0;i<50;i++){if(i===25)await put(180);await p.evaluate(()=>window.tick(3));await p.waitForTimeout(100)}
 const poor=await look('broken')
 if(!row.refused)throw Error('Nothing was held back')
 if(flat(poor))fail('empty picture while the map is missing')
 broken=false
 // the game asks again after some seconds
 const until=Date.now()+90000
 let back=false
 while(!back&&Date.now()<until){await settle(p,row,20);back=await p.evaluate(()=>{const d=[...W.det.values()];return d.length>0&&d.every(q=>q.st===2)})}
 if(!back)fail('houses and roads did not come back')
 await settle(p,row)
 const again=await look('recovered')
 await p.goto('about:blank');await p.context().unroute(host+'/fixtures/**');await open(x)
 await sky(p);await put(0);await settle(p,row)
 const clean=await look('undisturbed')
 row.changed=difference(again,clean)
 row.missing=difference(poor,clean)
 if(row.missing<.05)throw Error('The broken map looked the same, so this test proves nothing')
 if(row.changed>.08)fail(`after the break the place looks different, ${(row.changed*100).toFixed(1)}% of the picture`)
}
export async function real(id,x){
 if(id==='RC01')await recovery(x);else await open(x)
 x.row.scope='The real game on open map data, software rendering. The live map servers and the speed are not tested.'
 if(DRIVES[id])for(const o of DRIVES[id])await drive(x,o)
 else if(FLIGHTS[id])await flight(x,FLIGHTS[id])
 // a finding made on a map with holes says nothing about the game
 if(x.row.data.failed&&x.row.failures.length)throw Error(x.row.data.failed+' squares could not be read from the map source')
 x.row.data={...x.row.data}
}
