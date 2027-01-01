import * as THREE from 'three'
import {fitCard,fitRound,mask} from './fit.js'
// The realistic look for driving. uReal goes from 0 (bright cartoon, flying) to 1 (natural colours, sun with real shadows, film-like tones).
// At 0 every shader skips all of this, so flying costs the same as before.
const N3=()=>({value:new THREE.Vector3()})
export const RU={uReal:{value:0},uRS:N3(),uRA:N3(),uRB:N3(),uRL:{value:new THREE.Vector3(0,1,0)},uSM:{value:null},uSA:{value:new THREE.Matrix4()},uSB:{value:new THREE.Matrix4()},uShK:{value:0},uHP:{value:new THREE.Vector4()},uHD:{value:new THREE.Vector4(1,0,0,0)},uNr:{value:0},uNrP:N3(),uNo:{value:0},uNoP:N3(),uNk:{value:1},uTexel:{value:1/4096},uFly:{value:0},uCamR:N3()}
// Near trees stand inside a circle (uNrP, uNr), cards outside. When the circle moves, the trees that change sides melt over by time, not by distance:
// uNoP, uNo is the circle before, uNk runs from 0 to 1 in TREE_FADE ms. farK: how much of a tree the card shows, the near tree fills the other pixels
export const TREE_FADE=250,NEARK=`uniform vec3 uNrP,uNoP;uniform float uNr,uNo,uNk;float farK(vec3 r){bool b=length(r-uNrP)<uNr;if(uNk>=1.)return b?0.:1.;bool a=length(r-uNoP)<uNo;return a==b?(b?0.:1.):b?1.-uNk:uNk;}`
// uRS sunlight, uRA light from the sky, uRB light from the ground (all linear), uRL towards the sun or the moon
export const REAL=`uniform float uReal,uShK,uTexel,uFly;uniform vec3 uCamR;uniform vec3 uRS,uRA,uRB,uRL;uniform highp sampler2DShadow uSM;uniform mat4 uSA,uSB;uniform vec4 uHP,uHD;
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  float tap(vec3 q,vec2 o){return texture(uSM,vec3(q.xy+o,q.z));}
  // two shadow pictures side by side: a sharp one around the car, a wide one for the road ahead
  float shade(vec3 w,vec3 n){if(uShK<.01)return 1.;vec3 a=(uSA*vec4(w+n*.05,1.)).xyz,b=(uSB*vec4(w+n*.35,1.)).xyz;vec2 da=abs(a.xy-.5),db=abs(b.xy-.5);float ea=max(da.x,da.y),eb=max(db.x,db.y),s=1.,r=ign(gl_FragCoord.xy)*6.283;vec2 e=vec2(cos(r),sin(r))*uTexel*vec2(1.,2.)*1.6,f=vec2(-e.y*.5,e.x*2.);
    if(eb<.49&&ea>.40){vec3 q=vec3(b.x*.5+.5,b.y,min(b.z,1.)-.0012);s=mix((tap(q,e)+tap(q,-e)+tap(q,f*.7)+tap(q,-f*.7))*.25,1.,smoothstep(.40,.49,eb));}
    if(ea<.48){vec3 q=vec3(a.x*.5,a.y,min(a.z,1.)-.0006);float t=(tap(q,e)+tap(q,-e)+tap(q,f*.6)+tap(q,-f*.6)+tap(q,vec2(0.)))*.2;s=mix(t,s,smoothstep(.40,.48,ea));}
    return mix(1.,s,uShK);}
  // the car's own lights: a warm low beam ahead, a red glow behind when it brakes
  vec3 beams(vec3 w,vec3 n){vec3 o=vec3(0.);if(uHP.w>.01){vec3 v=w-uHP.xyz;float d=length(v),z=dot(v,uHD.xyz);if(z>.2&&d<130.){float y=dot(v,uUp)/z;vec3 sd=v-uHD.xyz*z-uUp*dot(v,uUp);float x=length(sd)/z,b=exp(-x*x*4.2)*(smoothstep(.03,-.035,y)+.16*smoothstep(.6,.0,abs(y)));o+=vec3(1.,.93,.80)*uHP.w*b*smoothstep(.2,2.2,z)*(.28+.72*max(dot(n,-v/d),0.))*9./(1.+d*d*.0030)*smoothstep(130.,70.,d);}}
    if(uHD.w>.01){vec3 v=w-uHP.xyz+uHD.xyz*4.7;float z=-dot(v,uHD.xyz),d2=dot(v,v);if(z>-.4&&d2<200.)o+=vec3(1.,.04,.02)*uHD.w*smoothstep(-.4,.5,z)*.8/(.5+d2);}return o;}
  vec3 nat(vec3 c,float sat,float k){vec3 l=pow(max(c,0.),vec3(2.2));return max(mix(vec3(dot(l,vec3(.25,.65,.10))),l,sat),0.)*k;}
  vec3 lit(vec3 a,vec3 n,vec3 w,float s,float ao){float nl=max(dot(n,uRL),0.);return a*(uRS*nl*s+mix(uRB,uRA,dot(n,uUp)*.5+.5)*ao+beams(w,n));}
  vec3 tone(vec3 x){x*=.60;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}`
// what shiny things mirror: sky with clouds, the sun, a tree line, the ground
export const SKYL=`vec3 skyl(vec3 r){float e=dot(r,uUp);vec3 k=mix(uFog,mix(uMid,uTop,smoothstep(.22,.85,e)),smoothstep(.0,.28,e));if(e>.03){vec2 q=vec2(dot(r,uAx),dot(r,uAz))/(e+.30);k=mix(k,min(k+.32,vec3(1.)),smoothstep(.46,.70,texture2D(uNz,q*.16).r)*.7);}k=pow(k,vec3(2.2));return k*k*.9+k*.9;}`,ENV='uniform vec3 uMid,uTop,uSunD;uniform float uSunV;'+SKYL

/* ---------- shadows of the sun ---------- */
export function makeShadow({ren,LOW}){
  const S=LOW?1024:2048,rt=new THREE.WebGLRenderTarget(S*2,S,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});rt.texture.name='shadow';const dt=rt.depthTexture=new THREE.DepthTexture(S*2,S,THREE.UnsignedIntType);dt.compareFunction=THREE.LessEqualCompare;dt.minFilter=dt.magFilter=THREE.LinearFilter
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene();sc.matrixWorldAutoUpdate=true;RU.uTexel.value=1/(S*2)
  let drawn=0;const twins=new WeakMap(),deps=new WeakMap(),M4=new THREE.Matrix4(),HALF=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
  // every caster gets a twin that shares its shape and only writes depth
  const dep=m=>{let d=deps.get(m);if(!d)deps.set(m,d=new THREE.ShaderMaterial({uniforms:{...m.uniforms,uNr:{value:m.isNear?1e9:RU.uNr.value}},defines:{...m.defines,SH:1},vertexShader:m.vertexShader,fragmentShader:m.userData.cut||'void main(){gl_FragColor=vec4(1.);}',side:THREE.DoubleSide,colorWrite:false}));return d}
  const twin=o=>{let t=twins.get(o);if(!t){twins.set(o,t=new THREE.Mesh(o.geometry,dep(o.material)));t.matrixAutoUpdate=false}t.frustumCulled=o.frustumCulled;t.geometry=o.geometry;t.material=dep(o.material);t.matrix.copy(o.matrixWorld);t.matrixWorldNeedsUpdate=true;return t}
  const cas=[{r:LOW?34:42,a:26,o:null},{r:LOW?170:230,a:130,o:null}]
  // pos: camera on the planet (doubles), centre: the car, f: ahead, L: to the sun, up. list(i) gives what casts a shadow in picture i
  return{rt,far:cas[1].r,run(i,centre,f,L,up,list){const c=cas[i],r=c.r,z=L,x0=[up[1]*z[2]-up[2]*z[1],up[2]*z[0]-up[0]*z[2],up[0]*z[1]-up[1]*z[0]],l=Math.hypot(...x0)||1,x=x0.map(v=>v/l),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]]
      const p=centre.map((v,k)=>v+f[k]*c.a*(i?1:.75)),d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],tx=2*r/S,sx=Math.round(d(p,x)/tx)*tx-d(p,x),sy=Math.round(d(p,y)/tx)*tx-d(p,y);c.p=p.map((v,k)=>v+x[k]*sx+y[k]*sy);c.x=x;c.y=y;c.z=z;c.d=i?420:160
      cam.left=cam.bottom=-r;cam.right=cam.top=r;cam.near=0;cam.far=c.d*2;cam.updateProjectionMatrix();c.P=cam.projectionMatrix.clone();c.list=list},
    draw(i,cp){const c=cas[i];if(!c.p)return;const q=c.p.map((v,k)=>v-cp[k]+c.z[k]*c.d);cam.projectionMatrix.copy(c.P);cam.projectionMatrixInverse.copy(c.P).invert();cam.matrixAutoUpdate=false;cam.matrix.makeBasis(new THREE.Vector3(...c.x),new THREE.Vector3(...c.y),new THREE.Vector3(...c.z)).setPosition(...q);cam.matrixWorldNeedsUpdate=true;cam.updateMatrixWorld(true)
      sc.children.length=0;for(const o of c.list)sc.children.push(twin(o));rt.viewport.set(i*S,0,S,S);rt.scissor.set(i*S,0,S,S);rt.scissorTest=true;const old=ren.getRenderTarget();ren.setRenderTarget(rt);if(!drawn){drawn=1;rt.scissorTest=false;ren.clear();rt.scissorTest=true;ren.setRenderTarget(rt)}ren.clear();ren.render(sc,cam);ren.setRenderTarget(old);sc.children.length=0},
    // the matrices follow the camera, also for a picture that was drawn some frames ago
    mats(cp){for(let i=0;i<2;i++){const c=cas[i];if(!c.p)continue;const q=c.p.map((v,k)=>v-cp[k]+c.z[k]*c.d);M4.makeBasis(new THREE.Vector3(...c.x),new THREE.Vector3(...c.y),new THREE.Vector3(...c.z)).setPosition(...q).invert();(i?RU.uSB:RU.uSA).value.copy(HALF).multiply(c.P).multiply(M4)}if(drawn)RU.uSM.value=dt}}}

/* ---------- the road surface ---------- */
export const roadMat=({U,FOG,CSH})=>new THREE.ShaderMaterial({uniforms:U,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide,
  vertexShader:`attribute vec4 rd,rj;uniform vec3 uUp;varying vec4 R,J;varying vec3 vP;varying float vD;void main(){R=rd;J=rj;vec4 m=modelViewMatrix*vec4(position+uUp*.035,1.);vP=mat3(modelMatrix)*position+modelMatrix[3].xyz;vD=length(m.xyz);gl_Position=projectionMatrix*m;
    // pulled a little towards the eye, so the ground below never shows through
    vec4 q=projectionMatrix*vec4(m.xyz*(1.-min((.24+vD*.014)/max(vD,1.),.5)),1.);if(q.w>.01)gl_Position.z=q.z/q.w*gl_Position.w;}`,
  fragmentShader:`uniform vec3 uUp;uniform float uWet,uCov,uRain,uT,uRfK,uNite;uniform sampler2D uRf;uniform mat4 uPV;varying vec4 R,J;varying vec3 vP;varying float vD;${FOG}${CSH}${REAL}${ENV}
  float H(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1.,0.)),f.x),mix(H(i+vec2(0.,1.)),H(i+vec2(1.,1.)),f.x),f.y);}
  vec4 T(vec2 p){return texture2D(uNz,p);}
  float ln(float d,float w,float px){return 1.-smoothstep(w-px*.5,w+px*.5+.004,d);}
  void main(){if(uReal<.01)discard;float u=R.x,s=R.y,h=R.z,au=abs(u),rk=J.z,px=max(fwidth(u),.0005),py=max(fwidth(s),.0005);vec2 g=vec2(u,s);float big=T(g*vec2(.031,.0113)).r,mid2=T(g*vec2(.21,.083)+.3).g,near=1.-smoothstep(9.,38.,vD),fine=near>0.?H(floor(g*95.))*.6+N(g*31.)*.4:.5,a=1.,ro=1.;vec3 al,n=uUp;
    if(R.w>4.5){ // an arrow of white paint. J.w: 1 left, 2 straight on, 4 right, 8 turn round
      float k=J.w,w=px*.7+.004,L=mod(k,2.),S=step(2.,mod(k,4.)),Q=step(4.,mod(k,8.)),K=step(7.5,k),y=s,side=max(max(L,Q),K),yb=S>.5?-.35:.75;ro=.3;
      float st=max(abs(u)-.085,max(-2.2-y,y-(S>.5?1.15:yb+.085))),d=st;if(S>.5)d=min(d,max(abs(u)-(2.2-y)*.32,1.1-y));
      if(max(L,K)>.5){d=min(d,max(abs(y-yb)-.085,max(u-.0,-.36-u)));d=min(d,max(abs(y-yb)-(u+.80)*.72,u+.34));}if(Q>.5){d=min(d,max(abs(y-yb)-.085,max(-u,u-.36)));d=min(d,max(abs(y-yb)-(.80-u)*.72,.34-u));}
      a=(1.-smoothstep(-w,w,d))*(.72+.28*smoothstep(.28,.6,T(g*vec2(.9,.5)).r+.12*fine));al=vec3(.62,.61,.57)*(.86+.2*fine);if(a<.01)discard;}
    else if(R.w>1.5){ro=.3;
      if(R.w<2.5){float n=max(3.,floor(h*2./1.05+.5)),q=fract((u+h)/(2.*h)*n),w=fwidth(u/(2.*h)*n);a=mix(smoothstep(.24-w,.24+w,q)*(1.-smoothstep(.76-w,.76+w,q)),.52,smoothstep(.25,.7,w))*(.80+.2*smoothstep(.3,.6,T(g*vec2(.9,.5)).r+.12*fine));al=vec3(.62,.61,.57)*(.86+.2*fine);}
      else{float r=abs(au-.7525),wr=.036,st=1.-smoothstep(wr-px*.5,wr+px*.5+.003,r),nb=1.-smoothstep(.05,.13,r);st*=min(1.,.085/max(px,.001)+.2);
        if(R.w<3.5){al=vec3(.165,.160,.152)*(.75+.35*fine+.3*big);a=1.-smoothstep(1.12,1.18,au);al*=1.-.45*nb;}
        else{float q=fract(s/.62),sl=mix((1.-smoothstep(.20-py,.20+py,abs(q-.5)))*step(au,1.28),.36*step(au,1.28),smoothstep(.12,.35,py));al=vec3(.200,.182,.162)*(.55+.55*fine+.45*mid2);al=mix(al,vec3(.120,.098,.078)*(.8+.4*fine),sl);al*=1.-.3*nb;a=1.-smoothstep(1.45,1.88,au+(mid2-.5)*.35);}
        al=mix(al,vec3(.36,.35,.35),st);ro=.3+.7*st;}}
    else if(R.w<.5){ // the strip beside the asphalt: gravel, dust, trodden grass
      float t=(au-h)/1.5,e=T(g*vec2(.35,.16)).r*.7+mid2*.3;a=(1.-smoothstep(.15,.85,t+(e-.5)*1.1))*.92;al=mix(vec3(.105,.092,.066),vec3(.195,.175,.140),fine*.6+big*.4)*(.8+.4*mid2);ro=.2;}
    else if(rk<.5){float e=T(g*vec2(.4,.12)).r;float tr=1.-smoothstep(.22,.55,abs(au-h*.52)+(e-.5)*.5);al=mix(vec3(.16,.125,.08),vec3(.29,.235,.16),fine*.5+big*.5)*(.85+.3*mid2);a=clamp(max(tr,1.-smoothstep(.1,.9,au/h+e*.5))*.95,0.,1.)*(1.-smoothstep(h*.85,h,au+e*.3));ro=.15;}
    else{float sf=floor(J.w/100.+.001),lanes=J.w-sf*100.,two=step(19.5,lanes),mainr=step(2.5,rk);lanes-=two*20.;
      // asphalt: stones, bleached and dark patches, two polished wheel tracks in each lane
      al=mix(vec3(.118,.115,.112),vec3(.092,.093,.097),mainr)*(.62+.42*fine+.42*big)*(.86+.28*mid2);
      float lw=lanes>.5?2.*h/max(lanes,1.):h,lp=lanes>.5?mod(u+h,lw)-lw*.5:au-h*.5,tr=1.-smoothstep(.12,.42,abs(abs(lp)-.78)+(mid2-.5)*.25);al*=1.-.20*tr;ro=1.-.35*tr;
      al*=1.-.16*(1.-smoothstep(.1,.5,abs(lp)))*mainr;
      // repairs, seams and tar lines
      vec2 pi=vec2(floor(u/1.9),floor(s/11.));float ph=H(pi+floor(h*7.));if(ph>.90){vec2 pf=vec2(fract(u/1.9)*1.9,fract(s/11.)*11.);float L=1.5+ph*18.-16.;float in1=step(.12,pf.x)*step(pf.x,1.78)*step(1.,pf.y)*step(pf.y,1.+3.*L);al*=mix(1.,.70+.2*fine,in1);}
      if(near>0.){float cr=abs(T(g*vec2(.045,.021)+.13).g-.5),c2=abs(T(g*vec2(.11,.12)+.7).r-.52);al*=1.-.42*near*(1.-smoothstep(.0,.0014,cr))*smoothstep(.52,.62,big)*(1.-.45*mainr);al*=1.-.35*near*(1.-smoothstep(.0,.002,c2))*step(.60,mid2)*(1.-mainr);}
      // painted lines, worn where the wheels cross them
      float wear=smoothstep(.20,.42,T(g*vec2(.9,.35)).r+.12*fine),L=0.,edge=h-(rk>5.5?1.0:.42);if(rk>2.5){L=ln(abs(au-edge),.07+.02*step(4.5,rk),px)*J.x*step(3.5,rk);
        if(lanes<.5){float P=rk>3.5?12.:9.,on=rk>3.5?4.:3.,q=mod(s,P);float ds=clamp((min(q,on-q)+py*.5)/py,0.,1.);ds=mix(ds,on/P,smoothstep(1.5,5.,py));L=max(L,ln(au,.065,px)*ds*J.y);}
        else for(float k=1.;k<lanes;k+=1.){float q=mod(s,18.),ds=mix(clamp((min(q,6.-q)+py*.5)/py,0.,1.),.333,smoothstep(2.,7.,py));float mid=two*step(abs(k-lanes*.5),.1);L=max(L,ln(abs(u+h-k*lw),.075,px)*mix(ds,1.,mid)*J.y);}}
      if(sf>.5&&(sf<1.5||sf>2.5)){float sz=sf<1.5?.17:.42;vec2 c=vec2(u/sz,s/(sz*(sf<1.5?.75:1.)));c.x+=.5*mod(floor(c.y),2.);vec2 f=abs(fract(c)-.5);float w=max(fwidth(c.x),fwidth(c.y)),jn=smoothstep(.40,.47,max(f.x,f.y))*(1.-smoothstep(.25,.8,w)),t=mix(.5,H(floor(c)),1.-smoothstep(.4,1.2,w));al=(sf<1.5?vec3(.150,.142,.134):vec3(.300,.280,.250))*(.72+.5*t)*(.8+.4*mid2)*(1.-.55*jn);}
      L*=min(1.,.14/max(px,.001)+.25);al=mix(al,vec3(.62,.61,.57)*(.86+.2*fine),L*mix(.55,1.,wear)*.92);
      a=1.-smoothstep(h-.16,h,au+(T(g*vec2(.8,.31)).g-.5)*.34*step(rk,3.5));}
    if(near>0.){vec2 e=vec2(.012,0.);float k=N(g*42.);n=normalize(n+(uAx*(N((g+e.xy)*42.)-k)+uAz*(N((g+e.yx)*42.)-k))*.32*near*ro);}
    float pud=0.;if(uWet>.02){float w=T(g*vec2(.055,.024)+.4).r*.7+T(g*vec2(.23,.11)).g*.3;pud=uWet*smoothstep(.54,.60,w+.05*uWet)*step(.5,R.w);al*=1.-.52*uWet*(1.-.3*pud);}
    if(uCov>.01){float lp=au-h*.5,tr=R.w>.5?1.-smoothstep(.16,.5,abs(abs(lp)-.78)):0.;float sn=uCov*clamp(.55+mid2*.7-tr*1.05,0.,1.);al=mix(al,vec3(.80,.84,.90),sn);a=max(a,0.);}
    vec3 v=normalize(-vP);float c=uCv.x>.01?csh(vP):1.,sh=shade(vP,uUp)*c;vec3 o=lit(al,n,vP,sh,1.);
    // a low sun lays its light along the road, and rain turns the road into a mirror
    vec3 hv=normalize(v+uRL);float nh=max(dot(n,hv),0.),fr=pow(1.-max(dot(v,uUp),0.),5.),gl=mix(26.,170.,max(uWet*.7,pud));o+=uRS*sh*step(0.,dot(uRL,uUp))*(.035+.75*pow(1.-max(dot(hv,v),0.),5.))*pow(nh,gl)*(gl+8.)*.045*mix(.75,1.6,uWet)*ro;
    vec3 rf=reflect(-v,normalize(mix(n,uUp,max(pud,.75))));rf+=uUp*max(0.,.02-dot(rf,uUp));vec3 sk=skyl(normalize(rf));float K=(.05+.5*fr)*mix(.16,1.,uWet)*mix(1.,1.7,pud);
    if(uRfK>.01){vec3 q=vec3(0.);float w=0.,rp=mix(.034,.008,pud),jt=ign(gl_FragCoord.xy);vec3 r2=normalize(rf+(uAx*(N(g*3.+uT*.3)-.5)+uAz*(N(g*3.7-uT*.2)-.5))*rp);for(int i=0;i<3;i++){vec4 p=uPV*vec4(vP+r2*max(7.,vD*.7)*(i==0?.5:i==1?1.2:2.8)*(.72+.56*jt),1.);vec2 t=p.xy/max(p.w,.001)*.5+.5;float e=step(0.,p.w)*smoothstep(0.,.25,t.x)*smoothstep(1.,.75,t.x)*smoothstep(1.01,.62,t.y)*step(0.,t.y);q+=pow(min(texture2D(uRf,clamp(t,0.,1.)).rgb,vec3(1.)),vec3(2.2))*e;w+=e;}if(w>0.)sk=mix(sk,q/w*1.2,min(w*.4,.9));K=uWet*(.05+.42*fr+pud*(.12+.40*fr))*mix(1.,.72+.56*T(g*vec2(.5,.06)).r,1.-pud);}
    o=mix(o,sk,clamp(K,0.,.9)*(1.-uCov)*step(.5,R.w));
    gl_FragColor=vec4(fog(tone(o),vD),a*uReal);}`})

/* ---------- trees near the car: trunk, branches and leaves with holes, instead of the round cartoon crowns ---------- */
const rnd=s=>()=>{s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0;const t=Math.imul(s^s>>>13,3266489917);return((t^t>>>16)>>>0)/4294967296}
// the outline of the fir branch: how wide it is at its foot (the trunk) and at its tip
let FIR=[0,1,0,1,1],ROUND=[[0,0],[1,0],[1,1],[0,1]],TWIG=FIR,SPRAY=ROUND,TUFT=ROUND
// NT pictures side by side: broad leaves, a spruce branch, and on computers a spruce twig, a twig with leaves and a tuft of pine needles for close up
function leafTex(LOW){const W=512,NT=LOW?2:5,c=document.createElement('canvas');c.width=W*NT;c.height=W;const g=c.getContext('2d'),r=rnd(7);g.lineCap='round'
  // left: a spray of broad leaves. right: a fir branch. Red is brightness, alpha the shape
  const leaf=(x,y,a,l,b)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgb(${b},${b},${b})`;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.30,-l*.36,l*.72,-l*.30,l,0);g.bezierCurveTo(l*.72,l*.30,l*.30,l*.36,0,0);g.fill();g.strokeStyle=`rgba(40,40,40,.35)`;g.lineWidth=1.4;g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()}
  g.strokeStyle='rgb(60,60,60)';for(let i=0;i<9;i++){const a=i/9*6.28+r()*.5;g.lineWidth=4;g.beginPath();g.moveTo(W/2,W/2);g.quadraticCurveTo(W/2+Math.cos(a+.3)*90,W/2+Math.sin(a+.3)*90,W/2+Math.cos(a)*200,W/2+Math.sin(a)*200);g.stroke()}
  for(let i=0;i<330;i++){const a=r()*6.283,d=Math.sqrt(r())*212;leaf(W/2+Math.cos(a)*d,W/2+Math.sin(a)*d,a+(r()-.5)*2.4,24+r()*20,120+r()*135|0)}
  // A spruce branch: a stem, twigs that lean forward, smaller twigs on them, and short needles on everything. The air between the twigs is what makes it a branch and not a board.
  // nl: length of a needle, sp: how close they stand, gap: between twigs, wd: how wide. Lines of the same brightness are drawn together, that is much faster
  const branch=(X,seed,nl,sp,gap,wd,nw)=>{const r=rnd(seed);g.save();g.beginPath();g.rect(X,0,W,W);g.clip()
    for(const low of[1,0]){const ink=Array.from({length:8},()=>new Path2D()),wood=new Path2D(),tw=(x,y,a,L,dp,lift)=>{let n=0,side=r()<.5?-1:1;const turn=-Math.sign(Math.sin(a))*.22*Math.min(1,L/150)/Math.max(L,1);wood.moveTo(x,y);
        for(let q=0;q<L;q+=sp){a+=turn*sp;x+=Math.cos(a)*sp;y+=Math.sin(a)*sp;wood.lineTo(x,y);const end=q/L,l=nl*(1-.45*end*end)*(.75+.5*r());for(const e of[-1,1]){const t=a+e*(.95-.35*end+.35*(r()-.5)),b=Math.max(0,Math.min(7,(lift+end*2.2+(r()-.5)*3.2)|0));ink[b].moveTo(x,y);ink[b].lineTo(x+Math.cos(t)*l,y+Math.sin(t)*l)}
          if(dp&&(n+=sp)>=gap*(dp>1?1:.72)&&q<L*.93){n=low?-gap*(dp>1?1.6:.5):0;side=-side;const u=q/L,M=dp>1?wd*(u<.16?.45+3.4*u:1.02*(1-u)**.72+.06)*(.66+.48*r()):(L-q)*(.34+.22*r())+nl;if(M>nl*1.5)tw(x,y,a+side*(dp>1?.98-.22*u:.70)*(.85+.3*r()),M,dp-1,lift)}}}
      tw(X+2,W/2+(low?r()*16-8:0),0,W-34-(low?30:0),2,low?.6:3.2);g.lineWidth=low?2.4:2;g.strokeStyle=low?'rgb(42,42,42)':'rgb(66,66,66)';g.stroke(wood);g.lineWidth=nw;ink.forEach((p,i)=>{const b=(low?52:78)+i*(low?12:24);g.strokeStyle=`rgb(${b},${b},${b})`;g.stroke(p)})}
    g.restore()}
  branch(W,LOW?5:3,LOW?8:6.5,LOW?3.2:2.3,LOW?30:25,215,LOW?2.3:1.7)
  if(!LOW){branch(W*2,9,11,2.6,37,205,2)
    // pine: long needles in brushes at the ends of short twigs
    {const r=rnd(23),X=W*4+W/2;for(let i=0;i<17;i++){const a=i*2.39996+r()*.3,d=i<5?70+r()*30:128+r()*56,x=X+Math.cos(a)*d,y=W/2+Math.sin(a)*d,lit=i<5?35:0;g.strokeStyle='rgb(58,58,58)';g.lineWidth=3;g.beginPath();g.moveTo(X+Math.cos(a+.5)*26,W/2+Math.sin(a+.5)*26);g.lineTo(x,y);g.stroke();for(let k=0;k<88;k++){const q=r(),t=a+(r()-.5)*(2.9-1.1*q),l=34+24*r(),b=70+lit+r()*150|0,px=x-Math.cos(a)*q*46,py=y-Math.sin(a)*q*46;g.strokeStyle=`rgb(${b},${b},${b})`;g.lineWidth=1.9;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(t)*l,py+Math.sin(t)*l);g.stroke()}}}
    // leaves one by one on bent twigs, with air between them
    const Y=W*3+W/2;for(let i=0;i<7;i++){let a=i/7*6.283+r()*.5,x=Y,y=W/2;const tr=(r()-.5)*.14;for(let k=0;k<11;k++){const x1=x+Math.cos(a)*19,y1=y+Math.sin(a)*19;g.strokeStyle='rgb(62,62,62)';g.lineWidth=4.6-k*.33;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();x=x1;y=y1;a+=tr+(r()-.5)*.16;if(k>1)for(const e of[-1,1])if(r()<.86)leaf(x,y,a+e*(.75+.5*r()),40+r()*20,105+r()*150|0)}leaf(x,y,a,46,200)}}
  const im=g.getImageData(0,0,W*NT,W),al=(t,k)=>k?(x,y)=>im.data[(y*W*NT+x+W*t)*4+3]/255:(x,y)=>im.data[((W-1-y)*W*NT+x+W*t)*4+3]/255,side=t=>fitCard(W,W,(m=>(x,y)=>m(y,x))(mask(W,W,al(t,1),.33,.22))),round=t=>fitRound(W,W,mask(W,W,al(t,0),.33,.22));FIR=side(1);ROUND=round(0);if(!LOW){TWIG=side(2);SPRAY=round(3);TUFT=round(4)}let lv=[{data:im.data,width:W*NT,height:W}],w=W*NT,h=W // smaller copies keep the same share of leaf, or far trees would go bald
  const cov=(d,k)=>{let n=0;for(let i=3;i<d.length;i+=4)if(d[i]*k>110)n++;return n/(d.length/4)},c0=cov(im.data,1);while(w>1||h>1){const nw=Math.max(1,w>>1),nh=Math.max(1,h>>1),s=lv[lv.length-1].data,d=new Uint8ClampedArray(nw*nh*4);for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){let a=0,q=0;for(const[i,j]of[[0,0],[1,0],[0,1],[1,1]]){const o=(Math.min(h-1,y*2+j)*w+Math.min(w-1,x*2+i))*4;a+=s[o+3];q+=s[o]*s[o+3]}const o=(y*nw+x)*4;d[o]=d[o+1]=d[o+2]=a?q/a:150;d[o+3]=a/4}
    lv.push({data:d,width:nw,height:nh});w=nw;h=nh}
  for(let i=1;i<lv.length-3;i++){let a=1,b=5;for(let k=0;k<9;k++){const m=(a+b)/2;cov(lv[i].data,m)<c0?a=m:b=m}const q=(a+b)/2,d=lv[i].data=Uint8ClampedArray.from(lv[i].data);if(i)for(let k=3;k<d.length;k+=4)d[k]=d[k]*q}
  const t=new THREE.DataTexture(new Uint8Array(lv[0].data),W*NT,W);t.mipmaps=lv.map(l=>({data:new Uint8Array(l.data),width:l.width,height:l.height}));t.generateMipmaps=false;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
// height 1, trunk at the origin, like the cartoon trees. part 0 wood, 1 evergreen, 1.25 needles, 2 leaves that follow the seasons
// bp: which branch a corner belongs to. xyz the point on the trunk where the branch turns, w = kind of branch * 256 + its number + how much the trunk may bend (after the point). Number 0: trunk
// On computers (fine) a trunk has roots and bark: q.x = kind of bark * 8 + the way round, 0 to 2. 0 oak, 1 beech, 2 birch, 3 pine, 4 palm, 5 a cut end, 6 spruce.
// rich: the same tree for close up. Same trunk, same branches, same outline, but each card becomes many small ones, so a leaf is as big as a leaf
const LUMPS={oak:[[0,.67,0,.25,.18],[.25,.55,.05,.20,.15],[-.24,.56,-.08,.20,.16],[.05,.50,-.24,.19,.15],[-.06,.49,.24,.19,.15],[.09,.81,.05,.17,.12],[-.14,.76,.11,.15,.11]],
  birch:[[0,.72,0,.13,.17],[.10,.60,.05,.12,.14],[-.10,.57,-.04,.12,.14],[.02,.45,-.11,.10,.11],[-.03,.49,.11,.10,.11],[.02,.89,0,.08,.10]]}
function growTree(kind,seed,LOW,rich=0,form=''){const r=rnd(seed),rd=rnd(seed+991),fine=!LOW,NT=LOW?2:5,bark=form==='birch'?2:form==='beech'||kind===3?1:kind===1?form==='pine'?3:6:kind===2?4:0,P=[],N=[],T=[],K=[],I=[],Q=[],NDL=1.25,BEND=[.10,.03,.30,.05,.12,0][kind]||0
  let cur=[0,0,0,BEND];const fill=()=>{while(Q.length/4<P.length/3)Q.push(...cur)},br=(p,cls=0,id=0)=>{fill();cur=[p.x,p.y,p.z,cls*256+id+BEND]}
  const tube=(a,b,ra,rb,n=6)=>{const d=new THREE.Vector3().subVectors(b,a).normalize(),x=new THREE.Vector3(.3,.1,1).cross(d).normalize(),y=new THREE.Vector3().crossVectors(d,x),o=P.length/3;for(let i=0;i<=n;i++){const t=i/n*6.283,c=Math.cos(t),s=Math.sin(t),q=x.clone().multiplyScalar(c).addScaledVector(y,s);for(const[p,w]of[[a,ra],[b,rb]]){P.push(p.x+q.x*w,p.y+q.y*w,p.z+q.z*w);N.push(q.x,q.y,q.z);T.push(-1,p.y);K.push(0,.45+.55*Math.min(1,1.6-p.y*1.5))}if(i<n){const e=o+i*2;I.push(e,e+1,e+3,e,e+3,e+2)}}}
  // a bent trunk or branch through the points a: [x, y, z, radius]. roots: how far it widens at the foot
  const limb=(a,n,roots=0)=>{const o=P.length/3,m=a.length,A=new THREE.Vector3(),B=new THREE.Vector3(),D=new THREE.Vector3(),X=new THREE.Vector3(.3,.1,1),Y=new THREE.Vector3(),ph=seed%7;for(let j=0;j<m;j++){const p=a[j],u=a[Math.max(0,j-1)],w=a[Math.min(m-1,j+1)];D.set(w[0]-u[0],w[1]-u[1],w[2]-u[2]).normalize();X.addScaledVector(D,-X.dot(D)).normalize();Y.crossVectors(D,X);
      for(let i=0;i<=n;i++){const t=i/n*6.28319,c=Math.cos(t),q=Math.sin(t),f=roots*Math.exp(-Math.max(0,p[1])*34),lob=Math.pow(.5+.5*Math.sin(t*5+ph+Math.sin(t*2+ph)*.9),1.6),rr=p[3]*(1+f*(.35+1.15*lob)+(roots?.05*Math.sin(t*3+p[1]*9+ph):0));A.copy(X).multiplyScalar(c).addScaledVector(Y,q);P.push(p[0]+A.x*rr,p[1]+A.y*rr,p[2]+A.z*rr);B.copy(A);if(f>.02)B.y+=f*.7;B.normalize();N.push(B.x,B.y,B.z);T.push(bark*8+i/n*2,p[1]);K.push(0,Math.min(1,.45+.55*Math.min(1,1.6-p[1]*1.5))*(roots?.55+.45*Math.min(1,Math.max(0,p[1])*30):1));if(i<n&&j<m-1){const e=o+j*(n+1)+i,g=e+n+1;I.push(e,g,g+1,e,g+1,e+1)}}}}
  const bend=(a,b,ra,rb,k,wob=0)=>Array.from({length:k+1},(_,i)=>{const t=i/k,e=Math.sin(t*Math.PI)*wob;return[a.x+(b.x-a.x)*t+e*(rd()-.5),a.y+(b.y-a.y)*t+e*(rd()-.3),a.z+(b.z-a.z)*t+e*(rd()-.5),ra+(rb-ra)*t]})
  const card=(c,x,y,w,h,nr,ao,half,part)=>{const o=P.length/3;const F=half===2?TWIG:FIR,q=half===1||half===2?[[0,F[0]],[F[4],F[2]],[F[4],F[3]],[0,F[1]]]:half===4?TUFT:half?SPRAY:ROUND;for(const[a,b]of q){const i=a*2-1,j=b*2-1;P.push(c.x+x.x*i*w+y.x*j*h,c.y+x.y*i*w+y.y*j*h,c.z+x.z*i*w+y.z*j*h);N.push(nr.x,nr.y,nr.z);T.push((half+a)/NT,b);K.push(part,ao)}for(let i=2;i<q.length;i++)I.push(o,o+i-1,o+i)}
  const v=(x,y,z)=>new THREE.Vector3(x,y,z)
  // the cut end of a trunk: rings. bark 5, q.x - 40 runs from the middle (0) to the edge (2)
  const disc=(c,d,ra,n)=>{const x=new THREE.Vector3(.2,1,.1).cross(d).normalize(),y=new THREE.Vector3().crossVectors(d,x),o=P.length/3;P.push(c.x,c.y,c.z);N.push(d.x,d.y,d.z);T.push(40,0);K.push(0,1);for(let i=0;i<=n;i++){const t=i/n*6.28319;P.push(c.x+(x.x*Math.cos(t)+y.x*Math.sin(t))*ra,c.y+(x.y*Math.cos(t)+y.y*Math.sin(t))*ra,c.z+(x.z*Math.cos(t)+y.z*Math.sin(t))*ra);N.push(d.x,d.y,d.z);T.push(42,0);K.push(0,.9);if(i)I.push(o,o+i,o+i+1)}}
  if(kind===8){const y=.030,a=[[-.5,y,0,.050],[-.2,y+.004,.012,.046],[.15,y,.004,.042],[.5,y-.002,-.012,.036]];limb(a,12);disc(v(-.5,y,0),v(-1,0,-.04).normalize(),.050,12);disc(v(.5,y-.002,-.012),v(1,0,-.05).normalize(),.036,12);for(const[x,z,l]of[[-.12,1,.10],[.18,-1,.13],[.33,.6,.08]])limb([[x,y+.02,z*.02,.010],[x+.03,y+.05+l*.3,z*(.03+l*.5),.008],[x+.05,y+.07+l*.5,z*(.04+l),.003]],6)}
  else if(kind===9){limb([[0,-.06,0,.26],[0,0,0,.25],[0,.07,0,.225],[0,.20,0,.205],[.01,.42,0,.20]],16,.35);disc(v(.01,.42,0),v(.05,1,.03).normalize(),.20,16)}
  else if(kind===1){if(fine)limb([[0,-.02,0,.021],[0,.0,0,.0205],[0,.02,0,.0195],[0,.05,0,.0185],[.002,.25,0,.0155],[-.001,.55,.002,.0105],[0,.95,0,.002]],rich?14:8,.9);else tube(v(0,0,0),v(0,.95,0),.019,.002);let id=0;const YU=v(0,1,0)
    // a branch of needles that bends down under its weight, its two sides hanging like a roof: it has a body from every side, where a flat card is a board. 4 triangles per piece of length
    const frond=(c,x,L,wd,sag,fold,n,tile,a0,a1,lean=0)=>{const F=tile===2?TWIG:FIR,sd=new THREE.Vector3().crossVectors(x,YU).normalize(),o=P.length/3;if(lean)sd.applyAxisAngle(x,lean);const dn=new THREE.Vector3().crossVectors(sd,x).multiplyScalar(-1).normalize();if(dn.y>0)dn.negate()
      for(let k=0;k<=n;k++){const q=k/n,u=q*F[4];for(const e of[-1,0,1]){const t=e?e<0?F[0]+(F[2]-F[0])*q:F[1]+(F[3]-F[1])*q:.5,w=(t*2-1)*wd,h=Math.abs(w)*fold,p=c.clone().addScaledVector(x,u*L).addScaledVector(sd,w).addScaledVector(dn,h);p.y-=sag*u*u*L;const m=dn.clone().multiplyScalar(-.9).addScaledVector(sd,e*.55).addScaledVector(x,.25+.35*q).normalize();P.push(p.x,p.y,p.z);N.push(m.x,m.y,m.z);T.push((tile+u)/NT,t);K.push(NDL,Math.min(1,(a0+(a1-a0)*q)*(e?.9:1)))}
        if(k)for(const e of[0,1]){const a=o+k*3-3+e;I.push(a,a+3,a+4,a,a+4,a+1)}}}
    if(form==='pine'){ // a bare trunk and a loose, uneven crown: crooked branches that carry clouds of long needles
      const m=24;for(let i=0;i<m;i++){const h=(i+.5)/m,y=.50+.43*h+.03*(r()-.5),a=i*2.39996+r()*.7,R=(.19*Math.sin(.55+2.35*h)+.01)*(.70+.55*r()),up=-.05+.75*h+.25*r(),o=v(Math.cos(a),up,Math.sin(a)).normalize(),a0=v(0,y,0),e=a0.clone().addScaledVector(o,R);br(a0,2,++id);const B=bend(a0,e,.0062*(1.15-.6*h),.0016,4,.045);limb(rich?B:[B[0],B[2],B[4]],rich?6:3)
        for(let g=0;g<(rich?9:3);g++){const q=rich?.34+.66*g/8:.50+.50*g/2,b=B[Math.min(4,Math.round(q*4))],sp=(rich?.036:.030)*(g===(rich?8:2)?.25:1),c=v(b[0]+(rd()-.5)*2*sp-o.z*(g%2?1:-1)*sp,b[1]+.008+rd()*sp*.7,b[2]+(rd()-.5)*2*sp+o.x*(g%2?1:-1)*sp),z=(rich?.036:.060)*(.8+.45*rd());for(let k=0;k<(rich?3:2);k++){const f=v(rd()-.5,(k?.25:1.1)*(rd()+.3),rd()-.5).normalize(),x=v(.2,.3,1).cross(f).normalize(),w=new THREE.Vector3().crossVectors(f,x),n=v(o.x*.55+f.x*.3,.8,o.z*.55+f.z*.3).normalize();card(c,x,w.multiplyScalar(k?.72:1),z,z,n,.50+.30*q+.2*h*rd(),4,NDL)}}}}
    else{ // spruce: rings of branches, long ones with shorter ones in between, high up they rise, low down they hang
      const tiers=LOW?10:14;for(let t=0;t<tiers;t++){const h=t/tiers,R=(.205*(1-h)**.80+.028),m=LOW?h<.7?5:4:h<.75?6:5;for(let i=0;i<m;i++){const short=!LOW&&i%3===2,y=.135+.83*(h**.93+(r()-.35)*.75/tiers),a=i/m*6.283+t*2.1+r()*.5,up=-.24+.60*h+.14*(r()-.5),L=R*(.82+.36*r())*(short?.62:1),x=v(Math.cos(a),up,Math.sin(a)).normalize(),a0=v(0,y,0),ao=.64+.28*h,sag=.20-.16*h;br(a0,2,++id)
          if(!rich||short){frond(a0,x,L*1.1,L*(LOW?.50:.44),sag,.55+.3*r(),!short&&L>.09?2:1,1,ao*.56,Math.min(1,ao*1.25),(r()-.5)*.5);continue}
          // close up: a thin branch with twigs to both sides that hang, and one that goes on at the tip
          const at=q=>{const p=a0.clone().addScaledVector(x,q*L);p.y-=sag*q*q*L;return p},sd=v(-x.z,0,x.x).normalize(),k=L>.13?8:L>.07?6:4;limb([0,.35,.65,.9].map(q=>{const p=at(q);return[p.x,p.y-.004*q,p.z,.0030*(1.08-q)*(.5+2.4*L)]}),3)
          for(let g=0;g<k;g++){const q=.16+.76*(g+.5*rd())/k,s=g%2?1:-1,l=L*(.56*(1-q)**.7+.13)*(.8+.4*rd()),tw=s*(.95-.25*q+.3*(rd()-.5)),d=x.clone().multiplyScalar(Math.cos(tw)).addScaledVector(sd,Math.sin(tw));d.y-=.22+.34*rd()*(1-h);d.normalize();frond(at(q),d,l,l*.46,.22,.45+.4*rd(),1,2,ao*(.45+.35*q),Math.min(1,ao*(.95+.35*q)),(rd()-.5)*.8)}
          frond(at(.52),x.clone().setY(x.y-sag*1.35).normalize(),L*.54,L*.21,.10,.5,1,2,ao*.8,Math.min(1,ao*1.3))}}
      // dead twigs low on the trunk, the light does not reach them
      if(rich)for(let i=0;i<9;i++){const a=i*2.4+r(),y=.035+.012*i,l=.03+.04*r();limb([[0,y,0,.0016],[Math.cos(a)*l,y-.004,Math.sin(a)*l,.0011],[Math.cos(a+.2)*l*1.6,y-.016,Math.sin(a+.2)*l*1.6,.0004]],3)}
      br(v(0,0,0));for(const a of[0,2.09,4.19])frond(v(0,.925,0),v(Math.cos(a)*.16,1,Math.sin(a)*.16).normalize(),.075,.018,0,.7,1,LOW?1:2,.8,1)}}
  else if(kind===2){let a=v(0,0,0);for(let i=1;i<=5;i++){const b=v(.05*Math.sin(i*.5),i*.186,.03*Math.sin(i*.8));if(!fine)tube(a,b,.030-.003*i,.027-.003*i,7);a=b}if(fine)limb(Array.from({length:12},(_,j)=>{const i=j<2?j*.06-.06:(j-1)*.5;return[.05*Math.sin(Math.max(0,i)*.5),i*.186,.03*Math.sin(Math.max(0,i)*.8),.024-.0022*i]}),rich?12:8,.5)
    for(let i=0;i<17;i++){const t=i*2.39996,o=v(Math.cos(t),0,Math.sin(t)),s=v(-o.z,0,o.x),up=.55-1.0*(i/17),L=.36+.06*r();let p=a.clone(),d=up;br(a,3,i+1);for(let k=0;k<3;k++){const x=v(o.x*Math.cos(d),Math.sin(d),o.z*Math.cos(d)),q=p.clone().addScaledVector(x,L/3),c=p.clone().add(q).multiplyScalar(.5),n0=P.length/3,w=.085*(k<2?1:.8);for(let[e,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const h=e<0?p:q,sd=j>0?1:0,u=Math.min(1,(k+(e+1)/2)/3/FIR[4]);j=(FIR[sd]+(FIR[sd+2]-FIR[sd])*u)*2-1;P.push(h.x+s.x*j*w,h.y-Math.abs(j)*.012,h.z+s.z*j*w);N.push(-x.y*o.x*.6,.8,-x.y*o.z*.6);T.push((1+(k+(e+1)/2)/3)/NT,(j+1)/2);K.push(1,.62+.38*(1-i/17))}I.push(n0,n0+1,n0+2,n0,n0+2,n0+3);p=q;d-=.55}}}
  else{const bush=kind===5,pop=kind===3,aca=kind===4,lumps=LUMPS[form]?LUMPS[form].map(l=>l.map((q,i)=>q*(i>2?.92+.2*r():1)+(i<3?(r()-.5)*.04:0))):aca?[[0,.78,0,.34,.085],[.22,.71,.10,.22,.07],[-.20,.72,-.12,.22,.07],[.04,.70,-.24,.18,.06]]:bush?[[0,.34,0,.40,.32],[.26,.26,.1,.28,.24],[-.24,.24,-.12,.28,.24]]:pop?[[0,.30,0,.10,.16],[0,.48,0,.13,.20],[0,.68,0,.115,.19],[0,.86,0,.07,.13]]:[[0,.70,0,.22,.22],[.17,.56,.07,.19,.17],[-.17,.55,-.05,.18,.17],[.03,.52,-.18,.17,.16],[-.05,.54,.17,.17,.16],[.05,.83,.02,.14,.13]].map(l=>l.map((q,i)=>q*(i===3||i===4?.9+.25*r():1)+(i<3?(r()-.5)*.05:0)))
    const piv=lumps.map(()=>v(0,bush?0:.5,0));if(!bush){const top=v((r()-.5)*.05,pop?.8:.60,(r()-.5)*.05),mid=v((r()-.5)*.03,.30,(r()-.5)*.03);if(fine){const w=form==='birch'?.0125:form==='oak'?.030:pop?.019:.023,n=rich?16:9;limb([[0,-.02,0,w],[0,0,0,w*.98],[mid.x*.06,.018,mid.z*.06,w*.93],[mid.x*.15,.045,mid.z*.15,w*.88],[mid.x*.5,.15,mid.z*.5,w*.80],[mid.x,.30,mid.z,w*.70],[(mid.x+top.x)/2+.006,(.3+top.y)/2,(mid.z+top.z)/2,w*.48],[top.x,top.y,top.z,w*.20],[top.x*1.1,top.y+.12,top.z*1.1,w*.05]],n,form==='birch'?.5:1)}
      else{tube(v(0,-.01,0),mid,.022*(pop?1:1.55),pop?.018:.024,5);tube(mid,top,pop?.018:.024,.006,5)}if(!pop)for(const l of lumps.slice(1)){const s=v(0,.26+.16*r(),0).lerp(top,.15),li=lumps.indexOf(l);piv[li]=s;br(s,li===5?4:1,li+1);const e=v(l[0]*.85,l[1],l[2]*.85);if(fine){limb(bend(s,e,form==='birch'?.005:.0105,.0035,rich?5:3,.035),rich?8:5)}else tube(s,e,.012,.003,4)}}
    const total=bush?26:pop?(LOW?40:64):(LOW?84:150),mid=v(0,bush?.2:pop?.5:.6,0),S=lumps.reduce((a,l)=>a+l[3]*l[4],0);for(const l of lumps){const n=Math.round(total*l[3]*l[4]/S),li=lumps.indexOf(l);if(pop)piv[li].y=l[1];br(piv[li],pop||bush||!li||li===5?4:1,li+1);for(let i=0;i<n;i++){const z=1-2*(i+.5)/n,a=i*2.39996+r(),q=Math.sqrt(1-z*z),d=v(q*Math.cos(a),z,q*Math.sin(a)),k=.62+.40*r(),c=v(l[0]+d.x*l[3]*k,Math.max(.05,l[1]+d.y*l[4]*k),l[2]+d.z*l[3]*k),nr=c.clone().sub(mid).normalize().lerp(d,.45).normalize(),f=d.clone().add(v(r()-.5,r()-.5,r()-.5).multiplyScalar(1.3)).normalize(),x=v(.2,1,.3).cross(f).normalize(),y=new THREE.Vector3().crossVectors(f,x),w=(bush?.13:pop?.078:.100)*(.8+.5*r())
        const ao=Math.min(1,.36+.42*k*Math.max(.2,(c.y-(bush?.05:pop?.15:.38))*2.1)+.32*Math.max(0,nr.y));if(!rich){card(c,x,y,w,w,nr,ao,0,kind===3||aca?1:2);continue}
        if(i%(bush?2:3)===0){const s=bush?v(l[0]*.3+(rd()-.5)*.1,0,l[2]*.3+(rd()-.5)*.1):pop?v(0,c.y-.05,0):v(l[0]*.8,l[1]-.03,l[2]*.8);limb(bend(s,c,bush?.006:.0036,.0009,3,.03),4)}
        for(let g=0;g<5;g++){const q=f.clone().add(v(rd()-.5,rd()-.5,rd()-.5).multiplyScalar(1.7)).normalize(),x1=v(.2,1,.3).cross(q).normalize(),y1=new THREE.Vector3().crossVectors(q,x1),t=g*2.4+rd(),e=w*(g?.62:.1),p=c.clone().addScaledVector(x,Math.cos(t)*e).addScaledVector(y,Math.sin(t)*e).addScaledVector(f,(rd()-.5)*w*.9),z=w*(.46+.18*rd());p.y=Math.max(.02,p.y);card(p,x1,y1,z,z,nr,Math.min(1,ao*(.82+.36*rd())),3,kind===3||aca?1:2)}}}}
  fill();const g=new THREE.BufferGeometry();g.setAttribute('bp',new THREE.Float32BufferAttribute(Q,4));g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setAttribute('pk',new THREE.Float32BufferAttribute(K,2));g.setIndex(I);return g}
// the shapes: kind, seed, form. On computers four more, and behind them the close-up twin of each, then a fallen trunk and a stump
const PLAN=LOW=>{const F=[[0,11],[1,5],[2,3],[3,21],[4,9],[5,31],null,[0,77,LOW?'':'beech']];if(LOW)return F.map(f=>f&&[...f.slice(0,2),0,f[2]||'']);const M=[[0,41,'oak'],[0,58,'birch'],[1,15,'pine'],[5,64]],all=[...F,...M];return[...all.map(f=>f&&[f[0],f[1],0,f[2]||'']),...all.filter(f=>f).map(f=>[f[0],f[1],1,f[2]||'']),[8,3,1,''],[9,5,1,'']]}
// needles are duller and browner than leaves, and let little sun through
const NEEDLE='vec3(.98,.90,.80)'
let GROWN=null,LEAF=null
// one picture or shape per call, so the game does not stop for it. all: the rest at once. Gives the shapes when they are ready
export function growForms(LOW,all){const p=PLAN(LOW);do{if(!LEAF){LEAF=leafTex(LOW);GROWN=[]}else if(GROWN.length<p.length){const f=p[GROWN.length];GROWN.push(f&&growTree(f[0],f[1],LOW,f[2],f[3]))}}while(all&&GROWN.length<p.length);return GROWN.length<p.length?null:GROWN}
export function makeNearTrees({U,FOG,CSH,LOW,TREES}){
  const map=(growForms(LOW,1),{value:LEAF}),own={E:N3(),Y:N3(),Nn:N3(),map},cap=LOW?190:1200,VS=`attribute vec4 ip,ic,bp;attribute vec2 pk;uniform vec3 E,Y,Nn,uSea;uniform float uT,uWind,uCov;varying vec3 vN,vC,vP;varying vec2 q,sz;varying float vD,pt,ao,vF;${NEARK}
    // No two trees alike from a handful of models: a tree's own numbers (they come from its place on the map) turn, lower, stretch or take away each branch and bend the trunk.
    // Whole numbers only, so every graphics chip gives the same tree. The shadow runs the same lines
    uint mixu(uint x){x^=x>>16;x*=0x45d9f3bu;x^=x>>16;x*=0x45d9f3bu;x^=x>>16;return x;}float rr(uint s){return float(mixu(s)>>8)/16777216.;}
    vec3 grow1(vec3 q,uint sd){float w=floor(bp.w),bend=bp.w-w,k=floor(w/256.),id=w-k*256.;
      if(k>.5){uint s=mixu(sd+uint(id)*7919u);vec4 h=vec4(rr(s),rr(s+1u),rr(s+2u),rr(s+3u));vec3 d=q-bp.xyz;
        // per kind of branch: turn, lowest droop, most droop, shortest, longest, share that is missing
        float t=k<1.5?1.1:k<2.5?.5:k<3.5?.36:2.6,d0=k<1.5?-.22:k<2.5?-.12:k<3.5?-.15:-.04,d1=k<1.5?.30:k<2.5?.26:k<3.5?.42:.04,l0=k<1.5?.74:k<2.5?.66:k<3.5?.82:.86,l1=k<1.5?1.24:k<2.5?1.18:k<3.5?1.10:1.14,no=k<1.5?.20:k<2.5?.10:k<3.5?.12:0.;
        float y=(h.x-.5)*t,sy=sin(y),cy=cos(y);d*=mix(l0,l1,h.z)*step(no,h.w);d.xz=vec2(d.x*cy-d.z*sy,d.x*sy+d.z*cy);d.y-=mix(d0,d1,h.y)*length(d.xz);q=bp.xyz+d;}
      float b=rr(sd+77u)*6.283,m=bend*(.25+.75*rr(sd+78u))*q.y*q.y;q.xz+=vec2(cos(b),sin(b))*m;return q;}
    void main(){float a=ic.a*6.28,s=sin(a),c=cos(a);uvec4 iu=uvec4(ic*255.+.5);vec3 p=grow1(position,iu.x|iu.y<<8|iu.z<<16|iu.w<<24)*ip.w;p.xz*=.72+.28*ic.a;vec3 r=modelMatrix[3].xyz+ip.xyz;
      #ifndef SH
      vF=farK(r);if(vF>.999){gl_Position=vec4(2.,2.,2.,1.);return;}
      #endif
      p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);if(p.z*Y.y>0.)p.z*=1.12; /* the side to the sun grows a little more */float k=position.y*position.y,fl=pk.x>.5?1.:0.;p.x+=(sin(uT*1.1+ic.a*40.)*.016*k*ip.w+fl*sin(uT*3.7+position.x*31.+position.y*17.+ic.a*20.)*.022)*uWind;p.z+=fl*cos(uT*3.1+position.z*27.+ic.a*9.)*.018*uWind;
    vec3 n=vec3(normal.x*c-normal.z*s,normal.y,normal.x*s+normal.z*c);vN=E*n.x+Y*n.y-Nn*n.z;q=uv;sz=vec2(ip.w,ic.a);pt=pk.x;ao=pk.y;vC=ic.rgb;
    #ifdef FINE
    if(pt>.5){float e=fract(ao*191.7+ic.a*3.);vC*=mix(vec3(.84,.90,.80),vec3(1.14,1.08,1.04),e);}
    #endif
    
    if(pt>1.1&&pt<1.4)vC*=${NEEDLE};
    if(pt>1.5){float h=fract(ic.a*7.31+ic.g*3.7),g=fract(ic.a*23.7);vec3 au=h<.34?vec3(.93,.66,.12):h<.64?vec3(.86,.40,.09):h<.84?vec3(.70,.20,.10):vec3(.62,.62,.22),bl=h<.5?vec3(1.,.76,.86):vec3(1.,.95,.96);vC=mix(vC,au,uSea.x*(.80+.20*g));vC=mix(vC,bl,uSea.y*step(g,.42)*.9);vC=mix(vC,mix(mix(vec3(.44,.36,.27),vec3(.56,.44,.28),g),vec3(.84,.90,.97),uCov*.6),uSea.z*.82);}
    vec4 w=modelMatrix*vec4(ip.xyz+E*p.x+Y*p.y-Nn*p.z,1.);vP=w.xyz;vec4 m=viewMatrix*w;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`
  const mt=new THREE.ShaderMaterial({side:THREE.DoubleSide,defines:LOW?{}:{FINE:1},uniforms:{...U,...own},vertexShader:VS,
    fragmentShader:`uniform vec3 uUp;uniform float uCov,uNite;uniform sampler2D map;varying vec3 vN,vC,vP;varying vec2 q,sz;varying float vD,pt,ao,vF;${FOG}${CSH}${REAL}
    #ifdef FINE
    // bark: xyz colour, w how high the ridges stand. u goes round the trunk (0 to 2), y is metres from the ground
    vec4 barkC(float ty,float u,float y){vec2 o=vec2(sz.y*.37,sz.y*.71);vec3 a=texture2D(uNz,vec2(u,y*.13)+o).rgb,b=texture2D(uNz,vec2(u*3.,y*.55)+o.yx).rgb;float f=texture2D(uNz,vec2(u*7.,y*1.37+a.g*.6)+o).g*.6+texture2D(uNz,vec2(u*17.,y*3.1+a.r)).b*.4;
      if(ty<.5){float c1=abs(texture2D(uNz,vec2(u*4.,y*.34)+o).r-.5),c2=abs(texture2D(uNz,vec2(u*6.,y*.60)+o.yx).g-.5),k=smoothstep(.0,.13,min(c1,c2*1.3)+f*.05-.02);return vec4(mix(vec3(.030,.023,.018),mix(vec3(.105,.080,.060),vec3(.165,.140,.112),a.b*.6+f*.5),k),k);}
      if(ty<1.5){float k=.80+.10*f-.45*smoothstep(.60,.70,b.g)*smoothstep(.5,.6,a.b);return vec4(mix(vec3(.150,.138,.115),vec3(.285,.265,.225),smoothstep(.25,.75,a.r*.75+f*.25))*(.55+.45*k/.9),k);}
      if(ty<2.5){float d=smoothstep(.60,.66,texture2D(uNz,vec2(u*1.,y*3.1)+o).r)*smoothstep(.42,.6,b.b),l=smoothstep(1.6,.2,y)*smoothstep(.40,.62,a.g+.2);return vec4(mix(vec3(.66,.64,.59)*(.82+.3*f),vec3(.055,.048,.042),max(d,l)),1.-.6*max(d,l));}
      if(ty>5.5){float c=abs(b.r-.5)*6.,k=smoothstep(.05,.5,c+f*.35);return vec4(mix(vec3(.034,.024,.016),mix(vec3(.100,.072,.046),vec3(.165,.128,.090),a.b*.5+f*.5),k),k);}
      if(ty>4.5){float w=.5+.5*sin(u*46.+a.r*9.);return vec4(mix(vec3(.30,.20,.11),vec3(.48,.36,.22),w*.6+f*.4)*(u>1.86?.25:1.)*(.75+.35*a.b),.5+.2*w);}
      if(ty<3.5){float c=min(abs(b.r-.5),abs(b.b-.5))*7.,k=smoothstep(.05,.45,c+f*.25);return vec4(mix(vec3(.06,.035,.025),mix(vec3(.21,.135,.09),vec3(.36,.19,.10),smoothstep(3.,11.,y+a.r*4.)),k),k);}
      float g=fract(y*5.+a.r*1.2);return vec4(mix(vec3(.10,.08,.06),vec3(.27,.235,.19),smoothstep(.0,.25,g))*(.7+.5*f),smoothstep(0.,.3,g));}
    #endif
    void main(){if(vF>.001&&ign(gl_FragCoord.xy)<vF)discard;float b=1.;vec3 al;vec3 n=normalize(vN),v=normalize(vP);float tr=0.;if(pt>.5){vec4 t=texture2D(map,q,pt>1.1&&pt<1.4?-.6:0.);if(t.a<(pt>1.1&&pt<1.4?mix(.43,.24,smoothstep(20.,90.,vD)):.43)||vD<2.2)discard;b=t.r;al=nat(vC,.70,.52)*(.30+1.0*b*b);tr=pt>1.1&&pt<1.4?.45:1.;}else{if(dot(n,v)>0.)n=-n;
      #ifdef FINE
      float ty=floor(q.x/8.+.001),y=q.y*sz.x;vec4 k=barkC(ty,q.x-ty*8.,y);al=k.rgb*(.80+.4*fract(sz.y*17.3));
      // moss: at the foot and on the shady side
      if(abs(ty-5.)>.5){float m=texture2D(uNz,vec2(q.x*1.5,y*.35)+sz.y).g,g=smoothstep(.50,.70,m*.8+.42*exp(-max(y,0.)*1.1)-.18*dot(n,uRL)*step(0.,uRL.y*uUp.y+1.)-.06)*(1.-smoothstep(1.2,4.5,y));al=mix(al,vec3(.055,.085,.022)*(.6+.9*m),g*.85);}
      // the ridges catch the light
      float nr=1.-smoothstep(14.,45.,vD);if(nr>.01){vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dFdx(k.w)*r1+dFdy(k.w)*r2);n=normalize(max(abs(dt),1e-7)*n-gd*.030*nr);}
      #else
      float s=texture2D(uNz,vec2(atan(vN.x,vN.z)*.9,q.y*1.7)).r;al=vec3(.115,.088,.066)*(.5+1.*s);
      #endif
      }
      if(uCov>.01)al=mix(al,vec3(.80,.84,.90),uCov*(pt>.5?.72*smoothstep(.05,.6,dot(n,uUp)+(b-.5)*.5):.25));
      float c=uCv.x>.01?csh(vP):1.,sh=shade(vP,uRL*2.+n)*c,nl=dot(n,uRL);vec3 L=uRS*sh*mix(max(nl,0.),clamp(nl*.62+.38,0.,1.),tr);
      // leaves let the sun through: against the light the crown glows
      L+=tr*uRS*sh*vec3(1.05,1.10,.42)*pow(max(dot(v,uRL),0.),3.)*.75*b;vec3 o=al*(L+mix(uRB,uRA,dot(n,uUp)*.5+.5)*ao*${LOW?'1.15':'(1.15+.35*tr)'}+beams(vP,-v)*.55);gl_FragColor=vec4(fog(tone(o),vD),1.);}`})
  mt.userData.cut=`uniform sampler2D map;varying vec2 q;varying float pt;void main(){if(pt>.5&&texture2D(map,q).a<.43)discard;gl_FragColor=vec4(1.);}`;mt.isNear=1
  const root=new THREE.Group(),forms=growForms(LOW,1)
  const TWIN=[12,13,14,15,16,17,6,18,19,20,21,22],SHAPE=(k,a,cool)=>k===0?LOW?a&1?7:0:(cool?[0,7,8,0,7,9,8,7]:[0,8,8,0,8,0,8,0])[a*5>>3&7]:k===1&&!LOW?(a*7&7)<2?10:1:k===5&&!LOW?a&2?11:5:k
  const kinds=forms.map((f,k)=>{let b=f;if(!b){const s=TREES[k];b=new THREE.BufferGeometry();const n=s.attributes.position.count,uv=new Float32Array(n*2),pk=new Float32Array(n*2);for(let i=0;i<n;i++){uv[i*2]=(.5+.2*Math.sin(i*7))/(LOW?2:5);uv[i*2+1]=.5+.1*Math.cos(i*5);pk[i*2]=s.attributes.part.array[i]>.5?1:0;pk[i*2+1]=.8}b.setAttribute('position',s.attributes.position);b.setAttribute('normal',s.attributes.normal);b.setAttribute('uv',new THREE.BufferAttribute(uv,2));b.setAttribute('pk',new THREE.BufferAttribute(pk,2));b.setAttribute('bp',new THREE.BufferAttribute(new Float32Array(n*4),4));b.setIndex(s.index)}
    const g=new THREE.InstancedBufferGeometry();g.index=b.index;for(const a of['position','normal','uv','pk','bp'])g.setAttribute(a,b.attributes[a]);const ip=new THREE.InstancedBufferAttribute(new Float32Array(cap*8),4).setUsage(THREE.DynamicDrawUsage),ic=new THREE.InstancedBufferAttribute(new Uint8Array(cap*8),4,true).setUsage(THREE.DynamicDrawUsage);g.setAttribute('ip',ip);g.setAttribute('ic',ic);g.instanceCount=0;const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.so=1;m.sk=20;root.add(m);return{g,ip,ic,m,n:0}})
  const RICH2=46*46
  let anchor=[0,0,0],was=[0,0,0],set=[],t0=-1e9;const show=()=>{for(const k of kinds)k.m.visible=k.g.instanceCount>0}
  // the circle changes from here on. fade off: at once, after a jump to another place
  const turn=(at,r,now,fade)=>{was=fade?anchor:at;RU.uNo.value=fade?RU.uNr.value:r;anchor=at;RU.uNr.value=r;t0=fade?now:-1e9;RU.uNk.value=fade?0:1}
  return{map,root,cap,rich:LOW?0:1,cool:1,meshes:kinds.map(k=>k.m),max:LOW?80:140,
    // list: [distance squared, kind, x, y, z, size, r, g, b, a] measured from the anchor
    fill(list,at,B,now){own.E.value.set(...B.e);own.Y.value.set(...B.u);own.Nn.value.set(...B.n);list.sort((a,b)=>a[0]-b[0]);const M=this.max,n=Math.min(list.length,cap),r=Math.min(M,list.length>cap?Math.sqrt(list[cap][0]):M),mv=[anchor[0]-at[0],anchor[1]-at[1],anchor[2]-at[2]],fade=Math.hypot(...mv)<M||!RU.uNr.value;for(const k of kinds)k.g.instanceCount=0
      const put=t=>{const s=SHAPE(t[1],t[9],this.cool),k=kinds[this.rich&&t[0]<RICH2&&s<12?TWIN[s]:s],j=k.g.instanceCount++;k.ip.array.set([t[2],t[3],t[4],t[5]],j*4);k.ic.array.set([t[6],t[7],t[8],t[9]],j*4)},now1=[]
      for(let i=0;i<n;i++){const t=list[i];if(t[0]>=r*r)break;put(t);now1.push(t)}for(const k of kinds)k.n=k.g.instanceCount
      // the ones that have just left the circle stay behind the others in the list until they have melted into their cards
      if(fade)for(const t of set){const x=t[2]+mv[0],y=t[3]+mv[1],z=t[4]+mv[2];if(x*x+y*y+z*z>=r*r)put([1e9,t[1],x,y,z,...t.slice(5)])}
      set=now1;turn(at,r,now,fade);for(const k of kinds){const c=k.g.instanceCount*4;if(c)for(const a of[k.ip,k.ic]){a.clearUpdateRanges();a.addUpdateRange(0,c);a.needsUpdate=true}}show()},
    // every tree goes back to its card: slowly when you climb or speed up, at once when the look changes
    leave(now){if(RU.uNr.value>0&&!this.fading){for(const k of kinds)k.n=0;set=[];turn(anchor,0,now,true)}},off(){RU.uNr.value=RU.uNo.value=0;RU.uNk.value=1;set=[];root.visible=false},
    get fading(){return RU.uNk.value<1},step(now){if(RU.uNk.value>=1)return;const k=RU.uNk.value=Math.min(1,Math.max(0,(now-t0)/TREE_FADE));if(k<1)return;for(const q of kinds)q.g.instanceCount=q.n;show();if(!RU.uNr.value)root.visible=false},
    place(cp){root.position.set(anchor[0]-cp[0],anchor[1]-cp[1],anchor[2]-cp[2]);RU.uNrP.value.copy(root.position);RU.uNoP.value.set(was[0]-cp[0],was[1]-cp[1],was[2]-cp[2]);root.updateMatrixWorld(true)},get anchor(){return anchor}}}

/* ---------- every other tree in view: a flat card with pictures of the same leafy tree, taken from all around and from above (octahedral impostors).
   The three pictures nearest to where you look from are mixed, so a tree stays right while you drive past, circle it or fly over it.
   The card is an eight-sided shape that hugs the tree for every height you look from, and the light is worked out live from the stored shape ---------- */
export function makeFarTrees({ren,U,FOG,CSH,LOW,near}){
  const CW=LOW?96:128,N=LOW?5:6,KX=4,KY=2,F=CW*N,rt=()=>new THREE.WebGLRenderTarget(F*KX,F*KY,{generateMipmaps:false,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,colorSpace:THREE.NoColorSpace}),A=rt(),B=rt();A.texture.anisotropy=B.texture.anisotropy=1
  const H=.80,CY=.60,cam=new THREE.OrthographicCamera(-H,H,H,-H,.1,6),sc=new THREE.Scene(),VS=`attribute vec2 pk;varying vec3 n;varying vec2 q,k;void main(){q=uv;k=pk;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
  const mk=f=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:near.map},vertexShader:VS,fragmentShader:`uniform sampler2D map;varying vec3 n;varying vec2 q,k;void main(){vec4 t=vec4(.6);if(k.x>.5){t=texture2D(map,q);if(t.a<(k.x>1.1&&k.x<1.4?.17:.43))discard;}${f}}`}),ma=mk('gl_FragColor=vec4(t.r,k.y,k.x>.5?1.:0.,1.);'),mb=mk('gl_FragColor=vec4(normalize(n)*.5+.5,1.);')
  // picture (i, j) of the grid looks from here. The same sums as in the shader below
  const dirAt=(i,j)=>{const u=i/(N-1)*2-1,v=j/(N-1)*2-1,x=(u+v)/2,z=(u-v)/2,y=1-Math.abs(x)-Math.abs(z);return new THREE.Vector3(x,Math.max(y,0),z).normalize()},axes=d=>{const r=new THREE.Vector3(d.z,0,-d.x);if(r.length()<.05)r.set(1,0,0);r.normalize();return[r,new THREE.Vector3().crossVectors(d,r)]}
  const wrap=g=>{const b=new THREE.BufferGeometry();b.index=g.index;for(const a of['position','normal','uv','pk'])b.setAttribute(a,g.attributes[a]);return b},drop=b=>{for(const a of['position','normal','uv','pk'])b.deleteAttribute(a);b.index=null;b.dispose()}
  // how far the tree reaches: from 5 heights (side to top) in 5 directions (right, up right, up, down right, down)
  const EL=5,reach=k=>{const p=near.meshes[k].geometry.attributes.position,o=new Float32Array(EL*5),q=Math.SQRT1_2,step=p.count>4000?2:1;for(let e=0;e<EL;e++){const el=e/(EL-1)*Math.PI/2;for(let z=0;z<8;z++){const an=z/8*6.2832,d=new THREE.Vector3(Math.cos(el)*Math.sin(an),Math.sin(el),Math.cos(el)*Math.cos(an)),r=new THREE.Vector3(Math.cos(an),0,-Math.sin(an)),u=new THREE.Vector3().crossVectors(d,r);for(let i=0;i<p.count;i+=step){const x=p.getX(i),y=p.getY(i)-CY,w=p.getZ(i),a=Math.abs(x*r.x+w*r.z),b=x*u.x+y*u.y+w*u.z;if(a>o[e*5])o[e*5]=a;let t=(a+b)*q;if(t>o[e*5+1])o[e*5+1]=t;if(b>o[e*5+2])o[e*5+2]=b;t=(a-b)*q;if(t>o[e*5+3])o[e*5+3]=t;if(-b>o[e*5+4])o[e*5+4]=-b}}}return o.map(v=>v*1.02+.004)}
  const Sp=[];let done=0
  // Needles are kept more easily than leaves here: at this size a thin twig would vanish and leave a bare trunk
  // one kind of tree at a time, so the game does not stop for it
  function bake(){if(done>=8)return true;const k=done,old=ren.getRenderTarget(),cc=new THREE.Color(),ca=ren.getClearAlpha();ren.getClearColor(cc);ren.setClearColor(0,0);const b=wrap(near.meshes[k].geometry),o=new THREE.Mesh(b,ma);o.frustumCulled=false;sc.add(o);for(const[t,m]of[[A,ma],[B,mb]]){o.material=m;t.scissorTest=false;if(!k){t.viewport.set(0,0,F*KX,F*KY);ren.setRenderTarget(t);ren.clear()}t.scissorTest=true
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){const d=dirAt(i,j),[r,u]=axes(d);cam.matrixAutoUpdate=false;cam.matrix.makeBasis(r,u,d).setPosition(d.x*3,d.y*3+CY,d.z*3);cam.matrixWorldNeedsUpdate=true;const x=(k%KX)*F+i*CW,y=Math.floor(k/KX)*F+j*CW;t.viewport.set(x,y,CW,CW);t.scissor.set(x,y,CW,CW);ren.setRenderTarget(t);ren.clearDepth();ren.render(sc,cam)}
      t.scissorTest=false;t.viewport.set(0,0,F*KX,F*KY)}
    sc.remove(o);drop(b);Sp[k]=reach(k);done++;if(done===8){ma.dispose();mb.dispose();for(const t of[A,B]){t.texture.generateMipmaps=true;ren.setRenderTarget(t);ren.initRenderTarget?.(t);const g=ren.getContext(),h=ren.properties.get(t.texture).__webglTexture;ren.setRenderTarget(null);g.bindTexture(g.TEXTURE_2D,h);g.generateMipmap(g.TEXTURE_2D);t.texture.generateMipmaps=false;ren.state.reset()}}ren.setClearColor(cc,ca);ren.setRenderTarget(old);return done>=8}
  // eight corners, numbered all the way round
  const quad=new THREE.BufferGeometry();quad.setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:8},(_,i)=>[i,0,0]).flat(),3));quad.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7]);const tex={ma:{value:A.texture},mb:{value:B.texture}}
  // one material per map tile and kind of tree
  const mat=(b,k)=>{const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...tex,E:{value:new THREE.Vector3(...b.e)},Y:{value:new THREE.Vector3(...b.u)},Nn:{value:new THREE.Vector3(...b.n)},fat:{value:1},kd:{value:k},Sp:{value:Sp[k]},Sq:{value:Sp[7]}},
    vertexShader:`attribute vec4 ip,ic;uniform vec3 E,Y,Nn,uSea;uniform float kd,uT,uWind,uCov,Sp[${EL*5}],Sq[${EL*5}];varying vec3 vC,vP,vS,wt;varying vec2 q,q1,q2,vA;varying float vD;${NEARK}
    vec3 dirAt(vec2 g){vec2 e=g/${N-1}.*2.-1.;vec2 p=vec2(e.x+e.y,e.x-e.y)*.5;return normalize(vec3(p.x,max(1.-abs(p.x)-abs(p.y),0.),p.y));}
    float sup(int i,int e,float f,bool z){return z?mix(Sq[e*5+i],Sq[min(e+1,${EL-1})*5+i],f):mix(Sp[e*5+i],Sp[min(e+1,${EL-1})*5+i],f);}
    // where the point l, seen along v, lies in the picture taken from f
    vec2 look(vec2 g,vec3 l,vec3 v,vec2 cell){vec3 f=dirAt(g),r=vec3(f.z,0.,-f.x);r=length(r)<.05?vec3(1.,0.,0.):normalize(r);vec3 u=cross(f,r),h=l-v*dot(l,f)/max(dot(v,f),.2);vec2 s=clamp(vec2(dot(h,r),dot(h,u))/${(2*H).toFixed(2)}+.5,.008,.992);return(cell+(g+s)/${N}.)/vec2(${KX}.,${KY}.);}
    void main(){vec3 r=modelMatrix[3].xyz+ip.xyz;float fk=1.;
      #ifndef SH
      fk=farK(r);if(fk<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
      #endif
      bool alt=kd<.5&&mod(floor(ic.a*255.+.5),2.)>.5;float row=alt?7.:kd,a=ic.a*6.28,sn=sin(a),co=cos(a),wq=.72+.28*ic.a;vec2 cell=vec2(mod(row,${KX}.),floor(row/${KX}.));
      #ifdef SH
      vec3 V=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
      #else
      vec3 V=normalize(-(r+Y*ip.w*${CY}));
      #endif
      // the direction to the eye in the tree's own space
      vec3 t=vec3(dot(V,E),dot(V,Y),-dot(V,Nn)),v=normalize(vec3((t.x*co+t.z*sn)/wq,max(t.y,.0),(-t.x*sn+t.z*co)/wq));
      vec3 R=vec3(v.z,0.,-v.x);R=length(R)<.05?vec3(1.,0.,0.):normalize(R);vec3 W=cross(v,R);float el=asin(clamp(v.y,0.,1.))/1.5708*${EL-1}.;int e0=int(el);float ef=el-float(e0);
      // corner c lies where two of the eight sides meet
      int c=int(position.x+.5),s0=c,s1=(c+1)&7;float a0=float(s0)*.785398,a1=float(s1)*.785398;ivec2 id;for(int z=0;z<2;z++){int s=z==0?s0:s1;id[z]=s==0||s==4?0:s==1||s==3?1:s==2?2:s==5||s==7?3:4;}
      float h0=sup(id.x,e0,ef,alt),h1=sup(id.y,e0,ef,alt);vec2 n0=vec2(cos(a0),sin(a0)),n1=vec2(cos(a1),sin(a1)),o=vec2(h0*n1.y-h1*n0.y,h1*n0.x-h0*n1.x)/(n0.x*n1.y-n1.x*n0.y);
      vec3 l=R*o.x+W*o.y;
      vec2 pp=v.xz/(abs(v.x)+abs(v.y)+abs(v.z)),g=(vec2(pp.x+pp.y,pp.x-pp.y)*.5+.5)*${N-1}.,g0=min(floor(g),vec2(${N-2}.)),f=g-g0,g1=g0+(f.x>f.y?vec2(1.,0.):vec2(0.,1.)),g2=g0+1.;wt=vec3(1.-max(f.x,f.y),abs(f.x-f.y),min(f.x,f.y));
      // the strongest picture comes first
      if(wt.y>wt.x&&wt.y>=wt.z){vec2 z=g0;g0=g1;g1=z;wt=wt.yxz;}else if(wt.z>wt.x){vec2 z=g0;g0=g2;g2=z;wt=wt.zyx;}
      q=look(g0,l,v,cell);q1=look(g1,l,v,cell);q2=look(g2,l,v,cell);vA=vec2(sn,co);
      vec3 b=l+vec3(0.,${CY},0.);vec3 d=vec3(b.x*wq,b.y,b.z*wq)*ip.w;d.x+=sin(uT*1.1+ic.a*40.)*.016*b.y*b.y*ip.w*uWind;d=vec3(d.x*co-d.z*sn,d.y,d.x*sn+d.z*co);vec3 p=r+E*d.x+Y*d.y-Nn*d.z;
      #ifdef SH
      p-=V*ip.w*.30; // the shadow falls on the ground, not on the tree's own crown
      #endif
      vP=p;vC=ic.rgb;
      if(kd>.5&&kd<1.5)vC*=${NEEDLE};
      if(kd<.5||kd>4.5&&kd<5.5){float h=fract(ic.a*7.31+ic.g*3.7),g=fract(ic.a*23.7);vec3 au=h<.34?vec3(.93,.66,.12):h<.64?vec3(.86,.40,.09):h<.84?vec3(.70,.20,.10):vec3(.62,.62,.22),bl=h<.5?vec3(1.,.76,.86):vec3(1.,.95,.96);vC=mix(vC,au,uSea.x*(.80+.20*g));vC=mix(vC,bl,uSea.y*step(g,.42)*.9);vC=mix(vC,mix(mix(vec3(.44,.36,.27),vec3(.56,.44,.28),g),vec3(.84,.90,.97),uCov*.6),uSea.z*.82);}
      vS=vec3(ip.w,wq,fk);vec4 m=viewMatrix*vec4(p,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader:`uniform vec3 uUp,E,Y,Nn;uniform float uCov,uNite;uniform sampler2D ma,mb;varying vec3 vC,vP,vS,wt;varying vec2 q,q1,q2,vA;varying float vD;${FOG}${CSH}${REAL}
    void main(){if(vS.z<.999&&ign(gl_FragCoord.xy)>=vS.z)discard;vec2 fs=q*vec2(${F*KX}.,${F*KY}.);float lod=clamp(.5*log2(max(dot(dFdx(fs),dFdx(fs)),dot(dFdy(fs),dFdy(fs)))),0.,3.5);lod=max(0.,lod-.45);vec4 t=textureLod(ma,q,lod)*wt.x+textureLod(ma,q1,lod)*wt.y+textureLod(ma,q2,lod)*wt.z;if(t.a<mix(.40,.24,lod*.28))discard;t.rgb=clamp(t.rgb/max(t.a,.08),0.,1.);
      vec4 kk=textureLod(mb,q,lod)*wt.x${LOW?'':'+textureLod(mb,q1,lod)*wt.y+textureLod(mb,q2,lod)*wt.z'};vec3 k=clamp(kk.xyz/max(kk.a,.05),0.,1.)*2.-1.;k.xz/=vS.y;k=vec3(k.x*vA.y-k.z*vA.x,k.y+.02,k.x*vA.x+k.z*vA.y);vec3 n=normalize(E*k.x+Y*k.y-Nn*k.z),v=normalize(vP);if(dot(n,v)>.0)n=normalize(n-v*dot(n,v)*1.2);float b=t.r,tr=smoothstep(.3,.8,t.b);vec3 al=mix(vec3(.105,.080,.060),nat(vC,.70,.52)*(.30+1.0*b*b),tr);
      if(uCov>.01)al=mix(al,vec3(.80,.84,.90),uCov*tr*.72*smoothstep(.05,.6,dot(n,uUp)+(b-.5)*.5));float c=uCv.x>.01?csh(vP):1.,sh=mix(1.,shade(vP+uRL*vS.x*.42,uRL),.85)*c,nl=dot(n,uRL);vec3 L=uRS*sh*mix(max(nl,0.),clamp(nl*.62+.38,0.,1.),tr);L+=tr*uRS*sh*vec3(1.05,1.10,.42)*pow(max(dot(v,uRL),0.),3.)*.75*b;
      if(uFly>0.){L=mix(L,uRS*sh*mix(.60,.36,tr)*(.55+.45*dot(n,uUp)*.5+.45*clamp(nl*.5+.5,0.,1.)),uFly*.40*tr);al*=mix(vec3(1.),vec3(.88,.84,.80),uFly);t.g=mix(t.g,.5+.5*t.g,uFly);}
      vec3 o=al*(L+mix(uRB,uRA,mix(dot(n,uUp)*.5+.5,.8,uFly*.6))*t.g*1.15+beams(vP,-v)*.55);gl_FragColor=vec4(fog(tone(o),vD),1.);}`});m.userData.cut='uniform sampler2D ma;varying vec2 q,q1,q2;varying vec3 wt;void main(){if(texture2D(ma,q).a*wt.x+texture2D(ma,q1).a*wt.y+texture2D(ma,q2).a*wt.z<.42)discard;gl_FragColor=vec4(1.);}';m.isFar=1;return m}
  return{quad,mat,A,B,bake,N,CW,Sp}}

/* ---------- speed: the picture streaks outwards from where you are heading ---------- */
export function makeBlur({ren,LOW}){const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),t={value:null},f={value:new THREE.Vector4()},b={value:new THREE.Vector4()},S=new THREE.Vector2();let c=null
  const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t,f,b},vertexShader:`varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D t;uniform vec4 f,b;varying vec2 q;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){vec2 d=q-f.xy;float l=length(d*vec2(1.,.8));vec2 s=-d*f.z*smoothstep(.02,.42,l)+vec2(f.w,0.)*smoothstep(.0,.3,l+.1);float j=ign(gl_FragCoord.xy);vec3 c=vec3(0.);float w=0.;for(int i=0;i<${LOW?8:13};i++){vec2 p=clamp(q+s*((float(i)+j)/${LOW?8:13}.),.001,.999);vec2 e=abs(p-b.xy)/max(b.zw,vec2(.0001));float k=mix(.004,1.,smoothstep(.92,1.02,max(e.x,e.y)));c+=texture2D(t,p).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`}),o=new THREE.Mesh(tri,m);o.frustumCulled=false;sc.add(o)
  // fx, fy: where you head on the screen, k: strength, sw: sideways, box: the car, which stays sharp
  return(fx,fy,k,sw,box)=>{ren.getDrawingBufferSize(S);const w=S.x|0,h=S.y|0;if(!c||c.image.width!==w||c.image.height!==h){c?.dispose();c=new THREE.FramebufferTexture(w,h);c.minFilter=c.magFilter=THREE.LinearFilter;c.generateMipmaps=false}ren.copyFramebufferToTexture(c);t.value=c;f.value.set(fx,fy,k,sw);b.value.set(...box);ren.render(sc,cam)}}
