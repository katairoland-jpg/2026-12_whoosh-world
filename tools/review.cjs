// Run from the project root after building. No external requests or profile reuse.
const fs = require('node:fs')
const { gzipSync } = require('node:zlib')
const { chromium } = require('playwright')
const dir = process.argv[2] || '/tmp/ergye-review'
fs.mkdirSync(dir, {recursive:true})
const html = fs.readFileSync('docs/index.html')
const report = {
  revision: process.env.GITHUB_SHA || 'local',
  bytes: html.length, gzip: gzipSync(html).length,
  browser: '', cases: [], findings: []
}
const flag = (id, scope, observed) => report.findings.push({id, scope, observed})
if (report.gzip > 2100000) flag('PERF-01','build', report.gzip)
async function review(browser, lang, width, height) {
  const scope = lang + '-' + width + 'x' + height
  const row = {scope, errors:0, state:'incomplete'}
  report.cases.push(row)
  const phone = width < 1000
  const cx = await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,serviceWorkers:'block'})
  try {
    let payload
    const origin = 'https://review.invalid'
    await cx.route('**/*', async route => {
      const q = route.request(), u = new URL(q.url())
      if (u.origin === origin && u.pathname === '/ergye/')
        return route.fulfill({body:html, contentType:'text/html; charset=utf-8'})
      if (u.origin === origin && /^\/ergye\/fonts\/[\w.-]+\.woff2$/.test(u.pathname) && fs.existsSync('docs'+u.pathname.slice(6)))
        return route.fulfill({path:'docs'+u.pathname.slice(6),contentType:'font/woff2'})
      if (u.pathname.endsWith('/whoosh_feedback')) {
        if (q.method()==='POST') payload=q.postDataJSON()
        return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, OPTIONS'},body:''})
      }
      return route.abort()
    })
    const p = await cx.newPage()
    p.setDefaultTimeout(90000)
    p.on('pageerror',()=>row.errors++)
    await p.goto(origin+'/ergye/?manual&q=low&lang='+lang)
    await p.waitForFunction(()=>window.W)
    row.readyMs = await p.evaluate(async()=>{
      await document.fonts.ready
      for(let i=0;i<5;i++) W.frame(performance.now()+16*i,1/60)
      return Math.round(performance.now())
    })
    const shot = name => p.screenshot({path:dir+'/'+scope+'-'+name+'.png'})
    await shot('menu')
    const bounds = await p.evaluate(()=> {
      const items = ['#mRep','#mWho','#mSky','#lang','#mFly','#mLearn','#menu h1','#crB'].map(id=>[id,document.querySelector(id).getBoundingClientRect()])
      return items.filter(([id,r],i)=> !r.width || !r.height || r.left < -1 || r.right>innerWidth+1 || r.top < -1 || r.bottom>innerHeight+1 ||
        items.slice(i+1).some(([,s])=>Math.min(s.right,r.right)-Math.max(s.left,r.left)>1 && Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>1)).map(([id])=>id)
    })
    if(!await p.locator('#crB').evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))bounds.push('credit covered')
    if(bounds.length) flag('UI-01',scope,bounds)
    await p.click('#mRep')
    await p.waitForTimeout(300)
    await shot('form')
    const box = await p.locator('#rpG').boundingBox()
    if(!box || box.y+box.height>height+1 || box.y<0) flag('UI-02',scope,box)
    row.noticeVisible = await p.evaluate(()=>{
      const panel=document.querySelector('#repP')
      const note=panel.querySelector('#rpN')
      if (!note || !note.innerText.trim()) return false
      const a=panel.getBoundingClientRect(), b=note.getBoundingClientRect()
      return b.height>0 && b.top>=Math.max(0,a.top)-1 && b.bottom<=Math.min(innerHeight,a.bottom)+1
    })
    if(!row.noticeVisible) flag('SAFE-02',scope,'notice missing or clipped on open')
    row.pictureDefault = await p.isChecked('#rpP')
    if(row.pictureDefault && await p.isVisible('#rpC')) flag('IDEA-01',scope,'picture selected')
    const disclosure = async picture => {
      const note=await p.innerText('#rpD')
      const details=lang==='hu'?/játékbeli.*hibaüzenetek.*90 nap/:/place in the game.*errors.*90 days/
      const mentionsPicture=lang==='hu'?/a kép/:/the picture/
      if(!details.test(note)||mentionsPicture.test(note)!==picture)
        flag('SAFE-05',scope,{picture,note})
    }
    if(await p.isVisible('#rpP')) {
      if(width===320){
        await p.check('#rpP')
        await disclosure(true)
        await p.fill('#rpW','Synthetic picture review')
        await p.click('#rpG')
        await p.waitForSelector('#repP',{state:'hidden'})
        if(!payload?.shot?.startsWith('data:image/jpeg')) flag('SAFE-03',scope,'selected picture missing')
        payload=undefined
        await p.click('#mRep')
      }
      await p.uncheck('#rpP')
    } else if(width===320)flag('RUN-01',scope,'picture path unavailable')
    await disclosure(false)
    await p.fill('#rpW','Synthetic review')
    await p.click('#rpG')
    await p.waitForSelector('#repP',{state:'hidden'})
    if(!payload) throw Error('mock missing')
    if(payload.shot) flag('SAFE-01',scope,'picture included')
    row.positionIncluded = ['la','lo'].every(k=>Number.isFinite(payload.info?.[k]))
    if(row.positionIncluded) flag('IDEA-02',scope,'game position included')
    if(row.errors) flag('TECH-01',scope,row.errors)
    row.state='complete'
  } catch(e) {
    flag('RUN-01',scope,e.name)
    console.error(scope,e.message.split('\n')[0])
  } finally { await cx.close() }
}
async function main(){
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try {
    report.browser=browser.version()
    for(const lang of ['en','hu']) for(const [w,h] of [[1280,800],[320,568],[375,667],[568,320]])
      await review(browser,lang,w,h)
  } finally { await browser.close() }
  await require('./feedback-pending.cjs')()
  report.fallbackPassed=true
}
main().catch(e=>{flag('RUN-01','browser',e.name);console.error(e.message.split('\n')[0])}).finally(()=>{
  const json=JSON.stringify(report,null,2)
  fs.writeFileSync(dir+'/review.json',json+'\n')
  console.log(json)
  if(report.findings.some(f=>!f.id.startsWith('IDEA-'))) process.exitCode=1
})
