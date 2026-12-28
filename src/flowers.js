import * as THREE from 'three'
import {REAL} from './real.js'
import {L} from './i18n.js'
import {R as RAD,EX,DEG,dirOf,basisOf} from './geo.js'
// Flower meadows of the real-looking world. All flowers around you are one draw call: 6 triangles each, no list of positions.
// The grid of flowers walks with you, and everything about one flower (place, kind, size, turn) comes from a hash of its cell, so it is always the same flower.
// Far away fewer flowers stand, but bigger ones. A small picture of the ground from above tells how high the ground is and where it is green.
// name, Hungarian, scientific, how it is drawn, colours, [height, width, head size, height of the head 0..1], wind
const F=[
['Common poppy','Pipacs','Papaver rhoeas','cup','#e0301e','#1d1420',[.52,.20,.120,.95],1.2],
['Cornflower','Búzavirág','Centaurea cyanus','fringe','#3d63dd','#5a2f9a',[.55,.18,.075,.96],1],
['Oxeye daisy','Réti margaréta','Leucanthemum vulgare','daisy','#fbfaf4','#f0b81c',[.50,.17,.085,.96],.9],
['Common dandelion','Pongyola pitypang','Taraxacum officinale','fringe','#f7c81e','#e59a10',[.20,.24,.070,.93],.6],
['Meadow clary','Mezei zsálya','Salvia pratensis','spike','#5b47c4','#3a2a86',[.56,.20,0,.9],.8],
['Meadow buttercup','Réti boglárka','Ranunculus acris','cup5','#f8d21c','#d9a80c',[.52,.20,.050,.96],1.1],
['Red clover','Réti here','Trifolium pratense','ball','#c4588f','#8f3a6a',[.30,.22,.050,.94],.6],
['Yarrow','Közönséges cickafark','Achillea millefolium','umbel','#f3efe4','#d9d2b8',[.50,.18,.100,.96],.8],
['Harebell','Kereklevelű harangvirág','Campanula rotundifolia','bell','#7a7fe0','#5a5cc0',[.34,.20,0,.9],1.4],
['Edelweiss','Havasi gyopár','Leontopodium nivale','star','#f4f3e8','#d8cf8a',[.16,.16,.075,.93],.4],
['Stemless gentian','Szártalan tárnics','Gentiana acaulis','cup5','#1f3fc4','#0c1c70',[.12,.15,.065,.92],.3],
['Common lavender','Közönséges levendula','Lavandula angustifolia','spike','#8a6fd0','#6a4fb0',[.50,.24,0,.9],.7],
['Black-eyed Susan','Borzas kúpvirág','Rudbeckia hirta','daisy','#f4b016','#3a2014',[.60,.18,.095,.96],.9],
['Wild lupine','Évelő csillagfürt','Lupinus perennis','spike','#5e62cf','#a9a4ea',[.62,.24,0,.9],.7],
['Purple coneflower','Bíbor kasvirág','Echinacea purpurea','daisy','#c95fa6','#a3501c',[.72,.20,.105,.96],.8],
['Golden everlasting','Szalmarózsa','Xerochrysum bracteatum','daisy','#f3c220','#c98410',[.50,.18,.075,.96],.7]]
// which ones grow where: [test, kinds, how many]
const WHERE=(la,lo,h)=>{const eu=lo>-12&&lo<60;if(eu&&la>=36&&h>1500)return[[9,10,8,2,7],.8];if(eu&&la>=43)return[[0,1,2,4,5,6,7,3,8],1];if(eu&&la>=32)return[[0,11,2,3,7],.75];if(lo>-130&&lo<-55&&la>27&&la<62)return[[12,13,14,7,2,6],.9];if(lo>112&&lo<155&&la<-18)return[[15],.6];if(lo>=60&&lo<150&&la>32&&la<62)return[[3,6,8],.55];return null}

/* ---------- the pictures: left half the plant from the side, right half the flower from above ---------- */
function paint(f,S){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true}),[,,,k,a,b]=f,rn=(()=>{let s=k.length*7+f[0].length*13;return()=>(s=(s*16807+11)%2147483647)/2147483647})(),W=S/2,green=['#5d8a34','#6f9c3e','#4c7730'];g.lineCap='round'
  const shade=(h,d)=>{const n=parseInt(h.slice(1),16),q=(h[0]==='#'?[n>>16,n>>8&255,n&255]:h.match(/\d+/g).map(Number)).map(v=>Math.max(0,Math.min(255,v*d|0)));return`rgb(${q})`},leaf=(x,y,an,l,w,co)=>{g.save();g.translate(x,y);g.rotate(an);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.5,0,-l);g.quadraticCurveTo(-w,-l*.5,0,0);g.fillStyle=co;g.fill();g.restore()}
  const petal=(x,y,an,l,w,co,tip=0)=>{g.save();g.translate(x,y);g.rotate(an);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(w,-l*.35,w,-l*(tip?.75:1.05),0,-l);g.bezierCurveTo(-w,-l*(tip?.75:1.05),-w,-l*.35,0,0);const q=g.createLinearGradient(0,0,0,-l);q.addColorStop(0,shade(co,.72));q.addColorStop(.6,co);q.addColorStop(1,shade(co,1.08));g.fillStyle=q;g.fill();g.restore()},disc=(x,y,r,co)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=co;g.fill()}
  // side
  const m=W/2,top=S*.09,sw=S*.016;const stem=(x0,x1,y1)=>{g.beginPath();g.moveTo(x0,S*.985);g.quadraticCurveTo(x0+(rn()-.5)*W*.2,S*.6,x1,y1);g.strokeStyle=green[0];g.lineWidth=sw;g.stroke()}
  const heads=k==='spike'?[[m,top],[m-W*.24,S*.26],[m+W*.26,S*.20]]:k==='cup5'||k==='umbel'||k==='bell'?[[m,top],[m-W*.22,S*.24],[m+W*.22,S*.19]]:[[m,top],[m+W*.22,S*.36]];for(const[x,y]of heads)stem(m+(x-m)*.12,x,y+S*.02)
  for(let i=0;i<7;i++){const s=i%2?1:-1,y=S*(.97-i*.075);leaf(m+s*W*.02,y,s*(.55+.45*rn()),S*(.24-i*.018),W*.055,green[i%3])}for(let i=0;i<5;i++)leaf(m,S*.985,(i-2)*.42,S*(.26+.12*rn()),W*.035,green[(i+1)%3])
  heads.forEach(([x,y],i)=>{const r=W*(i?.13:.19);if(k==='daisy'||k==='star'){for(let j=0;j<9;j++)petal(x,y,(j-4)*.36,r*(1.02-.03*Math.abs(j-4)),r*.19,a,k==='star');g.beginPath();g.ellipse(x,y-r*.1,r*.34,r*.22,0,0,7);g.fillStyle=b;g.fill()}
    else if(k==='cup'||k==='cup5'){for(const q of[-.75,.75,-.25,.25])petal(x,y+r*.25,q,r*1.15,r*.62,shade(a,q*q>.2?.86:1))}
    else if(k==='fringe'){for(let j=0;j<17;j++)petal(x,y+r*.1,(j-8)*.19,r*(.8+.3*rn()),r*.10,j%2?a:shade(a,.85));g.beginPath();g.ellipse(x,y+r*.25,r*.30,r*.34,0,0,7);g.fillStyle=green[2];g.fill()}
    else if(k==='ball'){for(let j=0;j<44;j++){const an=rn()*6.28,q=Math.sqrt(rn())*r*.62;petal(x+Math.cos(an)*q,y+Math.sin(an)*q*.9,Math.atan2(Math.cos(an),-Math.sin(an))*.7,r*.42,r*.09,j%3?a:shade(a,1.2))}}
    else if(k==='umbel'){for(let j=0;j<26;j++){const q=(rn()-.5)*2;disc(x+q*r*1.1,y+q*q*r*.32+rn()*r*.2,r*.13,rn()>.3?a:b)}for(let j=-2;j<3;j++){g.beginPath();g.moveTo(x,y+r*.8);g.lineTo(x+j*r*.45,y+r*.25);g.lineWidth=sw*.6;g.stroke()}}
    else if(k==='bell'){for(const s of[-1,1]){const bx=x+s*r*.45,by=y+r*.3+(s>0?r*.5:0);g.beginPath();g.moveTo(bx-r*.12,by);g.quadraticCurveTo(bx-r*.45,by+r*.55,bx-r*.52,by+r*.95);g.lineTo(bx-r*.2,by+r*.78);g.lineTo(bx,by+r*1.02);g.lineTo(bx+r*.2,by+r*.78);g.lineTo(bx+r*.52,by+r*.95);g.quadraticCurveTo(bx+r*.45,by+r*.55,bx+r*.12,by);g.closePath();g.fillStyle=s>0?a:shade(a,.85);g.fill()}}
    else if(k==='spike'){const h=S*(i?.30:.46);for(let q=0;q<1;q+=.045)for(const s of[-1,0,1])petal(x+s*r*.13*(1-q*.55),y+h*(1-q),s*1.05+(rn()-.5)*.3,r*(.40-.24*q),r*.13,rn()>.25?a:b)}})
  // from above
  const cx=W*1.5,cy=S*.5,r=W*.42;if(k==='daisy'||k==='star'){const n=k==='star'?8:f[0]==='Oxeye daisy'?18:13;for(let j=0;j<n;j++)petal(cx,cy,j/n*6.283+(rn()-.5)*.08,r*(k==='star'?.75+.25*(j%2):.95+.05*rn()),r*(k==='star'?.22:f[0]==='Golden everlasting'?.24:.19),j%2?a:shade(a,.93),k==='star');disc(cx,cy,r*.30,b);for(let j=0;j<40;j++){const an=j*2.4,q=Math.sqrt(j/40)*r*.27;disc(cx+Math.cos(an)*q,cy+Math.sin(an)*q,r*.028,shade(b,1.25))}}
  else if(k==='cup'){for(let j=0;j<4;j++)petal(cx,cy,j*1.571+.3,r,r*.80,shade(a,j%2?1:.88));for(let j=0;j<4;j++)petal(cx,cy,j*1.571+.3,r*.38,r*.16,b);disc(cx,cy,r*.13,'#7f8a50')}
  else if(k==='cup5'){for(let j=0;j<5;j++)petal(cx,cy,j*1.2566,r*.95,r*.50,shade(a,j%2?1:.92));disc(cx,cy,r*.20,b)}
  else if(k==='fringe'){for(let j=0;j<46;j++)petal(cx,cy,j*2.4,r*(1-.012*j),r*.11,j%2?a:shade(a,.86));disc(cx,cy,r*.16,b)}
  else for(let j=0;j<90;j++){const an=j*2.4,q=Math.sqrt(j/90)*r*.9;disc(cx+Math.cos(an)*q,cy+Math.sin(an)*q,r*(k==='umbel'?.10:.13),j%3?a:shade(b,1.1))}
  // the colour runs on under the empty parts, or far flowers would get dark rims
  const im=g.getImageData(0,0,S,S),d=im.data;let lv=[{w:S,p:Float32Array.from({length:S*S*4},(_,i)=>i%4===3?d[i]/255:d[i]*d[i|3]/255)}];while(lv[0].w>1){const{w,p}=lv[0],n=w/2,q=new Float32Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let e=0;e<4;e++)q[(y*n+x)*4+e]=(p[(y*2*w+x*2)*4+e]+p[(y*2*w+x*2+1)*4+e]+p[((y*2+1)*w+x*2)*4+e]+p[((y*2+1)*w+x*2+1)*4+e])/4;lv.unshift({w:n,p:q})}
  const out=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=((S-1-y)*S+x)*4,i=(y*S+x)*4;let j=lv.length-1,X=x,Y=y;while(j>0&&lv[j].p[(Y*lv[j].w+X)*4+3]<.03){j--;X>>=1;Y>>=1}const p=lv[j].p,q=(Y*lv[j].w+X)*4,al=Math.max(.001,p[q+3]);for(let e=0;e<3;e++)out[o+e]=Math.min(255,p[q+e]/al);out[o+3]=d[i+3]}return out}

// the plant alone on a light ground, for the card
function portrait(k){const S=256,c=document.createElement('canvas');c.width=200;c.height=150;const t=document.createElement('canvas');t.width=t.height=S;const d=paint(F[k],S),im=new ImageData(S,S);for(let y=0;y<S;y++)im.data.set(d.subarray((S-1-y)*S*4,(S-y)*S*4),y*S*4);t.getContext('2d').putImageData(im,0,0);const g=c.getContext('2d');g.fillStyle='#dcefc4';g.fillRect(0,0,200,150);g.imageSmoothingQuality='high';const one=F[k][6][2]<.01;g.drawImage(t,0,0,S/2,S,one?64:14,4,72,144);if(!one)g.drawImage(t,S/2,S/4,S/2,S/2,92,22,102,102);return c.toDataURL()}

const M=1024,H=x=>{x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);return(x^x>>>16)>>>0},rnd=(x,y,k)=>(H(((x&1023)|(y&1023)<<10|k<<20)|0)>>>8)/16777216
const lerp=(a,b,t)=>a+(b-a)*t,noise=(x,y,k)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(a,b)=>rnd(a&127,b&127,k);return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v)},ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
export function makeFlowers({ren,U,FOG,LOW,S,groundAt}){
  // rings: space between flowers, flowers per side, size, from, to in metres
  const B=LOW?[[.60,64,1,0,17],[1.45,70,1.7,14,50],[3.7,68,3.6,42,125]]:[[.44,124,1,0,25],[1.05,156,1.75,20,78],[2.9,160,3.8,64,225]],count=B.reduce((s,b)=>s+b[1]*b[1],0),SIZE=LOW?256:512,SPAN=LOW?256:460,TS=LOW?128:256
  const g=new THREE.InstancedBufferGeometry(),c=[],ix=[];for(let k=0;k<3;k++){for(const[u,v]of[[0,0],[1,0],[1,1],[0,1]])c.push(k,u,v);const o=k*4;ix.push(o,o+1,o+2,o,o+2,o+3)}g.setAttribute('position',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.instanceCount=count
  const V4=a=>new THREE.Vector4(...a),un={tex:{value:null},gm:{value:null},Bd:{value:B.map((b,i)=>V4([b[0],b[1],b[2],B.slice(0,i).reduce((s,q)=>s+q[1]*q[1],0)]))},Rg:{value:B.map(b=>new THREE.Vector2(b[3],b[4]))},Ce:{value:B.map(()=>new THREE.Vector2())},Fr:{value:B.map(()=>new THREE.Vector2())},Og:{value:new THREE.Vector2()},Mc:{value:new THREE.Vector3(0,0,SPAN)},Bs:{value:new THREE.Vector3()},Ae:{value:new THREE.Vector3()},An:{value:new THREE.Vector3()},Au:{value:new THREE.Vector3()},T0:{value:F.map(f=>V4(f[6]))},Wd:{value:F.map(f=>f[7])},Pal:{value:new Int32Array(10)},Pn:{value:0},Den:{value:0},Ho:{value:new THREE.Vector4()}}
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...un},vertexShader:`uniform sampler2D gm;uniform vec4 Bd[3],T0[16],Ho;uniform vec2 Rg[3],Ce[3],Fr[3],Og;uniform vec3 Mc,Bs,Ae,An,Au;uniform float Wd[16],Den,uT,uWind,uCov;uniform vec3 uSea;uniform int Pal[10],Pn;varying vec3 vP;varying vec2 q;varying float vD,ty,vY,tn;
    uint H(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;return x^(x>>16);}float R(ivec2 c,int k){return float(H(uint(c.x&1023)|(uint(c.y&1023)<<10)|(uint(k)<<20))>>8)/16777216.;}
    float N(vec2 p,int k){ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i);f=f*f*(3.-2.*f);ivec2 a=i&127,b=(i+1)&127;return mix(mix(R(a,k),R(ivec2(b.x,a.y),k),f.x),mix(R(ivec2(a.x,b.y),k),R(b,k),f.x),f.y);}
    vec2 gt(ivec2 t){vec4 v=texelFetch(gm,clamp(t,ivec2(0),ivec2(${SIZE-1})),0);return vec2((v.r*255.*256.+v.g*255.)/65535.*256.-128.,v.b*v.a);}
    void main(){gl_Position=vec4(2.,2.,2.,1.);vD=0.;q=vec2(0.);vP=vec3(0.);ty=0.;vY=0.;tn=0.;int id=gl_InstanceID,b=id>=int(Bd[2].w)?2:id>=int(Bd[1].w)?1:0;id-=int(Bd[b].w);int n=int(Bd[b].y);float sp=Bd[b].x;ivec2 gr=ivec2(id%n,id/n)-n/2,ce=ivec2(Ce[b])+gr+b*337;
      vec2 p=(vec2(gr)+vec2(R(ce,1),R(ce,2)))*sp-Fr[b];float D=length(p),j=R(ce,3);vec2 rg=Rg[b];if(D<rg.x*(1.+.25*j)&&b>0||D>rg.y*(1.-.2*j))return;
      vec2 W=p+Og;float m=N(W/32.,7),den=Den*(.05+.95*smoothstep(.40,.66,m));den*=1.+.45*float(b);float pick=R(ce,4);if(pick>den)return;
      vec2 t=(p-Mc.xy)/Mc.z*float(${SIZE})+float(${SIZE/2})-.5;ivec2 i=ivec2(floor(t));vec2 f=t-vec2(i);vec2 h=mix(mix(gt(i),gt(i+ivec2(1,0)),f.x),mix(gt(i+ivec2(0,1)),gt(i+1),f.x),f.y);if(pick>den*h.y||h.y<.35)return;
      // drifts: one kind leads in a patch, others are mixed in
      vec2 pw=W/19.+vec2(N(W/9.,9),N(W/9.,11))*.9;ivec2 pc=ivec2(floor(pw))&127;float who=R(ce,5)<.62?R(pc,12):R(ce,6);int k=Pal[min(Pn-1,int(who*float(Pn)))];vec4 T=T0[k];ty=float(k);
      float s=Bd[b].z*(.72+.56*R(ce,8))*(1.-smoothstep(rg.y*.8,rg.y,D)*.4),an=R(ce,10)*6.283,ca=cos(an),sa=sin(an);int cd=int(position.x+.5);vec3 o;float hh=T.x*s;tn=R(ce,13);
      if(cd<2){if(cd==1){float z=ca;ca=-sa;sa=z;}float x=(position.y-.5)*T.y*s;o=vec3(x*ca,position.z*hh,x*sa);q=vec2(position.y*.5,position.z);vY=position.z;}
      else{if(T.z<.01)return;float r=T.z*s;vec2 e=(position.yz-.5)*r;vec3 nn=normalize(vec3(ca*.55,1.,sa*.55)),u=normalize(cross(nn,vec3(-sa,0.,ca))),v=cross(nn,u);o=vec3(0.,hh*T.w,0.)+u*e.x+v*e.y;q=vec2(.5+position.y*.5,position.z);vY=1.;}
      vec3 w=Bs+Ae*p.x+An*p.y+Au*(h.x-.03);float D3=length(w);if(D3<1.1)return;vec2 hp=p-Ho.xy;float hd=length(hp);if(Ho.w>.5&&hd<2.7)return;
      float g=1.-uCov;if(g<.1)return;float sw=(sin(uT*1.9+dot(W,vec2(.31,.12))+tn*5.)*.075+sin(uT*4.7+tn*30.)*.022)*uWind*Wd[k];vec2 pu=hp/max(hd,.2)*(1.-smoothstep(.2,1.4,hd))*.35*step(Ho.z,1.5);float y2=o.y*o.y/max(hh,.05);o.xz+=vec2(sw,sw*.4)*y2*2.2+pu*y2*2.;
      w+=(Ae*o.x+An*o.z+Au*o.y)*g;vP=w;vec4 mv=viewMatrix*vec4(w,1.);vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`${FOG}uniform vec3 uUp,uAx,uAz;uniform sampler2D uNz;uniform sampler2DArray tex;${REAL}varying vec3 vP;varying vec2 q;varying float vD,ty,vY,tn;
    void main(){float f=smoothstep(7.,70.,vD);vec4 t=texture(tex,vec3(q,ty+.5),-.6*f);if(t.a<mix(.46,.20,f))discard;vec3 v=normalize(vP),al=nat(t.rgb,.92,.80)*(.86+.28*tn)*(q.x<.5?.52+.52*vY:1.);float s=shade(vP,uUp);vec3 o=lit(al,uUp,vP,s,.55+.45*vY)+al*uRS*s*pow(max(dot(v,uRL),0.),3.)*.9*vY;gl_FragColor=vec4(fog(tone(o),vD),1.);}`})
  const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.visible=false
  // the ground from above: height in two bytes, how green, and nothing where no ground is loaded yet
  const gm=new THREE.WebGLRenderTarget(SIZE,SIZE,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});un.gm.value=gm.texture;const top=new THREE.OrthographicCamera(-SPAN/2,SPAN/2,SPAN/2,-SPAN/2,1,3000),sc=new THREE.Scene();sc.matrixWorldAutoUpdate=false;top.matrixWorldAutoUpdate=false;const mid=new THREE.Vector3()
  const gmat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:null},C:{value:new THREE.Vector3()},Up:{value:new THREE.Vector3()}},vertexShader:`uniform vec3 Up;varying vec2 u;varying float h;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);h=dot(w.xyz,Up);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform sampler2D map;varying vec2 u;varying float h;void main(){vec3 g=textureLod(map,u,1.5).rgb;float gold=smoothstep(.25,.31,g.g-g.b)*(1.-smoothstep(.09,.12,g.r-g.g))*step(g.g-g.r,.04),k=smoothstep(.09,.17,g.g-max(g.r,g.b))*smoothstep(.70,.765,g.g)*(1.-gold);float y=clamp((h+128.)/256.,0.,1.)*65535.,a=floor(y/256.);gl_FragColor=vec4(a/255.,floor(y-a*256.)/255.,abs(h)<120.?k:0.,1.);}`}),pool=[]
  const X={mesh,F,portrait,count,gm,n:0,mapMs:0};let o=null,mapAt=0,ready=false
  const V=(v,a)=>v.set(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mod=(a,b)=>((a%b)+b)%b
  function init(){const n=F.length,a=new Uint8Array(n*TS*TS*4);F.forEach((f,i)=>a.set(paint(f,TS),i*TS*TS*4));const t=new THREE.DataArrayTexture(a,TS,TS,n);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;un.tex.value=t;ready=true}
  function ground(list,B0,c0){let n=0;for(const m of list){if(!m.visible)continue;const b=m.geometry.boundingSphere;if(b){mid.copy(b.center).add(m.position);if(mid.distanceTo(un.Bs.value)>b.radius+SPAN*.72)continue}let p=pool[n];if(!p){p=pool[n]=new THREE.Mesh(m.geometry,gmat);p.frustumCulled=false;p.matrixAutoUpdate=false;p.onBeforeRender=()=>{gmat.uniforms.map.value=p.tx;gmat.uniformsNeedUpdate=true};sc.add(p)}p.geometry=m.geometry;p.tx=m.material.uniforms.map.value;p.visible=true;p.matrixWorld.makeTranslation(m.position.x-c0[0],m.position.y-c0[1],m.position.z-c0[2]);n++}for(let i=n;i<pool.length;i++)pool[i].visible=false
    V(gmat.uniforms.Up.value,B0.u);top.matrixWorld.makeBasis(new THREE.Vector3(...B0.e),new THREE.Vector3(...B0.n),new THREE.Vector3(...B0.u)).setPosition(B0.u[0]*1500,B0.u[1]*1500,B0.u[2]*1500);top.matrixWorldInverse.copy(top.matrixWorld).invert();const old=ren.getRenderTarget(),cc=new THREE.Color(),ca=ren.getClearAlpha();ren.getClearColor(cc);ren.setRenderTarget(gm);ren.setClearColor(0,0);ren.clear();ren.render(sc,top);ren.setRenderTarget(old);ren.setClearColor(cc,ca);X.n=n}
  // list: the ground meshes in view, cam: camera from the middle of the Earth
  X.step=(now,cam,list,on,drive,season)=>{const w=on&&WHERE(S.lat/DEG,S.lon/DEG,Math.max(0,groundAt(S.lat,S.lon)/EX));mesh.visible=false;if(!w||season<.03)return;if(!ready){init();return}
    // a flat grid that stays put while you stay within 3 km, so every flower keeps its place
    if(!o||Math.hypot((S.lat-o.la)*RAD,(S.lon-o.lo)*RAD*o.c)>3000){o={la:S.lat,lo:S.lon,c:Math.cos(S.lat)};const k=Math.floor(S.lat/DEG*50)*50+Math.floor(S.lon/DEG*50);o.k=((k*7919)%4096+4096)%4096;mapAt=0;X.m=null}
    const E=(S.lon-o.lo)*RAD*o.c,N=(S.lat-o.la)*RAD,wE=E+o.k,wN=N+o.k*.5
    if(!X.m||Math.hypot(E-X.m.E,N-X.m.N)>SPAN*.045||now-mapAt>(LOW?1500:900)){mapAt=now;const h=groundAt(S.lat,S.lon),B0=basisOf(S.lat,S.lon);X.m={E,N,h,la:S.lat,lo:S.lon,B:B0,p:B0.u.map(v=>v*(RAD+h))};V(un.Bs.value,X.m.p.map((v,i)=>v-cam[i]));ground(list,B0,X.m.p.map((v,i)=>v-cam[i]))}
    const m=X.m,dE=E-m.E,dN=N-m.N;un.Mc.value.set(-dE,-dN,SPAN);V(un.Ae.value,m.B.e);V(un.An.value,m.B.n);V(un.Au.value,m.B.u);V(un.Bs.value,m.p.map((v,i)=>v+m.B.e[i]*dE+m.B.n[i]*dN-cam[i]))
    B.forEach((b,i)=>{const cx=Math.floor(wE/b[0]),cy=Math.floor(wN/b[0]);un.Ce.value[i].set(mod(cx,M),mod(cy,M));un.Fr.value[i].set(wE-cx*b[0],wN-cy*b[0])});un.Og.value.set(mod(wE,4096),mod(wN,4096));w[0].forEach((k,i)=>{un.Pal.value[i]=k});un.Pn.value=w[0].length;X.den=un.Den.value=.80*w[1]*season;un.Ho.value.set(0,0,S.ground&&!drive?1:2,drive?1:0);X.w=w;X.e=[E,N,wE,wN];mesh.visible=true}
  // the flowers right in front of you, for the cards: the same hash as on the graphics chip
  X.near=(head,max=2)=>{if(!mesh.visible||!X.e)return[];const[E,N,wE,wN]=X.e,b=B[0],s=b[0],n=Math.round(14/s),cx=Math.floor(wE/s),cy=Math.floor(wN/s),px=new Uint8Array(4),l=[];for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++){const c=[mod(cx,M)+x,mod(cy,M)+y],p=[(x+rnd(c[0],c[1],1))*s-(wE-cx*s),(y+rnd(c[0],c[1],2))*s-(wN-cy*s)],D=Math.hypot(...p);if(D<3||D>13)continue;const an=Math.atan2(p[0],p[1]);if(Math.cos(an-head)<.45)continue;const W=[p[0]+mod(wE,4096),p[1]+mod(wN,4096)],den=X.den*(.05+.95*ss(.40,.66,noise(W[0]/32,W[1]/32,7)));if(rnd(c[0],c[1],4)>den*.9)continue
      const pw=[W[0]/19+noise(W[0]/9,W[1]/9,9)*.9,W[1]/19+noise(W[0]/9,W[1]/9,11)*.9],q=X.w[0],who=rnd(c[0],c[1],5)<.62?rnd(Math.floor(pw[0])&127,Math.floor(pw[1])&127,12):rnd(c[0],c[1],6),k=q[Math.min(q.length-1,Math.floor(who*q.length))];l.push([Math.abs(D-6)+Math.abs(Math.sin(an-head))*6,k,p])}
    l.sort((a,b)=>a[0]-b[0]);const out=[],m=X.m;for(const[,k,p]of l){if(out.some(q=>q.k===k))continue;const tx=(p[0]+E-m.E)/SPAN*SIZE+SIZE/2|0,ty=(p[1]+N-m.N)/SPAN*SIZE+SIZE/2|0;if(tx<0||ty<0||tx>=SIZE||ty>=SIZE)continue;ren.readRenderTargetPixels(gm,tx,ty,1,1,px);if(px[2]<150)continue;out.push({k,name:L(F[k][0],F[k][1]),sci:F[k][2],la:S.lat+p[1]/RAD,lo:S.lon+p[0]/RAD/Math.cos(S.lat),pic:portrait(k),others:X.w[0].filter(i=>i!==k).map(i=>L(F[i][0],F[i][1]))});if(out.length>=max)break}return out}
  return X}
