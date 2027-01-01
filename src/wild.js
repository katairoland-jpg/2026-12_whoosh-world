import * as THREE from 'three'
import {L} from './i18n.js'
import {R,DEG,dirOf} from './geo.js'
import {REAL} from './real.js'
// Wild animals of the real-looking world. Small groups graze, look up, walk on and run away when you come too close.
// Which ones you meet depends on where on Earth you are and on the ground: wood, meadow or field. Every shape is made here, the legs move on the graphics chip.

/* ---------- the species. Metres. sh height of the back, bl length of the body, br thickness, nk length of the neck, na its angle up, hd length of the head, lr thickness of a leg
   c: back, belly, legs, muzzle. p pattern: 1 zebra, 2 giraffe, 3 white spots. ho: it hops. v: walk, run (m/s). g: how many together. f: runs away at this distance. hab: where: g green, w wood, c field ---------- */
export const SP={
roe:{n:['Roe deer','Európai őz'],sci:'Capreolus capreolus',sh:.72,bl:.78,br:.17,nk:.36,na:1.0,hd:.24,lr:.022,ear:.15,an:1,tail:.02,rump:1,c:['#a8683a','#c99d72','#8f5a34','#3a2c24'],v:[1.1,11],g:[1,4],f:34,hab:'gwc'},
red:{n:['Red deer','Gímszarvas'],sci:'Cervus elaphus',sh:1.22,bl:1.35,br:.29,nk:.62,na:.85,hd:.40,lr:.036,ear:.20,an:2,tail:.10,rump:1,mane:1,c:['#8a5a38','#a9825c','#5f4230','#4a382c'],v:[1.3,12],g:[2,7],f:46,hab:'gw'},
fallow:{n:['Fallow deer','Dámszarvas'],sci:'Dama dama',sh:.90,bl:1.0,br:.21,nk:.44,na:.9,hd:.29,lr:.026,ear:.15,an:3,tail:.16,rump:1,p:3,c:['#b0713f','#dcc3a0','#b08358','#57423a'],v:[1.2,11],g:[3,8],f:34,hab:'gw'},
boar:{n:['Wild boar','Vaddisznó'],sci:'Sus scrofa',sh:.82,bl:1.0,br:.29,nk:.16,na:-.05,hd:.46,lr:.042,ear:.11,tail:.20,hump:.10,snout:1,c:['#3d342d','#4d4239','#2c2622','#55463c'],v:[1.1,9],g:[2,7],f:26,hab:'wc'},
fox:{n:['Red fox','Vörös róka'],sci:'Vulpes vulpes',sh:.38,bl:.46,br:.095,nk:.14,na:.5,hd:.19,lr:.016,ear:.085,brush:.42,c:['#c2622a','#ece2d4','#3a2a24','#f0e8dc'],v:[1.3,9],g:[1,1],f:24,hab:'gwc'},
hare:{n:['European hare','Mezei nyúl'],sci:'Lepus europaeus',sh:.24,bl:.30,br:.088,nk:.05,na:.7,hd:.105,rh:.40,blunt:.62,slope:-.05,lr:.013,ear:.13,ho:1,tail:.03,c:['#9c7a54','#d9cdb8','#a5825a','#7c6248'],v:[1.2,13],g:[1,3],f:16,hab:'gc'},
whitetail:{n:['White-tailed deer','Fehérfarkú szarvas'],sci:'Odocoileus virginianus',sh:.95,bl:1.0,br:.21,nk:.48,na:.95,hd:.31,lr:.027,ear:.19,an:1,tail:.22,rump:1,c:['#9b6b43','#dccbb2','#8c6242','#433429'],v:[1.2,13],g:[1,5],f:36,hab:'gwc'},
bison:{n:['American bison','Amerikai bölény'],sci:'Bison bison',sh:1.62,bl:1.75,br:.46,nk:.34,na:-.35,hd:.56,lr:.065,ear:.12,horn:1,hump:.24,mane:1,tail:.45,c:['#5d4029','#4a3322','#33241a','#241a14'],v:[1.0,10],g:[4,10],f:26,hab:'g'},
coyote:{n:['Coyote','Prérifarkas'],sci:'Canis latrans',sh:.56,bl:.62,br:.125,nk:.20,na:.5,hd:.25,lr:.020,ear:.11,brush:.36,c:['#9a8265','#d5c8b2','#a78b66','#c8b699'],v:[1.4,11],g:[1,2],f:28,hab:'gc'},
guanaco:{n:['Guanaco','Guanakó'],sci:'Lama guanicoe',sh:1.08,bl:1.05,br:.24,nk:.78,na:1.25,hd:.26,lr:.032,ear:.13,tail:.16,c:['#b57d4a','#eee4d2','#c9a987','#5a534e'],v:[1.2,13],g:[3,8],f:34,hab:'gc'},
capybara:{n:['Capybara','Vízidisznó'],sci:'Hydrochoerus hydrochaeris',sh:.55,bl:.75,br:.22,nk:.12,na:.35,hd:.27,rh:.33,blunt:.80,lr:.036,ear:.05,snout:1,c:['#8f6540','#a47c54','#6f5036','#5f4634'],v:[.8,7],g:[3,8],f:14,hab:'g'},
zebra:{n:['Plains zebra','Alföldi zebra'],sci:'Equus quagga',sh:1.28,bl:1.35,br:.32,nk:.62,na:.80,hd:.46,lr:.042,ear:.15,tail:.45,p:1,crest:1,c:['#f1ede4','#f4f1ea','#efe9df','#2e2826'],v:[1.3,14],g:[4,10],f:30,hab:'gc'},
giraffe:{n:['Giraffe','Zsiráf'],sci:'Giraffa camelopardalis',sh:2.85,bl:1.75,br:.44,nk:2.15,na:1.13,hd:.58,lr:.070,ear:.20,horn:2,tail:.9,p:2,slope:.45,c:['#a86a32','#ecd9b4','#e6cfa6','#c9a87c'],v:[1.6,12],g:[1,5],f:30,hab:'gw'},
elephant:{n:['African bush elephant','Afrikai elefánt'],sci:'Loxodonta africana',sh:2.95,bl:2.3,br:.80,nk:.30,na:.35,hd:.95,rh:.40,lr:.21,ele:1,tail:1.0,c:['#77716b','#827b73','#6d6761','#7a736c'],v:[1.5,6],g:[2,6],f:22,hab:'gw'},
impala:{n:['Impala','Impala'],sci:'Aepyceros melampus',sh:.90,bl:.95,br:.20,nk:.46,na:1.0,hd:.28,lr:.023,ear:.16,horn:3,tail:.18,c:['#b06a35','#eddcc2','#c98f5c','#4a3a30'],v:[1.2,15],g:[5,12],f:34,hab:'gw'},
warthog:{n:['Warthog','Varacskos disznó'],sci:'Phacochoerus africanus',sh:.70,bl:.85,br:.23,nk:.14,na:-.1,hd:.46,lr:.034,ear:.11,snout:1,tusk:1,tail:.35,crest:1,c:['#6f625a','#85776c','#5d524b','#6b5d54'],v:[1.1,10],g:[1,5],f:24,hab:'g'},
chital:{n:['Chital','Foltos szarvas'],sci:'Axis axis',sh:.90,bl:1.0,br:.21,nk:.46,na:.95,hd:.29,lr:.025,ear:.16,an:2,tail:.20,p:3,c:['#a9622f','#efe2cd','#b98352','#4a362b'],v:[1.2,13],g:[3,10],f:32,hab:'gw'},
gazelle:{n:['Dorcas gazelle','Dorkasz gazella'],sci:'Gazella dorcas',sh:.62,bl:.68,br:.145,nk:.34,na:1.05,hd:.21,lr:.017,ear:.14,horn:3,tail:.12,c:['#c99a66','#f3e9d8','#d3ab7c','#9a6b45'],v:[1.2,15],g:[2,6],f:40,hab:'gc'},
kangaroo:{n:['Red kangaroo','Vörös óriáskenguru'],sci:'Osphranter rufus',sh:.95,roo:1,br:.20,ho:1,ear:.13,c:['#b06d48','#d9c4ae','#a2694a','#5a4038'],v:[2.4,12],g:[2,7],f:30,hab:'gc'},
reindeer:{n:['Reindeer','Rénszarvas'],sci:'Rangifer tarandus',sh:1.05,bl:1.25,br:.28,nk:.46,na:.45,hd:.36,lr:.036,ear:.13,an:2,tail:.10,rump:1,mane:2,c:['#7d6a58','#cfc4b4','#5d4d40','#5a4a3e'],v:[1.3,12],g:[3,9],f:30,hab:'gw'}}
// who lives here: latitude and longitude in degrees, height in metres
export function here(la,lo,h=0){if(la<-60)return[]
  if(la>63||lo>-170&&lo<-60&&la>58)return['reindeer','reindeer','fox','hare']
  if(lo>-13&&lo<60&&la>=36)return la>46&&h<700&&lo<30?['roe','roe','red','fallow','boar','fox','hare','hare']:['roe','red','boar','fox','hare']
  if(lo>-130&&lo<-52&&la>=25)return lo<-95&&lo>-117?['bison','whitetail','coyote','bison']:['whitetail','whitetail','coyote']
  if(lo>-118&&lo<-34&&la<25)return la<-20&&(lo<-62||la<-38)?['guanaco','guanaco','hare']:la<13&&h<900?['capybara']:la<13?['guanaco']:['whitetail']
  if(lo>-19&&lo<52&&la<16)return lo>42&&la>-12&&h<300?['gazelle']:la<-12||lo>28||la>7?['zebra','giraffe','elephant','impala','impala','warthog']:['elephant']
  if(lo>-19&&lo<62&&la<36)return['gazelle']
  if(lo>=110&&lo<156&&la<-10)return['kangaroo']
  if(lo>165&&la<-33)return['red','hare'] // brought there by people, wild ever since
  if(lo>=66&&lo<90&&la<30&&la>5)return['chital','chital','boar']
  if(lo>=60&&la>=30)return['roe','red','boar','fox','hare'];if(lo>=90&&la>-9)return['boar'];return[]}

/* ---------- a body from bent tubes. Every corner knows its colour, which part it belongs to and how far down the leg it is ---------- */
const hex=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255].map(v=>v/255)},mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function shape(s,LOW){const P=[],N=[],C=[],G=[],I=[],cb=s.c.map(hex),dark=[.07,.055,.05],white=[.95,.93,.88],nb=LOW?8:14,nl=LOW?5:8
  // a: [x, y, z, half width, half height], col(point, normal) gives the colour, part: 0 body, 1 to 4 legs (front left, front right, back left, back right), 5 neck and head, 6 tail
  const soft=(a,k)=>{const o=[];for(let i=0;i<a.length-1;i++){const p=a[Math.max(0,i-1)],q=a[i],r=a[i+1],t=a[Math.min(a.length-1,i+2)];for(let j=0;j<k;j++){const u=j/k,u2=u*u,u3=u2*u;o.push(q.map((_,c)=>{const v=.5*(2*q[c]+(r[c]-p[c])*u+(2*p[c]-5*q[c]+4*r[c]-t[c])*u2+(3*q[c]-p[c]-3*r[c]+t[c])*u3);return c>2?Math.max(v,Math.min(q[c],r[c])*.8):v}))}}o.push(a[a.length-1]);return o}
  const tube=(a0,n,part,col,px=0,py=0,pz=0,caps=1)=>{const a=soft(a0,LOW?1:n>6?3:2);const o=P.length/3,m=a.length,A=new THREE.Vector3(),D=new THREE.Vector3(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(),Q=new THREE.Vector3();const rows=[];if(caps)rows.push([0,.0]);for(let j=0;j<m;j++)rows.push([j,1]);if(caps)rows.push([m-1,.0])
    rows.forEach(([j,k],r)=>{const p=a[j],u=a[Math.max(0,j-1)],w=a[Math.min(m-1,j+1)];D.set(w[0]-u[0],w[1]-u[1],w[2]-u[2]).normalize();X.set(1,0,0);X.addScaledVector(D,-X.dot(D));if(X.length()<.2)X.set(0,0,1).addScaledVector(D,-D.z);X.normalize();Y.crossVectors(D,X);const e=k?0:(r?1:-1)*Math.min(p[3],p[4])*.45
      for(let i=0;i<=n;i++){const t=i/n*6.28319,c=Math.cos(t),q=Math.sin(t);A.set(X.x*c*p[3]+Y.x*q*p[4],X.y*c*p[3]+Y.y*q*p[4],X.z*c*p[3]+Y.z*q*p[4]).multiplyScalar(k||.02).addScaledVector(D,e);const x=p[0]+A.x,y=p[1]+A.y,z=p[2]+A.z;P.push(x,y,z);Q.set(X.x*c/p[3]+Y.x*q/p[4],X.y*c/p[3]+Y.y*q/p[4],X.z*c/p[3]+Y.z*q/p[4]).normalize();if(!k)Q.copy(D).multiplyScalar(r?1:-1);N.push(Q.x,Q.y,Q.z);C.push(...col([x,y,z],Q));G.push(part,px,py,pz);if(i<n&&r<rows.length-1){const g=o+r*(n+1)+i,f=g+n+1;I.push(g,g+1,f+1,g,f+1,f)}}})}
  const fix=c=>()=>c,sh=s.sh
  if(s.roo){const fur=(p,n)=>mixc(cb[0],cb[1],Math.max(0,Math.min(1,.15-n.y*.5+(n.z>0?.55*n.z:0))))
    tube([[0,.34,-.30,.10,.12],[0,.44,-.18,.17,.19],[0,.56,-.04,.20,.21],[0,.74,.10,.16,.17],[0,.92,.20,.115,.12],[0,1.02,.25,.07,.08]],nb,0,fur)
    tube([[0,.40,-.28,.085,.085],[0,.22,-.55,.06,.06],[0,.09,-.90,.04,.04],[0,.05,-1.25,.022,.022]],nl,6,fix(cb[0]),0,.40,-.28)
    const hx=[[0,.98,.23],[0,1.10,.31],[0,1.20,.36],[0,1.235,.44],[0,1.20,.53],[0,1.18,.57]],hr=[.06,.052,.062,.058,.036,.022];tube(hx.map((p,i)=>[...p,hr[i],hr[i]*1.05]),nb,5,(p,n)=>p[2]>.53?dark:mixc(cb[0],cb[1],Math.max(0,-n.y)),0,.98,.23)
    for(const z of[-1,1]){tube([[z*.03,1.24,.36,.016,.012],[z*.055,1.33,.33,.026,.012],[z*.07,1.40,.32,.008,.006]],5,5,fix(cb[0]),0,.98,.23);tube([[z*.06,1.225,.425,.011,.011],[z*.064,1.226,.436,.009,.009]],5,5,fix(dark),0,.98,.23)
      tube([[z*.12,.84,.20,.032,.036],[z*.125,.70,.30,.024,.026],[z*.11,.60,.40,.016,.018],[z*.10,.55,.42,.010,.010]],nl,0,p=>p[1]<.62?cb[3]:cb[0]);const leg=z<0?3:4
      tube([[z*.13,.50,-.10,.10,.15],[z*.16,.40,.06,.075,.11],[z*.155,.27,.02,.045,.055],[z*.15,.13,-.15,.026,.032],[z*.15,.045,-.17,.024,.026]],nl,leg,p=>mixc(cb[2],cb[3],p[1]<.12?.6:0),z*.13,.50,-.08);tube([[z*.15,.035,-.18,.024,.022],[z*.15,.03,.02,.028,.020],[z*.15,.02,.17,.018,.012]],nl,leg,fix(cb[3]),z*.13,.50,-.08)}}
  else{const br=s.br,bl=s.bl,w=.78,y0=sh-br*.98,sl=s.slope||0,yb=z=>y0+sl*(z/bl)*.9,hum=s.hump||0
    const coat=(p,n)=>{const t=Math.max(0,Math.min(1,(-n.y-.12)*1.5+(yb(p[2])-p[1]>br*.5?.35:0)));let c=mixc(cb[0],cb[1],t);if(s.rump&&p[2]<-bl*.47&&n.z<-.25)c=mixc(c,white,.9);return c}
    const z=q=>bl*q;tube([[-.56,.52,.50,.02],[-.50,.80,.78,.02],[-.38,.94,.96,0],[-.20,.96,.98,-.02],[0,1.0,1.0,-.03],[.20,.98,1.06,.0+hum*.6],[.36,.90,1.04,hum],[.48,.72,.84,hum*.6],[.55,.48,.58,.02]].map(([q,a,b,d])=>[0,yb(z(q))+d,z(q),br*w*a,br*b*(1+(d>.05?d*.6:0))]),nb,0,coat)
    // neck and head turn around the shoulders
    const ny=yb(z(.46))+br*(s.ele?.45:.30)+hum*.4,nz=z(.46),ca=Math.cos(s.na),sa=Math.sin(s.na),ex=nz+ca*s.nk,ey=ny+sa*s.nk,hr=s.hd*(s.rh||.27),r0=Math.min(br*.66,s.nk*.5+hr),nt=(p,n)=>mixc(mixc(cb[0],cb[1],Math.max(0,-n.y*.7+(n.z>.6?.25:0))),s.mane?mixc(cb[0],s.mane===2?white:[.16,.11,.08],s.mane===2?.75:.55):cb[0],s.mane&&n.y<.3?.75:0)
    tube([[0,ny-ca*0-.02,nz-br*.25,r0*.95,r0*1.25],[0,ny+(ey-ny)*.35,nz+(ex-nz)*.35,r0*.68+hr*.2,r0*.85+hr*.25],[0,ny+(ey-ny)*.75,nz+(ex-nz)*.75,r0*.42+hr*.45,r0*.52+hr*.5],[0,ey,ex,hr*.82,hr*.95]],nb,5,nt,0,ny,nz)
    const dn=s.ele?-.55:s.snout?-.42:-.52,cd=Math.cos(dn),sd=Math.sin(dn),H=(q,u=0)=>[ey+hr*.15+sd*s.hd*q+cd*u,ex+cd*s.hd*q-sd*u],hp=(q,a,b,u=0)=>{const[y,zz]=H(q,u);return[0,y,zz,hr*a,hr*b]},face=(p,n)=>{const t=(p[2]-ex)/(cd*s.hd);return t>.82?(s.c[3]==='#f0e8dc'&&n.y<.3?white:mixc(cb[3],dark,t>.96?.7:0)):mixc(cb[0],cb[1],Math.max(0,-n.y-.1)+(t>.6?.2:0))}
    tube(s.ele?[hp(-.22,.9,1.0),hp(.0,1.25,1.35),hp(.35,1.15,1.15),hp(.62,.72,.75),hp(.80,.50,.52)]:[hp(-.16,.72,.80),hp(.05,1.0,1.08),hp(.30,.92,.98),hp(.58,.60,.66),hp(.84,s.blunt||(s.snout?.56:.44),s.blunt||(s.snout?.56:.46)),hp(1.0,s.blunt?s.blunt*.85:s.snout?.50:.32,s.blunt?s.blunt*.85:s.snout?.50:.32)],nb,5,face,0,ny,nz)
    for(const q of[-1,1]){const[y1,z1]=H(.26,hr*.42);tube([[q*hr*.78,y1,z1-hr*.10,hr*.17,hr*.17],[q*hr*.93,y1,z1,hr*.15,hr*.15]],6,5,fix(dark),0,ny,nz)
      if(s.ele){const[y2,z2]=H(.05,hr*.2),er=s.hd*.62;tube([[q*hr*1.0,y2+.1,z2,.05,er*.55],[q*(hr*1.0+er*.35),y2-er*.1,z2-er*.20,.035,er*.85],[q*(hr*1.0+er*.72),y2-er*.28,z2-er*.45,.02,er*.55]],8,5,fix(mixc(cb[0],[0,0,0],.12)),0,ny,nz);const[y3,z3]=H(.72,-hr*.5);tube([[q*hr*.45,y3,z3,.055,.055],[q*hr*.55,y3-.35,z3+.25,.045,.045],[q*hr*.5,y3-.48,z3+.62,.018,.018]],6,5,fix([.93,.89,.78]),0,ny,nz)}
      else{const e=s.ear,[y2,z2]=H(-.02,hr*.62),up=s.ho?1.0:.72;tube([[q*hr*.5,y2,z2,e*.10,e*.10],[q*(hr*.5+e*(1-up)*.9),y2+e*up*.5,z2-e*.12,e*.22,e*.10],[q*(hr*.5+e*(1-up)*1.6),y2+e*up,z2-e*.2,e*.05,e*.04]],6,5,p=>mixc(cb[0],dark,(s.brush||s.ho)&&p[1]>y2+e*up*.72?.85:.1),0,ny,nz)}
      if(s.tusk){const[y3,z3]=H(.78,-hr*.1);tube([[q*hr*.4,y3,z3,.018,.018],[q*hr*.95,y3+.03,z3+.03,.016,.016],[q*hr*1.0,y3+.14,z3+.02,.006,.006]],5,5,fix([.93,.89,.78]),0,ny,nz)}
      const[y4,z4]=H(.02,hr*.95),bone=[.55,.44,.32],A=(l,r=.011)=>tube(l.map((p,i)=>[q*(hr*.35+p[0]),y4+p[1],z4+p[2],r*(1-.75*i/(l.length-1)),r*(1-.75*i/(l.length-1))]),LOW?4:5,7,fix(bone),0,ny,nz)
      if(s.an===1){A([[0,0,0],[.02,.10,-.02],[.03,.20,-.01]]);A([[.022,.10,-.02],[.03,.14,.05]],.008)}else if(s.an){const k=sh*.62;A([[0,0,0],[k*.30,k*.28,-k*.22],[k*.52,k*.66,-k*.16],[k*.46,k*1.0,k*.06]],.022);for(const[a,b]of[[.05,.28],[.45,.24],[.75,.20]])A([[k*.52*a+.01,k*.66*a+.04,-k*.18*a],[k*(.52*a+.06),k*(.66*a+.10),k*(b-.18*a)]],.013);if(s.an===3)tube([[q*(hr*.35+k*.44),y4+k*.55,z4-k*.2,.012,.03],[q*(hr*.35+k*.50),y4+k*.78,z4-k*.10,.014,.11],[q*(hr*.35+k*.48),y4+k*1.0,z4+k*.02,.008,.05]],6,7,fix(bone),0,ny,nz)}
      const hc=[.10,.085,.075];if(s.horn===1)tube([[q*hr*.75,y4-hr*.3,z4,.055,.055],[q*hr*1.55,y4-hr*.1,z4,.045,.045],[q*hr*1.75,y4+hr*.8,z4,.012,.012]],6,5,fix(hc),0,ny,nz);if(s.horn===2)tube([[q*hr*.4,y4-.02,z4,.03,.03],[q*hr*.5,y4+.16,z4-.05,.032,.032]],6,5,fix(hc),0,ny,nz)
      if(s.horn===3){const k=sh*.42;tube([[q*hr*.35,y4-.02,z4,.018,.018],[q*(hr*.35+k*.22),y4+k*.4,z4-k*.32,.015,.015],[q*(hr*.35+k*.34),y4+k*.8,z4-k*.34,.010,.010],[q*(hr*.35+k*.24),y4+k*1.1,z4-k*.16,.004,.004]],6,7,fix(hc),0,ny,nz)}}
    if(s.ele){const[y2,z2]=H(.80);tube([[0,y2,z2,.17,.17],[0,y2-.55,z2+.22,.14,.14],[0,y2-1.15,z2+.20,.10,.10],[0,y2-1.65,z2+.22,.075,.075],[0,y2-1.85,z2+.38,.055,.055]],nl,5,fix(cb[3]),0,ny,nz)}
    if(s.crest){const k=s.nk>.4?1:0;tube([[0,ny+r0*.9,nz-.05,.015,.05],[0,ny+(ey-ny)*.5+r0*.62,nz+(ex-nz)*.5-r0*.45,.018,.07],[0,ey+hr*.9,ex-hr*.5,.015,.05]],5,5,fix(k?[.16,.14,.13]:[.25,.19,.15]),0,ny,nz)}
    // legs: hip, knee, foot. Back legs bend the other way
    const lr=s.lr;for(const[part,x,zz,back]of[[1,-1,.36,0],[2,1,.36,0],[3,-1,-.38,1],[4,1,-.38,1]]){const hx=x*br*w*.58,hz=z(zz),hy=yb(hz)-br*.15,k=hy*.52,l=s.ele?lr:0,kb=s.ele?.10:1,th=s.ele?lr*1.15:Math.max(lr*2.4,br*(back?.46:.38)),col=p=>{const t=p[1]/hy;return t<.055?mixc(cb[2],dark,.85):t>.8?mixc(cb[2],cb[0],(t-.8)*5):cb[2]}
      tube([[hx,hy+br*.25,hz,th*.62,th*1.15],[hx*1.04,hy*.80,hz+(back?br*.10:0),th*.62,th*.92],[hx*1.02,k*1.18,hz+(back?br*.02:0),Math.max(l,lr*1.45),Math.max(l,lr*1.75)],[hx,k*.95,hz-(back?br*.26*kb:-.01),lr*1.2+l*.1,lr*1.4+l*.1],[hx,k*.45,hz-(back?br*.20*kb:0),lr*.92+l*.15,lr*.98+l*.15],[hx,lr*1.9,hz-(back?br*.16*kb:0),lr*1.0+l*.2,lr*1.1+l*.2],[hx,.0,hz-(back?br*.13*kb:-.02)+lr*.4,lr*1.25-l*.1,lr*1.5-l*.3]],nl,part,col,hx,hy,hz)}
    const ty=yb(z(-.52))+br*.35,tz=z(-.55);if(s.brush){const t=s.brush;tube([[0,ty,tz,.02,.02],[0,ty-t*.20,tz-t*.35,.045,.05],[0,ty-t*.42,tz-t*.72,.055,.06],[0,ty-t*.55,tz-t*1.0,.015,.015]],nl,6,p=>p[2]<tz-t*.82?white:cb[0],0,ty,tz)}
    else if(s.tail){const t=s.tail,r=Math.min(.03,t*.14)+.008;tube([[0,ty,tz+.02,r,r],[0,ty-t*.45,tz-t*.22-.02,r*.8,r*.8],[0,ty-t*.9,tz-t*.2-.02,t>.3?r*1.3:r*.5,t>.3?r*1.3:r*.5],[0,ty-t,tz-t*.2-.02,.004,.004]],5,6,p=>t>.3&&p[1]<ty-t*.75?dark:s.rump?mixc(cb[0],white,.3):cb[0],0,ty,tz)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('col',new THREE.Float32BufferAttribute(C,3));g.setAttribute('pv',new THREE.Float32BufferAttribute(G,4));g.setIndex(I);return g}

const VS=`attribute vec3 col;attribute vec4 pv,ip,ia,ib;uniform vec3 uUp,E,Y,Nn;uniform float hop,hgt,eat;varying vec3 vN,vC,vP,vL;varying float vD,vK,vS;
  void rx(inout vec3 p,inout vec3 n,vec3 o,float a){float s=sin(a),c=cos(a);p-=o;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);p+=o;n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
  // ip: place and size. ia: which way, step of the walk, how wide it steps (over 1: gallop), head down 0 to 1. ib: slope, how much of it is there, its own number, male
  void main(){vec3 p=position,n=normal;float k=pv.x,ph=ia.y,am=ia.z,run=smoothstep(1.,1.5,am);vL=p;vS=ib.z;vK=ib.y;if(k>6.5&&ib.w<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
    if(hop>.5){float j=abs(sin(ph*.5))*min(am,1.);if(k>.5&&k<2.5)rx(p,n,pv.yzw,.55*cos(ph)*min(am,1.));else if(k>2.5&&k<4.5)rx(p,n,pv.yzw,-.75*cos(ph)*min(am,1.));else if(k>5.5&&k<6.5)rx(p,n,pv.yzw,.25*sin(ph)*min(am,1.));rx(p,n,vec3(0.,hgt*.5,0.),.16*cos(ph)*min(am,1.));p.y+=j*hgt*(.16+.22*run);}
    else if(k>.5&&k<4.5){float o=k<1.5?0.:k<2.5?3.14:k<3.5?3.14+.5:.5,g=k<1.5?0.:k<2.5?.7:k<3.5?3.3:3.9,a=ph+mix(o,g,run),w=min(am,1.)*(.42+.22*run),kn=pv.z*.50,low=clamp((kn-p.y)/(pv.z*.12)+.5,0.,1.);
      // the knee bends while the leg swings forward
      float lift=max(0.,cos(a))*min(am,1.)*(k<2.5?-.75:.65);rx(p,n,vec3(pv.y,kn,pv.w),-lift*low*(k<2.5?-1.:1.));rx(p,n,pv.yzw,-sin(a)*w);}
    if(hop<.5){p.y+=abs(sin(ph))*.018*hgt*min(am,1.)+run*.05*hgt*sin(ph);if(run>0.&&k<.5)rx(p,n,vec3(0.,hgt*.7,0.),run*.07*cos(ph));}
    if(k>4.5&&k<5.5||k>6.5){float a=ia.w*eat+.06*sin(ph*2.)*min(am,1.)-.10*run+(1.-ia.w)*.05*sin(uTm*.7+ib.z*20.);rx(p,n,pv.yzw,a);if(ia.w<.3){float t=(1.-min(am,1.))*.5*sin(uTm*.35+ib.z*40.)*smoothstep(.3,.9,abs(sin(uTm*.17+ib.z*9.))),s=sin(t),c=cos(t);p-=pv.yzw;p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c);p+=pv.yzw;n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c);}}
    if(k>5.5&&k<6.5){float a=.35*sin(uTm*3.+ib.z*30.)*step(.6,fract(uTm*.13+ib.z*7.))+.35*run;rx(p,n,pv.yzw,a);}
    rx(p,n,vec3(0.),-ib.x);p*=ip.w;float s=sin(ia.x),c=cos(ia.x);vC=col;vN=E*(n.x*c+n.z*s)-Nn*(-n.x*s+n.z*c)*-1.+Y*n.y;vec3 w=ip.xyz+E*(p.x*c+p.z*s)+Nn*(-p.x*s+p.z*c)+Y*p.y;
    vec4 m=modelMatrix*vec4(w,1.);vP=m.xyz;vec4 v=viewMatrix*m;vD=length(v.xyz);gl_Position=projectionMatrix*v;}`.replace(/uTm/g,'uT').replace('uniform vec3 uUp','uniform float uT;uniform vec3 uUp').replace('-Nn*(-n.x*s+n.z*c)*-1.','+Nn*(-n.x*s+n.z*c)')

export function makeWild(X){const{U,FOG,CSH,LOW,S,ren,ground,groundAt,roadAt}=X,V3=()=>({value:new THREE.Vector3()}),own={E:V3(),Y:V3(),Nn:V3()},root=new THREE.Group(),MAXN=LOW?6:26,kinds=new Map(),herds=[],anchor=[0,0,0];let la0=0,lo0=0,cl=1,has=false,tryAt=0,t0=0
  const rnd=Math.random,clamp=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const FS=s=>`uniform vec3 uUp;uniform float uCov;${FOG}${CSH}${REAL}varying vec3 vN,vC,vP,vL;varying float vD,vK,vS;
    void main(){if(vK<.995&&ign(gl_FragCoord.xy)>vK)discard;vec3 n=normalize(vN),v=normalize(vP),c=vC;if(dot(n,v)>0.)n=-n;vec2 q=vec2(vL.z+vL.x*.35,vL.y);
      ${s.p===1?'float w=texture2D(uNz,q*.35+vS).r-.5,a=abs(vL.z)>.0?atan(vL.y-.55,vL.z+.15):0.,st=sin((vL.y>.95||vL.z>.55?vL.z*30.+vL.y*16.:vL.y<.62?vL.y*52.:vL.z*26.-max(0.,-vL.z-.25)*vL.y*26.)+w*11.);if(vC.r>.5)c=mix(vec3(.045,.04,.04),c,smoothstep(-.18,.12,st));':''}
      ${s.p===2?'if(vL.y>.9){vec2 g=vec2(vL.z*3.4+vL.x*2.,vL.y*3.1),i=floor(g);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),h=fract(sin(vec2(dot(i+o,vec2(127.1,311.7)),dot(i+o,vec2(269.5,183.3)))+vS*9.)*43758.5)*.75,r=o+h-fract(g);float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);}c=mix(vec3(.92,.84,.68),c,smoothstep(.05,.13,sqrt(d2)-sqrt(d1)));}':''}
      ${s.p===3?'if(vL.y>.45&&vC.g<.62){vec2 g=q*13.,i=floor(g);vec2 h=fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5)*.5+.25;c=mix(c,vec3(.95,.91,.82),smoothstep(.24,.15,length(fract(g)-h))*.9);}':''}
      float f=texture2D(uNz,vec2(q.x*2.1+q.y*.7,q.y*1.9-q.x*.4)+vS).r*.45+texture2D(uNz,vec2(q.x*17.,q.y*9.)).g*.55;c*=.76+.48*f;vec3 al=nat(c,.82,.46)*(.88+.24*vS);if(uCov>.01)al=mix(al,vec3(.8,.84,.9),uCov*.35*smoothstep(.5,.9,dot(n,uUp)));
      float s=shade(vP,uRL*.6+n*.5)*(uCv.x>.01?csh(vP):1.),ao=.55+.45*smoothstep(-.7,.5,dot(n,uUp));vec3 o=lit(al,n,vP,s,ao);o+=al*uRS*s*pow(1.-max(dot(n,-v),0.),3.)*.5*max(dot(v,uRL),0.);gl_FragColor=vec4(fog(tone(o),vD),1.);}`
  function kind(id){let k=kinds.get(id);if(k)return k;const s=SP[id],g=new THREE.InstancedBufferGeometry(),b=shape(s,LOW);g.index=b.index;for(const a of['position','normal','col','pv'])g.setAttribute(a,b.attributes[a]);const at=['ip','ia','ib'].map(n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAXN*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a});g.instanceCount=0
    const mt=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,...own,hop:{value:s.ho?1:0},hgt:{value:s.sh},eat:{value:s.ele?.12:s.roo?.55:s.nk>1?.55:s.nk>.3?s.na+.62:.55}},vertexShader:VS,fragmentShader:FS(s)});mt.userData.cut='varying float vK;void main(){if(vK<.5)discard;gl_FragColor=vec4(1.);}'
    const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.so=1;m.sk=20;m.visible=false;root.add(m);k={id,s,g,at,m};kinds.set(id,k);return k}
  const W={root,herds,SP,here,get meshes(){return[...kinds.values()].filter(k=>k.m.visible).map(k=>k.m)}},M1=1/R
  const toE=(la,lo)=>[(lo-lo0)*R*cl,(la-la0)*R],lat=n=>la0+n*M1,lon=e=>lo0+e*M1/cl
  const free=(e,n,me)=>{const g=ground(e-me[0],n-me[1]);if(!g)return null;const r=roadAt(lat(n),lon(e));return r&&r.q<2?null:g} // never on a road, a house or water
  function spawn(now,me,head,only){if(!only&&X.open()<.75)return;const l=here(S.lat/DEG,S.lon/DEG,S.gnd);if(!l.length)return;const id=only||l[rnd()*l.length|0],s=SP[id];if(herds.some(h=>h.id===id)&&!only&&rnd()<.7)return
    const a=head+(rnd()-.5)*(only?.5:2.6),d=only?16:55+rnd()*75,e=me[0]+Math.sin(a)*d,n=me[1]+Math.cos(a)*d,g=free(e,n,me);if(!g||!only&&!s.hab.includes(g==='wood'?'w':g==='crop'?'c':'g'))return
    // open country on all sides, not a strip of lawn in a town
    if(!only){let ok=0;for(let i=0;i<8;i++){const w=i*.785,r=i%2?22:38;if(ground(e+Math.sin(w)*r-me[0],n+Math.cos(w)*r-me[1]))ok++}if(ok<7)return}
    const room=MAXN-herds.reduce((q,h)=>q+h.l.length,0),c=Math.min(room,LOW?3:99,s.g[0]+(rnd()*(s.g[1]-s.g[0]+1)|0));if(c<1)return;const h={id,s,e,n,l:[],born:now,to:null};for(let i=0;i<c;i++){const w=rnd()*6.28,r=i?s.sh*(1.6+rnd()*6):0,x=e+Math.sin(w)*r,y=n+Math.cos(w)*r;if(!free(x,y,me))continue
      const young=i>1&&rnd()<.25;h.l.push({e:x,n:y,h:rnd()*6.28,v:0,ph:rnd()*6.28,am:0,gr:rnd()<.6?1:0,st:rnd()<.65?'eat':'look',t:2+rnd()*7,k:0,id:rnd(),z:(young?.62:.92+.16*rnd()),male:!young&&(s.an===1||i===0||rnd()<.3)?1:0,to:0,pi:0,y:null,chk:0})}if(h.l.length)herds.push(h);return h}
  W.spawn=(id,now=performance.now())=>{const me=toE(S.lat,S.lon);return spawn(now,me,X.heading(),id)}
  W.step=(now,dt,cam,B,on,threat)=>{root.visible=on;if(!on){if(herds.length&&!X.near())herds.length=0;return}dt=Math.min(dt,.05);if(!has||Math.hypot((S.lat-la0)*R,(S.lon-lo0)*R*cl)>2500){la0=S.lat;lo0=S.lon;cl=Math.cos(la0);has=true;herds.length=0}
    const me=toE(S.lat,S.lon),head=X.heading();if(now-tryAt>900){tryAt=now;if(herds.length<(LOW?2:5))spawn(now,me,head)}
    own.E.value.set(...B.e);own.Y.value.set(...B.u);own.Nn.value.set(...B.n);for(const k of kinds.values())k.c=0;const c0=cam
    for(let hi=herds.length-1;hi>=0;hi--){const h=herds[hi],s=h.s,dh=Math.hypot(h.e-me[0],h.n-me[1]);if(dh>330||dh>190&&Math.cos(Math.atan2(h.e-me[0],h.n-me[1])-head)<.2){herds.splice(hi,1);continue}const k=kind(h.id);let se=0,sn=0
      // one starts to run, all run
      const dn=Math.min(...h.l.map(a=>Math.hypot(a.e-me[0],a.n-me[1])));if(threat&&dn<s.f*threat&&h.l.every(a=>a.st!=='run')){const w=Math.atan2(h.e-me[0],h.n-me[1])+(rnd()-.5)*.7;h.l.forEach((a,i)=>{a.st='run';a.t=3.5+rnd()*3;a.to=w+(rnd()-.5)*.3;a.wait=i*.09*rnd()})}
      for(const a of h.l){se+=a.e;sn+=a.n;a.t-=dt;a.k=Math.min(1,a.k+dt*1.2);if(a.wait>0)a.wait-=dt
        if(a.t<0){if(a.st==='run'&&Math.hypot(a.e-me[0],a.n-me[1])<s.f*(threat||1)*1.5){a.t=2;a.to=Math.atan2(a.e-me[0],a.n-me[1])+(rnd()-.5)*.5}else{const r=rnd(),far=Math.hypot(a.e-h.e,a.n-h.n)>s.sh*9+6;if(far||r<.34){a.st='walk';a.t=3+rnd()*6;a.to=far?Math.atan2(h.e-a.e,h.n-a.n)+(rnd()-.5)*.6:a.h+(rnd()-.5)*2.2}else if(r<.80){a.st='eat';a.t=4+rnd()*10}else{a.st='look';a.t=2+rnd()*4}}}
        const go=a.st==='run'&&!(a.wait>0)?s.v[1]:a.st==='walk'?s.v[0]:0;a.v+=clamp(go*(.85+.3*a.id)-a.v,-7*dt,(a.st==='run'?9:1.6)*dt)
        if(a.v>.05){a.chk-=dt;if(a.chk<0){a.chk=a.v>3?.22:.7;const L1=1.5+a.v*.7;if(!free(a.e+Math.sin(a.h)*L1,a.n+Math.cos(a.h)*L1,me)){let ok=0;for(const w of[.8,-.8,1.6,-1.6,2.4,-2.4,3.1])if(free(a.e+Math.sin(a.h+w)*L1,a.n+Math.cos(a.h+w)*L1,me)){a.to=a.h+w;ok=1;break}a.hard=.6;if(!ok){a.st='look';a.t=2;a.v=0}}}}
        else a.chk=0;a.hard=Math.max(0,(a.hard||0)-dt);const w=wrap(a.to-a.h);if(a.v>.05)a.h+=clamp(w,-1,1)*Math.min(1,dt*(a.hard?7:a.v>3?2.6:1.3));const ne=a.e+Math.sin(a.h)*a.v*dt,nn=a.n+Math.cos(a.h)*a.v*dt
        a.e=ne;a.n=nn;const len=s.sh*(s.ho?1.9:1.25)*(a.v>3?2.1:1);a.ph+=a.v*dt/len*6.283;a.am+=((a.v>3?1.6:a.v>.05?clamp(a.v/s.v[0],.25,1):0)-a.am)*Math.min(1,dt*6);a.gr+=((a.st==='eat'&&a.v<.1?1:0)-a.gr)*Math.min(1,dt*2.2)
        // the ground under front and back feet
        const la=lat(a.n),lo=lon(a.e),f=(s.bl||.5)*.36*a.z,y=groundAt(la,lo),y1=groundAt(lat(a.n+Math.cos(a.h)*f),lon(a.e+Math.sin(a.h)*f)),y2=groundAt(lat(a.n-Math.cos(a.h)*f),lon(a.e-Math.sin(a.h)*f)),pi=Math.atan2(y1-y2,2*f);a.pi+=(clamp(pi,-.6,.6)-a.pi)*Math.min(1,dt*8);a.y=(y1+y2)/2;if(k.c>=MAXN)continue
        const d=dirOf(la,lo),q=R+a.y-.015,i=k.c++*4;k.at[0].array.set([d[0]*q-cam[0],d[1]*q-cam[1],d[2]*q-cam[2],a.z],i);k.at[1].array.set([a.h,a.ph%6.28319,a.am,a.gr],i);k.at[2].array.set([a.pi,a.k,a.id,a.male],i)}
      h.e=se/h.l.length;h.n=sn/h.l.length}
    for(const k of kinds.values()){k.g.instanceCount=k.c;k.m.visible=k.c>0;if(k.c)for(const a of k.at){a.clearUpdateRanges();a.addUpdateRange(0,k.c*4);a.needsUpdate=true}}root.position.set(0,0,0)}
  // for the cards: the animals in front of you, each kind once, with its portrait
  const pics=new Map();function portrait(id){if(pics.has(id))return pics.get(id);const w=200,h=150,s=SP[id],b=shape(s,false);b.computeBoundingBox();const bb=b.boundingBox,cx=(bb.min.z+bb.max.z)/2,cy=(bb.min.y+bb.max.y)/2,r=Math.max((bb.max.z-bb.min.z)/w*h,bb.max.y-bb.min.y)*.56,cam=new THREE.OrthographicCamera(-r*w/h,r*w/h,r,-r,.1,40);cam.position.set(9,cy+2.2,cx+4.5);cam.lookAt(0,cy,cx);const rt=new THREE.WebGLRenderTarget(w*2,h*2),sc=new THREE.Scene()
    const mt=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'attribute vec3 col;varying vec3 c,n;void main(){c=col;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 c,n;void main(){float l=.52+.55*max(0.,dot(normalize(n),normalize(vec3(.6,.75,.35))));gl_FragColor=vec4(c*l,1.);}'});sc.add(new THREE.Mesh(b,mt));const old=ren.getRenderTarget(),cc=new THREE.Color(),ca=ren.getClearAlpha();ren.getClearColor(cc);ren.setRenderTarget(rt);ren.setClearColor(0xdcefc4,1);ren.clear();ren.render(sc,cam);const px=new Uint8Array(w*h*16);ren.readRenderTargetPixels(rt,0,0,w*2,h*2,px);ren.setRenderTarget(old);ren.setClearColor(cc,ca);rt.dispose();mt.dispose();b.dispose()
    const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const im=new ImageData(w*2,h*2);for(let y=0;y<h*2;y++)im.data.set(px.subarray((h*2-1-y)*w*8,(h*2-y)*w*8),y*w*8);c.getContext('2d').putImageData(im,0,0);const u=c.toDataURL();pics.set(id,u);return u}
  W.portrait=portrait;W.near=head=>{if(!root.visible)return[];const me=toE(S.lat,S.lon),o=[];for(const h of herds){if(o.some(q=>q.id===h.id))continue;const a=h.l.map(q=>[Math.hypot(q.e-me[0],q.n-me[1]),q]).sort((x,y)=>x[0]-y[0])[0];if(!a||a[0]>150||Math.cos(Math.atan2(a[1].e-me[0],a[1].n-me[1])-head)<.3)continue;const s=h.s,all=Object.values(SP).filter(q=>q!==s).map(q=>L(...q.n));o.push({id:h.id,name:L(...s.n),sci:s.sci,la:lat(a[1].n),lo:lon(a[1].e),pic:portrait(h.id),others:all})}return o.slice(0,2)}
  return W}
