import * as THREE from 'three'
import DATA from '../data/stars.json'
// The true sky: where sun and moon stand for a place and a minute, how much of the moon is lit, and 5,000 real stars with their constellations.
// Low precision formulas of the Astronomical Almanac: the sun is right to 0.01 degrees, the moon to about 0.3, for this century
const D=Math.PI/180,sin=Math.sin,cos=Math.cos,mod=(a,b)=>((a%b)+b)%b
const days=ms=>ms/864e5-10957.5 // since noon of 1 January 2000
export const starTurn=ms=>mod(280.46061837+360.98564736629*days(ms),360)*D // how far the Earth has turned under the stars
const equ=(l,b,e)=>[Math.atan2(sin(l)*cos(e)-Math.tan(b)*sin(e),cos(l)),Math.asin(sin(b)*cos(e)+cos(b)*sin(e)*sin(l))]
export function sunAt(ms){const d=days(ms),g=(357.529+.98560028*d)*D,l=(280.459+.98564736*d+1.915*sin(g)+.02*sin(2*g))*D;return[...equ(l,0,(23.439-3.6e-7*d)*D),l]}
export function moonAt(ms){const d=days(ms),M=(134.963+13.064993*d)*D,F=(93.272+13.22935*d)*D,E=(297.85+12.190749*d)*D,S=(357.529+.98560028*d)*D
  const l=(218.316+13.176396*d+6.289*sin(M)+1.274*sin(2*E-M)+.658*sin(2*E)+.214*sin(2*M)-.186*sin(S)-.114*sin(2*F))*D,b=(5.128*sin(F)+.281*sin(M+F)+.278*sin(M-F)+.173*sin(2*E-F))*D
  return[...equ(l,b,(23.439-3.6e-7*d)*D),l,385001-20905*cos(M)-3699*cos(2*E-M)-2956*cos(2*E)]}
// east, north, up for a place (degrees). par: how much lower the near moon looks from the ground than from the middle of the Earth
export function local([ra,de],ms,lat,lon,par=0){const h=starTurn(ms)+lon*D-ra,f=lat*D,e=-cos(de)*sin(h),n=cos(f)*sin(de)-sin(f)*cos(de)*cos(h),u=sin(f)*sin(de)+cos(f)*cos(de)*cos(h)-par,l=Math.hypot(e,n,u);return[e/l,n/l,u/l]}
export const moonAge=ms=>mod((moonAt(ms)[2]-sunAt(ms)[2])/D,360) // 0 new, 90 first quarter, 180 full
export const moonName=a=>{for(const[q,n]of[[0,'New moon'],[90,'First quarter'],[180,'Full moon'],[270,'Last quarter'],[360,'New moon']])if(Math.abs(a-q)<11)return n;return a<90?'Waxing crescent':a<180?'Waxing gibbous':a<270?'Waning gibbous':'Waning crescent'}
const HU={And:'Androméda',Aqr:'Vízöntő',Aql:'Sas',Ari:'Kos',Aur:'Szekeres',Boo:'Ökörhajcsár',Cam:'Zsiráf',Cnc:'Rák',CVn:'Vadászebek',CMa:'Nagy Kutya',CMi:'Kis Kutya',Cap:'Bak',Car:'Hajógerinc',Cas:'Kassziopeia',Cen:'Kentaur',Cep:'Cefeusz',Cet:'Cet',CrB:'Északi Korona',Cru:'Dél Keresztje',Cyg:'Hattyú',Dra:'Sárkány',Eri:'Eridánusz',Gem:'Ikrek',Her:'Herkules',Hya:'Északi Vízikígyó',Leo:'Oroszlán',Lib:'Mérleg',Lyr:'Lant',Mon:'Egyszarvú',Oph:'Kígyótartó',Ori:'Orion',Pav:'Páva',Peg:'Pegazus',Per:'Perzeusz',Phe:'Főnix',Psc:'Halak',PsA:'Déli Hal',Pup:'Hajófar',Sgr:'Nyilas',Sco:'Skorpió',Tau:'Bika',TrA:'Déli Háromszög',UMa:'Nagy Medve',UMi:'Kis Medve',Vel:'Vitorla',Vir:'Szűz'}
const EN={Cru:'Southern Cross',UMa:'Great Bear',UMi:'Little Bear',Pup:'Stern',Car:'Keel',Cap:'Goat',Aqr:'Water Bearer',Cnc:'Crab',Lib:'Scales',Eri:'River Eridanus'}
const dir=(ra,de)=>[cos(de*D)*cos(ra*D),sin(de*D),-cos(de*D)*sin(ra*D)]
export function makeStars({scene,U,LOW,lang}){
  const root=new THREE.Group();root.matrixAutoUpdate=false;root.visible=false;scene.add(root)
  const own={...U,sk:{value:0},nk:{value:0},px:{value:1}},HEAD='uniform vec3 uUp;uniform float uDip;varying float hz;void at(vec3 p){vec3 w=normalize(mat3(modelMatrix)*p);hz=smoothstep(.0,.16,asin(clamp(dot(w,uUp),-1.,1.))+uDip);vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*w,1.);gl_Position=q.xyww;}'
  const mat=(v,f,o={})=>new THREE.ShaderMaterial({uniforms:own,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:HEAD+v,fragmentShader:'uniform float sk,nk;varying float hz;'+f,...o})
  // stars: size and light from the magnitude, a hint of their real colour
  const raw=new Int16Array(Uint8Array.from(atob(DATA.s),c=>c.charCodeAt(0)).buffer),n=LOW?Math.min(1700,raw.length/4):raw.length/4,P=new Float32Array(n*3),M=new Float32Array(n*2);for(let i=0;i<n;i++){P.set(dir(raw[i*4]/32767*180,raw[i*4+1]/32767*90),i*3);M[i*2]=raw[i*4+2]/1000;M[i*2+1]=raw[i*4+3]/1000}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('m',new THREE.BufferAttribute(M,2))
  const pts=new THREE.Points(g,mat(`uniform float px,uT,uSpace;attribute vec2 m;varying vec3 c;varying float b;void main(){at(position);float l=clamp((6.3-m.x)/6.8,0.,1.2);gl_PointSize=px*mix(1.5,6.4,l*l);b=mix(.30,1.15,pow(l,.8))*(1.-(1.-uSpace)*.22*(.5+.5*sin(uT*(2.+fract(position.x*91.)*3.)+position.z*400.)));c=mix(vec3(.72,.82,1.),mix(vec3(1.,.98,.94),vec3(1.,.72,.46),smoothstep(.4,1.7,m.y)),smoothstep(-.2,.45,m.y));}`,
    `varying vec3 c;varying float b;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*b*(1.-smoothstep(.25,1.,r))*sk*hz,1.);}`))
  // the lines between them: cut into short pieces, so they follow the sky
  const L=[];for(const r of DATA.l)for(let i=2;i<r.length;i+=2){const a=dir(r[i-2],r[i-1]),b=dir(r[i],r[i+1]);for(let k=0;k<4;k++)for(const t of[k/4,(k+1)/4])L.push(...a.map((v,j)=>v+(b[j]-v)*t))}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(L,3));const lines=new THREE.LineSegments(lg,mat('void main(){at(position);}','void main(){gl_FragColor=vec4(vec3(.36,.46,.78)*.42*nk*hz,1.);}'))
  root.add(lines,pts);let names=null,said=''
  // the names of the 45 best known constellations, all in one picture
  function write(){const l=lang();if(said===l)return;said=l;if(names){root.remove(names);names.geometry.dispose();names.material.uniforms.t.value.dispose();names.material.dispose()}
    const N=DATA.n.filter(q=>q[4]<3),cv=document.createElement('canvas');cv.width=1024;cv.height=1024;const x=cv.getContext('2d');x.font='900 34px Nunito,system-ui,sans-serif';x.textBaseline='middle';x.fillStyle='#fff';const p=[],o=[],uv=[],ix=[]
    N.forEach((q,i)=>{const s=l==='hu'?HU[q[0]]||q[1]:EN[q[0]]||q[1],X=i%3*341,Y=Math.floor(i/3)*60,w=Math.min(336,x.measureText(s).width+8),v=dir(q[2],q[3]),k=p.length/3;x.fillText(s,X+4,Y+30,330);for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(...v);o.push(a*w/2,b*26);uv.push((X+(a+1)/2*w)/1024,1-(Y+30-b*26)/1024)}ix.push(k,k+1,k+2,k,k+2,k+3)})
    const t=new THREE.CanvasTexture(cv),G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('o',new THREE.Float32BufferAttribute(o,2));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(ix)
    const m=mat('uniform vec2 vp;attribute vec2 o;varying vec2 q;void main(){at(position);q=uv;gl_Position.xy+=o*vp*gl_Position.w;}','uniform sampler2D t;varying vec2 q;void main(){float a=texture2D(t,q).a;if(a<.02)discard;gl_FragColor=vec4(vec3(.62,.72,1.)*a*.78*nk*hz,1.);}',{side:THREE.DoubleSide});m.uniforms={...own,t:{value:t},vp:{value:new THREE.Vector2()}};names=new THREE.Mesh(G,m);names.frustumCulled=false;names.renderOrder=-2;root.add(names)}
  for(const m of[lines,pts]){m.frustumCulled=false;m.renderOrder=-2}
  // k: how clearly the stars shine, named: 1 with lines and names. w, h: size of the picture in points, pr: pixels for each of them
  return(ms,k,named,w,h,pr)=>{root.visible=k>.02;if(!root.visible)return;if(named>.02)write();lines.visible=named>.02;if(names){names.visible=named>.02;names.material.uniforms.vp.value.set(.86/w,.86/h)}own.sk.value=k;own.nk.value=k*named;own.px.value=pr;root.matrix.makeRotationY(-starTurn(ms));root.matrixWorldNeedsUpdate=true}}
