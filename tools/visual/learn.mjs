// Learning on a fresh profile, without internet: a failed test gives no badge, one badge keeps the cartoon, two bring the real look, and a reload keeps them
const AREA='HUN.Pest',NEXT='HUN.Zala'
export async function learn({p,row,capture,fail},lang,origin){
 const url=origin+'/ergye/?manual&q=low&lang='+lang
 const load=async()=>{await p.goto(url);await p.waitForFunction(()=>window.W);await p.evaluate(()=>document.fonts.ready)}
 const fits=(what,list)=>p.evaluate(({list})=>list.flatMap(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).flatMap(e=>{
  e.scrollIntoView({block:'nearest'})
  const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,top=document.elementFromPoint(x,y),name=s+' '+e.textContent.trim().slice(0,24)
  if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)return[name+' is cut']
  if(e.scrollWidth>e.clientWidth+1)return[name+' is too long for its box']
  return e.contains(top)||top?.contains(e)&&top.closest('.card')===e.closest('.card')?[]:[name+' is covered by '+(top?.id||top?.className||'nothing')]
 })),{list}).then(l=>l.forEach(t=>fail(what+': '+t)))
 const state=()=>p.evaluate(a=>{const q=W.UN.byId.get(a),b=W.UN.bits(q);return{badges:(b&1)+(b>>1&1)+(b>>2&1)+(b>>3&1)}},AREA)
 const look=a=>p.evaluate(a=>{const q=W.UN.byId.get(a);W.toWorld();W.setPlace(q.la,q.lo,900,0);
  // one clock for all visits: it must never run backwards, or the game skips its slower checks
  window.clock=Math.max(window.clock||0,performance.now());for(let i=0;i<30;i++)W.frame(window.clock+=33,1/30)
  return W.UN.open&&!W.UN.locked},a)
 // badge: which of the four. right: answer well or badly
 const test=async(badge,right,name)=>{
  await p.evaluate(a=>{
   const PL=W.PL,run=window.askedBy??=PL.runQuiz
   PL.runQuiz=o=>{window.asked=o.list;return run(o)}
   W.UN.show(W.UN.byId.get(a))
  },AREA)
  if(name)await capture(name+'-area')
  await p.locator('#arB button').nth(badge).click()
  await p.waitForFunction(()=>document.body.dataset.mode==='quiz'&&!document.querySelector('#quiz').hidden,null,{timeout:20000})
  const n=await p.evaluate(()=>window.asked.length)
  for(let i=0;i<n;i++){
   const k=await p.evaluate(({i,right})=>window.asked[i].opt.findIndex(o=>!!o.ok===right),{i,right})
   if(name&&!i){await p.waitForTimeout(700);await fits('question',['#qQ','#qO button'])}
   if(name&&!i)await capture(name+'-question')
   await p.locator('#qO button').nth(k).click()
   const said=await p.locator('#qR').innerText()
   if(/^(Right|Helyes)/.test(said)!==right)fail('the answer was judged wrongly')
   if(name&&!i){await fits('answer',['#qR','#qX']);await capture(name+'-answer')}
   await p.click('#qX')
  }
  await p.waitForFunction(()=>document.body.dataset.mode==='score')
  if(name){await p.waitForTimeout(300);await fits('result',['#rName','#rBig','#rDist','#bNext']);await capture(name+'-result')}
 }
 row.badges=[]
 const expect=async(n,real,what)=>{const s=await state(),r=await look(AREA);row.badges.push({what,...s,real:r});if(s.badges!==n)fail(`${what}: ${s.badges} badges instead of ${n}`);if(r!==real)fail(`${what}: the area ${r?'is already':'is not'} real`)}
 // a made-up player: without one, the test address of the game keeps nothing
 await p.addInitScript(()=>{if(localStorage.whooshPlayers)return;localStorage.whooshPlayers='{"on":"audit1","l":[{"id":"audit1","name":"Bartholomew WW","face":"🦊"}]}';localStorage['whooshP:audit1']='{"v":1,"id":"audit1","name":"Bartholomew WW","face":"🦊","home":"HUN.Veszprem","pts":0,"badge":{},"seen":{},"set":{}}'})
 await load()
 await test(0,false,'failed')
 await expect(0,false,'after a failed test')
 await test(0,true,'passed')
 await expect(1,false,'after one badge')
 await test(2,true)
 await expect(2,true,'after two badges')
 if(await look(NEXT))fail('the next area opened too')
 await load()
 await expect(2,true,'after a reload')
}
