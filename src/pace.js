// How fast the pictures come and how rich they are.
// The quality ladder: step down only if that really makes the game faster, never below a sharp picture
//   each step: resolution, trees, small things, view distance. Resolution goes first, then trees and small things, then the view
export const LAD=[[1,1,1,1],[.8,1,1,1],[.7,.7,.85,1],[.62,.45,.7,.9],[.5,.28,.55,.8]]
const KEY='whooshPace',DAYS=14*864e5,P=100/3,LAST=LAD.length-1,MIN=6e4
// apply(step) puts a step of LAD to work. loading(): map pieces that are still missing. drive, night: extras with their own small steps, {on(), q} with q 2 full, 1, 0 none
export function makePace({phone,mem,pick,apply,loading,rich={on:()=>false,q:2},drive,night}){
  // l: step, lock: 30 pictures (phones only), cap: the browser itself gives only 30. The rest are clocks and counters
  const AD={l:0,lock:false,cap:false},t0=()=>performance.now(),X=[[rich,{no:0,gap:MIN}],[drive,{no:0,gap:MIN}],[night,{no:0,gap:MIN}]]
  let fps=0,T=null,eased=false,low=0,ok=0,calm=0,hold,gap,upAt,upGap,upped,freeAt,pause,freed,keep=null,saved='',seen='',seenAt=0,wrote=-1e9,due=0,last=0,why=0,busyAt=-1e9,easeAt=0,easeGap=MIN,all=0,even=0,steady=false,probe=0,fast=0,probeAt=0,top=0
  const set=l=>{AD.l=Math.max(0,Math.min(LAST,l));apply(LAD[AD.l])},more=(g,m=16*MIN)=>Math.min(g*2,m)
  const target=()=>phone&&pick==='smooth'||pick==='auto'&&AD.lock?30:0 // a computer is never held back
  /* ---------- a change is a trial: the first tick after it does not count, the next two decide ---------- */
  const test=(end,undo,free)=>{T={end,undo,free,n:0,sum:0};low=ok=0}
  // over 51 is good enough whatever the gain: the limit of 30 comes only below 50
  const good=(g,was)=>g>=was*1.08||!AD.lock&&!AD.cap&&was<50&&g>=51||was<57&&g>=(AD.lock||AD.cap?28.5:57)
  // what makes it hard here: 1 night, 2 the car, 4 a new place that loads. Steps and the lock that came with it go with it
  const here=()=>(night.on()?1:0)|(drive.on()?2:0)|(t0()-busyAt<6000?4:0)
  const lock=now=>{if(freed&&now-freed<8*MIN)pause=more(pause,30*MIN);AD.lock=true;AD.cap=false;freed=0;freeAt=now+pause;hold=now+5000;gap=MIN;low=ok=0}
  // one step less, or two if the first alone gives nothing, the next time as far as it goes. Without a gain it all comes back
  function less(was,from){set(AD.l+1);test((g,now)=>{if(good(g,was)){gap=MIN;return}
    if(AD.l-from<(gap>MIN?LAST:2)&&AD.l<floor())return less(was,from)
    set(from);hold=now+gap;gap=more(gap)},()=>set(from))}
  // a phone tries only the cheap steps before it is locked to 30, the others are for a phone that can not hold 30
  const floor=()=>phone&&!AD.lock&&!AD.cap?2:LAST
  // An even 30 can be a slow device or a browser that saves power. So three pictures are left out: if the browser still calls only 30 times, it is the browser
  function down(f,now){why|=here()
    if(!AD.lock&&!AD.cap&&steady&&Math.abs(f-30)<1.5&&now>probeAt){probe=3;fast=1e3;probeAt=now+5*MIN;return}
    for(const[x,m]of X)if(x.on()&&x.q>0&&now>m.no&&(f<50||x===rich)){const q=x.q;x.q=q-1;return test((g,now)=>{if(!good(g,f)){x.q=q;m.no=now+m.gap;m.gap=more(m.gap)}},()=>{x.q=q})}
    if(f>=50)return // only the extra detail was up for a trial: a fast screen (120) had dropped a lot
    if(AD.l<floor()&&now>hold){upGap=upped&&now-upped<3*MIN?more(upGap):45e3;upAt=now+upGap;return less(f,AD.l)}
    if(!phone||AD.lock||AD.cap||low<5||loading()>12&&low<12)return
    // before a phone is held at 30 it shows what it can do with the least sharp of the cheap steps. 46 running free is better than 30
    if(AD.l<floor()){const l=AD.l;set(floor());return test((g,now)=>{if(g>=47){hold=now+gap;upAt=now+upGap;return}set(l);lock(now)},()=>set(l))}
    lock(now)}
  function up(now,work){
    const back=undo=>test((g,now)=>{if(g<(AD.lock||AD.cap?28:55)){undo();upAt=now+upGap;upGap=more(upGap)}else{upped=now;upAt=now+8000}},undo),l=AD.l
    if(AD.lock&&work>20)return
    if(l>(AD.lock?1:0)){set(l-1);return back(()=>set(l))} // a locked phone stays off the full resolution, it keeps cooler
    for(const[x]of X)if(x.on()&&x.q<2){const q=x.q;x.q=q+1;return back(()=>{x.q=q})}}
  function adapt(f,now,work){const busy=loading()>12;if(busy)busyAt=now
    if(now<6000||now<calm)return
    if(T){if(++T.n<2)return;T.sum+=f;if(T.n<3)return;const q=T;T=null;low=1;return q.end(q.sum/2,now)}
    if(AD.cap&&(f>34||now>probeAt)){AD.cap=false;low=0;if(f>34)probeAt=0}
    const held=AD.lock||AD.cap
    if(!phone&&!busy&&f<250)top=Math.max(top*.9995,f)
    if(f<(held?26.5:phone&&AD.l>=floor()?46:!phone&&top>80&&rich.on()&&rich.q>0&&now>X[0][1].no?Math.max(50,top*.72):50)){low++;ok=0;if(low>=(now-busyAt<6000?5:2))down(f,now);return} // new pieces of the map make it stumble for a moment, that is no reason
    low=Math.max(0,low-2);if(busy)return
    if(f>(held?28:phone?55:57))ok++
    if(freed&&now-freed>8*MIN){freed=0;pause=1.5*MIN}
    // over: try the better picture at once. Loading comes and goes in every flight, so for that alone the tries get rarer
    const gone=why&~here();if(gone&&(gone&3||now>easeAt)){if(!(gone&3)){easeAt=now+easeGap;easeGap=more(easeGap)}why&=here();if(AD.lock){pause=1.5*MIN;freeAt=now;eased=true}else{upAt=now;upGap=45e3}}
    // now and then a locked phone runs free again. If the script alone needs too long for 50 there is no point
    if(AD.lock&&now>=freeAt&&(eased||AD.l<3)){if(work>19){freeAt=now+3e4;return}
      eased=false;const l=AD.l;AD.lock=false;if(l>2)set(2);const again=()=>{AD.lock=true;if(AD.l!==l)set(l)};test((g,now)=>{if(g<50){again();pause=more(pause,30*MIN);freeAt=now+pause}else{freed=upAt=now}},again,true);return}
    if(now>upAt&&ok>=(held?25:10)){ok=0;up(now,work)}}
  /* ---------- the device remembers what it can do ---------- */
  function load(){try{const s=JSON.parse(localStorage[KEY]),age=Date.now()-s.t;if(age>=0&&age<DAYS&&LAD[s.l]&&+s.l===s.l)return{l:s.l,lock:!!(phone&&s.lock),pause:+s.pause||0,why:+s.why||0}}catch(e){}return{l:0,lock:false,pause:0,why:0}}
  const word=a=>a.l+'|'+a.lock+'|'+a.pause+'|'+a.why,state=()=>({l:AD.l,lock:AD.lock,pause:AD.lock?pause:0,why:AD.lock?why:0})
  // only a result that stood for a while, and at most three times a minute
  function save(now){if(T)return;const a=state(),w=word(a);if(w!==seen){seen=w;seenAt=now}if(w===saved||now-seenAt<1e4||now-wrote<2e4)return;saved=w;wrote=now;try{localStorage[KEY]=JSON.stringify({...a,t:Date.now()})}catch(e){}}
  const stop=()=>{if(T){const u=T.undo;T=null;u()}}
  return{AD,set,
    // asked before every picture: true leaves this one out. It follows the beat of 30 and forgives 3 ms, so 60, 90 and 120 Hz all give an even 30
    skip(now){const d=now-last;last=now;if(d>0&&d<500){all++;if(Math.abs(d-P)<3)even++}
      if(probe){if(probe<3)fast=Math.min(fast,d);if(!--probe){AD.cap=fast>26;low=1}return true}
      if(!target())return false;if(d>23){due=now+P;return false} // the browser itself is that slow: take every picture it gives
      const late=now-due;if(late<-3.5&&late>-50)return true;due=Math.abs(late)<6?due+P+late*.5:now+P;return false},
    // once in about 1.2 seconds, with the rate that was reached and the milliseconds the script needs for one picture
    tick(f,work=0){fps=f;steady=all>9&&even>all*.9;all=even=0;if(pick!=='auto')return;const now=t0();adapt(f,now,work);save(now)},
    // the page was away: what was counted is worth nothing
    rest(){low=ok=all=even=probe=0;if(T)T.n=T.sum=0},
    // live, no reload. auto goes on where it stood, or where the last visit ended
    choose(p){const now=t0();stop();if(pick==='auto'&&keep)keep=state();else keep??=load();probe=probeAt=0;pick=p;low=ok=0;calm=now+3000;AD.cap=AD.lock=false
      if(p==='auto'){AD.lock=keep.lock;why=keep.why;hold=upped=freed=0;gap=MIN;upGap=45e3;upAt=now+MIN;pause=Math.max(1.5*MIN,Math.min(8*MIN,keep.pause));freeAt=now+pause;saved||=word(keep)}
      for(const[x,m]of X){m.no=0;m.gap=MIN;const q=p==='smooth'?1:2;if(x.q!==q)x.q=q}
      set(p==='auto'?keep.l:p==='smooth'?3:p==='balanced'?1:0)},
    // the test flight starts the same each time, whatever the last visit ended with
    fresh(){if(pick!=='auto')return;stop();keep={l:0,lock:false,pause:0,why:0};why=0;eased=false;easeAt=0;easeGap=MIN;pick='';this.choose('auto')},
    // for the settings and the ?perf display. target: 0 is no limit. auto: what Auto stands at now, in a word
    status(){const a=pick==='auto'?{l:AD.l,lock:AD.lock||!!T?.free}:keep||load()
      return{pick,fps,night:night.q,target:target(),step:AD.l,steps:LAD.length,mem,phone,auto:a.lock||a.l>=3||mem===2?'smooth':!a.l&&!mem?'beautiful':'balanced'}}}}
