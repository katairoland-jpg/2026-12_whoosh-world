// Run from repo root after npm ci. Only disposable copies are built.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const {gzipSync}=require('node:zlib'),{chromium}=require('playwright')
const tmp=fs.mkdtempSync(path.resolve('.first-play-'))
function patch(file,find,replacement){
  const target=path.join(tmp,file),s=fs.readFileSync(target,'utf8')
  if(s.split(find).length!==2)throw Error('Check patch for '+file)
  fs.writeFileSync(target,s.replace(find,()=>replacement))
}
function build(){
  execFileSync(process.execPath,['build.mjs'],{cwd:tmp,stdio:'inherit'})
  return gzipSync(fs.readFileSync(tmp+'/docs/index.html'))
}
async function run(){
  for(const name of ['src','data','build.mjs','package.json'])fs.cpSync(name,tmp+'/'+name,{recursive:true})
  patch('build.mjs','bundle:true','bundle:true,metafile:true')
  fs.appendFileSync(tmp+'/build.mjs',`
for(const b of [m,w])console.log(Object.entries(Object.values(b.metafile.outputs)[0].inputs).map(([k,v])=>[k,v.bytesInOutput]).sort((a,b)=>b[1]-a[1]).slice(0,6))
`)
  const base=build(),data=require(tmp+'/data/areas.json'),names=gzipSync(JSON.stringify(data.s))
  delete data.s
  fs.writeFileSync(tmp+'/data/areas.json',JSON.stringify(data))
  patch('src/areas.js','const U=raw.u',`export async function loadNames(){
    if(!raw.s) raw.s=await (await fetch('names.json')).json()
  }
  const U=raw.u`)
  patch('src/quiz.js','import {AREAS,','import {loadNames,AREAS,')
  patch('src/quiz.js','async function questions(a,s){','async function questions(a,s){await loadNames();')
  const split=build()
  console.log({base:base.length,split:split.length,names:names.length})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  console.log(browser.version())
  async function trial(version,offline=false){
    const cx=await browser.newContext({viewport:{width:375,height:667},hasTouch:true,serviceWorkers:'block'})
    try{
      const p=await cx.newPage(),errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const origin='https://bench.invalid',html=version==='base'?base:split
      let extra=0
      await cx.route('**/*',async r=>{
        const u=new URL(r.request().url())
        if(u.origin!==origin)return r.abort()
        const main=u.pathname==='/ergye/'
        if(!main&&(offline||u.pathname!=='/ergye/names.json'))return r.abort()
        const body=main?html:names
        if(!main)extra+=names.length
        // Model 10 Mbit/s + 50 ms RTT per gzip response. No streaming.
        await new Promise(resolve=>setTimeout(resolve,50+body.length/1250))
        await r.fulfill({body:require('node:zlib').gunzipSync(body),headers:{'content-type':main?'text/html; charset=utf-8':'application/json'}})
      })
      await p.addInitScript(()=>localStorage.whooshTestSet=JSON.stringify({Help:'1',Sound:'0'}))
      await p.goto(origin+'/ergye/?manual&q=low&lang=hu',{waitUntil:'domcontentloaded'})
      const row=await p.evaluate(async()=>{
        const now=()=>Math.round(performance.now()),paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))
        const $=s=>document.querySelector(s)
        await paint()
        $('#crB').click()
        if(!$('#credit').classList.contains('on'))throw Error('menu inactive')
        const menu=now()
        $('#mFly').click()
        const frame=W.ren.info.render.frame
        W.frame(performance.now(),1/60)
        if(document.body.dataset.mode!=='fly'||W.ren.info.render.frame<=frame)throw Error('no flight frame '+document.body.dataset.mode)
        await paint()
        const flight=now()
        W.home()
        await W.UN.test(W.UN.home(),0)
        await paint()
        const quiz=$('#quiz').hidden||!$('#qQ').innerText||!$('#qO button')?null:now()
        return {menu,flight,quiz}
      })
      if(errors.length||(!row.quiz&&!(offline&&version==='split')))throw Error(JSON.stringify({errors,row}))
      console.log(JSON.stringify({version,offline,...row,bytes:html.length+extra}))
    }finally{await cx.close()}
  }
  try{
    for(let i=0;i<5;i++)for(const v of i%2?['split','base']:['base','split'])await trial(v)
    for(const v of ['base','split'])await trial(v,true)
  }finally{await browser.close()}
}
run().finally(()=>fs.rmSync(tmp,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1})
