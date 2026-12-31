import * as THREE from 'three'
import {REAL,ENV} from './real.js'
// The coupe: an own design, no real brand. The body is one smooth skin through cross sections; glass, seams, lamps and plate are drawn on it by position.
// x: side, y: up, z: forward, metres. Origin on the ground between the wheels.
export const AXR=-1.27,AXF=1.29,TRACK=.768,WR=.352
export const PAINTS=['#a8190a','#0c3f8f','#d9dcdf','#0d5a3c','#e08a00','#17181c']
const key=(k,z)=>{let i=0;while(i<k.length-2&&z>k[i+1][0])i++;const p=k[Math.max(0,i-1)],a=k[i],b=k[i+1],q=k[Math.min(k.length-1,i+2)],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0]))),d=b[0]-a[0],m0=(b[1]-p[1])/(b[0]-p[0]||1)*d,m1=(q[1]-a[1])/(q[0]-a[0]||1)*d,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*m0+(3*t2-2*t3)*b[1]+(t3-t2)*m1}
const W=[[-2.2,.80],[-2.0,.885],[-1.7,.935],[-1.27,.955],[-.75,.915],[-.1,.885],[.6,.892],[1.29,.928],[1.75,.875],[2.05,.76],[2.25,.60]]
const YS=[[-2.2,.835],[-1.95,.895],[-1.6,.925],[-1.27,.925],[-.75,.865],[0,.825],[.7,.815],[1.29,.815],[1.75,.72],[2.05,.63],[2.25,.55]]
const YC=[[-2.2,.875],[-1.95,.915],[-1.6,.925],[-.8,.90],[.5,.87],[1.0,.845],[1.4,.79],[1.8,.70],[2.05,.63],[2.25,.55]]
const YR=[[-2.2,.70],[-1.98,.905],[-1.7,.985],[-1.3,1.105],[-.85,1.215],[-.4,1.272],[0,1.284],[.3,1.255],[.6,1.145],[.95,.955],[1.22,.80],[2.25,.2]]
const WG=[[-2.2,.52],[-1.9,.56],[-1.4,.665],[-.8,.725],[-.1,.742],[.5,.735],[1.0,.69],[1.4,.62],[2.25,.42]]
const RT=[[-2.2,.40],[-1.9,.42],[-1.4,.475],[-.8,.52],[-.1,.54],[.4,.535],[1.0,.54],[1.4,.50],[2.25,.34]]
const YB=[[-2.2,.375],[-1.9,.335],[-1.66,.30],[-1.3,.17],[-.9,.155],[1.7,.155],[2.05,.19],[2.25,.28]]
function section(z,n){const w=key(W,z),ys=key(YS,z),yc=key(YC,z),yr=Math.max(yc,key(YR,z)),wg=key(WG,z),rt=key(RT,z),yb=key(YB,z),up=Math.max(0,yr-yc),yg=Math.max(yc-(yc-ys)*(wg/w)**2,ys-.03)+.004,k=Math.min(1,up/.12)
  const c=[[0,yb],[w*.55,yb],[w*.90,yb+.012],[w*.985,yb+.12],[w,yb+(ys-yb)*.58],[w*.975,ys-.055],[w*.90,ys+.004],[wg+.012,yg],[wg+(rt-wg)*(.52*k+.35*(1-k)),yg+(yr-yg)*.50],[rt+.028*k,yr-.052*k-.002],[rt*.80,yr-.010*k],[rt*.4,yr-.001],[0,yr]]
  const o=[],m=c.length-1;for(let i=0;i<=n;i++){const t=i/n*m,j=Math.min(m-1,t|0),f=t-j,q=k=>k<0?[-c[1][0],c[1][1]]:k>m?[-c[m-1][0],c[m-1][1]]:c[k],a=q(j-1),b=q(j),d=q(j+1),e=q(j+2);o.push([0,1].map(x=>.5*(2*b[x]+(d[x]-a[x])*f+(2*a[x]-5*b[x]+4*d[x]-e[x])*f*f+(3*b[x]-a[x]-3*d[x]+e[x])*f*f*f)))}o[0][0]=o[n][0]=0;return o}
function skin(nz,n){const P=[],Q=[],I=[],rows=[]
  // the two ends are rounded: the last section shrinks while it curves over
  const st=[];const cap=10;for(let i=cap;i>=1;i--){const a=i/cap*Math.PI/2;st.push([-2.2,1-.0-(1-Math.cos(a))*.999,-Math.pow(Math.sin(a),1.6)*.075])}for(let i=0;i<=nz;i++)st.push([-2.2+4.45*i/nz,1,0]);for(let i=1;i<=cap;i++){const a=i/cap*Math.PI/2;st.push([2.25,1-(1-Math.cos(a))*.999,Math.sin(a)*.13])}
  for(const[z,s,dz]of st){const c=section(z,n),my=(c[0][1]+c[n][1])/2,l=[];for(let i=-n;i<=n;i++){const q=c[Math.abs(i)],x=(i<0?-1:1)*q[0]*s,y=my+(q[1]-my)*s;l.push(P.length/3);const e=Math.max(0,Math.min(1,(-1.86-z)/.34)),b=(a,m,h)=>Math.max(0,1-((y-m)/h)**2);P.push(x,y,z+dz-e*(.085*b(0,.905,.10)+.045*b(0,.50,.17)-.018)*(1-.35*(x/.9)**2));Q.push(Math.abs(i)/n*12,s)}rows.push(l)}
  for(let r=0;r<rows.length-1;r++)for(let i=0;i<2*n;i++){const a=rows[r][i],b=rows[r][i+1],c=rows[r+1][i],d=rows[r+1][i+1];I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Q,2));g.setIndex(I);g.computeVertexNormals();return g}
// joins simple shapes into one; m: 1 dark plastic, 2 rubber, 3 rim metal, 4 bright metal, 5 brake caliper, 6 inside of the wheel house, 7 tail lamp, 8 body colour, 9 mirror glass
function join(list){const P=[],N=[],M=[],I=[];for(const[g0,m]of list){const g=g0.index?g0:g0,o=P.length/3,p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(q.getX(i),q.getY(i),q.getZ(i));M.push(m)}if(g.index)for(const i of g.index.array)I.push(o+i);else for(let i=0;i<p.count;i++)I.push(o+i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('mt',new THREE.Float32BufferAttribute(M,1));g.setIndex(I);return g}
const bx=(w,h,d,x,y,z,rx=0,ry=0,rz=0)=>new THREE.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
function wheel(lod){const seg=lod?18:48,l=[],prof=[[.205,-.118],[.30,-.132],[.334,-.118],[WR,-.085],[WR,.085],[.334,.118],[.30,.132],[.236,.122]].map(p=>new THREE.Vector2(p[0],p[1]));const ty=new THREE.LatheGeometry(prof,seg).rotateZ(-Math.PI/2);l.push([ty,2]);l.push([new THREE.LatheGeometry([[.236,.122],[.228,.118],[.216,.04],[.205,-.11]].map(p=>new THREE.Vector2(...p)),seg).rotateZ(-Math.PI/2),3]);l.push([new THREE.TorusGeometry(.232,.0075,6,seg).rotateY(Math.PI/2).translate(.121,0,0),4])
  if(lod){l.push([new THREE.CylinderGeometry(.22,.22,.02,18).rotateZ(Math.PI/2).translate(.08,0,0),3]);return join(l)}
  l.push([new THREE.CylinderGeometry(.172,.172,.022,40).rotateZ(Math.PI/2).translate(.015,0,0),4])
  // five double spokes that run out to the edge
  for(let i=0;i<5;i++)for(const s of[-1,1]){const h=new THREE.Shape();h.moveTo(-.017,.03);h.lineTo(.017,.03);h.lineTo(.0125,.226);h.lineTo(-.0125,.226);const g=new THREE.ExtrudeGeometry(h,{depth:.028,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1}).rotateY(Math.PI/2);const p=g.attributes.position;for(let k=0;k<p.count;k++)p.setX(k,p.getX(k)+.070+.030*Math.sin(Math.min(1,p.getY(k)/.226)*1.57));g.rotateX(s*.145+i*1.25664);g.computeVertexNormals();l.push([g,3])}
  l.push([new THREE.CylinderGeometry(.040,.046,.05,20).rotateZ(Math.PI/2).translate(.085,0,0),3]);l.push([new THREE.CylinderGeometry(.026,.026,.054,20).rotateZ(Math.PI/2).translate(.087,0,0),4]);return join(l)}
function label(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.translate(512,0);g.scale(-1,1);g.fillStyle='#000';g.fillRect(0,0,512,256);g.fillStyle='#f3f3ee';g.beginPath();g.roundRect(4,4,504,112,14);g.fill();g.strokeStyle='#111';g.lineWidth=4;g.beginPath();g.roundRect(10,10,492,100,10);g.stroke();g.fillStyle='#143c9c';g.beginPath();g.roundRect(12,12,44,96,8);g.fill();g.fillStyle='#ffd23c';for(let i=0;i<12;i++){g.beginPath();g.arc(34+Math.cos(i*.5236)*13,42+Math.sin(i*.5236)*13,2.3,0,7);g.fill()}g.fillStyle='#fff';g.font='900 24px Arial,sans-serif';g.textAlign='center';g.fillText('E',34,96);g.fillStyle='#14151a';g.font='900 84px Arial Narrow,Arial,sans-serif';g.fillText('ERG·05E',284,91,420)
  g.fillStyle='#fff';g.font='900 74px Arial,sans-serif';g.letterSpacing='26px';g.fillText('ERGYE',270,216,480);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t}
export function makeCarKit({U,FOG,CSH}){
  const map={value:null},HEAD=`uniform vec3 uUp,uP;uniform float uNite,uWet,uCov,uT;uniform vec4 uK;uniform vec3 uMu;uniform int uOff,uKeep;varying vec3 vN,vP,vL,vM;varying float vD,vQ;${FOG}${CSH}${REAL}${ENV}
    float H1(float p){return fract(sin(p*127.1)*43758.5);}float V1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(H1(i),H1(i+1.),f);}
    // the world in the paint: sky and clouds above, a tree line that streams past, the road below
    vec3 env(vec3 r,float ro){float e=dot(r,uUp);vec3 k=skyl(normalize(r+uUp*max(0.,.04-e)));float x=dot(r,uAx),z=dot(r,uAz),az=atan(z,x)*6.+uK.w*.13*x+uK.w*.13*z,h=.05+.15*V1(az)+.07*V1(az*2.7),t=1.-smoothstep(h-.02-ro*.3,h+.02+ro*.3,e);k=mix(k,vec3(.035,.050,.022)*(uRA*1.1+uRS*.16),t*.92);k=mix(k,vec3(.085,.083,.080)*(uRB*2.+uRA*.7+uRS*.42),smoothstep(.02+ro*.4,-.10-ro*.4,e));return k;}
    vec3 paint(vec3 al,vec3 n,vec3 v,float metal,float coat,float ro,float ao,float sh){vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.),F=.042+.95*pow(1.-nv,4.4);vec3 h=normalize(v+uRL);float nh=max(dot(n,h),0.),nl=max(dot(n,uRL),0.);
      vec3 o=lit(al*(1.-metal),n,vP,sh,ao);float g1=mix(9.,60.,1.-ro);o+=al*metal*(uRS*sh*nl*pow(nh,g1)*(g1+2.)*.075+env(normalize(mix(r,n,.45)),.6)*ao*(.35+.5*nv));
      o+=coat*(env(r,ro)*F*1.35*mix(.35,1.,ao)+uRS*sh*step(.001,nl)*(pow(nh,mix(900.,60.,ro))*mix(16.,1.2,ro)*(.25+F*3.)));return o;}`
  // damage: every dent has a place, a depth, a direction and a size. The skin is pushed in there and crumples
  const VS=`attribute float mt;uniform vec4 uDp[8],uDq[8];varying vec3 vN,vP,vL,vM;varying float vD,vQ;void main(){vL=position;vM=vec3(uv,mt);vec3 p=position;vQ=0.;vec3 o=vec3(0.);
    #ifndef WHOLE
    for(int i=0;i<8;i++){float d=uDp[i].w;if(d<=0.)continue;vec3 e=position-uDp[i].xyz;float k=exp(-dot(e,e)/(uDq[i].w*uDq[i].w)*1.8);o+=uDq[i].xyz*d*k;vQ+=k*min(1.,d*5.);}
    vec3 c=normalize(vec3(position.x/.85,position.y-.62,position.z/2.1)+1e-4);o-=c*max(dot(o,c),0.);o*=min(1.,.50/max(length(o),.001));vQ=min(vQ,1.);p+=o+.045*vQ*vec3(sin(p.y*41.+p.z*23.),sin(p.x*37.+p.z*31.),sin(p.y*29.+p.x*43.));
    #endif
    vec4 w=modelMatrix*vec4(p,1.);vN=mat3(modelMatrix)*normal;vP=w.xyz;vec4 m=viewMatrix*w;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`
  // uK: brake, reverse, lights on, metres driven
  const mats=col=>{const own={uDp:{value:Array.from({length:8},()=>new THREE.Vector4(0,0,0,0))},uDq:{value:Array.from({length:8},()=>new THREE.Vector4(0,0,1,1))},uMu:{value:new THREE.Vector3()},uP:{value:new THREE.Color(col)},uK:{value:new THREE.Vector4()},uOff:{value:0},uKeep:{value:-1},map}
    const body=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...own},vertexShader:VS,fragmentShader:`uniform sampler2D map;${HEAD}
    float bar(float v,float a,float b){float w=fwidth(v)+1e-5;return clamp((v-a)/w+.5,0.,1.)*clamp((b-v)/w+.5,0.,1.);}
    float sbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    float in0(float d){float w=fwidth(d)+1e-5;return clamp(.5-d/w,0.,1.);}
    // which part of the car a point belongs to: 0 front bumper, 1 rear bumper, 2 bonnet, 3 boot lid, 4 and 5 doors, 6 windscreen, 7 rear window, 8 and 9 side windows. In the part shader 10 and 11 mirrors, 12 to 15 wheels
    int reg(vec3 p,float t){float ax=abs(p.x),belt=.865+.035*smoothstep(.2,-1.2,p.z);if(p.z>1.02&&p.z<1.98&&p.y>.6&&ax<.665-.006*p.z*p.z)return 2;if(p.z>1.72&&p.y<.82)return 0;if(p.z<-1.76&&p.y>.80&&ax<.665)return 3;if(p.z<-1.95)return 1;
      if(t>9.18&&p.z>.33&&p.z<1.06&&p.y>.80)return 6;if(t>9.18&&p.z>-1.72&&p.z<-.72&&p.y>.9)return 7;if(t>7.10&&t<8.92&&p.z<.84-(p.y-.86)*1.55&&p.z>-1.50+(p.y-.88)*1.55)return p.x>0.?8:9;
      if(ax>.5&&p.y>.27&&p.y<belt&&p.z<.66-.10*smoothstep(.8,.3,p.y)&&p.z>-.60-.16*smoothstep(.55,.85,p.y))return p.x>0.?4:5;return -1;}
    void main(){vec3 p=vL;if(uMu.z>.5&&p.z<1.04)discard;if(uOff!=0||uKeep>=0){int id=reg(p,vM.x);if(uKeep>=0?id!=uKeep:id>=0&&((uOff>>id)&1)==1)discard;
        if(dot(normalize(vN),vP)>0.){vec3 q=normalize(-vN);float g=texture2D(uNz,p.zy*2.3).r;vec3 o=lit(vec3(.045,.045,.05)*(.5+g),q,vP,.35,.6);gl_FragColor=vec4(fog(tone(o),vD),1.);return;}}
      float t=vM.x,ax=abs(p.x),back=smoothstep(-2.185,-2.205,p.z);vec3 n=normalize(vN),v=normalize(-vP);
      // bent metal has facets, bare spots and dead lamps
      float dq=smoothstep(.06,.55,vQ),live=1.-smoothstep(.25,.5,vQ);if(dq>0.){vec3 fn=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(fn,n)<0.)fn=-fn;n=normalize(mix(n,fn,dq*.85));}
      vec2 sc=ax>.6?p.zy:p.xy;float s1=texture2D(uNz,sc*vec2(.35,1.9)).r,s2=texture2D(uNz,sc*vec2(.9,.7)+.3).g,bare=max(smoothstep(.50,.62,s1+dq*.30-.06)*smoothstep(.1,.5,vQ),smoothstep(.66,.70,s1+uMu.y*.10)*uMu.y*step(p.y,.95)),mud=uMu.x*smoothstep(.95,.10,p.y+(s2-.5)*.9)*smoothstep(.25,.75,s2+.35);if(dot(n,v)<0.)n=-n;
      // wheel openings
      float dR=length(vec2(p.z-(${AXR}),p.y-.352)),dF=length(vec2(p.z-${AXF},p.y-.352)),da=min(dR,dF);if(ax>.52&&da<.402&&p.y<.80)discard;
      float glass=0.,dark=0.,seam=0.,ao=smoothstep(.10,.55,p.y)*.55+.45;
      // side windows, windscreen, rear window, dark roof panel
      float belt=.865+.035*smoothstep(.2,-1.2,p.z),side=in0(max(7.10-t,t-8.92))*in0(max(p.z-(.84-(p.y-.86)*1.55),(-1.50+(p.y-.88)*1.55)-p.z)),post=bar(p.z,-.50,-.44);glass=max(glass,side*(1.-post));dark=max(dark,side*post);
      float ctr=in0(9.18-t);glass=max(glass,ctr*bar(p.z,.33,1.06)*step(.80,p.y));glass=max(glass,ctr*in0(max(-1.72-p.z,p.z+.72))*step(.9,p.y));float roof=in0(9.75-t)*bar(p.z,-.60,.22);dark=max(dark,ctr*bar(p.z,-.72,-.60)+0.);
      glass=max(glass,roof);
      // seams: doors, bonnet, boot lid, bumper
      float w1=.0035,fw=fwidth(p.z)+fwidth(p.y);if(ax>.5&&p.y>.25){float d1=abs(p.z-(.66-.10*smoothstep(.8,.3,p.y))),d2=abs(p.z+.60+.16*smoothstep(.55,.85,p.y));seam=max(1.-smoothstep(w1,w1+fw,d1),1.-smoothstep(w1,w1+fw,d2))*step(p.y,belt);seam=max(seam,(1.-smoothstep(w1,w1+fw,abs(p.y-.27)))*step(-.62,p.z)*step(p.z,.60));
        float hd=sbox(vec2(p.z+.40,p.y-.715),vec2(.085,.012),.012);seam=max(seam,(1.-smoothstep(.002,.002+fw,abs(hd)))*.8);}
      float bl=abs(ax-(.665-.03*p.z*p.z*.2));if(p.z>1.02&&p.y>.6)seam=max(seam,(1.-smoothstep(w1,w1+fwidth(p.x),bl))*step(p.z,1.98));if(p.z<-1.74&&p.y>.80)seam=max(seam,max((1.-smoothstep(w1,w1+fwidth(p.x),abs(ax-.665)))*step(-2.15,p.z),(1.-smoothstep(w1,w1+fwidth(p.z),abs(p.z+1.76)))*step(ax,.665)));
      float lip=smoothstep(.432,.402,da)*step(.52,ax)*step(p.y,.80);
      // the tail: one long lamp, the name, the plate in its recess, a dark diffuser
      vec3 em=vec3(0.);float lamp=0.;if(p.z<-1.98){float yb=p.y-(.765+.022*smoothstep(.45,.85,ax)),l=sbox(vec2(ax,yb),vec2(.845,.030),.028),lb=sbox(vec2(ax,yb),vec2(.862,.046),.040);dark=max(dark,in0(lb));lamp=in0(l);float rib=.72+.28*smoothstep(.2,.5,abs(fract(ax*26.)-.5)),core=smoothstep(.022,.0,abs(yb));float ends=smoothstep(.50,.56,ax);
          em+=lamp*vec3(1.,.035,.02)*(core*mix(.55,1.,ends)*rib*(1.1+1.8*uK.z)+uK.x*(.6+3.2*ends)*rib);em+=lamp*vec3(1.,.95,.85)*uK.y*step(ax,.50)*step(.42,ax)*2.2;
          float ref=in0(sbox(vec2(ax-.70,p.y-.40),vec2(.075,.012),.01));em+=ref*vec3(.35,.01,.0)*(.4+uK.x);dark=max(dark,ref);
          float yd=p.y-(.448+.075*smoothstep(.40,.88,ax));dark=max(dark,in0(yd));vec2 q=vec2(p.x,p.y-.575);float rc=sbox(q,vec2(.335,.088),.03);dark=max(dark,in0(rc)*.0);seam=max(seam,(1.-smoothstep(.003,.003+fwidth(rc),abs(rc)))*.7);ao*=mix(1.,.62,in0(rc)*smoothstep(-.02,.09,q.y));
          float pl=in0(sbox(q,vec2(.26,.056),.012));if(back>.0&&pl>0.){vec3 c=texture2D(map,vec2(.5+p.x/.53,.765+q.y/.112*.219)).rgb;vec3 o=lit(pow(c,vec3(2.2))*.72,n,vP,shade(vP,n),.9)+c*vec3(1.,.96,.88)*uK.z*.34;gl_FragColor=vec4(fog(tone(o),vD),1.);if(pl>.5)return;}
          float nm=texture2D(map,vec2(.5+p.x/.62,.235+(p.y-.688)/.085*.30)).r;if(back>.5&&ax<.29&&abs(p.y-.688)<.036){float k=smoothstep(.35,.65,nm);if(k>.01){vec3 o=paint(vec3(.62,.63,.65),n,v,.9,.5,.25,1.,shade(vP,n));gl_FragColor=vec4(fog(tone(o),vD),1.);if(k>.5)return;}}}
      // the front: slim lamps and a dark mouth
      if(p.z>1.6){float l=sbox(vec2(ax-.60,p.y-(.60+.10*(ax-.6))),vec2(.17,.026),.022);dark=max(dark,in0(l-.012));em+=in0(l)*vec3(1.,.97,.92)*(.8+4.*uK.z);dark=max(dark,in0(sbox(vec2(ax,p.y-.33),vec2(.62,.085),.05)));}
      float low=in0(p.y-.205);dark=max(dark,low);
      float sh=shade(vP,n);vec3 pc=pow(uP,vec3(2.2)),o;
      if(glass>.5){vec3 r=reflect(-v,n);float F=.06+.94*pow(1.-max(dot(n,v),0.),5.);vec3 ins=vec3(.012,.013,.015)*(uRA+uRS*.5);if(p.z<-.7&&t>9.)ins+=vec3(.02)*uRA*step(.5,fract(p.y*34.))*0.12;vec3 hv=normalize(v+uRL);o=ins+env(r,0.)*F*1.05+uRS*sh*pow(max(dot(n,hv),0.),1400.)*14.*(F*3.+.2);}
      else{float fl=H1(floor(p.x*900.)+floor(p.y*900.)*57.+floor(p.z*900.)*131.),sp=(1.-smoothstep(2.5,7.,vD));vec3 nf=normalize(n+(vec3(fl,fract(fl*7.),fract(fl*13.))-.5)*.035*sp);
        vec3 al=mix(pc,vec3(.013),dark);al=mix(al,vec3(.24,.24,.25)*(.5+s2),bare);al=mix(al,vec3(.15,.105,.06)*(.7+.6*s2),mud);dark=max(dark,mud);al*=1.-.35*dq;float bdk=min(1.,dark);al*=1.-.80*seam;ao*=1.-.45*seam;ao*=1.-.5*lip;ao*=mix(.62,1.,smoothstep(-.35,.6,dot(n,uUp)));o=paint(al,mix(nf,n,bdk),v,mix(.55,.0,bdk),mix(1.,.45,bdk)*(1.-.7*seam),mix(.0,.45,bdk),ao,sh);
        if(uCov>.01)o=mix(o,lit(vec3(.8,.84,.9),n,vP,sh,1.),uCov*smoothstep(.62,.9,dot(n,uUp))*.35);}
      if(glass>.5&&vQ>.12){float c1=abs(texture2D(uNz,sc*.8).r-.5),c2=abs(texture2D(uNz,sc*1.7+.4).g-.5);o+=vec3(.55)*(uRA+uRS*.3)*(1.-smoothstep(.0,.012,min(c1,c2)))*smoothstep(.12,.4,vQ);}
      em*=live;o+=em;gl_FragColor=vec4(fog(tone(o),vD),1.);}`})
    const part=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...own},vertexShader:VS,fragmentShader:`${HEAD}
    void main(){vec3 n=normalize(vN),v=normalize(-vP);if(dot(n,v)<0.)n=-n;float m=floor(vM.z+.5),sh=shade(vP,n);vec3 o;
      if(m>9.5){m-=10.;if(uMu.z>.5&&vL.z<1.)discard;}
      #ifndef WHOLE
      else if(uOff!=0||uKeep>=0){int id=-1;if(vL.y>.84&&abs(vL.x)>.74&&vL.z>.4&&vL.z<.75)id=vL.x>0.?10:11;else if(vL.z<-1.9&&vL.y<.5)id=1;else if(m>1.5&&m<5.5&&abs(vL.x)>.55)id=(vL.z>0.?12:14)+(vL.x>0.?1:0);if(uKeep>=0?id!=uKeep:id>=0&&((uOff>>id)&1)==1)discard;}
      #endif
      if(m<1.5)o=paint(vec3(.016),n,v,0.,.40,.5,.75,sh);
      else if(m<2.5){float r=length(vL.yz),a=atan(vL.y,vL.z);vec3 al=vec3(.020);if(r>.343){float g=step(.5,fract(a*22.+abs(vL.x)*5.))*.35+smoothstep(.012,.004,abs(abs(vL.x)-.030));al*=1.-.6*min(g,1.);}else al*=1.+.7*smoothstep(.004,.0,abs(r-.296))+.35*step(.72,fract(a*1.9))*smoothstep(.012,.006,abs(r-.27));al=mix(al,vec3(.10,.095,.085),.10);o=paint(al,n,v,0.,.22,.8,.8,sh);}
      else if(m<3.5)o=paint(vec3(.26,.27,.29)*mix(.35,1.,smoothstep(.02,.10,vL.x)),n,v,.85,.6,.28,.85,sh);
      else if(m<4.5)o=paint(vec3(.66,.67,.70),n,v,.95,.4,.2,.9,sh);
      else if(m<5.5)o=paint(vec3(.62,.03,.02),n,v,0.,.6,.2,.8,sh);
      else if(m<6.5)o=vec3(.004)*(uRA+.2);
      else if(m<7.5)o=paint(vec3(.10,.004,.004),n,v,0.,.8,.1,1.,sh)+vec3(1.,.04,.02)*(.25*uK.z+uK.x*3.4);
      else if(m<8.5)o=paint(pow(uP,vec3(2.2)),n,v,.42,1.,0.,.9,sh);
      else o=env(reflect(-v,n),0.)*.85;
      gl_FragColor=vec4(fog(tone(o),vD),1.);}`})
    const wh=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:part.uniforms,vertexShader:VS,fragmentShader:part.fragmentShader,defines:{WHOLE:1}});return{body,part,wh,own}}
  let G=null;const forms=()=>G??=(()=>{map.value=label();const ex=lod=>{const l=[];for(const s of[-1,1]){for(const z of[AXR,AXF]){l.push([new THREE.CylinderGeometry(.405,.405,.40,lod?10:22,1,true,-.35,Math.PI+.7).rotateY(-Math.PI/2).rotateZ(Math.PI/2).translate(s*.70,.352,z),6]);l.push([new THREE.CircleGeometry(.41,20,-.3,Math.PI+.6).rotateY(Math.PI/2).translate(s*.50,.352,z),6])}
          // mirrors
          l.push([new THREE.SphereGeometry(1,lod?8:18,lod?6:12).scale(.105,.062,.065).translate(s*.955,.945,.55),8]);l.push([bx(.17,.022,.05,s*.83,.91,.56,0,0,s*.12),1]);l.push([new THREE.CircleGeometry(1,20).scale(.085,.046,1).rotateY(Math.PI).translate(s*.955,.945,.480),9])
          if(lod)continue
          // exhaust: two pipes on each side
          for(const q of[.50,.625]){l.push([new THREE.CylinderGeometry(.052,.052,.16,26,1,true).rotateX(Math.PI/2).translate(s*q,.300,-2.225),4]);l.push([new THREE.TorusGeometry(.052,.006,8,28).translate(s*q,.300,-2.305),4]);l.push([new THREE.CircleGeometry(.050,24).rotateY(Math.PI).translate(s*q,.300,-2.215),6])}}
        l.push([bx(1.62,.10,3.9,0,.17,0),6]);if(lod){const w=wheel(1);const p=join(l),W2=[];for(const z of[AXR,AXF])for(const s of[-1,1])W2.push(w.clone().rotateY(s<0?Math.PI:0).translate(s*TRACK,WR,z));const P=[],N=[],M=[],I=[];for(const g of[p,...W2]){const o=P.length/3;for(const v of g.attributes.position.array)P.push(v);for(const v of g.attributes.normal.array)N.push(v);for(const v of g.attributes.mt.array)M.push(v);for(const v of g.index.array)I.push(o+v)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('mt',new THREE.Float32BufferAttribute(M,1));g.setIndex(I);return g}
        for(let i=-3;i<=3;i++)if(i)l.push([bx(.014,.115,.30,i*.112,.262,-2.10,.12),1]);l.push([bx(1.30,.022,.32,0,.208,-2.09,.14),1])
        // a small lip on the boot lid with the third brake lamp, and a wiperless clean roof fin
        const lip=new THREE.Shape();lip.moveTo(0,0);lip.lineTo(-.16,.055);lip.lineTo(-.165,.045);lip.lineTo(-.05,-.02);const w=new THREE.ExtrudeGeometry(lip,{depth:1.42,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:4}).translate(0,0,-.71).rotateY(-Math.PI/2);{const p=w.attributes.position;for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i));p.setY(i,p.getY(i)-.042*(x/.71)**2);p.setZ(i,p.getZ(i)+.09*(x/.71)**2)}w.computeVertexNormals()}l.push([bx(.40,.012,.02,0,1.222,-.752),7])
        l.push([new THREE.ConeGeometry(.032,.09,12).scale(.5,1,1.8).rotateX(-.55).translate(0,1.268,-.66),1]);return join(l)}
      const cal=join([[bx(.05,.20,.085,0,0,-.150,0,0,0),5]])
    // what you see when panels are gone: engine, radiator, bars, seats. +10: only then
    const guts=join([[bx(.60,.30,.60,0,.50,1.33),11],[bx(.44,.05,.48,0,.665,1.33),15],[bx(.16,.05,.46,.19,.66,1.33),13],[bx(1.05,.34,.06,0,.45,1.84),13],[bx(1.25,.11,.07,0,.42,1.96),14],[bx(1.30,.50,.04,0,.52,.97),11],[bx(.08,.12,1.1,.50,.34,1.42),13],[bx(.08,.12,1.1,-.50,.34,1.42),13],[bx(.20,.18,.28,.38,.52,1.58),11],[new THREE.CylinderGeometry(.09,.09,.22,14).translate(-.40,.52,1.55),14],
      ...[-.36,.36].flatMap(x=>[[bx(.44,.15,.48,x,.34,-.12),11],[bx(.44,.60,.13,x,.68,-.46,-.2),11],[bx(.10,.50,.015,x,.70,-.385,-.2),15]]),[bx(1.24,.18,.26,0,.72,.60),11],[bx(.20,.18,1.3,0,.28,-.02),11],[bx(1.15,.55,.04,0,.55,-.86),11],[bx(1.05,.04,.8,0,.46,-1.35),13],[bx(1.25,.11,.07,0,.50,-1.93),14],[new THREE.CylinderGeometry(.10,.10,.9,14).rotateZ(Math.PI/2).translate(0,.33,-1.80),14],[bx(.05,.05,1.2,.70,.30,0),13],[bx(.05,.05,1.2,-.70,.30,0),13]])
    return{guts,hi:skin(110,60),lo:skin(26,20),exHi:ex(0),exLo:ex(1),wHi:wheel(0),cal}})()
  // a loose piece of the car: the triangles around it, the shader cuts it out exactly
  const BOX=[[-1,1,0,.9,1.6,3],[-1,1,0,.95,-3,-1.85],[-.75,.75,.5,1.2,.92,2.08],[-.75,.75,.7,1.2,-3,-1.66],[.42,1.1,.2,.98,-.9,.76],[-1.1,-.42,.2,.98,-.9,.76]],MID=[[0,.42,1.95],[0,.55,-2.05],[0,.72,1.5],[0,.9,-1.95],[.89,.57,-.02],[-.89,.57,-.02]],subs={}
  const subset=(g,key,b)=>subs[key]??=(()=>{const p=g.attributes.position,I=g.index.array,o=[],inn=i=>{const x=p.getX(i),y=p.getY(i),z=p.getZ(i);return x>=b[0]&&x<=b[1]&&y>=b[2]&&y<=b[3]&&z>=b[4]&&z<=b[5]};for(let i=0;i<I.length;i+=3)if(inn(I[i])||inn(I[i+1])||inn(I[i+2]))o.push(I[i],I[i+1],I[i+2]);const q=new THREE.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(o);return q})()
  // a car: the detailed one you drive, or a simple parked one
  return function makeCar(col,lod=0){const g=forms(),m=mats(col),root=new THREE.Group(),tilt=new THREE.Group(),add=(geo,mt,to)=>{const o=new THREE.Mesh(geo,mt);o.so=2.6;o.frustumCulled=!!lod;to.add(o);return o};root.add(tilt);const b=add(lod?g.lo:g.hi,m.body,tilt);add(lod?g.exLo:g.exHi,m.part,tilt);const guts=add(g.guts,m.part,tilt);guts.visible=false
    const wheels=[];if(!lod)for(const[z,f]of[[AXF,1],[AXR,0]])for(const s of[-1,1]){const h=new THREE.Group(),sp=new THREE.Group();h.position.set(s*TRACK,WR,z);h.rotation.y=s<0?Math.PI:0;add(g.wHi,m.wh,sp);h.add(sp);add(g.cal,m.wh,h);root.add(h);wheels.push({h,sp,f,s})}
    const meshes=[];root.traverse(o=>o.isMesh&&meshes.push(o));return{root,tilt,wheels,meshes,K:m.own.uK.value,paint:c=>m.own.uP.value.set(c),mu:m.own.uMu.value,dents(l=[]){for(let i=0;i<8;i++){const d=l[i];if(d){m.own.uDp.value[i].set(...d.p,d.d);m.own.uDq.value[i].set(...d.w,d.r)}else m.own.uDp.value[i].w=0}},off(k=0){m.own.uOff.value=k;guts.visible=!!(k&1023);wheels.forEach((w,i)=>w.h.visible=!(k>>(12+i)&1))},
      // number i as an own object, its middle at the origin: {root, c where it was, thin the axis it lies flat on, r half its thickness}
      piece(i){const r=new THREE.Group(),keep=mt=>new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:mt.vertexShader,fragmentShader:mt.fragmentShader,uniforms:{...mt.uniforms,uP:{value:m.own.uP.value.clone()},uMu:{value:new THREE.Vector3(m.own.uMu.value.x,m.own.uMu.value.y,0)},uK:{value:new THREE.Vector4()},uOff:{value:0},uKeep:{value:i},uDp:{value:m.own.uDp.value.map(v=>v.clone())},uDq:{value:m.own.uDq.value.map(v=>v.clone())}}}),put=(geo,mt,c)=>{const o=new THREE.Mesh(geo,mt);o.so=2.6;o.frustumCulled=false;o.position.set(-c[0],-c[1],-c[2]);r.add(o)}
        if(i>11){const w=wheels[i-12],c=[w.s*TRACK,WR,w.f?AXF:AXR];put(g.wHi,m.wh,[0,0,0]);return{root:r,c,thin:[1,0,0],r:.13,round:1,flip:w.s<0}}
        const s=i===10?1:-1;if(i>9){const c=[s*.95,.945,.55];put(subset(g.exHi,i,s>0?[.7,1.2,.8,1.1,.35,.8]:[-1.2,-.7,.8,1.1,.35,.8]),keep(m.part),c);return{root:r,c,thin:[0,1,0],r:.06}}
        put(subset(g.hi,i,BOX[i]),keep(m.body),MID[i]);if(i===1)put(subset(g.exHi,'x1',[-1,1,0,.6,-3,-1.85]),keep(m.part),MID[1]);return{root:r,c:MID[i],thin:i<2?[0,0,1]:i<4?[0,1,0]:[1,0,0],r:i<2?.16:.09}},free(){m.body.dispose();m.part.dispose();m.wh.dispose()}}}}

/* ---------- the seat inside: drawn on its own over the finished picture, so it can sit right in front of the eye ---------- */
export const EYE=[.36,1.085,-.16]
export function makeCabin({U,FOG,CSH}){
  const uD={value:0},uP={value:new THREE.Color()},uG={value:new THREE.Vector4()},root=new THREE.Group()
  const mat=(frag,o={})=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,uD,uP,uG},vertexShader:`attribute float mt;varying vec3 vN,vP,vL;varying vec2 q;varying float m;void main(){vL=position;m=mt;q=uv;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform vec3 uUp,uP;uniform float uD,uNite;uniform vec4 uG;varying vec3 vN,vP,vL;varying vec2 q;varying float m;${FOG}${CSH}${REAL}`+frag,...o})
  const soft=mat(`void main(){vec3 n=normalize(vN),v=normalize(-vP);if(dot(n,v)<0.)n=-n;float g=texture2D(uNz,(vL.xy+vL.zx)*3.1).r,g2=texture2D(uNz,(vL.xz+vL.yy)*9.).g;vec3 al=m<1.5?vec3(.030,.031,.034):m<2.5?vec3(.055,.038,.028):m<3.5?vec3(.42,.43,.45):m<4.5?vec3(.42,.025,.015):m<5.5?vec3(.62,.50,.04):m<6.5?vec3(.16,.16,.165):pow(uP,vec3(2.2));al*=.70+.35*g+.25*g2;
      float up=dot(n,uUp)*.5+.5;vec3 o=al*(uRA*mix(.16,.85,up)+uRB*.25+uRS*(.05+.32*max(dot(n,uRL),0.)*smoothstep(.2,.9,vL.z)))+al*uNite*vec3(.25,.10,.06);vec3 h=normalize(v+uRL);float sp=m>2.5&&m<3.5?1.:.10;o+=sp*(uRA*.35*pow(1.-max(dot(n,v),0.),3.)+uRS*.4*pow(max(dot(n,h),0.),40.)*smoothstep(.2,.9,vL.z));gl_FragColor=vec4(tone(o),1.);}`)
  // two round dials: speed and revs. uG: speed in km/h, revs 0..1, brake, gear
  const face=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle='#07080a';g.fillRect(0,0,1024,512);g.textAlign='center';g.textBaseline='middle';for(const[cx,n,st,lab]of[[256,8,40,'km/h'],[768,8,1,'x1000']]){const gr=g.createRadialGradient(cx,256,60,cx,256,240);gr.addColorStop(0,'#15171c');gr.addColorStop(1,'#050608');g.fillStyle=gr;g.beginPath();g.arc(cx,256,240,0,7);g.fill();g.strokeStyle='#8d9199';g.lineWidth=8;g.stroke();for(let i=0;i<=n*2;i++){const a=(-225+270*i/(n*2))*Math.PI/180,b=i%2===0,hot=cx>500&&i>13;g.strokeStyle=hot?'#ff3b24':'#f4f4f0';g.lineWidth=b?9:4;g.beginPath();g.moveTo(cx+Math.cos(a)*226,256+Math.sin(a)*226);g.lineTo(cx+Math.cos(a)*(b?190:206),256+Math.sin(a)*(b?190:206));g.stroke();if(b){g.fillStyle=hot?'#ff3b24':'#fff';g.font=`900 ${n===8?48:36}px Arial`;g.fillText(i/2*st,cx+Math.cos(a)*152,256+Math.sin(a)*152)}}g.fillStyle='#aeb3bb';g.font='700 28px Arial';g.fillText(lab,cx,330)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t})()
  const dial=mat(`uniform sampler2D fc;void main(){vec2 u=q;vec3 c=texture2D(fc,u).rgb;float r=step(.5,u.x),t=r>.5?uG.y:min(uG.x/320.,1.);vec2 p=(vec2(fract(u.x*2.),u.y)-.5)*vec2(1.,1.);float a=radians(225.-270.*t);vec2 d=vec2(cos(a),sin(a));float l=dot(p,d),s=abs(dot(p,vec2(-d.y,d.x)));float w=fwidth(p.y);c=mix(c,vec3(1.,.22,.08)*1.1,(1.-smoothstep(.013,.013+w,s))*step(-.06,l)*step(l,.41));c=mix(c,vec3(.12),1.-smoothstep(.055,.055+w,length(p)));gl_FragColor=vec4(c*mix(.95,.80,uNite),1.);}`);dial.uniforms.fc={value:face}
  // cracks in the windscreen, more with every hard hit
  const glassM=mat(`float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float cr(vec2 p,vec2 c,float s,float k){vec2 d=p-c;float r=length(d),a=atan(d.y,d.x)/6.2832*s,i=floor(a+.5),w=fwidth(r)*1.1,o=0.;float an=(i+(H(vec2(i,s))-.5)*.7)/s*6.2832+.05*sin(r*34.+i)+.03*sin(r*71.+i*3.);float len=k*(.35+.9*H(vec2(i,s+3.)));vec2 e=vec2(cos(an),sin(an));o=(1.-smoothstep(w*.4,w*1.4,abs(dot(d,vec2(-e.y,e.x)))))*step(r,len)*step(0.,dot(d,e));float ri=abs(fract(r*13.+H(vec2(i,9.))*.8)-.5)/13.;o=max(o,(1.-smoothstep(w*.4,w*1.3,ri))*step(r,k*.38)*step(.35,H(vec2(i,floor(r*13.)))));return max(o,(1.-smoothstep(.010,.018,r)));}
    void main(){vec2 p=vec2(vL.x,vL.y*1.6);float a=0.;if(uD>.22)a=cr(p,vec2(-.32,1.66),13.,(uD-.18)*.8);if(uD>.5)a=max(a,cr(p,vec2(.16,1.86),11.,(uD-.46)*.9));if(uD>.75)a=max(a,cr(p,vec2(.52,1.62),12.,(uD-.7)*1.2));float gl=.035*smoothstep(1.,1.2,vL.y);gl_FragColor=vec4(tone((uRA+uRS*.25)*.9),a*.62+gl);}`,{transparent:true,depthWrite:false})
  const l=[],prof=(p,w,x=0)=>{const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(v=>new THREE.Vector2(v[0],v[1]))),{depth:w,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3}).translate(0,0,-w/2).rotateY(-Math.PI/2).translate(x,0,0);g.computeVertexNormals();return g}
  const bar=(a,b,w,h,m)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),L=d.length(),g=new THREE.CapsuleGeometry(1,2,4,12).scale(w,1,h);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)/2*L);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());g.computeVertexNormals();l.push([g,m])}
  l.push([prof([[1.12,.845],[.72,.872],[.56,.868],[.505,.835],[.515,.74],[.60,.60],[.78,.40],[1.12,.40]],1.50),1]);l.push([prof([[.506,.800],[.500,.800],[.498,.785],[.504,.785]],1.44),4])
  // hood over the dials, the screen in the middle, vents
  l.push([prof([[.70,.885],[.54,.952],[.475,.955],[.465,.944],[.53,.935],[.66,.86]],.40,.36),1]);l.push([bx(.30,.150,.022,-.02,.895,.545,.20),1]);for(const x of[-.62,-.44,.68]){l.push([new THREE.TorusGeometry(.036,.007,8,24).translate(x,.805,.500),3]);for(let i=-1;i<2;i++)l.push([bx(.066,.004,.012,x,.805+i*.016,.500),6])}
  for(const s of[-1,1]){bar([s*.745,.84,1.05],[s*.600,1.335,.255],.021,.032,1);bar([s*.600,1.335,.255],[s*.57,1.36,-.9],.020,.018,6);bar([s*.775,.835,1.0],[s*.79,.850,-1.0],.040,.030,1);l.push([bx(.05,.50,2.0,s*.80,.57,.0),1]);l.push([bx(.012,.018,.9,s*.768,.775,.10),4])}
  bar([-.60,1.335,.255],[.60,1.335,.255],.016,.020,6);l.push([bx(1.20,.014,1.3,0,1.362,-.38),6]);l.push([bx(.26,.012,.09,.36,1.325,.20,-.35),6])
  l.push([bx(1.5,.03,1.6,0,.30,.1),1]);l.push([bx(.24,.22,.95,0,.50,.02),1]);bar([-.0,.60,.12],[-.0,.735,.10],.012,.012,3);l.push([new THREE.SphereGeometry(.030,16,12).translate(0,.755,.10),4])
  bar([0,1.325,.270],[0,1.250,.285],.007,.007,1);l.push([new THREE.SphereGeometry(1,24,12).scale(.125,.036,.016).translate(0,1.235,.275),1])
  const fixed=new THREE.Mesh(join(l),soft);const dm=new THREE.Mesh(new THREE.PlaneGeometry(.31,.150).rotateY(Math.PI).rotateX(.20).translate(.36,.880,.532),dial),gm=new THREE.Mesh(new THREE.PlaneGeometry(1.40,.74,1,1).rotateX(1.10-Math.PI/2+.0).translate(0,1.09,.65),glassM);gm.renderOrder=3
  // the screen shows the car's health in five bars
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(.27,.125).rotateY(Math.PI).rotateX(.20).translate(-.02,.897,.532),mat(`void main(){vec2 u=q;vec3 c=mix(vec3(.02,.035,.06),vec3(.03,.07,.11),u.y);vec2 b=vec2(u.x*5.6-.3,u.y);float i=floor(b.x),on=step(i,4.99-uD*4.6)*step(0.,b.x)*step(b.x,5.);float h=.22+.11*i;vec2 f=vec2(fract(b.x),b.y);float k=step(.12,f.x)*step(f.x,.88)*step(.14,f.y)*step(f.y,.14+h)*step(0.,b.x)*step(b.x,5.);c=mix(c,mix(vec3(.12,.15,.19),mix(vec3(1.,.25,.15),vec3(.2,.95,.65),smoothstep(.95,.35,uD)),on),k);gl_FragColor=vec4(c*mix(.95,.75,uNite),1.);}`))
  // back of the mirror glass: sky and road, soft
  const mir=new THREE.Mesh(new THREE.CircleGeometry(1,28).scale(.112,.029,1).rotateY(Math.PI).translate(0,1.235,.257),mat(`void main(){float y=smoothstep(1.225,1.243,vL.y);gl_FragColor=vec4(mix(tone(vec3(.09)*(uRA+uRS*.4)),mix(uFog,vec3(.45,.62,.80)*(1.-.8*uNite),smoothstep(1.24,1.265,vL.y)),y)*.9,1.);}`))
  const wl=[],W0=new THREE.Group(),W1=new THREE.Group();wl.push([new THREE.TorusGeometry(.172,.0165,14,56),2]);for(const a of[0,Math.PI,-Math.PI/2])wl.push([bx(.135,.030,.010,.095,0,.012,0,.10).rotateZ(a),3]);wl.push([new THREE.CylinderGeometry(.052,.060,.034,28).rotateX(Math.PI/2),1]);wl.push([new THREE.CylinderGeometry(.020,.020,.042,20).rotateX(Math.PI/2),4]);wl.push([new THREE.TorusGeometry(.172,.0175,14,6,.16).rotateZ(Math.PI/2-.08),5])
  for(const s of[-1,1]){const h=new THREE.CapsuleGeometry(.027,.050,6,12).translate(s*.176,.015,-.004);wl.push([h,1]);for(let i=0;i<4;i++)wl.push([new THREE.CapsuleGeometry(.0098,.026,4,8).rotateZ(Math.PI/2).translate(s*.172,-.018+i*.021,-.022),1]);wl.push([new THREE.CapsuleGeometry(.0105,.030,4,8).rotateZ(s*-.5).translate(s*.152,.048,-.018),1]);wl.push([new THREE.CylinderGeometry(.026,.031,.034,14).rotateX(1.2).translate(s*.190,-.022,-.036),4])}
  const wm=new THREE.Mesh(join(wl),soft);W1.add(wm);W0.add(W1);W0.position.set(.36,.868,.335);W0.rotation.x=.38;root.add(fixed,dm,gm,scr,mir,W0);root.traverse(o=>{o.frustumCulled=false})
  return{root,wheel:W1,uD,uG,paint:c=>uP.value.set(c)}}
