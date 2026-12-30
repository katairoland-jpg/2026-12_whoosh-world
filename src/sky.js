import {PD} from './store.js'
import {sunAt,moonAt,moonAge,moonName,local} from './stars.js'
// Time of day and weather. Works out colours and amounts, the shaders in main.js and life.js use them.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)}
// sun height, then: horizon and haze, middle of the sky, top of the sky, soft light, sunlight, glow around a low sun
const KEYS=[
  [-.30,[.17,.26,.56],[.10,.16,.44],[.025,.05,.21],[.25,.30,.48],[.24,.35,.60],[0,0,0]],
  [-.12,[.42,.36,.66],[.24,.27,.62],[.10,.14,.44],[.46,.43,.60],[.28,.24,.38],[.75,.30,.35]],
  [ .02,[1.,.66,.52],[.62,.52,.84],[.24,.34,.76],[.62,.54,.66],[1.0,.60,.40],[1.,.45,.22]],
  [ .16,[1.,.84,.66],[.52,.72,.98],[.18,.50,.94],[.70,.64,.66],[1.36,1.02,.68],[.9,.5,.2]],
  [ .42,[.77,.93,1.],[.30,.74,1.],[.10,.55,.98],[.70,.70,.70],[1,1,1],[0,0,0]]]
// natural colours for driving, the same columns
const KREAL=[
  [-.30,[.085,.11,.19],[.045,.065,.14],[.014,.024,.07],[.25,.29,.41],[.33,.41,.58],[0,0,0]],
  [-.12,[.36,.30,.42],[.17,.20,.40],[.06,.10,.26],[.40,.40,.54],[.26,.23,.36],[.62,.25,.20]],
  [ .02,[.94,.64,.44],[.56,.51,.62],[.20,.30,.53],[.55,.52,.62],[1.10,.60,.30],[1.,.42,.15]],
  [ .16,[.94,.84,.71],[.55,.68,.83],[.19,.38,.68],[.64,.65,.70],[1.34,1.02,.68],[.75,.42,.16]],
  [ .42,[.79,.87,.93],[.40,.61,.86],[.12,.31,.64],[.70,.72,.76],[1.16,1.10,1.0],[0,0,0]]]
export const WEATHER={
  clear:{cov:.40,grey:0,rain:0,snow:0,fog:0,dark:0,storm:0},
  cloudy:{cov:.86,grey:.55,rain:0,snow:0,fog:.05,dark:.06,storm:0},
  rain:{cov:.97,grey:.9,rain:.7,snow:0,fog:.32,dark:.13,storm:0},
  storm:{cov:1,grey:.95,rain:1,snow:0,fog:.4,dark:.36,storm:1},
  snow:{cov:.92,grey:.75,rain:0,snow:1,fog:.42,dark:.03,storm:0},
  fog:{cov:.5,grey:.65,rain:0,snow:0,fog:1,dark:.04,storm:0}}
export const TIMES={auto:'Day goes by',real:'Real time there',morning:'Morning',noon:'Noon',evening:'Evening',night:'Night'}
export const WNAMES={auto:'Changing',real:'Real weather there',clear:'Sunny',cloudy:'Cloudy',rain:'Rain',storm:'Storm',snow:'Snow',fog:'Fog'}
export const SEASONS={summer:'Summer',real:'Real season there',spring:'Spring',autumn:'Autumn',winter:'Winter'}
// how much autumn, blossom and frost the leafy trees show. Real: by today's date, half a year later south of the equator, none in the tropics
export function seasonOf(v,lat,D){if(v==='autumn')return[1,0,0];if(v==='spring')return[0,1,0];if(v==='winter')return[0,0,1];if(v!=='real')return[0,0,0]
  const y=(((D-Date.UTC(D.getUTCFullYear(),0,1))/864e5/365.25+(lat<0?.5:0))%1+1)%1,up=(a,b,c,d,x)=>ss(a,b,x)*(1-ss(c,d,x)),k=ss(22,33,Math.abs(lat));return[up(.71,.78,.87,.92,y)*k,up(.23,.28,.35,.40,y)*k,Math.max(ss(.88,.95,y),1-ss(.15,.22,y))*k]}
const HOUR={morning:6.75,noon:12.6,evening:17.45,night:22.5}
const load=()=>{try{return JSON.parse(PD.Sky||'{}')}catch(e){return{}}}
export function makeSky({noFlash,onLive,onBolt}){
  const sv=load(),s={time:TIMES[sv.time]?sv.time:'auto',weather:WNAMES[sv.weather]?sv.weather:'auto',season:SEASONS[sv.season]?sv.season:'summer',hour:9.6,now:'clear',next:75,wind:null,sea:null,windNow:[7,3],live:null,liveAt:null,liveT:-1e9,day:0,ms:Date.now(),lon0:null,tide:null,tz:null,
    w:{...WEATHER.clear},wet:0,cover:0,bow:0,flash:0,boltIn:4,first:1}
  s.save=()=>{try{PD.Sky=JSON.stringify({time:s.time,weather:s.weather,season:s.season})}catch(e){}}
  s.set=(k,v)=>{s[k]=v;if(k==='weather'){s.next=v==='auto'?20:0;s.liveT=-1e9;if(v==='real')s.live=null;if(v!=='auto'&&v!=='real')s.now=v}s.save()}
  const pick=(lat,high)=>{const m=new Date().getMonth(),win=lat>=0?m>10||m<2:m>4&&m<8,cold=Math.abs(lat)>62||high>1500||win&&Math.abs(lat)>38,l=[['clear',46],['cloudy',17],['rain',cold?5:15],['storm',cold?2:7],['fog',5],['snow',cold?16:0]].filter(q=>q[0]!==s.now)
    let r=Math.random()*l.reduce((a,b)=>a+b[1],0);for(const[k,v]of l)if((r-=v)<=0)return k;return'clear'}
  const code=c=>c<2?'clear':c<4?'cloudy':c<50?'fog':c<68||c>79&&c<83?'rain':c<87?'snow':'storm'
  async function live(lat,lon){s.liveT=performance.now();s.liveAt=[lat,lon];try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=weather_code,temperature_2m,snow_depth,wind_speed_10m,wind_direction_10m,cloud_cover&wind_speed_unit=ms`);if(!r.ok)throw 0;const c=(await r.json()).current;s.live=code(c.weather_code);s.temp=c.temperature_2m;s.lying=c.snow_depth>.02;s.windL=[c.wind_speed_10m,c.wind_direction_10m];s.covL=c.cloud_cover/100;s.seaL=null;fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=wave_height,wave_direction,sea_surface_temperature,ocean_current_velocity,ocean_current_direction`).then(r=>r.json()).then(j=>{const q=j.current;if(q&&q.wave_height!=null)s.seaL={h:q.wave_height,dir:q.wave_direction,t:q.sea_surface_temperature,cv:q.ocean_current_velocity,cd:q.ocean_current_direction}}).catch(()=>{});if(s.weather==='real')s.now=s.live;onLive?.(true)}catch(e){if(s.weather==='real'){s.now='clear';onLive?.(false)}}}
  s.moonName=()=>moonName(s.age)
  // the sea level hour by hour, yesterday to tomorrow, from Open-Meteo. It holds the tide and what the wind does. No answer inland
  let tT=-1e9,tAt=null,tide=null;async function sea(lat,lon){tT=performance.now();tAt=[lat,lon];try{const j=await(await fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&hourly=sea_level_height_msl&past_days=1&forecast_days=2&timeformat=unixtime`)).json(),h=j.hourly,v=h?.sea_level_height_msl;if(!v||v.filter(q=>q!=null).length<30){tide=null;return}
    const w=v.map((q,i)=>q??v[i-1]??v.find(z=>z!=null));tide={t0:h.time[0]*1000,v:w,lo:Math.min(...w),hi:Math.max(...w)}}catch(e){tide=null}}
  const level=t=>{const x=cl((t-tide.t0)/36e5,0,tide.v.length-1.001),i=Math.floor(x),f=x-i,k=(1-Math.cos(f*Math.PI))/2;return tide.v[i]*(1-k)+tide.v[i+1]*k}
  function tides(dt,lat,lon,alt,ground){const p=performance.now(),far=!tAt||Math.hypot(lat-tAt[0],(lon-tAt[1])*Math.cos(lat/57.3))>.25;if(alt<9000&&ground<150&&p-tT>(far?9000:18e5))sea(lat,lon);if(far&&tAt&&Math.hypot(lat-tAt[0],lon-tAt[1])>1)tide=null
    if(!tide||tide.hi-tide.lo<.08){s.tide=null;return}
    const now=Date.now(),t=s.time==='real'?now:now-now%864e5+(s.hour-lon/15)*36e5,L=level(t),R=tide.hi-tide.lo,k=cl((L-tide.lo)/R),up=level(t+6e5)>L;let nx=null;for(let q=1;q<54&&!nx;q++){const a=level(t+q*9e5-9e5),b=level(t+q*9e5),c=level(t+q*9e5+9e5);if(up?b>=a&&b>c:b<=a&&b<c)nx=t+q*9e5}
    const o=s.tide;s.tide={k:o&&!s.first?o.k+(k-o.k)*(1-Math.exp(-dt/1.5)):k,range:R,up,next:nx,above:L-tide.lo}}
  // which clock the people there use
  let zT=-1e9,zAt=null;async function zone(lat,lon){zT=performance.now();zAt=[lat,lon];try{const j=await(await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&timezone=auto&current=is_day`)).json();s.tz=Number.isFinite(j.utc_offset_seconds)?j.utc_offset_seconds:null}catch(e){s.tz=null}}
  const zones=(lat,lon,space)=>{const p=performance.now(),d=zAt?Math.hypot(lat-zAt[0],(lon-zAt[1])*Math.cos(lat/57.3)):99;if(d>8)s.tz=null;if(s.time==='real'&&space<.5&&p-zT>(d>1?9000:36e5))zone(lat,lon)}
  // lat, lon in degrees; up: metres above sea; calm: a fair noon for the photos and inside the halls
  s.step=(dt,{lat,lon,alt,ground,space,calm})=>{
    // the clock: real minutes, a day that runs fast, or a fixed time. s.ms is the moment the sky shows
    const now=Date.now(),H=lon/15,real=s.time==='real',auto=s.time==='auto',day0=now-now%864e5
    // the date: today, or the middle of the season that is picked, on this half of the globe
    const when=()=>{if(s.season==='real')return day0;const Y=new Date(now).getUTCFullYear(),q={spring:[3,20],summer:[6,5],autumn:[9,20],winter:[0,10]}[s.season]||[6,5];return Date.UTC(Y,(q[0]+(lat<0?6:0))%12,q[1])}
    if(real){s.hour=((now/36e5+H)%24+24)%24;s.ms=now}
    else if(auto){if(space>.3&&s.lon0!=null){const d=lon-s.lon0-360*Math.round((lon-s.lon0)/360);if(Math.abs(d)<40)s.hour+=d/15} // from space the globe turns under a sun that stays
      const de=sunAt(s.ms||now)[1],c=-Math.tan(lat*Math.PI/180)*Math.tan(de),L=cl(Math.acos(cl(c,-1,1))*24/Math.PI,5,19),up=(s.sunU??1)>-.03;s.hour+=dt*(up?L/520:(24-L)/200);if(s.hour>=24){s.hour-=24;s.day++}else if(s.hour<0){s.hour+=24;s.day--}}
    else if(HOUR[s.time]){let d=HOUR[s.time]-s.hour;d-=24*Math.round(d/24);s.hour+=s.first?d:Math.sign(d)*Math.min(Math.abs(d),dt*7);s.hour=(s.hour+24)%24}
    s.lon0=lon;if(!real)s.ms=when()+s.day*864e5+(s.hour-H)*36e5
    const S0=sunAt(s.ms),M0=moonAt(s.ms),T1=local(S0,s.ms,lat,lon),mo=local(M0,s.ms,lat,lon,6378/M0[3]);s.sunT=T1;s.age=moonAge(s.ms);s.true=real||auto
    let[e,n,u]=T1;if(!s.true){const a=(s.hour-6)/12*Math.PI;e=Math.cos(a);u=Math.sin(a)*.86;n=(lat<0?1:-1)*.5;const l=Math.hypot(e,n,u);e/=l;n/=l;u/=l} // fixed times have the same friendly light everywhere
    s.sunU=u
    if(!calm){tides(dt,lat,lon,alt,ground);zones(lat,lon,space)}else s.tide=null
    if(calm)[e,n,u]=[-.55,-.45,.7]
    s.next-=dt;if(s.weather==='auto'&&s.next<=0){s.now=pick(lat,ground);s.next=s.now==='clear'?110+Math.random()*90:55+Math.random()*50}
    if(s.weather==='real'){const t=performance.now(),far=!s.liveAt||Math.hypot(lat-s.liveAt[0],(lon-s.liveAt[1])*Math.cos(lat/57.3))>.25;if(t-s.liveT>(far?12000:6e5)&&space<.2)live(lat,lon)}
    // the real wind (where it blows from) and the real sea
    const re=s.weather==='real'&&!calm;s.wind=re?s.windL:null;s.sea=re?s.seaL:null;const wv=s.wind?s.wind[0]:5.4,wd=(s.wind?s.wind[1]:247)*Math.PI/180;s.windNow=[-Math.sin(wd)*wv,-Math.cos(wd)*wv]
    const T0=WEATHER[calm?'clear':s.now]||WEATHER.clear,T=re&&s.covL!=null&&T0.rain+T0.snow+T0.fog<.2?{...T0,cov:.06+.92*s.covL}:T0,q=s.first||calm?1:1-Math.exp(-dt/3.2);for(const k in s.w)s.w[k]+=(T[k]-s.w[k])*q
    const above=1-ss(2500,4300,alt),w=s.w,W={};for(const k in w)W[k]=w[k]*above;W.cov=w.cov;W.rain=ss(.25,.7,w.rain)*w.rain*above;W.snow=ss(.4,.95,w.snow)*above // over the clouds the sun always shines
    s.wet+=((w.rain>.4?1:0)-s.wet)*(1-Math.exp(-dt/(w.rain>.4?9:26)));s.cover+=((w.snow>.6||s.weather==='real'&&s.lying?1:0)-s.cover)*(s.first?1:1-Math.exp(-dt/(w.snow>.6?13:20)))
    s.bow+=((s.wet>.35&&w.rain<.35&&u>.1?1:0)-s.bow)*(1-Math.exp(-dt/4))
    // colours for this sun height
    let i=0;while(i<KEYS.length-2&&u>KEYS[i+1][0])i++;const a=KEYS[i],b=KEYS[i+1],t=cl((u-a[0])/(b[0]-a[0])),c=[1,2,3,4,5,6].map(k=>s.real>0?mix(mix(a[k],b[k],t),mix(KREAL[i][k],KREAL[i+1][k],t),s.real):mix(a[k],b[k],t))
    const lum=(c[0][0]*.3+c[0][1]*.5+c[0][2]*.2)*(1-W.dark),g=W.grey,sp=space
    s.fog=mix(mix(c[0].map(v=>v*(1-W.dark)),[.80*lum,.89*lum,.97*lum],g*.9),[.50,.82,1.],sp)
    s.mid=mix(c[1],[.66*lum,.76*lum,.87*lum],g*.88);s.top=mix(c[2],[.54*lum,.65*lum,.79*lum],g*.88)
    s.amb=mix(c[3].map((v,j)=>v*(1-W.dark*[.62,.5,.36][j])),[.70,.70,.70],sp);s.amb=s.amb.map(v=>v*(1+.09*W.snow+.10*g*(1-W.dark*2)));s.key=mix(c[4].map(v=>v*(1-.86*g)),[1,1,1],sp);s.glow=c[5].map(v=>v*(1-g*.8)*(1-sp))
    s.nite=Math.max(1-ss(-.13,.05,u),W.dark>.25?.55:0)*(1-sp);s.stars=(1-ss(-.24,-.05,u))*(1-g)
    s.sun=[e,n,u];s.moon=mo;s.moonK=(1-g*.95)*(1-W.fog*.8)*mix([.42],[1],ss(.05,-.15,u))[0];s.moonUp=mo[2]>.03&&u<-.05;const lit=u>-.05?[e,n,Math.max(u,.24)]:mo[2]>.12?[mo[0],mo[1],Math.max(mo[2],.35)]:[-e,n,Math.max(-u,.35)],l=Math.hypot(...lit);s.light=lit.map(v=>v/l)
    s.sunV=(1-g*.97);s.vis=Math.exp(-3.3*W.fog);s.tint=mix(mix([1,1,1],[1.06,1.09,1.14],g),[.52,.56,.66],Math.min(1,W.dark*2.2));s.grey=g;s.cloud=mix(mix([1,1,1],[.80,.85,.93],g),[.62,.66,.78],W.dark*1.6>1?1:W.dark*1.6).map((v,j)=>v*cl(s.amb[j]+s.key[j]*.3,0,1.12));s.W=W
    // lightning: one soft flash at a time, never close together
    s.flash=s.flash>.01?s.flash*Math.exp(-dt*5.5):0;if(W.storm>.8){s.boltIn-=dt;if(s.boltIn<0){s.boltIn=6+Math.random()*9;const d=900+Math.random()*3200;if(!noFlash)s.flash=.55*(1-d/7000);onBolt?.(d)}}
    if(s.flash){s.amb=s.amb.map(v=>v+s.flash*.5);s.mid=s.mid.map(v=>v+s.flash*.35)}
    s.first=0;return s}
  return s}
