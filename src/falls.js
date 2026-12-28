import * as THREE from 'three'
import {R,EX,DEG,basisOf,dirOf} from './geo.js'
// Famous waterfalls at their true place, height and width. The map has no waterfalls, so they are built here: water, rock behind it and spray.
// name, lat, lon, height m, width m, where the water goes (compass), how deep the edge bends in, Wikipedia, water colour, 1: a cascade that follows the slope, one more line [en, hu]
export const FALLS=[
['Niagara Falls',43.07731,-79.07562,57,790,10,230,'en:Niagara Falls','#8fd9c4',0],
['Iguazu Falls',-25.69528,-54.43667,82,420,330,170,'en:Iguazu Falls','#d9c9a8',0,['Around 270 single falls stand side by side here.','Itt mintegy 270 kisebb vízesés sorakozik egymás mellett.']],
['Victoria Falls',-17.92444,25.85667,108,1708,160,40,'en:Victoria Falls','#b9ddd0',0,['People here call it the smoke that thunders.','A helyiek mennydörgő füstnek hívják.']],
['Angel Falls',5.9675,-62.53556,979,40,60,8,'en:Angel Falls','#e6f2f4',0,['The water falls 807 m without touching anything.','A víz 807 métert zuhan megszakítás nélkül.']],
['Kaieteur Falls',5.175,-59.4805,226,100,40,18,'en:Kaieteur Falls','#cdb084',0],
['Yosemite Falls',37.75685,-119.59679,739,22,170,0,'en:Yosemite Falls','#e6f2f4',1],
['Gullfoss',64.32611,-20.12111,32,100,200,20,'en:Gullfoss','#d6e6e8',0],
['Skógafoss',63.53211,-19.51114,60,25,180,4,'en:Skógafoss','#e6f2f4',0],
['Seljalandsfoss',63.61583,-19.99278,60,12,270,5,'en:Seljalandsfoss','#e6f2f4',0],
['Dettifoss',65.81467,-16.38447,44,100,350,18,'en:Dettifoss','#c4c4b8',0,['Glacier dust makes its water grey.','A gleccserpor színezi szürkére a vizét.']],
['Rhine Falls',47.67722,8.61583,23,150,235,25,'en:Rhine Falls','#a8dccb',0,['In summer it fills an Olympic pool about every 4 seconds.','Nyáron nagyjából 4 másodpercenként megtöltene egy olimpiai medencét.']],
['Krimml Waterfalls',47.19806,12.17139,380,24,350,0,'en:Krimml Waterfalls','#e6f2f4',1],
['Lillafüred Waterfall',48.10425,20.62321,20,6,90,2,'hu:Lillafüredi-vízesés','#e6f2f4',0,['People made it, when they built the palace hotel.','Emberek építették, amikor a Palotaszálló készült.']],
].map(([name,lat,lon,h,w,br,dep,page,tint,casc,x])=>({name,lat,lon,h,w,br,dep,page:page.slice(3),pl:page.slice(0,2),tint,casc,x,dir:dirOf(lat*DEG,lon*DEG)}))
const hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
const ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=sm(0,1,x-i),b=sm(0,1,y-j);return(hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b}

export function makeFalls({U,FOG,TOON,CSH,REAL,LOW,world3,groundAt}){
  const V=a=>new THREE.Vector3(...a),VS=`attribute vec4 fd;varying vec4 q;varying vec3 vP,vN;varying float vD;void main(){q=fd;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 m=modelViewMatrix*vec4(position,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`,HD=`uniform vec3 uUp,uAx,uAz;uniform sampler2D uNz;uniform float uT;varying vec4 q;varying vec3 vP,vN;varying float vD;`
  const strip=s=>s.replace('uniform sampler2D uNz;','').replace('uniform vec2 uCs;uniform vec3 uCv,uAx,uAz;','uniform vec2 uCs;uniform vec3 uCv;')
  // rock behind the water. fd: metres along, metres up, wet 0..1, how far below the edge
  const rockM=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U},vertexShader:VS,fragmentShader:HD+FOG+TOON+strip(CSH)+REAL+`uniform float uCov;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float w=texture2D(uNz,q.xy*vec2(.0045,.003)).r,L=q.y+w*44.,a=fract(sin(floor(L/6.)*12.9)*437.5),e=fract(L/6.),b=texture2D(uNz,q.xy*vec2(.11,.012)).r,f=texture2D(uNz,q.xy*vec2(.19,.23)).g,cr=1.-smoothstep(.0,.05,abs(b-.5)),fd=1.-smoothstep(500.,2500.,vD);
    float up=dot(n,uUp);vec3 c=mix(vec3(.60,.57,.55),vec3(.74,.70,.64),a);c*=(.80+.42*f)*(1.-(.16*smoothstep(.2,.0,e)+.32*cr)*fd);c=mix(c,vec3(.40,.60,.30)*(.7+.6*f),smoothstep(.45,.75,up*.8+w*.55-q.z*.42)*.8);c*=1.-.30*q.z;
    vec3 k=c*toon(n);if(uReal>0.){vec3 al=pow(c,vec3(2.2))*.55;float s=shade(vP,n);vec3 h=normalize(uRL-normalize(vP));k=mix(k,tone(lit(al,n,vP,s,1.)+uRS*s*q.z*.10*pow(max(dot(n,h),0.),24.)),uReal);}if(uCov>.01)k=mix(k,vec3(.94,.97,1.)*toon(n),uCov*smoothstep(.5,.8,up));if(uCv.x>.01)k*=mix(csh(vP),1.,.0);gl_FragColor=vec4(fog(k,vD),1.);}`})
  // falling water. fd: metres across, seconds since the edge, 0..1 from side to side, 0..1 from top to foot
  const waterM=tint=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...U,ti:{value:new THREE.Color(tint)}},vertexShader:VS,fragmentShader:HD+FOG+TOON+REAL+`uniform vec3 ti;void main(){float t=uT*.95-q.y,x=q.x,far=smoothstep(700.,3000.,vD);
    float a=texture2D(uNz,vec2(x*.013,t*.075)).r,b=texture2D(uNz,vec2(x*.055+a*.05,t*.17+.3)).g,c=texture2D(uNz,vec2(x*.21,t*.42)).r;float s=mix(a*.40+b*.38+c*.22,a*.6+b*.4,far);
    float ed=smoothstep(0.,.06,q.z+(b-.5)*.05)*smoothstep(1.,.94,q.z+(b-.5)*.05),foot=smoothstep(.82,1.,q.w),lip=smoothstep(.10,.0,q.w);
    float white=clamp(smoothstep(.41,.64,s)+foot*.45+smoothstep(.05,.5,q.w)*.06,0.,1.);
    vec3 cart=mix(mix(vec3(.42,.80,.97),ti,.45),vec3(1.),smoothstep(.40,.46,s)*.65+smoothstep(.52,.57,s)*.35);cart=mix(cart,vec3(1.),foot*.7);cart=mix(cart,mix(vec3(.11,.706,.96),ti,.35),lip*.8);cart*=uAmb+uKey*.36;
    float al=ed*mix(.96,mix(.55,.97,white),smoothstep(.03,.30,q.w)*uReal);vec3 o=cart;if(uReal>0.){float sh=shade(vP,uUp);vec3 v=normalize(vP);vec3 w=mix(pow(ti,vec3(2.2))*.38,vec3(.80,.86,.88),white);vec3 r=w*(uRS*sh*(.42+.35*pow(max(dot(v,uRL),0.),3.))+uRA*.85+uRB*.3);r=mix(r,w*uRA*.7+uRS*sh*.15,lip*.4);o=mix(o,tone(r),uReal);}
    gl_FragColor=vec4(fog(o,vD),al);}`})
  // foam where it lands. fd: -1..1 place in the pool, metres
  const foamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,uniforms:{...U},vertexShader:VS,fragmentShader:HD+FOG+TOON+REAL+`void main(){float r=length(q.xy),a=texture2D(uNz,q.zw*.028-vec2(0.,uT*.045)).r,b=texture2D(uNz,q.zw*.11-vec2(uT*.02,uT*.13)).g,k=1.-r+(a-.5)*.8+(b-.5)*.4,al=smoothstep(.02,.42,k)*mix(.95,.80,uReal);vec3 o=mix(vec3(.80,.94,1.),vec3(1.),smoothstep(.3,.5,k))*(uAmb+uKey*.36);if(uReal>0.)o=mix(o,tone(lit(vec3(.70,.76,.77),uUp,vP,shade(vP,uUp),1.)),uReal);gl_FragColor=vec4(fog(o,vD),al*smoothstep(1.05,.8,r));}`})
  // spray: soft puffs that rise from the foot and drift downstream. sd: place, phase, size
  const N=LOW?44:110,qd=new THREE.PlaneGeometry(1,1),mistM=dm=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,dm:{value:new THREE.Vector4(...dm)}},vertexShader:`attribute vec4 sd;uniform float uT,uWind;uniform vec4 dm;varying vec2 q;varying float a,vD;varying vec3 vP;void main(){q=uv-.5;float l=fract(uT*(.055+.05*sd.z)*pow(60./dm.y,.35)+sd.y),D=dm.y,H=min(D*.75,170.);vec3 p=vec3(sd.x*dm.x*.52,.5+H*l*(.35+.65*sd.w),dm.w+(2.+D*.10)*(sd.z-.2)+l*(6.+min(D,160.)*.45));p.z+=dm.z*(1.-abs(sd.x));p.x+=sin(uT*.2+sd.y*40.)*3.*l*uWind;
    float s=(4.+min(D,170.)*.30)*(.35+1.5*l)*(.7+.6*sd.w);vec4 m=modelViewMatrix*vec4(p,1.);vD=length(m.xyz);vP=(modelMatrix*vec4(p,1.)).xyz;m.xy+=(uv-.5)*s;a=sin(3.1416*pow(l,.6))*smoothstep(1.5,s*.7+4.,vD);gl_Position=projectionMatrix*m;}`,
    fragmentShader:`uniform sampler2D uNz;uniform float uT;uniform vec3 uUp;varying vec2 q;varying float a,vD;varying vec3 vP;${FOG}${TOON}uniform vec3 uAx,uAz;${REAL}void main(){float r=length(q)*2.,n=texture2D(uNz,q*.35+vP.xy*.0005+uT*.01).r,k=smoothstep(1.,.1,r+(n-.5)*.9)*a*mix(.50,.34,uReal);if(k<.004)discard;vec3 o=(uAmb+uKey*.38)*vec3(.97,.99,1.);if(uReal>0.){float f=pow(max(dot(normalize(vP),uRL),0.),4.);o=mix(o,tone(vec3(.8)*(uRA*.9+uRS*(.35+.9*f))),uReal);}gl_FragColor=vec4(fog(o,vD),k);}`})
  const geo=()=>({p:[],f:[],i:[]}),V4=(g,x,y,z,a,b,c,d)=>{g.p.push(x,y,z);g.f.push(a,b,c,d);return g.p.length/3-1},done=(g,nor)=>{const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));o.setAttribute('fd',new THREE.Float32BufferAttribute(g.f,4));o.setIndex(g.i);o.computeVertexNormals();return o}
  const grid=(g,m,n,at)=>{const o=g.p.length/3;for(let j=0;j<=n;j++)for(let i=0;i<=m;i++)V4(g,...at(i/m,j/n));for(let j=0;j<n;j++)for(let i=0;i<m;i++){const a=o+j*(m+1)+i,b=a+m+1;g.i.push(a,b,a+1,a+1,b,b+1)}}

  // where the edge really is on this ground: look for the biggest step around the given point
  function fit(f){const B=f.B=basisOf(f.lat*DEG,f.lon*DEG),c=Math.cos(f.lat*DEG),g=(e,n)=>groundAt(f.lat*DEG+n/R,f.lon*DEG+e/R/c),want=f.h*EX,rs=Math.max(35,Math.min(140,f.h*.6));let best=-1e9,bb=f.br,be=0,bn=0
    for(let d=-60;d<=60;d+=12){const a=(f.br+d)*DEG,s=Math.sin(a),k=Math.cos(a);for(let o=-120;o<=120;o+=20){const e=s*o,n=k*o,q=Math.min(want,g(e-s*rs,n-k*rs)-g(e+s*rs,n+k*rs))/want-Math.abs(d)*.0022-Math.abs(o)*.0011;if(q>best){best=q;bb=f.br+d;be=e;bn=n}}}
    const a=bb*DEG,s=Math.sin(a),k=Math.cos(a);let lo=1e9;for(const o of[.6,1,1.5,2])lo=Math.min(lo,g(be+s*rs*o,bn+k*rs*o));const up=g(be-s*rs,bn-k*rs);f.a=a;f.e=be;f.n=bn;f.low=lo;f.top=Math.max(up+1.2,lo+want*.92);f.D=Math.min(f.top-lo,want*1.12);f.low=f.top-f.D;f.g=g;f.sig=[lo,up,bb,be].map(v=>Math.round(v/2)).join();return f.sig}
  function plunge(f){const D=f.D,hw=f.w/2,out=Math.min(14,1.5+D*.05),fall=Math.sqrt(2*D/9.81),X=hw+Math.max(16,D*.55),sn=Math.sin(f.a),cs=Math.cos(f.a),hg=(x,z)=>f.g(f.e-x*cs+z*sn,f.n+x*sn+z*cs)-f.low
    // the water has to fall in front of the real slope: for every place along the edge, find where the ground has come down
    const K=64,st=Math.max(4,D*.05),lim=Math.max(60,Math.min(170,D*.8)),raw=[];for(let i=0;i<=K;i++){const x=(i/K*2-1)*X,u=x/hw,d0=-f.dep*Math.cos(Math.min(1,Math.abs(u))*Math.PI/2);let z=lim,hit=null;for(;z>=-f.dep-60;z-=st)if(hg(x,z)>D*.03+.8){hit=z+st*1.6;break}raw.push(hit===null||hit>=lim?d0:Math.max(hit,d0-10))}
    for(let r=0;r<2;r++){const q=raw.slice();for(let i=1;i<K;i++)raw[i]=Math.max((q[i-1]+q[i]*2+q[i+1])/4,q[i]-st*.6)}
    const zf=x=>{const t=Math.max(0,Math.min(K-.001,(x/X+1)/2*K)),i=t|0;return raw[i]+(raw[i+1]-raw[i])*(t-i)},zl=u=>zf(u*hw)-out+(ns(u*hw*.05+7,3)-.5)*Math.min(6,hw*.1)
    const wg=geo(),m=Math.max(10,Math.min(LOW?70:140,Math.round(f.w/7))),n=LOW?14:24;grid(wg,m,n,(a,b)=>{const u=a*2-1,t=b,y=D*(1-t*t);return[u*hw,y+(ns(u*hw*.3,1)-.5)*.6,zl(u)+.4+out*t,u*hw,t*fall,a,t*t]})
    // the river before the edge
    const L=Math.max(30,D*.5);grid(wg,m,4,(a,b)=>{const u=a*2-1;return[u*hw,D+.12+(1-b)*.35,zl(u)+.4-(1-b)*L,u*hw,-(1-b)*L/6,a,0]})
    const rg=geo(),mg=X-hw,am=Math.min(7,1.2+D*.05),cm=Math.max(16,Math.min(LOW?80:170,Math.round(X/3.2))),rn=LOW?12:26,w=u=>1-sm(hw,hw+8,Math.abs(u)),zr=x=>zl(x/hw)-1.2
    grid(rg,cm,rn,(a,b)=>{const x=(a*2-1)*X,s=sm(hw,X,Math.abs(x)),y=D*(1-b)-b*14,ed=sm(0,.10,b),nz=(ns(x*.09,y*.045)-.5)*am*2.2+(ns(x*.28,y*.16)-.5)*am*.9-w(x)*am*1.5;return[x,y+s*(ns(x*.07,9)*5-1)*(1-b),zr(x)-s*s*mg*.3+nz*ed-(1-ed)*.5+b*out*.55,x,y,w(x),b]})
    grid(rg,cm,4,(a,b)=>{const x=(a*2-1)*X,s=sm(hw,X,Math.abs(x));return[x,D+s*(ns(x*.07,9)*5-1)-.2-b*b*(3+s*6),zr(x)-s*s*mg*.3-.5-b*Math.max(35,D*.55),x,D,w(x)*.6,0]})
    for(let i=0;i<(LOW?14:34);i++){const u=(hash(i,1)*2-1)*1.05,s=(.6+hash(i,2)**2*3.2)*Math.min(3.2,.7+D*.02),x=u*hw,z=zl(u)+out+(hash(i,3)**2*1.2+.02)*Math.max(10,D*.40),k=rg.p.length/3,ic=new THREE.IcosahedronGeometry(s,1),p=ic.attributes.position;for(let j=0;j<p.count;j++){const q=.75+.5*ns(p.getX(j)*.9+i*3,p.getY(j)*.9+p.getZ(j));V4(rg,x+p.getX(j)*q,p.getY(j)*q*.7,z+p.getZ(j)*q,x+p.getX(j)*3,p.getY(j)*3,1,1);rg.i.push(k+j)}}
    const fg=geo(),pz=Math.max(16,Math.min(150,D*.55)),FN=40;grid(fg,FN,8,(a,b)=>{const u=a*2-1,z=zl(u)+out*.7-4+b*(pz+4);return[u*hw*1.06,.7,z,u*u*u,b,u*hw,z]})
    return{w:done(wg),r:done(rg),f:done(fg),dm:[f.w,D,0,zf(0)]}}
  // a cascade runs down the steepest way
  function cascade(f){const g=f.g;let e=f.e,n=f.n;const gr=(e,n)=>{const s=14;return[(g(e+s,n)-g(e-s,n))/(2*s),(g(e,n+s)-g(e,n-s))/(2*s)]};const h0=g(e,n),want=f.h*EX;for(let i=0;i<90&&g(e,n)-h0<want*.5;i++){const[a,b]=gr(e,n),l=Math.hypot(a,b);if(l<.18)break;e+=a/l*9;n+=b/l*9}
    const P=[];let de=Math.sin(f.a),dn=Math.cos(f.a),top=g(e,n);for(let i=0;i<160;i++){P.push([e,n,g(e,n)]);if(top-P[i][2]>want)break;const[a,b]=gr(e,n),l=Math.hypot(a,b);if(l>.02){de+=(-a/l-de)*.5;dn+=(-b/l-dn)*.5}const k=Math.hypot(de,dn)||1;de/=k;dn/=k;if(l<.05&&i>12&&top-P[i][2]>want*.5)break;e+=de*8;n+=dn*8}
    const s=Math.sin(f.a),k=Math.cos(f.a),lo=P[P.length-1],D=top-lo[2],wg=geo(),hw=f.w/2;f.e=lo[0];f.n=lo[1];f.low=lo[2];f.top=top;f.D=D;let tm=0;const X=(e,n)=>[-(e-lo[0])*k+(n-lo[1])*s,(e-lo[0])*s+(n-lo[1])*k] // local x, z
    P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],de=b[0]-a[0],dn=b[1]-a[1],l=Math.hypot(de,dn)||1,st=(a[2]-b[2])/l;tm+=8*Math.hypot(1,st)/(4+st*14);const w=hw*(.55+.6*ns(i*.4,5)+(i/P.length)*.25);for(let j=0;j<=6;j++){const u=j/3-1,ee=p[0]+dn/l*w*u,nn=p[1]-de/l*w*u,q=X(ee,nn);V4(wg,q[0],Math.max(g(ee,nn),p[2]-1)-lo[2]+1.1+(1-u*u)*1.2,q[1],u*w,tm,j/6,.12+.6*Math.min(1,st*.6)+(i>P.length-3?.25:0))}if(i)for(let j=0;j<6;j++){const o=(i-1)*7+j;wg.i.push(o,o+7,o+1,o+1,o+7,o+8)}})
    const fg=geo();grid(fg,20,8,(a,b)=>{const u=a*2-1,z=-8+b*36;return[u*hw*1.6,1,z,u*u*u,b,u*hw,z]});return{w:done(wg),r:null,f:done(fg),dm:[f.w*1.3,Math.min(D,130),0,0]}}
  const drop=f=>{for(const m of f.ms||[]){world3.remove(m);m.geometry.dispose();if(m.own)m.material.dispose()}f.ms=null}
  function build(f){drop(f);const q=f.casc?cascade(f):plunge(f),B=f.B,F=B.n.map((v,i)=>v*Math.cos(f.a)+B.e[i]*Math.sin(f.a)),U3=B.u,X=[U3[1]*F[2]-U3[2]*F[1],U3[2]*F[0]-U3[0]*F[2],U3[0]*F[1]-U3[1]*F[0]];f.rot=new THREE.Matrix4().makeBasis(V(X),V(U3),V(F));f.F=F;const c=Math.cos(f.lat*DEG);f.cen=dirOf(f.lat*DEG+f.n/R,f.lon*DEG+f.e/R/c).map(v=>v*(R+f.low))
    const mist=new THREE.InstancedBufferGeometry();mist.index=qd.index;mist.setAttribute('position',qd.attributes.position);mist.setAttribute('uv',qd.attributes.uv);const s=new Float32Array(N*4);for(let i=0;i<N;i++)s.set([hash(i,11)*2-1,hash(i,12),hash(i,13),hash(i,14)],i*4);mist.setAttribute('sd',new THREE.InstancedBufferAttribute(s,4));mist.instanceCount=Math.min(N,Math.round(24+f.w*.4+f.D*.3));const mm=mistM(q.dm)
    f.ms=[[q.r,rockM,0],[q.f,foamM,3],[q.w,waterM(f.tint),4],[mist,mm,5]].filter(l=>l[0]).map(([g,m,o])=>{const k=new THREE.Mesh(g,m);k.matrixAutoUpdate=false;k.frustumCulled=false;k.renderOrder=o;k.own=o>3;k.noMirror=o===5;k.so=0;world3.add(k);return k})}
  const D={list:FALLS,near:1e9}
  // build when you come near, build again when finer ground arrives
  D.tick=(now,c,camAlt,space)=>{let nr=1e9,busy=0;for(const f of FALLS){const d=f.d=Math.hypot(...f.dir.map((v,i)=>v*(R+(f.low||0))-c[i])),show=d<32000&&camAlt<16000&&space<.5;if(!show){if(f.ms)drop(f);f.sig=null;continue}nr=Math.min(nr,Math.max(1,d-f.w*.3));if(busy||now<(f.next||0))continue;groundAt(f.lat*DEG,f.lon*DEG);const z=groundAt.z;if(z<10)continue;f.next=now+(f.ms?1500:300);const o=f.sig;if(fit(f)!==o||!f.ms){busy=1;build(f);f.z=z}}D.near=nr}
  D.place=c=>{for(const f of FALLS)if(f.ms)for(const m of f.ms){m.matrix.copy(f.rot).setPosition(f.cen[0]-c[0],f.cen[1]-c[1],f.cen[2]-c[2]);m.matrixWorldNeedsUpdate=true}}
  // a good place to see it from: downstream, a little above the middle, looking at the water. [e, n, height above the foot, turn, tilt]
  D.view=f=>{const D0=f.D||f.h*EX,l=Math.max(70,D0*1.15+f.w*.38),side=Math.min(60,l*.25),a=f.a??f.br*DEG,s=Math.sin(a),k=Math.cos(a);return{e:(f.e||0)+s*l-k*side,n:(f.n||0)+k*l+s*side,h:D0*.52+6,l}}
  return D}
