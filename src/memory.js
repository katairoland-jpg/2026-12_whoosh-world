// Phones close a page that needs too much memory: white screen, the page loads again, no error. The browser never says how much is left,
// so there are three steps, and a phone that was closed once starts one step lighter the next time.
//   0 every phone, 1 light (old iPhones, small Androids), 2 very light
// While you play, a small note says "still running". It is taken away when the page is left in the normal way. Found at the start, it means: closed by the phone.
const Q=new URLSearchParams(location.search),K='whooshMemory',RUN='whooshRunning',BACK='whooshBack',DAY=864e5
const read=k=>{try{return JSON.parse(localStorage[k])}catch(e){return null}},write=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch(e){}},gone=()=>{try{localStorage.removeItem(RUN)}catch(e){}}
// iPhones that stop at iOS 16 or earlier (8, X and older) have 2 to 3 GB. Android tells its memory
const old=()=>{const u=navigator.userAgent,m=/iPhone|iPad|iPod/.test(u)&&/ OS (\d+)_/.exec(u);return m&&+m[1]<17||navigator.deviceMemory<=3?1:0}
export const MEM={lv:0,crashed:false,back:null,beat(){},lost(){}}
export function startMemory(phone){if(!phone)return
  const s=read(K)||{},now=Date.now(),r=read(RUN);gone();let lv=Math.max(old(),now-s.t<30*DAY?s.lv||0:0)
  if(r&&now-r.t<60000&&now>=r.t){MEM.crashed=true;MEM.back=r.p||null;lv=Math.min(2,Math.max(lv,r.lv||0)+1);write(K,{lv,t:now})}
  else{const b=read(BACK);if(b&&now-b.t<60000)MEM.back=b.p}
  try{localStorage.removeItem(BACK)}catch(e){}
  if(/^[012]$/.test(Q.get('mem')))lv=+Q.get('mem');MEM.lv=lv
  addEventListener('pagehide',gone);document.addEventListener('visibilitychange',()=>{if(document.hidden)gone()})
  // the graphics chip gave up (it happens in the background too): the page has to start again, at the same place. In view it counts like being closed
  MEM.lost=place=>{write(BACK,{t:Date.now(),p:place()});if(!document.hidden)write(K,{lv:Math.min(2,MEM.lv+1),t:Date.now()});const go=()=>{if(document.hidden)return;const b=read(BACK);if(b)write(BACK,{...b,t:Date.now()});location.reload()};document.addEventListener('visibilitychange',go);setTimeout(go,400)}
  // place() gives the trip to come back to, or null
  MEM.beat=place=>{if(!document.hidden)write(RUN,{t:Date.now(),lv:MEM.lv,p:place()})}}
