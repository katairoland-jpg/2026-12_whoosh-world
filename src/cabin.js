import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {REAL,ENV} from './real.js'
import {REAR} from './car.js'
// The seat inside: a whole cabin of an own design, no real brand. Everything is made here from a few measures, no model files and no photos.
// x: to the left (the driver sits at x > 0), y: up, z: forward, metres, the same frame as the car. It is drawn on its own over the finished picture, so it can sit right in front of the eye and is never blurred.
// Materials (mt): 1 dark leather, 2 leather of the wheel, 3 brushed metal, 4 saddle leather, 5 thread, 6 roof lining, 7 paint of the car, 8 gloss black, 9 carbon, 10 plastic, 11 carpet, 12 quilted seat centre, 13 speaker, 14 signs on buttons, 15 chrome, 16 red, 17 light strip, 18 mirror glass, 19 belt
const S=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,V=a=>new THREE.Vector3(...a)
function merge(list){const P=[],N=[],T=[],M=[],I=[];for(const[g,m]of list){const o=P.length/3,p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));T.push(t?t.getX(i):0,t?t.getY(i):0);M.push(m)}if(g.index)for(const i of g.index.array)I.push(o+i);else for(let i=0;i<p.count;i++)I.push(o+i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setAttribute('mt',new THREE.Float32BufferAttribute(M,1));g.setIndex(I);return g}
// a smooth skin: f(u, v) gives the point, u and v from 0 to 1
function skin(f,nu,nv){const P=[],T=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){P.push(...f(i/nu,j/nv));T.push(i/nu,j/nv)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);g.computeVertexNormals();return g}
// along a line of points
const poly=(p,t)=>{const k=Math.min(p.length-2,Math.floor(t*(p.length-1))),f=t*(p.length-1)-k;return p[k].map((v,i)=>v+(p[k+1][i]-v)*f)}

/* ---------- signs: one picture for all buttons, one for the instruments ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]},texOf=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;return t}
const SIGN=['P','R','N','D','22°','21°','AUTO','A/C','fan','front','rear','seat','hazard','up','down','next','prev','phone','vol','mode','start','lock','lamp','win','+','−','menu','car','sport','esc','bag','none']
function signs(){const[c,g]=canvas(1024,512);g.fillStyle='#000';g.fillRect(0,0,1024,512);g.strokeStyle=g.fillStyle='#fff';g.lineWidth=7;g.lineCap=g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';const line=(...p)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()},ring=(r,a=0,b=7)=>{g.beginPath();g.arc(0,0,r,a,b);g.stroke()},heat=x=>{for(const d of[-16,0,16]){g.beginPath();g.moveTo(x+d,22);g.bezierCurveTo(x+d-11,8,x+d+11,-6,x+d,-20);g.stroke()}}
  const D={fan(){for(let i=0;i<3;i++){g.save();g.rotate(i*2.094);g.beginPath();g.ellipse(0,-20,11,18,.5,0,7);g.fill();g.restore()}},front(){line([-36,-26],[36,-26],[28,28],[-28,28],[-36,-26]);heat(0)},rear(){g.strokeRect(-34,-28,68,56);heat(0)},seat(){line([-18,-32],[-10,18],[24,18]);line([-10,30],[24,30])},hazard(){line([0,-34],[38,30],[-38,30],[0,-34]);line([0,-8],[15,18],[-15,18],[0,-8])},up(){line([-20,12],[0,-12],[20,12])},down(){line([-20,-12],[0,12],[20,-12])},next(){line([-18,-20],[8,0],[-18,20]);line([18,-20],[18,20])},prev(){line([18,-20],[-8,0],[18,20]);line([-18,-20],[-18,20])},phone(){g.lineWidth=15;g.beginPath();g.arc(20,-20,46,1.75,2.95);g.stroke();g.lineWidth=7},vol(){g.beginPath();g.moveTo(-30,-10);g.lineTo(-14,-10);g.lineTo(4,-26);g.lineTo(4,26);g.lineTo(-14,10);g.lineTo(-30,10);g.fill();ring(20,-.8,.8);ring(34,-.8,.8)},mode(){ring(30);ring(11)},start(){ring(26,-1,4.14);line([0,-36],[0,-8])},lock(){g.fillRect(-22,-4,44,34);g.beginPath();g.arc(0,-6,15,Math.PI,0);g.stroke()},lamp(){ring(16);for(let i=0;i<8;i++){const a=i*.785;line([Math.cos(a)*26,Math.sin(a)*26],[Math.cos(a)*36,Math.sin(a)*36])}},win(){line([-32,28],[-32,0],[-6,-28],[32,-28],[32,28],[-32,28])},menu(){for(const y of[-18,0,18])line([-26,y],[26,y])},car(){line([-36,14],[-36,0],[-22,-4],[-10,-20],[14,-20],[26,-4],[36,0],[36,14],[-36,14]);g.beginPath();g.arc(-20,16,8,0,7);g.arc(20,16,8,0,7);g.fill()},esc(){line([-26,26],[-10,4],[-26,-10],[-12,-30]);line([14,26],[28,4],[12,-10],[26,-30])},bag(){ring(13);line([-28,30],[-10,16],[16,30])},none(){}}
  SIGN.forEach((s,i)=>{g.save();g.translate(i%8*128+64,(i>>3)*128+64);if(D[s])D[s]();else{g.font=`700 ${s.length>3?34:s.length>2?46:72}px Arial,sans-serif`;g.fillText(s==='sport'?'S':s,0,4)}g.restore()});return texOf(c)}
// instruments: three round dials on one curved screen. The row below holds the digits
const ARC=[-225,270];function dials(){const[c,g]=canvas(2048,1024);g.fillStyle='#050608';g.fillRect(0,0,2048,1024);g.textAlign='center';g.textBaseline='middle';const pol=(cx,cy,r,a)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r]
  const face=(cx,r,n,sub,lab,hot,size)=>{const cy=330,gr=g.createRadialGradient(cx,cy,r*.2,cx,cy,r);gr.addColorStop(0,'#0a0c10');gr.addColorStop(.72,'#11141a');gr.addColorStop(1,'#1d222b');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.strokeStyle='#7f8894';g.lineWidth=5;g.stroke();if(!n)return;for(let i=0;i<=n*sub;i++){const a=(ARC[0]+ARC[1]*i/(n*sub))*Math.PI/180,b=i%sub===0,h=i/sub>=hot;g.strokeStyle=h?'#ff3b24':b?'#fff':'#9aa2ad';g.lineWidth=b?8:3;g.beginPath();g.moveTo(...pol(cx,cy,r-8,a));g.lineTo(...pol(cx,cy,r-(b?36:24),a));g.stroke();if(b){g.fillStyle=h?'#ff5a42':'#f4f5f2';g.font=`700 ${size}px Arial,sans-serif`;g.fillText(lab(i/sub),...pol(cx,cy,r-36-size*.75,a))}}}
  face(1024,312,8,5,i=>i,7,56);face(385,250,8,2,i=>i*40,99,36);face(1663,250,0)
  g.fillStyle='#aeb5be';g.font='700 36px Arial,sans-serif';g.fillText('km/h',1024,425);g.font='700 28px Arial,sans-serif';g.fillText('x1000',1024,160);g.fillText('km/h',385,470)
  // the car from above: the right dial colours the sides that were hit
  g.strokeStyle='#dfe4ea';g.lineWidth=6;g.beginPath();g.roundRect(1605,190,116,280,[50,50,36,36]);g.stroke();g.beginPath();g.moveTo(1622,300);g.quadraticCurveTo(1663,272,1704,300);g.lineTo(1696,330);g.lineTo(1630,330);g.closePath();g.stroke();g.beginPath();g.moveTo(1630,398);g.lineTo(1696,398);g.lineTo(1702,424);g.lineTo(1624,424);g.closePath();g.stroke()
  g.fillStyle='#fff';g.font='700 150px Arial,sans-serif';[...'0123456789PRND'].forEach((s,i)=>g.fillText(s,i*128+64,880));return texOf(c)}

/* ---------- the parts ---------- */
function build(LOW){const l=[],q=n=>LOW?Math.max(2,Math.round(n*.55)):n,put=(g,m,p,r)=>{if(r){if(r[0])g.rotateX(r[0]);if(r[1])g.rotateY(r[1]);if(r[2])g.rotateZ(r[2])}if(p)g.translate(...p);l.push([g,m]);return g}
  const rb=(w,h,d,r,m,p,rot)=>put(new RoundedBoxGeometry(w,h,d,LOW?1:3,Math.min(r,w/2-1e-4,h/2-1e-4,d/2-1e-4)),m,p,rot),cyl=(a,b,h,m,p,rot,n=28)=>put(new THREE.CylinderGeometry(a,b,h,q(n)),m,p,rot),ring=(r,t,m,p,rot,n=32)=>put(new THREE.TorusGeometry(r,t,LOW?5:8,q(n)),m,p,rot)
  // a thread: dashes along a line, the shader cuts them by length
  const run=(pts,r,m,n=40,close=false,rad=5)=>{const c=new THREE.CatmullRomCurve3(pts.map(V),close,'catmullrom',.5),g=new THREE.TubeGeometry(c,q(n),r,rad,close),L=c.getLength(),t=g.attributes.uv;for(let i=0;i<t.count;i++)t.setX(i,t.getX(i)*L);l.push([g,m]);return g},thread=(pts,n=40,close)=>run(pts,.0012,5,n,close,4)
  const sign=(name,w,p,rot,m=14)=>{const i=SIGN.indexOf(name),g=new THREE.PlaneGeometry(w,w).rotateY(Math.PI),t=g.attributes.uv;for(let k=0;k<4;k++)t.setXY(k,(i%8+.04+t.getX(k)*.92)/8,1-((i>>3)+.04+(1-t.getY(k))*.92)/4);return put(g,m,p,rot)}
  const X=.775

  // dashboard on two levels: a leather top that runs into the doors, a band of carbon, saddle leather below
  const sweep=x=>-.055*S(.48,X,Math.abs(x)),span=(pts,m,nu=30,nv=pts.length*3,a=-X,b=X)=>put(skin((u,v)=>{const x=mix(a,b,u),p=poly(pts,v),k=S(1,.55,p[0]);return[x,p[1]-.006*Math.abs(x/X)**4,p[0]+sweep(x)*k]},q(nu),q(nv)),m)
  span([[1.15,.825],[1.0,.852],[.84,.868],[.70,.874],[.60,.873],[.560,.868],[.540,.858],[.532,.846],[.534,.832],[.545,.826]],1,36)
  span([[.545,.827],[.541,.822],[.542,.800],[.541,.780],[.546,.775]],9,30,8);span([[.546,.776],[.534,.776],[.530,.7725],[.534,.769],[.546,.769]],3,30,8)
  span([[.545,.770],[.532,.766],[.526,.754],[.528,.72],[.540,.665],[.566,.60],[.62,.53],[.72,.465],[.86,.42],[1.12,.40]],4,30,26)
  for(const o of[0,.007])thread(Array.from({length:17},(_,i)=>{const x=mix(-.765,.765,i/16);return[x,.8755-.006*Math.abs(x/X)**4,.580+o+sweep(x)]}),60)
  run(Array.from({length:17},(_,i)=>{const x=mix(-.765,.765,i/16);return[x,.7655,.5285+sweep(x)]}),.0016,17,40)
  // glove box: its joint, a lock
  run([[-.20,.745,.524],[-.62,.745,.514],[-.65,.72,.512],[-.64,.635,.536],[-.60,.612,.548],[-.22,.612,.558],[-.19,.64,.546],[-.18,.72,.525],[-.20,.745,.524]],.0018,10,60);rb(.085,.014,.014,.005,3,[-.41,.728,.522])
  // air vents: a frame, a dark box, slats, a slider
  const vent=(x,w,h,y=.800)=>{const z=.532+sweep(x),a=Math.sign(x)*.20*S(.4,.7,Math.abs(x));const G=[];const n=l.length;rb(w+.012,h+.012,.016,.008,15,[0,0,.006]);rb(w,h,.014,.006,10,[0,0,.0035]);for(let i=0;i<4;i++)rb(w-.008,.0022,.016,.001,8,[0,(i-1.5)*h/4.4,-.003],[.35,0,0]);rb(.007,h*.72,.010,.002,3,[w*.12,0,-.009]);for(let i=n;i<l.length;i++)l[i][0].rotateY(a).translate(x,y,z);return G}
  vent(.675,.105,.036);vent(-.675,.105,.036);vent(.066,.115,.036);vent(-.066,.115,.036)
  // start button beside the wheel, light switch
  ring(.0165,.0022,15,[.575,.800,.522]);cyl(.0155,.0155,.010,16,[.575,.800,.526],[Math.PI/2,0,0]);sign('start',.019,[.575,.800,.5195]);ring(.015,.002,3,[.155,.800,.531]);cyl(.014,.014,.012,10,[.155,.800,.533],[Math.PI/2,0,0]);sign('hazard',.017,[.155,.800,.5255],0,16.4)
  // the cowl over the instruments and their dark frame
  const cowl=u=>{const e=Math.abs(u);return mix(.872,.957,1-S(.74,1.02,e)**1)-.010*e*e};put(skin((u,v)=>{const k=u*2-1,h=cowl(k),p=poly([[.80,.870],[.72,mix(.872,h,.62)],[.62,h-.002],[.52,h],[.502,h-.003],[.497,h-.009],[.503,h-.015],[.53,h-.017],[.60,h-.018]],v);return[.36+k*.205,Math.max(p[1],.866),p[0]+.012*k*k]},q(40),q(24)),1)
  for(const o of[.518,.525])thread(Array.from({length:21},(_,i)=>{const k=mix(-.70,.70,i/20);return[.36+k*.205,cowl(k)+.0012,o+.012*k*k]}),44)
  put(skin((u,v)=>{const k=u*2-1;return[.36-k*.178,mix(.829,.944,v),.574-.022*k*k+(v-.5)*.022]},q(20),2),8)
  // the screen in the middle stands free, thin, with a metal edge
  rb(.312,.142,.010,.009,3,[0,.908,.560],[.17,0,0]);rb(.308,.138,.012,.008,8,[0,.908,.5585],[.17,0,0]);rb(.10,.05,.04,.01,10,[0,.855,.590])
  // climate: a gloss panel, two knobs with their temperature, a row of knurled switches
  rb(.255,.050,.014,.008,8,[0,.738,.522],[-.05,0,0]);for(const s of[-1,1]){cyl(.0195,.0205,.022,3,[s*.098,.738,.508],[Math.PI/2-.05,0,0],36);ring(.0185,.0016,15,[s*.098,.739,.4965]);cyl(.0165,.0165,.003,8,[s*.098,.739,.4963],[Math.PI/2-.05,0,0]);sign(s>0?'21°':'22°',.026,[s*.098,.739,.4945])}
  ['front','rear','fan','AUTO'].forEach((s,i)=>{const x=.051-i*.034;rb(.030,.026,.006,.003,10,[x,.739,.514]);sign(s,.021,[x,.739,.5105])});for(let i=0;i<5;i++){const x=.072-i*.036;rb(.020,.006,.026,.0028,15,[x,.702,.512],[-.25,0,0]);rb(.030,.022,.008,.003,8,[x,.701,.5235]);sign(['esc','sport','seat','lock','mode'][i],.014,[x,.6845,.5195])}

  // centre console: it runs down from the dash, gloss top, selector, cup holders, arm rest
  const top=z=>mix(.598,.735,S(.27,.535,z)),wid=z=>mix(.122,.135,S(.2,.5,z));put(skin((u,v)=>{const z=mix(.54,-.46,v),p=poly([[1.06,.30],[1.05,.45],[1.0,.0],[.97,.0],[.90,.0]].map((a,i)=>[a[0],i<2?a[1]:0]),0);const k=u*2-1,w=wid(z),e=Math.abs(k),s=Math.sign(k);return e>.55?[s*w*(1+.10*S(.62,1,e)),mix(top(z)-.006,.30,S(.58,1,e)),z]:[k/.55*w*.97,top(z)-.006*S(.45,.55,e),z]},40,50),1)
  put(skin((u,v)=>{const z=mix(.50,-.04,v),k=u*2-1;return[k*wid(z)*.80,top(z)+.0035-.004*Math.abs(k)**8,z]},10,27),8);for(const s of[-1,1]){run(Array.from({length:12},(_,i)=>{const z=mix(.50,-.04,i/11);return[s*wid(z)*.82,top(z)+.002,z]}),.0018,3,24);thread(Array.from({length:14},(_,i)=>{const z=mix(.49,-.42,i/13);return[s*wid(z)*.985,top(z)-.006,z]}),40)}
  // the selector: a short lever in a metal gate
  rb(.066,.006,.100,.003,3,[.0,.605,.165]);rb(.050,.008,.084,.003,10,[.0,.6055,.165]);cyl(.009,.012,.035,15,[0,.62,.168],[.16,0,0]);rb(.038,.050,.046,.015,8,[0,.652,.173],[.16,0,0]);rb(.030,.006,.036,.003,3,[0,.6765,.177],[.16,0,0]);['P','R','N','D'].forEach((s,i)=>sign(s,.012,[.029,.6098,.198-i*.021],[-Math.PI/2+0,Math.PI,0].map((v,k)=>k===0?Math.PI/2:0)))
  for(const s of[-1,1])for(let i=0;i<4;i++){rb(.023,.007,.019,.0025,8,[s*.066,.6045,.205-i*.026]);sign([['car','esc','sport','seat'],['mode','lock','menu','seat']][s>0?0:1][i],.013,[s*.066,.6086,.205-i*.026],[Math.PI/2,0,0])}
  // drive mode dial, two cup holders
  cyl(.021,.023,.016,3,[0,.612,.075],0,36);ring(.0185,.0016,15,[0,.620,.075],[Math.PI/2,0,0]);cyl(.017,.017,.002,8,[0,.6205,.075]);sign('mode',.020,[0,.6222,.075],[Math.PI/2,0,0]);for(const s of[-1,1]){ring(.038,.003,15,[s*.046,.603,.008],[Math.PI/2,0,0]);cyl(.036,.034,.003,10,[s*.046,.6025,.008]);ring(.022,.0015,10,[s*.046,.6045,.008],[Math.PI/2,0,0],20)}
  rb(.225,.070,.375,.028,4,[0,.622,-.245]);for(const s of[-1,1])thread([[s*.085,.6572,-.08],[s*.085,.6582,-.24],[s*.085,.6572,-.41]],26)
  cyl(.0065,.0065,.07,10,[-.135,.60,-.28],[0,0,.25]);rb(.030,.055,.022,.006,10,[.145,.575,-.24]);rb(.020,.012,.010,.002,16,[.145,.606,-.24])

  // doors: dark leather on top, saddle leather and carbon in the middle, arm rest, handle, speaker, pocket
  for(const s of[-1,1]){const arm=z=>S(-.62,-.40,z)*(1-S(.22,.40,z)),door=(pts,m,a=.60,b=-1.02,n=26)=>put(skin((u,v)=>{const z=mix(a,b,u),p=poly(pts,v),k=p[2]?arm(z)*p[2]:0;return[s*(p[0]-k-.012*S(.3,.65,z)*S(.5,.8,p[1])),p[1],z]},q(n),q(pts.length*3)),m)
    door([[.84,.862,0],[.805,.874,0],[.775,.874,0],[.757,.866,0],[.750,.850,0],[.752,.825,0],[.758,.815,0]],1);door([[.757,.816,0],[.752,.812,0],[.755,.775,0],[.757,.772,0]],9,.60,-.62);door([[.757,.7735,0],[.750,.7715,0],[.757,.768,0]],15,.60,-.62);door([[.757,.770,0],[.753,.76,0],[.758,.72,0],[.755,.700,.004],[.752,.692,.055],[.748,.686,.075],[.746,.674,.080],[.748,.655,.072],[.752,.632,.030],[.757,.60,0]],4);door([[.757,.602,0],[.752,.59,0],[.757,.50,0],[.742,.42,0],[.728,.40,0],[.728,.33,0],[.76,.28,0]],1)
    thread(Array.from({length:12},(_,i)=>[s*(.7515-.012*S(.3,.65,mix(.56,-.95,i/11))),.853,mix(.56,-.95,i/11)]),60);thread(Array.from({length:10},(_,i)=>{const z=mix(.20,-.42,i/9);return[s*(.7485-.075*arm(z)+.006),.6895,z]}),30);run(Array.from({length:10},(_,i)=>{const z=mix(.56,-.60,i/9);return[s*(.7495-.012*S(.3,.65,z)),.7675,z]}),.0016,17,24)
    // the handle in its bowl, window buttons, mirror knob, speaker with a metal ring
    rb(.010,.030,.120,.005,8,[s*.752,.790,.235]);rb(.014,.013,.092,.006,15,[s*.741,.792,.235]);const nw=s>0?4:2;rb(.050,.006,s>0?.118:.066,.003,8,[s*.700,.692,s>0?.085:.06]);for(let i=0;i<nw;i++){rb(.017,.008,.026,.003,10,[s*(.700+(s>0?(i&1?-.011:.011):0)),.696,(s>0?.060-(i>>1)*.036:.075-i*.032)],[-.18,0,0])}if(s>0){cyl(.010,.011,.012,3,[.700,.699,.118],0,20);sign('lock',.010,[s*.752-.006,.790,.155],[0,s*Math.PI/2,0])}
    put(new THREE.CircleGeometry(.075,q(36)).rotateY(-s*Math.PI/2),13,[s*.7525,.505,.43]);ring(.076,.004,3,[s*.753,.505,.43],[0,Math.PI/2,0],40);put(new THREE.CircleGeometry(.019,q(20)).rotateY(-s*Math.PI/2),13,[s*.7455,.815,.55]);ring(.020,.002,3,[s*.746,.815,.55],[0,Math.PI/2,0],20)
    put(skin((u,v)=>[s*mix(.757,.770,v),mix(.27,.84,v),mix(.56,1.14,u)],4,4),11)
    rb(.05,.11,.62,.02,1,[s*.745,.37,-.08]);rb(.020,.012,.60,.005,3,[s*.722,.425,-.08]);
    // pillars, roof edge, quarter panel, belt
    const beam=(a,b,w,h,m)=>{const A=V(a),B=V(b),d=B.clone().sub(A),L=d.length(),g=new THREE.CapsuleGeometry(1,2,3,q(14)).scale(w,1,h),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)/2*L);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V([0,1,0]),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());g.computeVertexNormals();l.push([g,m])}
    beam([s*.768,.835,1.06],[s*.605,1.325,.262],.019,.030,6);beam([s*.605,1.325,.262],[s*.585,1.345,-.90],.024,.026,6);beam([s*.585,1.34,-.50],[s*.775,.86,-.60],.016,.045,6);beam([s*.585,1.34,-.90],[s*.72,.90,-1.72],.03,.07,6);run([[s*.775,.882,.88],[s*.778,.884,.2],[s*.782,.882,-.58]],.0045,10,20)
    put(skin((u,v)=>[s*mix(.79,.70,u*u),mix(.30,.90,v),mix(-1.0,-1.85,u)],q(8),4),1);put(new THREE.PlaneGeometry(.046,.48,1,6),19,[s*.690,1.10,-.545],[.06,0,s*.385]);rb(.055,.075,.020,.008,10,[s*.612,1.285,-.52],[0,0,s*.36])
    // sun visor and the grip above the door
    rb(.37,.014,.140,.007,6,[s*.335,1.318,.165],[-.20,0,0]);run([[s*.573,1.315,.02],[s*.560,1.285,-.02],[s*.558,1.283,-.16],[s*.571,1.315,-.20]],.008,10,16,false,7)}

  // roof: lining around a glass panel, lamps and buttons over the windscreen, the mirror
  const roof=(a,b,c,d)=>put(skin((u,v)=>{const x=mix(a,b,u),z=mix(c,d,v);return[x,1.352-.020*Math.abs(x/.6)**3-.010*S(-.2,.3,z)-.05*S(-.55,-1.0,z),z]},q(12),q(8)),6);roof(-.60,.60,.27,.10);roof(-.60,.60,-.56,-.98);roof(.40,.60,.10,-.56);roof(-.60,-.40,.10,-.56);run([[.395,1.344,.09],[-.395,1.344,.09],[-.405,1.344,.08],[-.405,1.344,-.545],[-.395,1.344,-.555],[.395,1.344,-.555],[.405,1.344,-.545],[.405,1.344,.08],[.395,1.344,.09]],.005,10,60)
  put(skin((u,v)=>[mix(-.60,.60,u),1.325-.012*Math.sin(v*3.14)+.006,mix(.285,.235,v)],q(12),4),6);rb(.170,.022,.100,.010,10,[0,1.322,.175],[-.14,0,0]);for(const s of[-1,1]){rb(.044,.006,.030,.003,17,[s*.048,1.3105,.165],[-.14,0,0]);rb(.020,.006,.016,.002,8,[s*.016,1.3105,.165],[-.14,0,0])}
  cyl(.006,.007,.060,10,[0,1.285,.292],[.25,0,0],12);cyl(.013,.013,.012,10,[0,1.258,.285],[1.4,0,0],14)
  // floor, pedals, foot rest, mats, wiper arms under the windscreen
  put(skin((u,v)=>[mix(-.78,.78,u),.305+.16*S(.62,1.05,mix(1.1,-1.3,v)),mix(1.1,-1.3,v)],q(10),q(12)),11);for(const s of[-1,1]){rb(.44,.014,.62,.02,11,[s*.40,.318,.26]);run([[s*.19,.327,.55],[s*.61,.327,.55],[s*.61,.327,-.04],[s*.19,.327,-.04]],.003,4,40,true)}
  put(skin((u,v)=>[mix(-.77,.77,u),mix(.30,.62,v),mix(1.02,1.14,v)],4,4),11)
  for(const[x,w,h,y]of[[.395,.085,.060,.455],[.285,.052,.130,.43]]){rb(w,h,.012,.006,3,[x,y,.765],[.45,0,0]);for(let i=-1;i<2;i++)rb(w*.72,.007,.006,.002,10,[x,y+i*h*.24,.757+i*h*.11],[.45,0,0]);rb(.014,.16,.014,.005,10,[x,y+.085,.82],[.3,0,0])}rb(.075,.22,.02,.006,3,[.60,.44,.80],[.55,0,0])
  for(const[x,a]of[[.50,-.10],[-.18,-.08]]){rb(.56,.010,.012,.004,10,[x,.872,1.075],[0,0,a*.35]);rb(.50,.016,.004,.001,10,[x,.866,1.083],[0,0,a*.35])}

  // four seats: a quilted middle, bolsters that hold, a carbon shell
  const seat=(cx,cz,k,back)=>{const at=p=>[cx+p[0]*k,.335+(p[1]-.335)*k,cz+p[2]*k],w=v=>.245-.040*S(.55,.80,v)-.075*S(.80,.97,v),face=(u,v,o=0)=>{const e=Math.abs(u),b=S(.52,.86,e)*(1-S(.72,.92,v)*.75);return[u*w(v),.47+.66*v,-.27-.17*v-.05*v*v+.030*S(.72,.95,v)+b*.085-S(.90,1,e)*.055-o*(1-.4*e*e)]},pad=(u,v)=>{const e=Math.abs(u),z=mix(-.27,.235,v),b=S(.55,.86,e);return[u*.255,.425+.035*v+b*.060-S(.92,1,e)*.075-.045*S(.90,1,v)+.02*S(.0,-.1,v-.1),z]}
    const go=(f,a,b,nu,nv,m)=>put(skin((u,v)=>at(f(mix(a,b,u),v)),q(nu),q(nv)),m);for(const f of[face,pad]){go(f,-.56,.56,10,20,12);go(f,.56,1,10,20,1);go(f,-1,-.56,10,20,1);for(const s of[-1,1])thread(Array.from({length:14},(_,i)=>{const p=at(f(s*.56,.02+.95*i/13));return[p[0],p[1]+.0008,p[2]+(f===face?.0015:0)]}),40)}
    go((u,v)=>{const p=face(u,v,.055);return[p[0],p[1],Math.min(p[2],face(u,v)[2]-.002)]},-1,1,16,16,back);go((u,v)=>face(u,1,.055*v),-1,1,14,3,back);put(skin((u,v)=>{const a=u*Math.PI*2,x=Math.cos(a),z=Math.sin(a);return at([x*.245,mix(.325,.42,v),-.02+z*.25])},q(20),2),10)
    // openings for the belt
    for(const s of[-1,1]){const p=face(s*.42,.80);rb(.060*k,.024*k,.012,.006,10,at([p[0],p[1],p[2]+.003]),[-.25,0,s*-.25])}}
  seat(.36,-.10,1,9);seat(-.36,-.10,1,9);seat(.33,-.82,.80,1);seat(-.33,-.82,.80,1);rb(1.5,.03,.62,.01,1,[0,.872,-1.52]);rb(1.1,.5,.05,.02,1,[0,.60,-1.28],[.12,0,0]);for(const s of[-1,1]){put(new THREE.CircleGeometry(.07,q(24)).rotateX(-Math.PI/2),13,[s*.45,.889,-1.50]);ring(.071,.003,10,[s*.45,.889,-1.50],[Math.PI/2,0,0],24)}
  // steering column with its two levers
  rb(.110,.090,.20,.03,10,[.36,.800,.475],[.38,0,0]);for(const s of[-1,1]){run([[.36+s*.040,.822,.425],[.36+s*.095,.830,.418],[.36+s*.168,.845,.410]],.0065,10,12,false,8);rb(.040,.017,.015,.006,10,[.36+s*.170,.8455,.4095],[0,0,s*.10]);ring(.0085,.0018,3,[.36+s*.140,.839,.413],[0,Math.PI/2,0],14)}
  return merge(l)}

// the wheel: flat at the bottom, three spokes, buttons, paddles. No hands on it
function wheel(LOW){const l=[],q=n=>LOW?Math.max(3,Math.round(n*.6)):n,put=(g,m,p,r)=>{if(r){g.rotateX(r[0]);g.rotateY(r[1]);g.rotateZ(r[2])}if(p)g.translate(...p);l.push([g,m]);return g},rb=(w,h,d,r,m,p,rot)=>put(new RoundedBoxGeometry(w,h,d,LOW?1:3,Math.min(r,w/2-1e-4,h/2-1e-4,d/2-1e-4)),m,p,rot)
  const R=.172,edge=(a,r=R)=>{const x=Math.cos(a)*r,y=Math.sin(a)*r,f=-r*.80;if(y>=f)return[x,y,0];return[x*.995,f-(f-y)*.14,0]},curve=(r,z)=>new THREE.CatmullRomCurve3(Array.from({length:72},(_,i)=>{const p=edge(i/72*Math.PI*2,r);return V([p[0],p[1],z])}),true)
  // the rim is thicker where the thumbs rest, at ten and two
  const rim=curve(R,0),g=new THREE.TubeGeometry(rim,q(120),.0150,q(14),true);{const p=g.attributes.position,c=V([0,0,0]);for(let i=0;i<p.count;i++){const a=Math.atan2(p.getY(i),p.getX(i)),e=edge(a);c.set(...e);const th=1+.16*Math.exp(-((Math.abs(Math.abs(a)-Math.PI/2)-1.12)**2)*18)*(a>0?1:0);p.setXYZ(i,c.x+(p.getX(i)-c.x)*th,c.y+(p.getY(i)-c.y)*th,p.getZ(i)*th*1.10)}g.computeVertexNormals()}l.push([g,2])
  {const c=curve(R-.0155,-.0035),t=new THREE.TubeGeometry(c,q(150),.0012,4,true),u=t.attributes.uv,L=c.getLength();for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*L);l.push([t,5])}
  put(new THREE.TorusGeometry(R,.0158,q(12),6,.085).scale(1,1,1.10).rotateZ(Math.PI/2-.0425),4)
  // spokes: metal, with a dark island for the buttons on each side
  const spoke=(s)=>{put(skin((u,v)=>{const x=mix(.045,.160,u),h=mix(.030,.0145,S(0,.8,u)),k=v*2-1;return[s*x,.010+k*h-.006*u,.004-.016*(1-Math.abs(k)**4)+.010*(1-u)*0]},q(14),q(8)),3);rb(.062,.044,.012,.010,8,[s*.094,.010,-.014],[0,0,0]);put(skin((u,v)=>{const a=mix(1.15,.95,v),y=mix(-.045,edge(-a)[1]+.008,v),x=mix(.022,.040,v)+(u-.5)*mix(.018,.013,v);return[s*x,y,.002-.012*Math.sin(u*Math.PI)]},q(6),q(12)),3)};spoke(1);spoke(-1)
  const sign=(name,w,p)=>{const i=SIGN.indexOf(name),g=new THREE.PlaneGeometry(w,w).rotateY(Math.PI),t=g.attributes.uv;for(let k=0;k<4;k++)t.setXY(k,(i%8+.04+t.getX(k)*.92)/8,1-((i>>3)+.04+(1-t.getY(k))*.92)/4);put(g,14,p)}
  for(const s of[-1,1]){const set=s>0?['vol','phone','+','−']:['menu','car','prev','next'];[[.011,.0105],[-.011,.0105],[.011,-.0105],[-.011,-.0105]].forEach(([dx,dy],i)=>{rb(.019,.0165,.006,.003,10,[s*.096+dx,.010+dy,-.0205]);sign(set[i],.0125,[s*.096+dx,.010+dy,-.0239])});put(new THREE.CylinderGeometry(.0045,.0045,.013,q(14)).rotateZ(Math.PI/2),3,[s*.096,.010,-.0225])}
  // the cushion in the middle with a plain ring as its mark
  {const h=new THREE.Shape(),p=[[-.050,.040],[.050,.040],[.060,.018],[.050,-.030],[.030,-.052],[-.030,-.052],[-.050,-.030],[-.060,.018]];const c=new THREE.CatmullRomCurve3(p.map(a=>V([a[0],a[1],0])),true,'catmullrom',.35).getPoints(q(48));h.setFromPoints(c.map(a=>new THREE.Vector2(a.x,a.y)));put(new THREE.ExtrudeGeometry(h,{depth:.014,bevelEnabled:true,bevelSize:.007,bevelThickness:.009,bevelSegments:LOW?2:5}),1,[0,0,-.020]);const cc=new THREE.CatmullRomCurve3(p.map(a=>V([a[0]*.97,a[1]*.97,-.0288])),true,'catmullrom',.35),t=new THREE.TubeGeometry(cc,q(70),.0009,4,true),u=t.attributes.uv,L=cc.getLength();for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*L);l.push([t,5])}
  put(new THREE.TorusGeometry(.0125,.0016,8,q(30)),15,[0,.002,-.0300]);put(new THREE.CircleGeometry(.0115,q(24)).rotateY(Math.PI),7,[0,.002,-.0298]);put(new THREE.CylinderGeometry(.045,.055,.05,q(28)).rotateX(Math.PI/2),10,[0,0,.022])
  // drive mode dial under the right spoke, paddles behind
  put(new THREE.CylinderGeometry(.0125,.0135,.014,q(24)).rotateX(Math.PI/2),3,[-.062,-.040,-.014]);put(new THREE.CircleGeometry(.0105,q(20)).rotateY(Math.PI),8,[-.062,-.040,-.0212]);sign('sport',.012,[-.062,-.040,-.0215])
  for(const s of[-1,1]){put(skin((u,v)=>{const y=mix(-.030,.072,v),x=mix(.088,.140-.012*Math.abs(v-.5)*2,u);return[s*x,y,.030-.010*u]},q(6),q(8)),8);sign(s>0?'−':'+',.016,[s*.126,.052,.0195])}
  return merge(l)}

export function makeCabin({U,FOG,CSH,LOW,map}){
  const uD={value:0},uP={value:new THREE.Color()},uG={value:new THREE.Vector4()},uZ={value:new THREE.Vector4()},uI={value:new THREE.Matrix4()},{uMv,uMk,mv}=REAR,ic={value:signs()},root=new THREE.Group()
  const mat=(frag,o={},own={})=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...U,uD,uP,uG,uZ,uI,uMv,uMk,mv,ic,...own},vertexShader:`attribute float mt;uniform mat4 uI;varying vec3 vN,vP,vL,vO,vC;varying vec2 q;varying float m;void main(){vL=position;vO=normal;m=mt;q=uv;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vP=w.xyz;vC=(uI*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform vec3 uUp,uP;uniform float uD,uNite,uT;uniform vec4 uG,uZ;uniform mat4 uI,uMv;uniform float uMk;uniform sampler2D mv,ic;varying vec3 vN,vP,vL,vO,vC;varying vec2 q;varying float m;${FOG}${CSH}${REAL}${ENV}`+frag,...o})
  const soft=mat(`
    // where the sun gets in: followed from the point to the window it comes through. L: towards the sun, in the frame of the car
    float sunIn(vec3 p,vec3 L){float s=1.;if(L.y>.01){vec3 h=p+L*max(1.34-p.y,0.)/L.y;vec2 a=abs(h.xz-vec2(0.,-.33));float in0=(1.-smoothstep(.585,.615,a.x))*(1.-smoothstep(.58,.62,a.y)),pane=(1.-smoothstep(.385,.41,a.x))*(1.-smoothstep(.0,.03,abs(h.z+.232)-.318));s*=1.-in0*(1.-.42*pane);}
      float tx=(.78*sign(L.x)-p.x)/(abs(L.x)<1e-3?1e-3:L.x);if(tx>0.){vec3 h=p+L*tx;float w=step(-1.9,h.z)*step(h.z,1.05);s*=mix(1.,smoothstep(.870,.890,h.y)*(1.-smoothstep(.030,.045,.075-abs(h.z+.58)+.0)),w*step(h.y,1.33));}
      float tz=((L.z>0.?1.10:-1.75)-p.z)/(abs(L.z)<1e-3?1e-3:L.z);if(tz>0.){float y=p.y+L.y*tz;s*=mix(1.,smoothstep(.855,.875,y),step(abs(p.x+L.x*tz),.80));}return s;}
    // what polished things mirror in here: bright windows, dark trim
    vec3 room(vec3 r,vec3 L){vec3 c=(uI*vec4(r,0.)).xyz;float w=smoothstep(-.02,.10,c.y)*(1.-smoothstep(.55,.75,c.y)*smoothstep(.9,.5,abs(c.x)))*max(smoothstep(.25,.55,abs(c.x)),smoothstep(.2,.5,abs(c.z)));vec3 k=mix(vec3(.030)*(uRA+uRS*.06),skyl(normalize(r+uUp*max(0.,.06-dot(r,uUp))))*.62,w);return k;}
    void main(){float id=floor(m+.1);vec3 n=normalize(vN),v=normalize(-vP);if(dot(n,v)<0.)n=-n;vec3 a=abs(vO),L=normalize((uI*vec4(uRL,0.)).xyz);vec2 p=a.y>a.x&&a.y>a.z?vL.xz:a.x>a.z?vL.zy:vL.xy;float px=max(length(dFdx(vP)),length(dFdy(vP))),fine=1.-smoothstep(.0009,.0030,px);
      if(id==18.){ // the glass of the mirror: the picture behind the car, by the direction it really throws the look
        vec3 r=reflect(-v,n);vec4 h=uMv*vec4(r,1.);vec2 u=h.xy/max(h.w,.001);vec3 c=tone(mix(vec3(.05,.06,.04)*(uRA+uRS*.3),skyl(normalize(r+uUp*max(0.,.02-dot(r,uUp)))),smoothstep(-.03,.05,dot(r,uUp))));if(uMk>.5&&h.w>0.)c=mix(c,texture2D(mv,clamp(u,.002,.998)).rgb,step(abs(u.x-.5),.5)*step(abs(u.y-.5),.5));gl_FragColor=vec4(c*mix(vec3(.90,.94,.95),vec3(.55,.60,.66),uNite),1.);return;}
      vec3 al=vec3(.030),em=vec3(0.);float sp=.04,ro=.55,bump=0.,hg=0.,metal=0.;float g1=texture2D(uNz,p*6.5).r,g2=texture2D(uNz,p*17.+.37).g,big=texture2D(uNz,p*1.1).b;
      if(id<3.){al=id<1.5?vec3(.026,.027,.030):vec3(.020,.020,.022);hg=(g1*.6+g2*.4);bump=.0011;ro=.52;if(id>1.5&&abs(vL.x)>.105&&abs(vL.y)<.085){vec2 f=fract(p*210.)-.5;float d=1.-smoothstep(.16,.26,length(f));al*=1.-.75*d*fine;}}
      else if(id<3.5){float s=texture2D(uNz,vec2(p.x*1.3,p.y*42.)).r;al=vec3(.46,.47,.49)*(.82+.36*s);metal=1.;ro=.34;sp=.6;}
      else if(id<4.5){al=vec3(.215,.088,.036);hg=(g1*.6+g2*.4);bump=.0011;ro=.50;al*=.86+.28*big;}
      else if(id<5.5){float d=abs(fract(q.x/.0078)-.5);if(d>.36&&px<.0022)discard;al=vec3(.40,.31,.23)*(.8+.3*fine);ro=.8;if(px>.0022)al=mix(al,vec3(.16,.12,.09),.45);}
      else if(id<6.5){al=vec3(.110,.108,.104)*(.88+.24*g2);hg=g2;bump=.0006;ro=.95;sp=.01;}
      else if(id<7.5){al=pow(uP,vec3(2.2));sp=.10;ro=.1;}
      else if(id<8.5){al=vec3(.008);sp=.055;ro=.06;}
      else if(id<9.5){vec2 c=p*210.,f=floor(c);float t=step(mod(f.x+f.y,4.),1.5),fa=1.-smoothstep(.35,1.1,px*210.),k=mix(.5,t,fa);al=mix(vec3(.012),vec3(.045,.047,.051),k);sp=mix(.05,.14,k);ro=.16;vec2 w=fract(c)-.5;n=normalize(n+(uAx*(t-.5)*.10+uAz*(.5-t)*.10)*fa);}
      else if(id<10.5){al=vec3(.019,.0195,.021);hg=g2;bump=.0004;ro=.6;}
      else if(id<11.5){al=vec3(.028,.028,.030)*(.5+g2);hg=g2;bump=.002;ro=1.;sp=.0;}
      else if(id<12.5){vec2 k=vec2(vL.x,length(vec2(vL.y,vL.z)));float y=q.y*13.,d=abs(fract(y)-.5)*2.;hg=-pow(d,7.)*4.+g1*.3;bump=.0016;vec2 f=fract(p*230.)-.5;al=vec3(.205,.084,.034)*(.9+.2*big)*(1.-.45*pow(d,8.))*(1.-.7*(1.-smoothstep(.14,.24,length(f)))*fine);ro=.6;}
      else if(id<13.5){vec2 c=(p)*190.;c.x+=.5*mod(floor(c.y),2.);float d=1.-smoothstep(.24,.36,length(fract(c)-.5));al=mix(vec3(.10,.102,.108),vec3(.006),d*fine+.45*(1.-fine));metal=.5;sp=.2;ro=.4;}
      else if(id<14.5){float s=smoothstep(.35,.65,texture2D(ic,q).r);if(s<.02)discard;al=vec3(.62)*s;em=mix(vec3(.10),vec3(1.,.93,.84)*.55,max(uNite,.12))*s;if(s<.5)discard;sp=0.;}
      else if(id<15.5){al=vec3(.62,.63,.65);metal=1.;ro=.10;sp=.8;}
      else if(id<16.5){if(m>16.2){float s=smoothstep(.35,.65,texture2D(ic,q).r);if(s<.5)discard;em=vec3(.9,.05,.03)*(.25+.5*uNite);}al=vec3(.42,.020,.014);sp=.05;ro=.25;}
      else if(id<17.5){al=vec3(.18,.12,.07);em=mix(vec3(0.),vec3(1.,.50,.20)*.85,smoothstep(.12,.7,uNite));ro=.4;}
      else{vec2 f=vec2(vL.y*420.,q.x*16.);al=vec3(.24,.018,.014)*(.72+.35*smoothstep(.2,.8,abs(fract(f.y)-.5)*2.))*(.85+.25*step(.5,fract(f.x))*fine);ro=.8;}
      if(bump>0.&&fine>.01){vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1);vec3 gd=sign(dt)*(dFdx(hg)*r1+dFdy(hg)*r2);n=normalize(max(abs(dt),1e-9)*n-gd*bump*fine);if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);al*=mix(1.,.80+.40*hg,step(-.5,hg)*.6);}
      // daylight falls in through the glass: most near the windows, little in the footwell
      vec3 cn=(uI*vec4(n,0.)).xyz;float up=dot(n,uUp),hi=smoothstep(.30,.92,vC.y),win=.30+.45*smoothstep(-.3,.7,cn.y)+.25*max(-cn.z*.4+abs(cn.x)*.35,0.),ao=mix(.07,1.,hi*hi)*mix(.60,1.,smoothstep(-1.3,.9,vC.z));if(vC.y>1.24)ao*=.55+.25*smoothstep(.2,-.2,cn.y);
      float s=sunIn(vC+cn*.004,L)*shade(vP+uRL*2.6,uUp)*smoothstep(-.02,.05,dot(uRL,uUp)),nl=max(dot(n,uRL),0.);vec3 amb=uRA*win*ao*.92+uRB*.22*ao+uRS*.035*ao*(1.-.6*uNite);vec3 o=al*(1.-metal*.65)*(uRS*s*nl+amb);
      vec3 r=reflect(-v,n),h=normalize(v+uRL);float nv=max(dot(n,v),0.),F=sp+(1.-sp)*pow(1.-nv,5.)*(1.-ro)*.9,sh=mix(900.,12.,sqrt(ro));vec3 tint=mix(vec3(1.),al*1.5,metal);o+=room(normalize(mix(r,n,ro*.5)),L)*F*tint*mix(.25,1.,ao)*(1.-.45*ro);o+=uRS*s*tint*(sp+.02)*pow(max(dot(n,h),0.),sh)*mix(9.,.55,ro)*step(0.,nl)*min(nl*4.,1.);
      // at night the screens and the light strips fill the cabin
      o+=al*uNite*(vec3(.16,.19,.24)*smoothstep(.9,.0,length(vC-vec3(.15,.90,.45)))*(.4+.6*max(-cn.z,0.))+vec3(.30,.15,.06)*.28*hi);o+=em;gl_FragColor=vec4(tone(o),1.);}`)
  const GL='float gl(vec2 u,vec2 a,vec2 s,float i){vec2 f=(u-a)/s;if(f.x<0.||f.x>1.||f.y<0.||f.y>1.)return 0.;return textureLod(fc,vec2((i+.12+f.x*.76)/16.,mix(.045,.235,f.y)),lod).r;}'
  // the instruments. uG: speed in km/h, revs 0 to 1, gear (0 P, 1 R, 2 on), metres driven. uZ: how much each side of the car has taken
  const dial=mat(`uniform sampler2D fc;float lod;${GL}
    float ndl(vec2 p,float t,float a,float b,float w){float an=radians(225.-270.*t);vec2 d=vec2(cos(an),sin(an));float l=dot(p,d),s=abs(dot(p,vec2(-d.y,d.x))),f=fwidth(p.y);return(1.-smoothstep(w*mix(1.,.45,(l-a)/(b-a)),w*mix(1.,.45,(l-a)/(b-a))+f,s))*step(a,l)*step(l,b);}
    void main(){vec2 P=vec2(q.x*2048.,q.y*680.);vec2 u=vec2(q.x,1.-(1.-q.y)*680./1024.);lod=max(0.,log2(max(length(dFdx(P)),length(dFdy(P)))));vec3 c=textureLod(fc,u,lod).rgb;c*=c;vec2 a=P-vec2(385.,350.),b=P-vec2(1024.,350.),d=P-vec2(1663.,350.);vec3 red=vec3(1.,.13,.05);
      // a soft trail of light behind the needle of the rev counter
      float an=atan(b.y,b.x),tt=clamp((radians(225.)-(an<radians(-90.)?an+6.28318:an))/radians(270.),0.,1.),rr=length(b);c+=mix(vec3(.10,.30,.55),red,smoothstep(.72,.92,tt))*step(tt,uG.y)*smoothstep(.0,1.,tt/max(uG.y,.05))*smoothstep(210.,300.,rr)*step(rr,306.)*.55;
      c=mix(c,red*1.1,ndl(b,uG.y,168.,290.,8.));c=mix(c,red*1.1,ndl(a,min(uG.x/320.,1.),-34.,212.,7.));c=mix(c,vec3(.035),1.-smoothstep(25.,28.,length(a)));
      float v=floor(uG.x+.5),h=floor(v/100.),z=floor(mod(v,100.)/10.),e=mod(v,10.),w=0.;vec2 s=vec2(92.,150.);if(h>.5)w+=gl(b,vec2(-138.,-64.),s,h);if(v>9.5)w+=gl(b,vec2(h>.5?-46.:-92.,-64.),s,z);w+=gl(b,vec2(h>.5?46.:v>9.5?0.:-46.,-64.),s,e);c=mix(c,vec3(1.),w);
      c=mix(c,vec3(.45,.85,1.),gl(b,vec2(-28.,-216.),vec2(56.,88.),uG.z<.5?10.:uG.z<1.5?11.:13.));
      // the car from above, hit sides glow
      vec2 k=abs(d-vec2(0.,0.))-vec2(58.,140.);float bd=max(k.x,k.y),hit=max(max(uZ.x*smoothstep(60.,140.,d.y),uZ.y*smoothstep(-60.,-140.,d.y)),max(uZ.z*smoothstep(-10.,-55.,d.x),uZ.w*smoothstep(10.,55.,d.x))*(1.-smoothstep(90.,150.,abs(d.y))*.6));c+=mix(vec3(.03,.30,.16),mix(vec3(1.,.55,.05),red,smoothstep(.35,.8,hit)),smoothstep(.04,.25,hit))*(1.-smoothstep(-1.,1.,bd))*.55;
      float ra=length(d),tg=clamp((radians(225.)-(atan(d.y,d.x)<radians(-90.)?atan(d.y,d.x)+6.28318:atan(d.y,d.x)))/radians(270.),0.,1.);c+=mix(vec3(.10,.80,.42),red,smoothstep(.35,.9,uD))*smoothstep(214.,218.,ra)*(1.-smoothstep(232.,236.,ra))*step(tg,1.-uD*.97)*step(.002,tg)*.9;
      vec2 ed=min(q,1.-q);c*=smoothstep(.0,.02,ed.x)*smoothstep(0.,.04,ed.y);vec3 vv=normalize(vP);c=c*mix(.95,.62,uNite)+vec3(.010)*uRA;gl_FragColor=vec4(tone(c*1.5),1.);}`,{},{fc:{value:dials()}})
  // the screen in the middle: the map of the game, and how the car is
  const mapT=map?new THREE.CanvasTexture(map):new THREE.DataTexture(new Uint8Array([20,24,30,255]),1,1);mapT.colorSpace=THREE.NoColorSpace;mapT.generateMipmaps=false;mapT.minFilter=THREE.LinearFilter;mapT.needsUpdate=true;const mS={value:new THREE.Vector2(1,1)}
  const scr=mat(`uniform sampler2D mp;uniform vec2 mS;float sb(vec2 p,vec2 b,float r){vec2 k=abs(p)-b+r;return length(max(k,0.))+min(max(k.x,k.y),0.)-r;}
    void main(){vec2 p=vec2((q.x-.5)*.290,(q.y-.5)*.120);float f=fwidth(p.x);vec3 c=mix(vec3(.010,.014,.022),vec3(.020,.030,.045),q.y);
      vec2 a=p-vec2(-.036,0.);float d=sb(a,vec2(.101,.053),.006);if(d<f){vec2 s=a/vec2(.202,.106),k=mS.x/mS.y>1.9057?vec2(1.9057*mS.y/mS.x,1.):vec2(1.,mS.x/mS.y/1.9057);vec3 t=texture2D(mp,.5+s*k).rgb;t*=mix(1.,.45,uNite);c=mix(c,t*t,1.-smoothstep(-f,f,d));
        vec2 w=a;float tr=max(abs(w.x)*1.9+w.y-.0075,-w.y-.005);tr=max(tr,-(max(abs(w.x)*1.9+w.y+.0015,-w.y-.005)));c=mix(c,vec3(1.,.16,.07),(1.-smoothstep(-f,f,tr)));}
      // right: three tiles
      for(int i=0;i<3;i++){vec2 b=p-vec2(.105,.036-.036*float(i));float e=sb(b,vec2(.033,.0155),.004);c=mix(c,vec3(.035,.050,.075),1.-smoothstep(-f,f,e));if(e<0.){if(i==0){float n=floor((b.x+.0275)/.011),x=fract((b.x+.0275)/.011);if(n>=0.&&n<5.&&x>.15&&x<.85&&b.y>-.009&&b.y<-.009+.0036*(n+1.))c=mix(vec3(.08,.10,.13),mix(vec3(.10,.85,.45),vec3(1.,.15,.06),smoothstep(.3,.85,uD)),step(n,4.99-uD*4.6));}
          else if(i==1){float y=.006*sin(b.x*260.+uT*3.)*exp(-b.x*b.x*1800.)*(.4+.6*abs(sin(uT*1.7)));c=mix(c,vec3(.25,.65,1.),1.-smoothstep(.0008,.0008+f*1.5,abs(b.y-y)));}
          else{float n=floor((b.x+.027)/.0135),x=(fract((b.x+.027)/.0135)-.5)*.0135;c=mix(c,n<.5?vec3(1.,.5,.15):vec3(.55,.62,.70),(n>=0.&&n<4.)?1.-smoothstep(.0035,.0035+f,length(vec2(x,b.y))):0.);}}}
      gl_FragColor=vec4(pow(c,vec3(1./2.2))*mix(.96,.72,uNite),1.);}`,{},{mp:{value:mapT},mS})
  // cracks in the windscreen, more with every hard hit
  const glassM=mat(`float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float cr(vec2 p,vec2 c,float s,float k){vec2 d=p-c;float r=length(d),a=atan(d.y,d.x)/6.2832*s,i=floor(a+.5),w=fwidth(r)*1.1,o=0.;float an=(i+(H(vec2(i,s))-.5)*.7)/s*6.2832+.05*sin(r*34.+i)+.03*sin(r*71.+i*3.);float len=k*(.35+.9*H(vec2(i,s+3.)));vec2 e=vec2(cos(an),sin(an));o=(1.-smoothstep(w*.4,w*1.4,abs(dot(d,vec2(-e.y,e.x)))))*step(r,len)*step(0.,dot(d,e));float ri=abs(fract(r*13.+H(vec2(i,9.))*.8)-.5)/13.;o=max(o,(1.-smoothstep(w*.4,w*1.3,ri))*step(r,k*.38)*step(.35,H(vec2(i,floor(r*13.)))));return max(o,(1.-smoothstep(.010,.018,r)));}
    void main(){vec2 p=vec2(vL.x,vL.y*1.6);float a=0.;if(uD>.22)a=cr(p,vec2(-.32,1.66),13.,(uD-.18)*.8);if(uD>.5)a=max(a,cr(p,vec2(.16,1.86),11.,(uD-.46)*.9));if(uD>.75)a=max(a,cr(p,vec2(.52,1.62),12.,(uD-.7)*1.2));float gl=.035*smoothstep(1.,1.2,vL.y);gl_FragColor=vec4(tone((uRA+uRS*.25)*.9),a*.62+gl);}`,{transparent:true,depthWrite:false})
  const add=(g,m,to=root)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;to.add(o);return o},pane=add(new THREE.PlaneGeometry(1.40,.74,1,1).rotateX(1.10-Math.PI/2).translate(0,1.09,.65),glassM);pane.renderOrder=3
  const tint=add(new THREE.PlaneGeometry(.80,.64).rotateX(Math.PI/2).translate(0,1.346,-.232),mat('void main(){gl_FragColor=vec4(.010,.014,.018,.42);}',{transparent:true,depthWrite:false}));tint.renderOrder=3
  const fixed=add(build(LOW),soft);add(skin((u,v)=>{const k=1-u*2;return[.36+k*.170,mix(.831,.942,v),.569-.022*k*k+(v-.5)*.022]},16,2),dial);add(new THREE.PlaneGeometry(.290,.120).rotateY(Math.PI).rotateX(.17).translate(0,.9085,.5515),scr)
  // the mirror is turned so that it throws the driver's look straight back
  const mir=new THREE.Group(),lm=[],hw=.128,hh=.034,shp=(a,b)=>{const s=new THREE.Shape(),r=b*.85;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s};lm.push([new THREE.ExtrudeGeometry(shp(hw,hh),{depth:.010,bevelEnabled:true,bevelSize:.004,bevelThickness:.005,bevelSegments:3,curveSegments:8}).translate(0,0,-.016),10]);lm.push([new THREE.ShapeGeometry(shp(hw-.001,hh-.001),10).translate(0,0,.0005),18]);add(merge(lm),soft,mir);mir.position.set(0,1.235,.275);mir.lookAt(.36+1.02*0-.36+.616*1,1.235-.277,.275-1.745);root.add(mir)
  const W0=new THREE.Group(),W1=new THREE.Group();add(wheel(LOW),soft,W1);W0.add(W1);W0.position.set(.36,.845,.345);W0.rotation.x=.38;root.add(W0);let at=0
  return{root,wheel:W1,uD,uG,uZ,uI,tris:()=>{let n=0;root.traverse(o=>{if(o.isMesh)n+=o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3});return n},paint:c=>uP.value.set(c),
    // the map on the screen is the one of the game, a few times a second
    live(now){if(!map||now-at<(LOW?1000:300)||!map.width)return;at=now;if(mS.value.x!==map.width||mS.value.y!==map.height){mapT.dispose();mS.value.set(map.width,map.height)}mapT.needsUpdate=true}}}
