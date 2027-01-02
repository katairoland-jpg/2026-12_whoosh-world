import {PNG} from 'pngjs'
// A single synthetic z14 tile with an eastbound road through a hill.
const X=8920,Y=5750,N=16384
const lat=Math.atan(Math.sinh(Math.PI*(1-2*(Y+.5)/N)))*180/Math.PI
const width=40030173*Math.cos(lat*Math.PI/180)/N
const lon=m=>((X+.5+m/width)/N)*360-180
function int(v){const a=[];while(v>=128){a.push(128+v%128);v=Math.floor(v/128)}return [...a,v]}
const field=(key,a)=>[key*8+2,...int(a.length),...a]
const str=(key,v)=>field(key,[...Buffer.from(v)])
function road(a,b,tunnel=false){
 const x=m=>Math.round((.5+m/width)*4096)
 return field(2,[...field(2,tunnel?[0,0,1,1,2,2]:[0,0]),24,2,...field(4,[9,...int(2*x(a)),...int(4096),10,...int(2*(x(b)-x(a))),0])])
}
const tile=Buffer.from(field(3,[...str(1,'transportation'),...road(-600,-120),...road(-120,120,true),...road(120,600),
 ...str(3,'class'),...str(3,'brunnel'),...str(3,'layer'),...field(4,str(1,'secondary')),...field(4,str(1,'tunnel')),...field(4,[48,1]),40,...int(4096),120,2]))
function dem(z,x){
 const img=new PNG({width:256,height:256})
 for(let i=0;i<256;i++){
  const m=((x+(i+.5)/256)*N/2**z-X-.5)*width
  const h=32768+Math.round(100+Math.max(0,30-Math.abs(m)*.25))
  for(let j=0;j<256;j++)img.data.set([h>>8,h&255,0,255],(j*256+i)*4)
 }
 return PNG.sync.write(img)
}
export async function replay({p,capture,row,fail}){
 const host='https://visual.invalid'
 let hits=0
 const cache=new Map()
 await p.context().route(host+'/fixtures/**',r=>{
   const [, ,kind,z,x,y]=new URL(r.request().url()).pathname.split('/')
   if(kind==='index')return r.fulfill({json:{tiles:[host+'/fixtures/v/{z}/{x}/{y}']}})
   if(kind==='e'){
    const k=z+'/'+x
    if(!cache.has(k))cache.set(k,dem(+z,+x))
    return r.fulfill({contentType:'image/png',body:cache.get(k)})
   }
   if(+z===14&&+x===X&&+y===Y){hits++;return r.fulfill({body:tile})}
   return r.fulfill({status:204})
 })
 const q=new URLSearchParams({manual:'',unlocked:'',nosat:'',q:'low',lang:'en',tilejson:host+'/fixtures/index',elev:host+'/fixtures/e/{z}/{x}/{y}'})
 await p.goto(host+'/ergye/?'+q)
 await p.waitForFunction(()=>window.W)
 await p.evaluate(([lat,lon,m])=>{
  W.setMode('fly');W.setPlace(lat,lon,165,90)
  Object.assign(W.SKY,{time:'noon',weather:'clear',now:'clear',season:'summer'})
  window.clock=performance.now();window.renderScene=W.ren.render;W.ren.render=()=>{}
 },[lat,lon(-150)])
 const tick=()=>p.evaluate(()=>{
  for(let i=0;i<5;i++)W.frame(window.clock+=1000/60,1/60)
  return [W.jobs,W.want,W.det1,W.pieces,W.S.gnd,!!W.DR.roadAt(W.S.lat,W.S.lon,undefined,60)]
 })
 row.trace=[]
 for(let i=0;i<45;i++){
  const t=await tick()
  row.trace.push(t)
  if(process.env.TRACE)console.log(i,hits,t)
  if(i>=6&&t[5]&&t[3])break
  await p.waitForTimeout(70)
 }
 row.tileHits=hits
 await p.evaluate(()=>{W.ren.render=window.renderScene; W.S.pitch=-0.48; W.frame(window.clock+=1000/60,1/60)});await capture('approach')
 if(!hits||!row.trace.at(-1)[5])throw Error('Synthetic road unavailable')
 const samples=[]
 for(const m of [-150,-125,-115,0,115,125,150]){
   const state=await p.evaluate(([lat,lon,m])=>{
    W.setPlace(lat,lon,145,90)
    const r=W.DR.roadAt(W.S.lat,W.S.lon,undefined,60,Math.abs(m)<120?1:0)
    if(!r)return null
    return Object.fromEntries(Object.entries(r).filter(([k,v])=>typeof v==='number'))
   },[lat,lon(m),m])
   samples.push({m,state})
 }
 row.samples=samples
 if(samples.some(s=>!s.state||s.state.d>0.5||Math.abs(s.m)<120&&s.state.deck!==3))fail("Road continuity or deck mismatch")
}
