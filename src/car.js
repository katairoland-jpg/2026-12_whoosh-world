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
function label(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.translate(512,0);g.scale(-1,1);g.fillStyle='#000';g.fillRect(0,0,512,256);g.fillStyle='#f3f3ee';g.beginPath();g.roundRect(4,4,504,112,14);g.fill();g.strokeStyle='#111';g.lineWidth=4;g.beginPath();g.roundRect(10,10,492,100,10);g.stroke();g.fillStyle='#143c9c';g.beginPath();g.roundRect(12,12,44,96,8);g.fill();g.fillStyle='#ffd23c';for(let i=0;i<12;i++){g.beginPath();g.arc(34+Math.cos(i*.5236)*13,42+Math.sin(i*.5236)*13,2.3,0,7);g.fill()}g.fillStyle='#fff';g.font='900 24px Arial,sans-serif';g.textAlign='center';g.fillText('W',34,96);g.fillStyle='#14151a';g.font='900 84px Arial Narrow,Arial,sans-serif';g.fillText('WHO·05H',284,91,420)
  g.fillStyle='#fff';g.font='900 74px Arial,sans-serif';g.letterSpacing='26px';g.fillText('WHOOSH',270,216,480);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t}
export function makeCarKit({U,FOG,CSH}){
  const map={value:null},HEAD=`uniform vec3 uUp,uP;uniform float uNite,uWet,uCov,uT;uniform vec4 uK;varying vec3 vN,vP,vL,vM;varying float vD;${FOG}${CSH}${REAL}${ENV}
    float H1(float p){return fract(sin(p*127.1)*43758.5);}float V1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(H1(i),H1(i+1.),f);}
    // the world in the paint: sky and clouds above, a tree line that streams past, the road below
    vec3 env(vec3 r,float ro){float e=dot(r,uUp);vec3 k=skyl(normalize(r+uUp*max(0.,.04-e)));float x=dot(r,uAx),z=dot(r,uAz),az=atan(z,x)*6.+uK.w*.13*x+uK.w*.13*z,h=.05+.15*V1(az)+.07*V1(az*2.7),t=1.-smoothstep(h-.02-ro*.3,h+.02+ro*.3,e);k=mix(k,vec3(.035,.050,.022)*(uRA*1.1+uRS*.16),t*.92);k=mix(k,vec3(.085,.083,.080)*(uRB*2.+uRA*.7+uRS*.42),smoothstep(.02+ro*.4,-.10-ro*.4,e));return k;}
    vec3 paint(vec3 al,vec3 n,vec3 v,float metal,float coat,float ro,float ao,float sh){vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.),F=.042+.95*pow(1.-nv,4.4);vec3 h=normalize(v+uRL);float nh=max(dot(n,h),0.),nl=max(dot(n,uRL),0.);
      vec3 o=lit(al*(1.-metal),n,vP,sh,ao);float g1=mix(9.,60.,1.-ro);o+=al*metal*(uRS*sh*nl*pow(nh,g1)*(g1+2.)*.075+env(normalize(mix(r,n,.45)),.6)*ao*(.35+.5*nv));
      o+=coat*(env(r,ro)*F*1.35*mix(.35,1.,ao)+uRS*sh*step(.001,nl)*(pow(nh,mix(900.,60.,ro))*mix(16.,1.2,ro)*(.25+F*3.)));return o;}`
  const VS=`attribute float mt;varying vec3 vN,vP,vL,vM;varying float vD;void main(){vL=position;vM=vec3(uv,mt);vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vP=w.xyz;vec4 m=viewMatrix*w;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`
  // uK: brake, reverse, lights on, metres driven
  const mats=col=>{const own={uP:{value:new THREE.Color(col)},uK:{value:new THREE.Vector4()},map}
    const body=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...own},vertexShader:VS,fragmentShader:`uniform sampler2D map;${HEAD}
    float bar(float v,float a,float b){float w=fwidth(v)+1e-5;return clamp((v-a)/w+.5,0.,1.)*clamp((b-v)/w+.5,0.,1.);}
    float sbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    float in0(float d){float w=fwidth(d)+1e-5;return clamp(.5-d/w,0.,1.);}
    void main(){vec3 p=vL;float t=vM.x,ax=abs(p.x),back=smoothstep(-2.185,-2.205,p.z);vec3 n=normalize(vN),v=normalize(-vP);if(dot(n,v)<0.)n=-n;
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
        vec3 al=mix(pc,vec3(.013),dark);float bdk=min(1.,dark);al*=1.-.80*seam;ao*=1.-.45*seam;ao*=1.-.5*lip;ao*=mix(.62,1.,smoothstep(-.35,.6,dot(n,uUp)));o=paint(al,mix(nf,n,bdk),v,mix(.55,.0,bdk),mix(1.,.45,bdk)*(1.-.7*seam),mix(.0,.45,bdk),ao,sh);
        if(uCov>.01)o=mix(o,lit(vec3(.8,.84,.9),n,vP,sh,1.),uCov*smoothstep(.62,.9,dot(n,uUp))*.35);}
      o+=em;gl_FragColor=vec4(fog(tone(o),vD),1.);}`})
    const part=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...own},vertexShader:VS,fragmentShader:`${HEAD}
    void main(){vec3 n=normalize(vN),v=normalize(-vP);if(dot(n,v)<0.)n=-n;float m=floor(vM.z+.5),sh=shade(vP,n);vec3 o;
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
    return{body,part,own}}
  let G=null;const forms=()=>G??=(()=>{map.value=label();const ex=lod=>{const l=[];for(const s of[-1,1]){for(const z of[AXR,AXF]){l.push([new THREE.CylinderGeometry(.405,.405,.40,lod?10:22,1,true,-.35,Math.PI+.7).rotateY(-Math.PI/2).rotateZ(Math.PI/2).translate(s*.70,.352,z),6]);l.push([new THREE.CircleGeometry(.41,20,-.3,Math.PI+.6).rotateY(Math.PI/2).translate(s*.50,.352,z),6])}
          // mirrors
          l.push([new THREE.SphereGeometry(1,lod?8:18,lod?6:12).scale(.105,.062,.065).translate(s*.955,.945,.55),8]);l.push([bx(.17,.022,.05,s*.83,.91,.56,0,0,s*.12),1]);l.push([new THREE.CircleGeometry(1,20).scale(.085,.046,1).rotateY(Math.PI).translate(s*.955,.945,.487),9])
          if(lod)continue
          // exhaust: two pipes on each side
          for(const q of[.50,.625]){l.push([new THREE.CylinderGeometry(.052,.052,.16,26,1,true).rotateX(Math.PI/2).translate(s*q,.300,-2.225),4]);l.push([new THREE.TorusGeometry(.052,.006,8,28).translate(s*q,.300,-2.305),4]);l.push([new THREE.CircleGeometry(.050,24).rotateY(Math.PI).translate(s*q,.300,-2.215),6])}}
        l.push([bx(1.62,.10,3.9,0,.17,0),6]);if(lod){const w=wheel(1);const p=join(l),W2=[];for(const z of[AXR,AXF])for(const s of[-1,1])W2.push(w.clone().rotateY(s<0?Math.PI:0).translate(s*TRACK,WR,z));const P=[],N=[],M=[],I=[];for(const g of[p,...W2]){const o=P.length/3;for(const v of g.attributes.position.array)P.push(v);for(const v of g.attributes.normal.array)N.push(v);for(const v of g.attributes.mt.array)M.push(v);for(const v of g.index.array)I.push(o+v)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('mt',new THREE.Float32BufferAttribute(M,1));g.setIndex(I);return g}
        for(let i=-3;i<=3;i++)if(i)l.push([bx(.014,.115,.30,i*.112,.262,-2.10,.12),1]);l.push([bx(1.30,.022,.32,0,.208,-2.09,.14),1])
        // a small lip on the boot lid with the third brake lamp, and a wiperless clean roof fin
        const lip=new THREE.Shape();lip.moveTo(0,0);lip.lineTo(-.16,.055);lip.lineTo(-.165,.045);lip.lineTo(-.05,-.02);const w=new THREE.ExtrudeGeometry(lip,{depth:1.42,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:4}).translate(0,0,-.71).rotateY(-Math.PI/2);{const p=w.attributes.position;for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i));p.setY(i,p.getY(i)-.042*(x/.71)**2);p.setZ(i,p.getZ(i)+.09*(x/.71)**2)}w.computeVertexNormals()}l.push([bx(.40,.012,.02,0,1.222,-.752),7])
        l.push([new THREE.ConeGeometry(.032,.09,12).scale(.5,1,1.8).rotateX(-.55).translate(0,1.268,-.66),1]);return join(l)}
      const cal=join([[bx(.05,.20,.085,0,0,-.150,0,0,0),5]]);return{hi:skin(110,60),lo:skin(26,20),exHi:ex(0),exLo:ex(1),wHi:wheel(0),cal}})()
  // a car: the detailed one you drive, or a simple parked one
  return function makeCar(col,lod=0){const g=forms(),m=mats(col),root=new THREE.Group(),tilt=new THREE.Group(),add=(geo,mt,to)=>{const o=new THREE.Mesh(geo,mt);o.so=2.6;o.frustumCulled=!!lod;to.add(o);return o};root.add(tilt);const b=add(lod?g.lo:g.hi,m.body,tilt);add(lod?g.exLo:g.exHi,m.part,tilt)
    const wheels=[];if(!lod)for(const[z,f]of[[AXF,1],[AXR,0]])for(const s of[-1,1]){const h=new THREE.Group(),sp=new THREE.Group();h.position.set(s*TRACK,WR,z);h.rotation.y=s<0?Math.PI:0;add(g.wHi,m.part,sp);h.add(sp);add(g.cal,m.part,h);root.add(h);wheels.push({h,sp,f,s})}
    const meshes=[];root.traverse(o=>o.isMesh&&meshes.push(o));return{root,tilt,wheels,meshes,K:m.own.uK.value,paint:c=>m.own.uP.value.set(c),free(){m.body.dispose();m.part.dispose()}}}}
