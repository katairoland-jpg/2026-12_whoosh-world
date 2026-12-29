import {PD} from './store.js'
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
  const sv=load(),s={time:TIMES[sv.time]?sv.time:'auto',weather:WNAMES[sv.weather]?sv.weather:'auto',season:SEASONS[sv.season]?sv.season:'summer',hour:9.6,now:'clear',next:75,wind:null,sea:null,windNow:[7,3],live:null,liveAt:null,liveT:-1e9,
    w:{...WEATHER.clear},wet:0,cover:0,bow:0,flash:0,boltIn:4,first:1}
  s.save=()=>{try{PD.Sky=JSON.stringify({time:s.time,weather:s.weather,season:s.season})}catch(e){}}
  s.set=(k,v)=>{s[k]=v;if(k==='weather'){s.next=v==='auto'?20:0;s.liveT=-1e9;if(v==='real')s.live=null;if(v!=='auto'&&v!=='real')s.now=v}s.save()}
  const pick=(lat,high)=>{const m=new Date().getMonth(),win=lat>=0?m>10||m<2:m>4&&m<8,cold=Math.abs(lat)>62||high>1500||win&&Math.abs(lat)>38,l=[['clear',46],['cloudy',17],['rain',cold?5:15],['storm',cold?2:7],['fog',5],['snow',cold?16:0]].filter(q=>q[0]!==s.now)
    let r=Math.random()*l.reduce((a,b)=>a+b[1],0);for(const[k,v]of l)if((r-=v)<=0)return k;return'clear'}
  const code=c=>c<2?'clear':c<4?'cloudy':c<50?'fog':c<68||c>79&&c<83?'rain':c<87?'snow':'storm'
  async function live(lat,lon){s.liveT=performance.now();s.liveAt=[lat,lon];try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=weather_code,temperature_2m,snow_depth,wind_speed_10m,wind_direction_10m,cloud_cover&wind_speed_unit=ms`);if(!r.ok)throw 0;const c=(await r.json()).current;s.live=code(c.weather_code);s.temp=c.temperature_2m;s.lying=c.snow_depth>.02;s.windL=[c.wind_speed_10m,c.wind_direction_10m];s.covL=c.cloud_cover/100;s.seaL=null;fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=wave_height,wave_direction,sea_surface_temperature,ocean_current_velocity,ocean_current_direction`).then(r=>r.json()).then(j=>{const q=j.current;if(q&&q.wave_height!=null)s.seaL={h:q.wave_height,dir:q.wave_direction,t:q.sea_surface_temperature,cv:q.ocean_current_velocity,cd:q.ocean_current_direction}}).catch(()=>{});if(s.weather==='real')s.now=s.live;onLive?.(true)}catch(e){if(s.weather==='real'){s.now='clear';onLive?.(false)}}}
  // lat, lon in degrees; up: metres above sea; calm: a fair noon for the photos and inside the halls
  s.step=(dt,{lat,lon,alt,ground,space,calm})=>{
    if(s.time==='auto'){s.hour+=dt*(s.hour>5.6&&s.hour<18.6?12/520:12/200);if(s.hour>=24)s.hour-=24}else if(HOUR[s.time]){let d=HOUR[s.time]-s.hour;d-=24*Math.round(d/24);s.hour+=s.first?d:Math.sign(d)*Math.min(Math.abs(d),dt*7);s.hour=(s.hour+24)%24}
    let e,n,u;if(s.time==='real'){const D=new Date(),day=(D-Date.UTC(D.getUTCFullYear(),0,0))/864e5,de=-.409*Math.cos(2*Math.PI*(day+10)/365),h=(D.getUTCHours()+D.getUTCMinutes()/60+lon/15-12)*Math.PI/12,f=lat*Math.PI/180;e=-Math.cos(de)*Math.sin(h);n=Math.cos(f)*Math.sin(de)-Math.sin(f)*Math.cos(de)*Math.cos(h);u=Math.sin(f)*Math.sin(de)+Math.cos(f)*Math.cos(de)*Math.cos(h)}
    else{const a=(s.hour-6)/12*Math.PI;e=Math.cos(a);u=Math.sin(a)*.86;n=(lat<0?1:-1)*.5;const l=Math.hypot(e,n,u);e/=l;n/=l;u/=l}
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
    s.sun=[e,n,u];s.moon=[-e,n,-u*.42+.10];const lit=u>-.05?[e,n,Math.max(u,.24)]:[-e,n,Math.max(-u,.35)],l=Math.hypot(...lit);s.light=lit.map(v=>v/l)
    s.sunV=(1-g*.97);s.vis=Math.exp(-3.3*W.fog);s.tint=mix(mix([1,1,1],[1.06,1.09,1.14],g),[.52,.56,.66],Math.min(1,W.dark*2.2));s.grey=g;s.cloud=mix(mix([1,1,1],[.80,.85,.93],g),[.62,.66,.78],W.dark*1.6>1?1:W.dark*1.6).map((v,j)=>v*cl(s.amb[j]+s.key[j]*.3,0,1.12));s.W=W
    // lightning: one soft flash at a time, never close together
    s.flash=s.flash>.01?s.flash*Math.exp(-dt*5.5):0;if(W.storm>.8){s.boltIn-=dt;if(s.boltIn<0){s.boltIn=6+Math.random()*9;const d=900+Math.random()*3200;if(!noFlash)s.flash=.55*(1-d/7000);onBolt?.(d)}}
    if(s.flash){s.amb=s.amb.map(v=>v+s.flash*.5);s.mid=s.mid.map(v=>v+s.flash*.35)}
    s.first=0;return s}
  return s}
