import fs from 'node:fs'
import {planTunnels,buildTunnels} from '../../src/tunnels.js'
import {planSpans} from '../../src/spans.js'

// Each unit in this fixture is half a metre. The reference axis is independent of the planner.
const mk=.5
const line=(kind,xy)=>({t:2,p:{class:'secondary',brunnel:kind,layer:kind==='bridge'?1:kind==='tunnel'?-1:0},
  g:[xy.map(([x,y])=>({x:x/mk,y:y/mk}))],...(kind==='bridge'?{L:400/mk}:{})})
const axis=(a,b,k)=>line(k,[[a,1000],[b,1000]])
export async function makeMesh(tunnel){
 const f=axis(800,1200,tunnel?'tunnel':'bridge')
 const roads=[axis(100,800),f,axis(1200,1900)]
 if(!tunnel)roads.push(line(undefined,[[1000,100],[1000,1900]]))
 const ground=x=>tunnel?Math.max(0,40-Math.abs(x*mk-1000)*.20):0
 const args={load:async(x,y)=>x||y?[]:roads,height:async()=>ground,mk,wide:()=>8,known:()=>true}
 const spans=await planSpans(args)
 const pos=[],rgb=[],idx=[]
 function V(x,y,h,nx,ny,nz,c){
  pos.push(x*mk-1000,h,y*mk-1000)
  rgb.push(...c.map(x=>x/255))
  return pos.length/3-1
 }
 const meta={}
 if(tunnel){
  const plan=await planTunnels({...args,bridges:async()=>spans,drive:()=>true})
  const t=plan.tubes.find(t=>t.own)
  if(!t)throw Error('Missing tunnel')
  const result=buildTunnels(plan,{V,tri:()=>idx,ground,mk,road:()=>[70,70,70]})
  meta.holes=result.holes.length/8
  meta.floor=t.z[Math.floor(t.z.length/2)]
  if(!meta.holes||!Number.isFinite(meta.floor))throw Error('Missing cuts or floor')
 }else{
  const top=spans.top(f,f.g[0])
  if(!top)throw Error('No bridge deck')
  const road=(x,z,h)=>V((x+1000)/mk,(z+1000)/mk,h,0,0,1,[95,105,125])
  const quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d)
  const heights=[]
  for(let x=-200;x<=200;x+=2){
    const y=top((1000+x)/mk,1000/mk,x+200)
    if(!Number.isFinite(y))throw Error('Nonfinite deck')
    heights.push(y)
    const a=road(x,-4,y),b=road(x,4,y)
    if(x>-200)quad(a-2,b-2,b,a)
  }
  quad(road(-4,-100,0),road(4,-100,0),road(4,100,0),road(-4,100,0))
  meta.clearance=heights[100]
  meta.maxStep=Math.max(...heights.slice(1).map((v,i)=>Math.abs(v-heights[i])))
  meta.floor=0
 }
 return {pos,rgb,idx,meta}
}
export async function scene(id,{p,row,capture,fail}){
 const tunnel=id==='TN01',mesh=await makeMesh(tunnel)
 row.geometry=mesh.meta
 row.scope='Isolated production geometry, diagnostic material. No terrain shader, game camera or driving physics.'
 if(!tunnel&&(mesh.meta.clearance<4.5||mesh.meta.maxStep>.5))fail('Deck clearance or abrupt height change')
 const bundle=fs.readFileSync('node_modules/three/build/three.module.js','utf8')
 // Only the two local ES modules are allowed in this isolated page.
 await p.route('https://geometry.invalid/**',r=>{
  const u=new URL(r.request().url())
  if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0">'})
  if(u.pathname==='/three.module.js')return r.fulfill({contentType:'text/javascript',body:bundle})
  if(u.pathname==='/three.core.js')return r.fulfill({contentType:'text/javascript',path:'node_modules/three/build/three.core.js'})
  return r.abort()
 })
 await p.goto('https://geometry.invalid/')
 await p.evaluate(async ({pos,rgb,idx})=>{
   const T=await import('/three.module.js'),scene=new T.Scene(),cam=new T.PerspectiveCamera(70,640/360,.05,1100)
   const ren=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
   ren.setSize(640,360);ren.setClearColor(0xff00ff)
   document.body.append(ren.domElement)
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   geo.setIndex(idx)
   const obj=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
   scene.add(obj)
   window.renderTest=({eye,target,hidden})=>{
    cam.position.set(...eye);cam.lookAt(...target);obj.visible=!hidden
    ren.render(scene,cam)
    return ren.domElement.toDataURL().split(',')[1]
   }
 },mesh)
 const frame=async (name,eye,target,hidden=false)=>{
  const data=await p.evaluate(pose=>window.renderTest(pose),{eye,target,hidden})
  const img=await capture(name,Buffer.from(data,'base64'))
  let n=0
  for(let y=72;y<288;y++)for(let x=128;x<512;x++){
   const k=(y*640+x)*4
   if(img.data[k]>250&&img.data[k+1]<5&&img.data[k+2]>250)n++
  }
  return n
 }
 if(tunnel){
  const y=mesh.meta.floor+1.6
  row.samples=[]
  for(const dir of [1,-1])for(const d of [-20,-5,-1,1,5,20,50]){
    const x=dir*(d-200)
    const n=await frame((dir>0?'east':'west')+'-'+d,[x,y,0],[x+dir*10,y,0])
    row.samples.push({dir,d,backgroundPixels:n})
  }
  for(const x of [-170,0,170])for(const side of [-1,1]){
    const n=await frame('wall-'+x+'-'+side,[x,y,0],[x,y,side*10])
    if(n>0)fail('Wall opening at '+x+' direction '+side+' pixels '+n)
  }
  const control=await frame('negative-control',[0,y,0],[0,y,10],true)
  if(control!==384*216)throw Error('Missing-wall control failed')
  row.control='Hidden mesh detected'
 }else{
  await frame('overview',[28,18,29],[0,2,0])
  const n=await frame('below',[0,1.6,0],[0,mesh.meta.clearance,.01])
  if(n>0)fail('Open deck underside')
 }
}
