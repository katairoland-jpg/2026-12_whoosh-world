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
// wing mirrors: a smooth shell, open at the back, with a black frame and the glass in it. The glass is turned to the driver, and slightly round
const MIRR=[.955,.945,.55],glassN=(s,x,y)=>{const e=[.36,1.085,-.16],d=MIRR.map((v,i)=>v*(i?1:s)-e[i]),l=Math.hypot(...d),r=[.03*s,-.035,-1].map((v,i)=>v-d[i]/l),k=Math.hypot(...r);const n=[r[0]/k+x*.9,r[1]/k+y*.9,r[2]/k],m=Math.hypot(...n);return n.map(v=>v/m)}
const oval=a=>{const c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.abs(c)**.72*.104,Math.sign(s)*Math.abs(s)**.78*.061]}
function housing(s,lod){const P=[],I=[],n=lod?12:36,m=lod?4:10;for(let j=0;j<=m;j++){const t=j/m*Math.PI/2;for(let i=0;i<=n;i++){const[x,y]=oval(i/n*Math.PI*2),k=Math.max(.001,Math.cos(t))**.75;P.push(s*MIRR[0]+x*k,MIRR[1]+y*k+.006*Math.sin(t),.485+Math.sin(t)*.125)}}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
function pane(s,lod){const n=lod?12:36,disc=(k,z,nor)=>{const P=[s*MIRR[0],MIRR[1],z],N=[...nor(0,0)],I=[];for(let i=0;i<=n;i++){const[x,y]=oval(i/n*Math.PI*2);P.push(s*MIRR[0]+x*k,MIRR[1]+y*k,z);N.push(...nor(x*k,y*k));if(i)I.push(0,i,i+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g};return[[disc(.985,.487,()=>[0,0,-1]),1],[disc(.88,.4845,(x,y)=>glassN(s,x,y)),9]]}
function wheel(lod){const seg=lod?18:48,l=[],prof=[[.205,-.118],[.30,-.132],[.334,-.118],[WR,-.085],[WR,.085],[.334,.118],[.30,.132],[.236,.122]].map(p=>new THREE.Vector2(p[0],p[1]));const ty=new THREE.LatheGeometry(prof,seg).rotateZ(-Math.PI/2);l.push([ty,2]);l.push([new THREE.LatheGeometry([[.236,.122],[.228,.118],[.216,.04],[.205,-.11]].map(p=>new THREE.Vector2(...p)),seg).rotateZ(-Math.PI/2),3]);l.push([new THREE.TorusGeometry(.232,.0075,6,seg).rotateY(Math.PI/2).translate(.121,0,0),4])
  if(lod){l.push([new THREE.CylinderGeometry(.22,.22,.02,18).rotateZ(Math.PI/2).translate(.08,0,0),3]);return join(l)}
  l.push([new THREE.CylinderGeometry(.172,.172,.022,40).rotateZ(Math.PI/2).translate(.015,0,0),4])
  // five double spokes that run out to the edge
  for(let i=0;i<5;i++)for(const s of[-1,1]){const h=new THREE.Shape();h.moveTo(-.017,.03);h.lineTo(.017,.03);h.lineTo(.0125,.226);h.lineTo(-.0125,.226);const g=new THREE.ExtrudeGeometry(h,{depth:.028,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1}).rotateY(Math.PI/2);const p=g.attributes.position;for(let k=0;k<p.count;k++)p.setX(k,p.getX(k)+.070+.030*Math.sin(Math.min(1,p.getY(k)/.226)*1.57));g.rotateX(s*.145+i*1.25664);g.computeVertexNormals();l.push([g,3])}
  l.push([new THREE.CylinderGeometry(.040,.046,.05,20).rotateZ(Math.PI/2).translate(.085,0,0),3]);l.push([new THREE.CylinderGeometry(.026,.026,.054,20).rotateZ(Math.PI/2).translate(.087,0,0),4]);return join(l)}
// a Hungarian plate as issued since July 2022, 520 x 110 mm: blue band with the stars and H, two letters, the coat of arms, two letters, a dash, three digits. Number 000 is not given to any car
function label(){const c=document.createElement('canvas');c.width=1560;c.height=330;const g=c.getContext('2d');g.fillStyle='#f4f4f0';g.fillRect(0,0,1560,330);g.fillStyle='#123a9c';g.fillRect(0,0,132,330);g.fillStyle='#ffd21f';for(let i=0;i<12;i++){const x=68+Math.cos(i*.5236)*40,y=92+Math.sin(i*.5236)*40;g.beginPath();for(let k=0;k<10;k++){const a=k*.6283-1.5708,r=k%2?4:10;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill()}
  g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#fff';g.font='700 104px Arial,sans-serif';g.fillText('H',68,282)
  // letters 75 mm high, narrow like the real ones
  g.fillStyle='#101114';const put=(s,x,w)=>{g.save();g.font='700 314px Arial,sans-serif';const m=g.measureText(s);g.translate(x,278);g.scale(w/m.width,1);g.fillText(s,0,0);g.restore()};let x=222;for(const s of'AE'){put(s,x,142);x+=158}arms(g,x+4,164);x+=166;for(const s of'RG'){put(s,x,142);x+=158}g.fillRect(x-62,152,52,26);x+=76;for(const s of'000'){put(s,x,132);x+=150}
  g.strokeStyle='#101114';g.lineWidth=9;g.beginPath();g.roundRect(5,5,1550,320,30);g.stroke();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t}
// the small Hungarian coat of arms: red and silver bars, the double cross on three green hills, the crown with its leaning cross
function arms(g,cx,cy){g.save();g.translate(cx,cy);const path=()=>{g.beginPath();g.moveTo(-50,-46);g.lineTo(50,-46);g.lineTo(50,24);g.bezierCurveTo(50,70,18,86,0,104);g.bezierCurveTo(-18,86,-50,70,-50,24);g.closePath()};g.save();path();g.clip();g.fillStyle='#c8202f';g.fillRect(-52,-50,104,160);g.fillStyle='#f4f4f0';for(let i=0;i<4;i++)g.fillRect(-52,-28+i*37,52,18.5);g.fillStyle='#2f7d3b';for(const[x,y,r]of[[10,82,17],[43,82,17],[26,72,19]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.fillRect(0,80,52,40);g.fillStyle='#f4f4f0';g.fillRect(21,-32,10,90);g.fillRect(9,-16,34,9);g.fillRect(3,6,46,10);g.restore();path();g.strokeStyle='#101114';g.lineWidth=5;g.stroke();g.fillStyle='#d9a514';g.beginPath();g.moveTo(-36,-52);g.lineTo(-40,-78);g.quadraticCurveTo(0,-114,40,-78);g.lineTo(36,-52);g.closePath();g.fill();g.lineWidth=4;g.stroke();g.strokeStyle='#d9a514';g.lineWidth=6;g.beginPath();g.moveTo(3,-96);g.lineTo(11,-118);g.moveTo(0,-112);g.lineTo(16,-106);g.stroke();g.fillStyle='#c8202f';for(const x of[-22,0,22]){g.beginPath();g.arc(x,-62,5,0,7);g.fill()}g.restore()}
// the picture behind the car for the mirrors: mv, how a direction finds its place in it: uMv, and if there is one: uMk. drive.js draws it while you sit inside
export const REAR={mv:{value:null},uMv:{value:new THREE.Matrix4()},uMk:{value:0}}
export function makeCarKit({U,FOG,CSH}){
  const map={value:null},HEAD=`uniform vec3 uUp,uP;uniform float uNite,uWet,uCov,uT;uniform vec4 uK;uniform vec3 uMu;uniform int uOff,uKeep;varying vec3 vN,vP,vL,vM;varying float vD,vQ;${FOG}${CSH}${REAL}${ENV}
    float H1(float p){return fract(sin(p*127.1)*43758.5);}float V1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(H1(i),H1(i+1.),f);}
    // the world in the paint: sky and clouds above, a tree line that streams past, the road below
    vec3 env(vec3 r,float ro){float e=dot(r,uUp);vec3 k=skyl(normalize(r+uUp*max(0.,.04-e)));float x=dot(r,uAx),z=dot(r,uAz),az=atan(z,x)*6.+uK.w*.13*x+uK.w*.13*z,h=.05+.15*V1(az)+.07*V1(az*2.7),t=1.-smoothstep(h-.07-ro*.3,h+.07+ro*.3,e);k=mix(k,vec3(.035,.050,.022)*(uRA*1.1+uRS*.16),t*.92);k=mix(k,vec3(.085,.083,.080)*(uRB*2.+uRA*.7+uRS*.42),smoothstep(.02+ro*.4,-.10-ro*.4,e));return k;}
    vec3 paint(vec3 al,vec3 n,vec3 v,float metal,float coat,float ro,float ao,float sh){vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.),F=.042+.95*pow(1.-nv,4.4);vec3 h=normalize(v+uRL);float nh=max(dot(n,h),0.),nl=max(dot(n,uRL),0.);
      vec3 o=lit(al*(1.-metal),n,vP,sh,ao);float g1=mix(9.,60.,1.-ro);o+=al*metal*(uRS*sh*nl*pow(nh,g1)*(g1+2.)*.075+env(normalize(mix(r,n,.45)),.6)*ao*(.35+.5*nv));
      o+=coat*(env(r,ro)*F*1.35*mix(.35,1.,ao)+uRS*sh*step(.001,nl)*(pow(nh,mix(900.,60.,ro))*mix(16.,1.2,ro)*(.25+F*3.)));return o;}`
  // damage: every dent has a place, a depth, a direction and a size. The skin is pushed in there and crumples
  const VS=`attribute float mt;uniform vec4 uDp[12],uDq[12];varying vec3 vN,vP,vL,vM;varying float vD,vQ;void main(){vL=position;vM=vec3(uv,mt);vec3 p=position;vQ=0.;vec3 o=vec3(0.);
    #ifndef WHOLE
    for(int i=0;i<12;i++){float d=uDp[i].w;if(d<=0.)continue;vec3 e=position-uDp[i].xyz;float k=exp(-dot(e,e)/(uDq[i].w*uDq[i].w)*1.8);o+=uDq[i].xyz*d*k;vQ+=k*min(1.,d*5.);}
    vec3 c=normalize(vec3(position.x/.85,position.y-.62,position.z/2.1)+1e-4);o-=c*max(dot(o,c),0.);o*=min(1.,.50/max(length(o),.001));vQ=min(vQ,1.);p+=o+.032*vQ*vec3(sin(p.y*41.+p.z*23.),sin(p.x*37.+p.z*31.),sin(p.y*29.+p.x*43.));
    #endif
    vec4 w=modelMatrix*vec4(p,1.);vN=mat3(modelMatrix)*normal;vP=w.xyz;vec4 m=viewMatrix*w;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`
  // uK: brake, reverse, lights on, metres driven
  const mats=col=>{const own={uDp:{value:Array.from({length:12},()=>new THREE.Vector4(0,0,0,0))},uDq:{value:Array.from({length:12},()=>new THREE.Vector4(0,0,1,1))},uMu:{value:new THREE.Vector3()},uP:{value:new THREE.Color(col)},uK:{value:new THREE.Vector4()},uOff:{value:0},uKeep:{value:-1},map}
    const body=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...own},vertexShader:VS,fragmentShader:`uniform sampler2D map;${HEAD}
    float bar(float v,float a,float b){float w=fwidth(v)+1e-5;return clamp((v-a)/w+.5,0.,1.)*clamp((b-v)/w+.5,0.,1.);}
    float sbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    float in0(float d){float w=fwidth(d)+1e-5;return clamp(.5-d/w,0.,1.);}
    // which part of the car a point belongs to: 0 front bumper, 1 rear bumper, 2 bonnet, 3 boot lid, 4 and 5 doors, 6 windscreen, 7 rear window, 8 and 9 side windows. 16 and 17 front wings, 18 and 19 sills, 20 and 21 headlamps, 22 and 23 tail lamps, 24 front lip, 28 and 29 rear wings, 30 glass roof.
    // In the part shader 10 and 11 mirrors, 12 to 15 wheels, 25 diffuser, 26 and 27 exhausts. Even numbers are on the side x > 0, doors, windows, mirrors and wings alike
    int reg(vec3 p,float t){float ax=abs(p.x),belt=.865+.035*smoothstep(.2,-1.2,p.z);if(p.z>1.9&&abs(ax-.60)<.19&&abs(p.y-(.60+.10*(ax-.6)))<.042)return p.x>0.?20:21;if(p.z<-1.98&&ax>.42&&ax<.87&&abs(p.y-(.765+.022*smoothstep(.45,.85,ax)))<.050)return p.x>0.?22:23;if(p.z>1.55&&p.y<.235)return 24;if(p.z>1.02&&p.z<1.98&&p.y>.6&&ax<.665-.006*p.z*p.z)return 2;if(p.z>1.72&&p.y<.82)return 0;if(p.z<-1.76&&p.y>.80&&ax<.665)return 3;if(p.z<-1.95)return 1;
      if(t>9.18&&p.z>.33&&p.z<1.06&&p.y>.80)return 6;if(t>9.18&&p.z>-1.72&&p.z<-.72&&p.y>.9)return 7;if(t>7.10&&t<8.92&&p.z<.84-(p.y-.86)*1.55&&p.z>-1.50+(p.y-.88)*1.55)return p.x>0.?8:9;
      if(ax>.5&&p.y>.27&&p.y<belt&&p.z<.66-.10*smoothstep(.8,.3,p.y)&&p.z>-.60-.16*smoothstep(.55,.85,p.y))return p.x>0.?4:5;
      if(t>9.18&&p.z>=-.72&&p.z<=.33&&p.y>1.)return 30;if(ax>.5){if(p.y<=.27&&abs(p.z)<.88)return p.x>0.?18:19;if(p.z>.5&&p.z<=1.76&&p.y>.27&&p.y<.88)return p.x>0.?16:17;if(p.z<-.5&&p.y>.27&&p.y<belt+.02)return p.x>0.?28:29;}return -1;}
    // a flat plate, 520 x 110 mm, drawn straight from the front: u runs to the right of the one who reads it
    #define PLATE(X,Y) {vec2 k=vec2(X,Y);float e=sbox(k,vec2(.260,.055),.009),w=sbox(k-vec2(0.,-.004),vec2(.264,.059),.011);ao*=mix(.45,1.,smoothstep(-.002,.010,w));if(in0(e)>.5){vec3 c=pow(texture2D(map,vec2(.5)+k/vec2(.520,.110)).rgb,vec3(2.2)),f=n;float s=shade(vP,f);vec3 o=lit(c*.66,f,vP,s,.9)+c*vec3(1.,.95,.86)*uK.z*.30*step(p.z,0.)+uRS*s*.10*pow(max(dot(normalize(v+uRL),f),0.),40.);gl_FragColor=vec4(fog(tone(o),vD),1.);return;}}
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
      // the tail: one long lamp, the plate in its recess, a dark diffuser
      vec3 em=vec3(0.);float lamp=0.;if(p.z<-1.98){float yb=p.y-(.765+.022*smoothstep(.45,.85,ax)),l=sbox(vec2(ax,yb),vec2(.845,.030),.028),lb=sbox(vec2(ax,yb),vec2(.862,.046),.040);dark=max(dark,in0(lb));lamp=in0(l);float rib=.72+.28*smoothstep(.2,.5,abs(fract(ax*26.)-.5)),core=smoothstep(.022,.0,abs(yb));float ends=smoothstep(.50,.56,ax);
          em+=lamp*vec3(1.,.035,.02)*(core*mix(.55,1.,ends)*rib*(1.1+1.8*uK.z)+uK.x*(.6+3.2*ends)*rib);em+=lamp*vec3(1.,.95,.85)*uK.y*step(ax,.50)*step(.42,ax)*2.2;
          float ref=in0(sbox(vec2(ax-.70,p.y-.40),vec2(.075,.012),.01));em+=ref*vec3(.35,.01,.0)*(.4+uK.x);dark=max(dark,ref);
          float yd=p.y-(.448+.075*smoothstep(.40,.88,ax));dark=max(dark,in0(yd));vec2 q=vec2(p.x,p.y-.590);float rc=sbox(q,vec2(.325,.092),.03);seam=max(seam,(1.-smoothstep(.003,.003+fwidth(rc),abs(rc)))*.7);ao*=mix(1.,.62,in0(rc)*smoothstep(-.02,.09,q.y));if(back>.0)PLATE(-q.x,q.y);}
      // the front: slim lamps and a dark mouth
      if(p.z>1.6){float l=sbox(vec2(ax-.60,p.y-(.60+.10*(ax-.6))),vec2(.17,.026),.022);dark=max(dark,in0(l-.012));em+=in0(l)*vec3(1.,.97,.92)*(.8+4.*uK.z);dark=max(dark,in0(sbox(vec2(ax,p.y-.33),vec2(.62,.085),.05)));if(p.z>2.2)PLATE(p.x,p.y-.385);}
      float low=in0(p.y-.205);dark=max(dark,low);
      float sh=shade(vP,n);vec3 pc=pow(uP,vec3(2.2)),o;
      if(glass>.5){vec3 r=reflect(-v,n);float F=.06+.94*pow(1.-max(dot(n,v),0.),5.);vec3 ins=vec3(.012,.013,.015)*(uRA+uRS*.5);if(p.z<-.7&&t>9.)ins+=vec3(.02)*uRA*step(.5,fract(p.y*34.))*0.12;vec3 hv=normalize(v+uRL);o=ins+env(r,0.)*F*1.05+uRS*sh*pow(max(dot(n,hv),0.),1400.)*14.*(F*3.+.2);}
      else{float fl=H1(floor(p.x*900.)+floor(p.y*900.)*57.+floor(p.z*900.)*131.),sp=(1.-smoothstep(2.5,7.,vD));vec3 nf=normalize(n+(vec3(fl,fract(fl*7.),fract(fl*13.))-.5)*.035*sp);
        vec3 al=mix(pc,vec3(.013),dark);al=mix(al,vec3(.24,.24,.25)*(.5+s2),bare);al=mix(al,vec3(.15,.105,.06)*(.7+.6*s2),mud);dark=max(dark,mud);al*=1.-.35*dq;float bdk=min(1.,dark);al*=1.-.80*seam;ao*=1.-.45*seam;ao*=1.-.5*lip;ao*=mix(.62,1.,smoothstep(-.35,.6,dot(n,uUp)));o=paint(al,mix(nf,n,bdk),v,mix(.55,.0,bdk),mix(1.,.45,bdk)*(1.-.7*seam),mix(.0,.45,bdk),ao,sh);
        if(uCov>.01)o=mix(o,lit(vec3(.8,.84,.9),n,vP,sh,1.),uCov*smoothstep(.62,.9,dot(n,uUp))*.35);}
      if(glass>.5&&vQ>.12){float c1=abs(texture2D(uNz,sc*.8).r-.5),c2=abs(texture2D(uNz,sc*1.7+.4).g-.5);o+=vec3(.55)*(uRA+uRS*.3)*(1.-smoothstep(.0,.012,min(c1,c2)))*smoothstep(.12,.4,vQ);}
      em*=live;o+=em;gl_FragColor=vec4(fog(tone(o),vD),1.);}`})
    const part=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...own,...REAR},vertexShader:VS,fragmentShader:`uniform sampler2D mv;uniform mat4 uMv;uniform float uMk;${HEAD}
    void main(){vec3 n=normalize(vN),v=normalize(-vP);if(uMu.z>.5&&vL.y>1.1)discard;if(dot(n,v)<0.)n=-n;float m=floor(vM.z+.5),sh=shade(vP,n);vec3 o;
      if(m>9.5){m-=10.;if(uMu.z>.5&&vL.z<1.)discard;}
      #ifndef WHOLE
      else if(uOff!=0||uKeep>=0){int id=-1;if(vL.y>.84&&abs(vL.x)>.74&&vL.z>.4&&vL.z<.75)id=vL.x>0.?10:11;else if(vL.z<-1.9&&vL.y<.5)id=abs(vL.x)>.43&&vL.y>.235?vL.x>0.?26:27:25;else if(m>1.5&&m<5.5&&abs(vL.x)>.55)id=(vL.z>0.?12:14)+(vL.x>0.?1:0);if(uKeep>=0?id!=uKeep:id>=0&&((uOff>>id)&1)==1)discard;}
      #endif
      if(m<1.5)o=paint(vec3(.016),n,v,0.,.40,.5,.75,sh);
      else if(m<2.5){float r=length(vL.yz),a=atan(vL.y,vL.z);vec3 al=vec3(.020);if(r>.343){float g=step(.5,fract(a*22.+abs(vL.x)*5.))*.35+smoothstep(.012,.004,abs(abs(vL.x)-.030));al*=1.-.6*min(g,1.);}else al*=1.+.7*smoothstep(.004,.0,abs(r-.296))+.35*step(.72,fract(a*1.9))*smoothstep(.012,.006,abs(r-.27));al=mix(al,vec3(.10,.095,.085),.10);o=paint(al,n,v,0.,.22,.8,.8,sh);}
      else if(m<3.5)o=paint(vec3(.26,.27,.29)*mix(.35,1.,smoothstep(.02,.10,vL.x)),n,v,.85,.6,.28,.85,sh);
      else if(m<4.5)o=paint(vec3(.66,.67,.70),n,v,.95,.4,.2,.9,sh);
      else if(m<5.5)o=paint(vec3(.62,.03,.02),n,v,0.,.6,.2,.8,sh);
      else if(m<6.5)o=vec3(.004)*(uRA+.2);
      else if(m<7.5)o=paint(vec3(.10,.004,.004),n,v,0.,.8,.1,1.,sh)+vec3(1.,.04,.02)*(.25*uK.z+uK.x*3.4);
      else if(m<8.5)o=paint(pow(uP,vec3(2.2)),n,v,.42,1.,0.,.9,sh);
      else{vec3 r=reflect(-v,n);vec4 h=uMv*vec4(r,1.);vec2 u=h.xy/max(h.w,.001);o=env(r,0.)*.85;if(uMk>.5&&h.w>0.&&abs(u.x-.5)<.5&&abs(u.y-.5)<.5){gl_FragColor=vec4(texture2D(mv,u).rgb*vec3(.92,.96,.97),1.);return;}}
      gl_FragColor=vec4(fog(tone(o),vD),1.);}`})
    const wh=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:part.uniforms,vertexShader:VS,fragmentShader:part.fragmentShader,defines:{WHOLE:1}});return{body,part,wh,own}}
  let G=null;const forms=()=>G??=(()=>{map.value=label();const ex=lod=>{const l=[];for(const s of[-1,1]){for(const z of[AXR,AXF]){l.push([new THREE.CylinderGeometry(.405,.405,.40,lod?10:22,1,true,-.35,Math.PI+.7).rotateY(-Math.PI/2).rotateZ(Math.PI/2).translate(s*.70,.352,z),6]);l.push([new THREE.CircleGeometry(.41,20,-.3,Math.PI+.6).rotateY(Math.PI/2).translate(s*.50,.352,z),6])}
          // mirrors
          l.push([housing(s,lod),8]);l.push([bx(.17,.022,.05,s*.83,.905,.56,0,0,s*.12),1]);l.push(...pane(s,lod))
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
  // the later parts: box on the side x > 0, middle, the axis they lie flat on, half the thickness, 1: cut from the small parts, not from the skin
  const MORE={16:[[.42,1.1,.2,.95,.4,1.9],[.89,.62,1.2],[1,0,0],.07],18:[[.4,1.1,.05,.36,-1,1],[.86,.21,0],[0,1,0],.05],20:[[.35,.85,.5,.72,1.75,3],[.60,.60,2.08],[0,0,1],.06],22:[[.35,.95,.66,.88,-3,-1.85],[.65,.775,-2.2],[0,0,1],.05],24:[[-1,1,0,.32,1.4,3],[0,.19,2.0],[0,1,0],.05],25:[[-1,1,0,.5,-3,-1.85],[0,.24,-2.1],[0,1,0],.06,1],26:[[.4,.72,.15,.42,-3,-1.85],[.56,.30,-2.24],[0,1,0],.06,1],28:[[.42,1.1,.2,1.0,-2.15,-.4],[.91,.66,-1.25],[1,0,0],.08]}
  const subset=(g,key,b)=>subs[key]??=(()=>{const p=g.attributes.position,I=g.index.array,o=[],inn=i=>{const x=p.getX(i),y=p.getY(i),z=p.getZ(i);return x>=b[0]&&x<=b[1]&&y>=b[2]&&y<=b[3]&&z>=b[4]&&z<=b[5]};for(let i=0;i<I.length;i+=3)if(inn(I[i])||inn(I[i+1])||inn(I[i+2]))o.push(I[i],I[i+1],I[i+2]);const q=new THREE.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(o);return q})()
  // a car: the detailed one you drive, or a simple parked one
  return function makeCar(col,lod=0){const g=forms(),m=mats(col),root=new THREE.Group(),tilt=new THREE.Group(),add=(geo,mt,to)=>{const o=new THREE.Mesh(geo,mt);o.so=2.6;o.frustumCulled=!!lod;to.add(o);return o};root.add(tilt);const b=add(lod?g.lo:g.hi,m.body,tilt);add(lod?g.exLo:g.exHi,m.part,tilt);const guts=add(g.guts,m.part,tilt);guts.visible=false
    const wheels=[];if(!lod)for(const[z,f]of[[AXF,1],[AXR,0]])for(const s of[-1,1]){const h=new THREE.Group(),sp=new THREE.Group();h.position.set(s*TRACK,WR,z);h.rotation.y=s<0?Math.PI:0;add(g.wHi,m.wh,sp);h.add(sp);add(g.cal,m.wh,h);root.add(h);wheels.push({h,sp,f,s})}
    const meshes=[];root.traverse(o=>o.isMesh&&meshes.push(o));return{root,tilt,wheels,meshes,K:m.own.uK.value,paint:c=>m.own.uP.value.set(c),mu:m.own.uMu.value,dents(l=[]){for(let i=0;i<12;i++){const d=l[i];if(d){m.own.uDp.value[i].set(...d.p,d.d);m.own.uDq.value[i].set(...d.w,d.r)}else m.own.uDp.value[i].w=0}},off(k=0){m.own.uOff.value=k;guts.visible=!!(k&~(15<<12|3<<10|7<<25));wheels.forEach((w,i)=>w.h.visible=!(k>>(12+i)&1))},
      // number i as an own object, its middle at the origin: {root, c where it was, thin the axis it lies flat on, r half its thickness}
      piece(i){const r=new THREE.Group(),keep=mt=>new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:mt.vertexShader,fragmentShader:mt.fragmentShader,uniforms:{...mt.uniforms,uP:{value:m.own.uP.value.clone()},uMu:{value:new THREE.Vector3(m.own.uMu.value.x,m.own.uMu.value.y,0)},uK:{value:new THREE.Vector4()},uOff:{value:0},uKeep:{value:i},uDp:{value:m.own.uDp.value.map(v=>v.clone())},uDq:{value:m.own.uDq.value.map(v=>v.clone())}}}),put=(geo,mt,c)=>{const o=new THREE.Mesh(geo,mt);o.so=2.6;o.frustumCulled=false;o.position.set(-c[0],-c[1],-c[2]);r.add(o)}
        if(i>11&&i<16){const w=wheels[i-12],c=[w.s*TRACK,WR,w.f?AXF:AXR];put(g.wHi,m.wh,[0,0,0]);return{root:r,c,thin:[1,0,0],r:.13,round:1,flip:w.s<0}}
        const s=i===10?1:-1;if(i>9&&i<12){const c=[s*.95,.945,.55];put(subset(g.exHi,i,s>0?[.7,1.2,.8,1.1,.35,.8]:[-1.2,-.7,.8,1.1,.35,.8]),keep(m.part),c);return{root:r,c,thin:[0,1,0],r:.06}}
        if(i>15){const odd=i!==25&&i&1,q=MORE[odd?i-1:i],b=odd?[-q[0][1],-q[0][0],...q[0].slice(2)]:q[0],c=odd?[-q[1][0],q[1][1],q[1][2]]:q[1];put(subset(q[4]?g.exHi:g.hi,i,b),keep(q[4]?m.part:m.body),c);return{root:r,c,thin:q[2],r:q[3]}}
        put(subset(g.hi,i,BOX[i]),keep(m.body),MID[i]);return{root:r,c:MID[i],thin:i<2?[0,0,1]:i<4?[0,1,0]:[1,0,0],r:i<2?.16:.09}},free(){m.body.dispose();m.part.dispose();m.wh.dispose()}}}}

/* ---------- the driver's eye, the cabin around it is in cabin.js ---------- */
export const EYE=[.36,1.085,-.16]
