import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {PNG} from 'pngjs'
import pixelmatch from 'pixelmatch'
import {PLACES,real} from './real.mjs'
import {learn} from './learn.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=process.env.OUT||'visual-results', base=process.env.BASELINE
const selected=(process.env.CASES||(['schedule','workflow_dispatch'].includes(process.env.GITHUB_EVENT_NAME)?['UI01,UI02,UI03,TN01,RD01,WORLD',...PLACES].join(','):'UI01,UI02,TN01,RD01,TN03,TN02,TN04')).split(',')
const inventory=JSON.parse(fs.readFileSync('review/visual/scenarios.json')).scenarios
const html=fs.readFileSync('docs/index.html')
if(base&&path.resolve(out)===path.resolve(base))throw Error('Use separate output and reference directories')
const report={scope:'Pilot only. Scenario coverage is partial. See review/visual/README.md.',sha:process.env.GITHUB_SHA||'local',htmlSHA256:createHash('sha256').update(html).digest('hex'),
  baseline:base?'requested':'capture only',results:[],planned:inventory.map(x=>x.id).filter(id=>!selected.includes(id))}
fs.mkdirSync(out,{recursive:true})
const origin='https://visual.invalid'
function save(){
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2))
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const rows=report.results.map(r=>'<section><h2>'+esc(r.id)+' · '+r.status+'</h2><pre>'+esc(JSON.stringify({...r,frames:undefined},null,2))+'</pre><div>'+
    r.frames.map(f=>'<figure><figcaption>'+esc(f.file)+' '+esc(f.changed??'')+'</figcaption><a href="'+f.file+'"><img src="'+f.file+'"></a>'+
    (f.diff?'<p>Reference and difference</p><img src="'+f.before+'"><img src="'+f.diff+'">':'')+'</figure>').join('')+'</div></section>').join('')
  fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><meta charset=utf-8><title>Ergye visual audit</title><style>body{background:#101820;color:#eee;font:16px system-ui;margin:4%}section{border-top:1px solid #678;padding:1em 0}div{display:flex;overflow:auto;gap:12px}figure{margin:0}img{max-width:640px;max-height:430px}pre{white-space:pre-wrap}h2{color:#71dfcd}</style><h1>Ergye visual audit · pilot</h1><p>Partial coverage. Pass applies only to implemented assertions.</p><p>'+esc(report.sha)+' · '+esc(report.baseline)+' · Pending '+esc(report.planned.join(', '))+'</p>'+rows)
}
async function run(browser,id,width,height,fn){
 const row={id,width,height,status:'incomplete',errors:0,failures:[],frames:[]}
 report.results.push(row)
 // a case that takes too long is given up, the others still run
 let expire
 const late=new Promise((_,no)=>{expire=no})
 const deadline=setTimeout(()=>expire(Error('Case watchdog expired')),id==='TN03'?1200000:id==='WORLD'?360000:PLACES.includes(id)?600000:180000)
 const touch=width<1000
 const cx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,serviceWorkers:'block',timezoneId:'UTC'})
 const fail=x=>row.failures.push(x),began=Date.now()
 let payload
 try{
  await cx.route('**/*',async r=>{
    const q=r.request(),u=new URL(q.url())
    if(u.origin===origin&&u.pathname==='/ergye/')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'})
    if(u.origin===origin&&/^\/ergye\/fonts\/[\w.-]+\.woff2$/.test(u.pathname)&&fs.existsSync('docs'+u.pathname.slice(6)))return r.fulfill({path:'docs'+u.pathname.slice(6)})
    if(u.pathname.endsWith('/whoosh_feedback')){
      if(q.method()==='POST')payload=q.postDataJSON()
      return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}})
    }
    if(q.method()==='POST')fail('Unexpected POST blocked')
    return r.abort()
  })
  const p=await cx.newPage()
  p.setDefaultTimeout(75000)
  p.on('pageerror',e=>{if(id.startsWith('UI02')&&e.message==='THREE.WebGLRenderer: Error creating WebGL context.')row.expectedContextFailure=true;else row.errors++})
  const capture=async (name,bytes)=>{
    const file=id+'-'+name+'.png',f={file}
    bytes??=await p.screenshot({animations:'disabled'})
    fs.writeFileSync(path.join(out,file),bytes)
    row.frames.push(f)
    const img=PNG.sync.read(bytes)
    if(base){
      const prev=path.join(base,file)
      if(!fs.existsSync(prev))throw Error('Missing reference '+file)
      const ref=PNG.sync.read(fs.readFileSync(prev))
      if(ref.width!==img.width||ref.height!==img.height)throw Error('Reference dimensions differ')
      const diff=new PNG({width:img.width,height:img.height})
      f.changed=pixelmatch(ref.data,img.data,diff.data,img.width,img.height,{threshold:0.1})/(img.width*img.height)
      if(f.changed>(id.startsWith('UI')?.005:.01)){
        f.before='before-'+file;fs.copyFileSync(prev,path.join(out,f.before));f.diff='diff-'+file
        fs.writeFileSync(path.join(out,f.diff),PNG.sync.write(diff))
        fail('Review image change '+file)
      }
    }
    return img
  }
  const work=fn({p,row,capture,fail,payload:()=>payload})
  work.catch(()=>{})
  await Promise.race([work,late])
  if(row.errors)fail('Uncaught page errors')
  if(!row.frames.length)throw Error('No evidence')
  row.status=row.failures.length?'review':'pass'
 }catch(e){row.error=e.name+' '+e.message.split('\n')[0].slice(0,160)}
 finally{await cx.close();clearTimeout(deadline);row.seconds=Math.round((Date.now()-began)/1000);save();console.log(id,row.status,row.seconds+' s',row.failures,row.error||'')}
}
async function ui({p,row,capture,fail,payload},lang,noGL){
 await p.goto(origin+'/ergye/?manual&q=low&lang='+lang)
 await p.waitForSelector(noGL?'#sorry':'#mRep')
 if(!noGL)await p.waitForFunction(()=>window.W)
 await p.evaluate(async()=>{await document.fonts.ready})
 const blocked=await p.evaluate(({noGL,lang})=>{
   const ids=noGL?['#syA','#syR']:['#mRep','#mWho','#mSky','#lang','#mFly','#mLearn','#crB']
   const bad=[],boxes=[]
   for(const id of ids){
    const e=document.querySelector(id),b=e.getBoundingClientRect()
    if(!b.width||!b.height||b.left< -1||b.top< -1||b.right>innerWidth+1||b.bottom>innerHeight+1||!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))bad.push(id)
    for(const [name,r] of boxes)if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1)bad.push(name+' overlaps '+id)
    boxes.push([id,b])
   }
   if(noGL&&(!document.querySelector('#sorry .s3 [lang='+lang+']')?.getClientRects().length||document.querySelector('#mFly').getClientRects().length))bad.push('fallback language or launch')
   return bad
 },{noGL,lang})
 blocked.forEach(fail)
 await capture('entry')
 const opener=noGL?'#syR':'#mRep',inForm=()=>p.evaluate(()=>document.querySelector('#repP').contains(document.activeElement))
 await p.focus(opener)
 await p.keyboard.press('Enter')
 await p.waitForSelector('#rpN')
 let kept=await inForm()
 for(let i=0;i<8;i++){await p.keyboard.press('Tab');kept=await inForm()&&kept}
 if(!kept)fail('A11Y-01 #27 keyboard focus leaves the open form')
 await p.click('#rpX')
 if(!await p.evaluate(q=>document.activeElement===document.querySelector(q),opener))fail('A11Y-01 #27 focus does not return to the opener')
 await p.click(opener)
 await p.waitForSelector('#rpN')
 await capture('form')
 const ok=await p.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect(),a=rect('#repP'),b=rect('#rpN')
   return b.height>0&&b.top>=Math.max(0,a.top)-1&&b.bottom<=rect('#rpW').top+1&&rect('#rpG').bottom<=Math.min(a.bottom,innerHeight)+1
 })
 if(!ok)fail('SAFE-02 warning order or Send clipped')
 if(!noGL){
  await p.keyboard.press('Escape')
  await p.waitForSelector('#repP',{state:'hidden'})
  await p.click('#mRep')
  const before=await p.locator('#rpF .hintline').last().innerText()
  if(!/the picture|a képet/i.test(before))fail('SAFE-03 #6 picture not disclosed while it is selected')
  await p.fill('#rpW','Synthetic draft')
  await p.uncheck('#rpP')
  for(let i=0;i<2;i++){
   await p.click('#rpX')
   await p.click('#mRep')
   if(await p.isChecked('#rpP')||await p.isVisible('#rpI')||await p.inputValue('#rpW')!=='Synthetic draft')fail('SAFE-04 #26 picture choice or words lost on reopening')
  }
 }
 const note=await p.locator('#rpF .hintline').last().innerText()
 await p.fill('#rpW','Synthetic audit')
 await p.click('#rpG')
 await p.waitForSelector('#repP',{state:'hidden'})
 const data=payload()
 if(!data)throw Error('Mock missing')
 row.position=['la','lo'].every(k=>Number.isFinite(data.info?.[k]))
 if(data.shot||noGL&&row.position)fail('Unexpected attachment')
 if(noGL&&!await p.isVisible('#sorry'))fail('Help did not return')
 if(/We get your words, the picture|A szöveget, a képet/i.test(note)&&!data.shot)fail('SAFE-03 #6 unconditional picture disclosure')
 if(/the place in the game|a játékbeli helyet/i.test(note)!==row.position)fail('SAFE-03 #6 place disclosure does not match what is sent')
}
async function main(){
 for(const id of selected)if(!['UI01','UI02','UI03','TN01','RD01','WORLD',...PLACES].includes(id))throw Error('No runner for '+id)
 for(const noGL of [true,false]){
  if(!selected.some(id=>(id==='UI02')===noGL))continue
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:noGL?['--disable-gpu','--disable-3d-apis']:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  report.browser=b.version()
  try{
   const kind=noGL?'UI02':'UI01'
   if(selected.includes(kind))for(const lang of ['en','hu'])for(const [w,h] of noGL?[[320,568],[1280,800]]:[[320,568],[568,320],[375,667],[1280,800]])
    await run(b,kind+'-'+lang+'-'+w+'x'+h,w,h,x=>ui(x,lang,noGL))
   if(!noGL&&selected.includes('UI03'))for(const lang of ['en','hu'])for(const [w,h] of [[375,667],[667,375],[1280,800]])
    await run(b,`UI03-${lang}-${w}x${h}`,w,h,x=>learn(x,lang,origin))
   if(!noGL&&selected.includes('WORLD'))await run(b,'WORLD',480,320,async x=>(await import('./world.mjs')).replay(x))
   if(!noGL)for(const id of ['TN03',...PLACES.filter(v=>v!=='TN03')])if(selected.includes(id))await run(b,id,1000,560,x=>real(id,x))
   if(!noGL)for(const id of ['TN01','RD01'])if(selected.includes(id))await run(b,id,640,360,async x=>(await import('./geometry.mjs')).scene(id,x))
  }finally{await b.close()}
 }
}
main().catch(e=>{report.fatal=e.message;console.error(e);process.exitCode=2}).finally(()=>{
 save()
 if(!report.results.length||report.results.some(r=>r.status==='incomplete'))process.exitCode=2
 else if(report.results.some(r=>r.status==='review'))process.exitCode=1
})
