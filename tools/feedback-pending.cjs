// Exercise the real fallback UI with a delayed mock. No external traffic.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-3d-apis','--disable-gpu']})
  try{
    for(const lang of ['en','hu']){
      const p=await browser.newPage({viewport:{width:320,height:568}})
      p.setDefaultTimeout(10000)
      const origin='https://test.invalid'
      const posts=[]
      let release
      await p.route('**/*',async r=>{
        const q=r.request(),url=new URL(q.url())
        if(url.origin===origin&&url.pathname==='/ergye/')return r.fulfill({path:'docs/index.html',contentType:'text/html; charset=utf-8'})
        if(!url.pathname.endsWith('/whoosh_feedback'))return r.abort()
        const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, OPTIONS'}
        if(q.method()==='OPTIONS')return r.fulfill({headers,status:204})
        posts.push(q.postDataJSON())
        const status=await new Promise(resolve=>{release=resolve})
        await r.fulfill({status,headers,body:''})
      })
      await p.goto(origin+'/ergye/?lang='+lang)
      assert(await p.isVisible('#sorry'))
      assert(!await p.isVisible('#mFly'))
      await p.click('#syR')
      await p.evaluate(()=>window.dispatchEvent(new ErrorEvent('error',{message:'Synthetic diagnostic'})))
      const note=await p.innerText('#rpD')
      assert.match(note,lang==='hu'?/hibaüzenetek.*90 nap/:/errors.*90 days/)
      assert.doesNotMatch(note,/picture|a kép|place in the game|játékbeli/i)
      await p.fill('#rpW','First draft')
      for(const status of [503,201]){
        release=null
        await p.click('#rpG')
        for(let i=0;i<100&&!release;i++)await p.waitForTimeout(20)
        assert(release)
        assert(await p.isDisabled('#rpP'))
        assert(await p.isDisabled('#rpK button:first-child'))
        assert.equal(posts.at(-1).shot,null)
        assert(posts.at(-1).info.err.some(x=>x.startsWith('Synthetic diagnostic')))
        assert(!('la' in posts.at(-1).info))
        assert.equal(posts.at(-1).info.mode,'no 3D')
        await p.focus('#rpW')
        await p.keyboard.type(' new words')
        const before=await p.inputValue('#rpW')
        await p.keyboard.press('Escape')
        await p.click('#syR')
        assert(await p.isVisible('#rpS'))
        assert.equal(await p.evaluate(()=>document.activeElement.id),'rpX')
        release(status)
        await p.waitForFunction(()=>!document.querySelector('#rpG').disabled)
        const after=await p.inputValue('#rpW')
        console.log({lang,status,before,after})
        if(status===503){
          assert.equal(after,before)
          assert(await p.isEditable('#rpW'))
          await p.fill('#rpW','Retry draft')
        }else{
          assert.equal(before,'Retry draft')
          assert.equal(after,'')
          assert(await p.isVisible('#sorry'))
        }
      }
      assert.equal(posts.length,2)
      await p.close()
    }
  }finally{await browser.close()}
}
module.exports=run
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
