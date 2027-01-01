// Quick check of a built page, no map servers needed: node tools/check.mjs [page.html] [folder for pictures]
// Starts the page as a phone and as a computer, in both languages, opens every panel and sends a made-up report to a stand-in server.
// It cannot see faults of the real map. Needs Playwright: npm i -g playwright
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {execSync} from 'child_process'
const page0=process.argv[2]||'index.html',out=process.argv[3]||'/tmp/whoosh-check';fs.mkdirSync(out,{recursive:true})
const {chromium}=createRequire(path.join(execSync('npm root -g').toString().trim(),'x.js'))('playwright')
const types={html:'text/html; charset=utf-8',woff2:'font/woff2',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',json:'application/json'}
const srv=http.createServer((q,r)=>{const f=path.join('docs',path.normalize(decodeURIComponent(q.url.split('?')[0])));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[f.split('.').pop()]||'application/octet-stream'});r.end(e?'':b)})}).listen(0);await new Promise(r=>srv.once('listening',r));const base=`http://localhost:${srv.address().port}/${page0}`
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const bad=[],ok=(c,t)=>{console.log(c?'ok  ':'BAD ',t);if(!c)bad.push(t)}
const SIZES=[['computer',1280,800,false],['upright',375,667,true],['sideways',667,375,true]]
for(const lang of['en','hu'])for(const[name,w,h,touch]of SIZES){const id=lang+' '+name,cx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1}),p=await cx.newPage(),err=[];let sent=[],answer=201
  p.on('pageerror',e=>err.push(e.message));await p.route(u=>u.hostname!=='localhost',r=>{const q=r.request();if(/whoosh_feedback/.test(q.url())){const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:cors});sent.push(q.postDataJSON());return r.fulfill({status:answer,headers:cors,body:''})}return r.abort()})
  await p.goto(`${base}?manual&lang=${lang}&q=low`);await p.waitForFunction(()=>window.W,null,{timeout:60000});await p.evaluate(()=>{for(let i=0;i<5;i++)W.frame(performance.now()+i*16,1/60)})
  const shot=n=>p.screenshot({path:`${out}/${lang}-${name}-${n}.png`}),fits=s=>p.evaluate(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1},s)
  await shot('menu');ok(await p.evaluate(()=>{const q=[...document.querySelectorAll('#menu h1,#mRep,#mWho,#lang,#mFly,#mLearn')].map(e=>[e.id||'h1',e.getBoundingClientRect()]);return q.every(([,r])=>r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1)&&!q.some(([a,r],i)=>q.some(([c,s],j)=>j>i&&a&&c&&r.left<s.right-1&&s.left<r.right-1&&r.top<s.bottom-1&&s.top<r.bottom-1))}),id+': main menu fits, nothing overlaps')
  // from the main menu
  await p.click('#mRep');await p.waitForTimeout(150);ok(await fits('#repP'),id+': form fits');ok(await p.evaluate(()=>{const g=document.querySelector('#rpG').getBoundingClientRect(),q=document.querySelector('#repP').getBoundingClientRect();return g.bottom<=q.bottom}),id+': Send is in view');await shot('form')
  await p.click('#rpG');ok(sent.length===0,id+': empty form is not sent')
  answer=500;await p.fill('#rpW','Test words áéő');await p.click('#rpG');await p.waitForTimeout(300);ok(await p.inputValue('#rpW')==='Test words áéő'&&await p.isVisible('#rpS'),id+': words stay when sending fails')
  answer=201;sent=[];await p.click('#rpK [data-k=idea]');await p.click('#rpG');await p.waitForTimeout(300);ok(sent.length===1&&sent[0].kind==='idea'&&!await p.isVisible('#repP'),id+': report is sent')
  // from the flight
  await p.evaluate(()=>{W.setMode('fly');W.setPlace(47.09,17.91,900,10);for(let i=0;i<30;i++)W.frame(performance.now()+i*16,1/60)});await p.click('#bMenu');await shot('pop');ok(await fits('#pop'),id+': flight menu fits')
  await p.click('#bRep');await p.waitForTimeout(150);await shot('flight-form');await p.fill('#rpW','w a s d 1 2 3');sent=[];await p.click('#rpG');await p.waitForTimeout(300);const s=sent[0]||{info:{}}
  ok(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s.shot||'')&&s.shot.length<=280000,id+`: picture is there, ${Math.round((s.shot||'').length/1000)} kB`);ok(Math.abs(s.info.la-47.09)<.05&&s.info.mode==='world/fly',id+': place is there');ok(JSON.stringify(s.info).length<4000,id+': details are short enough');if(s.shot)fs.writeFileSync(`${out}/${lang}-${name}-sent.jpg`,Buffer.from(s.shot.split(',')[1],'base64'))
  await p.click('#bMenu');await p.click('#bRep');await p.uncheck('#rpP');await p.fill('#rpW','no picture');sent=[];await p.click('#rpG');await p.waitForTimeout(300);ok(sent[0]?.shot===null,id+': picture can be left out')
  // the other panels and the hub
  for(const q of['#bSky','#bHelp2','#bFind','#bFinds']){if(q==='#bHelp2'){await p.evaluate(()=>document.querySelector('#bHelp').click());await shot('help');continue}await p.evaluate(()=>document.querySelectorAll('.panel').forEach(e=>e.hidden=true));await p.click('#bMenu');await p.click(q);await p.waitForTimeout(100);await shot(q.slice(2))}
  await p.evaluate(()=>W.toHub());await p.waitForTimeout(200);await shot('hub');await p.click('#hRep');ok(await p.isVisible('#repP'),id+': form opens from the games');await p.click('#rpX')
  // in a test: the question travels along, and the test goes on afterwards
  await p.evaluate(()=>W.UN.show(W.UN.home()));await p.click('#arB button');const quiz=await p.waitForFunction(()=>document.body.dataset.mode==='quiz'&&!document.querySelector('#quiz').hidden,null,{timeout:15000}).catch(()=>null);ok(!!quiz,id+': a test starts');if(quiz){await shot('quiz');await p.click('#qRep');await p.waitForTimeout(150);await shot('quiz-form');await p.fill('#rpW','wrong answer 1 2');sent=[];await p.click('#rpG');await p.waitForTimeout(300);ok(sent[0]?.info.quiz?.length>5&&await p.isVisible('#quiz'),id+': question is sent, test goes on')}
  // an area inside another one is an area of its own: flying from Pest into Budapest and back, and the same in Berlin, Vienna and the Vatican
  ok(await p.evaluate(()=>{const at=(a,b)=>W.UN.areaAt(a,b)?.id;return at(47.60,19.35)==='HUN.Pest'&&at(47.50,19.05)==='HUN.3160'&&at(47.60,19.35)==='HUN.Pest'&&at(46.77,17.24)==='HUN.Zala'&&at(52.3,13.0)!==at(52.52,13.40)&&at(48.3,15.9)!==at(48.21,16.37)&&at(41.9022,12.4533)==='VAT'&&at(64,-150)==='USA.3563'}),id+': enclosed areas are separate')
  // tests without internet still have five questions, all about the place
  ok(await p.evaluate(async()=>{for(const i of['HUN.Pest','HUN.3160','VAT','USA.3563'])for(let s=0;s<4;s++){const a=W.UN.byId.get(i),l=await W.UN.questions(a,s);if(l.length<4||l.some(q=>!q.q.includes(a.name)))return false}return true}),id+': tests are about the place')
  await p.evaluate(()=>W.UN.show(W.UN.byId.get('HUN.Pest')));await p.waitForTimeout(150);ok(/Budapest/.test(await p.textContent('#arL')),id+': the page of Pest names Budapest');await shot('pest')
  // the result page of the test flight, from a made-up flight of five parts
  await p.evaluate(()=>{const r=i=>({p:'Part '+i,n:3000,ms:5e4,cpu:4,worst:20,calls:400,tris:5e5,slow:2,held:0,low:50,fps:58,hs:Array.from({length:130},()=>({n:30,ms:500})),chip:40,full:true,wait:5,due:'',left:'0',from:0,to:0,work:'',night:2,dpr:1.2});sessionStorage.whooshTour=JSON.stringify({res:[1,2,3,4,5].map(r),at:'Part 5'})})
  await p.goto(`${base}?manual&lang=${lang}&q=low&perf=tour`);await p.waitForFunction(()=>window.W,null,{timeout:60000});ok(await p.evaluate(()=>{const c=document.querySelector('#perfC');return!c.hidden&&c.querySelectorAll('tr').length===6&&!/NaN|undefined/.test(c.textContent)}),id+': the test flight shows its result')
  ok(!err.length,id+': no page errors '+err.slice(0,3).join(' | '));await cx.close()}
await b.close();srv.close();console.log(bad.length?`${bad.length} BAD`:'all ok','- pictures in',out);process.exit(bad.length?1:0)
