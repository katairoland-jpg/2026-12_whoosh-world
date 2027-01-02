import {makeComic} from './comic.js'
import {LOOK,LKS} from './look.js'
import {MEM,startMemory} from './memory.js'
import {PIC,PICN,picLine} from './quality.js'
import {makePace} from './pace.js'
import {startPerf} from './perf.js'
import PAINT from '../data/colours.json'
import {makeStars} from './stars.js'
import{HU,L as _L,T as _t,num,dec,LOC}from'./i18n.js'
import{makePlay}from'./play.js'
import{PD}from'./store.js'
import{makeUnlock}from'./unlock.js'
import{makeReport,device,noPicture}from'./report.js'
import{makeSky,TIMES,WNAMES,SEASONS,seasonOf}from'./sky.js'
import{makeLife}from'./life.js'
import{photoOf,COURSES,makeRace,countrySpots}from'./guide.js'
import{shapes,countries}from'./countries.js'
import * as THREE from 'three'
import {makeClouds,noiseTex} from './clouds.js'
import {makeFirst} from './view.js'
import {makeNight} from './night.js'
import {R,C,EX,DEG,latOf,lonOf,mxOf,myOf,dirOf,basisOf,hash} from './geo.js'
import {markInfo,buildMark} from './landmarks.js'
import {makeHero} from './hero.js'
import {ARENAS,FLOOR,dress} from './arenas.js'
import {makePhotos} from './photos.js'
import {makeSat,satUniforms,SATGL} from './sat.js'
import {RINKS} from './features.js'
import {at as countryAt,Rinks,loadRinks,near as rinksNear,visit as markSeen,visited} from './rinks.js'
import world from '../data/world.json' // build.mjs stores its lines as steps from point to point, here they are whole again
import {RU,REAL,NEARK,SKYL,ENV} from './real.js'
import {makeDrive} from './drive.js'
import {makeDiscover} from './discover.js'
import {makeMirror} from './mirror.js'
import {BANKT} from './shore.js'
import {makeFalls} from './falls.js'
import {makeFlowers} from './flowers.js'
import {makeWild} from './wild.js'
import workerSrc from 'worker-src'

// shapes that cross the date line are unrolled and drawn on both sides, otherwise they smear across the whole map
for(const k of['land','lakes','borders','ice'])world[k]=world[k].flatMap(a=>{let o=0,hit=false;const b=a.slice();for(let i=2;i<a.length;i+=2){const d=a[i]-a[i-2];if(Math.abs(d)>9000){o-=Math.sign(d)*18000;hit=true}b[i]=a[i]+o}if(!hit||k!=='borders'&&Math.abs(b[b.length-2]-b[0])>200)return[a];return[-18000,0,18000].map(s=>b.map((v,i)=>i%2?v:v+s))})
/* ===== settings ===== */
const Q=new URLSearchParams(location.search)
const TOUCH=matchMedia('(pointer:coarse)').matches||Q.has('touch')
const LOW=Q.get('q')==='low'||(TOUCH&&Q.get('q')!=='high')

const CFG={ov:Q.get('ov')??undefined,ba:Q.get('ba')??undefined,tilejson:Q.get('tilejson')||'https://tiles.openfreemap.org/planet',elev:Q.get('elev')||'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',search:'https://photon.komoot.io/api/'}
startMemory(LOW) // before anything large is made
// behind: ground behind you is coarser on phones, it is the largest part of the memory and nobody sees it
const G=LOW?[{K:1.35,S:384,zmax:20,detail:1500,small:240,trees:13000,far:1700,nodes:230,dpr:2,clouds:150,behind:.7,map:60,nw:3},
  {K:1.25,S:320,zmax:20,detail:1000,small:200,trees:8000,far:1300,nodes:150,dpr:1.5,clouds:110,behind:.55,map:36,nw:2},
  {K:1.1,S:256,zmax:19,detail:700,small:160,trees:5000,far:1000,nodes:110,dpr:1.25,clouds:80,behind:.5,map:24,nw:1}][MEM.lv]:{K:1.8,S:512,zmax:21,detail:3300,small:460,trees:52000,far:5200,nodes:480,dpr:2,clouds:420,behind:1,map:90,nw:10}
// mesh cells per ground tile: the height data has about 26 m between points, finer cells would only cost time
// Close to you the land needs cells of 1.6 m (3.3 m at zoom 18), or a road cut into a hillside gets lost between two corners (src/level.js)
const Nz=z=>z>20?8:z===20?16:z===19?32:z===18?LOW?16:32:z>15?LOW||z<17?16:32:LOW?24:32
// top speed of the four steps of the lever in m/s: walking pace, 300 km/h, 9,000 km/h and once around the planet in 3 minutes. Higher up the first three get faster, or nothing would move. S.gear is 0 to 3
const LAP=180,GLOBE_V=C/LAP,STEPV=[10/3.6,300/3.6,2500,GLOBE_V],stepV=(h=S.alt-S.gnd)=>S.gear===3?GLOBE_V:Math.min(GLOBE_V/2,STEPV[S.gear]*Math.pow(1+Math.max(0,h-1000)/2600,.85))
const $=s=>document.querySelector(s)
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mixn=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>mul(a,1/(len(a)||1))
const rot=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a),x=cross(k,v),d=dot(k,v)*(1-c);return[v[0]*c+x[0]*s+k[0]*d,v[1]*c+x[1]*s+k[1]*d,v[2]*c+x[2]*s+k[2]*d]}
const V3=a=>new THREE.Vector3(a[0],a[1],a[2])

/* ===== renderer ===== */
THREE.ColorManagement.enabled=false
const ren=(()=>{try{return new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',canvas:$('#c')})}catch(e){noPicture($);throw e}})();ren.outputColorSpace=THREE.LinearSRGBColorSpace
// Near things first, then the ground, the sky last: what is hidden behind a house is never painted. so: group (0 houses, 1 trees, 2 the rest, 3 sky), sk: distance
ren.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||(a.object.so??2)-(b.object.so??2)||(a.object.sk||0)-(b.object.sk||0)||a.id-b.id)
let dpr=Math.min(devicePixelRatio||1,G.dpr);ren.setPixelRatio(dpr)
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.8,1e7);scene.matrixWorldAutoUpdate=true
// The picture's size comes from the page layout, never from innerWidth: on iPhones that one shrinks when the page is zoomed
let VW=1,VH=1;const resize=()=>{const c=ren.domElement,w=c.clientWidth||document.documentElement.clientWidth,h=c.clientHeight||document.documentElement.clientHeight;if(!w||!h||w===VW&&h===VH)return;VW=w;VH=h;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
for(const e of['resize','orientationchange','pageshow'])addEventListener(e,()=>{resize();setTimeout(resize,350)});new ResizeObserver(resize).observe(ren.domElement);resize()
// No page zoom: iPhones ignore the viewport rule, and two thumbs on the sticks are a pinch for them. A page that is zoomed already is set back
{const vv=window.visualViewport,big=()=>!!vv&&vv.scale>1.03,meta=document.querySelector('meta[name=viewport]'),rule=meta.content
  // a newly opened address always starts unzoomed, a reload may not
  const once=()=>{try{const o=sessionStorage.whooshFit;sessionStorage.whooshFit='1';return o}catch(e){return 1}},fresh=()=>{const u=new URL(location.href);u.searchParams.set('fit',Date.now().toString(36));location.replace(u)};$('#fit').onclick=fresh
  if(/[?&]fit=/.test(location.search)){const u=new URL(location.href);u.searchParams.delete('fit');history.replaceState(null,'',u)}
  let tm=0,tries=0
  for(const t of['gesturestart','gesturechange'])document.addEventListener(t,e=>{if(!big())e.preventDefault()},{passive:false})
  document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.cancelable&&!big())e.preventDefault()},{passive:false});document.addEventListener('dblclick',e=>e.preventDefault())
  const back=()=>{document.documentElement.classList.toggle('zoomed',big());$('#fit').hidden=!(big()&&tries>1);if(!big()){tries=0;return}if(tries++>1){if(document.body.dataset.mode==='menu'&&!once()){fresh()}return}meta.content='width=device-width,initial-scale=1,minimum-scale=1,viewport-fit=cover';setTimeout(()=>{meta.content=rule;scrollTo(0,0);resize();setTimeout(back,500)},80)}
  if(vv){vv.addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(back,300)});setTimeout(back,400)}}

/* ===== shared look ===== */
const U={uSun:{value:new THREE.Vector3()},uUp:{value:new THREE.Vector3()},uFog:{value:new THREE.Color('#bfeaff')},uFogV:{value:3e4},uT:{value:0},uDip:{value:0},uSpace:{value:0},uSnow:{value:2400},uCamDir:{value:new THREE.Vector3()},
  uAmb:{value:new THREE.Vector3(.7,.7,.7)},uKey:{value:new THREE.Vector3(1,1,1)},uNite:{value:0},uCov:{value:0},uWet:{value:0},uRain:{value:0},uWind:{value:1},uWv:{value:new THREE.Vector3()},uAx:{value:new THREE.Vector3()},uAz:{value:new THREE.Vector3()},
  uMr:{value:null},uMrM:{value:new THREE.Matrix4()},uMrK:{value:0},uMrH:{value:0},uClp:{value:new THREE.Vector2()},uMid:{value:new THREE.Vector3(.3,.74,1)},uTop:{value:new THREE.Vector3(.1,.55,.98)},uGlow:{value:new THREE.Vector3()},uSunD:{value:new THREE.Vector3()},uMoonD:{value:new THREE.Vector3()},uMoonL:{value:new THREE.Vector3(1,0,0)},uMoonK:{value:0},uDay:{value:0},uTd:{value:new THREE.Vector2(.5,0)},uSunV:{value:1},uStars:{value:0},uBow:{value:0},uCl:{value:new THREE.Vector3(1,1,1)},uNz:{value:noiseTex()},uCs:{value:new THREE.Vector2()},uCv:{value:new THREE.Vector3()},uSkA:{value:new THREE.Vector3()},uClr:{value:new THREE.Vector2(.22,.36)},uRf:{value:null},uPV:{value:new THREE.Matrix4()},uRfK:{value:0},uMist:{value:0},uSea:{value:new THREE.Vector3()},uHzG:{value:new THREE.Vector4()},uHzB:{value:new THREE.Vector3()},uHzX:{value:new THREE.Vector3()},uHzY:{value:new THREE.Vector3()},...RU}
// Air: near ridges stay clear, far ones turn blue, the last ones melt into the horizon. With a low sun the air on its side glows, exactly like the sky behind it.
// hzS: 1 when this pixel looks towards the sun, 0 away from it. The direction comes from the pixel's place on the screen, so no shader has to pass it on.
const FOG=`uniform vec3 uFog,uHzB,uHzX,uHzY;uniform vec4 uHzG;uniform float uFogV;float hzS(){vec3 p=vec3(1.,gl_FragCoord.xy);float x=dot(uHzX,p),y=dot(uHzY,p),s=x*inversesqrt(x*x+y*y+1e-9)*.5+.5;s*=s;return s*s;}
  vec3 hz(float s){return mix(uFog,uHzG.rgb+uFog*.45,uHzG.a*s);}
  vec3 fog(vec3 c,float d){float q=d/uFogV;if(q<.004)return c;float s=hzS();q*=1.+1.1*uHzG.a*s;return mix(c,mix(hz(s),uHzB,.7*exp(-1.6*q)*(1.-.7*uHzG.a*s)),1.-exp(-pow(q,1.7)-(.07+.26*uHzG.a)*q));}`
// shadows of the clouds, drifting over land, houses and trees
const CSH=`uniform sampler2D uNz;uniform vec2 uCs;uniform vec3 uCv,uAx,uAz;vec2 lat(vec2 q,float a,float b){return vec2(q.x*a-q.y*b,q.x*b+q.y*a)/133000.;}
  // lat: the picture turned and scaled by whole numbers, so it still closes after 133 km. A slow second picture bends the first one and makes
  // some regions cloudier, or the same shadow would come back every few kilometres
  float csh(vec3 w){vec2 q=vec2(dot(w,uAx),dot(w,uAz))+uCs;vec4 b=textureLod(uNz,lat(q,4.,3.),3.),e=textureLod(uNz,lat(q,-7.,5.)+.37,3.);float v=textureLod(uNz,lat(q,17.,8.)+(vec2(b.r,e.g)-.5)*.75,0.).r*.72+textureLod(uNz,lat(q,-35.,61.)+(vec2(e.r,b.g)-.5)*.5,0.).g*.28;return 1.-uCv.x*smoothstep(0.,.09,v-uCv.y-(e.r+b.g-1.)*.30);}`
const TOON=`uniform vec3 uSun,uAmb,uKey;vec3 toon(vec3 n){float d=dot(n,uSun);return uAmb+uKey*(.24*smoothstep(.02,.14,d)+.14*smoothstep(.55,.68,d));}`
const noFlow=new THREE.DataTexture(new Uint8Array([128,128,0,0]),1,1);noFlow.needsUpdate=true
const terrainMat=(map,n)=>{const m=C/2**n.z*.7;return new THREE.ShaderMaterial({uniforms:{...U,map:{value:map},uO:{value:new THREE.Vector2(n.x*m%512,n.y*m%512)},uM:{value:m},uFl:{value:n.fl||noFlow},uFlK:{value:n.fl?1:0},uOc:{value:n.sea?1:0},...satUniforms()},
  vertexShader:`attribute float hh;varying vec2 vUv;varying vec3 vN;varying float vD,vH;varying vec3 vP;
#ifdef HOLES
varying vec3 vQ;
#endif
void main(){vUv=uv;
#ifdef HOLES
vQ=position;
#endif
vN=normal;vH=hh;vec4 m=modelViewMatrix*vec4(position,1.);vD=length(m.xyz);vP=mat3(modelMatrix)*position+modelMatrix[3].xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform sampler2D map;uniform float uT,uSnow,uM,uCov,uWet,uRain;uniform vec2 uO;uniform vec3 uUp;varying vec2 vUv;varying vec3 vN,vP;varying float vD,vH;${FOG}${TOON}${CSH}uniform vec3 uWv;uniform vec3 uSea;${SATGL}${REAL}${ENV}uniform sampler2D uRf;uniform mat4 uPV;uniform float uRfK,uNite;
  float H(vec2 i,float P){i=mod(i,P);vec3 q=fract(vec3(i.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float N(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i,P),H(i+vec2(1.,0.),P),f.x),mix(H(i+vec2(0.,1.),P),H(i+vec2(1.,1.),P),f.x),f.y);}
  // when the picture is larger than its pixels, sample it along smooth curves (Catmull-Rom), so edges stay crisp without steps
  vec4 tex(vec2 uv){vec2 S=vec2(textureSize(map,0)),q=uv*S,fw=fwidth(q);vec4 c0=texture2D(map,uv);float mg=smoothstep(.85,.6,max(fw.x,fw.y));if(mg<=0.)return c0;
    vec2 t1=floor(q-.5)+.5,f=q-t1,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,p0=(t1-1.)/S,p3=(t1+2.)/S,p12=(t1+w2/w12)/S;
    vec4 r=textureLod(map,vec2(p12.x,p0.y),0.)*w12.x*w0.y+textureLod(map,vec2(p0.x,p12.y),0.)*w0.x*w12.y+textureLod(map,p12,0.)*w12.x*w12.y+textureLod(map,vec2(p3.x,p12.y),0.)*w3.x*w12.y+textureLod(map,vec2(p12.x,p3.y),0.)*w12.x*w3.y;
    r/=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;return mix(c0,clamp(r,0.,1.),mg);}
  // small strokes scattered on the ground, sharp at any distance because they are computed, not stored
  float dab(vec2 p,float s,float w,float l,float keep){vec2 q=p*s,i=floor(q),f=fract(q)-.5;float P=512.*s,a=H(i,P)*6.28,h=H(i+7.,P);f-=(vec2(H(i+3.,P),H(i+5.,P))-.5)*.5;float c=cos(a),d=sin(a);vec2 r=vec2(f.x*c-f.y*d,f.x*d+f.y*c);return step(h,keep)*(1.-smoothstep(.65,1.,length(r/vec2(w,l))));}
  // bare rock: layers, ledges with a shadow under them, upright cracks, moss where it is not too steep. x,y,z colour, w how far it stands out
  vec4 rk1(vec2 q){float b=texture2D(uNz,q*vec2(8.,11.)/512.).r,m=texture2D(uNz,q*vec2(41.,27.)/512.+.3).r,f=texture2D(uNz,q*vec2(170.,150.)/512.).g,y=q.y+(b-.5)*60.+(m-.5)*5.+(texture2D(uNz,q*vec2(1.,2.)/512.+.7).r-.5)*130.,s=texture2D(uNz,vec2(y*.0031,.31+b*.05)).r*.6+texture2D(uNz,vec2(y*.0073,.83)).r*.4,t=texture2D(uNz,vec2(y*.0137,.62+b*.09)).g*.5+texture2D(uNz,vec2(y*.0223,.17)).g*.5;
    float c=texture2D(uNz,q*vec2(57.,8.)/512.+vec2(f*.02,.11)).r,cr=(1.-smoothstep(.008,.045,abs(c-.5)))*smoothstep(.44,.60,m*.6+f*.4);return vec4(1.+(s-.5)*.75+(t-.5)*.65+(m-.5)*.40+(f-.5)*.24,cr,m*.95+f*.22+t*.6-cr*.10,s);}
  vec4 rocky(vec3 g,vec2 p,vec3 n,float up){float z=vH*1.35,ex=abs(dot(n,uAx)),k=smoothstep(.35,.65,ex/(ex+abs(dot(n,uAz))+1e-3));vec4 r=mix(rk1(vec2(p.x,z)),rk1(vec2(p.y+90.,z)),k);float near=1.-smoothstep(700.,2600.,vD),m2=texture2D(uNz,p/64.).r;
    float warm=smoothstep(.10,.26,g.r-g.b)*smoothstep(.06,.0,g.g-g.r);vec3 c=mix(mix(vec3(.66,.64,.63),vec3(.77,.74,.69),smoothstep(.35,.65,r.w)),mix(vec3(.80,.47,.32),vec3(.95,.79,.60),smoothstep(.40,.60,r.w)),warm);c*=clamp(mix(1.+(r.x-1.)*.6,r.x,near),.68,1.28)*(1.-.42*r.y*near);
    float ms=(1.-warm)*smoothstep(.38,.64,up+(m2-.5)*.5)*smoothstep(2300.,1500.,vH)*(1.-uCov);c=mix(c,vec3(.43,.57,.29)*clamp(r.x,.7,1.2),ms*.6);return vec4(c,r.z);}
  float bare(vec3 c,float land,float up){return land*smoothstep(.22,.72,max(max(smoothstep(.90,.72,up)*smoothstep(250.,900.,vH)*.85,smoothstep(.66,.50,up)*.92),(1.-smoothstep(.035,.075,distance(c,vec3(.725,.694,.671))))*step(c.b,c.g+.002)*smoothstep(.985,.93,up)*.9));}
  // the river runs: streaks and foam move downstream. xy direction, z how much river
  uniform sampler2D uFl;uniform float uFlK;vec3 riv(vec2 uv){if(uFlK<.5)return vec3(0.);vec4 f=texture2D(uFl,uv);vec2 d=f.xy*2.-1.;float l=length(d);return vec3(d/max(l,.05),smoothstep(.02,.30,f.b)*smoothstep(.25,.6,l));}
  float strk(vec2 q,vec2 d,float s,float P,float L){return(N(q*s,P)+N((q+d*L)*s,P)+N((q-d*L)*s,P)+N((q+d*L*2.)*s,P))*.25;}
  float runs(vec2 p,vec2 d,float s,float P,float L,float v){float T=L*6./v,a=fract(uT/T),b=fract(a+.5);return mix(strk(p-d*v*T*(a-.5),d,s,P,L),strk(p+37.-d*v*T*(b-.5),d,s,P,L),abs(a*2.-1.));}
  // foam along the banks: a soft copy of the map tells how near the land is
  float bank(vec2 uv,vec2 p,vec3 f){float t=float(textureSize(map,0).x)/uM,l=log2(max(5.*t,1.));vec3 s=textureLod(map,uv,l).rgb;float b=smoothstep(.08,.30,distance(s,vec3(.11,.706,.96)));return b*smoothstep(.44,.62,f.z>.05?runs(p,f.xy,.625,320.,1.2,1.7):N(p*.625+uT*vec2(.12,.09),320.));}
  // the open sea is never one colour: great currents, patches of a few kilometres, and smaller ones inside them. Taken from the place on the globe, so nothing repeats in view
  vec3 seaT(vec3 c,float px){float k=smoothstep(.6,7.,px);if(k<=0.)return c;vec3 d=normalize(uCamR+vP*1.5696e-7);float a=texture2D(uNz,d.xz*9.+d.y*3.).r,b=texture2D(uNz,d.zy*31.-d.x*7.+a*.3).g,e=texture2D(uNz,d.xy*173.+d.z*41.+vec2(b,a)*.6).r,g=texture2D(uNz,d.yz*vec2(611.,-547.)+d.x*233.+vec2(e,b)*.7).g;
    float m=(a-.5)*.8+(b-.5)*.8+(e-.5)*.75+(g-.5)*.45*(1.-smoothstep(12.,60.,px));return mix(c,c*(1.+m*.40)*mix(vec3(1.),vec3(.82,1.07,1.03),smoothstep(.0,.45,(b-.5)+(a-.5))),k);}
  // the shore upside down in the water
  uniform sampler2D uMr;uniform mat4 uMrM;uniform float uMrK,uMrH;// Followed along the mirrored ray: on the level of the picture that is the exact place, and a river that falls or a pond a little higher still shows its own shore
  vec4 mirr(vec2 wv){if(uMrK<.01)return vec4(0.);vec3 v=normalize(vP);vec4 h=uMrM*vec4(vP+(v-2.*dot(v,uUp)*uUp)*(14.+vD*.5),1.);if(h.w<=0.)return vec4(0.);vec2 u=h.xy/h.w+wv*vec2(1.,2.2);float e=smoothstep(14.,7.,abs(vH*1.35-uMrH));vec4 t=texture2D(uMr,clamp(u,0.,1.));return vec4(t.rgb/max(t.a,.01),smoothstep(.25,.75,t.a)*e*uMrK);}
  ${BANKT}
  float tdM=0.; // how much of this spot is sea floor that has fallen dry
  vec3 cart(vec3 c){vec3 n=normalize(vN);float w=1.-smoothstep(.08,.2,distance(c,vec3(.11,.706,.96)));
  float up=dot(n,uUp);float land=1.-w;
  if(uSea.x+uSea.z>.01){float wd=smoothstep(.10,.20,c.g-max(c.r,c.b))*smoothstep(.74,.63,c.g)*smoothstep(1700.,1000.,vH);if(wd>.01){vec2 q=uO+vUv*uM;float a=N(q/9.,57.),b=N(q/64.,8.);c=mix(c,mix(mix(vec3(.93,.60,.14),vec3(.80,.32,.12),smoothstep(.35,.65,a)),vec3(.48,.56,.22),smoothstep(.45,.8,b)*.8),uSea.x*wd*.85);c=mix(c,mix(vec3(.60,.52,.42),vec3(.72,.79,.84),uCov),uSea.z*wd*.6);}}
  {float k=bare(c,land,up);if(k>.01){vec2 q=uO+vUv*uM;c=mix(c,rocky(c,q,n,up).rgb,k);}}
  float s=smoothstep(uSnow-180.,uSnow+320.,vH+up*350.-300.)*land;c=mix(c,vec3(.97,.985,1.),s*smoothstep(.45,.75,up));
  vec2 p=uO+vUv*uM;float px=max(fwidth(p.x),fwidth(p.y));
  if(px<.5&&vD<260.){float gr=smoothstep(.05,.16,c.g-max(c.r,c.b))*land,ng=land-gr,f0=1.-smoothstep(.2,.5,px),f1=1.-smoothstep(.02,.07,px),f2=1.-smoothstep(.012,.035,px);
    c*=1.+((N(p*.25,128.)-.5)*.16*gr+(N(p*.5,256.)-.5)*.05*ng+(N(p*2.,1024.)-.5)*.07*gr)*f0;
    if(f1>0.){if(gr>.01){c=mix(c,c*1.14+.03,dab(p,2.,.07,.36,.8)*f1*gr);c=mix(c,c*.80,dab(p+3.7,1.6,.06,.34,.6)*f1*gr*.8);
        float fl=dab(p,.5,.055,.055,.16)*gr*f1;if(fl>0.){float h=H(floor(p*.5)+11.,256.);c=mix(c,h>.66?vec3(1.):h>.33?vec3(1.,.85,.25):vec3(1.,.55,.75),fl);}}
      if(ng>.01){c*=1.-.09*dab(p,4.,.16,.16,.5)*f2*ng;c=mix(c,min(c*1.06+.02,vec3(1.)),dab(p+9.1,5.,.13,.16,.4)*f2*ng);}}}
  vec3 rf=w>.01&&vD<9000.?riv(vUv):vec3(0.);if(rf.z>.01){float far=(1.-smoothstep(3.,9.,px))*smoothstep(.22,1.1,px+vD*.0005),s=far>0.?runs(p,rf.xy,.0625,32.,20.,12.):.5;c=mix(c,vec3(.62,.90,1.),smoothstep(.50,.60,s)*w*rf.z*far*.75);c=mix(c,vec3(1.),smoothstep(.585,.64,s)*w*rf.z*far*.8);
    if(vD<700.){float g=(1.-smoothstep(120.,700.,vD))*w*rf.z,r=runs(p,rf.xy,.625,320.,1.7,2.6);c=mix(c,vec3(.72,.94,1.),smoothstep(.50,.56,r)*g*.65);c=mix(c,vec3(1.),smoothstep(.60,.655,r)*g*.85);c=mix(c,c*.92,smoothstep(.45,.40,r)*g*.7);}}
  if(w>.01&&vD<420.&&uFlK>.5)c=mix(c,vec3(1.),bank(vUv,p,rf)*w*(1.-smoothstep(150.,420.,vD))*.85);
  if(w>.01&&vD<900.&&rf.z<.99){float f=(1.-smoothstep(25.,520.,vD))*w*(1.-rf.z),v=N(p*.32+uT*vec2(.10,.07),164.)*.62+N(p*.8-uT*vec2(.09,.12),410.)*.38;float ln=max(px*.35,.018);c=mix(c,vec3(.75,.95,1.),(1.-smoothstep(ln*.4,ln*1.6,abs(v-.55)))*.55*f);c=mix(c,c*.93,smoothstep(.42,.38,v)*f*.6);}
  if(w>.01)c=mix(c,seaT(c,px),w);
  float wet=uWet*land*smoothstep(.93,.985,up),pud=0.;if(uWet>.02||uCov>.02){float gg=smoothstep(.05,.16,c.g-max(c.r,c.b)),nn=px<1.5?N(p*.33,170.)*.7+N(p*1.1,564.)*.3:.5;
    c*=1.-.15*uWet*land;pud=wet*(1.-gg)*smoothstep(.735,.765,nn+.10*uWet)*(1.-smoothstep(.4,1.5,px));
    if(pud>0.){vec3 pc=mix(uFog,vec3(.62,.80,.98)*(uAmb+.3),.45);if(uRain>.1&&px<.05){vec2 q=p*1.6,i=floor(q);float h=H(i,820.),t=fract(uT*1.3+h*7.),r=length(fract(q)-.5-(vec2(h,H(i+9.,820.))-.5)*.4);pc+=.20*(1.-smoothstep(.02,.05,abs(r-t*.32)))*(1.-t);}c=mix(c,pc/max(toon(n),vec3(.2)),pud*.72*(1.-.75*uNite));}
    float sn=uCov*land*smoothstep(.55,.8,up);c=mix(c,vec3(.93,.965,1.),sn*clamp(mix(.50,.97,gg)+(nn-.5)*mix(1.1,.2,gg),0.,1.));}
  c*=mix(toon(n),uAmb+uKey*.3,w*.8);
  if(w>.01&&vD<9000.){vec3 v=normalize(-vP);float f=smoothstep(9000.,1500.,vD);vec3 h=normalize(v+uSun);c+=uKey*w*f*.10*smoothstep(.0,1.,pow(max(dot(h,uUp),0.),24.));}
  if(w>.01&&uMrK>.01){vec3 v=normalize(-vP);float wk=1./(1.+vD*.02),fq=1.-smoothstep(.3,1.2,px);vec4 m=mirr((vec2(N(p*.125+uT*.12,64.),N(p*.125-uT*.1+9.,64.))-.5)*.012+(vec2(N(p*.75+uT*.35,384.),N(p*.875-uT*.3,448.))-.5)*(.004+.036*wk)*fq);float F=.20+.66*pow(1.-max(dot(v,uUp),0.),3.);c=mix(c,m.rgb*vec3(.86,.95,1.)+vec3(0.,.02,.04),m.a*F*w*(1.-.55*rf.z));}
  // a low sun colours the water like the sky, and lays a path of glitter on the waves. The sparks are about the same size on the screen at any distance
  if(w>.01){vec3 v=normalize(-vP);float vu=max(dot(v,uUp),0.),ga=uHzG.a;if(ga>.01)c=mix(c,hz(hzS())*.96,w*ga*(.03+.76*pow(1.-vu,5.)));
    float su=smoothstep(-.02,.05,dot(uSunD,uUp))*uSunV*(1.-smoothstep(25000.,60000.,vD));if(su>.01){vec3 h=normalize(v+uSunD);float hu=max(dot(h,uUp),.05),pt=exp(-(1./(hu*hu)-1.)/.034);
      if(pt>.004){vec3 sc=mix(vec3(1.,.97,.86),vec3(1.,.74,.32),ga);vec2 dx=dFdx(p),dy=dFdy(p);float a=length(dx),b=length(dy),lv=log2(max(2.2*pow(max(a,b),.55)*pow(max(min(a,b),1e-4),.45),.45)),l0=floor(lv),on=0.;
        // two sizes of sparks melt into each other. Every size has its own direction, and every spark its own place, size and moment
        for(int z=0;z<2;z++){float L=l0+float(z),ce=exp2(L+1.),an=L*2.4+.6,ca=cos(an),sa=sin(an),wt=z==0?1.-(lv-l0):lv-l0;vec2 q=mat2(ca,sa,-sa,ca)*(p+uT*vec2(.5,.35))/ce,i=floor(q);
          float r=H(i,4096.),r2=H(i+71.,4096.),r3=H(i+133.,4096.),t=uT*(.7+r)+r*9.,g=H(i+floor(t)*17.,4096.);vec2 o=fract(q)-.5-(vec2(r2,r3)-.5)*.56;
          on+=min(1.,wt*1.7)*smoothstep(1.-.75*pt,1.02-.55*pt,g)*sin(fract(t)*3.1416)*(1.-smoothstep(.12+.10*r3,.24+.18*r3,length(o)));}
        c+=w*su*sc*(pt*mix(.04,.30,ga)+on*mix(.55,1.10,ga));}}}
  c+=w*.05*(1.-abs(dot(normalize(vP),uUp)));if(uRfK>.01&&vD<2600.&&up>.93){vec3 v=normalize(vP);float road=land*(1.-smoothstep(.03,.12,c.g-max(c.r,c.b))),nr=1.-smoothstep(1200.,2600.,vD),R0=uRfK*nr*(w*1.0+road*(.13+.72*uWet));
    if(R0>.01){float rp=w*.05+road*(.006+.016*uRain),n1=N(p*.7+uT*.25,358.)-.5,n2=N(p*2.3-uT*.4,1177.)-.5;vec3 rn=normalize(uUp+(uAx*(n1+n2*.5)+uAz*(n2-n1*.5))*rp),rv=reflect(v,rn);float F=mix(.22,.42,w)+mix(.78,.58,w)*pow(1.-max(dot(-v,uUp),0.),2.4);vec3 s=vec3(0.);float a=0.;
      for(int i=0;i<3;i++){float L=max(9.,vD*.75)*(i==0?.55:i==1?1.2:2.8);vec4 h=uPV*vec4(vP+rv*L,1.);vec2 u=h.xy/max(h.w,.001)*.5+.5;float e=step(0.,h.w)*smoothstep(0.,mix(.06,.3,w),u.x)*smoothstep(1.,mix(.94,.7,w),u.x)*smoothstep(1.02,.94,u.y)*step(0.,u.y);s+=texture2D(uRf,clamp(u,0.,1.)).rgb*e;a+=e;}
      float m=(3.-a)*.4*w; /* water mirrors plain sky where the picture ends */ if(a+m>.0)c=mix(c,(s+uHzB*m)/(a+m)*(road>.5?1.15:1.)+c*.12,clamp(R0*F*min((a+m)*.6+m*.3,1.),0.,.92));}}
  if(uCv.x>.01&&vD<40000.)c*=mix(csh(vP),1.,smoothstep(20000.,40000.,vD));
  return fog(c,vD);}
  // the same ground in natural colours: the painted map says what is where, the rest is grass, soil, asphalt and real light
  vec3 natural(vec3 c){vec3 n=normalize(vN);vec2 p=uO+vUv*uM;float px=max(fwidth(p.x),fwidth(p.y)),fr=smoothstep(60.,500.,px),w=1.-smoothstep(.08,.2+.35*fr,distance(c,vec3(.11,.706,.96))),up=dot(n,uUp),land=1.-w,nr=1.-smoothstep(.04,.16,px);
    float gb=c.g-c.b,gn=smoothstep(.05,.15,c.g-max(c.r,c.b)),gold=smoothstep(.22,.32,gb)*(1.-gn),pave=smoothstep(.022,.036,c.b-c.g)*(1.-smoothstep(.10,.16,c.b-c.g))*step(c.g,c.r+.02)*step(c.r,c.g+.045),lt=smoothstep(.045,.060,min(c.r,c.b)-c.g)*(1.-smoothstep(.090,.105,max(c.r,c.b)-c.g))*(1.-smoothstep(.015,.03,abs(c.r-c.b))),wh=smoothstep(.93,.98,min(c.r,min(c.g,c.b))),bei=(1.-gn)*smoothstep(.07,.10,gb)*(1.-smoothstep(.16,.21,gb))*(1.-gold);
    float b1=mix(.5,N(p/37.,14.),1.-smoothstep(9.,26.,px)),b2=mix(.5,N(p/6.,85.3333),1.-smoothstep(1.6,5.,px)),b3=mix(.5,N(p*1.7,870.4),1.-smoothstep(.12,.45,px)),f1=nr>0.?N(p*9.,4608.):.5,f2=nr>0.?N(p*34.,17408.):.5;
    vec3 al=nat(c,.62,.33);vec3 gr=nat(c,.60,.225)*mix(vec3(1.12,1.,.72),vec3(.86,1.,.92),b1);gr*=(.62+.42*b2+.34*b3)*mix(1.,.55+.9*f1*.7+.35*f2,nr);gr=mix(gr,vec3(.145,.115,.070)*(.7+.6*f2),smoothstep(.66,.86,b2*.6+b3*.4)*.45);// the floor of the woods: old leaves between the green
    float wf=gn*(1.-smoothstep(.64,.70,c.g))*nr;if(wf>.01)gr=mix(gr,mix(vec3(.060,.040,.024),vec3(.200,.130,.070),f2*.7+f1*.3),wf*(.45+.45*smoothstep(.35,.65,b2)));al=mix(al,gr,gn);
    al=mix(al,nat(c,.72,.36)*(.7+.35*b2+.3*b3)*mix(1.,.6+.8*f1,nr),gold);
    vec3 yard=mix(vec3(.115,.140,.052)*(.65+.7*b3),vec3(.245,.215,.170)*(.7+.35*f1+.25*f2),smoothstep(.45,.68,b2*.55+b1*.45));al=mix(al,yard,bei);
    al=mix(al,vec3(.075,.076,.080)*(.72+.35*b2+.30*f2)*mix(1.,1.6,smoothstep(.80,.88,c.g)),pave);al=mix(al,vec3(.55)*(.8+.3*f2),wh*land*step(vH,uSnow-400.));al=mix(al,pow(vec3(c.g*1.08,c.g*1.02,c.g*.95),vec3(2.2))*.40*(.72+.3*b2+.26*f2),lt);
    // the bank: grass that thins out, trodden earth, dark wet mud and a few pebbles at the water
    vec2 bq=bankT(c);float bk=bq.y*land;if(bk>.01){float t=bq.x+(b2-.5)*.45+(b3-.5)*.30;vec3 ea=mix(vec3(.150,.118,.074),vec3(.046,.037,.027),smoothstep(.40,.95,t))*(.66+.34*f1+.40*f2);ea=mix(ea,vec3(.21,.20,.18)*(.6+.6*f2),smoothstep(.60,.68,f1)*smoothstep(.45,.8,t)*.7*nr);
      al=mix(al,mix(vec3(.082,.100,.030)*(.62+.42*b2+.34*b3)*mix(1.,.55+.9*f1*.7+.35*f2,nr),ea,smoothstep(.18,.52,t)),bk);}
    // from high up: woods, steppe and mountains tint the land in large soft patches, and flying the greens are calmer than close to the road
    if(uFly>0.){al=mix(al,al*vec3(.90,.80,.76),uFly*gn);float hi=smoothstep(12.,160.,px)*gn*uFly;if(hi>0.){vec3 d=normalize(uCamR+vP*1.5696e-7);float la=abs(d.y),q=texture2D(uNz,d.xz*2.3+d.y).r*.5+texture2D(uNz,d.xy*7.1-d.z).r*.3+texture2D(uNz,d.zy*19.).g*.2;vec3 t=mix(vec3(.030,.055,.020),vec3(.150,.135,.070),smoothstep(.43,.72,q));t=mix(t,vec3(.022,.048,.018),smoothstep(.16,.04,la)*.8);t=mix(t,vec3(.050,.062,.040),smoothstep(.76,.90,la)*.7);t=mix(t,vec3(.17,.145,.11),smoothstep(900.,2600.,vH)*.75);al=mix(al,t,hi*.86);}}
    // the real colours of this very place: from far away the photo itself, near the ground it tints grass, soil and stone
    float ph=0.;if(uSt.w>0.){vec2 sv=uSt.xy+vUv*uSt.z;ph=smoothstep(uSr.x*.10,uSr.x*.5,px)*uSt.w;vec3 q=pow(texture2D(uSat,sv).rgb,vec3(2.2));q=mix(vec3(dot(q,vec3(.25,.65,.10))),q,.94)*uSr.y;q/=1.+.25*q;
      vec3 q2=q;if(ph<1.){q2=pow(textureLod(uSat,sv,1.5).rgb,vec3(2.2))*uSr.y;float D=(.62+.42*b2+.34*b3)*mix(1.,.55+.9*f1*.7+.35*f2,nr);al=mix(al,q2*D,.62*uSt.w*(1.-max(pave,lt))*(1.-wh)*(1.-bei*.5)*(1.-.8*bk));}al=mix(al,q,ph*(1.-.55*max(pave,lt)));}
    if(tdM>0.){float rp=sin(p.x*2.1+p.y*.9+b2*7.)*.5+.5,po=smoothstep(.56,.66,b2*.6+b1*.4);al=mix(al,mix(vec3(.165,.135,.095)*(.72+.30*b2+.22*b3)*mix(1.,.82+.30*rp,1.-smoothstep(.25,1.2,px)),vec3(.085,.105,.115),po*.75),tdM);ph*=1.-tdM;}
    float rk=bare(c,land,up)*(1.-ph*.9)*(1.-tdM);if(rk>.01){vec4 r=rocky(c,p,n,up);al=mix(al,pow(r.rgb,vec3(2.2))*.52*(.8+.4*b3),rk);vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dFdx(r.w)*r1+dFdy(r.w)*r2);n=normalize(max(abs(dt),1e-6)*n-gd*rk*.75*(1.-smoothstep(90.,420.,vD)));}
    float s=max(smoothstep(uSnow-180.,uSnow+320.,vH+up*350.-300.),0.)*land*(1.-ph*.85);al=mix(al,vec3(.82,.86,.92),s*smoothstep(.45,.75,up));float cov=uCov*land*smoothstep(.5,.8,up)*clamp(.75+(b2-.5)*.8,0.,1.);al=mix(al,vec3(.80,.84,.90),cov);
    if(uSea.x>.01)al=mix(al,al*vec3(1.25,.95,.6),uSea.x*gn*(.5-.35*ph));if(uSea.z>.01)al=mix(al,al*vec3(1.35,1.02,.86),uSea.z*gn*(.6-.4*ph));al*=1.-.35*uWet*land;
    if(nr>0.){vec2 e=vec2(.09,0.);float k=N(p*5.,2560.);n=normalize(n+(uAx*(N((p+e.xy)*5.,2560.)-k)-uAz*(N((p+e.yx)*5.,2560.)-k))*nr*.55*(1.-pave)*land);}
    vec3 v=normalize(-vP);float sh=max(shade(vP,uUp),.12*wf)*(uCv.x>.01?csh(vP):1.);vec3 o=lit(al,n,vP,sh,1.);
    // grass against the light glows a little, water shows the sky
    o+=al*uRS*sh*vec3(1.1,1.05,.5)*gn*pow(max(dot(-v,uRL),0.),4.)*.55;
    if(w>.01){float t=uT;vec3 wn=uUp;float wk=1.-smoothstep(200.,1500.,vD);wn+=(uAx*(N(p*.45+t*.5,230.4)+.5*N(p*1.3-t*.7,665.6)-.75)+uAz*(N(p*.5-t*.4,256.)+.5*N(p*1.4+t*.6,716.8)-.75))*mix(.035,.13,wk);if(uWv.z>.05){vec2 k=floor(uWv.xy*9.+.5)*.0122718;float q=dot(p,k)-uT*.75,a=uWv.z*.045*(1.-smoothstep(5.,16.,px));wn+=(uAx*k.x-uAz*k.y)/max(length(k),.01)*cos(q+N(p/32.,16.)*3.)*a;}wn=normalize(wn);vec3 rr=reflect(-v,wn);rr+=uUp*max(0.,.03-dot(rr,uUp));float F=.03+.97*pow(1.-max(dot(v,wn),0.),5.);vec3 hv=normalize(v+uRL);vec3 sk=skyl(normalize(rr));vec4 mm=mirr(vec2(dot(wn,uAx),dot(wn,uAz))*(.045+.09/(1.+vD*.03)));mm.rgb=pow(mm.rgb,vec3(2.2));sk=mix(sk,mm.rgb*mm.rgb*.8+mm.rgb*.55,mm.a);
      vec3 wo=mix(seaT(vec3(.012,.045,.052),px)*(uRA*1.2+uRS*.35),sk,clamp(F+mm.a*.06,0.,.92))+uRS*sh*pow(max(dot(wn,hv),0.),1400.)*9.*(1.-.9*mm.a);vec3 rf=vD<2500.?riv(vUv):vec3(0.);float fo=0.;if(rf.z>.01){fo=smoothstep(.565,.66,runs(p,rf.xy,.625,320.,1.7,2.4))*(1.-smoothstep(200.,900.,vD))*.45;fo+=smoothstep(.575,.66,runs(p,rf.xy,.0625,32.,20.,8.))*.35*smoothstep(.22,1.1,px+vD*.0005);fo*=rf.z;}if(vD<400.&&uFlK>.5)fo=max(fo,bank(vUv,p,rf)*(1.-smoothstep(120.,400.,vD))*.6);fo*=mix(.03,1.,smoothstep(500.,1100.,vH));if(fo>.01)wo=mix(wo,lit(vec3(.62,.66,.66),uUp,vP,sh,1.),fo);o=mix(o,wo,w);}
    return fog(tone(o),vD);}
  // from space: day and night on the globe, with a soft dusk between them
  uniform float uDay,uSpace;vec3 dark(vec3 d){float t=dot(d,uSunD);return mix(vec3(1.),mix(vec3(.27,.31,.55),mix(vec3(1.,.86,.78),vec3(1.),smoothstep(.02,.22,t)),smoothstep(-.14,.06,t)),uDay*smoothstep(.25,.8,uSpace));}
  // the tide. uTd: how high the sea stands between today's lowest (0) and highest (1), and the range in metres.
  // Flats that the map draws inside the sea fall dry in patches, and a strip along soft shores gets wider and narrower. Quays and streets keep their water
  uniform vec2 uTd;uniform float uOc;vec3 tidal(vec3 c){if(uOc<.5||vD>60000.)return c;vec3 W=vec3(.11,.706,.961);float f=(1.-smoothstep(.05,.12,distance(c.rg,W.rg)))*smoothstep(.05,.13,W.b-c.b);vec2 p=uO+vUv*uM;
    // the strip along the shore is painted by the worker: the redder the water, the nearer the land
    float s=(c.r-W.r)*255./44.,st=vD<5000.&&uTd.y>.3&&s>.03?(1.-smoothstep(.02,.06,distance(c.gb,W.gb)))*(1.-smoothstep(2500.,5000.,vD))*smoothstep(12.,3.,vH):0.;
    if(s>.03&&f<.01&&s<1.2)c.r=mix(c.r,W.r,1.-smoothstep(.02,.06,distance(c.gb,W.gb)));if(f<.01&&st<.01)return c;
    float n=N(p/64.,8.)*.62+N(p/16.,32.)*.38,g=N(p*.5,256.);vec3 mud=mix(vec3(.60,.545,.45),vec3(.71,.65,.54),g*.6+n*.4);if(f>.01){float dr=smoothstep(-.05,.07,n-mix(-.1,1.1,uTd.x));c=mix(c,mix(W,mud,dr),f);tdM=f*dr;}
    else{float wd=min(5.+uTd.y*8.,55.)/55.*(1.-uTd.x),dr=st*smoothstep(0.,.06,s-(1.-wd)+(n-.5)*.6*wd-.02);c=mix(c,mud*.95,dr);tdM=dr;}
    return c;}
  ${LKS.ground}uniform vec2 uClp;
  // no land inside a tunnel or a cutting. uHA: one end and half the width, uHB: direction and length, below 0 for a cutting, which is open to the sky
  #ifdef HOLES
  varying vec3 vQ;uniform vec4 uHA[HOLES],uHB[HOLES];uniform vec3 uHU;bool dug(){for(int i=0;i<HOLES;i++){vec3 q=vQ-uHA[i].xyz;float t=dot(q,uHB[i].xyz),L=abs(uHB[i].w);if(t<-.4||t>L+.4)continue;q-=uHB[i].xyz*t;float h=dot(q,uHU);if(h<-1.||uHB[i].w>0.&&h>6.2)continue;q-=uHU*h;if(dot(q,q)<uHA[i].w*uHA[i].w)return true;}return false;}
  #endif
  void main(){
  #ifdef HOLES
  if(dug())discard;
  #endif
  if(uClp.y>.5&&dot(vP,uUp)+dot(vP,vP)*7.85e-8<uClp.x-1.5)discard;vec3 c=tidal(tex(vUv).rgb),o=vec3(0.);if(uClp.y>.5&&distance(c,vec3(.11,.706,.96))<.12)discard;/* in the mirror picture: banks a little lower than the water here too, or a strip of sky lies between shore and reflection. Water itself never */if(uReal<1.)o=${LKS.cart}(c);if(uReal>0.)o=mix(o,natural(c),uReal);o*=dark(normalize(uCamR+vP*1.5696e-7));gl_FragColor=vec4(o,1.);}`})}
const buildMat=(up,grow,dry,home=1)=>new THREE.ShaderMaterial({uniforms:{...U,home:{value:home},up:{value:up},grow,...(dry?{uCov:{value:0}}:{})},side:THREE.DoubleSide,
  vertexShader:`attribute vec4 col;attribute vec3 aux;uniform vec3 up;uniform float grow,uNite;varying vec3 vN,vC,vA,vP,vL;varying float vD,vS;${CSH}void main(){if(aux.z>.21&&aux.z<.25&&uNite<.04){gl_Position=vec4(2.,2.,2.,1.);return;}vN=mat3(modelMatrix)*normal;vC=col.rgb;vA=aux;vL=position;vec3 p=position-up*max(aux.y,0.)*(1.-grow);vec4 m=modelViewMatrix*vec4(p,1.);vD=length(m.xyz);vP=(modelMatrix*vec4(p,1.)).xyz;vS=uCv.x>.01?csh(vP):1.;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform vec3 uUp,uMid,uTop,uSunD;uniform sampler2D uNz;uniform float uNite,uCov,home,uSunV,uT;varying vec3 vN,vC,vA,vP,vL;varying float vD,vS;${FOG}${TOON}uniform vec3 uAx,uAz;${REAL}${SKYL}float glz=0.;
  float H(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec2 W;float box(vec2 p,vec2 a,vec2 b){vec2 s=clamp((p-a)/W+.5,0.,1.)*clamp((b-p)/W+.5,0.,1.);return s.x*s.y;}
  float E(float d,float w){return clamp(d/w+.5,0.,1.);}
  // what a pane or polished metal mirrors: sky, clouds, the sun, and below the horizon the town
  vec3 mir(vec3 r){float e=dot(r,uUp);vec3 k=mix(uFog,mix(uMid,uTop,smoothstep(.25,.9,e)),smoothstep(.0,.30,e));if(e>.02){vec2 q=(r-uUp*e).xz/(e+.35);k=mix(k,(uAmb+uKey*.35)*.98,smoothstep(.50,.66,texture2D(uNz,q*.23).r)*.75);}else k=mix(uFog*.92,vec3(.46,.49,.44)*(uAmb+.25),smoothstep(0.,-.35,e));float s=max(dot(r,uSunD),0.);return k+uKey*uSunV*vec3(1.,.90,.70)*(.35*pow(s,40.)+1.6*smoothstep(.9990,.9996,s));}
  ${LKS.house}void main(){vec3 c=vC,ec=vec3(1.,.80,.42),n=normalize(vN);float t=vA.z,em=0.,B=fract(floor(dot(vC,vec3(17.3,31.7,47.1))*64.+.5)/64.*.999),lit0=0.;vec3 lc=vec3(0.),V=normalize(vP);if(!gl_FrontFacing&&dot(n,V)>0.)n=-n;${LKS.houseRun}
  // the banks of ramps: grass and soil, never one flat colour
  float ea=step(.025,t)*step(t,.045),eg=1.;if(ea>.5){vec2 q=vec2(vL.x+vL.y*.7,vL.z-vL.y*.5);eg=.62+.42*texture2D(uNz,q*.017).r+.34*texture2D(uNz,q*.13).g;c*=mix(1.,eg,.45);}
  if(t>.25&&t<.35){ // cut stone: courses, joints, rain marks
    vec3 a=abs(n);float up=dot(n,uUp);vec2 q=vec2(dot(vL,vec3(1.,0.,1.)*.7071)*1.2,vL.y);q/=vec2(1.7,.78);q.x+=.5*mod(floor(q.y),2.);vec2 fw=max(fwidth(q),vec2(1e-4));float fd=(1.-smoothstep(.18,.5,max(fw.x,fw.y)))*(1.-smoothstep(.5,.8,abs(up)));float big=texture2D(uNz,vec2(q.x*.021+B,q.y*.006)).r;
    c*=.90+.22*big;if(fd>0.){vec2 f=fract(q);vec3 d=c*(.93+.13*H(floor(q)));d*=1.-.20*(1.-E(f.x-.025,fw.x)*E(.975-f.x,fw.x)*E(f.y-.05,fw.y)*E(.95-f.y,fw.y));c=mix(c,d,fd);}c*=mix(.84,1.,smoothstep(-1.,7.,vL.y));}
  else if(t>.35&&t<.45){vec3 k=mir(reflect(V,n));float f=pow(1.-abs(dot(V,n)),3.);c*=.88+.2*texture2D(uNz,vL.xy*.05).g;lit0=.34+.4*f;lc=k*mix(c*1.25,vec3(1.),f*.6);}
  else if(t>.45&&t<.5){vec3 k=mir(reflect(V,n));float f=pow(1.-abs(dot(V,n)),3.);lit0=.82;lc=mix(c*.42*(uAmb+.2),k,.42+.5*f);}
  // roof tiles in rows, each a little different
  if(t>.05&&t<.15){vec2 q=vec2(vA.x/.46,vA.y/.21),fw=max(fwidth(q),vec2(1e-4));float fd=1.-smoothstep(.22,.6,max(fw.x,fw.y));if(fd>0.){float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 f=fract(q);float x=abs(f.x-.5)*2.,lip=.10+.20*x*x;W=fw;vec3 d=c*(.95+.10*f.y)*(.93+.14*H(floor(q)+floor(B*90.)));d*=1.-.24*E(lip-f.y,fw.y);d*=1.-.12*E(.07-(.5-abs(f.x-.5)),fw.x);c=mix(c,d,fd);}}
  if(t>.21&&t<.25){float bl=step(.23,t),id=floor(vA.x);vec2 f=vec2(fract(vA.x),vA.y);vec2 g=(f-vec2(.14,.18))/vec2(.72,.64);float on=step(0.,g.x)*step(g.x,1.)*step(0.,g.y)*step(g.y,1.)*step(.42,H(floor(g*vec2(3.,4.)*.999)+id*7.+floor(B*50.))),edge=1.-step(.07,min(f.y,1.-f.y)),far=smoothstep(.25,.9,fwidth(vA.x)*3.);on=mix(on,.4,far);
    float inv=step(.45,fract(B*7.3+bl*.4)),fl=.93+.07*sin(uT*3.+B*90.)-(B>.9?.5*step(.93,sin(uT*2.3+B*60.)):0.);ec=mix(vC*(.10+1.05*max(on,edge*.8)),vC*(1.-.80*on),inv)*fl;c=ec;em=uNite;}
  else if(t>.15&&t<.25)em=max(uNite,.0);
  if(t<-.5){float h=-t,fl=max(1.,floor(h/8.5+.35));vec2 w=vec2(vA.x,vA.y/h*fl),fw=max(fwidth(w),vec2(1e-4)),f=fract(w);float fade=1.-smoothstep(.25,.7,max(fw.x,fw.y));float hw=.2,x=abs(f.x-.5),top=.66+sqrt(max(0.,hw*hw-x*x))*.55;
    float g=E(hw-x,fw.x)*E(f.y-.2,fw.y)*E(top-f.y,fw.y),r=E(hw+.07-x,fw.x)*E(f.y-.14,fw.y)*E(.66+sqrt(max(0.,(hw+.07)*(hw+.07)-x*x))*.6-f.y,fw.y);float band=step(.94,f.y);
    vec3 d=mix(c,c*.9,band);d=mix(d,min(c*1.15+.05,vec3(1.)),r);d=mix(d,mix(vec3(.27,.36,.66),vec3(.42,.58,.86),f.y),g);em=g*fade*uNite*.85;c=mix(mix(c,vec3(.4,.5,.75),.14),d,fade);c*=mix(.84,1.,smoothstep(-1.,8.,vA.y));}
  if(t>38.){ // high-rise: a glass skin that mirrors the sky, or stone with window bays
    float sto=t>1000.?1.:0.,T=t-1000.*sto,fl=max(1.,floor(T/3.7+.3));vec2 w=vec2(vA.x,vA.y/T*fl),fw=max(fwidth(w),vec2(1e-4));W=fw;float fade=1.-smoothstep(.25,.75,max(fw.x,fw.y));vec2 f=fract(w),id=floor(w);float r=fract(sin(dot(id,vec2(12.9,78.2))+floor(B*40.))*437.5),r2=fract(r*37.);if(sto<.5&&home>.5&&B<.36)sto=1.;
    vec3 tint=B<.45?vec3(.62,.80,1.):B<.62?vec3(.70,.93,.90):B<.80?vec3(1.,.90,.74):vec3(.86,.90,.98);
    if(sto<.5){vec3 pn=normalize(n+(vec3(r,r2,fract(r*91.))-.5)*.030*fade),k=mir(reflect(V,pn));float fr=.46+.54*pow(1.-abs(dot(V,pn)),2.5),pane=E(f.x-.035,fw.x)*E(.965-f.x,fw.x)*E(f.y-.20,fw.y)*E(.985-f.y,fw.y),ver=E(f.x-.035,fw.x)*E(.965-f.x,fw.x);
      vec3 gl=mix(tint*vec3(.15,.20,.27)*(uAmb+.35)*(.8+.5*r2),k*tint*1.02,fr),sp=mix(tint*.42,c,.35)*(uAmb*.75+uKey*.22*max(dot(n,uSun),0.)),mu=mix(vec3(.72,.75,.80),c,.4)*toon(n);float av=.74;
      vec3 d=mix(mix(mu,sp,.55*ver),gl,pane);lc=mix(mix(mix(mu,sp,.6),gl,av),d,fade);lit0=1.;em=mix(.20,step(r,.42)*pane,fade)*uNite*.85;c=vC;}
    else{float pier=E(f.x-.24,fw.x)*E(.76-f.x,fw.x),win=pier*E(f.y-.26,fw.y)*E(.92-f.y,fw.y);vec3 k=mir(reflect(V,n)),st=mix(c,vec3(.84,.78,.68),.72)*(.92+.14*texture2D(uNz,w*.013).r),gl=mix(vec3(.13,.17,.24)*(uAmb+.3)*(.7+.7*r2),k,.30),sd=st*toon(n)*vS;
      vec3 d=mix(sd,sd*.72,pier);d=mix(d,gl,win);d*=1.-.12*E(.05-f.x,fw.x);lc=mix(sd*.70+gl*.24,d,fade);lit0=1.;em=mix(.15,step(r,.40)*win,fade)*uNite*.85;}
    ec=mix(vec3(1.,.80,.46),vec3(1.,.95,.80),step(.5,fract(r*7.)));lc*=mix(.80,1.,smoothstep(-1.,14.,vA.y));}
  else if(t>.5){float fl=max(1.,floor(t/3.4+.3));vec2 w=vec2(vA.x,vA.y/t*fl);vec2 fw=fwidth(w);W=max(fw,vec2(1e-4));float fade=1.-smoothstep(.22,.6,max(fw.x,fw.y));
    vec2 f=fract(w);float row=floor(w.y);float ok=step(0.,w.y)*step(w.y,fl);float r=fract(sin(dot(floor(w),vec2(12.9,78.2)))*437.5);
    bool tall=t>38.;vec3 g=mix(vec3(.23,.42,.72),vec3(.45,.75,.95),step(.62,r));if(r>.93)g=vec3(1.,.86,.42);
    float fr=tall?box(f,vec2(.04,.1),vec2(.96,.86)):box(f,vec2(.2,.2),vec2(.8,.9));float gl=tall?box(f,vec2(.09,.16),vec2(.91,.8)):box(f,vec2(.27,.27),vec2(.73,.83));
    if(row<.5&&fl>2.5&&!tall){fr=box(f,vec2(.08,.0),vec2(.92,.86));gl=box(f,vec2(.15,.0),vec2(.85,.72));c*=.93;}
    vec3 fc=min(c*1.25+.08,vec3(1.)),d=c;float cl=home*(1.-smoothstep(.02,.07,max(fw.x,fw.y))),B2=fract(B*13.7),r2=fract(r*37.),shop=row<.5&&fl>2.5&&!tall?1.:0.,door=0.;
    if(cl>0.&&!tall){ // close up: bricks or plaster, stone foot, shutters, sills, flower boxes, doors, awnings
      vec2 q=vec2(vA.x*3.3/.52,vA.y/.2);q.x+=.5*mod(floor(q.y),2.);vec2 qf=fract(q),qw=max(fwidth(vec2(vA.x*3.3/.52,vA.y/.2)),vec2(1e-4));float bh=H(floor(q)),bk=E(qf.x-.04,qw.x)*E(.96-qf.x,qw.x)*E(qf.y-.09,qw.y)*E(.91-qf.y,qw.y),all=step(B,.28);vec3 wl=c;
      wl=mix(wl,wl*(.90+.14*fract(bh*9.)),bk*max(all,step(.90,bh)));wl=mix(wl,wl*.90+.09,(1.-bk)*all*.8);
      float ft=E(.75-vA.y,fwidth(vA.y));wl=mix(wl,mix(wl,vec3(.72,.68,.74),.55)*(.93+.1*fract(bh*5.)),ft*step(0.,vA.y));wl*=1.-.10*E(.035-abs(f.y-.985),fw.y)*step(.5,row+.6);
      if(shop<.5){float dr=row<.5&&r2>.80?1.:0.;door=dr;
        if(dr>.5){vec3 dc=mix(vec3(.55,.33,.20),mix(vec3(.24,.47,.38),vec3(.70,.25,.22),step(.5,fract(r*91.))),step(.4,fract(r*53.)));wl=mix(wl,fc,box(f,vec2(.27,0.),vec2(.73,.74)));wl=mix(wl,dc,box(f,vec2(.32,0.),vec2(.68,.69)));wl=mix(wl,dc*.82,box(f,vec2(.37,.08),vec2(.63,.30)));wl=mix(wl,vec3(.60,.82,.96),box(f,vec2(.37,.38),vec2(.63,.62)));wl=mix(wl,vec3(1.,.85,.35),1.-smoothstep(.012,.02,length((f-vec2(.64,.34))*vec2(1.,1.))));em=box(f,vec2(.37,.38),vec2(.63,.62))*uNite*.8;fr=0.;gl=0.;}
        else{if(B2>.42&&fl<5.5){vec3 sc=B2>.8?vec3(.28,.60,.48):B2>.6?vec3(.33,.48,.78):vec3(.62,.36,.24);float sh=box(f,vec2(.055,.22),vec2(.19,.88))+box(f,vec2(.81,.22),vec2(.945,.88));wl=mix(wl,sc*(.86+.2*step(.45,fract(f.y*22.))),sh);}
          wl=mix(wl,wl*.78,box(f,vec2(.18,.135),vec2(.82,.165)));wl=mix(wl,fc,box(f,vec2(.17,.165),vec2(.83,.21)));}}
      d=mix(d,wl,cl);}
    d=mix(d,fc,fr*ok);d=mix(d,g,gl*ok);
    if(cl>0.&&!tall&&door<.5){float mu=shop>.5?0.:max(box(f,vec2(.487,.27),vec2(.513,.83)),box(f,vec2(.27,.60),vec2(.73,.622))),sk=smoothstep(.0,.02,.05-abs(fract((f.x+f.y*.7)*1.25+r)-.5))*.5;d=mix(d,min(g+.22,vec3(1.)),gl*ok*sk*cl);
      if(r2<.45&&shop<.5){float cu=E(.10+.05*cos((f.y-.27)*5.)-min(f.x-.27,.73-f.x),fw.x);d=mix(d,mix(vec3(1.,.96,.90),vec3(1.,.80,.76),step(.2,r2)),gl*ok*cu*cl*.92);}
      d=mix(d,fc,mu*ok*cl);
      if(r2>.62&&row>.5&&shop<.5){float bx=box(f,vec2(.22,.11),vec2(.78,.20));d=mix(d,vec3(.66,.38,.25),bx*cl);vec2 q=vec2(f.x*13.,(f.y-.20)*13.);float h=H(floor(vec2(q.x,row*7.+floor(vA.x))));float bl=(1.-smoothstep(.34,.46,length(vec2(fract(q.x)-.5,q.y-.42-.3*h))))*step(.22,f.x)*step(f.x,.78);d=mix(d,vec3(.35,.70,.32),box(f,vec2(.22,.195),vec2(.78,.225))*cl);d=mix(d,h>.6?vec3(1.,.42,.52):h>.3?vec3(1.,.82,.3):vec3(.98,.98,1.),bl*cl);}
      if(shop>.5&&fract(B*5.3)>.3){float s=step(.5,fract(vA.x*4.));vec3 a=mix(vec3(1.,.98,.93),B2>.6?vec3(.92,.30,.27):B2>.3?vec3(.22,.60,.50):vec3(.95,.62,.20),s);float sc=.70-.035*abs(sin(vA.x*12.566));d=mix(d,d*.72,box(f,vec2(0.,.62),vec2(1.,sc))*cl*.7);d=mix(d,a*(.86+.2*(f.y-.7)/.2),box(f,vec2(-.1,sc),vec2(1.1,.92))*cl);gl*=1.-box(f,vec2(-.1,sc),vec2(1.1,.92))*cl;}}
    glz=max(gl*ok*fade*(tall?1.:.85),.10*(1.-fade));ec*=mix(.62,1.10,f.y)*(.82+.30*fract(r*71.));if(shop>.5){vec2 g=vec2(fract(w.x*3.),f.y);float it=step(g.y,.16+.26*H(vec2(floor(w.x*3.),row+B*9.)))*step(.12,g.x)*step(g.x,.88);ec*=1.-.45*it*(1.-smoothstep(.1,.3,fw.x));}
    float on=step(r,tall?.5:.58)*uNite;em=max(em,on*gl*ok*fade*(shop>.5?1.:.92));if(shop>.5)em=max(em,uNite*.75*gl*ok*fade);
    vec3 av=mix(c,g,tall?.42:.2);em=mix((tall?.22:.10)*uNite,em,fade);ec=mix(ec,vec3(1.,.93,.70),step(.5,fract(r*7.)));c=mix(av,d,fade);
    c*=mix(.8,1.,smoothstep(-1.,5.,vA.y));}
  if(uCov>.01)c=mix(c,vec3(.95,.975,1.),uCov*smoothstep(.35,.62,dot(n,uUp)));
  vec3 rc=vec3(0.);if(uReal>0.){float s=shade(vP,n)*vS,ro=step(.05,t)*step(t,.15),pl=step(abs(t),.05)*(1.-ea),big=texture2D(uNz,vL.xz*.013+vL.y*.021).r,fi=texture2D(uNz,vec2(vA.x,vA.y)*.37).g,wall=step(.5,t)+step(t,-.5);vec3 cc=mix(c,vec3(.80,.42,.31)*(.62+.6*dot(c,vec3(.33))),ro*home*smoothstep(.12,.26,c.b-c.r)*.9);cc=mix(cc,mix(vec3(dot(cc,vec3(.33)))*vec3(1.05,1.,.92),cc,.62),pl*home*uFly);vec3 al=nat(cc,mix(.60,.72-.22*uFly,ro),mix(.62,.46,ro));al*=(.70+.42*big)*(.88+.24*fi)*mix(1.,.62,pl*smoothstep(.6,.9,dot(n,uUp)));
    if(ea>.5){al=nat(vC,.60,.225);if(vA.x>.5){float k=floor(vA.x-.5);vec3 q=pow(vec3(floor(k/65536.),floor(mod(k,65536.)/256.),mod(k,256.))/255.,vec3(2.2));al=mix(al,q,.7);}al*=eg;}
    al=mix(al,al*vec3(.72,.68,.62),wall*smoothstep(1.5,-.4,vA.y)*.6);float ao=mix(1.,mix(.55,1.,smoothstep(-.5,3.5,vA.y)),wall);rc=lit(al,n,vP,s,ao);vec3 rv=reflect(V,n);if(t>.35&&t<.5)rc=rc*.45+skyl(rv+uUp*max(0.,.02-dot(rv,uUp)))*al*1.6+uRS*s*.3*pow(max(dot(normalize(uRL-V),n),0.),60.);
    if(glz>0.){float e=dot(rv,uUp),F=.10+.75*pow(1.-abs(dot(V,n)),4.);vec3 g=mix(vec3(.030,.042,.035)*(uRA+uRS*.4),skyl(rv+uUp*max(0.,.02-e)),smoothstep(-.04,.10,e));rc=mix(rc,vec3(.012,.014,.017)*(uRA+.2)+g*F*1.1+al*.06*(uRA+uRS*s*.4),glz);}
    if(lit0>0.)rc=mix(rc,pow(max(lc,0.),vec3(2.2))*1.15,lit0);if(uCov>.01)rc=mix(rc,lit(vec3(.8,.84,.9),n,vP,s,1.),uCov*smoothstep(.35,.62,dot(n,uUp)));rc=mix(rc,pow(max(ec,0.),vec3(2.2))*2.2,em);rc=tone(rc);}
  c=c*toon(n)*vS;if(lit0>0.)c=mix(c,lc,lit0*(1.-uCov*smoothstep(.35,.62,dot(n,uUp))));if(uNite>.02){vec3 lamp=vec3(1.,.70,.38);if(home>.5){if(t>.5)c+=vC*lamp*(.50*uNite*exp(-max(vA.y,0.)/4.2));}else c+=vC*lamp*uNite*(.30+.34*exp(-max(vL.y,0.)/26.))*(1.-.55*max(dot(n,uUp),0.));}c=mix(c,ec,em);if(uReal>0.)c=mix(c,rc,uReal);gl_FragColor=vec4(fog(c,vD),1.);${LKS.houseEnd}}`})
let treeQ=1
// the extra detail of fast computers: trees with twigs and bark close up, grass blades, plants in the woods. pace.js takes it away where it costs too much
let RICH=LOW?0:2 // 2 all, 1 without the dense meadow, 0 none
const QL={det:1,k:1}
const treeMat=(b,grow)=>new THREE.ShaderMaterial({uniforms:{...U,fat:{value:1},E:{value:V3(b.e)},Y:{value:V3(b.u)},Nn:{value:V3(b.n)},grow},
  vertexShader:`attribute vec4 ip,ic;attribute float part;uniform vec3 E,Y,Nn;uniform float grow,uT,fat,uWind,uCov;uniform vec2 uClr;uniform vec3 uSea;${CSH}uniform float uReal;${NEARK}varying vec3 vN,vC,vO,vL,vP;varying float vT,vF;varying float vD;void main(){vF=uReal>.5?farK(modelMatrix[3].xyz+ip.xyz):1.;if(vF<.001){gl_Position=vec4(2.,2.,2.,1.);return;}float a=ic.a*6.28;float s=sin(a),c=cos(a);vec3 r=modelMatrix[3].xyz+ip.xyz;float h=dot(r,Y),near=length(r-Y*h)/ip.w,g=h<2.&&h>-1.3*ip.w?smoothstep(uClr.x,uClr.y,near):1.;vec3 p=position*ip.w*grow*g;p.xz*=(.70+.28*ic.a)*fat;p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);p.x+=sin(uT*1.4+ip.x*.2)*.012*p.y*uWind;vO=position*ip.w;vL=normal;vT=min(part,1.);vec3 q=vec3(normal.x*c-normal.z*s,normal.y,normal.x*s+normal.z*c);vN=E*q.x+Y*q.y-Nn*q.z;
  vC=part>.5?ic.rgb*(.84+.3*position.y):vec3(.50,.37,.28);
  if(part>1.5&&uSea.x+uSea.y+uSea.z>.01){float h=fract(ic.a*7.31+ic.g*3.7),g=fract(ic.a*23.7);vec3 au=h<.34?vec3(1.,.72,.13):h<.64?vec3(.98,.47,.10):h<.84?vec3(.86,.25,.12):vec3(.70,.72,.22),bl=h<.5?vec3(1.,.72,.84):vec3(1.,.94,.95);float sh=.84+.3*position.y;
    vC=mix(vC,au*sh,uSea.x*(.80+.20*g));vC=mix(vC,bl*sh,uSea.y*step(g,.42)*.9);vC=mix(vC,mix(vec3(.62,.50,.38),vec3(.84,.90,.97),uCov)*sh,uSea.z*.72);}
  if(uCv.x>.01)vC*=csh(r);vec3 lp=ip.xyz+E*p.x+Y*p.y-Nn*p.z;vP=(modelMatrix*vec4(lp,1.)).xyz;vec4 m=modelViewMatrix*vec4(lp,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform vec3 uUp;uniform float uCov;varying vec3 vN,vC,vO,vL,vP;varying float vD,vT,vF;${FOG}${TOON}uniform vec3 uAx,uAz;uniform sampler2D uNz;${REAL}
  float H(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float leaf(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float a=H(i)*6.28,c=cos(a),s=sin(a);f-=(vec2(H(i+3.),H(i+5.))-.5)*.4;f=vec2(f.x*c-f.y*s,f.x*s+f.y*c);return 1.-smoothstep(.7,1.,length(f/vec2(.17,.40)));}
  ${LKS.tree}void main(){if(vF<.999&&ign(gl_FragCoord.xy)>=vF)discard;vec3 c=vC,n=normalize(vN);if(uReal>.5){ // far trees: a ragged edge and light in depth instead of smooth balls
    vec3 v=normalize(vP),a=abs(vL);vec2 p=a.y>a.x&&a.y>a.z?vO.xz:a.x>a.z?vO.zy:vO.xy;float l1=texture2D(uNz,p*.085).r,l2=texture2D(uNz,p*.31+.4).g,e=abs(dot(n,v)),far=smoothstep(900.,300.,vD);if(vT>.5&&e<(.78-(l1*.5+l2*.5))*1.7*far)discard;
    vec3 al=nat(c,.68,vT>.5?.36:.30)*(vT>.5?.42+1.15*smoothstep(.28,.74,l1*.5+l2*.5):1.);if(uCov>.01)al=mix(al,vec3(.80,.84,.90),uCov*vT*smoothstep(.0,.6,dot(n,uUp)+(l2-.5)));float s=shade(vP,uRL*2.+n),nl=dot(n,uRL);
    vec3 o=al*(uRS*s*mix(max(nl,0.),clamp(nl*.6+.4,0.,1.),vT*.8)+vT*uRS*s*vec3(1.05,1.1,.42)*pow(max(dot(v,uRL),0.),3.)*.5+mix(uRB,uRA,dot(n,uUp)*.5+.5)*mix(.62,1.,l1)+beams(vP,-v)*.5);gl_FragColor=vec4(fog(tone(o),vD),1.);return;}
    ${LKS.treeRun}if(vD<75.){float k=1.-smoothstep(35.,75.,vD);vec3 a=abs(vL);vec2 p=a.y>a.x&&a.y>a.z?vO.xz:a.x>a.z?vO.zy:vO.xy;
    if(vT>.5){c=mix(c,min(c*1.20+.02,vec3(1.)),leaf(p*2.6)*k*.75);c=mix(c,c*.78,leaf(p*2.1+7.3)*k*.7);}else{float s=vO.y*1.3+sin(vO.y*3.+atan(vO.x,vO.z)*5.)*.2;c*=1.-.22*k*smoothstep(.30,.42,abs(fract(atan(vO.x,vO.z)*2.2+sin(s*2.)*.18)-.5));}}
    if(uCov>.01)c=mix(c,vec3(.95,.975,1.),uCov*vT*smoothstep(.15,.55,dot(n,uUp)+(H(floor(vO.xz*3.))-.5)*.25));
    vec3 k=toon(n);if(uHzG.a>.01&&vT>.5)k+=vec3(1.,.72,.30)*uHzG.a*hzS()*.42;gl_FragColor=vec4(fog(c*k,vD),1.);}`})
function merge(list){const p=[],n=[],k=[],ix=[];for(const[g,part]of list){const o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)k.push(part);if(g.index)for(const i of g.index.array)ix.push(o+i);else for(let i=0;i<g.attributes.position.count;i++)ix.push(o+i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('part',new THREE.Float32BufferAttribute(k,1));g.setIndex(ix);return g}
const trunk=(r,h)=>new THREE.CylinderGeometry(r*.8,r,h,5,1,true).translate(0,h/2,0),blob=(r,x,y,z,s=1,d=1)=>new THREE.IcosahedronGeometry(r,d).scale(1,s,1).translate(x,y,z)
const palm=[];for(let i=0;i<7;i++)palm.push([new THREE.ConeGeometry(.07,.42,3).scale(1,1,.35).rotateZ(-1.95).translate(.2,.93,0).rotateY(i*.9),1])
// part: 0 trunk, 1 leaves that stay green, 2 leaves that follow the seasons
const lump=(l,d=1,part=1)=>l.map(([r,x,y,z,s=1])=>[blob(r,x,y,z,s,d),part])
const TREES=[merge([[trunk(.04,.42),0],...lump([[.25,0,.66,0,1.02],[.19,.17,.52,.08],[.18,-.16,.50,-.06],[.16,.02,.50,-.18]],1,2)]),merge([[trunk(.04,.25),0],[new THREE.ConeGeometry(.25,.42,8).translate(0,.36,0),1],[new THREE.ConeGeometry(.195,.38,8).translate(0,.60,0),1],[new THREE.ConeGeometry(.125,.36,8).translate(0,.84,0),1]]),merge([[trunk(.03,.95),0],...palm]),
  merge([[trunk(.028,.2),0],...lump([[.115,0,.56,0,3.5],[.075,.05,.36,.03,2.6]])]),
  merge([[trunk(.035,.62),0],[new THREE.CylinderGeometry(.012,.02,.34,4,1,true).rotateZ(-.7).translate(.12,.60,0),0],[new THREE.CylinderGeometry(.012,.02,.34,4,1,true).rotateZ(.7).translate(-.12,.60,0),0],...lump([[.36,0,.76,0,.26],[.24,.22,.70,.10,.26],[.22,-.20,.71,-.12,.26]])]),
  merge(lump([[.42,0,.34,0,.8],[.30,.30,.26,.12,.8],[.28,-.26,.24,-.14,.85]],1,2)),
  merge([[new THREE.CapsuleGeometry(.09,.72,3,8).translate(0,.45,0),1],[new THREE.CapsuleGeometry(.06,.26,3,7).translate(.24,.62,0),1],[new THREE.CapsuleGeometry(.055,.13,3,7).rotateZ(1.57).translate(.15,.48,0),1],[new THREE.CapsuleGeometry(.055,.2,3,7).translate(-.22,.52,0),1],[new THREE.CapsuleGeometry(.05,.12,3,7).rotateZ(1.57).translate(-.14,.42,0),1]])]

const TREES_FAR=[merge([[new THREE.CylinderGeometry(.036,.045,.4,3,1,true).translate(0,.2,0),0],[blob(.33,0,.62,0,1.1,0),2]]),merge([[new THREE.ConeGeometry(.26,.85,4).translate(0,.55,0),1]]),merge([[trunk(.03,.95),0],[new THREE.ConeGeometry(.4,.18,5).translate(0,.95,0),1]]),
  merge([[blob(.125,0,.55,0,3.6,0),1]]),merge([[trunk(.03,.66),0],[blob(.38,0,.75,0,.3,0),1]]),merge([[blob(.46,0,.32,0,.8,0),2]]),merge([[new THREE.CylinderGeometry(.09,.09,.9,5).translate(0,.45,0),1]])]
/* ===== workers ===== */
const blobUrl=URL.createObjectURL(new Blob([workerSrc],{type:'text/javascript'})),NW=clamp((navigator.hardwareConcurrency||4)-2,1,G.nw),workers=[],jobs=new Map();let jid=0,online=false,fails=0,ready=false
for(let i=0;i<NW;i++){const w=new Worker(blobUrl);w.load=0;w.onmessage=({data:d})=>{const j=jobs.get(d.id);jobs.delete(d.id);w.load--;if(d.err){fails++;console.warn(d.err);j.no()}else{if(j.live)online=true;const q=STAT[j.kind]??=[0,0,0];q[0]++;q[1]+=d.ms[0];q[2]+=d.ms[1];j.ok(d.r)}};workers.push(w)}
function run(kind,z,x,y,extra,ok,no){const e=Math.max(0,z-(kind==='detail'||kind==='roads'?13:14)),w=workers[Math.abs((x>>e)*31+(y>>e)*17+(z<12?z:0))%NW];if(w.load>=(kind==='detail'?11:10))return false
  w.load++;const id=++jid;jobs.set(id,{ok,no,kind,live:z>=5});w.postMessage({id,kind,z,x,y,...extra});return true}
const BOX={'Notre-Dame':[42,72],'Sacre-Coeur':[34,66],"St Paul's Cathedral":[52,98],'30 Rockefeller Plaza':[34,94],'Palace of Westminster':[138,54],'Hungarian Parliament':[140,82],'Buda Castle':[152,66],'Festetics Palace':[58,34],'Capitol':[108,50],'Szechenyi Baths':[74,56],"Fisherman's Bastion":[70,14]}
const STAT={}
const markList=[...markInfo,...ARENAS].map(m=>{const b=m.arena?[m.arena.W/2+4,m.arena.L/2+9]:m.L?[17,m.L/2+12]:BOX[m.name]||[0,0];return[mxOf(m.lon*DEG),myOf(m.lat*DEG),m.clear,b[0],b[1],m.face*DEG,m.L?1:0,m.clearance||0]})
const inSec=(p,ms)=>Promise.race([p,new Promise(s=>setTimeout(s,ms))])
// the country outlines are rough at the coast, so a harbour town asks a little around
const landOf=o=>o.land??=(()=>{const a=latOf((o.y+.5)/16384)/DEG,b=lonOf((o.x+.5)/16384)/DEG;for(const r of[0,.12,.3,.6,1])for(let i=0;i<(r?8:1);i++){const c=countryAt(a+r*Math.sin(i*.7854),b+r*Math.cos(i*.7854)/Math.cos(a*DEG));if(c)return c}return''})()
// Overture keeps only its newest two releases, so ask which one is there
const OVB='https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/';async function findOverture(){if(CFG.ov!=null)return;try{const r=await fetch(OVB+'?list-type=2&prefix=tiles/&delimiter=/'),v=[...(await r.text()).matchAll(/<Prefix>tiles\/([^<\/]+)\//g)].map(m=>m[1]).sort().pop();CFG.ov=v?OVB+'tiles/'+v+'/buildings.pmtiles':'';CFG.ba??=v?OVB+'tiles/'+v+'/base.pmtiles':''}catch(e){CFG.ov=''}}
// squares that the collector has prepared (docs/world)
async function findArrows(){try{const u=new URL(Q.get('arrows')||'arrows/',location.href).href,j=await(await fetch(u+'index.json',{cache:'no-cache'})).json();CFG.arrows={url:u,v:j.v,set:new Set(j.tiles)}}catch(e){CFG.arrows=null}}
async function findLayers(){const u=new URL(Q.get('layers')||'layers/',location.href).href;try{const j=await(await fetch(u+'index.json',{cache:'no-cache'})).json();CFG.layers=u;CFG.layersV=j.v;if(j.h&&!Q.has('noheights'))CFG.high=new Set(j.h);if(j.terrain&&!Q.has('nofine')){const r=await fetch(u+'terrain.gz?v='+j.v),b=new Uint8Array(await r.arrayBuffer());CFG.fine=b[0]===31?new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):b;CFG.fineUrl=Q.get('fine')||'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'}}catch(e){CFG.fine=null}}
// measured heights for houses the map has none for (docs/tall, made by tools/tall.mjs)
async function findTall(){try{const u=new URL('tall/',location.href).href,j=await(await fetch(u+'index.json',{cache:'no-cache'})).json();CFG.tall=Q.has('notall')?null:{url:u,v:j.v,set:new Set(j.tiles)}}catch(e){CFG.tall=null}}
async function findWorld(){const u=new URL(Q.get('world')||'world/',location.href).href;try{const r=await fetch(u+'index.json',{cache:'no-cache'});if(r.ok){const j=await r.json();CFG.world={url:u,v:j.v,set:new Set(j.tiles)}}}catch(e){}}
async function connect(){const fo=Promise.all([inSec(findOverture(),3000),inSec(findWorld(),4000),inSec(findLayers(),5000),inSec(findArrows(),4000),inSec(findTall(),4000)]);const init=t=>workers.forEach(w=>w.postMessage({init:1,cfg:{tiles:t,elev:CFG.elev,ov:CFG.ov,ba:CFG.ba,world:CFG.world,arrows:CFG.arrows,tall:CFG.tall,layers:CFG.layers,layersV:CFG.layersV,high:CFG.high,fine:CFG.fine,fineUrl:CFG.fineUrl,low:LOW,mem:LOW?MEM.lv+1:0,paint:PAINT,big:LOW?1.7e6:7e6,sat:Q.get('sat'),nosat:Q.has('nosat'),hu:HU},world,shapes,marks:markList}))
  if(!ready){init('');ready=true}
  for(let k=0;;k++)try{const r=await fetch(CFG.tilejson);if(!r.ok)throw r.status;const t=(await r.json()).tiles[0];await fo;init(t);if(CFG.ov==null)findOverture().then(()=>init(t));CFG.tiles=t;return}catch(e){if(k>0)$('#net').hidden=false;await new Promise(s=>setTimeout(s,3000))}}

/* ===== player state: unit vector p, forward tangent f, altitude above sea ===== */
const S={p:dirOf(47.5005*DEG,19.0475*DEG),f:null,alt:700,pitch:-.12,v:[0,0,0],ground:false,gear:1,air:0,jump:0,land:0,lat:0,lon:0,gnd:0,speed:0,auto:null}
const setPlace=(lat,lon,alt,brg)=>{S.lat=lat*DEG;S.lon=lon*DEG;S.p=dirOf(S.lat,S.lon);const b=basisOf(S.lat,S.lon);S.f=norm(add(mul(b.n,Math.cos(brg*DEG)),b.e,Math.sin(brg*DEG)));S.v=[0,0,0];S.alt=alt;S.ground=S.fall=S.hold=false;S.perch=null;S.fresh=true;S.vu=0;S.speed=0}
setPlace(47.4925,19.0476,430,352)
const geo=p=>[Math.asin(clamp(p[1],-1,1)),Math.atan2(-p[2],p[0])]
let camPos=mul(S.p,R+S.alt),camLL=geo(S.p),camAlt=S.alt,camLook=S.f

/* ===== ground quadtree ===== */
const nodes=new Map(),keyOf=(z,x,y)=>z*1e13+x*3e6+y,world3=new THREE.Group();scene.add(world3)
const idxCache={},idxG=N=>idxCache[N]??=(()=>{const M=N+1,a=[],uv=[];for(let j=0;j<M;j++)for(let i=0;i<M;i++)uv.push(i/N,j/N)
  const e=(s,i)=>s===0?i:s===1?(M-1)*M+i:s===2?i*M:i*M+M-1;for(let s=0;s<4;s++)for(let i=0;i<M;i++){const o=e(s,i);uv.push((o%M)/N,(o/M|0)/N)}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*M+i;a.push(o,o+M,o+1,o+1,o+M,o+M+1)}
  for(let s=0;s<4;s++)for(let i=0;i<N;i++){const p=e(s,i),q=e(s,i+1),r=M*M+s*M+i;(s===0||s===3)?a.push(p,q,r,q,r+1,r):a.push(p,r,q,q,r,r+1)}
  return{i:new THREE.BufferAttribute(new Uint16Array(a),1),uv:new THREE.BufferAttribute(new Float32Array(uv),2)}})()
const aniso=Math.min(LOW?4:8,ren.capabilities.getMaxAnisotropy()),inbox=[],SAT=makeSat({LOW,lv:MEM.lv,countryAt,aniso,test:Q.get('sat'),off:Q.has('nosat')});let tick=0,shown=[],want=[],covered=0
// The land never comes up through a bridge or a ramp. The pieces of land are coarser or finer than the heights the bridges were planned with,
// so each piece is measured where a deck lies, and its corners go down just as far as needed
function carve(n,D){const N=n.N,h=n.h,M=N+1,k=2**(n.z-14),K=k/4096*N,X0=n.x/k,Y0=n.y/k,tx=Math.floor(X0),ty=Math.floor(Y0),ox=(X0-tx)*4096,oy=(Y0-ty)*4096,mk=C*Math.cos(latOf((n.y+.5)/2**n.z))/16384/4096,low=new Map()
  for(let s=0;s<D.length;s+=7){const ax=(D[s]-ox)*K,ay=(D[s+1]-oy)*K,bx=(D[s+3]-ox)*K,by=(D[s+4]-oy)*K,w=D[s+6]/mk*K;if(Math.max(ax,bx)<-w||Math.max(ay,by)<-w||Math.min(ax,bx)>N+w||Math.min(ay,by)>N+w)continue
    const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy);if(l<1e-6)continue;const m=Math.max(1,Math.ceil(l*2)),c=Math.max(1,Math.ceil(w*2)),e=w/c
    for(let q=0;q<=m;q++){const t=q/m,H=D[s+2]+(D[s+5]-D[s+2])*t;for(let o=-c;o<=c;o++){const u=ax+dx*t-dy/l*o*e,v=ay+dy*t+dx/l*o*e;if(u<0||v<0||u>N||v>N)continue
        const i=Math.min(N-1,u|0),j=Math.min(N-1,v|0),a=u-i,b=v-j,p=j*M+i,T=a+b<1?[p,1-a-b,p+1,a,p+M,b]:[p+M+1,a+b-1,p+M,1-a,p+1,1-b],g=h[T[0]]*T[1]+h[T[2]]*T[3]+h[T[4]]*T[5]-H
        if(g>0){const f=g/(T[1]*T[1]+T[3]*T[3]+T[5]*T[5]);for(let r=0;r<6;r+=2)if(T[r+1]>0){if(!low.has(T[r]))low.set(T[r],h[T[r]]);h[T[r]]-=f*T[r+1]}}}}}
  if(!low.size)return false;const P=n.pos;for(const[p,h0]of low){const i=p%M,j=p/M|0,d=h[p]-h0,x=P[p*3]+n.cen[0],y=P[p*3+1]+n.cen[1],z=P[p*3+2]+n.cen[2],l=d/Math.hypot(x,y,z),mv=o=>{P[o*3]+=x*l;P[o*3+1]+=y*l;P[o*3+2]+=z*l};mv(p);if(!j)mv(M*M+i);if(j===N)mv(M*M+M+i);if(!i)mv(M*M+2*M+j);if(i===N)mv(M*M+3*M+j)}return true}
// The land inside tunnels and cuttings is left out (src/tunnels.js). Only pieces of land with such a place get the longer shader
const HMAX=LOW?10:16;function dig(n,d){const D=d.holes;if(!D?.length||n.z<14)return;const k=2**(n.z-14),x0=(n.x/k-d.x)*4096,y0=(n.y/k-d.y)*4096,w=4096/k,mk=C*Math.cos(latOf((d.y+.5)/16384))/16384/4096,l=[]
  for(let i=0;i<D.length;i+=8){const m=(D[i+6]+1)/mk;if(Math.max(D[i],D[i+3])<x0-m||Math.min(D[i],D[i+3])>x0+w+m||Math.max(D[i+1],D[i+4])<y0-m||Math.min(D[i+1],D[i+4])>y0+w+m)continue;l.push([Math.hypot(D[i+3]-D[i],D[i+4]-D[i+1]),i])}
  if(!l.length)return;if(l.length>HMAX){l.sort((a,b)=>b[0]-a[0]);l.length=HMAX}
  const N=l.length<5?4:l.length<9?8:HMAX,A=[],B=[],at=(a,b,h)=>add(mul(dirOf(latOf((d.y+b/4096)/16384),lonOf((d.x+a/4096)/16384)),R+h),n.cen,-1);for(let j=0;j<N;j++){const i=l[j]?.[1];if(i===undefined){A.push(new THREE.Vector4(0,0,0,0));B.push(new THREE.Vector4(0,0,0,1));continue}const p=at(D[i],D[i+1],D[i+2]),q=add(at(D[i+3],D[i+4],D[i+5]),p,-1),L=len(q)||1;A.push(new THREE.Vector4(...p,D[i+6]));B.push(new THREE.Vector4(...mul(q,1/L),D[i+7]?L:-L))}
  const m=n.mesh.material;Object.assign(m.uniforms,{uHA:{value:A},uHB:{value:B},uHU:{value:V3(norm(n.cen))}});m.defines={HOLES:N};m.needsUpdate=true}
const carveNew=d=>{if(d.holes?.length)for(const n of nodes.values())if(n.st===2&&n.z>=14&&n.x>>(n.z-14)===d.x&&n.y>>(n.z-14)===d.y)dig(n,d);if(d.decks?.length)for(const n of nodes.values())if(n.st===2&&n.z>=14&&n.x>>(n.z-14)===d.x&&n.y>>(n.z-14)===d.y&&carve(n,d.decks)){n.mesh.geometry.attributes.position.needsUpdate=true;dropCuts(n)}}
function makeNode(n,r){n.N=r.N;n.cen=r.cen;n.h=r.h;n.pos=r.pos;if(n.z>=14){const d=det.get((n.y>>(n.z-14))*16384+(n.x>>(n.z-14)));if(d?.decks?.length)carve(n,d.decks)}const ig=idxG(n.N);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(r.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(r.nor,4,true));g.setAttribute('hh',new THREE.BufferAttribute(r.hh,1));g.setAttribute('uv',ig.uv);g.setIndex(ig.i);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),r.rad)
  const t=new THREE.Texture(r.bm);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=aniso;t.needsUpdate=true;t.onUpdate=()=>{r.bm.close();t.onUpdate=null}
  n.wl=r.wl;n.sea=r.sea;if(r.fl){const s=Math.sqrt(r.fl.length/4),f=n.fl=new THREE.DataTexture(r.fl,s,s);f.minFilter=f.magFilter=THREE.LinearFilter;f.needsUpdate=true}n.mesh=new THREE.Mesh(g,terrainMat(t,n));n.mesh.visible=false;n.mesh.matrixAutoUpdate=true;n.cen=r.cen;n.h=r.h;n.labels=r.labels;n.st=2;if(n.z>=20)n.gp=r.pos;world3.add(n.mesh);if(n.z>=14){const d=det.get((n.y>>(n.z-14))*16384+(n.x>>(n.z-14)));if(d?.holes)dig(n,d)}}
const free=(g,own)=>{for(const k of Object.keys(g.attributes))if(!own.includes(k))g.deleteAttribute(k);g.index=null;g.dispose()}
// races show the world as a coloured country map: switching throws the painted ground away and paints it again
const CM={on:false};function colourMap(on){on=on||false;if(CM.on===on)return;CM.on=on;inbox.length=0;for(const n of[...nodes.values()])dropNode(n);pieces=[];shown=[];for(const t of MP.tiles.values())t.bm?.close();MP.tiles.clear();MP.busy=0}
const dropNode=n=>{dropCuts(n);if(n.mesh){world3.remove(n.mesh);free(n.mesh.geometry,['position','normal','hh']);n.mesh.material.uniforms.map.value.dispose();n.fl?.dispose();n.mesh.material.dispose();n.grass?.material.dispose()}nodes.delete(n.key)}
let sel={}
const need=(key,n,z,x,y,pr)=>{if(!n)nodes.set(key,n={key,z,x,y,st:0,retry:0});n.used=tick;if(n.st===0&&n.retry<sel.now&&(z<5||CFG.tiles)){n.pr=pr;want.push(n)}}
// anc = nearest loaded tile above this one. Where a tile is still missing, exactly that piece of anc is drawn instead.
function visit(z,x,y,anc){const n2=2**z,cx=sel.mx,cy=sel.my,x0=x/n2,x1=(x+1)/n2,y0=y/n2,y1=(y+1)/n2
  let qx=clamp(cx,x0,x1);if(cx<x0&&cx+1-x1<x0-cx)qx=x1;else if(cx>x1&&x0+1-cx<cx-x1)qx=x0
  const la=latOf(clamp(cy,y0,y1)),lo=lonOf(qx),d0=dirOf(la,lo),q=mul(d0,R+Math.min(sel.gh,sel.alt)),dx=q[0]-sel.c[0],dy=q[1]-sel.c[1],dz=q[2]-sel.c[2],dist=Math.hypot(dx,dy,dz)
  if(dist>sel.far)return
  const size=C*Math.cos(la)/n2,ahead=dx*camLook[0]+dy*camLook[1]+dz*camLook[2],split=z<sel.zmax&&dist<G.K*QL.k*roomK*size*(z<4?1.4:z>9&&dist>size*.5&&ahead<0?G.behind:1),key=keyOf(z,x,y),n=nodes.get(key),ok=n&&n.st===2
  if(split){if(z%3===2||z===0)need(key,n,z,x,y,z*.02);const a=ok?n:anc;for(let k=0;k<4;k++)visit(z+1,x*2+(k&1),y*2+(k>>1),a);return}
  if(ok){n.used=tick;shown.push(n);return}
  const back=z>3&&dist>size&&ahead<0;need(key,n,z,x,y,1+dist/size+(back?2.5:0))
  if(anc)piece(anc,z,x,y)}
const cutCache=new Map(),kmax=N=>Math.log2(N)%1?3:Math.min(4,Math.log2(N))
function cut(N,k,i,j){const id=N*65536+k*4096+j*64+i;let b=cutCache.get(id);if(b)return b;const M=N+1,s=N>>k,a=[];for(let v=j*s;v<(j+1)*s;v++)for(let u=i*s;u<(i+1)*s;u++){const o=v*M+u;a.push(o,o+M,o+1,o+1,o+M,o+M+1)}cutCache.set(id,b=new THREE.BufferAttribute(new Uint16Array(a),1));return b}
// A piece cut out of a coarser tile hangs beside finer ones where a road is cut into the land, and its edge may lie metres higher. So it gets an edge that reaches down, like a tile has
function slab(n,k,i,j,z){const g=new THREE.BufferGeometry(),M=n.N+1,s=n.N>>k,W=s+1,A=n.mesh.geometry.attributes,src=[],c=n.cen,l=Math.hypot(...c),drop=C*Math.cos(camLL[0])/2**z*.02+3
  for(let v=0;v<W;v++)for(let u=0;u<W;u++)src.push((j*s+v)*M+i*s+u);for(let e=0;e<4;e++)for(let q=0;q<W;q++)src.push(src[e===0?q:e===1?(W-1)*W+q:e===2?q*W:q*W+W-1])
  for(const a in A){const f=A[a],m=f.itemSize,o=new f.array.constructor(src.length*m);src.forEach((v,q)=>{for(let e=0;e<m;e++)o[q*m+e]=f.array[v*m+e]});if(a==='position')for(let q=W*W;q<src.length;q++)for(let e=0;e<3;e++)o[q*3+e]-=c[e]/l*drop;g.setAttribute(a,new THREE.BufferAttribute(o,m,f.normalized))}
  g.setIndex(idxG(s).i);return g}
const dropCuts=n=>{for(const o of n.cuts?.values()||[]){world3.remove(o.mesh);free(o.mesh.geometry,o.own?['position','normal','hh','uv']:['position','normal','hh'])}n.cuts=null}
function piece(n,z,x,y){const KMAX=kmax(n.N);let k=z-n.z;if(k>KMAX){const e=k-KMAX;k=KMAX;x>>=e;y>>=e}const m=2**k,i=x-n.x*m,j=y-n.y*m,id=k*4096+j*64+i;n.used=tick;n.cuts??=new Map();let o=n.cuts.get(id)
  if(!o){const own=n.z>=14,s=n.mesh.geometry,g=own?slab(n,k,i,j,n.z+k):new THREE.BufferGeometry();if(!own){for(const a in s.attributes)g.setAttribute(a,s.attributes[a]);g.setIndex(cut(n.N,k,i,j))}g.boundingSphere=s.boundingSphere;n.cuts.set(id,o={n,own,mesh:new THREE.Mesh(g,n.mesh.material),cen:n.cen,z:n.z});world3.add(o.mesh)}
  if(o.t!==tick){o.t=tick;o.mesh.visible=true;pieces.push(o)}}
let pieces=[]
// Pieces of ground in use can not be thrown away, so the limit alone does not hold. When too many are in use, all of them get a little coarser until they fit
// phones that should build less of the map: old ones, those that had a crash, and those that can not hold their rate
const weak=()=>LOW&&(MEM.lv===2||MEM.why==='old'||PACE.status().target===30)
let roomK=1;function room(used){if(!LOW)return;if(used>G.nodes*.92)roomK=Math.max(.45,roomK*.985);else if(used<G.nodes*.76&&roomK<1&&!want.length)roomK=Math.min(1,roomK*1.004)}
function stream(now){
  tick++;const sp=DR.on?0:S.speed;shown=[];want=[];const alt=Math.max(1,camAlt)
  const zc=sp>30?Math.floor(Math.log2(C*Math.cos(camLL[0])/(sp*(sp<1500?LOW?1:.55:.9)))):99
  sel={mx:mxOf(camLL[1]),my:myOf(camLL[0]),c:camPos,alt:camAlt,gh:S.gnd,far:Math.min(U.uFogV.value*2.3,Math.sqrt(2*R*alt)*1.02+340000),zmax:DR.on?S.speed<34?20:19:clamp(zc,4,G.zmax),now}
  for(const o of pieces)o.mesh.visible=false;pieces=[];visit(0,0,0,null);covered=want.length===0&&!pieces.length?covered+1:0
  let used=0;for(const n of nodes.values()){if(n.used===tick)used++;if(n.mesh)n.mesh.visible=false}room(used)
  for(const n of shown)n.mesh.visible=true
  SAT.step(shown,pieces,isReal());document.body.classList.toggle('real',isReal());if(PH.on){mode==='fly'?PH.tick():PH.close()}want.sort((a,b)=>a.pr-b.pr)
  for(const n of want){if(run('node',n.z,n.x,n.y,{N:Nz(n.z),S:G.S,pol:CM.on},r=>{if(nodes.get(n.key)===n)inbox.push([n,r])},()=>{n.st=0;n.retry=performance.now()+4000}))n.st=1}
  if(nodes.size>G.nodes){const a=[...nodes.values()].filter(n=>n.st!==1&&n.used<tick-12&&n.z>2).sort((a,b)=>a.used-b.used);for(let i=0;i<Math.min(a.length,nodes.size-G.nodes,40);i++)dropNode(a[i])}}
// Height of the ground at a place: of the land you see there, or the car sinks into the bank of a road (src/level.js cuts it metres deep, and a coarser or finer tile has it elsewhere).
// A finer tile may be loaded and not drawn. It only counts where no land is drawn. Over each other lie only a few pieces of coarse tiles: there the highest one is seen
function groundAt(la,lo){const mx=((mxOf(lo)%1)+1)%1,my=myOf(la);let seen=false,best=0,bn=null;for(let z=21;z>=0;z--){const n2=2**z,x=Math.floor(mx*n2),y=Math.floor(my*n2),n=nodes.get(keyOf(z,x,y));if(!n||n.st!==2)continue
    const N=n.N,u=clamp((mx*n2-x)*N,0,N-.001),v=clamp((my*n2-y)*N,0,N-.001),i=u|0,j=v|0,on=n.mesh.visible||!!n.cuts&&cutOn(n,i,j);if(bn&&!on)continue
    const a=u-i,b=v-j,h=n.h,o=j*(N+1)+i,g=a+b<1?h[o]+(h[o+1]-h[o])*a+(h[o+N+1]-h[o])*b:h[o+N+2]+(h[o+N+1]-h[o+N+2])*(1-a)+(h[o+1]-h[o+N+2])*(1-b)
    if(!bn||on&&(!seen||g>best)){bn=n;best=g}if(on){seen=true;if(!pieces.length)break}}
  groundAt.z=bn?bn.z:-1;if(bn)bn.used=tick;return best}
const cutOn=(n,i,j)=>{for(const[id,o]of n.cuts)if(o.mesh.visible){const s=n.N>>(id>>12);if((i/s|0)===(id&63)&&(j/s|0)===(id>>6&63))return true}return false}

/* ===== 3D detail tiles ===== */
const det=new Map()
// The graphics chip has its own copy of the houses. On phones the copy in the page's memory goes as soon as that one is made
const once=a=>{if(LOW)a.onUpload(function(){this.array=null});return a}
// the ball around the trees in a list, crowns and wind included: what lies outside the picture is not drawn
const ball=a=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let q=0,h=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a[i+k]);hi[k]=Math.max(hi[k],a[i+k])}const c=lo.map((v,k)=>(v+hi[k])/2);for(let i=0;i<a.length;i+=4){q=Math.max(q,(a[i]-c[0])**2+(a[i+1]-c[1])**2+(a[i+2]-c[2])**2);h=Math.max(h,a[i+3])}return new THREE.Sphere(V3(c),Math.sqrt(q)+h*1.8)}
function makeDetail(d,r){const re=!!d.obj;if(re)clearDetail(d);d.re=0;d.tallN=r.tallN;const g=new THREE.BufferGeometry();g.setAttribute('position',once(new THREE.BufferAttribute(r.pos,3)));g.setAttribute('normal',once(new THREE.BufferAttribute(r.nor,4,true)));g.setAttribute('col',once(new THREE.BufferAttribute(r.col,4,true)));g.setAttribute('aux',once(new THREE.BufferAttribute(r.aux,3)));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1900)
  d.grow={value:re?1:0};d.t0=performance.now()-(re?2000:0);d.obj=[];d.cen=r.cen;d.B=r.B;d.lat=r.lat;d.lon=r.lon;d.sol=r.sol;d.count=r.count;d.decks=r.decks;d.holes=r.holes;carveNew(d);for(const b of r.bends||[])if(marks[b.i]&&!marks[b.i].F){marks[b.i].F=b.F;marks[b.i].low=b.low}
  if(r.idx.length){const mt=buildMat(V3(r.B.u),d.grow);for(const[o,n,x,y,z,rad,small]of r.parts){const q=new THREE.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(once(new THREE.BufferAttribute(r.idx.slice(o,o+n),1)));q.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,y,z),rad+3);const m=new THREE.Mesh(q,mt);m.so=0;m.small=small;m.mid=[x,y,z];m.rad=rad;d.obj.push(m)}}
  const tm=treeMat(r.B,d.grow);r.trees.forEach((a,k)=>{if(!a.length)return;const q=new THREE.InstancedBufferGeometry();const b=TREES[k];q.index=b.index;for(const s of['position','normal','part'])q.setAttribute(s,b.attributes[s]);q.setAttribute('ip',new THREE.InstancedBufferAttribute(a,4));q.setAttribute('ic',new THREE.InstancedBufferAttribute(r.tcol[k],4,true));q.instanceCount=a.length/4;q.boundingSphere=ball(a);const m=new THREE.Mesh(q,tm);m.isTree=1;m.so=1;d.obj.push(m);m.nearIx=k;m.total=a.length/4;m.far1=null;m.src=[a,r.tcol[k]]})
  {const m=life.lamps(r.lamps);if(m)d.obj.push(m)}
  d.obj.forEach(o=>world3.add(o));d.st=2}
// close to you a tile's trees are split into 25 blocks, so the wood around you is complete and only far blocks are thinned
const BK=5;function blocks(d,o){const[a,c]=o.src,n=a.length/4,e=d.B.e,u=d.B.n,sp=d.sol.span,id=new Uint8Array(n),cnt=new Uint32Array(BK*BK);for(let i=0;i<n;i++){const x=a[i*4]*e[0]+a[i*4+1]*e[1]+a[i*4+2]*e[2],y=a[i*4]*u[0]+a[i*4+1]*u[1]+a[i*4+2]*u[2],p=clamp(Math.floor((x/sp+.5)*BK),0,BK-1)+BK*clamp(Math.floor((y/sp+.5)*BK),0,BK-1);id[i]=p;cnt[p]++}
  const A=[...cnt].map(k=>new Float32Array(k*4)),Cc=[...cnt].map(k=>new Uint8Array(k*4)),w=new Uint32Array(BK*BK);for(let i=0;i<n;i++){const p=id[i],j=w[p]++;A[p].set(a.subarray(i*4,i*4+4),j*4);Cc[p].set(c.subarray(i*4,i*4+4),j*4)}
  o.bl=[];for(let p=0;p<BK*BK;p++){if(!cnt[p])continue;const q=new THREE.InstancedBufferGeometry(),b=TREES_FAR[o.nearIx];q.index=b.index;for(const s of['position','normal','part'])q.setAttribute(s,b.attributes[s]);q.setAttribute('ip',new THREE.InstancedBufferAttribute(A[p],4));q.setAttribute('ic',new THREE.InstancedBufferAttribute(Cc[p],4,true));const x=((p%BK+.5)/BK-.5)*sp,y=((Math.floor(p/BK)+.5)/BK-.5)*sp,mid=add(mul(e,x),u,y);let hz=0;for(let i=0;i<Math.min(cnt[p],20);i++)hz+=dot([A[p][i*4],A[p][i*4+1],A[p][i*4+2]],d.B.u)/Math.min(cnt[p],20);const c3=add(mid,d.B.u,hz);q.boundingSphere=ball(A[p])
    const mt=treeMat(d.B,d.grow),m=new THREE.Mesh(q,mt);m.so=1;m.mid=c3;m.total=cnt[p];m.far1=true;world3.add(m);o.bl.push(m)}}
// the detailed trees seen from afar, only while driving
const leafy=(o,d,k)=>{o.far1=2;o.tm??=o.material;d.imp??={};o.material=d.imp[k]??=DR.far.mat(d.B,k);const b=DR.far.quad,g=o.geometry;g.index=b.index;g.setAttribute('position',b.attributes.position);g.deleteAttribute('normal');g.deleteAttribute('part')}
const dropBlocks=o=>{for(const m of o.bl||[]){world3.remove(m);if(m.tm)m.material=m.tm;free(m.geometry,['ip','ic']);m.material.dispose()}o.bl=null}
let budget=0
const clearDetail=d=>{for(const o of d.obj||[])dropBlocks(o);for(const k in d.imp||{})d.imp[k].dispose();d.imp=null;for(const o of d.obj||[]){world3.remove(o);if(o.tm)o.material=o.tm;if(o.life){free(o.geometry,['position','part','ip']);continue}if(o.isTree)free(o.geometry,['ip','ic']);else o.geometry.dispose();o.material.dispose()}d.obj=null},dropDetail=(k,d)=>{clearDetail(d);det.delete(k)}
const dinbox=[];let detWant=0
function details(now){const h=camAlt-S.gnd,on=h<5200&&S.speed<1700&&CFG.tiles&&Math.abs(S.lat)<1.47,[la,lo]=[S.lat,S.lon],rad=on?G.detail*QL.det*(1+Math.min(.5,h/3000)):0,n=16384,ts=C*Math.cos(la)/n,ah=Math.min(1100,S.speed*1.6),Bv=basisOf(la,lo),sv=S.speed>5?norm(S.v):[0,0,0],mx=mxOf(lo)*n+dot(sv,Bv.e)*ah/ts,my=myOf(la)*n-dot(sv,Bv.n)*ah/ts,k=Math.ceil(rad/ts);const w=[]
  if(on)for(let j=-k;j<=k;j++)for(let i=-k;i<=k;i++){const x=((Math.floor(mx)+i)%n+n)%n,y=Math.floor(my)+j;if(y<0||y>=n)continue
    const ddx=Math.max(0,Math.abs(Math.floor(mx)+i+.5-mx)-.5),ddy=Math.max(0,Math.abs(y+.5-my)-.5),d=Math.hypot(ddx,ddy)*ts;if(d>rad)continue
    const key=y*n+x;let o=det.get(key);if(!o)det.set(key,o={x,y,st:0,retry:0});o.used=now;o.d=d;if(o.st===0&&o.retry<now||o.st===2&&!o.re&&(o.tallN&&o.tl!==isBird()||o.cl!==calmNow())&&o.retry<now)w.push(o)}
  detWant=w.length;for(const o of det.values())if(o.st===1)detWant++
  let fly=detWant-w.length;w.sort((a,b)=>a.d-b.d);for(const o of w)if(want.length>25&&fly>=Math.max(1,NW>>1))break;else if(run('detail',14,o.x,o.y,{maxTrees:G.trees,tall:isBird(),ov:1,low:LOW,calm:calmNow(),land:landOf(o)},r=>dinbox.push([o,r]),()=>{if(o.st===2)o.re=0;else o.st=0;o.retry=performance.now()+4000})){if(o.st===2)o.re=1;else o.st=1;o.tl=isBird();o.cl=calmNow();fly++}
  for(const[key,o]of det)if(o.st!==1&&!o.re&&(now-o.used>(on?1500:400)))dropDetail(key,o)}
// height of a worked-out roof (src/roofs.js) above its eaves: it rises with the distance to the nearest sloped edge
const slopeAt=(s,i,f,x,y)=>{let d=1e9,k=0;for(let r=s.so[i];r<s.so[i+1];r++){const a=s.rs[r],b=s.rs[r+1];for(let q=a,j=b-2;q<b;q+=2){const n=q+2<b?q+2:a;if(k>23||!(Math.floor(s.rf[f+6]/2**k)&1)){const ax=s.pt[q],ay=s.pt[q+1],dx=s.pt[n]-ax,dy=s.pt[n+1]-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);d=Math.min(d,Math.hypot(ax+dx*t-x,ay+dy*t-y))}k++}}const t=s.rf[f+4];return Math.min(s.rf[f+2],d<t?d*s.rf[f+3]:t*s.rf[f+3]+(d-t)*s.rf[f+5])}
const pip=(pt,a,b,x,y)=>{let c=false;for(let i=a,j=b-2;i<b;j=i,i+=2){const yi=pt[i+1],yj=pt[j+1];if(yi>y!==yj>y&&x<(pt[j]-pt[i])*(y-yi)/(yj-yi)+pt[i])c=!c}return c}
// everything solid under or around a point; cb(top,base,push out vector)
function solidsAt(la,lo,cb){const n=16384,mx=mxOf(lo)*n,my=myOf(la)*n,d=det.get(Math.floor(my)*n+Math.floor(mx))
  if(d&&d.st===2){const s=d.sol,sc=s.span,x=(mx-Math.floor(mx)-.5)*sc,y=(.5-(my-Math.floor(my)))*sc,g=s.GR,c=clamp(Math.floor((y/sc+.5)*g),0,g-1)*g+clamp(Math.floor((x/sc+.5)*g),0,g-1)
    for(let q=s.cs[c];q<s.cs[c+1];q++){const i=s.cl[q];let ins=false;for(let r=s.so[i];r<s.so[i+1];r++)if(pip(s.pt,s.rs[r],s.rs[r+1],x,y))ins=!ins;if(ins){const out=()=>edge(s.pt,s.rs[s.so[i]],s.rs[s.so[i+1]],x,y,s.rs,s.so[i],s.so[i+1]),f=i*8,k=s.rf[f];let t=s.t[i];if(k===1)t=s.rf[f+1]+s.rf[f+2]*Math.max(0,1-Math.abs((x-s.rf[f+4])*s.rf[f+6]+(y-s.rf[f+5])*s.rf[f+7])/s.rf[f+3]);else if(k===2){const o=out();t=s.rf[f+1]+s.rf[f+2]*Math.min(1,o?Math.hypot(...o)/s.rf[f+3]:1)}else if(k===3)t=s.rf[f+1]+slopeAt(s,i,f,x,y);cb(t,s.b[i],out)}}}
  for(const m of marks)if(m.solid&&m.near<900){const cl=Math.cos(m.lat*DEG),E=(lo-m.lon*DEG)*cl*R,N=(la-m.lat*DEG)*R;if(E*E+N*N>m.reach*m.reach)continue;const x=E*m.cx+N*m.sx,z=E*m.sz+N*m.cz
      for(const s of m.solid){if(!pip(s.f,0,s.f.length,x,z))continue;cb(m.base+s.t*m.vs,m.base+s.b*m.vs,()=>{const e=edge(s.f,0,s.f.length,x,z);return e&&[e[0]*m.cx+e[1]*m.sz,e[0]*m.sx+e[1]*m.cz]})}}}
function edge(pt,a,b,x,y,rs,r0,r1){let best=1e9,o=null;const ring=(a,b)=>{for(let i=a,j=b-2;i<b;j=i,i+=2){const dx=pt[i]-pt[j],dy=pt[i+1]-pt[j+1],t=clamp(((x-pt[j])*dx+(y-pt[j+1])*dy)/(dx*dx+dy*dy||1),0,1),ex=pt[j]+dx*t-x,ey=pt[j+1]+dy*t-y,d=ex*ex+ey*ey;if(d<best){best=d;o=[ex,ey]}}}
  if(rs)for(let r=r0;r<r1;r++)ring(rs[r],rs[r+1]);else ring(a,b);return o}

/* ===== landmarks ===== */
const marks=[...markInfo,...ARENAS].map(m=>({...m,dir:dirOf(m.lat*DEG,m.lon*DEG),near:1e9}))
// one new landmark per picture, the nearest first: a whole city at once (Budapest has over ten) would stop the picture for a moment
let marksDue=null;function landmarks(now){const next=marksDue;marksDue=null;for(const m of marks){const d=len(add(mul(m.dir,R+S.gnd),camPos,-1));m.near=d;const show=d<(m.arena?6500:45000)&&camAlt<40000&&S.speed<30000
    if(show&&!m.mesh&&m!==next){if(!marksDue||d<marksDue.near)marksDue=m}
    else if(show&&!m.mesh){const b=buildMark(m),a=m.face*DEG,B=basisOf(m.lat*DEG,m.lon*DEG),F=add(mul(B.n,Math.cos(a)),B.e,Math.sin(a)),X=cross(B.u,F)
      m.B=B;m.grow={value:0};m.t0=now;m.mesh=new THREE.Mesh(b.geo,buildMat(new THREE.Vector3(0,1,0),m.grow,m.arena,0));m.mesh.matrixAutoUpdate=false;m.rot=new THREE.Matrix4().makeBasis(V3(X),V3(B.u),V3(F));m.mesh.visible=true
      m.vs=m.vs||1;m.hgt=b.geo.boundingBox?b.geo.boundingBox.max.y:(b.geo.computeBoundingBox(),b.geo.boundingBox.max.y);m.cx=-Math.cos(a);m.sx=Math.sin(a);m.sz=Math.sin(a);m.cz=Math.cos(a) // local x,z from east,north
      m.dk=b.dk;m.bent=0;m.solid=b.solid.map(s=>({b:s.b,t:s.t,f:s.r.flat()}));m.base=0;m.reach=0;m.foot=m.footT=0;for(const s of m.solid)for(let i=0;i<s.f.length;i+=2)m.reach=Math.max(m.reach,Math.hypot(s.f[i],s.f[i+1]))
      if(m.arena){const q=m.rink=new THREE.Mesh(rinkGate,rinkMat);q.position.y=FLOOR-.16;q.scale.set(m.arena.iw/26,1,m.arena.il/60);m.mesh.add(q,...dress(m))}m.mesh.so=0;world3.add(m.mesh)}
    if(!show&&m.mesh){if(m.arena)for(const c of m.mesh.children)if(c.material?.map){c.material.map.dispose();c.material.dispose();c.geometry.dispose()}world3.remove(m.mesh);m.mesh.geometry.dispose();m.mesh.material.dispose();m.mesh=null;m.solid=null}
    if(m.mesh){if(m.arena){let h=-1e9;const c=Math.cos(m.lat*DEG);for(const u of[-1,0,1])for(const v of[-1,0,1]){const a=m.face*DEG,x=u*m.arena.W/2,z=v*m.arena.L/2,n=z*Math.cos(a)-x*Math.sin(a)*-1,e=z*Math.sin(a)-x*Math.cos(a);h=Math.max(h,groundAt(m.lat*DEG+n/R,m.lon*DEG+e/R/c))}m.base=h}else if(m.F&&m.dk){if(!m.bent)bend(m);m.base=m.F[16]-m.dk(0)}else m.base=m.ends?Math.max(...m.ends.map(e=>groundAt(e[0]*DEG,e[1]*DEG))):groundAt(m.lat*DEG,m.lon*DEG);m.cen=mul(m.dir,R+m.base);if(d<6500&&!m.ends&&now-(m.footT||0)>1500){m.footT=now;footing(m)}}}}
// a hand-built bridge follows the height line of the real road (spans.js): every part moves up or down with the deck at its place, the foundations go down to the river bed
function bend(m){m.bent=1;const F=m.F,n=F.length-1,h=m.L/2,base=F[n/2]-m.dk(0),bed=m.low-base-5,up=z=>{const u=clamp((z/h+1)*n/2,0,n-1e-6),k=u|0;return F[k]+(F[k+1]-F[k])*(u-k)-base-m.dk(clamp(z,-h,h))-.14},p=m.mesh.geometry.attributes.position,to=(y,z)=>y<-5?Math.min(y+up(z),bed):y+up(z)
  for(let i=0;i<p.count;i++)p.setY(i,to(p.getY(i),p.getZ(i)));p.needsUpdate=true;m.mesh.geometry.computeBoundingSphere();m.mesh.geometry.computeBoundingBox();m.hgt=m.mesh.geometry.boundingBox.max.y
  for(const s of m.solid){let z=0;for(let i=1;i<s.f.length;i+=2)z+=s.f[i]*2/s.f.length;s.b=to(s.b,z);s.t+=up(z)}}
// no landmark or hall floats: its lowest parts reach down to the lowest ground under its outline
function footing(m){const c=Math.cos(m.lat*DEG);let lo=1e9;for(const s of m.solid){if(s.b>1.5)continue;const st=Math.max(2,2*Math.ceil(s.f.length/16));for(let i=0;i<s.f.length;i+=st){const x=s.f[i],z=s.f[i+1];lo=Math.min(lo,groundAt(m.lat*DEG+(x*m.sx+z*m.cz)/R,m.lon*DEG+(x*m.cx+z*m.sz)/R/c))}}
  const need=(m.base-lo)/m.vs+1.2;if(!(need>(m.foot||1.8))||need>160)return;m.foot=need+.8;const p=m.mesh.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<.05&&p.getY(i)>-m.foot)p.setY(i,-m.foot);p.needsUpdate=true}

/* ===== waterfalls, and the shore in the water ===== */
const FL=makeFalls({U,FOG,TOON,CSH,REAL,LOW,world3,groundAt}),MIR=makeMirror({ren,scene,cam,U,LOW,keep:[world3]})
/* ===== clouds, balloons, sky ===== */
const FLW=makeFlowers({ren,U,FOG,LOW,S,groundAt});scene.add(FLW.mesh);if(FLW.blades)scene.add(FLW.blades)
const CLD=makeClouds({U,FOG,max:Math.round(G.clouds*2.4),half:MEM.lv>0}),clouds=CLD.mesh;scene.add(clouds)
let cloudList=[],cloudAt=0;const drift=[0,0] // how far the wind has carried the clouds
function cloudCells(){const dl=.045,sa=S.lat-drift[0],so=S.lon-drift[1],la0=Math.floor(sa/DEG/dl),span=LOW?7:10,a=[];for(let j=-span;j<=span;j++){const r=la0+j,cl=Math.max(.05,Math.cos(r*dl*DEG)),dn=dl/cl,c0=Math.floor(so/DEG/dn);for(let i=-span;i<=span;i++){const c=c0+i,h=hash(r,c),cv=SKY.W?SKY.W.cov:.42;if(h>cv)continue;const puff=Math.min(1,(cv-h)/.05)*(1+.35*smooth(.6,1,cv));const h2=hash(c,r+7),h3=hash(r*3+1,c*5),la=(r+h2)*dl*DEG+drift[0],lo=(c+h3)*dn*DEG+drift[1],al=2100+h2*1500+(la0>60?-300:0),d=dirOf(la,lo);a.push({c:mul(d,R+al),s:(520+(h%.5)*1700)*puff,r:h3*6.28,al})}}
  for(const o of a){const u=norm(o.c),x=norm(cross(u,[.3,.9,.2])),y=cross(u,x),t=o.r,k=o.s*(.62+.3*Math.sin(o.r*9)),p=add(mul(x,Math.cos(t)*k),y,Math.sin(t)*k);o.b=[p[0]-u[0]*o.s*.06,p[1]-u[1]*o.s*.06,p[2]-u[2]*o.s*.06,0]}
  cloudList=a.map(o=>({...o,q:len(add(o.c,camPos,-1))})).sort((x,y)=>x.q-y.q).slice(0,G.clouds)}
const shell=new THREE.Mesh(new THREE.SphereGeometry(R+14000,160,96),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,al:{value:0}},vertexShader:`varying vec3 w;void main(){w=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float al,uT,uDay;uniform vec3 uSunD;varying vec3 w;float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){vec3 q=w*vec3(9.,17.,9.)+uT*.004;float v=n(q)*.5+n(q*2.3)*.27+n(q*5.1)*.15+n(q*13.)*.08;float a=smoothstep(.56,.62,v);float b=smoothstep(.62,.70,v);float dk=mix(1.,mix(.22,1.,smoothstep(-.14,.10,dot(w,uSunD))),uDay);gl_FragColor=vec4(mix(vec3(.86,.93,1.),vec3(1.),b)*mix(vec3(.7,.8,1.),vec3(1.),dk)*dk,a*al*.88);}`}));shell.frustumCulled=false;shell.renderOrder=2;scene.add(shell)
const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`uniform vec3 uUp,uFog,uMid,uTop,uGlow,uSunD,uMoonD,uMoonL;uniform float uDip,uSpace,uSunV,uStars,uBow,uT,uMoonK;uniform sampler2D uNz;uniform vec3 uSkA,uAx,uAz,uAmb,uKey,uCl;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  void main(){vec3 r=normalize(d);float e=asin(clamp(dot(r,uUp),-1.,1.))+uDip;vec3 lo=mix(uTop,vec3(.10,.09,.32),uSpace),c=mix(uFog,mix(uMid,vec3(.13,.17,.55),uSpace),smoothstep(0.,mix(.35,.05,uSpace),e));c=mix(c,lo,smoothstep(mix(.2,.03,uSpace),mix(1.25,.22,uSpace),e));if(e<0.)c=mix(uFog,vec3(.11,.706,.96),smoothstep(0.,-.06,e)*uSpace);
  float s=dot(r,uSunD),hs=dot(normalize(r-uUp*dot(r,uUp)+1e-5),normalize(uSunD-uUp*dot(uSunD,uUp)));c=mix(c,uGlow+c*.45,clamp(length(uGlow),0.,1.)*.62*pow(max(hs*.5+.5,0.),4.)*exp(-max(e,0.)*4.2));
  float low=smoothstep(.45,.05,dot(uSunD,uUp));vec3 sc=mix(vec3(1.,.95,.78),vec3(1.,.72,.42),low);float up=smoothstep(-.02,.0,e),sm=max(s,0.);
  float hz=0.;if(e>.012&&uSpace<.9){float z=dot(r,uUp)+.10;vec2 q=vec2(dot(r,uAx),dot(r,uAz))/z;float k=smoothstep(.02,.24,e)*(1.-uSpace);
    float a=texture2D(uNz,q*vec2(.045,.115)+uT*vec2(.00035,.0001)).r,b=texture2D(uNz,q*vec2(.13,.42)+a*.22).g,ci=smoothstep(.50,.78,a*.62+b*.40)*uSkA.x*k*.62;c=mix(c,(uAmb+uKey*.42)*vec3(1.,1.,1.02)+uGlow*.25,clamp(ci,0.,.75));
    if(uSkA.y>.01){float v=texture2D(uNz,q*.16+uT*.0012).r*.60+texture2D(uNz,q*.47-uT*.0009).g*.28+texture2D(uNz,q*1.3).r*.12;hz=uSkA.y*k;vec3 g=uCl*mix(.62,1.10,smoothstep(.30,.68,v));c=mix(c,g,hz*.93);}}
  c+=sc*uSunV*up*(1.-hz)*(.10*pow(sm,8.)+.20*pow(sm,90.)+.45*pow(sm,900.));c=mix(c,max(c,mix(vec3(1.,1.,.96),vec3(1.06,.96,.74),low)),smoothstep(.99955,.99985,s)*uSunV*up*(1.-hz));
  // the moon: a ball in the light of the true sun, so its phase and tilt are right. By day it is pale
  float m=dot(r,uMoonD);if(uMoonK>.01&&m>.96){vec3 mx=normalize(cross(uUp,uMoonD)),my=cross(uMoonD,mx);vec2 q=vec2(dot(r,mx),dot(r,my))/.040;float l=length(q),up2=up*(1.-hz),nt=smoothstep(.05,.6,uStars);
    if(l<1.02){vec3 N0=mx*q.x+my*q.y-uMoonD*sqrt(max(0.,1.-l*l));float lt=smoothstep(-.03,.12,dot(N0,uMoonL)),cr=max(max(1.-smoothstep(.20,.24,length(q-vec2(-.3,.25))),1.-smoothstep(.13,.17,length(q-vec2(.35,-.1)))),1.-smoothstep(.10,.14,length(q-vec2(-.05,-.5)))),di=(1.-smoothstep(.96,1.,l))*up2;
      c=mix(c,vec3(.055,.065,.12),di*nt*.85);c=mix(c,mix(vec3(1.,.97,.84),vec3(.86,.82,.72),cr),di*lt*uMoonK);}
    c+=vec3(.30,.38,.62)*nt*up2*uMoonK*.5*smoothstep(.85,1.05,l)*pow(max(0.,1.-l/5.),2.)*(.5-.5*dot(uMoonD,uMoonL));}
  if(uBow>.01){vec3 a=normalize(uUp*.0-normalize(uSunD-uUp*dot(uSunD,uUp))-uUp*.12);float o=(acos(clamp(dot(r,a),-1.,1.))-.66)/.075;if(o>0.&&o<1.){vec3 h=clamp(abs(fract(vec3(.83-o*.83)+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);c=mix(c,h*.6+.4,uBow*.55*smoothstep(0.,.18,o)*smoothstep(1.,.82,o)*up);}}
  gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.so=3;scene.add(sky)
const STARS=makeStars({scene,U,LOW,lang:()=>_L('en','hu')})
const caps=[1,-1].map(s=>{const g=new THREE.SphereGeometry(R-60,48,4,0,7,0,5.1*DEG);if(s<0)g.rotateX(Math.PI);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#f0f9ff'}));m.frustumCulled=false;scene.add(m);return m})
const core=new THREE.Mesh(new THREE.SphereGeometry(R*.9965,96,64),new THREE.MeshBasicMaterial({color:'#1cb4f5'}));core.frustumCulled=false;scene.add(core)
// speed streaks
const NS=90,sg=new THREE.BufferGeometry(),sp=new Float32Array(NS*6),sr=Array.from({length:NS},(_,i)=>[hash(i,1)*6.28,2.5+hash(i,2)*9,hash(i,3)]);sg.setAttribute('position',new THREE.BufferAttribute(sp,3).setUsage(THREE.DynamicDrawUsage));const sm=new THREE.LineBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}),streaks=new THREE.LineSegments(sg,sm);streaks.frustumCulled=false
const front=new THREE.Scene(),hero=makeHero(U);front.add(hero.root,streaks)
const blobSh=new THREE.Mesh(new THREE.CircleGeometry(.5,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#2a2560',transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));scene.add(blobSh)

/* ===== input ===== */
const K={},In={fx:0,fy:0,yaw:0,up:0,jump:false,down:false};let mode='menu',drag=null
// two worlds: 'world' is the real-looking one to travel in, 'learn' the bright cartoon one with the games
let realm='world';const isReal=()=>realm==='world'&&mode!=='show'&&!CM.on&&UN.open,calmNow=()=>isReal()?0:LOOK // the real look has to be earned, area by area
const PANELS=['#help','#find','#rinks','#skyP','#pop','#clue','#finds','#chP','#chC','#arP','#alP','#repP']
const typing=()=>/INPUT|TEXTAREA/.test(document.activeElement?.tagName)
addEventListener('keydown',e=>{if(typing()){if(e.key==='Escape')document.activeElement.blur();return}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&mode!=='menu')e.preventDefault();if(e.repeat)return;K[e.code]=1
  if(mode==='menu'){if(e.code==='Escape'){if(PANELS.some(q=>!$(q).hidden))closePanels();else if(document.body.dataset.page==='hub')home()}return}if(mode==='quiz'){if(/^Digit[1-4]$/.test(e.code))$('#qO').children[+e.code[5]-1]?.click();if(e.code==='Enter'&&!$('#qA').hidden)PL.qNext();return}
  if((e.code==='KeyE'||e.code==='Enter')&&mode==='fly'){if(DR.on){DR.leave();return}if(DR.near||e.code==='KeyE'){e.preventDefault();startCar();return}}
  if(e.code==='KeyI'&&!TOUCH&&lookBase()){document.pointerLockElement?document.exitPointerLock():steer();return}if(e.code==='Escape'&&DS.open){DS.close();return}
  if(DR.on&&(e.code==='KeyC'||e.code==='KeyB')){DR.sit();return}if(DR.on&&e.code==='KeyR'){DR.repair();return}
  if(DR.on&&!/^(KeyM|KeyT|KeyY|KeyH|Tab|Escape)$/.test(e.code))return
  if(e.code==='Space')In.jump=true
  if(/^Digit[1-4]$/.test(e.code))setGear(+e.code[5]-1)
  if(e.code==='KeyL')setNames(!labelsOn);if(e.code==='KeyJ')openChallenges();if(e.code==='KeyR')openRinks();if(RINKS&&e.code==='KeyN'&&mode==='fly'&&realm==='world'){const a=newest($('#rC').value)[0];a&&goRink(a[1])}if(e.code==='KeyH')help();if(e.code==='KeyV')toggleArrow();if(e.code==='Tab')bigMap(!MP.big);if(e.code==='KeyM')toggleSound();if(realm==='world'&&e.code==='KeyT')cycle('time',TIMES);if(realm==='world'&&e.code==='KeyY')cycle('weather',WNAMES)
  if(e.code==='Slash'||e.code==='KeyF'){e.preventDefault();openSearch()}
  if(e.code==='Enter'){if(mode==='seek')PL.guess();else if(mode==='show')PL.goSeek();else if(mode==='score')PL.next()}
  if(e.code==='Escape'&&!document.pointerLockElement){bigMap(false);closePanels()}})
addEventListener('keyup',e=>{K[e.code]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0;In.up=0})
const cv=$('#c'),steer=()=>{try{cv.requestPointerLock()?.catch?.(()=>{})}catch(_){}};const LK={x:0,y:0};const look=(dx,dy,k)=>{if(mode==='show'||mode==='quiz')return;LK.x+=dx*k;LK.y+=dy*k} // the view glides after the hand
function glide(dt){if(!LK.x&&!LK.y)return;const q=1-Math.exp(-dt*24),x=LK.x*q,y=LK.y*q;LK.x-=x;LK.y-=y;if(Math.abs(LK.x)+Math.abs(LK.y)<1e-5)LK.x=LK.y=0;if(DR.on){DR.drag(-x,y);return}S.f=norm(rot(S.f,S.p,-x));S.pitch=clamp(S.pitch-y,-1.5,1.45);S.turn=(S.turn||0)+x}
cv.addEventListener('pointerdown',e=>{if(mode==='menu')return;
  if(TOUCH&&DR.on&&e.clientY>VH*.42){if(sticks['#stR'].down(e,true)){const q=$('#stR'),b=q.getBoundingClientRect();q.style.translate=`${e.clientX-b.left-b.width/2}px ${e.clientY-b.top-b.height/2}px`;e.preventDefault();cv.setPointerCapture(e.pointerId);return}}
  else if(TOUCH&&(mode==='fly'||mode==='seek')&&e.clientY>VH*(VW<VH?.6:.35)){const m=VW<VH?.46:.34,q=e.clientX<VW*m?'#stL':e.clientX>VW*(1-m)?'#stR':null;if(q&&sticks[q].down(e,true)){e.preventDefault();cv.setPointerCapture(e.pointerId);return}}
  if(document.pointerLockElement===cv){if(e.button===0&&mode==='fly'&&realm==='world'&&!RC.on)document.exitPointerLock();return} // one click frees the mouse and brings the clues, the next one flies on
  $('#search').blur();closePanels();if(e.pointerType==='mouse'&&e.button===0&&!TOUCH&&(mode==='fly'||mode==='seek')){DS.close();steer()}if(!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),m:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}}}) // a caught mouse has no pointer to hold
cv.addEventListener('pointermove',e=>{for(const q in sticks)if(sticks[q].is(e)){sticks[q].mv(e);return}
  if(!TOUCH&&document.pointerLockElement!==cv&&!drag&&Math.hypot(e.movementX,e.movementY)>2)wake(1800);if(document.pointerLockElement===cv){look(clamp(e.movementX,-120,120),clamp(e.movementY,-120,120),.0021);return}if(drag&&drag.id===e.pointerId){look(e.clientX-drag.x,e.clientY-drag.y,TOUCH?.0052:.0036);drag.m+=Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY}})
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{for(const q in sticks)sticks[q].up(e);if(drag?.id===e.pointerId){if(TOUCH&&drag.m<12&&performance.now()-drag.t<400)wake(3000);drag=null}}) // a tap wakes the buttons, looking around does not
addEventListener('wheel',e=>{if(mode==='menu'||DR.on||e.target!==cv&&!e.target.closest?.('#thr')&&!document.pointerLockElement)return;const n=performance.now(),q=n-(look.l||0);look.l=n;if(q<120&&n-(look.w||0)<450||n-(look.w||0)<180)return;look.w=n;setGear(S.gear+(e.deltaY<0?1:-1))},{passive:true})
const sticks={};function joystick(el,cb){const e0=$(el),nub=e0.firstElementChild;let id=null,cx=0,cy=0,m=70;const mv=e=>{let x=(e.clientX-cx)/m*1.25,y=(e.clientY-cy)/m*1.25;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}nub.style.transform=`translate(${x*m*.62}px,${y*m*.62}px)`;const c=v=>{const a=Math.abs(v);return a<.14?0:Math.sign(v)*((a-.14)/.86)**1.4};cb(c(x),c(-y),l)}
  const down=(e,free)=>{if(id!==null)return false;const r=e0.getBoundingClientRect();if(r.width<20)return false;m=r.width/2;cx=free?e.clientX:r.left+m;cy=free?e.clientY:r.top+m;id=e.pointerId;e0.classList.add('on');mv(e);return true},up=e=>{if(e.pointerId!==id)return false;id=null;cb(0,0,0);e0.classList.remove('on');nub.style.transform='';e0.style.translate='';return true}
  e0.addEventListener('pointerdown',e=>{e.preventDefault();if(down(e))e0.setPointerCapture(id)});e0.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)})
  for(const t of['pointerup','pointercancel','lostpointercapture'])e0.addEventListener(t,up);e0.addEventListener('contextmenu',e=>e.preventDefault());sticks[el]={down,up,mv,is:e=>e.pointerId===id}}
let wasUp=false;const usedSt=new Set(),stickUsed=s=>{if(usedSt.has(s))return;usedSt.add(s);if(usedSt.size===2){try{PD.Sticks=1}catch(e){}setTimeout(()=>document.body.classList.add('known'),2500)}};try{if(PD.Sticks)document.body.classList.add('known')}catch(e){} // the words on the sticks go once you know them
joystick('#stL',(x,y)=>{In.yaw=x;In.up=y;if(Math.hypot(x,y)>.3)stickUsed('L');if(y>.25&&!wasUp)In.jump=true;wasUp=y>.25});joystick('#stR',(x,y,l)=>{In.fx=x;In.fy=y;In.push=l>1.35;if(l>.5)stickUsed('R')}) // pushing far past the edge is boost, only in races
// in flight only the menu buttons fade away, the controls and the map stay
let zenAt=0,awake=0;const wake=ms=>{awake=Math.max(awake,performance.now()+ms)}
function zen(now){const fly=(mode==='fly'||mode==='seek')&&(!S.ground||DR.on)&&S.speed>7&&PANELS.every(q=>$(q).hidden);if(!fly)zenAt=now;document.body.classList.toggle('zen',fly&&now-zenAt>1300&&now>awake)}
// the mouse is free: let go of every key, come to a stop and show what is here
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement){drag=null;S.brake=false;cue.t=performance.now();cue.n++;return}wake(3500);if(!TOUCH&&lookBase()){for(const k in K)K[k]=0;S.brake=true;DS.soon()}})
/* the speed lever: four steps, it stays where you leave it and sets the top speed. The small text above it says how fast that is */
const THR=$('#thr'),setGear=g=>{S.gear=clamp(Math.round(g)||0,0,3);lever()}
function lever(){const v=stepV(),k=v*3.6,p=10**Math.max(0,Math.floor(Math.log10(k))-1),t=fmtSpeed(S.gear===3?v:Math.round(k/p)*p/3.6);if(lever.g!==S.gear){lever.g=S.gear;THR.style.setProperty('--u',S.gear/3);THR.setAttribute('aria-valuenow',S.gear+1)}if(lever.t!==t){lever.t=t;THR.lastElementChild.textContent=t;THR.setAttribute('aria-valuetext',t)}}
{let id=null;const mv=e=>{const r=THR.getBoundingClientRect(),h=THR.firstElementChild.offsetHeight,g=clamp(Math.round((r.bottom-3-h/2-e.clientY)/(r.height-6-h)*3),0,3);if(g===S.gear)return;setGear(g);tone2([[330+g*55,0]],.03);try{navigator.vibrate?.(10)}catch(_){}}
  THR.addEventListener('pointerdown',e=>{e.preventDefault();if(id!==null||e.button)return;id=e.pointerId;THR.setPointerCapture(id);THR.classList.add('on');startSound();mv(e)})
  THR.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});for(const t of['pointerup','pointercancel','lostpointercapture'])THR.addEventListener(t,e=>{if(e.pointerId===id){id=null;THR.classList.remove('on')}});THR.addEventListener('contextmenu',e=>e.preventDefault())}
cv.addEventListener('pointerdown',()=>{$('#pop').hidden=true})
const upright=()=>TOUCH&&VH>VW
async function fullscreen(){if(!TOUCH)return;try{await document.documentElement.requestFullscreen?.({navigationUI:'hide'})}catch(e){}}

/* ===== flight and feet ===== */
function moveBy(dir,ang){if(ang<1e-14)return;const k=norm(cross(S.p,dir));S.p=norm(rot(S.p,k,ang));S.f=rot(S.f,k,ang);S.v=rot(S.v,k,ang);S.f=norm(add(S.f,S.p,-dot(S.f,S.p)))}
/* ===== landing on a roof: fly into a building and the man swoops up its wall and comes down on the roof, on his feet ===== */
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
// the top of whatever is built at this point, t0: height of the thing that was hit
function roofAt(p,t0){const[la,lo]=geo(p);let h=-1e9;for(let i=0;i<4;i++){const o=h;solidsAt(la,lo,(t,b)=>{if(b<=Math.max(h,t0)+2&&t>h)h=t});if(h===o)break}return h>-1e8?h:null}
function perch(w,t0,flat){ // w: away from the wall
  const at=(d,m)=>norm(add(mul(S.p,R+S.alt),d,m)),hv=add(S.v,S.p,-dot(S.v,S.p)),dirs=flat?[norm(hv)]:[mul(w,-1),...(len(hv)>2?[norm(hv)]:[])];let best=null
  for(const d of dirs)for(let m=flat?0:.7;m<(flat?clamp(len(hv)*.16,2,13):11);m+=.45){const h=roofAt(at(d,m),t0);if(h===null||flat&&Math.abs(h-t0)>1.6){if(m>1.6)break;continue}
    const a=roofAt(at(d,m+.5),t0),b=roofAt(at(d,Math.max(0,m-.5)),t0),edge=a===null||b===null?2.5:0,sl=Math.abs((a??h)-(b??h)),q=flat?m*.2-sl-edge:h*.55-m*.13-sl*.9-edge;if(!best||q>best.q)best={q,d,m,h}}
  if(!best)return false
  const dh=best.h-S.alt,sp=len(S.v);S.perch={t:0,T:flat?clamp(.7+best.m*.05,.75,1.3):clamp(.95+Math.max(0,dh)/clamp(sp*.75,17,75),1,4.6),p0:S.p,h0:S.alt,w,to:mul(best.d,best.m),top:best.h,c:flat?.35:clamp(1.3+dh*.05,1.4,4.5),flat,out:flat?0:.95}
  S.fall=false;gust(flat?.4:.8);return true}
function perchStep(dt){const o=S.perch;o.t+=dt;const s=Math.min(1,o.t/o.T),b=o.flat?1-(1-s)**2.2:ease((s-.45)/.47),a=o.out*ease(s/.16)*(1-b),q=add(mul(o.p0,R+o.h0),add(mul(o.to,b),o.w,a)),old=mul(S.p,R+S.alt),up=o.flat?0:1-(1-clamp(s/.6,0,1))**2.3
  S.p=norm(q);S.alt=o.flat?o.h0+(o.top-o.h0)*ease(s*1.1)+o.c*Math.sin(Math.PI*s)*.6:s<.6?o.h0+(o.top+o.c-o.h0)*up:o.top+o.c*(1-ease((s-.6)/.4));[S.lat,S.lon]=geo(S.p);S.gnd=groundAt(S.lat,S.lon);S.floor=b>.3?o.top:S.gnd;if(o.flat){const h=roofAt(S.p,o.top);if(h!==null&&h<o.top+4)S.alt=Math.max(S.alt,h+.05)}
  S.v=mul(add(mul(S.p,R+S.alt),old,-1),1/Math.max(dt,.001));S.speed=len(S.v);S.boost=false;S.ground=S.fall=false;In.jump=false;S.pitch+=(-.2-S.pitch)*(1-Math.exp(-dt*1.6))
  if(s>=1){S.perch=null;S.alt=S.floor=o.top;S.v=[0,0,0];S.vu=0;S.speed=0;S.ground=true;S.land=.75;S.hold=true}}
// one broken number must never stay in the smooth values, or the picture is black until the next start
function heal(){for(const k of['fx','fy','yaw','up'])if(!Number.isFinite(In[k]))In[k]=0;if(!Number.isFinite(S.pitch))S.pitch=-.1;if(![...S.v,S.speed].every(Number.isFinite)){S.v=[0,0,0];S.speed=0}if(!Number.isFinite(S.yr))S.yr=0;if(!Number.isFinite(S.alt))S.alt=(Number.isFinite(S.gnd)?S.gnd:0)+300;if(![...S.p,...S.f].every(Number.isFinite)){const g=heal.g||[47.5,19.04];S.auto=S.perch=null;setPlace(g[0],g[1],S.alt,0)}else heal.g=[S.lat/DEG,S.lon/DEG]
  if(!Number.isFinite(fov))fov=62;if(!Number.isFinite(camD))camD=7;if(!Number.isFinite(bank))bank=0;if(!Number.isFinite(push))push=0;if(!Number.isFinite(lastV))lastV=0;if(!Number.isFinite(vlag))vlag=0;if(!Number.isFinite(eyeH))eyeH=1.35;if(!Number.isFinite(S.kick))S.kick=0;if(!Number.isFinite(MP.zz))MP.zz=undefined;if(![LK.x,LK.y].every(Number.isFinite))LK.x=LK.y=0;if(PO.f&&!PO.f.every(Number.isFinite))Object.assign(PO,{f:null,alt:null,vz:0});if(!Number.isFinite(PO.vz))PO.vz=0}
// at 30 pictures a second the car and everything near the ground still move in steps of a sixtieth: same bends, same jumps, same walls
function step(dt){const n=DR.on||S.alt-S.gnd<60?clamp(Math.round(dt*60),1,3):1;for(let i=0;i<n;i++)step1(dt/n)}
function step1(dt){
  if(mode==='show')return
  S.view=realm!=='world'||frame.view?frame.view||0:S.gear===0&&!S.ground?2:1 // travelling you only see the world; at a stroll the small body fits between houses and trees
  glide(dt)
  if(DR.on){const k=c=>K[c]?1:0,kt=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown'),ks=k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft');
    // keys only know all or nothing: turn them into a soft stick. A tap is a small correction, holding turns more, and only the handbrake gives full lock at speed
    {const s=Math.abs(DR.v),lim=k('Space')?1:mixK(1,.62,smooth(7,34,s)),to=ks*lim,c=DR.kst||0,back=!ks||c*ks<0,rate=(back?mixK(6,4,smooth(5,30,s)):mixK(3,1.15,smooth(3,30,s))*(k('Space')?1.8:1))*dt;DR.kst=c+clamp(to-c,-rate,rate)}DR.step(dt,{thr:clamp(kt+In.fy,-1,1),steer:clamp(DR.kst+In.fx,-1,1),key:!!kt,fast:k('ShiftLeft')||k('ShiftRight'),hand:!!k('Space')});In.jump=false;return}
  if(S.perch){perchStep(dt);return}
  S.indoor=!!(hall&&hall.mesh&&insideHall(hall,S.indoor?.5:-.8)) // indoors a wall is just a wall
  if(S.auto){autopilot(dt);return}
  const active=mode!=='menu'&&mode!=='quiz',k=c=>active&&K[c]?1:0
  let fy=clamp(k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')+(active?In.fy:0),-1,1),fx=clamp(k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft')+(active?In.yaw:0),-1,1),sx=active?In.fx:0
  let upi=clamp((k('Space')||k('KeyE'))-(k('KeyC')||k('ControlLeft')||k('KeyQ'))+(active?In.up:0),-1,1),boost=(k('ShiftLeft')||k('ShiftRight')||In.push&&RC.on)&&active
  if(mode==='menu')fy=.35
  S.yr=(S.yr||0)+(fx-(S.yr||0))*(1-Math.exp(-dt*7));if(Math.abs(S.yr)<.002)S.yr=0
  if(S.yr){const w=S.yr*(S.ground?2.4:1.5)*dt;S.f=norm(rot(S.f,S.p,-w));S.turn=(S.turn||0)+w}
  const up=S.p,right=cross(S.f,up),h=S.alt-S.gnd
  const wasAir=!S.ground;let vh
  if(RC.on&&mode==='fly'){ // race: level flight, the speed fits the course
    const go=performance.now()>=RC.t0,c=RC.c,sl=S.yr?1-.25*Math.abs(S.yr):1,vt=go?(fy>0?fy:fy<0?0:.0)*c.v*(boost?1.6:1)*sl:0,cur=len(S.v),v=cur+(vt-cur)*(1-Math.exp(-dt*(vt>cur?1.7:2.3)));S.f=norm(add(S.f,S.p,-dot(S.f,S.p)));const w=norm(add(add(cur>1?mul(S.v,1/cur):S.f,S.p,-dot(cur>1?mul(S.v,1/cur):S.f,S.p)),S.f,1-Math.exp(-dt*6)))
    if(boost&&!S.wasBoost&&go){S.kick=1;gust(1)}S.wasBoost=boost;if(TOUCH&&sx){S.f=norm(rot(S.f,S.p,-sx*1.4*dt));S.turn=(S.turn||0)+sx*1.4*dt}S.v=mul(cur>1?norm(add(mul(S.v,1/cur),add(S.f,mul(S.v,1/cur),-1),1-Math.exp(-dt*6))):S.f,v);moveBy(norm(add(S.v,S.p,-dot(S.v,S.p))),v/R*dt);[S.lat,S.lon]=geo(S.p)
    S.ra=clamp((S.ra||1)*Math.exp(upi*dt*.9),.35,2.2);S.alt+=(S.gnd+c.alt*S.ra-S.alt)*(1-Math.exp(-dt*2));S.speed=v;S.boost=boost;S.ground=S.fall=false;In.jump=false;raceTick();return}
  if(S.hold){if(!S.ground||Math.abs(fy)<.12&&Math.abs(sx)<.12&&!upi)S.hold=false;else fy=sx=upi=0} // he stays standing on the roof until you let go of the stick or key once
  if(S.ground){
    const top=Math.min(STEPV[S.gear],(isBird()?.4:1)*(boost?17:TOUCH?Math.hypot(fy,sx)>.8?8.5:4.6:4.6)),tv=add(mul(S.f,fy*top*(fy<0?.6:1)),right,sx*top*.8);vh=dot(S.v,up);const hv=add(S.v,up,-vh);S.v=add(add(hv,add(tv,hv,-1),1-Math.exp(-dt*9)),up,0)
    S.vu=0;if(In.jump||TOUCH&&upi>.3){S.ground=false;S.vu=8.5;S.fall=true;S.takeoff=performance.now()}}
  else if(S.fall){ // jumping or stepping off a roof; press again (or keep holding) to fly
    const tv=add(mul(S.f,fy*(boost?17:6)),right,sx*5);S.v=add(S.v,add(tv,S.v,-1),1-Math.exp(-dt*3));S.vu-=20*dt
    if(In.jump&&performance.now()-S.takeoff>80||upi>0&&performance.now()-S.takeoff>260){S.fall=false;S.v=add(S.v,up,Math.max(S.vu,6))}}
  else{
    // the fastest step flies level: only the stick or the keys change the height, and slowly enough to stay in control
    const bd=isBird(),fast=S.gear===3,gear=Math.min(GLOBE_V,stepV(h)*(boost?3:1)),cp=Math.cos(S.pitch),sp=Math.sin(S.pitch)
    let tv=(TOUCH||fast)&&mode!=='menu'?add(mul(S.f,(fy<0&&!TOUCH?fy*.4:fy)*gear),right,sx*gear*.8):mul(add(mul(S.f,cp),up,sp),(fy<0?fy*.4:fy)*gear);tv=add(tv,up,upi*(fast?clamp(h*.9,40,6e4):Math.max(S.gear?bd?5:9:3,gear*(TOUCH?.6:.45))));
    // carve: the direction follows quickly, the speed builds up, so turns feel like riding the air
    if(boost&&!S.wasBoost){S.kick=1;gust(1)}S.wasBoost=boost
    const cur=len(S.v),tar=len(tv);if(tar>.5)S.brake=false;const halt=3.2*smooth(3e3,3e4,cur);if(tar>.5&&cur>4&&dot(S.v,tv)/cur/tar>-.2){const m=tar>cur&&tar>3e3?Math.max(cur,30)*(tar/Math.max(cur,30))**(1-Math.exp(-dt*1.8)):cur+(tar-cur)*(1-Math.exp(-dt*(tar>cur?boost?2.6:1.9:1.35+halt))),d=norm(add(mul(S.v,1/cur),add(mul(tv,1/tar),mul(S.v,1/cur),-1),1-Math.exp(-dt*5.2)));S.v=mul(d,m)}
    else S.v=add(S.v,add(tv,S.v,-1),Math.min(1-Math.exp(-dt*((tar>.5?2.4:S.brake?4:1.5)+halt)),cur<60&&tar>3e3?400*dt/tar:1))}
  In.jump=false
  // move in small bites so walls work
  vh=S.fall||S.ground?S.vu:dot(S.v,up);let hv=add(S.v,up,-dot(S.v,up)),hs=len(hv);const bH=isBird()?.42:1.7,stp=isBird()?.35:1.3,gap=inView()?.5:.35,solid=hs<420&&S.alt-S.gnd<900,n=solid?clamp(Math.ceil(hs*dt/1.2),1,14):1
  for(let i=0;i<n;i++){const p0=S.p,a0=S.alt;if(hs>.01)moveBy(norm(add(S.v,S.p,-dot(S.v,S.p))),hs*dt/n/(R+S.alt));S.alt+=vh*dt/n;[S.lat,S.lon]=geo(S.p)
    if(solid)solidsAt(S.lat,S.lon,(t,b,out)=>{if(S.alt>=t-stp||S.alt+bH<b)return;if(b>S.gnd+(isBird()?.9:2.4)&&b-S.alt>.2){S.alt=b-bH-.02;vh=Math.min(vh,0);S.vu=Math.min(S.vu||0,0);const u=dot(S.v,S.p);if(u>0)S.v=add(S.v,S.p,-u);return} // a ceiling
      const o=out();if(!o||S.perch)return;const d=Math.hypot(...o)
      if(!S.ground&&!S.fall&&(mode==='fly'||mode==='seek')&&d>.001&&t-S.gnd>2.5){const B=basisOf(S.lat,S.lon),w=norm(add(mul(B.e,o[0]),B.n,o[1])),into=-dot(S.v,w)
        if(into<-.35*hs&&hs>8){let was=false;const[l0,o0]=geo(p0);solidsAt(l0,o0,(t,b)=>{if(a0<t-stp&&a0+bH>b)was=true}) // past the middle of a thin wall in one bite: back to this side of it
          if(!was){const h=norm(add(S.v,S.p,-dot(S.v,S.p)));S.p=p0;S.alt=a0;[S.lat,S.lon]=geo(S.p);if(S.indoor||!perch(mul(h,-1),t)){S.v=mul(S.v,.1);hs*=.1}return}}
        if(!S.indoor&&into>1.5&&into>(isBird()?.80:.35)*hs){moveBy(w,(d+.35)/(R+S.alt));[S.lat,S.lon]=geo(S.p);if(!perch(w,t))S.v=add(S.v,w,into);return}}
      if(d>7||t-S.alt<(isBird()?.8:2.2)){if(t-S.alt<60)S.alt=t+.02;return}
      const c=(d+gap)/d,B=basisOf(S.lat,S.lon),w=norm(add(mul(B.e,o[0]),B.n,o[1]));moveBy(w,d*c/(R+S.alt));const into=dot(S.v,w);if(into<0)S.v=add(S.v,w,-into);[S.lat,S.lon]=geo(S.p)});if(S.perch)return}
  if(S.view&&S.alt-S.gnd<40&&S.speed<140&&mode!=='menu')stems()
  // at such a speed mountains come in one picture: look ahead, rise over them in time and come back to the height from before
  if(hs>3e3&&!S.ground&&!S.fall&&mode!=='menu'){if(S.cr==null||upi)S.cr=S.alt;let t=S.gnd;const d=norm(add(S.v,S.p,-dot(S.v,S.p)));for(let i=1;i<7;i++)t=Math.max(t,groundAt(...geo(norm(add(S.p,d,hs*i*.09/R)))));const w=Math.max(S.cr,t+60);S.alt+=(w-S.alt)*(1-Math.exp(-dt*(w>S.alt?8:1.4)))}else S.cr=null
  S.gnd=groundAt(S.lat,S.lon);const rough=groundAt.z<11;let floor=S.gnd,roof=false;if(S.alt-S.gnd<900)solidsAt(S.lat,S.lon,t=>{if(t<=S.alt+1.6&&t>floor){floor=t;roof=true}})
  const ice=RK.close[0];if(ice&&!ice.arena&&ice.d<26&&Math.abs(floor-ice.h)<1.5)floor=ice.h+.45
  S.floor=floor;hs=len(add(S.v,S.p,-dot(S.v,S.p)))
  if(S.ground){if(S.alt-floor>1.1){S.ground=false;S.fall=true;S.vu=0;S.takeoff=performance.now()+300}else S.alt=floor}
  else if(rough&&S.alt<floor+60){S.alt=floor+60;S.fall=false;S.vu=0} // ground here is not loaded yet: hover, do not land
  else if(S.alt<=floor+.05){const vd=S.fall?S.vu:dot(S.v,S.p);if(roof&&!S.fall&&hs>=34&&hs<420&&vd<-2&&(mode==='fly'||mode==='seek')&&!S.indoor){S.alt=floor+.05;if(perch([0,0,0],floor,1))return}
    if(hs<34&&!(isBird()&&S.pitch>-.45)||S.fall||fy<=0||upi<0){S.ground=true;S.land=clamp(-vd/18,.25,1);S.alt=floor;S.fall=false;S.vu=0;S.v=add(S.v,S.p,-dot(S.v,S.p));if(vd<-14)puff()}
    else{S.alt=floor+.05;if(vd<0)S.v=add(S.v,S.p,-vd);S.alt=Math.max(S.alt,floor+(isBird()?.3:.9))}}
  S.alt=Math.min(S.alt,3e6);S.speed=S.fall?Math.hypot(len(add(S.v,S.p,-dot(S.v,S.p))),S.vu):len(S.v);S.boost=boost;S.land*=Math.exp(-dt*4)}
function flyTo(lat,lon,then,h1=190){DR.leave(1);const a=S.p,b=dirOf(lat*DEG,lon*DEG),d=Math.acos(clamp(dot(a,b),-1,1))*R;const B=d>30?norm(cross(a,b)):S.p;S.ground=false;S.fall=false;S.perch=null
  S.auto={h1,a,axis:B,ang:d/R,d,t:0,T:clamp(3+Math.log10(1+d/800)*2.6,3,13),h0:S.alt,peak:Math.min(d*.22,900000),then};S.auto.dir=norm(cross(B,a));S.auto.stop=Math.max(0,d-420)/R}
function autopilot(dt){const o=S.auto;o.t+=dt;const u=clamp(o.t/o.T,0,1),e=u<.5?16*u**5:1-(-2*u+2)**5/2,ang=o.stop*e,prev=S.p;S.p=norm(rot(o.a,o.axis,ang));const dir=norm(cross(o.axis,S.p));S.f=norm(add(S.f,add(dir,S.f,-1),1-Math.exp(-dt*3)));S.f=norm(add(S.f,S.p,-dot(S.f,S.p)));[S.lat,S.lon]=geo(S.p);S.gnd=groundAt(S.lat,S.lon)
  S.alt=mixn(o.h0,S.gnd+o.h1,smooth(0,1,u))+o.peak*Math.sin(Math.PI*e);S.speed=o.ang>1e-6?o.stop*R*(u<.5?80*u**4:5*(-2*u+2)**4)/o.T:0;S.pitch+=((o.h1>1e6?-1.42:u>.6?o.h1>2e4?-1:-.3:-.1)-S.pitch)*(1-Math.exp(-dt*2));S.v=mul(dir,Math.max(20,S.speed))
  if(u>=1){S.auto=null;S.v=mul(dir,12);S.speed=12;o.then?.()}}

/* ===== three ways to see: 0 from behind, 1 through his eyes, 2 as a bird ===== */
S.view=0;let eyeH=1.35
const isBird=()=>S.view===2&&mode!=='menu'&&mode!=='show'&&!DR.on,inView=()=>S.view>0&&!DR.on&&mode!=='menu'&&mode!=='show'&&!frame.front
const first=makeFirst(U);front.add(first.root);let vph=0,vlag=0
// among the trees: stems are solid for the bird and for the eyes, you slip around them
function stems(){const d=det.get(Math.floor(myOf(S.lat)*16384)*16384+Math.floor((((mxOf(S.lon)%1)+1)%1)*16384));if(!d||d.st!==2||!d.obj)return;const p=add(mul(S.p,R+S.alt),d.cen,-1),lim=d.sol.span/BK*.8,bh=isBird()?.25:1;let px=0,py=0,pz=0
  for(const o of d.obj)if(o.bl&&o.nearIx!==5)for(const m of o.bl){if(Math.hypot(p[0]-m.mid[0],p[1]-m.mid[1],p[2]-m.mid[2])>lim+90)continue;const a=m.geometry.attributes.ip.array,n=m.geometry.instanceCount;for(let i=0;i<n;i++){const x=p[0]-a[i*4],y=p[1]-a[i*4+1],z=p[2]-a[i*4+2],s=a[i*4+3];if(x*x+y*y+z*z>s*s)continue;const h=x*S.p[0]+y*S.p[1]+z*S.p[2];if(h>s*.42||h<-bh)continue;const X=x-S.p[0]*h,Y=y-S.p[1]*h,Z=z-S.p[2]*h,q=Math.hypot(X,Y,Z),r=s*.042+(isBird()?.28:.42);if(q<r&&q>1e-3){const k=(r-q)/q;px+=X*k;py+=Y*k;pz+=Z*k}}}
  const l=Math.hypot(px,py,pz);if(l>1e-3){const w=[px/l,py/l,pz/l];moveBy(w,Math.min(l,.6)/(R+S.alt));[S.lat,S.lon]=geo(S.p);const into=dot(S.v,w);if(into<0)S.v=add(S.v,w,-into*.9)}}

/* ===== camera ===== */
let camD=7,fov=62,bank=0,push=0,lastV=0
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches
const inSolid=(p,a)=>{let hit=false;const[la,lo]=geo(p);solidsAt(la,lo,(t,b)=>{if(a<t&&a>b)hit=true});return hit}
function camera(dt){let look,upv,pos
  if(mode==='show'){const o=Game.view;o.a+=dt*.05;const[,la,lo,d,h]=Game.place,c=dirOf(la*DEG,lo*DEG),B=basisOf(la*DEG,lo*DEG),gh=groundAt(la*DEG,lo*DEG),dir=add(mul(B.n,Math.cos(o.a)),B.e,Math.sin(o.a));pos=add(mul(c,R+gh+h),dir,d)
    const[cla,clo]=geo(norm(pos)),cg=groundAt(cla,clo),al=len(pos)-R;if(al<cg+25)pos=mul(norm(pos),R+cg+25);look=norm(add(mul(c,R+gh+Math.min(h*.25,60)),pos,-1));upv=c}
  else{const up=S.p,cp=Math.cos(S.pitch),sp=Math.sin(S.pitch);look=add(mul(S.f,cp),up,sp);const prone=smooth(8,60,S.ground?0:S.speed),acc1=clamp((S.speed-lastV)/Math.max(dt,.004)/Math.max(20,S.speed),-2,2),far=(S.ground?4.6:mixn(5.2,7.4,smooth(5,300,S.speed)))+(CALM?0:clamp(push,-.7,1.9)+(S.kick||0)*1.1);push+=(acc1*1.5-push)*(1-Math.exp(-dt*4));lastV=S.speed;S.kick=(S.kick||0)*Math.exp(-dt*2.2);camD+=(far-camD)*(1-Math.exp(-dt*4))
    const head=mul(up,R+S.alt+(S.ground||S.fall?1.5:1.4)),r=cross(S.f,up);let d=camD;const near=S.alt-S.gnd<700
    if(near)for(let i=1;i<=10;i++){const q=add(add(head,look,-camD*i/10),up,.55*i/10),l=len(q);if(inSolid(mul(q,1/l),l-R)){d=Math.max(1.3,camD*(i-1)/10);break}}
    pos=frame.front?add(add(add(head,S.f,2.2),cross(S.f,up),1.3),up,.3):add(add(head,look,-d),up,d*mixn(.1,.24,prone));if(near){const l=len(pos),[a,b]=geo(mul(pos,1/l)),g=groundAt(a,b)+.45;if(l-R<g)pos=mul(pos,(R+g)/l)}if(!CALM&&!S.ground){const q=smooth(120,1500,S.speed)*.035+(S.kick||0)*.03,t=performance.now()*.001;pos=add(add(pos,up,(Math.sin(t*31)+Math.sin(t*47.3))*q),cross(S.f,up),(Math.sin(t*37.1)+Math.sin(t*23.7))*q)}
    upv=up;look=norm(add(frame.front?head:add(head,look,mixn(30,9,prone)),pos,-1))
    const b=clamp((S.turn||0)/Math.max(dt,.004)*.3,-.75,.75);S.turn=0;bank+=((S.ground?0:b*smooth(8,60,S.speed))-bank)*(1-Math.exp(-dt*3.5))}
  if(inView()){ // first person: the eyes sit on the body, the head leans into turns and works with every stroke
    const b=isBird(),up=S.p,cl=clamp(PO.vz/Math.max(6,S.speed),-1,1),eff=S.ground?0:Math.max(0,cl)*(1-smooth(60,300,S.speed));vph+=dt*(b?14:4.5);const amp=CALM?0:b?.05*eff+.006:S.ground?Math.min(1,S.speed/3)*.035:.05*eff+.012,rt=cross(S.f,up)
    vlag+=((S.ground?0:clamp((bank||0)*.10,-.12,.12))-vlag)*(1-Math.exp(-dt*3));eyeH+=((b?.34:S.ground||S.fall?1.62-S.land*.5:1.35)-eyeH)*(1-Math.exp(-dt*7));const eh=eyeH;pos=add(add(mul(up,R+S.alt+eh),up,Math.sin(vph)*amp),rt,vlag+(CALM||S.ground?0:Math.sin(performance.now()*.041)*smooth(90,900,S.speed)*.03))
    const g=Math.max(S.gnd,-1e3)+.15;if(len(pos)-R<g)pos=mul(up,R+g);const cp=Math.cos(S.pitch),sp=Math.sin(S.pitch);look=add(mul(S.f,cp),up,sp);upv=up}
  let dc=null;if(DR.on&&mode==='fly'){dc=DR.camera(dt,{p:camPos,l:camLook});pos=dc.pos;look=dc.look;upv=dc.upv;bank=0}
  camPos=pos;const l=len(pos);camLL=geo(mul(pos,1/l));camAlt=l-R;camLook=look
  const z=mul(look,-1),x=norm(cross(upv,z)),y=cross(z,x),m=new THREE.Matrix4().makeBasis(V3(x),V3(y),V3(z));cam.quaternion.setFromRotationMatrix(m);if(mode!=='show')cam.rotateZ(-bank*(CALM?.15:inView()?isBird()?.95:.7:.42))
  const iv=inView(),f=mode==='show'?50:dc?dc.fov:iv?Math.min(VW<VH?106:102,(isBird()?VW<VH?92:82:VW<VH?86:70)+(CALM?.4:1)*(14*smooth(8,90,S.speed)+8*smooth(120,2600,S.speed)+6*(S.kick||0))):62+(CALM?.4:1)*(15*smooth(12,120,S.speed)+17*smooth(120,2600,S.speed)+8*(S.kick||0))*(S.auto?.6:1)+(VW<VH?20:0);fov+=(f-fov)*(1-Math.exp(-dt*4.5));const agl=Math.max(0,camAlt-S.gnd);cam.fov=fov;cam.near=dc?.45:iv?clamp(agl*.012,.16,3.6):clamp(agl*.06,mode==='show'?2:.55,agl>260||mode==='show'?40000:3.6);cam.far=dc?7e4:Math.max(9e4,Math.sqrt(2*R*Math.max(100,camAlt))*1.4+5e5);cam.updateProjectionMatrix();cam.updateMatrixWorld()}

/* ===== time of day, weather and the small living things ===== */
const life=makeLife({U,FOG,TOON,LOW});scene.add(life.drops,life.bolt,life.birds)
const SKY=makeSky({noFlash:CALM,onLive:ok=>toast(ok?_L(`${WNAMES[SKY.live]} there now, ${Math.round(SKY.temp)} °C`,`Most ott: ${_t(WNAMES[SKY.live]).toLowerCase()}, ${Math.round(SKY.temp)} °C`):_L('No live weather right now, so the sun shines','Most nincs élő időjárás, ezért süt a nap')),onBolt:d=>{const a=Math.random()*6.28,B=basisOf(...camLL),f=norm(add(camLook,B.u,-dot(camLook,B.u))),q=rot(f,B.u,(Math.random()-.5)*1.5);life.strike(q,B.u,cross(q,B.u),d,S.gnd-camAlt);thunder(d)}})
const LEFT=new Set('United Kingdom,Ireland,Malta,Cyprus,Australia,New Zealand,Japan,India,Pakistan,Bangladesh,Sri Lanka,Nepal,Bhutan,Thailand,Malaysia,Singapore,Indonesia,Brunei,Hong Kong,Macao,South Africa,Namibia,Botswana,Zimbabwe,Zambia,Malawi,Mozambique,Tanzania,Kenya,Uganda,Lesotho,Eswatini,eSwatini,Mauritius,Seychelles,Jamaica,Bahamas,The Bahamas,Barbados,Trinidad and Tobago,Guyana,Suriname,Papua New Guinea,Fiji,Solomon Islands,Samoa,Tonga,East Timor,Timor-Leste'.split(','))
const DR=makeDrive({map:$('#map'),wild:()=>WILD.root.visible?WILD.meshes:[],left:(la,lo)=>LEFT.has(countryAt(la/DEG,lo/DEG)),real:()=>isReal(),S,U,ren,scene,LOW,FOG,CSH,TREES,buildMat,run,groundAt,solidsAt,geo,moveBy,det,marks,TOUCH,CALM,inSolid,SKY,cam,eye:()=>camPos,skip:()=>frame.skip,toast:(t,m)=>toast(t,m),ready:()=>!!CFG.tiles,light:()=>weak(),mode:()=>mode,busy:()=>detWant>0,dragging:()=>!!drag,tall:()=>VW<VH,audio:()=>au,noise:()=>wind.src,sound:()=>sound,onEnter(){setAim(null);closePanels();carBtn()},onLeave(){In.fx=In.fy=0;carBtn()}})
const WILD=makeWild({U,FOG,CSH,LOW,S,ren,groundAt,ground:(e,n)=>FLW.ground(e,n),open:()=>FLW.open(),roadAt:(la,lo)=>DR.roadAt(la,lo),heading:()=>DS_head(),near:()=>camAlt-S.gnd<300});scene.add(WILD.root)
const lit=i=>Math.min(1,U.uAmb.value.getComponent(i)+U.uKey.value.getComponent(i)*.3);let lastDt=.016
function skyTick(dt,c,B,up){lastDt=dt;const inn=hall&&hall.mesh&&insideHall(hall),W3=(o,a)=>o.value.set(a[0],a[1],a[2]),w3=a=>add(add(mul(B.e,a[0]),B.n,a[1]),B.u,a[2]),sp=smooth(18000,90000,camAlt)
  SKY.step(dt,{lat:camLL[0]/DEG,lon:camLL[1]/DEG,alt:camAlt,ground:S.gnd,space:sp,calm:mode==='show'||inn||realm==='learn'});const W=SKY.W
  W3(U.uAmb,SKY.amb);W3(U.uKey,SKY.key);W3(U.uMid,SKY.mid);W3(U.uTop,SKY.top);W3(U.uGlow,SKY.glow);W3(U.uCl,SKY.cloud);U.uFog.value.setRGB(...SKY.fog);U.uNite.value=SKY.nite;U.uStars.value=SKY.stars;U.uSunV.value=SKY.sunV;U.uBow.value=SKY.bow*(1-sp)
  const cv=mode==='show'||realm==='learn'?0:SKY.cover*(1-sp);U.uCov.value=cv;U.uWet.value=mode==='show'||realm==='learn'?0:SKY.wet*(1-cv);U.uRain.value=W.rain;U.uMist.value=Math.min(1,W.rain*.7+W.fog*1.2+W.snow*.4);U.uWind.value=SKY.wind?clamp(.35+SKY.wind[0]*.17,.35,4):1+W.rain*1.2+W.storm*2.5;{const q=SKY.sea,h=q?Math.min(4,q.h):0,a=q?q.dir*DEG:0;U.uWv.value.set(-Math.sin(a),Math.cos(a),h)}
  U.uAx.value.copy(V3(B.e));U.uAz.value.copy(V3(B.n));U.uSunD.value.copy(V3(w3(SKY.sun)));U.uMoonD.value.copy(V3(norm(w3(SKY.moon))));U.uMoonL.value.copy(V3(norm(w3(SKY.sunT))));U.uMoonK.value=mode==='show'||inn?0:SKY.moonK;{const td=realm==='learn'||mode==='show'?null:SKY.tide;U.uTd.value.set(td?td.k:.5,td?td.range:0);U.uDay.value+=((SKY.true&&realm==='world'&&mode!=='show'?1:0)-U.uDay.value)*Math.min(1,dt*2);const sk=mode==='show'||inn?0:Math.max(sp,SKY.stars);STARS(SKY.ms,sk,labelsOn&&mode==='fly'&&!DR.on?(1-sp)*smooth(.35,.8,SKY.stars):0,VW,VH,ren.getPixelRatio())}U.uSun.value.copy(V3(norm(w3(SKY.light))));{const g=SKY.grey,o=skyTick.c,dd=o?add(c,o,-1):[0,0,0],far=Math.hypot(...dd)>2e5;skyTick.c=c;const q=U.uCs.value,m=v=>((v%133000)+133000)%133000;if(!far){const wi=SKY.windNow;q.x=m(q.x+dot(dd,B.e)+dt*wi[0]*1.4);q.y=m(q.y+dot(dd,B.n)+dt*wi[1]*1.4);drift[0]+=dt*wi[1]*1.4/R;drift[1]+=dt*wi[0]*1.4/R/Math.max(.1,Math.cos(camLL[0]))}const cv2=W.cov;U.uCv.value.set((mode==='show'?0:.26)*(1-g)*(1-SKY.nite)*(1-sp),.60-.22*cv2,0);U.uSkA.value.set((1-g*.8)*.9,smooth(.35,.85,g)*(1-smooth(2600,4200,camAlt)),0)}
  haze(B,up);{const q=mode==='show'||CM.on||realm==='learn'?[0,0,0]:seasonOf(SKY.season,camLL[0]/DEG,new Date());U.uSea.value.set(...q)}
  const dry=inn||mode==='show'||DR.on&&DR.road?.deck===3?0:1;life.dropStep(dt,c,B.e,up,B.n,W.rain*dry,W.snow*dry);life.boltStep(dt);life.birdStep(performance.now(),c,B.e,up,B.n,camAlt-S.gnd,S.gnd,mode!=='show'&&!inn&&camAlt-S.gnd<900&&S.speed<900&&SKY.nite<.5&&W.rain<.3)
  const G2=life.GU;G2.uG.value=(DR.on?1-smooth(27,33,S.speed):1-smooth(26,70,S.speed))*(QL.det>.6&&!calmNow()?1:0);const hp=add(mul(S.p,R+S.alt),c,-1);G2.uHero.value.set(hp[0],hp[1],hp[2],S.ground?0:smooth(3,20,S.speed))}
// screen place to compass direction, measured from the sun: x towards it, y to its side
const HZ=new THREE.Vector2();function haze(B,up){const g=SKY.glow,s=w3v(U.uSunD.value),a=norm(add(s,up,-dot(s,up))),b=cross(up,a),e=cam.matrixWorld.elements,h=Math.tan(cam.fov*DEG/2),w=h*cam.aspect;ren.getDrawingBufferSize(HZ)
  for(const[o,k]of[[U.uHzX.value,a],[U.uHzY.value,b]]){const r=dot([e[0],e[1],e[2]],k)*w,u=dot([e[4],e[5],e[6]],k)*h,f=-dot([e[8],e[9],e[10]],k);o.set(f-r-u,2*r/HZ.x,2*u/HZ.y)}
  U.uHzG.value.set(g[0],g[1],g[2],Math.min(1,Math.hypot(...g))*.62);const F=SKY.fog,M=SKY.mid;U.uHzB.value.set(...F.map((v,i)=>v*.42+M[i]*.58))}
const w3v=v=>[v.x,v.y,v.z]
function thunder(d){if(!au||!sound||mode==='menu')return;const t=au.currentTime+Math.min(5,d/340),k=1-d/6000,s=au.createBufferSource(),f=au.createBiquadFilter(),g=au.createGain();s.buffer=wind.src;s.loop=true;f.type='lowpass';f.frequency.setValueAtTime(260,t);f.frequency.exponentialRampToValueAtTime(70,t+3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.1*k,t+.3);g.gain.linearRampToValueAtTime(.5*k,t+.8);g.gain.linearRampToValueAtTime(.75*k,t+1.3);g.gain.setTargetAtTime(0,t+1.3,.7);s.connect(f).connect(g).connect(au.out);s.start(t,Math.random()*4);s.stop(t+5)}
let rainG=null;function rainSound(){if(!au)return;if(!rainG){const s=au.createBufferSource(),f=au.createBiquadFilter();const b=au.createBuffer(1,au.sampleRate*2,au.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=1500;f.Q.value=.2;rainG=au.createGain();rainG.gain.value=0;s.connect(f).connect(rainG).connect(au.out);s.start()}rainG.gain.setTargetAtTime(sound&&mode!=='menu'&&mode!=='show'?SKY.W.rain*.045*(hall&&hall.mesh&&insideHall(hall)?.3:1):0,au.currentTime,.9)}

/* ===== put everything around the camera ===== */
const VSC=new THREE.Vector3()
const PO={f:null,alt:null,vz:0} // the pose: where the man faces, how fast he really rises or sinks
function place(now,dt){const c=camPos,up=norm(c),B=basisOf(...camLL),rel=(o,q)=>o.position.set(q[0]-c[0],q[1]-c[1],q[2]-c[2]),neg=V3(mul(c,-1))
  U.uUp.value.copy(V3(up));skyTick(dt,c,B,up);U.uT.value=now/1000;U.uSnow.value=CM.on?1e7:Math.max(150,5000*(1-Math.pow(Math.abs(camLL[0])/DEG/72,1.6)))
  const sp=smooth(18000,170000,camAlt);U.uSpace.value=sp;U.uDip.value=Math.acos(R/(R+Math.max(0,camAlt)));U.uFogV.value=((LOW?20000:27000)+camAlt*11)*SKY.vis*(1-.5*RU.uReal.value*(1-smooth(300,5000,camAlt-S.gnd)))
  core.material.color.setRGB(.11*lit(0),.706*lit(1),.96*lit(2));caps[0].material.color.setRGB(.94*lit(0),.975*lit(1),lit(2));caps[1].material.color.copy(caps[0].material.color)
  budget=1;const gOn=life.GU.uG.value>.02&&camAlt-S.gnd<60&&RU.uReal.value<=.5;for(const n of shown){rel(n.mesh,n.cen);n.mesh.sk=n.mesh.position.length();if(n.z>=20){const g=gOn&&n.mesh.sk-n.mesh.geometry.boundingSphere.radius<life.GU.uR.value;if(g&&!n.grass)n.grass=life.grass(n,n.gp);if(n.grass)n.grass.visible=g}}for(const o of pieces){rel(o.mesh,o.cen);o.mesh.sk=o.mesh.position.length()}
  const RT=RU.uReal.value>.5&&DR.far;for(const d of det.values())if(d.st===2){const t=Math.max(0,now-d.t0)/900;d.grow.value=t>=1?1:1-Math.pow(1-t,3)*Math.cos(t*7);const di=len(add(d.cen,c,-1));for(const o of d.obj){rel(o,d.cen);if(o.life){o.visible=di<o.life&&d.grow.value===1&&(!o.isLamp||SKY.nite>.03);continue}if(o.isTree)o.sk=di;else if(o.mid){o.sk=len(add(add(d.cen,o.mid),c,-1))-o.rad;if(o.small)o.visible=o.sk<G.small*QL.det*(RU.uReal.value>.5?1:LKS.small)}if(o.isTree){o.visible=di<(LOW?2400:4400);const bs=o.geometry.boundingSphere,f=RT?2:o.position.distanceTo(VSC.copy(bs.center).negate())-bs.radius>(LOW?250:400);if(o.far1!==f)if(f===2)leafy(o,d,o.nearIx);else{if(o.tm)o.material=o.tm;o.far1=f;const b=(f?TREES_FAR:TREES)[o.nearIx],g=o.geometry;g.index=b.index;for(const s of['position','normal','part'])g.setAttribute(s,b.attributes[s])}const near=di<(LOW?1050:1750)&&o.total>250;if(near&&!o.bl&&budget>0){budget--;blocks(d,o)}if(o.bl&&di>2300)dropBlocks(o)
      if(o.bl){o.visible=false;for(const m of o.bl){rel(m,d.cen);const q=m.sk=len(add(add(d.cen,m.mid),c,-1)),fl=RT?2:q>(LOW?170:250);if(m.far1!==fl)if(fl===2)leafy(m,d,o.nearIx);else{if(m.tm)m.material=m.tm;m.far1=fl;const b=(fl?TREES_FAR:TREES)[o.nearIx],g=m.geometry;g.index=b.index;for(const s of['position','normal','part'])g.setAttribute(s,b.attributes[s])}const k=RT?Math.max(.7,treeQ):treeQ*(1-.5*smooth(330,700,q)-.3*smooth(700,1300,q));m.geometry.instanceCount=Math.ceil(m.total*k);m.material.uniforms.fat.value=1+.75*(1-Math.min(1,k))}}
      else if(RT)o.geometry.instanceCount=o.total;else{const n=Math.min(o.total,G.far)*treeQ*(1-.3*smooth(1500,3000,di));o.geometry.instanceCount=Math.ceil(n);o.material.uniforms.fat.value=1+.95*(1-Math.min(1,n/o.total))}}}}
  for(const m of marks)if(m.mesh&&m.cen){const t=(now-m.t0)/900;m.grow.value=t>=1?1:1-Math.pow(1-t,3);const vs=isBird()&&!m.ends&&!m.arena?1+.42*smooth(24,110,m.hgt):1;m.vs+=(vs-m.vs)*(1-Math.exp(-dt*3));if(Math.abs(vs-m.vs)<.002)m.vs=vs;m.mesh.matrix.copy(m.rot).scale(VSC.set(1,m.vs,1)).setPosition(m.cen[0]-c[0],m.cen[1]-c[1],m.cen[2]-c[2]);m.mesh.matrixWorldNeedsUpdate=true}
  if(FLW){const q=U.uSea.value;FLW.step(now,c,shown.map(n=>n.mesh).concat(pieces.map(o=>o.mesh)),RU.uReal.value>.5&&mode==='fly'&&camAlt-S.gnd<90&&S.speed<75&&QL.det>.45&&!(DR.on&&DR.road?.deck===3),DR.on&&DR.F,Math.max(0,1-.75*q.x-q.z),Math.max(.45,treeQ),q.z,RICH>1)
    {const h=camAlt-S.gnd;WILD.step(now,dt||.016,c,basisOf(S.lat,S.lon),FLW.mesh.visible&&h<90,DR.on?1.25:h<12?S.speed>12?1.5:1:h<40&&S.speed>6?1.3:0)}}
  FL.place(c);DR.place(now,dt,c,basisOf(S.lat,S.lon));
  const ca=1-smooth(14000,30000,camAlt);clouds.visible=ca>0;let puffy=0
  if(ca>0){if(now-cloudAt>400){cloudAt=now;cloudCells()}CLD.CU.uCt.value.set(...SKY.tint);if(frames%2||dt>.025||!clouds.geometry.instanceCount)CLD.fill(cloudList,c,up,ca*(1-.9*smooth(.15,.8,SKY.W.fog*(1-SKY.W.rain)*(1-SKY.W.snow))),SKY.grey);for(const q of cloudList){const x=q.c[0]-c[0],y=q.c[1]-c[1],z=q.c[2]-c[2],d=Math.hypot(x,y,z);if(d>q.s)break;const v=x*up[0]+y*up[1]+z*up[2],hd=Math.sqrt(Math.max(0,d*d-v*v));puffy=Math.max(puffy,1-Math.hypot(hd/(q.s*.60),v/(q.s*.30)))}}
  if(puffy>0)$('#white').style.background=`rgb(${SKY.cloud.map(v=>Math.min(255,v*255)|0)})`;$('#white').style.opacity=clamp(puffy*2.2,0,.88)
  shell.material.uniforms.al.value=smooth(24000,70000,camAlt);shell.visible=camAlt>24000&&!CM.on;shell.position.copy(neg);core.position.copy(neg);core.visible=camAlt>1500;caps.forEach(m=>{m.position.copy(neg);m.visible=Math.abs(camLL[0])>.9||camAlt>2e5})
  const show=mode!=='show'&&mode!=='quiz'&&!DR.on&&!(mode==='menu'&&VW<VH);hero.root.visible=show&&!inView()&&realm!=='world';first.root.visible=show&&inView()&&realm!=='world';U.uClr.value.set(...(inView()?[.03,.075]:[.22,.36]));blobSh.visible=false;streaks.visible=false
  if(show){const hp=mul(S.p,R+S.alt);rel(hero.root,hp);if(S.fresh){S.fresh=false;PO.f=S.f;PO.alt=null;PO.vz=0}const air=!S.ground,vt=add(S.v,S.p,-dot(S.v,S.p)),vh=len(vt),da=S.alt-(PO.alt??S.alt),vz=Math.abs(da)<Math.max(60,S.speed*dt*3)&&dt>.0005?da/dt:PO.vz;PO.alt=S.alt;PO.vz+=(clamp(vz,-9e4,9e4)-PO.vz)*(1-Math.exp(-dt*12))
    // he turns to where he moves, also sideways and backwards; hovering he looks where you look
    const want=vh>(air?2.5:.7)?mul(vt,1/vh):air?S.f:PO.f||S.f;let f=PO.f||S.f;f=norm(add(f,S.p,-dot(f,S.p)));const an=Math.atan2(dot(want,cross(f,S.p)),dot(want,f));f=norm(rot(f,S.p,-an*(1-Math.exp(-dt*(air?8:11)))));PO.f=f
    const hf=S.alt-(S.floor||S.gnd),down=air&&(S.fall||(S.perch?S.perch.t/S.perch.T>.52:PO.vz<-.6&&vh<34&&hf<Math.max(1.5,-PO.vz*.6))),x=norm(cross(S.p,f)),k=air&&!down?smooth(4,22,S.speed):0
    hero.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(x),V3(cross(f,x)),V3(f)));hero.root.rotateZ(bank*1.1*k)
    hero.update(dt,{speed:air?Math.hypot(vh,PO.vz):S.speed,air,stand:down,climb:Math.atan2(PO.vz,Math.max(vh,.5)),bank,boost:S.boost||S.speed>900,land:S.land})
    const hh=S.alt-(S.floor||S.gnd);if(hh<60&&realm!=='world'){blobSh.visible=true;rel(blobSh,mul(S.p,R+(S.floor||S.gnd)+.12+hh*.004));blobSh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V3(S.p));blobSh.scale.setScalar((isBird()?.35:1)*(1+hh*.04));blobSh.material.opacity=.36*(1-hh/60)}
    if(first.root.visible){first.root.quaternion.copy(cam.quaternion);const th=Math.tan(cam.fov*DEG/2);first.update(dt,{speed:S.speed,air:!S.ground,bank,up:PO.vz/Math.max(5,S.speed),bird:isBird(),boost:S.boost,hw:th*VW/VH,hh:th})}
    const low=1-smooth(4,70,S.alt-(S.floor||S.gnd)),s=Math.min(1,smooth(38,700,S.speed)*(1+low*.9)+(S.kick||0)*.35);if(s>.01&&!S.ground&&realm!=='world'){streaks.visible=true;sm.opacity=.15+.5*s;const d=norm(S.v),a=norm(cross(d,S.p)),b=cross(d,a),L=2+14*s,t=now*.001*(2+4*s);sr.forEach(([an,r,o],i)=>{const q=((o+t)%1)*70-35,ca=Math.cos(an)*r,sa=Math.sin(an)*r;for(let e=0;e<2;e++)for(let j=0;j<3;j++)sp6[i*6+e*3+j]=hp[j]-c[j]+a[j]*ca+b[j]*sa-d[j]*(q+e*L)});sg.attributes.position.needsUpdate=true}}}
const sp6=sp
function puff(){gust(.6);$('#c').animate([{transform:'translateY(5px)'},{transform:'translateY(-3px)'},{transform:'none'}],{duration:220})}

/* ===== labels ===== */
let labelsOn=true;try{labelsOn=PD.Names!=='0'}catch(e){}const setNames=on=>{labelsOn=on;try{PD.Names=on?'1':'0'}catch(e){}toast(on?_L('Names on','Nevek be'):_L('Names off','Nevek ki'));if(!$('#skyP').hidden)chips()};const lb=$('#labels'),pool=Array.from({length:16},()=>{const e=document.createElement('div');lb.append(e);return e})
const capCities=world.cities
const mixK=(a,b,t)=>a+(b-a)*t;let hudL=[],hudT=0;const hudBoxes=()=>{const t=performance.now();if(t-hudT>400){hudT=t;hudL=['#lock','#mapBox','#mInfo','#tools','#read','#bAsk','#bMenu','#bCar'].map(q=>$(q)).filter(e=>e&&e.offsetParent!==null||e&&getComputedStyle(e).position==='fixed'&&getComputedStyle(e).display!=='none').map(e=>e.getBoundingClientRect()).filter(r=>r.width)}return hudL}
function labels(){const on=labelsOn&&mode==='fly'&&!S.auto;const out=[];if(on){const seen=new Set(),push=(n,la,lo,rk,cl)=>{if(seen.has(n))return;seen.add(n);const q=mul(dirOf(la,lo),R+(cl==='street'||cl==='car'?groundAt(la,lo)+(cl==='car'?2.6:3.2):groundLab(la,lo))),d=add(q,camPos,-1),l=len(d);if(dot(d,camLook)<0)return
      if(camAlt>8000&&l>Math.sqrt(2*R*camAlt)*.93)return;const v=V3(d).project(cam);if(Math.abs(v.x)>.95||Math.abs(v.y)>.9)return;out.push({n,l,rk,x:(v.x+1)/2*VW,y:(1-v.y)/2*VH-(cl==='rink'?16:0),city:cl!=='rink'&&cl!=='car'&&rk<4,cl})}
    if(camAlt-S.gnd<45);else if(camAlt>45000){const m=camAlt>150000?3:6;for(const c of capCities){if(c[3]>m)break;push(_t(c[0]),c[1]*DEG,c[2]*DEG,c[3])}}
    else for(const n of shown)if(n.labels)for(const[nm,la,lo,cl,rk]of n.labels){const r=cl==='street'?9:cl==='city'?1:cl==='town'?4:cl==='peak'?5:cl==='suburb'?8:7,mx=r===1?120000:r===4?32000:cl==='peak'?(camAlt>3000?30000:14000):cl==='street'?(camAlt-S.gnd<120?230:0):cl==='suburb'?4500:9000;const d=Math.hypot((la-camLL[0])*R,(lo-camLL[1])*R*Math.cos(la));if(nm&&d<mx&&d>(cl==='street'?9:250)&&(camAlt-S.gnd<9000||r<7))push(nm,la,lo,r+(rk||9)*.05,cl)}
    if(camAlt<16000&&camAlt-S.gnd>(inView()?25:0))for(const r of RK.close)if(r.d<9000)push(_t(r.n)+(r.v?' ✓':''),r.la*DEG,r.lo*DEG,3+r.d/3000,'rink')
    if(realm==='world'&&camAlt<60000){const m=camAlt-S.gnd<3000?14000:70000;for(const c of PL.CH){const d=Math.hypot((c.la*DEG-camLL[0])*R,(c.lo*DEG-camLL[1])*R*Math.cos(camLL[0]));if(d<m)push('★ '+c.title,c.la*DEG,c.lo*DEG,2+d/m,'rink')}}if(DS.show)out.length=0;if(!DR.on&&!RC.on&&camAlt-S.gnd<900&&realm==='world')DR.cars.filter(c=>c.d<1100&&c.d>26).sort((a,b)=>a.d-b.d).slice(0,4).forEach((c,i)=>push(_L('Car','Autó')+'\u2009'.repeat(i+1)+Math.round(c.d/10)*10+' m',c.la,c.lo,.5+i*.1,'car'))
    out.sort((a,b)=>a.rk-b.rk||a.l-b.l)}
  const used=[];let i=0;const hud=hudBoxes();for(const o of out){if(i>=pool.length)break;const w=o.n.length*(o.city?6.5:5)+14;if(hud.some(r=>o.x+w>r.left-6&&o.x-w<r.right+6&&o.y>r.top-6&&o.y-30<r.bottom+6))continue;if(TOUCH&&o.y>VH-165&&Math.abs(o.x-VW/2)>VW/2-165-w||o.y<150&&(o.x-w<(TOUCH?200:250)||o.x+w>VW-(TOUCH?190:300)))continue;if(used.some(u=>Math.abs(u.x-o.x)<u.w+w&&Math.abs(u.y-o.y)<24))continue;used.push({x:o.x,y:o.y,w});const e=pool[i++];if(e.t!==o.n)e.textContent=e.t=o.n;e.className=o.city?'big':o.cl==='peak'?'peak':o.cl==='car'?'car':o.cl==='rink'?'rink':o.cl==='street'?'street':'';e.style.transform=`translate(${o.x|0}px,${o.y|0}px) translate(-50%,-100%)`;e.style.display='block'}for(;i<pool.length;i++)pool[i].style.display='none'}
const groundLab=(a,b)=>groundAt(a,b)+(camAlt<6000?90:0)

/* ===== hockey rinks ===== */
let rinksOn=RINKS;try{rinksOn=RINKS&&PD.RinksOn!=='0'}catch(e){}
const setRinks=on=>{rinksOn=RINKS&&on;if(RINKS)try{PD.RinksOn=on?'1':'0'}catch(e){}document.body.classList.toggle('norinks',!RINKS);document.body.classList.toggle('norink',!on);RK.at=0}
const RK={close:[],ver:-1,at:0,pool:[]}
const mkRink=gate=>{const P=[],N=[],Co=[],A=[],I=[],col=new THREE.Color(),quad=(x0,z0,x1,z1,y,c)=>{const o=P.length/3;col.set(c);for(const[x,z]of[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){P.push(x,y,z);N.push(0,127,0,0);Co.push(col.r*255,col.g*255,col.b*255,255);A.push(0,9,0)}I.push(o,o+2,o+1,o,o+3,o+2)}
  // unit rink: 26 x 60 m, rounded corners, z is the long way
  const ring=[],R0=7;for(const[cx,cz,a]of[[6,23,0],[-6,23,1],[-6,-23,2],[6,-23,3]])for(let i=0;i<=6;i++){const t=(a+i/6)*Math.PI/2;ring.push([cx+R0*Math.cos(t),cz+R0*Math.sin(t)])}
  const fan=(y,c,s)=>{const o=P.length/3;col.set(c);P.push(0,y,0);N.push(0,127,0,0);Co.push(col.r*255,col.g*255,col.b*255,255);A.push(0,9,0);for(const[x,z]of ring){P.push(x*s,y,z*(1+(s-1)*.45));N.push(0,127,0,0);Co.push(col.r*255,col.g*255,col.b*255,255);A.push(0,9,0)}for(let i=0;i<ring.length;i++)I.push(o,o+1+(i+1)%ring.length,o+1+i)}
  fan(.12,'#dfe9ff',1.12);fan(.2,'#f7fcff',1)
  const wall=(y0,y1,c)=>{for(let i=0;i<ring.length;i++)for(const half of gate&&Math.abs(ring[i][1])>29.9&&Math.abs(ring[(i+1)%ring.length][1])>29.9&&Math.abs(ring[i][0]-ring[(i+1)%ring.length][0])>4?[0,1]:[2]){let[a,b]=ring[i],[d,e]=ring[(i+1)%ring.length];if(half===0)d=Math.sign(a)*3.4;if(half===1)a=Math.sign(d)*3.4;const nx=(e-b),nz=-(d-a),l=Math.hypot(nx,nz)||1,o=P.length/3;col.set(c);for(const[x,z,y]of[[a,b,y0],[d,e,y0],[d,e,y1],[a,b,y1]]){P.push(x,y,z);N.push(nx/l*127,0,nz/l*127,0);Co.push(col.r*255,col.g*255,col.b*255,255);A.push(0,9,0)}I.push(o,o+1,o+2,o,o+2,o+3)}};wall(0,.45,'#ffc928');wall(.45,1.35,'#ffffff')
  const Q=(x0,z0,x1,z1,c)=>quad(x0,z0,x1,z1,.24,c);Q(-13,-.2,13,.2,'#e8203f');for(const s of[-1,1]){Q(-13,s*7.6-.2,13,s*7.6+.2,'#1f6be0');Q(-11.4,s*26-.08,11.4,s*26+.08,'#e8203f')
    const o=P.length/3;col.set('#7cc8ff');P.push(0,.25,s*26);N.push(0,127,0,0);Co.push(col.r*255,col.g*255,col.b*255,255);A.push(0,9,0);for(let i=0;i<=8;i++){const t=i/8*Math.PI;P.push(1.9*Math.cos(t),.25,s*(26-1.9*Math.sin(t)));N.push(0,127,0,0);Co.push(col.r*255,col.g*255,col.b*255,255);A.push(0,9,0);if(i<8)I.push(o,o+1+i,o+2+i)}
    for(const x of[-.95,.95]){quad(x-.08,s*26,x+.08,s*26.16,1.35,'#e8203f');const v=P.length/3;col.set('#e8203f');for(const[a,y]of[[x-.07,.2],[x+.07,.2],[x+.07,1.35],[x-.07,1.35]]){P.push(a,y,s*26);N.push(0,0,-s*127,0);Co.push(232,32,63,255);A.push(0,9,0)}I.push(v,v+1,v+2,v,v+2,v+3)}quad(-1,s*26,1,s*26.9,1.3,'#ffffff')}
  const circ=(x,z,r,c,w=.16)=>{for(let i=0;i<20;i++){const a=i/20*6.2832,b=(i+1)/20*6.2832,o=P.length/3;col.set(c);for(const[t,q]of[[a,r],[b,r],[b,r-w*1.6],[a,r-w*1.6]]){P.push(x+q*Math.cos(t),.26,z+q*Math.sin(t));N.push(0,127,0,0);Co.push(col.r*255,col.g*255,col.b*255,255);A.push(0,9,0)}I.push(o,o+1,o+2,o,o+2,o+3)}}
  circ(0,0,4.5,'#1f6be0');circ(0,0,.5,'#1f6be0',.3);for(const x of[-7,7])for(const z of[-20,20]){circ(x,z,4.5,'#e8203f');circ(x,z,.5,'#e8203f',.3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(N),4,true));g.setAttribute('col',new THREE.BufferAttribute(Uint8Array.from(Co),4,true));g.setAttribute('aux',new THREE.Float32BufferAttribute(A,3));g.setIndex(I);g.computeBoundingSphere();return g},rinkGeo=mkRink(0),rinkGate=mkRink(1)
const rinkMat=buildMat(new THREE.Vector3(0,1,0),{value:1})
// signs: a puck with crossed sticks on a thin beam, visible from far away
const signTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');for(const[ox,bg,ed]of[[0,'#ffffff','#d9234b'],[128,'#ffc928','#ffffff']]){g.fillStyle=ed;g.beginPath();g.arc(ox+64,64,60,0,7);g.fill();g.fillStyle=bg;g.beginPath();g.arc(ox+64,64,50,0,7);g.fill();g.strokeStyle='#231d4d';g.lineCap='round';g.lineJoin='round';g.lineWidth=9;for(const s of[-1,1]){g.beginPath();g.moveTo(ox+64-s*26,26);g.lineTo(ox+64+s*17,82);g.lineTo(ox+64+s*36,84);g.stroke()}g.fillStyle='#d9234b';g.beginPath();g.ellipse(ox+64,97,14,7,0,0,7);g.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.flipY=false;return t})()
const NB=240,sgn=new THREE.BufferGeometry(),sPos=new Float32Array(NB*3),sV=new Float32Array(NB*2);sgn.setAttribute('position',new THREE.BufferAttribute(sPos,3).setUsage(THREE.DynamicDrawUsage));sgn.setAttribute('v',new THREE.BufferAttribute(sV,2).setUsage(THREE.DynamicDrawUsage))
const signs=new THREE.Points(sgn,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:signTex},px:{value:1}},vertexShader:`attribute vec2 v;varying float o;uniform float px;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*v.y;o=v.x;}`,fragmentShader:`uniform sampler2D map;varying float o;void main(){vec4 c=texture2D(map,vec2((gl_PointCoord.x+o)*.5,gl_PointCoord.y));if(c.a<.4)discard;gl_FragColor=vec4(c.rgb,1.);}`}));signs.frustumCulled=false;scene.add(signs)
const bg=new THREE.BufferGeometry(),bP=new Float32Array(NB*6);bg.setAttribute('position',new THREE.BufferAttribute(bP,3).setUsage(THREE.DynamicDrawUsage));const beams=new THREE.LineSegments(bg,new THREE.LineBasicMaterial({color:'#ffffff',transparent:true,opacity:.75}));beams.frustumCulled=false;scene.add(beams)
// from space: every rink on the planet as a dot
const dotG=new THREE.BufferGeometry(),dots=new THREE.Points(dotG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{px:{value:1},cam:{value:new THREE.Vector3()},al:{value:0}},vertexShader:`attribute float v;uniform float px;uniform vec3 cam;varying float o;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;if(dot(normalize(position),normalize(cam-position))<.02)gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=px*(v>.5?7.:4.6);o=v;}`,fragmentShader:`uniform float al;varying float o;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;vec3 c=o>.5?vec3(1.,.79,.16):vec3(1.);gl_FragColor=vec4(mix(c,vec3(.85,.14,.3),smoothstep(.3,.34,d)),al);}`}));dots.frustumCulled=false;dots.renderOrder=4;scene.add(dots)
function rinkScan(now){if(rinksOn&&mode!=='menu'&&mode!=='show')loadRinks(S.lat/DEG,S.lon/DEG)
  if(RK.ver!==Rinks.version){RK.ver=Rinks.version;const n=Rinks.list.length,p=new Float32Array(n*3),v=new Float32Array(n);Rinks.list.forEach((r,i)=>{const d=dirOf(r.la*DEG,r.lo*DEG);p.set(mul(d,R+1500),i*3);v[i]=r.v});dotG.dispose();dotG.setAttribute('position',new THREE.BufferAttribute(p,3));dotG.setAttribute('v',new THREE.BufferAttribute(v,1));if(!$('#rinks').hidden)rinkPanel()}
  const la=S.lat/DEG,lo=S.lon/DEG,cl=Math.cos(S.lat),on=rinksOn&&mode==='fly'&&camAlt<60000&&!RC.on;RK.close=on?rinksNear(la,lo,2).map(r=>{r.d=Math.hypot((r.la-la)*111195,(r.lo-lo)*111195*cl);return r}).filter(r=>r.d<Math.max(8000,Math.min(70000,camAlt*2.5))).sort((a,b)=>a.d-b.d).slice(0,NB):[]
  for(const r of RK.close){if(r.d<26000||r.h===undefined){let g=groundAt(r.la*DEG,r.lo*DEG),t=g;if(r.d<5000){for(const[a,b]of[[0,0],[.00009,0],[-.00009,0],[0,.00013],[0,-.00013]])solidsAt((r.la+a)*DEG,(r.lo+b)*DEG,q=>{if(q>t)t=q})}r.h=t;r.roof=t>g+1}
    if(r.arena){const m=r.m??=marks.find(m=>m.arena&&m.lat===r.la&&m.lon===r.lo);if(m){r.h=(m.mesh?m.base:groundAt(r.la*DEG,r.lo*DEG))+FLOOR;r.top=m.arena.H+6}}}
  const c=RK.close[0];if(c&&!c.v&&mode==='fly'&&!S.auto&&(c.arena?c.m&&insideHall(c.m)&&S.alt-c.h<7:c.d<65&&S.alt-c.h<30)){markSeen(c);toast(_L(`${c.n}: visited! ${num(visited())} of ${num(Rinks.list.length)} rinks`,`${_t(c.n)}: megvan! ${num(visited())} / ${num(Rinks.list.length)} pálya`),4200);ding()}}
function rinkDraw(){const px=ren.getPixelRatio(),c=camPos;let i=0,m=0;for(const r of RK.close){if(realm==='world'&&r.d>2200)continue;const u=r.u??=dirOf(r.la*DEG,r.lo*DEG),b=R+(r.h||0),H=clamp(r.d*.035,r.top||34,900)+(r.arena&&r.d<200?-1e5:0),p=add(mul(u,b),c,-1),q=add(p,u,H);sPos.set(q,i*3);sV[i*2]=r.v;sV[i*2+1]=mixn(40,15,smooth(300,30000,r.d));bP.set(p,i*6);bP.set(q,i*6+3);i++
    if(r.d<4200&&m<40&&!r.arena){let o=RK.pool[m];if(!o){o=RK.pool[m]=new THREE.Mesh(rinkGeo,rinkMat);o.matrixAutoUpdate=false;scene.add(o)}m++;o.visible=true;const B=basisOf(r.la*DEG,r.lo*DEG),a=(r.br<0?20:r.br)*DEG,F=add(mul(B.n,Math.cos(a)),B.e,Math.sin(a)),X=cross(B.u,F),s=r.L?clamp(r.L/62,.35,1.05):1,w=r.W?clamp(r.W/29,.4,1.05):1;o.matrix.makeBasis(V3(mul(X,w)),V3(B.u),V3(mul(F,s))).setPosition(p[0]+u[0]*.25,p[1]+u[1]*.25,p[2]+u[2]*.25);o.matrixWorldNeedsUpdate=true}}
  for(let k=m;k<RK.pool.length;k++)RK.pool[k].visible=false;sgn.setDrawRange(0,i);bg.setDrawRange(0,i*2);signs.visible=beams.visible=i>0;for(const k of['position','v'])sgn.attributes[k].needsUpdate=true;bg.attributes.position.needsUpdate=true;signs.material.uniforms.px.value=px
  const al=rinksOn&&realm!=='world'&&mode==='fly'&&!RC.on?smooth(45000,75000,camAlt):0;dots.visible=al>0&&Rinks.list.length>0;dots.material.uniforms.al.value=al;dots.material.uniforms.px.value=px;dots.material.uniforms.cam.value.copy(V3(c));dots.position.copy(V3(mul(c,-1)))}
const newest=(cn)=>{const la=S.lat/DEG,lo=S.lon/DEG,cl=Math.cos(S.lat);return Rinks.list.filter(r=>!r.v&&(!cn||r.c===cn)).map(r=>{let dl=Math.abs(r.lo-lo);if(dl>180)dl=360-dl;return[Math.hypot((r.la-la)*111,dl*111*cl),r]}).sort((a,b)=>a[0]-b[0])}
function rinkPanel(){const sel=$('#rC'),cn=sel.value,v=visited(),n=Rinks.list.length;$('#rN').textContent=n?_L(`${num(v)} of ${num(n)} visited`,`${num(v)} / ${num(n)} meglátogatva`):_L('Looking for rinks…','Pályák keresése…');$('#rBar').style.width=(n?Math.max(v?1:0,v/n*100):0)+'%'
  $('#rLoad').textContent=Rinks.done<Rinks.of?_L(`Loading the world: ${Rinks.done} of ${Rinks.of} regions${Rinks.failed>1?'. The map server is busy, I keep trying.':Rinks.now?', now '+Rinks.now:''}`,`A világ betöltése: ${Rinks.done} / ${Rinks.of} régió${Rinks.failed>1?'. A térképszerver foglalt, tovább próbálom.':Rinks.now?', most: '+_t(Rinks.now):''}`):_L('All regions loaded. Source: OpenStreetMap','Minden régió betöltve. Forrás: OpenStreetMap')
  const cs=[...Rinks.countries].sort((a,b)=>b[1]-a[1]),key=cs.length+'_'+n+'_'+v;if(sel.k!==key){sel.k=key;const seenBy={};for(const r of Rinks.list)if(r.v)seenBy[r.c]=(seenBy[r.c]||0)+1;sel.replaceChildren(new Option(_L('All countries','Minden ország'),''),...cs.map(([c,k])=>new Option(_L(`${c}: ${seenBy[c]||0} of ${k}`,`${_t(c)}: ${seenBy[c]||0} / ${k}`),c)));sel.value=cn}
  $('#rList').replaceChildren(...newest(cn).slice(0,6).map(([d,r])=>{const b=document.createElement('button'),i=document.createElement('span');b.textContent=_t(r.n);i.textContent=fmtKm(d);b.append(i);b.onclick=()=>goRink(r);return b}))}
function goRink(r){goTo(r.n,r.la,r.lo,1,()=>toast(r.arena?_L(`${r.n}. Go in through the big door`,`${r.n}. Menj be a nagy ajtón`):_L(`${r.n}. Land on the ice to tick it off`,`${_t(r.n)}. Szállj le a jégre, és megvan`),4200))}
function ding(){tone2([[660,0],[880,.12],[1320,.24]],.12)}

// inside an ice hall: local coordinates, and a game in progress
const insideHall=(m,pad=-.8)=>{const c=Math.cos(m.lat*DEG),E=(S.lon-m.lon*DEG)*c*R,N=(S.lat-m.lat*DEG)*R,x=E*m.cx+N*m.sx,z=E*m.sz+N*m.cz;return m.mesh&&Math.abs(x)<m.arena.W/2+pad&&Math.abs(z)<m.arena.L/2+pad&&S.alt<m.base+m.arena.H+2}
let hall=null
function hallTick(now){let b=null;for(const m of marks)if(m.arena&&m.mesh&&m.near<260&&(!b||m.near<b.near))b=m;hall=b}

/* ===== map: painted from the same open map data, with roads, towns, landmarks, rinks and your target ===== */
const mm=$('#map'),mg=mm.getContext('2d'),MP={big:false,dz:0,c:null,tiles:new Map(),busy:0,pin:null,hits:[],trail:[],z:9,at:0}
const mapTile=(z,x,y)=>{const n=2**z;if(y<0||y>=n)return null;x=((x%n)+n)%n;const k=z+'/'+x+'/'+y;let t=MP.tiles.get(k);if(!t){if(MP.busy>=(MP.big?6:3)||z>=5&&!CFG.tiles)return null;t={st:1};if(!run('map',z,x,y,{S:MS2,pol:CM.on},r=>{if(MP.tiles.get(k)!==t){r.bm.close();return}MP.busy--;t.bm=r.bm;t.labels=r.labels;t.st=2;MP.at=0},()=>{if(MP.tiles.get(k)!==t)return;MP.busy--;setTimeout(()=>MP.tiles.delete(k),4000)}))return null;MP.busy++;MP.tiles.set(k,t)}t.u=performance.now();return t}
const MS2=LOW?256:384
const mapCover=()=>({county:2600,hungary:26000,europe:9e5,world:4e6,cities:4e6})[RC.on&&RC.id]||(PL.trace()&&(PL.item.kind==='land'?Math.sqrt(PL.shape(PL.item.p[0]).area)*1100:9e5))||Math.max(900,(S.alt-S.gnd)*4.2,S.speed*8) // metres from the middle to the side
function minimap(){const w=mm.clientWidth,h=mm.clientHeight;if(!w)return;const D=Math.min(2,devicePixelRatio||1);if(mm.width!==Math.round(w*D)){mm.width=Math.round(w*D);mm.height=Math.round(h*D)}const g=mg;g.setTransform(D,0,0,D,0,0);g.imageSmoothingEnabled=true
  const la=S.lat,lo=S.lon,want=Math.log2(C*Math.cos(la)*w/(512*mapCover()));MP.zz=MP.zz===undefined?want:MP.zz+(want-MP.zz)*.25;let z=clamp((MP.big?MP.z0:MP.zz)+MP.dz,1.2,17);MP.z=z
  const cx=MP.c?MP.c[0]:mxOf(lo),cy=MP.c?MP.c[1]:myOf(la),W=256*2**z,X=m=>{let d=m-cx;d-=Math.round(d);return w/2+d*W},Y=m=>h/2+(m-cy)*W,pt=(a,b)=>[X(mxOf(b*DEG)),Y(myOf(clamp(a,-85,85)*DEG))]
  const tz=clamp(Math.round(z+(D>1?.2:-.2)),0,15),n=2**tz,ts=W/n,x0=Math.floor((cx*W-w/2)/ts),x1=Math.floor((cx*W+w/2)/ts),y0=Math.floor((cy*W-h/2)/ts),y1=Math.floor((cy*W+h/2)/ts);g.fillStyle='#1cb4f5';g.fillRect(0,0,w,h);const lab=[]
  const cells=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)cells.push([x,y,Math.hypot((x+.5)*ts-cx*W,(y+.5)*ts-cy*W)]);cells.sort((a,b)=>a[2]-b[2])
  for(const[x,y]of cells){const px=x*ts-cx*W+w/2,py=y*ts-cy*W+h/2,t=mapTile(tz,x,y);if(t?.st===2){g.drawImage(t.bm,px,py,ts+.6,ts+.6);lab.push(...t.labels);continue}
    for(let k=1;k<7&&tz-k>=0;k++){const q=2**k,X2=Math.floor(x/q),Y2=Math.floor(y/q),nn=2**(tz-k),p=MP.tiles.get((tz-k)+'/'+(((X2%nn)+nn)%nn)+'/'+Y2);if(p?.st===2){const s=p.bm.width/q;g.drawImage(p.bm,(x-X2*q)*s,(y-Y2*q)*s,s,s,px,py,ts+.6,ts+.6);lab.push(...p.labels);break}}}
  if(MP.tiles.size>(MP.big?G.map+70:G.map)){const a=[...MP.tiles].filter(q=>q[1].st===2).sort((a,b)=>a[1].u-b[1].u).slice(0,Math.max(12,MP.tiles.size-G.map));for(const[k,t]of a){t.bm.close();MP.tiles.delete(k)}}
  if(realm==='world')UN.fog(g,w,h,W,cx,cy,z)
  // where you have been
  const tr=MP.trail,m=[mxOf(lo),myOf(la)],l=tr[tr.length-1];if(!l||Math.hypot(l[0]-m[0],l[1]-m[1])*W>5)tr.push(m);if(tr.length>260)tr.shift();g.lineJoin=g.lineCap='round';for(const[c,q]of[['#231d4d88',5],['#ffc928',3]]){g.beginPath();let o=null;for(const p of tr){const a=X(p[0]),b=Y(p[1]);o&&Math.abs(o-a)<w?g.lineTo(a,b):g.moveTo(a,b);o=a}g.strokeStyle=c;g.lineWidth=q;g.stroke()}
  const CR=MP.big?Math.min(46,w*.1):Math.min(31,h*.2),used=[];for(let q=0;q<CR*2.5+10;q+=12)used.push([CR*1.24+4,q,CR*1.35]);const fit=(x,y,a)=>{if(x<2||y<8||x>w-2||y>h-2||used.some(u=>Math.abs(u[0]-x)<u[2]+a&&Math.abs(u[1]-y)<13))return false;used.push([x,y,a]);return true};MP.hits=[]
  const word=(t,x,y,f,c,ol='#fff')=>{g.font=f;const a=g.measureText(t).width/2+4;if(!fit(x,y,a))return false;g.lineWidth=3.2;g.strokeStyle=ol;g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y);return true};g.textAlign='center';g.textBaseline='alphabetic'
  const F=(s,q=900)=>`${q} ${s}px Nunito,system-ui,sans-serif`,secret=realm==='learn'
  // rinks
  if(!secret&&rinksOn&&!RC.on&&z>3.4){const wd=w/W*360,cl=Math.cos(la),c0=cx*360-180,c1=latOf(cy)/DEG,near=z>7.5?rinksNear(c1,c0,Math.min(12,Math.ceil(wd)+1)):Rinks.list,q=z>11?5:z>8?3.6:2.2;for(const v of[0,1]){g.fillStyle=v?'#ffc928':'#fff';g.strokeStyle='#d9234b';g.lineWidth=1.6;g.beginPath();for(const k of near)if(!!k.v==!!v){const[x,y]=pt(k.la,k.lo);if(x<0||y<0||x>w||y>h)continue;g.moveTo(x+q,y);g.arc(x,y,q,0,7);if(z>10)MP.hits.push([x,y,k.n,k.la,k.lo])}g.fill();g.stroke()}}
  if(!secret&&z>6.5)for(const k of marks){if(k.arena)continue;const[x,y]=pt(k.lat,k.lon);if(x<0||y<0||x>w||y>h)continue;MP.hits.push([x,y,k.name,k.lat,k.lon]);g.save();g.translate(x,y);g.beginPath();for(let i=0;i<10;i++){const a=i*.6283-1.571,q=i%2?2.6:6;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();g.fillStyle='#ffc928';g.fill();g.strokeStyle='#231d4d';g.lineWidth=1.4;g.stroke();g.restore();if(z>12.2||MP.big&&z>10.5)word(_t(k.name),x,y-9,F(11),'#7a4b00')}
  if(!secret&&z>4.5)for(const k of FL.list){const[x,y]=pt(k.lat,k.lon);if(x<0||y<0||x>w||y>h)continue;MP.hits.push([x,y,k.name,k.lat,k.lon]);g.beginPath();g.moveTo(x,y-8);g.bezierCurveTo(x+7,y+1,x+4,y+6,x,y+6);g.bezierCurveTo(x-4,y+6,x-7,y+1,x,y-8);g.fillStyle='#1f86d8';g.fill();g.strokeStyle='#fff';g.lineWidth=1.8;g.stroke();if(z>9||MP.big&&z>6)word(_t(k.name),x,y-10,F(11),'#14538a')}
  if(!secret&&!RC.on&&z>12)for(const k of DR.cars){const[x,y]=pt(k.la/DEG,k.lo/DEG);if(x<0||y<0||x>w||y>h)continue;g.beginPath();g.roundRect(x-6,y-4,12,8,3);g.fillStyle='#ff5d47';g.fill();g.strokeStyle='#fff';g.lineWidth=1.8;g.stroke();MP.hits.push([x,y,'Parked car',k.la/DEG,k.lo/DEG])}
  // challenges
  if(!secret&&!DR.on)for(const c of PL.CH){const[x,y]=pt(c.la,c.lo);if(x<-9||y<0||x>w+9||y>h)continue;const n=PL.starOf(c.key),q=MP.big?10.5:7;g.beginPath();g.arc(x,y,q,0,7);g.fillStyle=n?'#ffc928':'#7a3fd1';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.fillStyle=n?'#231d4d':'#fff';g.font=F(q*1.25);g.fillText(n||'!',x,y+q*.45);MP.hits.unshift([x,y,c.title,c.la,c.lo,c])}
  // towns: the big ones first
  const T=[],quiet=mode==='seek'&&PL.lv===2&&Game.kind==='lands';if(tz<6&&!quiet)for(const c of capCities){if(c[3]>(z<3?0:z<4?2:z<5?4:7))break;const[x,y]=pt(c[1],c[2]);T.push([c[3],_t(c[0]),x,y,c[1],c[2]])}
  const R2={city:1,town:3,village:5,island:4,suburb:6,peak:7};if(!quiet)for(const[t,a,b,c,k]of lab)if(R2[c]&&t)T.push([R2[c]+(k||9)*.05,t,X(mxOf(b)),Y(myOf(a)),a/DEG,b/DEG,c]);T.sort((a,b)=>a[0]-b[0]);const seen=new Set();let q=0;for(const[k,t,x,y,a,b,c]of T){if(seen.has(t)||x<0||x>w||y<0||y>h)continue;const s=k<2.2?13.5:k<4?12:11;if(word(t,x,y-5,F(s,k<4?900:800),c==='peak'?'#7a5230':'#231d4d')){seen.add(t);if(c!=='suburb'){g.beginPath();g.arc(x,y,2.3,0,7);g.fillStyle='#fff';g.fill();g.strokeStyle='#231d4d';g.lineWidth=1.5;g.stroke()}MP.hits.push([x,y,t,a,b]);if(++q>(MP.big?70:12))break}}
  // the answer: the whole river, the border of the country
  for(const r of PL.trace()||[])for(const[c,q]of[['#fff',6],['#e0218a',3.4]]){g.beginPath();let o=null;for(let i=0;i<r.length;i+=2){const[x,y]=pt(r[i+1]/50,r[i]/50);o!==null&&Math.abs(o-x)<w*2?g.lineTo(x,y):g.moveTo(x,y);o=x}g.strokeStyle=c;g.lineWidth=q;g.stroke()}
  // target
  const t=target(),x=X(m[0]),y=Y(m[1]);if(t&&AIM.arrow){const[a,b]=pt(t.la,t.lo);g.setLineDash([7,6]);g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle='#231d4d';g.lineWidth=4.5;g.stroke();g.strokeStyle='#ff5d47';g.lineWidth=2.6;g.stroke();g.setLineDash([]);const e=clamp(a,12,w-12),f=clamp(b,20,h-8);flag(g,e,f,'#ff5d47')}
  if(MP.pin){const[a,b]=pt(MP.pin.la,MP.pin.lo);flag(g,a,b,'#14b8b0')}
  if(Game.done&&mode==='score'&&Game.place){const[a,b]=pt(Game.place[1],Game.place[2]);flag(g,clamp(a,12,w-12),clamp(b,20,h-8),'#ffc928')}
  // you, with the direction you look
  const B=basisOf(la,lo),an=Math.atan2(dot(S.f,B.e),dot(S.f,B.n));MP.head=(an/DEG+360)%360;g.save();g.translate(x,y);g.rotate(an);const gr=g.createRadialGradient(0,0,4,0,0,46);gr.addColorStop(0,'#ff5d4790');gr.addColorStop(1,'#ff5d4700');g.fillStyle=gr;g.beginPath();g.moveTo(0,0);g.arc(0,0,46,-1.571-.55,-1.571+.55);g.closePath();g.fill();g.beginPath();g.moveTo(0,-13);g.lineTo(9,10);g.lineTo(0,5);g.lineTo(-9,10);g.closePath();g.fillStyle='#ff5d47';g.fill();g.lineWidth=2.6;g.strokeStyle='#fff';g.stroke();g.restore()
  // scale and north
  const mpp=C*Math.cos(latOf(cy))/W,mx=(MP.big?150:66)*mpp,p10=10**Math.floor(Math.log10(mx)),nice=[5,2,1].find(k=>k*p10<=mx)*p10,sl=nice/mpp;g.fillStyle='#fffaf0d8';g.beginPath();g.roundRect(5,h-20,sl+14,15,5);g.fill();g.fillStyle='#231d4d';g.fillRect(12,h-9,sl,2);g.fillRect(12,h-12,1.6,5);g.fillRect(10.4+sl,h-12,1.6,5);g.font=F(9.5);g.fillText(nice>=1000?nice/1000+' km':nice+' m',12+sl/2,h-11)
  compass(g,CR*1.24+4,CR*1.24+4,CR,an)}
// iránytű: a compass rose, north is up like on the map, the coral pointer on the rim shows where you are heading
function compass(g,x,y,r,an){g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,7);g.fillStyle='#fffaf0ee';g.fill();g.lineWidth=r*.09;g.strokeStyle='#231d4d';g.stroke()
  g.lineWidth=Math.max(1,r*.05);for(let i=0;i<16;i++){const a=i*Math.PI/8,q=i%4?i%2?.88:.82:0;if(!q)continue;g.beginPath();g.moveTo(Math.sin(a)*r*q,Math.cos(a)*r*q);g.lineTo(Math.sin(a)*r*.95,Math.cos(a)*r*.95);g.stroke()}
  const L=r*.50,w=r*.15;for(const[a,c,d]of[[Math.PI/2,'#b9b1d0','#8f86ad'],[-Math.PI/2,'#b9b1d0','#8f86ad'],[Math.PI,'#6a5f8c','#4b4270'],[0,'#ff5d47','#c93a28']]){g.save();g.rotate(a);for(const[s,f]of[[-1,c],[1,d]]){g.beginPath();g.moveTo(0,-L);g.lineTo(s*w,0);g.lineTo(0,0);g.closePath();g.fillStyle=f;g.fill()}g.restore()}
  g.textAlign='center';g.textBaseline='middle';for(const[t,a,c]of[[_L('N','É'),0,'#d63a26'],[_L('E','K'),1,'#231d4d'],[_L('S','D'),2,'#231d4d'],[_L('W','Ny'),3,'#231d4d']]){g.font=`900 ${Math.round(r*(a?.33:.42))}px Nunito,system-ui,sans-serif`;g.fillStyle=c;g.fillText(t,Math.sin(a*Math.PI/2)*r*.71,-Math.cos(a*Math.PI/2)*r*.71+r*.03)}
  g.rotate(an);g.beginPath();g.moveTo(0,-r*1.24);g.lineTo(r*.24,-r*.86);g.lineTo(-r*.24,-r*.86);g.closePath();g.fillStyle='#ff5d47';g.fill();g.lineWidth=Math.max(1.4,r*.07);g.strokeStyle='#fff';g.stroke();g.restore();g.textBaseline='alphabetic'}
const flag=(g,x,y,c)=>{g.beginPath();g.arc(x,y-12,7.5,2.6,.54);g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.beginPath();g.arc(x,y-12,2.6,0,7);g.fillStyle='#fff';g.fill()}
function mapInfo(){const[a,b,sea]=whereAmI();let near='',nd=1e9;if(S.alt-S.gnd<20000)for(const n of shown)if(n.labels)for(const[t,la,lo,c]of n.labels){if(!/city|town|village/.test(c)||!t)continue;const d=Math.hypot((la-S.lat)*R,(lo-S.lon)*R*Math.cos(S.lat))*(/city/.test(c)?.3:/town/.test(c)?.65:1);if(d<nd){nd=d;near=t}}if(S.alt-S.gnd<20000)for(const c of capCities){const d=Math.hypot((c[1]*DEG-S.lat)*R,(c[2]*DEG-S.lon)*R*Math.cos(S.lat))*(c[3]<4?.3:.45);if(d<nd&&d<3600){nd=d;near=_t(c[0])}} // a city reaches further than the village next to it
  $('#mA').textContent=mode==='seek'?'':nd<6000&&sea?near:(nd<9000?near:b||'')+((nd<9000?near:b)?', ':'')+a;const H=SKY.time==='real'?SKY.tz==null?null:((Date.now()/1000+SKY.tz)/3600%24+24)%24:SKY.hour,hm=h=>`${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(h%1*60)).padStart(2,'0')}`,off=SKY.time==='real'&&SKY.tz!=null?SKY.tz/3600+new Date().getTimezoneOffset()/60:0,o1=String(Math.round(Math.abs(off)*4)/4),cl=realm==='learn'||H==null?'':hm(H)+(off?VW<700||VH<500?_L(` (${off>0?'+':'-'}${o1} h)`,` (${off>0?'+':'-'}${o1.replace('.',',')} ó)`):off>0?_L(` (${o1} h ahead of you)`,` (${o1.replace('.',',')} órával előtted)`):_L(` (${o1} h behind you)`,` (${o1.replace('.',',')} órával mögötted)`):'')+' · '
  const td=SKY.tide,th=td?.next?SKY.time==='real'?SKY.tz==null?null:((td.next/1000+SKY.tz)/3600%24+24)%24:((td.next/36e5+S.lon/DEG/15)%24+24)%24:null,shore=td&&realm==='world'&&mode==='fly'&&(sea||S.gnd<12)&&td.range>.15?VW<700||VH<500?(td.up?_L('Tide rising','Dagály'):_L('Tide falling','Apály'))+(th==null?'':_L(' to ',' eddig: ')+hm(th)):_L(`Tide ${td.up?'rising':'falling'}${th==null?'':`, ${td.up?'high':'low'} at ${hm(th)}`}, range ${td.range.toFixed(1)} m`,`${td.up?'Dagály, emelkedik':'Apály, süllyed'}${th==null?'':`, ${td.up?'legmagasabb':'legalacsonyabb'}: ${hm(th)}`}, ${td.range.toFixed(1).replace('.',',')} m a különbség`):'';$('#mT').textContent=shore;$('#mT').hidden=!shore
  const wn=SKY.now==='clear'&&SKY.sunU<-.08?SKY.moonUp?SKY.moonName():'Starry':WNAMES[SKY.now]
  $('#mB').textContent=realm==='learn'?'':cl+(_t(wn)||'')+(SKY.wind?sea&&SKY.sea?_L(` · sea ${Math.round(SKY.sea.t)} °C, waves ${SKY.sea.h.toFixed(1)} m`,` · tenger ${Math.round(SKY.sea.t)} °C, hullám ${SKY.sea.h.toFixed(1).replace('.',',')} m`):_L(` · ${Math.round(SKY.temp)} °C, wind ${Math.round(SKY.wind[0]*3.6)} km/h`,` · ${Math.round(SKY.temp)} °C, szél ${Math.round(SKY.wind[0]*3.6)} km/h`):'')}
function bigMap(on){if(MP.big===on)return;if(on){if(document.pointerLockElement)document.exitPointerLock();closePanels();MP.z0=clamp(MP.z,2,15);MP.dz=0}else{MP.c=null;MP.dz=0;MP.pin=null}MP.big=on;document.body.classList.toggle('bigmap',on);pinBar();minimap()}
function pinBar(){const p=MP.pin,ar=p&&realm==='world'&&UN.areaAt(p.la,p.lo,9);$('#mBad').hidden=!ar;$('#mBad').onclick=()=>UN.show(ar);$('#mPin').hidden=!p;if(p)$('#mName').textContent=`${_t(p.name)}, ${fmtKm(kmBetween(S.p,p.la,p.lo))}`}
{const ps=new Map();let moved=0,pinch=0;mm.addEventListener('pointerdown',e=>{e.preventDefault();if(!MP.big)return;mm.setPointerCapture(e.pointerId);ps.set(e.pointerId,[e.clientX,e.clientY]);moved=ps.size>1?99:0;pinch=0})
  mm.addEventListener('pointermove',e=>{const p=ps.get(e.pointerId);if(!p||!MP.big)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];ps.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);if(ps.size===2){const[a,b]=[...ps.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)MP.dz+=Math.log2(d/pinch);pinch=d}else if(moved>6){const W=256*2**MP.z,c=MP.c||[mxOf(S.lon),myOf(S.lat)];MP.c=[c[0]-dx/W,clamp(c[1]-dy/W,.02,.98)]}minimap()})
  const up=e=>{if(!MP.big){if(e.type==='pointerup')bigMap(true);return}if(!ps.delete(e.pointerId)||e.type!=='pointerup'||moved>8||RC.on||mode!=='fly'&&mode!=='seek')return;const r=mm.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,W=256*2**MP.z,c=MP.c||[mxOf(S.lon),myOf(S.lat)],h=MP.hits.map(q=>[Math.hypot(q[0]-x,q[1]-y),q]).filter(q=>q[0]<22).sort((a,b)=>a[0]-b[0]-(a[1][5]?8:0)+(b[1][5]?8:0))[0],la=latOf(c[1]+(y-r.height/2)/W)/DEG,lo=lonOf(c[0]+(x-r.width/2)/W)/DEG;if(h?.[1][5]){PL.open(h[1][5]);return}MP.pin=h?{name:h[1][2],la:h[1][3],lo:h[1][4]}:{name:'This spot',la,lo};pinBar();minimap()}
  mm.addEventListener('pointerup',up);mm.addEventListener('pointercancel',up);mm.addEventListener('wheel',e=>{if(!MP.big)return;e.preventDefault();e.stopPropagation();MP.dz-=e.deltaY*.0022;minimap()},{passive:false})
  $('#mIn').onclick=()=>{MP.dz+=.8;minimap()};$('#mOut').onclick=()=>{MP.dz-=.8;minimap()};$('#mX').onclick=()=>bigMap(false);$('#mMe').onclick=()=>{MP.c=null;minimap()}
  $('#mGo').onclick=()=>{const p=MP.pin;bigMap(false);const f=FL.list.find(q=>q.name===p.name&&q.lat===p.la);f?goFall(f):goTo(p.name,p.la,p.lo,1)};$('#mArr').onclick=()=>{const p=MP.pin;bigMap(false);goTo(p.name,p.la,p.lo,2)}}

/* ===== where to: the arrow over your head, the light beam on the target, the card with a real photo ===== */
// the arrow is a clue: it stays off until you ask for it
const AIM={t:null,arrow:false,ph:null}
const target=()=>mode==='seek'?(Game.arrow&&Game.place?{name:'',la:Game.place[1],lo:Game.place[2],r:60}:null):mode==='fly'?AIM.t:null
function setAim(t){AIM.t=t;if(!t)AIM.arrow=false;AIM.ph=null;const im=$('#aP'),box=$('#aim').classList;im.hidden=true;box.add('nop');$('#aC').textContent='';if(t){photoOf(t.name.replace(/ \(.*/,''),t.la,t.lo,t.kind).then(p=>{if(!p||AIM.t!==t)return;AIM.ph=p;im.onload=()=>{im.hidden=false;box.remove('nop')};im.src=p.src;$('#aC').textContent=_L('Photo: ','Fotó: ')+p.credit;$('#aC').href=p.page})}aimCard()}
// way 1: the game flies you there, 2: you fly, the arrow leads
function goTo(name,la,lo,way=1,then){closePanels();if(RC.on)raceOff();if(mode==='menu')setMode('fly');if(way===2){AIM.arrow=true;setAim({name,la,lo,r:220});toast(_L('Follow the arrow','Kövesd a nyilat'),2200)}else{setAim(null);flyTo(la,lo,then||(()=>toast(_t(name))),mode==='seek'?PL.item?.h1:undefined)}}
// lowest edge of the cards at the top, the arrow floats below it on upright screens
const topEdge=()=>{let b=0;for(const q of['#aim','#seek','#mapBox']){const r=$(q).getBoundingClientRect();if(r.width)b=Math.max(b,r.bottom)}AIM.b=AIM.b?AIM.b+(b-AIM.b)*.35:b}
const showAim=()=>mode==='fly'&&!!AIM.t
function aimCard(){const on=showAim();$('#aim').hidden=!on;if(VW<VH)topEdge();document.body.classList.toggle('aiming',on);if(!on)return;const t=AIM.t,d=kmBetween(S.p,t.la,t.lo);$('#aT').textContent=_t(t.name).replace('királysz','király\u00adsz');$('#aB').setAttribute('aria-pressed',AIM.arrow);const sk=RC.on?_L('Skip','Passz'):'✕',x=$('#aX');if(x.textContent!==sk){x.textContent=sk;x.setAttribute('aria-label',RC.on?_L('Skip this one, adds 10 seconds','Kihagyom, plusz 10 másodperc'):_L('Stop','Leállítás'))}
  $('#aS').textContent=RC.on?`${RC.i+1}${_L('\u00a0of\u00a0','\u00a0/\u00a0')}${RC.list.length} · ${clock(raceTime())}${AIM.arrow?' · '+fmtKm(d).replace(' ','\u00a0'):''}`:fmtKm(d)}
const toggleArrow=()=>{if(mode==='seek'){if(Game.arrow)return;Game.arrow=true;$('#bArrow').hidden=true;$('#clue').hidden=true;toast(PL.lv?_L('The arrow leads you. Half points this round','A nyíl vezet. Ebben a körben fele pont jár'):_L('The arrow leads you','A nyíl vezet'),2600);return}if(RC.on&&RC.lv===2){toast(_L('No arrow at this level','Ezen a szinten nincs nyíl'));return}AIM.arrow=!AIM.arrow;aimCard();toast(AIM.arrow?_L('Arrow on','Nyíl be'):_L('Arrow off','Nyíl ki'))}
$('#aB').onclick=toggleArrow;$('#bArrow').onclick=toggleArrow;$('#aX').onclick=()=>{if(RC.on){RC.pen+=10;next3(true);toast(_L('Skipped, +10 s','Kihagyva, +10 mp'),1300)}else setAim(null)}
const arrow=(()=>{const h=new THREE.Shape();[[0,1.25],[.85,.25],[.36,.25],[.36,-1],[-.36,-1],[-.36,.25],[-.85,.25]].forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));const g=new THREE.ExtrudeGeometry(h,{depth:.26,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2}).translate(0,0,-.13).rotateX(Math.PI/2),top=new THREE.MeshBasicMaterial({color:'#ffc928'}),side=new THREE.MeshBasicMaterial({color:'#e08a00'}),ink=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*.075,1.);}`,fragmentShader:`void main(){gl_FragColor=vec4(.13,.12,.3,1.);}`});const m=new THREE.Mesh(g,[top,side]);m.add(new THREE.Mesh(g,ink));m.top=top;m.side=side;m.visible=false;front.add(m);return m})()
const gate=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,56,1,true).translate(0,.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uT,al:{value:1}},vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uT,al;varying vec2 q;void main(){float s=.5+.5*sin((q.y*3.-uT*1.4)*6.283);gl_FragColor=vec4(mix(vec3(1.,.80,.20),vec3(1.,.42,.30),q.y),al*pow(1.-q.y,1.3)*(.45+.3*s));}`}));gate.frustumCulled=false;gate.visible=false;gate.renderOrder=5;scene.add(gate)
// high up in the games: a ring on the ground shows the point right below you
const below=new THREE.Mesh(new THREE.RingGeometry(.62,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff5d47',depthTest:false,transparent:true,side:THREE.DoubleSide}));{const w=new THREE.Mesh(new THREE.RingGeometry(1,1.22,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',depthTest:false,transparent:true,side:THREE.DoubleSide})),d=new THREE.Mesh(new THREE.CircleGeometry(.2,20).rotateX(-Math.PI/2),below.material);w.renderOrder=d.renderOrder=6;below.add(w,d)}below.renderOrder=6;below.visible=false;scene.add(below)
function aimDraw(now){below.visible=realm==='learn'&&mode==='seek'&&S.alt-S.gnd>12000;if(below.visible){const q=mul(S.p,R+S.gnd+50);below.position.set(q[0]-camPos[0],q[1]-camPos[1],q[2]-camPos[2]);below.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V3(S.p));below.scale.setScalar(S.alt*.022)}
  const t=target(),on=t&&!S.auto&&mode!=='show';arrow.visible=!!(on&&AIM.arrow||on&&mode==='seek');gate.visible=false;if(!on)return
  const u=dirOf(t.la*DEG,t.lo*DEG),ang=Math.acos(clamp(dot(u,S.p),-1,1)),d=ang*R,rr=t.r||200
  if(arrow.visible){const T=ang>1e-7?norm(add(u,S.p,-dot(u,S.p))):S.f,rt=cross(S.f,S.p),th=Math.atan2(dot(T,rt),dot(T,S.f)),Lk=norm(add(camLook,S.p,-dot(camLook,S.p))),rc=cross(Lk,S.p),Y=norm(add(mul(S.p,.60),Lk,-.80)),fw=cross(Y,rc),F=norm(add(mul(fw,Math.cos(th)),rc,Math.sin(th))),X=cross(Y,F),ok=dot(T,S.f)>.96,k=Math.tan(cam.fov*DEG/2)/Math.tan(31*DEG),H=VH,up2=VW<H,py=Math.min(H*.43,(AIM.b||H*.2)+Math.max(34,H*.055)),p=new THREE.Vector3(0,up2?(1-2*py/H)*Math.tan(cam.fov*DEG/2)*9:(H<520?1.95:2.6)*k,-9).applyQuaternion(cam.quaternion);arrow.position.copy(p);arrow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(X),V3(Y),V3(F)));arrow.scale.setScalar(k*(VW<VH?.45+.55*smooth(.45,1,VW/VH):1)*(.95+.06*Math.sin(now*.007)));arrow.top.color.set(ok?'#4ad66d':'#ffc928');arrow.side.color.set(ok?'#22944a':'#e08a00')}
  const see=mode!=='seek'&&(t.kind!=='flag')&&(AIM.arrow||d<rr*2.2)&&d<Math.max(4e5,rr*30);if(see){const g=groundAt(t.la*DEG,t.lo*DEG),c=mul(u,R+g-20),B=basisOf(t.la*DEG,t.lo*DEG),w=RC.on?rr:Math.max(7,d*.006);gate.visible=true;gate.position.set(c[0]-camPos[0],c[1]-camPos[1],c[2]-camPos[2]);gate.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V3(B.u));gate.scale.set(w,RC.on?rr*1.6+S.alt*.35:Math.max(260,d*.16),w);gate.material.uniforms.al.value=.9}
  if(mode==='fly'&&!RC.on&&d<rr&&S.alt-S.gnd<900){const n=t.name;setAim(null);ding();toast(`${_L('Here it is','Itt van')}: ${_t(n)}`,3800)}}

/* ===== race: fly over one target after the other ===== */
const RC={on:false,id:'',list:[],i:0,t0:0,pen:0,best:{}};try{RC.best=JSON.parse(PD.Race||'{}')}catch(e){}
const clock=t=>`${Math.floor(t/60)}:${dec(t%60,1).padStart(4,'0')}`,raceTime=()=>Math.max(0,(performance.now()-RC.t0)/1000)+RC.pen
function startRace(id,lv=1){DR.leave(1);const c={...COURSES[id]};if(!lv&&c.r)c.r*=1.6;if(!lv)c.v*=.8;AIM.arrow=false;colourMap(id==='county'?false:id==='hungary'?.42:1);S.auto=null;setMode('fly');bigMap(false);Object.assign(RC,{on:true,id,lv,bk:lv===1?id:id+lv,c,list:makeRace(id,world,countries,countryAt,[5,10,12][lv]),i:-1,pen:0,t0:performance.now()+3200,prev:null});MP.trail=[];const a=dirOf(c.start[0]*DEG,c.start[1]*DEG);setPlace(c.start[0],c.start[1],groundAt(c.start[0]*DEG,c.start[1]*DEG)+c.alt,0);S.pitch=c.alt>50000?-.5:c.alt>5000?-.32:-.2;document.body.classList.add('race');next3()
  RC.par=RC.list.reduce((a,q,i)=>{const p=i?RC.list[i-1]:[0,...c.start];return a+Math.acos(clamp(dot(dirOf(p[1]*DEG,p[2]*DEG),dirOf(q[1]*DEG,q[2]*DEG)),-1,1))*R/c.v+[7,5,4][lv]},0);AIM.arrow=!lv;const q=RC.list[0],B=basisOf(S.lat,S.lon),u=dirOf(q[1]*DEG,q[2]*DEG);if(AIM.arrow)S.f=norm(add(u,S.p,-dot(u,S.p)));[3,2,1].forEach((n,i)=>setTimeout(()=>RC.on&&toast(String(n),700),i*1000+150));setTimeout(()=>{if(RC.on){toast(_L('Go!','Rajt!'),900);ding()}},3200)}
function next3(skip){const o=RC.list[RC.i];RC.i++;if(o){const s=raceTime();if(!skip){ding();toast(`${_t(o[0])} ✓`,1100)}RC.last=s}const q=RC.list[RC.i];if(!q){raceEnd();return}const f=!RC.c.r;setAim({name:q[0],la:q[1],lo:q[2],r:RC.c.r||3e5,kind:f?'flag':'city'})}
function raceTick(){if(!RC.on||mode!=='fly')return;const q=RC.list[RC.i];if(!q||performance.now()<RC.t0){RC.prev=S.p;return}const a=RC.prev||S.p,b=S.p;RC.prev=b;const n=clamp(Math.ceil(Math.acos(clamp(dot(a,b),-1,1))*R/((RC.c.r||6e4)*.5)),1,24)
  for(let i=1;i<=n;i++){const p=norm(add(mul(a,1-i/n),b,i/n));if(RC.c.r?Math.acos(clamp(dot(p,dirOf(q[1]*DEG,q[2]*DEG)),-1,1))*R<RC.c.r:(([la,lo])=>countryAt(la/DEG,lo/DEG)===q[0])(geo(p))){next3();return}}}
function raceOff(keep){RC.on=false;if(!keep)colourMap(false);document.body.classList.remove('race');setAim(null);S.v=mul(S.f,Math.min(S.speed,stepV()))}
function raceEnd(){const t=raceTime(),k=RC.bk,b=RC.best[k],rec=!b||t<b;if(rec){RC.best[k]=t;try{PD.Race=JSON.stringify(RC.best)}catch(e){}}const c=RC.c,n=RC.list.length;raceOff(true);RC.again=RC.id;ding();PL.raceDone({q:t/RC.par,title:_t(c.n),big:clock(t),line:rec?b?_L(`New record! It was ${clock(b)}`,`Új rekord! Eddig ${clock(b)} volt`):_L('Your first time on this course','Először repülted ezt a pályát'):_L(`Your best is ${clock(b)}`,`A legjobbad: ${clock(b)}`),small:_L(`${n} targets, ${(t/n).toFixed(1)} s each`,`${n} cél, egyenként ${dec(t/n,1)} mp`)})}

/* ===== where am I: country or sea, and the next big city ===== */
const SEAS=[['the Black Sea',41,27,47,42],['the Caspian Sea',36.5,46.5,47,54.5],['the Mediterranean Sea',30,-6,46,36.5],['the Baltic Sea',53.5,10,66,30],['the North Sea',51,-4,61,9],['the Red Sea',12.5,32,30,43.5],['the Persian Gulf',23.5,47.5,30.5,57],['the Gulf of Mexico',18,-98,31,-81],['the Caribbean Sea',9,-88,21,-60],['the Arctic Ocean',66,-180,90,180],['the Southern Ocean',-90,-180,-60,180],['the Indian Ocean',-60,20,30,100],['the Indian Ocean',-60,100,-8,129],['the Atlantic Ocean',9,-98,66,20],['the Atlantic Ocean',-60,-68,9,20]]
function whereAmI(){const la=S.lat/DEG,lo=S.lon/DEG,c=countryAt(la,lo),sea=c?null:(SEAS.find(s=>la>=s[1]&&lo>=s[2]&&la<s[3]&&lo<s[4])||['the Pacific Ocean'])[0];let b=null,bd=c?700:900;for(const t of capCities){if(t[3]>5)break;const d=kmBetween(S.p,t[1],t[2])*(1+t[3]*.12);if(d<bd){bd=d;b=t}}return[_t(c||sea),b&&(c||bd<500)?(bd<35?_t(b[0]):_L('near '+b[0],_t(b[0])+' közelében')):'',!!sea]}

/* ===== find the place ===== */
const Game={seq:0}
const kmBetween=(p,la,lo)=>Math.acos(clamp(dot(p,dirOf(la*DEG,lo*DEG)),-1,1))*R/1000
const fmtKm=k=>k<1?Math.round(k*1000)+' m':k<20?dec(k,1)+' km':num(Math.round(k))+' km'
const credit=(on=true)=>{const c=$('#credit').classList;c.toggle('on',on);clearTimeout(credit.t);if(on)credit.t=setTimeout(()=>c.remove("on"),12000)};$('#crB').onclick=()=>credit() // the full credits for some seconds, then a small button
const setMode=m=>{if(m!=='fly')DR.leave(1);mode=m;if(m!=='show')document.body.classList.remove('cover');document.body.dataset.mode=m;$('#pop').hidden=$('#clue').hidden=true;credit(m==='fly'||m==='seek');for(const k in K)K[k]=0;if(m!=='fly'&&m!=='seek'&&document.pointerLockElement)document.exitPointerLock()}

/* ===== menu, search, help, sound ===== */
const toast=(t,ms=2600)=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),ms)}
const begin=f=>{closePanels();fullscreen();startSound();f()}
const seenHelp=()=>{try{const s=PD.Help;PD.Help=1;return s}catch(e){return false}}
const closePanels=()=>{for(const q of PANELS)$(q).hidden=true}
const opt=(id,l,on,set)=>$(id).replaceChildren(...l.map(([v,n])=>{const b=document.createElement('button');b.textContent=_t(n);b.setAttribute('aria-pressed',on===v);b.onclick=()=>{set(v);chips()};return b})),ONOFF=[[true,'On'],[false,'Off']]
const chips=()=>{for(const[id,k,l]of[['#cT','time',TIMES],['#cW','weather',WNAMES],['#cS','season',SEASONS]])opt(id,Object.entries(l),SKY[k],v=>SKY.set(k,v));opt('#cSnd',ONOFF,sound,v=>v!==sound&&toggleSound());opt('#cNm',ONOFF,labelsOn,v=>v!==labelsOn&&setNames(v));opt('#cRk',ONOFF,rinksOn,setRinks);opt('#cPi',PICN,PIC.pick,v=>{PIC.save(v);PACE.choose?.(v)});picNow()}
// the line under Picture follows once a second while the panel is open
const picNow=()=>{clearTimeout(picNow.t);if($('#skyP').hidden)return;const e=$('#pNow'),t=picLine(PIC.pick,PACE.status(),MEM.why);if(e.textContent!==t)e.textContent=t;e.hidden=!t;picNow.t=setTimeout(picNow,1000)}
function cycle(k,l){if(mode==='show')return;const a=Object.keys(l),v=a[(a.indexOf(SKY[k])+1)%a.length];SKY.set(k,v);toast(_t(l[v]));if(!$('#skyP').hidden)chips()}
function openSky(){const h=$('#skyP').hidden;closePanels();if(h){if(document.pointerLockElement)document.exitPointerLock();$('#skyP').hidden=false;$('#skyP').scrollTop=0;chips()}}
function help(){const h=$('#help').hidden;closePanels();$('#help').hidden=!h;$('#help').scrollTop=0}
/* ===== the two worlds: a trip through the real-looking one, games in the cartoon one ===== */
const tripNow=()=>{const B=basisOf(S.lat,S.lon);return{la:S.lat/DEG,lo:S.lon/DEG,alt:S.alt,brg:Math.atan2(dot(S.f,B.e),dot(S.f,B.n))/DEG,pitch:S.pitch,gear:S.gear,ground:S.ground}}
let trip=null;const keepTrip=()=>{if(realm!=='world'||mode!=='fly')return;DR.leave(1);trip=tripNow()}
// after the phone has closed the page, "Discover the world" goes on where the trip stopped
const tripSafe=()=>realm==='world'&&mode==='fly'?{...tripNow(),...(DR.on?{alt:S.alt+60,ground:false}:{})}:trip
{const b=MEM.back;if(b&&['la','lo','alt','brg','pitch','gear'].every(k=>Number.isFinite(b[k]))&&Math.abs(b.la)<=85&&1){b.gear=clamp(Math.round(b.gear),0,2);trip=b}}
if(LOW)setInterval(()=>MEM.beat(tripSafe,mode==='fly'||mode==='seek'),2000);ren.domElement.addEventListener('webglcontextlost',()=>MEM.lost(tripSafe))
function setRealm(r){if(realm===r)return;keepTrip();realm=r;document.body.dataset.realm=r;S.perch=null;MP.trail=[];MP.at=0}
const wipe=f=>{if(Q.has('manual')||CALM){f();return}const e=$('#wipe');e.hidden=false;e.animate([{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(75% at 50% 50%)'}],{duration:380,easing:'ease-in',fill:'forwards'}).onfinish=()=>{f();e.animate([{opacity:1},{opacity:0}],{duration:520,delay:160,fill:'forwards'}).onfinish=()=>{e.getAnimations().forEach(a=>a.cancel());e.hidden=true}}}
const home=()=>{UN.badge();closePanels();bigMap(false);if(mode==='fly')keepTrip();if(RC.on)raceOff();PL.leave();setRealm('world');document.body.dataset.page='home';setMode('menu')}
const toHub=()=>{closePanels();bigMap(false);if(mode==='fly')keepTrip();if(RC.on)raceOff();PL.leave();setRealm('learn');document.body.dataset.page='hub';setMode('menu');PL.hub();$('#hub').scrollTop=0}
function toWorld(){closePanels();bigMap(false);if(RC.on)raceOff();PL.leave();setRealm('world');setMode('fly');const t=trip;if(t){trip=null;setPlace(t.la,t.lo,t.alt,t.brg);Object.assign(S,{pitch:t.pitch,v:[0,0,0],speed:0,ground:t.ground,fall:false,perch:null,hold:false,fresh:true});setGear(t.gear);const at=S.p;let n=0;const iv=setInterval(()=>{if(++n>40||mode!=='fly'||S.speed>3||S.auto||S.ground||len(add(S.p,at,-1))*R>30){clearInterval(iv);return}groundAt(S.lat,S.lon);if(groundAt.z>=11){S.alt=Math.max(t.alt,S.gnd+1);clearInterval(iv)}},250)}else{setGear(1);const h=UN.home();if(h)setPlace(h.la,h.lo,Math.max(900,groundAt(h.la*DEG,h.lo*DEG)+450),10)}if(!seenHelp())help()}
$('#mFly').onclick=()=>begin(()=>wipe(toWorld));$('#mLearn').onclick=()=>begin(()=>wipe(toHub));$('#hX').onclick=home;$('#hF').onclick=()=>{openPanel('#finds');DS.album()}
$('#bLearn').onclick=()=>wipe(toHub);$('#bWorld').onclick=()=>wipe(toWorld);$('#bGames').onclick=()=>toHub()
const openChallenges=()=>{if(realm!=='world'||mode!=='fly')return;const h=$('#chP').hidden;openPanel('#chP');if(h){PL.list();$('#chG').scrollTop=0}}
$('#bCh').onclick=openChallenges;$('#bBad').onclick=()=>UN.show(UN.at||UN.home())
function openSearch(){if(realm==='learn'){toast(_L('No searching in the games','A játékokban nincs keresés'));return}const h=$('#find').hidden;closePanels();$('#find').hidden=!h;if(h){if(document.pointerLockElement)document.exitPointerLock();$('#search').value='';results('');if(!TOUCH)setTimeout(()=>$('#search').focus(),30)}}
function openRinks(){if(!RINKS||mode!=='fly'||realm!=='world')return;if(!rinksOn){toast(_L('Ice rinks are off. Turn them on in the settings','A jégpályák ki vannak kapcsolva. A beállításokban bekapcsolhatod'));return}const h=$('#rinks').hidden;closePanels();if(h){if(document.pointerLockElement)document.exitPointerLock();$('#rinks').hidden=false;rinkPanel()}}
$('#bRinks').onclick=openRinks;$('#rC').onchange=rinkPanel;$('#rGo').onclick=()=>{const a=newest($('#rC').value)[0];a?goRink(a[1]):toast(_L('Still loading rinks','A pályák még töltődnek'))};$('#rClose').onclick=()=>closePanels()
const openPanel=q=>{const h=$(q).hidden;closePanels();if(h){if(document.pointerLockElement)document.exitPointerLock();$(q).hidden=false}};$('#bMenu').onclick=()=>openPanel('#pop');$('#photoB').onclick=()=>openPanel('#clue');$('#cClose').onclick=()=>closePanels();
setRinks(rinksOn);$('#bHelp').onclick=help;$('#bSky').onclick=$('#mSky').onclick=openSky;$('#kClose').onclick=()=>closePanels();$('#bFind').onclick=openSearch;$('#bHome').onclick=home;$('#hClose').onclick=closePanels;
const fallPlaces=FL.list.map(f=>[f.name,f.lat,f.lon,'Waterfall',f]);const localPlaces=[...fallPlaces,...markInfo.map(m=>[m.name,m.lat,m.lon,'Landmark']),...world.cities.map(c=>[c[0],c[1],c[2],c[4]])],plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const list=a=>{const u=$('#hits');u.replaceChildren(...a.map(([n,la,lo,s,f])=>{const b=document.createElement('button'),i=document.createElement('span');b.textContent=_t(n);i.textContent=_t(s)||'';b.append(i);b.onclick=()=>f?goFall(f):goTo(n,la,lo);return b}))}
function results(t){const q=plain(t);list(q?localPlaces.concat(q.length>2&&rinksOn?Rinks.list.map(r=>[r.n,r.la,r.lo,_L('Rink, ','Jégpálya, ')+_t(r.c)]):[]).map(p=>{let k=plain(_t(p[0])).indexOf(q);if(k<0)k=plain(p[0]).indexOf(q);return[k,p]}).filter(p=>p[0]>=0).sort((a,b)=>a[0]-b[0]).map(p=>p[1]).slice(0,6):localPlaces.slice(fallPlaces.length,fallPlaces.length+8));$('#more').textContent=q.length>2?_L('Press Enter to search every address on Earth','Nyomj Entert, és a Föld összes címében keresek'):''}
$('#bFalls').onclick=()=>{$('#search').value='';$('#more').textContent='';list(fallPlaces)};$('#bSights').onclick=()=>{$('#search').value='';$('#more').textContent='';list(localPlaces.slice(fallPlaces.length,fallPlaces.length+markInfo.length).map(p=>[p,kmBetween(S.p,p[1],p[2])]).sort((a,b)=>a[1]-b[1]).slice(0,24).map(([p,d])=>[p[0],p[1],p[2],fmtKm(d)]))}
// fly to a waterfall and stop where you see all of it
function goFall(f){goTo(f.name,f.lat,f.lon,1,()=>{let n=0;const look=()=>{const v=FL.view(f),c=Math.cos(f.lat*DEG),q=dirOf(f.lat*DEG+v.n/R,f.lon*DEG+v.e/R/c),t=dirOf(f.lat*DEG+(f.n||0)/R,f.lon*DEG+(f.e||0)/R/c);S.p=q;[S.lat,S.lon]=geo(q);S.f=norm(add(t,q,-dot(t,q)));S.alt=Math.max(groundAt(S.lat,S.lon)+4,(f.low??groundAt(f.lat*DEG,f.lon*DEG))+v.h);S.v=[0,0,0];S.speed=0;S.pitch=-.02;S.ground=S.fall=S.hold=false;S.perch=null;S.fresh=true};look();toast(_t(f.name));const t=setInterval(()=>{if(++n>6||S.speed>3||S.auto||mode!=='fly'||DR.on||S.ground){clearInterval(t);return}if(f.sig!==f.seen){f.seen=f.sig;look()}},700)})}
$('#search').oninput=e=>results(e.target.value)
$('#fForm').onsubmit=async e=>{e.preventDefault();const t=$('#search').value.trim();if(t.length<2)return;$('#more').textContent=_L('Searching…','Keresés…');try{const r=await(await fetch(CFG.search+'?limit=7&q='+encodeURIComponent(t))).json(),a=r.features.map(f=>[f.properties.name||[f.properties.street,f.properties.housenumber].filter(Boolean).join(' ')||t,f.geometry.coordinates[1],f.geometry.coordinates[0],[f.properties.city,f.properties.country].filter(Boolean).join(', ')]);if(a.length){list(a);$('#more').textContent=''}else $('#more').textContent=_L('Nothing found. Try another spelling.','Nincs találat. Próbáld másképp írni.')}catch(_){$('#more').textContent=_L('Address search is not reachable right now. The places above still work.','A címkereső most nem érhető el. A fenti helyek működnek.')}}
// Every sound goes through one soft end: quieter, no sharp heights, and a gentle hand on anything that gets loud
let au=null,wind,bpf,sound=true;try{sound=PD.Sound!=='0'}catch(e){}
function startSound(){if(au||!sound)return;try{au=new(window.AudioContext||webkitAudioContext)();const out=au.out=au.createGain(),hp=au.createBiquadFilter(),soft=au.createBiquadFilter(),cp=au.createDynamicsCompressor();out.gain.value=.6;soft.type='lowpass';soft.frequency.value=4200;soft.Q.value=.3;cp.threshold.value=-26;cp.knee.value=24;cp.ratio.value=4;cp.attack.value=.02;cp.release.value=.5;hp.type='highpass';hp.frequency.value=95;hp.Q.value=.5;out.connect(hp).connect(soft).connect(cp).connect(au.destination)
  // nine seconds of soft noise, its end melts into its start: a short loop is heard as a beat
  const n=au.sampleRate*9|0,x=au.sampleRate|0,b=au.createBuffer(1,n,au.sampleRate),d=b.getChannelData(0),q=new Float32Array(n+x);let l=0;for(let i=0;i<n+x;i++)q[i]=l=l*.94+(Math.random()*2-1)*.06;for(let i=0;i<n;i++){const a=i/x;d[i]=a<1?q[i]*Math.sqrt(a)+q[n+i]*Math.sqrt(1-a):q[i]}
  const s=au.createBufferSource();s.buffer=b;s.loop=true;bpf=au.createBiquadFilter();bpf.type='lowpass';bpf.Q.value=.2;bpf.frequency.value=200;wind=au.createGain();wind.src=b;wind.gain.value=0;s.connect(bpf).connect(wind).connect(au.out);s.start()}catch(e){}}
function toggleSound(){sound=!sound;try{PD.Sound=sound?'1':'0'}catch(e){}if(sound)startSound();if(!$('#skyP').hidden)chips();toast(sound?_L('Sound on','Hang be'):_L('Sound off','Hang ki'))}
// one breath of air: boost, take-off, big landing
function gust(k=1){if(!au||!sound||mode==='menu')return;const t=au.currentTime;if(t-(gust.t??-9)<.7)return;gust.t=t;const s=au.createBufferSource(),f=au.createBiquadFilter(),g=au.createGain();s.buffer=wind.src;s.loop=true;f.type='lowpass';f.Q.value=.3;f.frequency.setValueAtTime(220,t);f.frequency.linearRampToValueAtTime(620,t+.45);f.frequency.linearRampToValueAtTime(240,t+1.7);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3*k,t+.4);g.gain.setTargetAtTime(0,t+.4,.38);s.connect(f).connect(g).connect(au.out);s.start(t,Math.random()*7);s.stop(t+2.6)}
let fallG=null;function roar(){if(!au||!wind)return;const n=FL.near,k=n<2600&&mode!=='menu'&&mode!=='show'&&sound&&!document.hidden?Math.min(1,70/(n+25))**.8:0;if(!fallG){if(k<.02)return;const s=au.createBufferSource(),f=au.createBiquadFilter();s.buffer=wind.src;s.loop=true;s.playbackRate.value=1.4;f.type='lowpass';f.Q.value=.2;f.frequency.value=950;fallG=au.createGain();fallG.gain.value=0;s.connect(f).connect(fallG).connect(au.out);s.start()}fallG.gain.setTargetAtTime(k*.55,au.currentTime,.9)}
// the wind of flight: it swells and fades slowly and breathes a little. Faster is a bit fuller, never shrill
function hum(){if(!au)return;roar();const low=1-smooth(4,60,S.alt-(S.floor||S.gnd)),v=S.ground||DR.on?0:clamp(smooth(3,500,S.speed)*(1+low*.25),0,1.15),t=au.currentTime,br=1+.13*Math.sin(t*.43)+.09*Math.sin(t*.97+1);wind.gain.setTargetAtTime(sound&&mode!=='menu'&&mode!=='show'&&!document.hidden?(.035+v*.19)*br:0,t,.7);bpf.frequency.setTargetAtTime((250+v*300+Math.min(1,Math.abs(bank))*70)*br,t,.7)}

/* ===== cars ===== */
const carBtn=()=>{const b=$('#bCar'),lk=!DR.on&&!UN.canDrive(UN.at),t=mode!=='fly'?'':DR.on?'Get out':DR.near?lk?'Locked':'Drive':'';if(b.t!==t){b.t=t;b.hidden=!t;b.textContent=t==='Drive'?_L(t,'Vezetek'):t==='Locked'?_L('Earn driving','Szerezd meg a vezetést'):t?_L(t,'Kiszállok'):'';b.classList.toggle('lock',t==='Locked');b.classList.toggle('out',DR.on);document.body.classList.toggle('near',t==='Drive'||t==='Locked')}const nr=$('#bNear'),nt=DR.on?_L('Back to the road','Vissza az útra'):_t('Start driving');if(nr.textContent!==nt)nr.textContent=nt;const on=mode==='fly'&&DR.on,s=$('#bSeat'),f=$('#bFix');s.hidden=!on;f.hidden=!on||DR.dmg<.12;const l=_t(DR.inside?'Outside':'Sit inside');if(s.textContent!==l)s.textContent=l}
$('#bSeat').onclick=e=>{e.currentTarget.blur();DR.sit();carBtn()};$('#bFix').onclick=e=>{e.currentTarget.blur();DR.repair();carBtn()}
$('#bCar').onclick=e=>{e.currentTarget.blur();startSound();DR.on?DR.leave():DR.near&&UN.mayDrive()&&DR.enter(DR.near)}
// a car wherever you are: in the menu "Start driving", on a keyboard E
const startCar=()=>{if(mode!=='fly'||realm!=='world'||RC.on||DR.on||!UN.mayDrive())return;startSound();DR.start()}
$('#bNear').onclick=()=>{closePanels();if(DR.on)DR.rescue();else startCar()}

/* ===== stop and look around ===== */
const tone2=(l,v=.09)=>{if(!au||!sound)return;l.forEach(([f,at])=>{const t=au.currentTime+at,o=au.createOscillator(),g=au.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.8,t+.03);g.gain.setTargetAtTime(0,t+.03,.11);o.connect(g).connect(au.out);o.start(t);o.stop(t+.8)})}
const PH=makePhotos({S,unlock:()=>document.pointerLockElement&&document.exitPointerLock(),stand:(la,lo,az)=>{if(DR.on)DR.leave(1);DS.close();const B=basisOf(S.lat,S.lon),h=az??Math.atan2(dot(S.f,B.e),dot(S.f,B.n))/DEG;S.auto=null;const put=()=>{setPlace(la,lo,(groundAt(la*DEG,lo*DEG)||S.gnd)+1.7,h);S.pitch=.04;S.ground=true};put();setTimeout(()=>{if(Math.abs(S.lat-la*DEG)<1e-6&&Math.abs(S.lon-lo*DEG)<1e-6&&S.speed<1)put()},1800)}})
const DS=makeDiscover({animals:()=>WILD.near(DS_head()),flowers:()=>FLW.near(DS_head()),falls:FL.list,goFall:n=>{const f=FL.list.find(q=>q.name===n);f&&goFall(f);return!!f},S,$,TOUCH,dirOf,groundAt,run,world,EX,countryAt,flyTo,toast,closePanels,heading:()=>{const B=basisOf(S.lat,S.lon),f=DR.on?rot(DR.F||S.f,S.p,-DR.look*-1):S.f;return Math.atan2(dot(f,B.e),dot(f,B.n))},driving:()=>DR.on,marks:markInfo,spots:()=>countrySpots(countries,countryAt),unlock:()=>document.pointerLockElement&&document.exitPointerLock(),year:()=>new Date().getFullYear(),yes:()=>tone2([[660,0],[990,.08]]),ding:()=>tone2([[880,.05],[1320,.13]],.06),
  project:(la,lo,h)=>{const d=add(mul(dirOf(la,lo),R+h),camPos,-1);if(dot(d,camLook)<=0||camAlt>8000&&len(d)>Math.sqrt(2*R*camAlt)*.97)return null;const v=V3(d).project(cam);return{x:(v.x+1)/2*VW,y:(1-v.y)/2*VH}}})
const DS_head=()=>{const B=basisOf(S.lat,S.lon),f=DR.on?DR.F||S.f:S.f;return Math.atan2(dot(f,B.e),dot(f,B.n))}
const lookBase=()=>mode==='fly'&&!RC.on&&!S.auto&&!MP.big&&ready&&PANELS.every(q=>$(q).hidden)&&realm==='world'
const lookFree=()=>lookBase()&&(TOUCH||!document.pointerLockElement) // on a computer a free mouse means clues, a caught one means flying
// the small line that says what a click does now
function cue(now){const e=$('#cue'),held=!!document.pointerLockElement;if(!held||S.speed>3)cue.s=now;const t=TOUCH||!lookBase()||DS.open||PH.on?0:held?now-cue.s>1200||cue.n<4&&now-cue.t<6000?1:0:DS.show?2:0;if(cue.v===t)return;cue.v=t;e.hidden=!t;if(t)e.textContent=t===1?_L('Click: what is here?','Kattints: mi van itt?'):DR.on?_L('Click a clue, or click the view to drive on','Kattints egy jelre, vagy a tájra, és vezetsz tovább'):_L('Click a clue, or click the view to fly on','Kattints egy jelre, vagy a tájra, és repülsz tovább')}
cue.n=cue.t=cue.s=cue.v=0
$('#bFinds').onclick=()=>{openPanel('#finds');DS.album()};$('#fClose').onclick=()=>closePanels();$('#bAsk').onclick=e=>{const on=document.body.classList.toggle('ask');e.currentTarget.setAttribute('aria-pressed',on);e.currentTarget.blur();if(!on)PH.close()};$('#bReal').onclick=()=>DS.unlock?.()

/* ===== the games ===== */
const UN=makeUnlock({speed:()=>S.speed,$,toast,MP,countries,countryAt,PL:()=>PL,lv:()=>PL.lv,realm:()=>realm,mode:()=>mode,begin,wipe,closeAll:()=>{bigMap(false);closePanels()},closePanels,bigMap,goTo,unlock:()=>document.pointerLockElement&&document.exitPointerLock(),pos:()=>[S.lat/DEG,S.lon/DEG],high:()=>S.alt-S.gnd,auto:()=>!!S.auto,driving:()=>DR.on,carAt:()=>({p:S.p,f:DR.F||S.f,alt:S.alt}),carBack:g=>{S.p=g.p;S.f=DR.F=mul(g.f,-1);[S.lat,S.lon]=geo(S.p);S.alt=g.alt;Object.assign(DR,{v:0,vy:0,beta:0,cam:null,blend:1})},finds:()=>Object.keys(DS.finds()).length,home:()=>home()})
$('#bArea').onclick=()=>UN.show(UN.at||UN.home());$('#lkB').onclick=e=>{e.currentTarget.blur();startSound();UN.show(UN.at)}
const PL=makePlay({points:n=>UN.points(n),pts:()=>UN.ME.pts,areaRows:()=>UN.rows(),$,S,Q,Game,RC,DR,MP,TOUCH,toast,countries,countryAt,kmBetween,fmtKm,setRealm,setMode,setPlace,setGear,setAim,raceOff,startRace,colourMap,bigMap,flyTo,groundAt,goTo,wipe,begin,closePanels,draw:()=>draw(),canvas:ren.domElement,vw:()=>VW,vh:()=>VH,get mode(){return mode},ding,buzz:()=>tone2([[220,0],[165,.12]]),find:q=>DS.add(q),fresh:()=>{covered=0},idle:()=>want.length<25&&!detWant&&!dinbox.length,
  bearing:(la,lo)=>{const a=basisOf(S.lat,S.lon),d=dirOf(la*DEG,lo*DEG);return(Math.atan2(dot(d,a.e),dot(d,a.n))/DEG+360)%360},head:()=>{const B=basisOf(S.lat,S.lon);return Math.atan2(dot(S.f,B.e),dot(S.f,B.n))/DEG},quit:()=>PL.ch?wipe(toWorld):toHub()})

/* ===== problem or idea ===== */
const r5=x=>Math.round(x*1e5)/1e5,RP=makeReport({$,toast,close:()=>closePanels(),open:q=>{if($(q).hidden)openPanel(q)},
  shot:()=>({canvas:ren.domElement,draw,map:mode==='fly'||mode==='seek'?$('#map'):null}),
  context:()=>({mode:realm+'/'+mode+(mode==='menu'?'/'+document.body.dataset.page:''),panel:PANELS.find(q=>!$(q).hidden),quiz:mode==='quiz'?$('#qQ').textContent.slice(0,200):undefined,la:r5(S.lat/DEG),lo:r5(S.lon/DEG),alt:Math.round(S.alt-S.gnd),dir:Math.round((DS_head()/DEG+360)%360),kmh:Math.round(S.speed*3.6),car:DR.on||undefined,seat:DR.on&&DR.inside||undefined,view:S.view,real:isReal(),sky:[SKY.time,SKY.weather,SKY.season].join(' '),fps:Math.round(S.fps||0),q:AD.l,mem:LOW?MEM.lv:undefined,ran:MEM.crashed||undefined,touch:TOUCH,...device()})})
for(const q of['#bRep','#mRep','#hRep','#qRep'])$(q).onclick=e=>{const b=e.currentTarget;b.blur();RP.show(mode==='menu'?b:null)} // in flight and in a test the keys belong to the game

/* ===== HUD ===== */
const fmtSpeed=v=>{const k=v*3.6;return k<1000?Math.round(k)+' km/h':k<36000?num(Math.round(k/10)*10)+' km/h':dec(v/1000,v>1e5?0:1)+' km/s'}
function hud(){lever();$('#spd').textContent=fmtSpeed(S.speed);const h=Math.max(0,S.alt-S.gnd)/EX;carBtn();if(DR.on){const q=DR.road;$('#alt').textContent=DR.rev?_L('Reverse','Tolatás'):q&&q.q<.5?'':_L('Off the road','Terepen')}else $('#alt').textContent=S.ground?(S.speed>6?_L('Running','Futás'):S.speed>.6?_L('Walking','Séta'):_L('Standing','Állsz')):h<1000?Math.round(h)+_L(' m up',' m magasan'):dec(h/1000,h<1e4?1:0)+_L(' km up',' km magasan')
  if(mode==='seek')PL.hintText();if(online)$('#net').hidden=true;else if(fails>6&&S.alt<60000)$('#net').hidden=false}

/* ===== quality ladder and pace: the rules are in pace.js ===== */
const PACE=makePace({phone:LOW,mem:LOW?MEM.lv:undefined,pick:PIC.pick,loading:()=>want.length,
  apply([a,b,c,k]){const top=Math.min(devicePixelRatio||1,G.dpr);dpr=Math.max(Math.min(1,top),top*a);treeQ=top>1?b:Math.min(a,b);QL.det=c;QL.k=k;if(Math.abs(ren.getPixelRatio()-dpr)>.03){ren.setPixelRatio(dpr);if(!frame.skip&&frames)draw()}}, // a plain screen has no resolution to give, its first step takes trees
  rich:{on:()=>!LOW&&RU.uReal.value>.5&&camAlt-S.gnd<280,get q(){return RICH},set q(v){if(LOW)return;RICH=v;DR.rich(v)}},drive:{on:()=>DR.on,get q(){return DR.q??2},set q(v){DR.q=v;DR.setQ(v)}},night:{on:()=>night.ready()||NQ<1&&SKY.nite>.06,get q(){return NQ},set q(v){NQ=v}}}),AD=PACE.AD,setQ=PACE.set
/* ===== main loop ===== */
ren.autoClear=false
// the night extras: 2 glow and mirror, 1 glow only, 0 none. Slow devices step down by themselves
let NQ=2;const night=makeNight(ren,U,LOW)
let comicK=0;const COMIC=makeComic(ren,LOW)
function draw(){const u0=U.uUp.value;MIR.draw(camPos,[u0.x,u0.y,u0.z],camAlt,Math.max(0,camAlt-S.gnd),mode!=='show'&&(LKS.mirror||isReal())&&SKY.nite<(LOW?.5:2)&&AD.l<3&&U.uCov.value<.5&&!CM.on&&!(DR.on&&U.uWet.value>.15),Math.min(.05,lastDt));DR.pre();ren.clear();ren.render(scene,cam);DR.post();comicK+=((realm==='world'&&mode==='fly'&&!CM.on&&UN.locked?1-smooth(14000,28000,camAlt):0)-comicK)*(1-.88**(lastDt*60));COMIC(comicK);if(mode==='show'){night.off();return}
  const nk=SKY.nite*(1-smooth(20000,45000,camAlt)),wm2=DR.on?smooth(.15,.6,U.uWet.value):0,ng=NQ>0&&(nk>.06||wm2>.05);if(ng)night.grab(cam,NQ>1?Math.max(nk,wm2):0);else if(night.ready())night.off();drawFront();if(ng)night.lay(nk*.72)}
function drawFront(){
  if(cam.near>.9||inView()){const n=cam.near,f=cam.far;cam.near=inView()?.12:.6;cam.far=400;cam.updateProjectionMatrix();ren.clearDepth();ren.render(front,cam);cam.near=n;cam.far=f;cam.updateProjectionMatrix()}else ren.render(front,cam)}
let last=performance.now(),acc=0,fr=0,work=0,away=false,tHud=0,tMap=0,mapN=0,frames=0
let sdt=1/60;document.addEventListener('visibilitychange',()=>{away=true})
// jobs that do not run for every picture follow a beat of 60 in a second, whatever the rate. on(n,k): is it the turn of the kth of n beats?
// two waits for a picture without the ground search if one comes soon, and only one of the smaller jobs runs in a picture
let beat=0,was=0,wait=0;const on=(n,k)=>Math.floor((beat-k)/n)>Math.floor((was-k)/n),jobs2=[],JOB={2:details,3:landmarks,4:t=>FL.tick(t,camPos,camAlt,U.uSpace.value)}
const count=b=>{was=beat;beat+=Math.abs(b-1)<.15?1:Math.min(3,b)}
function turns(now){const s=on(3,0);if(s)stream(now);for(const[j,n,k]of[[2,12,1],[3,9,2],[4,9,5]])if((on(n,k)||j===3&&marksDue)&&!jobs2.includes(j))jobs2.push(j)
  if(jobs2.length){const i=s&&jobs2[0]===2&&wait++<2?1:0,j=jobs2.splice(i,1)[0];if(j===2)wait=0;if(j)JOB[j](now)}}
PACE.choose(PIC.pick)
export function frame(now,fixed){const real=(now-last)/1000,raw=clamp(real,.001,.05);if(!fixed)sdt+=(raw-sdt)*(Math.abs(raw-sdt)>.012?.6:.18);const dt=fixed||sdt;last=now;frames++;count((fixed||raw)*60)
  const t=performance.now();for(let i=0;inbox.length&&(!i||i<(LOW?4:12)&&performance.now()-t<(LOW?3:5));i++){inbox.sort((a,b)=>a[0].pr-b[0].pr);const[n,r]=inbox.shift();makeNode(n,r)}
  if(dinbox.length&&on(2,1)){const[o,r]=dinbox.shift();makeDetail(o,r)}
  heal();step(dt);S.gnd=groundAt(S.lat,S.lon);if(mode==='show'){[S.lat,S.lon]=geo(S.p)}camera(dt)
  turns(now);MIR.pick(shown,camPos,camLook,U.uUp.value,Math.max(0,camAlt-S.gnd),now);if(now-RK.at>420){RK.at=now;rinkScan(now)}
  place(now,dt);aimDraw(now);rinkDraw();hallTick(now);if(!frame.skip)draw()
  DS.tick(now,dt,lookFree());if(on(2,1))labels();if(now-tHud>120){tHud=now;hud();cue(now);DR.hum(sound&&!document.hidden&&mode==='fly');hum();rainSound();zen(now);UN.tick(now);if(mode==='show')PL.photoReady()}if(now-tMap>(MP.big?200:S.speed>300?90:LOW?220:140)){tMap=now;if(mode!=='menu'&&mode!=='show'&&mode!=='quiz'){minimap();if(mapN++%2)mapInfo()}aimCard()}
  if(!fixed){if(away||real>2||real<0){away=false;acc=fr=work=0;PACE.rest()}else{acc+=real;fr++;work+=performance.now()-t;if(acc>1.2){const f=fr/acc,w=work/fr;acc=fr=work=0;PACE.tick(f,w);S.fps=f}}}}
const loop=n=>{if(!Q.has('manual'))requestAnimationFrame(loop);if(!PACE.skip(n))frame(n)} // ask for the next frame first: one error must never stop the game
// ?unlocked: for testing, the whole world is open as long as this page is. Badges and saved progress stay as they are
if(Q.has('unlocked')){UN.all=true;setTimeout(()=>toast(_L('Test version: the whole world is open.','Tesztváltozat: az egész világ nyitva van.'),4000),2500)}
connect();setGear(1);document.body.dataset.realm='world';document.body.dataset.page='home';setMode('menu');{const h=UN.home();if(h&&h.id!=='HUN.3160')setPlace(h.la,h.lo,900,10);UN.tick(0);if(!UN.known)UN.who()}if(MEM.crashed)setTimeout(()=>MEM.crashed&&toast(!MEM.eased?_L('Sorry, the game crashed. The picture is already the simplest one.','Bocs, a játék összeomlott. A kép már így is a legegyszerűbb.'):PIC.pick==='auto'?_L('Sorry, the game crashed. Auto made the picture simpler so it runs safely.','Bocs, a játék összeomlott. Az Automata mód egyszerűbb képre váltott, hogy biztonságosan fusson.'):_L('Sorry, the game crashed. The picture is simpler now so it runs safely.','Bocs, a játék összeomlott. A kép most egyszerűbb, hogy biztonságosan fusson.'),10000),900);if(MEM.again)setTimeout(()=>toast(_L('The graphics of this device stopped for a moment, so the game started again.','Az eszköz grafikája egy pillanatra leállt, ezért a játék újraindult.')+(trip?_L(' "Discover the world" goes on where you were.',' A "Fedezd fel a világot" gomb ott folytatja, ahol jártál.'):''),8000),900);document.body.classList.toggle('touch',TOUCH);document.body.dataset.ready=1;if(!Q.has('manual'))requestAnimationFrame(loop)
if(Q.has('perf'))frame=startPerf({frame,ren,S,PACE,MEM,LOW,SKY,UN,DR,MP,SAT,$,home,tripSafe,setMode,setPlace,closePanels,groundAt,STAT,parts:()=>[want.length,detWant,inbox.length+dinbox.length],waiting:()=>want.length+detWant+inbox.length+dinbox.length})
if(Q.has('debug')||Q.has('manual'))window.W={MEM,PIC,PACE,G,get roomK(){return roomK},get trip(){return trip},tripSafe,SAT,PH,toHub,home,get realm(){return realm},set realm(v){realm=v},FL,FLW,WILD,MIR,goFall,setRealm,toWorld,get PL(){return PL},get UN(){return UN},DR,DS,RU,night,get NQ(){return NQ},set NQ(v){NQ=v},setView:v=>{frame.view=v},setRinks,CLD,first,stems,PO,perch,roofAt,solidsAt,CM,colourMap,MP,AIM,RC,startRace,goTo,bigMap,photoOf,minimap,mapInfo,SKY,life,U,zen,wake,QL,AD,setQ,insideHall,ARENAS,get hall(){return hall},get treeQ(){return treeQ},get RICH(){return RICH},set RICH(v){RICH=v;DR.rich(v)},Rinks,RK,markSeen,hero,rinkScan,STAT,get pieces(){return pieces.length},S,frame,draw,setPlace,setMode,flyTo,Game,K,In,setGear,det,nodes,ren,cam,marks,groundAt,get shown(){return shown},get want(){return want.length},get det1(){return detWant},get covered(){return covered},get jobs(){return jobs.size},inbox,dinbox,get camAlt(){return camAlt}}
