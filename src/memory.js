// Phones close a page that needs too much memory: white screen, the page loads again, no error. The browser never says how much is left,
// so there are three steps: 0 full picture, 1 light, 2 very light. Every phone starts at 1 and earns 0 with clean visits. A crash costs one step, clean visits earn it back: two after the first crash, four after the second, eight after the third.
// While you play, a small note says "still running". It is taken away when the page is left in the normal way. Found at the start, it means: closed by the phone.
// The step is chosen here once, before anything is made, and never changes in flight.
const VISITS=2,FLIGHT=5*6e4,DAYS=30,FRESH=6e4,EMPTY=.02 // clean visits to earn step 0, flight in each of them, how long a crash counts, how old a note may be, battery that is about to die
const Q=new URLSearchParams(location.search),K='whooshMemory',RUN='whooshRunning',BACK='whooshBack',ID=Math.random().toString(36).slice(2)
const read=k=>{try{return JSON.parse(localStorage[k])||{}}catch(e){return{}}},write=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch(e){}},drop=k=>{try{localStorage.removeItem(k)}catch(e){}}
const gone=()=>{if(read(RUN).id===ID)drop(RUN)},fresh=(x,now)=>now>=x.t&&now-x.t<FRESH
// K holds {lv,t,c} after a crash (step, time, how many crashes in the last 30 days) and ok, the number of clean visits since then
const late=(s,now)=>!(Math.abs(now-s.t)<DAYS*864e5),crashes=(s,now)=>late(s,now)?0:s.c||(s.lv>0?1:0),need=(s,now)=>VISITS*2**Math.max(0,Math.min(3,crashes(s,now))-1)
const hurt=(s,now)=>s.lv>0&&Math.abs(now-s.t)<DAYS*864e5?Math.min(2,s.lv):0
// iPhones that stop at iOS 16 or earlier (8, X and older) have 2 to 3 GB. An iPad says it is a Mac, so there a function that came with iOS 17 tells. Android tells its memory
const old=()=>{const u=navigator.userAgent,m=/iPhone|iPad|iPod/.test(u)&&/ OS (\d+)_/.exec(u);return m&&+m[1]<17||/Macintosh/.test(u)&&navigator.maxTouchPoints>1&&!URL.canParse||navigator.deviceMemory<=3?1:0}
// why: '' step 0 or a computer, 'start' still earning, 'old' small phone, 'crash'. eased: the last crash made the picture simpler
export const MEM={lv:0,why:'',crashed:false,eased:false,back:null,again:0,beat(){},lost(){}}
// Computers have the memory, but their graphics chip can start again too: after sleep, a driver update, a second game. Everything on it is gone then, so the page starts again at the same place.
// Kept for this tab only, because all tabs lose it at the same moment. A fourth time within a minute each: it will not get better by itself, so say so and wait for the player
function computer(){const t0=Date.now(),get=()=>{try{return JSON.parse(sessionStorage[BACK])||{}}catch(e){return{}}},put=v=>{try{sessionStorage[BACK]=JSON.stringify(v);return true}catch(e){return false}},b=get();try{sessionStorage.removeItem(BACK)}catch(e){}
  if(fresh(b,t0)){MEM.back=b.p||null;MEM.again=b.n||1}
  MEM.lost=place=>{const t=Date.now(),n=MEM.again&&t-t0<FRESH?MEM.again+1:1,p=place();if(n>3){window.ergyeSorry?.(true);return}
    const go=()=>{if(document.hidden)return;if(put({t:Date.now(),n,p}))location.reload();else window.ergyeSorry?.(true)};document.addEventListener('visibilitychange',go);setTimeout(go,400)}}
export function startMemory(phone){if(!phone){computer();return}
  const now=Date.now(),s=read(K),r=read(RUN),b=read(BACK),low=old(),bad=hurt(s,now),force=/^[012]$/.test(Q.get('mem')),why=h=>!MEM.lv?'':h?'crash':low?'old':'start'
  let lv=bad?Math.max(low,bad):low||(s.ok>=need(s,now)?0:1);drop(RUN);drop(BACK)
  const c=fresh(r,now)?!r.flat&&r:fresh(b,now)&&b.lv>=0&&b,at=c&&c.lv>=0?Math.min(2,c.lv):lv
  if(c){lv=Math.min(2,Math.max(bad,low,at+1));write(K,{lv,t:now,c:crashes(s,now)+(fresh(b,now)&&b.lv>=0?0:1)})} // a lost graphics chip was counted before the page started again
  if(force)lv=+Q.get('mem')
  Object.assign(MEM,{lv,crashed:!!c,eased:!!c&&lv>at,back:(fresh(r,now)&&r.p||fresh(b,now)&&b.p)||null});MEM.why=why(bad||c)
  // away: left, or the app switcher or another window is in front. No notes until the player is back, so closing the page from there is no crash
  let away=false,shown=0,last=now,air=0,done=false,bat=null,note=null;const leave=()=>{away=true;gone()},here=()=>{away=false}
  addEventListener('pagehide',leave);addEventListener('blur',leave);for(const e of['pageshow','focus','pointerdown'])addEventListener(e,here,{capture:true,passive:true})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else{here();shown=Date.now()}})
  try{navigator.getBattery?.().then(x=>{bat=x},()=>{})}catch(e){}
  // two pages at once: one that still runs puts its note back when a new page takes it, and the new page then knows that nothing crashed
  addEventListener('storage',e=>{if(e.key!==RUN)return;if(!e.newValue){if(note&&!away&&!document.hidden)write(RUN,{...note,t:Date.now()})}
    else if(MEM.crashed&&c===r&&r.id&&e.newValue.includes(r.id)){MEM.crashed=MEM.eased=false;MEM.why=why(bad);write(K,s)}})
  // the graphics chip gave up: the page has to start again, at the same place. In view it is a crash, in the background or just back from there it is normal
  MEM.lost=place=>{const t=Date.now(),seen=!document.hidden&&t-shown>3000;write(BACK,{t,p:place(),...(seen?{lv:MEM.lv}:{})});if(seen){const s=read(K);write(K,{lv:Math.min(2,Math.max(hurt(s,t),MEM.lv+1)),t,c:crashes(s,t)+1})}
    const go=()=>{if(document.hidden)return;const b=read(BACK);if(b.t)write(BACK,{...b,t:Date.now()});location.reload()};document.addEventListener('visibilitychange',go);setTimeout(go,400)}
  // every 2 seconds. place() gives the trip to come back to, or null. The visit counts as soon as it has its minutes, nobody tells us when it ends. A crash later on wipes the count
  MEM.beat=(place,flying)=>{const t=Date.now(),d=Math.min(4000,Math.max(0,t-last));last=t;if(document.hidden||away)return;if(flying)air+=d
    if(!done&&!force&&air>=FLIGHT){done=true;const s=read(K),n=(s.ok|0)+1,h=hurt(s,t),past=late(s,t)?{}:{t:s.t,c:crashes(s,t)}
      if(h>low)write(K,n<need(s,t)?{...s,ok:n}:{...past,lv:h-1,ok:0});else if(!low&&!h&&n<=need(s,t))write(K,{...past,ok:n})}
    note={t,id:ID,lv:MEM.lv,p:place(),flat:bat&&!bat.charging&&bat.level<=EMPTY?1:0};write(RUN,note)}
  MEM.beat(()=>MEM.back)} // a crash while the first map loads is one too
