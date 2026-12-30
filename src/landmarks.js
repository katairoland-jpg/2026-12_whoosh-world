import * as THREE from 'three'
// A tiny cartoon kit. x = right, y = up, z = towards the front of the building. Metres.
const P={cream:'#fff0cf',stone:'#f2ddb8',white:'#fffaf0',red:'#e84e33',brick:'#f08a5a',green:'#3fc6a0',copper:'#7fb09a',grey:'#cfc6dc',dark:'#6d6188',gold:'#ffc928',blue:'#45aef0',steel:'#a9b6cf',sand:'#ffd98a',lawn:'#7fdc55',glass:'#7fd8ff',wood:'#c98b55',black:'#4a4163',pink:'#ffb3a0',
  lime:'#f2e3c1',chalk:'#fbf3e0',granite:'#cfb894',slate:'#6c7a94',lead:'#93a3b3',patina:'#62bba2',bronze:'#8f7350',tile:'#b8503f',iron:'#6f8f88'}
const TAU=Math.PI*2,HP=Math.PI/2,MET={gold:1,copper:1,steel:1,patina:1,bronze:1,iron:1}
// surface code for the shader: metal .4, smooth glass .48, stone .3. Windows: 1 arched, 2 modern (glass above 38 m), 3 tall stone tower
const code=(c,o)=>o.m==='metal'||!o.m&&MET[c]?.4:o.m==='glass'||!o.m&&c==='glass'?.48:.3,winZ=(o,h)=>o.win===3?1000+h:o.win===2?h:-h
// plan outlines: rectangle and regular polygon, as [x,z] points
const sq=(w,d=w,x=0,z=0)=>[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]],ngon=(n,r,x=0,z=0,a=0)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(a+i*TAU/n),z+r*Math.sin(a+i*TAU/n)])
export class Kit{
  constructor(){this.p=[];this.n=[];this.c=[];this.a=[];this.i=[];this.solid=[];this.k=new THREE.Color()}
  add(g,col,m,win,O={}){if(m)g.applyMatrix4(m);const o=this.p.length/3,q=g.attributes.position,r=g.attributes.normal,ix=g.index;this.k.set(P[col]||col);const mc=code(col,O)
    for(let i=0;i<q.count;i++){this.p.push(q.getX(i),q.getY(i),q.getZ(i));this.n.push(r.getX(i)*127,r.getY(i)*127,r.getZ(i)*127,0);this.c.push(this.k.r*255,this.k.g*255,this.k.b*255,255);if(win)this.a.push(...win(i));else this.a.push(0,20,mc)}
    if(ix)for(let i=0;i<ix.count;i++)this.i.push(o+ix.getX(i));else for(let i=0;i<q.count;i++)this.i.push(o+i);return this}
  box(x,y,z,w,h,d,col,o={}){const g=new THREE.BoxGeometry(w,h,d),q=g.attributes.position.clone(),r=g.attributes.normal,t=new THREE.Matrix4().makeRotationY(o.r||0).setPosition(x,y+h/2,z)
    this.add(g,col,t,o.win&&(i=>{if(Math.abs(r.getY(i))>.5)return[0,h,0];const l=Math.abs(r.getX(i))>.5?d:w,s=Math.abs(r.getX(i))>.5?q.getZ(i):q.getX(i);return[(s/l+.5)*Math.max(1,Math.round(l/(o.cw||4))),q.getY(i)+h/2,winZ(o,h)]}),o)
    return o.ghost?this:this.hit(x,y,z,w,h,d,o.r)}
  hit(x,y,z,w,h,d,ro=0){const c=Math.cos(ro),s=Math.sin(ro);this.solid.push({b:y,t:y+h,r:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2*c+b*d/2*s,z-a*w/2*s+b*d/2*c])});return this}
  cyl(x,y,z,rt,rb,h,col,seg=12,o={}){const g=new THREE.CylinderGeometry(rt,rb,h,seg,1,!!o.open),n=g.attributes.normal,v=g.attributes.uv,cn=Math.max(1,Math.round(TAU*rb/(o.cw||4)));this.add(g,col,new THREE.Matrix4().setPosition(x,y+h/2,z),o.win&&(i=>Math.abs(n.getY(i))>.95?[0,h,0]:[v.getX(i)*cn,v.getY(i)*h,winZ(o,h)]),o)
    if(!o.ghost)this.solid.push({b:y,t:y+h*(rt<rb*.3?.5:1),r:Array.from({length:8},(_,i)=>[x+rb*Math.cos(i*.785),z+rb*Math.sin(i*.785)])});return this}
  cone(x,y,z,r,h,col,seg=12){return this.cyl(x,y,z,.01,r,h,col,seg,{ghost:1})}
  pyr(x,y,z,w,h,col,d=w,ro=0){const g=new THREE.ConeGeometry(Math.SQRT1_2,1,4,1).rotateY(Math.PI/4);return this.add(g.toNonIndexed(),col,new THREE.Matrix4().makeRotationY(ro).scale(new THREE.Vector3(w,h,d)).setPosition(x,y+h/2,z))}
  dome(x,y,z,r,k,col,seg=16){return this.add(new THREE.SphereGeometry(r,seg,8,0,7,0,Math.PI/2),col,new THREE.Matrix4().makeScale(1,k,1).setPosition(x,y,z))}
  ball(x,y,z,r,col,s=14){return this.add(new THREE.SphereGeometry(r,s,Math.max(3,Math.round(s*.7))),col,new THREE.Matrix4().setPosition(x,y,z))}
  roof(x,y,z,w,h,d,col,ro=0){ // gable, ridge along x
    const a=w/2,b=d/2,g=new THREE.BufferGeometry();const v=[-a,0,b, a,0,b, a,h,0, -a,0,b, a,h,0, -a,h,0, a,0,-b, -a,0,-b, -a,h,0, a,0,-b, -a,h,0, a,h,0, a,0,b, a,0,-b, a,h,0, -a,0,-b, -a,0,b, -a,h,0]
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return this.add(g,col,new THREE.Matrix4().makeRotationY(ro).setPosition(x,y,z))}
  beam(a,b,r,col,seg=5){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),l=d.length();const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())
    return this.add(new THREE.CylinderGeometry(r,r,l,seg),col,new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),q,new THREE.Vector3(1,1,1)))}
  curve(f,n,r,col){let p=f(0);for(let i=1;i<=n;i++){const q=f(i/n);this.beam(p,q,r,col);p=q}return this}
  ring(x,y,z,R,r,col,flat=1){return this.add(new THREE.TorusGeometry(R,r,6,32),col,new THREE.Matrix4().makeRotationX(flat?Math.PI/2:0).setPosition(x,y,z))}
  spire(x,y,z,w,h,s,c,rc,o={}){this.box(x,y,z,w,h,w,c,{win:1,cw:3,...o});return this.pyr(x,y+h,z,w*1.1,s,rc)}
  twin(w,z,s,h,sp,c,rc){return this.spire(-w,0,z,s,h,sp,c,rc).spire(w,0,z,s,h,sp,c,rc)}
  col(x0,x1,n,y,z,r,h,c){for(let i=0;i<n;i++)this.cyl(x0+(x1-x0)*i/(n-1),y,z,r,r,h,c,8,{ghost:1});return this}
  portico(z,w,h,n,c,rc=c){this.col(-w/2+1.5,w/2-1.5,n,2,z,1.1,h,c);this.box(0,h+2,z-1,w,2,5,c);const g=5;return this.add(new THREE.ConeGeometry(1,1,3),c,new THREE.Matrix4().makeScale(w*.58,w*.2,g).setPosition(0,h+4+w*.05,z-1))}
  deck(L,w,y,c='grey',t=1.6){return this.box(0,y-t,0,w,t,L,c)}
  suspension(L,w,y,t1,t2,ht,tc,cc,o={}){this.dk=()=>y;this.way(i=>[y,-L/2+L*i],48,w,1.6,'grey');for(const s of[-1,1]){const x=s*(w/2-.6)
      for(const t of[t1,t2]){this.box(x,-12,t,o.tw||3,ht+12,o.td||4,tc);if(o.cap)this.box(x,ht,t,4,1.4,5,o.cap)}
      const sag=k=>{const m=(t1+t2)/2,q=(k-m)/((t2-t1)/2);return y+2+(ht-y-3)*q*q};this.curve(i=>[x,sag(t1+(t2-t1)*i),t1+(t2-t1)*i],14,o.cr||.45,cc)
      this.beam([x,ht-1,t1],[x,y,-L/2],o.cr||.45,cc);this.beam([x,ht-1,t2],[x,y,L/2],o.cr||.45,cc)
      for(let i=1;i<16;i++){const z=t1+(t2-t1)*i/16;this.beam([x,y,z],[x,sag(z),z],.14,cc,3)}}
    for(const t of[t1,t2]){this.box(0,ht-(o.beam||4),t,w,o.beam||4,o.td||4,tc,{ghost:1})}return this}
  person(x,y,z,h,c){this.cyl(x,y,z,h*.1,h*.17,h*.62,c,10,{ghost:1});this.box(x,y+h*.55,z,h*.26,h*.25,h*.14,c,{ghost:1});return this.ball(x,y+h*.88,z,h*.09,c)}
  tower(n,w0,w1,h,c){for(let i=0;i<n;i++){const a=w0+(w1-w0)*i/n;this.box(0,h*i/n,0,a,h/n,a,c,{win:1,cw:4})}return this}
  // ---- finer tools ----
  // quads or triangles from corner points, flat shaded
  quads(l,col,o={}){const p=[],n=[],a=new THREE.Vector3(),b=new THREE.Vector3();for(const f of l){a.set(...f[1]).sub(b.set(...f[0]));b.set(...f[2]).sub(new THREE.Vector3(...f[0]));a.cross(b).normalize();for(const i of f[3]?[0,1,2,0,2,3]:[0,1,2]){p.push(...f[i]);n.push(a.x,a.y,a.z)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return this.add(g,col,null,0,o)}
  // skin over a stack of outlines [y,[[x,z],...]]. One point makes a tip, a point may carry its own height
  loft(R,col,o={}){const n=Math.max(...R.map(r=>r[1].length)),y0=R[0][0],H=o.H||R.at(-1)[0]-y0,at=(r,i)=>{const q=r[1][i%r[1].length];return[q[0],q[2]??r[0],q[1]]},len=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),P=[],N=[],A=[],full=R.find(r=>r[1].length===n)[1]
    let S=0;full.forEach((a,i)=>{const b=full[(i+1)%n];S+=a[0]*b[1]-b[0]*a[1]});const u=new THREE.Vector3(),v=new THREE.Vector3(),w=new THREE.Vector3(),mc=code(col,o)
    const tri=(a,b,c,ua,ub,uc)=>{if(S<0)[b,c,ub,uc]=[c,b,uc,ub];w.set(...a);u.set(...b).sub(w);v.set(...c).sub(w);u.cross(v);if(u.lengthSq()<1e-9)return;u.normalize();for(const[q,s]of[[a,ua],[b,ub],[c,uc]]){P.push(...q);N.push(u.x,u.y,u.z);o.win?A.push([s,q[1]-y0,winZ(o,H)]):A.push([0,20,mc])}}
    for(let i=0;i<n;i++){const L=Math.max(...R.map(r=>len(at(r,i),at(r,i+1))))||1,C=Math.max(1,Math.round(L/(o.cw||4)));for(let s=0;s<R.length-1;s++){const a=at(R[s],i),b=at(R[s],i+1),c=at(R[s+1],i+1),d=at(R[s+1],i),p=len(a,b)/L/2*C,q=len(c,d)/L/2*C,m=C/2;tri(a,d,c,m-p,m-q,m+q);tri(a,c,b,m-p,m+q,m+p)}}
    const T=R.at(-1);if(T[1].length>2&&o.cap!==0){const o2=o.win;for(const f of THREE.ShapeUtils.triangulateShape(T[1].map(q=>new THREE.Vector2(q[0],q[1])),[])){f.forEach(i=>{P.push(...at(T,i));N.push(0,1,0);A.push([0,o2?H:20,o2?0:mc])})}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));this.add(g,col,null,i=>A[i])
    if(!o.ghost)for(let s=0;s<R.length-1;s++){const a=R[s][1],b=R[s+1][1],r=a.length>2?a:b;if(r.length>2)this.solid.push({b:R[s][0],t:b.length>2?R[s+1][0]:(R[s][0]+R[s+1][0])/2,r:r.map(q=>[q[0],q[1]])})}return this}
  pin(x,y,z,w,h,s,c,rc=c){this.loft([[y,sq(w,w,x,z)],[y+h,sq(w,w,x,z)]],c,{ghost:1,cap:0});return this.loft([[y+h,sq(w*1.25,w*1.25,x,z)],[y+h+s,[[x,z]]]],rc,{ghost:1})}
  hip(x,y,z,w,d,h,col,tw=0,td=0,o={}){return this.loft([[y,sq(w,d,x,z)],[y+h,sq(tw,td,x,z)]],col,{ghost:1,cap:tw&&td?1:0,...o})}
  // round body from a profile [[radius,height],...], smooth shaded
  lathe(x,y,z,p,col,seg=12,o={}){const g=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(Math.max(q[0],.001),q[1])),seg);if(o.sx||o.sz)g.scale(o.sx||1,1,o.sz||1);const h=p.at(-1)[1]-p[0][1];if(o.hit)this.solid.push({b:y+p[0][1],t:y+p[0][1]+h*o.hit,r:ngon(8,Math.max(...p.map(q=>q[0])),x,z)})
    return this.add(g,col,new THREE.Matrix4().setPosition(x,y,z),0,o)}
  // open rod with few sides, and a chain of them
  bar(a,b,r,col,s=4,r2=r,o={}){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),l=d.length();if(l<.01)return this;const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())
    return this.add(new THREE.CylinderGeometry(r2,r,l,s,1,true),col,new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),q,new THREE.Vector3(1,1,1)),0,o)}
  bars(f,n,r,col,s=4,o){let p=f(0);for(let i=1;i<=n;i++){const q=f(i/n);this.bar(p,q,r,col,s,r,o);p=q}return this}
  post(x,y,z,r,h,c,s=6){return this.cyl(x,y,z,r*.86,r,h,c,s,{ghost:1,open:1})}
  posts(x0,x1,n,y,z,r,h,c,s=6){for(let i=0;i<n;i++)this.post(x0+(x1-x0)*i/(n-1),y,z,r,h,c,s);return this}
  // upright board cut to an outline [[x,y],...], d thick
  slab(x,y,z,pts,d,col,o={}){const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return this.add(g,col,new THREE.Matrix4().makeRotationY(o.r||0).setPosition(x,y,z),0,o)}
  // wall with n open arches, o.p = pointed
  arch(x,y,z,W,H,D,n,ow,oh,col,o={}){const p=[[-W/2,0]],m=o.s||4,ro=o.r||0,c=Math.cos(ro),s=Math.sin(ro),st=W/n,sp=oh-(o.p?.866:.5)*ow;for(let i=0;i<n;i++){const cx=-W/2+st*(i+.5);p.push([cx-ow/2,0]);for(let j=0;j<=m*(o.p?2:1);j++){if(o.p){const l=j<=m,t=(l?j:2*m-j)/m*Math.PI/3;p.push([cx+(l?1:-1)*(ow/2-ow*Math.cos(t)),sp+ow*Math.sin(t)])}else{const t=Math.PI*(1-j/m);p.push([cx+ow/2*Math.cos(t),sp+ow/2*Math.sin(t)])}}p.push([cx+ow/2,0])}
    p.push([W/2,0],[W/2,H],[-W/2,H]);this.slab(x,y,z,p,D,col,o);if(!o.ghost){for(let i=0;i<=n;i++){const e=i%n?st-ow:(st-ow)/2,q=-W/2+st*i+(i?i<n?0:-e/2:e/2);this.hit(x+q*c,y,z-q*s,e,oh,D,ro)}this.hit(x,y+oh,z,W,H-oh,D,ro)}return this}
  // clock or rose window on a wall, facing z (or turned by ro)
  disc(x,y,z,r,t,col,s=16,ro=0,o={}){return this.add(new THREE.CylinderGeometry(r,r,t,s).rotateX(HP),col,new THREE.Matrix4().makeRotationY(ro).setPosition(x,y,z),0,o)}
  // bridge deck along a line f(0..1) = [y,z], and a thin side rail
  way(f,n,w,t,col,o={}){const l=[],b=w/2;for(let i=0;i<n;i++){const[y,z]=f(i/n),[Y,Z]=f((i+1)/n);l.push([[-b,y,z],[-b,Y,Z],[b,Y,Z],[b,y,z]],[[b,y,z],[b,Y,Z],[b,Y-t,Z],[b,y-t,z]],[[-b,y-t,z],[-b,Y-t,Z],[-b,Y,Z],[-b,y,z]],[[b,y-t,z],[b,Y-t,Z],[-b,Y-t,Z],[-b,y-t,z]]);if(!o.ghost)this.hit(0,(y+Y)/2-t,(z+Z)/2,w,t,Z-z+.05)}return this.quads(l,col,o)}
  rail(f,n,x,h,col,o,y0=0){x+=Math.sign(x)*.12;const l=[];for(let i=0;i<n;i++){const[y,z]=f(i/n),[Y,Z]=f((i+1)/n);l.push([[x,y+y0,z],[x,y+y0+h,z],[x,Y+y0+h,Z],[x,Y+y0,Z]])}return this.quads(l,col,o)}
  // build something in its own frame, then turn, scale and move it
  at(x,y,z,ro,s,fn){const a=this.p.length,b=this.solid.length,c=Math.cos(ro),q=Math.sin(ro);fn(this);const p=this.p,n=this.n;for(let i=a,j=a/3*4;i<p.length;i+=3,j+=4){const X=p[i]*s,Z=p[i+2]*s,u=n[j],w=n[j+2];p[i]=x+X*c+Z*q;p[i+1]=y+p[i+1]*s;p[i+2]=z-X*q+Z*c;n[j]=u*c+w*q;n[j+2]=w*c-u*q}
    for(let i=b;i<this.solid.length;i++){const e=this.solid[i];e.b=y+e.b*s;e.t=y+e.t*s;e.r=e.r.map(([X,Z])=>[x+(X*c+Z*q)*s,z+(Z*c-X*q)*s])}return this}
  // small standing figure
  fig(x,y,z,h,c,o={}){this.lathe(x,y,z,[[.16*h,0],[.12*h,.3*h],[.1*h,.52*h],[.15*h,.74*h],[.05*h,.85*h]],c,o.s||5,{sz:.75});this.add(new THREE.OctahedronGeometry(h*.085),c,new THREE.Matrix4().setPosition(x,y+h*.91,z));for(const[a,b,d]of o.arms||[])this.bar([x+Math.sign(a)*h*.12,y+h*.74,z],[x+a*h,y+b*h,z+d*h],h*.04,c,4);return this}
  horse(c,rider){this.add(new THREE.SphereGeometry(1,7,5),c,new THREE.Matrix4().makeScale(.48,.55,1.15).setPosition(0,1.75,0));this.bar([0,1.9,.8],[0,2.9,1.45],.38,c,5,.24).bar([0,2.95,1.3],[0,2.5,2.05],.24,c,5,.15).bar([0,2,-1.05],[0,.9,-1.5],.16,c,3,.05);for(const[a,b,e]of[[-.3,.75,.2],[.3,.75,.7],[-.3,-.75,-.2],[.3,-.75,0]])this.bar([a,1.6,b],[a,0,b+e*.7],.19,c,4,.1);return rider?this.fig(0,1.75,-.05,1.75,c,{arms:[[.2,.45,.35]]}):this}
  lion(c){this.bar([0,.95,-1.6],[0,1.15,1.3],.78,c,7,.85).ball(0,.95,-1.6,.8,c,7).ball(0,1.95,1.6,.98,c,8).box(0,1.4,2.3,.75,.75,.75,c,{ghost:1});for(const s of[-1,1])this.bar([s*.55,.3,.9],[s*.55,.25,3],.32,c,4).ball(s*.6,.65,-1.4,.65,c,6);return this}
}
const church=(k,o)=>{const{l=50,w=22,h=18,tw=8,th=40,sp=20,c='cream',rc='red',tc=rc,z=0}=o;k.box(0,-3,z-l/2,w,h+3,l,c,{win:1,cw:6}).roof(0,h,z-l/2,l,w*.45,w+1,rc,Math.PI/2);return o.one?k.spire(0,-2,z+2,tw,th+2,sp,c,tc):k.twin(w/2,z+1,tw,th,sp,c,tc)}
// broken castle wall between two points, with a ragged top
const ruin=(k,x0,z0,x1,z1,h,c='stone',th=2.4,d=9)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/6)),r=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<n;i++){const t=(i+.5)/n,j=((i*37+Math.abs(x0*7+z1*3|0))%10)/10;k.box(x0+(x1-x0)*t,-d,z0+(z1-z0)*t,L/n+.3,d+h*(.55+.45*j),th,c,{r})}return k}
const basalt=(k,x0,x1,z,h,seed=1)=>{for(let x=x0,i=0;x<x1;x+=2.1,i++)for(let q=0;q<2;q++){const v=((i*7919*seed+q*31)%17)/17,e=1-((x-x0)/(x1-x0)*2-1)**4;k.cyl(x+q,-6,z-q*2+Math.sin(i*.5)*1.6,1.25,1.35,6+h*(.62+.38*v)*Math.max(.3,e),v>.5?'#8a83a0':'#746c8c',6,{ghost:i%2})}return k}
const wood=(k,h,w=6)=>{for(const x of[-1,1])for(const z of[-1,1])k.beam([x*w*.6,-1,z*w*.6],[x*w*.4,h,z*w*.4],.35,'wood');for(let i=1;i<=3;i++)k.box(0,h*i/3-.3,0,w,.5,w,'wood');return k.pyr(0,h+2.6,0,w*1.5,3.4,'red')}

/* ---------- finer models: Hungary, Paris, London, New York ---------- */
const S2=[-1,1],each4=f=>{for(const a of S2)for(const b of S2)f(a,b)}
const cross=(k,x,y,z,h,c='gold')=>k.bar([x,y,z],[x,y+h,z],h*.05,c,4).bar([x-h*.3,y+h*.66,z],[x+h*.3,y+h*.66,z],h*.05,c,4)
// square stone tower with tall spire and four corner pinnacles
const turret=(k,x,z,s,h,t,c,rc,o={})=>{k.box(x,-6,z,s,h+6,s,c,{win:1,cw:s*.5,...o}).loft([[h,sq(s*1.18,s*1.18,x,z)],[h+t*.22,sq(s*.72,s*.72,x,z)],[h+t,[[x,z]]]],rc,{ghost:1});each4((a,b)=>k.pin(x+a*s/2,h-s*.7,z+b*s/2,s*.17,s*.9,s*.5,'chalk'))}
// flowing robe: outlines with folds, [height, half width, half depth, fold]
const robe=(k,R,c,n=20,f=5)=>k.loft(R.map(([y,a,b,q=0,x=0,z=0])=>[y,Array.from({length:n},(_,i)=>{const t=i*TAU/n,r=1+q*Math.cos(f*t+y*.05);return[x+a*r*Math.cos(t),z+b*r*Math.sin(t)]})]),c,{ghost:1})

const parliament=k=>{const c='#f4e6c6',w='chalk',r='#a94a3d',g='#e6c169'
  k.box(0,-8,0,262,27,50,c).box(0,-8,24,262,32,16,c,{win:1,cw:4}).box(0,-8,-24,262,30,16,c,{win:1,cw:4});k.hip(0,24,24,263,17,11,r,252).hip(0,22,-24,263,17,11,r,252).box(0,23.6,32,216,1.6,.8,w,{ghost:1})
  k.arch(0,0,35,216,8,3.4,36,4.2,6.4,w).box(0,-9,35,216,9,4,'granite').box(0,8,36.4,216,1.2,.5,w,{ghost:1})
  for(let x=-105;x<=105;x+=6){const a=Math.abs(x);if(a>24&&(a<44||a>80))k.pin(x,8,32.4,.9,19,4,w);if(a>26&&(a<44||a>80))k.pin(x,-4,-32.3,.9,28,4,w);if(a>26&&a<108&&!(a>46&&a<78)&&x%12)k.pin(x,28,28,1.5,2.4,2.6,w,r)}
  for(const s of S2){ // the two chambers and the end wings
    k.box(s*62,-8,1,31,42,68,c,{win:1,cw:4.4}).hip(s*62,34,1,32.5,69.5,18,r,0,52).box(s*62,52,1,.5,1.2,52,g,{ghost:1});for(const z of[-33,35])for(const x of[46.6,77.4])turret(k,s*x,z,4.4,42,15,c,r);for(let i=-2;i<3;i++)k.pin(s*62+i*5,8,35.3,.9,28,5,w)
    k.box(s*122,-8,0,25,36,72,c,{win:1,cw:4.2}).hip(s*122,28,0,26.5,73.5,14,r,0,50);for(const z of[-36,36])for(const x of[109.6,134.4])turret(k,s*x,z,4.2,36,13,c,r);for(let z=-24;z<=24;z+=8)k.pin(s*134.7,-4,z,.9,33,4,w)
    turret(k,s*24,37,7.4,48,24,c,r);turret(k,s*23,-61,5.4,36,16,c,r)}
  k.box(0,-8,27,42,40,36,c,{win:1,cw:4.2}).roof(0,32,27,37,13,43,r,HP).box(0,-8,-37,42,36,50,c,{win:1,cw:4.2}).roof(0,28,-37,51,13,43,r,HP);for(let i=-2;i<3;i++)k.pin(i*6.8,8,45.4,1,26,5.5,w).pin(i*6.8,0,-62.3,1,30,5.5,w)
  k.slab(0,32,48.3,[[-21,0],[21,0],[0,13.4]],.6,w).disc(0,37,48.7,2.4,.4,'#5a72a8',12);k.arch(0,-1,-64.5,34,12,6,3,6.4,9.5,w,{p:1}).roof(0,11,-64.5,6,5,34,r,HP);for(let i=0;i<4;i++)k.box(0,-6,-69-i*2.2,36,6-i*1.3,3,'granite')
  // the dome with its sixteen ribs
  k.loft([[10,ngon(16,20)],[43,ngon(16,20)]],c,{win:1,cw:8}).cyl(0,42.6,0,21,20.4,1.4,w,16,{ghost:1}).loft([[44,ngon(16,20.4)],[48,ngon(16,14)]],r,{ghost:1}).loft([[44,ngon(16,14)],[58,ngon(16,14)]],c,{win:1,cw:6}).cyl(0,57.4,0,15,14.2,1.3,w,16,{ghost:1})
  const p=[[14.4,0],[14.1,3.5],[13,8],[11,12],[8,15.6],[4.6,18.4],[2.8,20]];k.lathe(0,58.6,0,p,'#b4513f',16,{hit:.8})
  for(let i=0;i<16;i++){const a=i*TAU/16,C=Math.cos(a),D=Math.sin(a);k.pin(20.6*C,24,20.6*D,1.7,27,8,w).bar([20.6*C,48,20.6*D],[14.4*C,55,14.4*D],.45,w,4);for(let j=0;j<6;j++)k.bar([p[j][0]*C,58.7+p[j][1],p[j][0]*D],[p[j+1][0]*C,58.7+p[j+1][1],p[j+1][0]*D],.42,g,3)}
  k.cyl(0,78,0,2.4,2.8,5.4,w,8,{ghost:1}).cyl(0,83.4,0,3.3,2.8,.7,g,8,{ghost:1}).lathe(0,84,0,[[2.8,0],[1.5,2.6],[.8,6],[.14,12]],r,8);for(let i=0;i<8;i++)k.pin(3.2*Math.cos(i*.785),79,3.2*Math.sin(i*.785),.5,5,2.6,g)}

const chainBridge=(k,L)=>{const t=101.3,h=L/2,dk=z=>9-6.4*(z/h)**2,D=i=>[dk(-h+L*i),-h+L*i],st='#ead7ae',s2='#dcc596',c='iron'
  k.dk=dk;k.way(D,28,15,1.5,'#c9c0cf').box(0,-14,h-12,17,15.8,24,st).box(0,-14,12-h,17,15.8,24,st);for(const x of[-7.4,7.4])k.rail(D,28,x,2.3,'#f3ead6',{},-1.2)
  const top=31.5,main=z=>dk(0)+1.6+(top-dk(0)-1.6)*(z/t)**2,side=u=>top+(dk(t+88)+1-top)*(1.3*u-.3*u*u)
  for(const e of S2){const z=e*t
    k.loft([[-18,[[-15,z],[-11.5,z-6.5],[11.5,z-6.5],[15,z],[11.5,z+6.5],[-11.5,z+6.5]]],[4,[[-14.4,z],[-11,z-6],[11,z-6],[14.4,z],[11,z+6],[-11,z+6]]]],s2).box(0,4,z,20,2.4,10,st)
    k.arch(0,6.4,z,18,26.6,8,1,7.4,17,st,{s:8}).box(0,25.4,z,18.7,.9,8.7,s2,{ghost:1}).box(0,33,z,20.4,1.5,10.4,'chalk').box(0,34.5,z,17.6,3,7.8,st).box(0,37.5,z,18.8,.9,9,'chalk',{ghost:1})
    for(const f of S2){for(const x of[-8,-5,5,8])k.box(x,6.4,z+f*4.2,1.3,26.4,.7,'chalk',{ghost:1});k.box(0,22.6,z+f*4.2,1.5,2.6,.8,'chalk',{ghost:1})}
    for(const s of S2){const x=s*6.5;for(const o of[0,-1.5]){k.bars(q=>[x,side(q)+o*(1-q*.6),e*(t+88*q)],9,.34,c,4)}
      for(let i=1;i<15;i++){const u=i/15;k.bar([x,dk(t+88*u),e*(t+88*u)],[x,side(u),e*(t+88*u)],.13,c,3)}
      k.box(s*8.6,-10,e*(h-24),4,16.4,8,st).box(s*8.6,6.4,e*(h-24),4.5,.6,8.5,'chalk',{ghost:1}).at(s*8.6,7,e*(h-24),e>0?0:Math.PI,1.15,q=>q.lion('#d8c7a0'))}}
  for(const s of S2){const x=s*6.5;for(const o of[0,-1.5])k.bars(q=>{const z=-t+2*t*q;return[x,main(z)+o*Math.min(1,.3+Math.abs(z/t)),z]},18,.34,c,4);for(let i=1;i<34;i++){const z=-t+2*t*i/34;k.bar([x,dk(z),z],[x,main(z),z],.13,c,3)}}}

const elisabethBridge=(k,L)=>{const t=L*.415,h=L/2,dk=z=>12-7.5*(z/h)**2,D=i=>[dk(-h+L*i),-h+L*i],w='#f7f8fb',top=47;k.dk=dk;k.way(D,20,27.5,1.2,'#c9c6d4');for(const s of S2)k.rail(D,20,s*13.75,2.4,w,{m:'metal'},-1.8).rail(D,20,s*10,.9,w,{m:'metal'})
  for(const e of S2){const z=e*t;for(const s of S2)k.loft([[-14,sq(4.2,6.4,s*12.8,z)],[5,sq(3.4,5.2,s*12.6,z)],[48,sq(2.2,3.4,s*12,z)]],w,{m:'metal'}).box(s*12,48,z,2.8,1,4.2,w,{ghost:1,m:'metal'}).bar([s*12,top,z],[s*12.6,dk(h)+.6,e*h],.4,w,5,.4,{m:'metal'}).box(s*12.8,-14,z,8,15,11,'stone')
    k.loft([[40.5,sq(24,2.2,0,z)],[42,sq(24,2.6,0,z)],[45.5,sq(24,2.6,0,z)]],w,{m:'metal'}).box(0,dk(t)-3.6,z,25,2.4,3.4,w,{m:'metal'}).box(0,-14,e*(h-6),29,14+dk(h)-1.4,12,'stone')}
  const sag=z=>dk(0)+2.2+(top-dk(0)-2.2)*(z/t)**2;for(const s of S2){const X=z=>s*(12.6-.6*(z/t)**2);k.bars(q=>{const z=-t+2*t*q;return[X(z),sag(z),z]},24,.4,w,5,{m:'metal'});for(let i=1;i<36;i++){const z=-t+2*t*i/36;k.bar([s*12.6,dk(z),z],[X(z),sag(z),z],.13,w,3,.13,{m:'metal'})}
    for(let i=0;i<16;i++){const z=-h+L*(i+.5)/16;k.bar([s*13.4,dk(z),z],[s*13.4,dk(z)+8,z],.14,'steel',3).box(s*12.9,dk(z)+8,z,1.6,.25,.6,'steel',{ghost:1})}}}

// Margaret Bridge: two halves that meet at the island. Each has three flat arches of yellow iron on stone piers
const margaretBridge=(k,L,knee)=>{const H=13,h=L/2,dk=()=>H,D=i=>[H,-h+L*i],y='#e9b93c',y2='#cf9c2c',W=13.4,n=12,O={m:'metal'};k.dk=dk;k.way(D,30,W*2,1.1,'#b9b4be');for(const s of S2)k.rail(D,30,s*W,1.15,'#cfd6c8',O).rail(D,30,s*W,1.5,y,O,-1.5)
  if(knee)k.cyl(0,H-1.1,h,W+.3,W+.3,1.08,'#b9b4be',24)
  for(let q=0;q<3;q++){const a=-h+L*q/3+4.5,b=-h+L*(q+1)/3-4.5,A=u=>H-1.5-6.6*(2*u-1)**2-.7,Z=u=>a+(b-a)*u
    for(const x of[-12.6,-7.5,-2.5,2.5,7.5,12.6]){const l=[];for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,c=[[x,H-1.1,Z(u)],[x,H-1.1,Z(v)],[x,A(v),Z(v)],[x,A(u),Z(u)]];l.push(c,[...c].reverse())}k.quads(l,Math.abs(x)>12?y:y2,O)}
    // upright ribs on the outside
    for(const s of S2){for(let i=1;i<n;i++){const u=i/n;k.box(s*12.85,A(u),Z(u),.35,H-1.1-A(u),.35,y2,{ghost:1})}k.bars(u=>[s*12.8,A(u),Z(u)],n,.32,y2,4,O)}}
  for(let i=0;i<=3;i++){const z=-h+L*i/3;k.loft([[-14,[[-19,z],[-14,z-5],[14,z-5],[19,z],[14,z+5],[-14,z+5]]],[4.6,[[-17.5,z],[-13.4,z-4.2],[13.4,z-4.2],[17.5,z],[13.4,z+4.2],[-13.4,z+4.2]]]],'#d8cdb6').box(0,4.6,z,28,H-5.8,6.6,'#e6dcc6')
    for(const s of S2)k.box(s*14.2,4.6,z,2.6,H-2.2,4.4,'#e6dcc6').box(s*14.2,H+2.4,z,3.2,.5,5,'#d8cdb6',{ghost:1}).beam([s*14.2,H+2.9,z],[s*14.2,H+7.4,z],.13,'#4c5a55',5).ball(s*14.2,H+7.6,z,.42,'gold',6)}}

const libertyBridge=(k,L)=>{const c='#3f9d6b',O={m:'metal'},t=L*.26,h=L/2,dk=z=>10-4.6*(z/h)**2,D=i=>[dk(-h+L*i),-h+L*i],X=6.8;k.dk=dk;k.way(D,24,20,1.3,'#c6bfcf');for(const s of S2)k.rail(D,24,s*10,2.4,c,O,-1.2)
  const top=z=>{const a=Math.abs(z);return a<t?dk(z)+4.2+20*(a/t)**2:dk(z)+3+21.2*Math.max(0,1-(a-t)/(h-t))**1.35},Z=[];for(let i=0;i<8;i++)Z.push(-h+(h-t)*i/8);for(let i=0;i<=18;i++)Z.push(-t+2*t*i/18);for(let i=1;i<=8;i++)Z.push(t+(h-t)*i/8)
  Z.forEach((z,i)=>{const y=dk(z),T=top(z),n=Z[i+1],up=(z<-t+1)||(z>0&&z<t-1);for(const s of S2){const x=s*X;k.bar([x,y-.6,z],[x,T,z],.3,c,4,.3,O);if(n!==undefined){k.bar([x,T,z],[x,top(n),n],.62,c,4,.62,O).bar([x,y-.8,z],[x,dk(n)-.8,n],.55,c,4,.55,O).bar([x,up?y:T,z],[x,up?top(n):dk(n),n],.28,c,3,.28,O);if(T-y>13)k.bar([x,up?(y+T)/2:(y+T)/2,z],[x,(dk(n)+top(n))/2,n],.2,c,3,.2,O)}}
    if(T-y>8.5)k.bar([-X,T,z],[X,T,z],.3,c,4,.3,O).bar([-X,T-2.6,z],[0,T,z],.2,c,3,.2,O).bar([X,T-2.6,z],[0,T,z],.2,c,3,.2,O)})
  for(const e of S2){const z=e*t,y=dk(t);k.loft([[-18,[[-17,z],[-12,z-5],[12,z-5],[17,z],[12,z+5],[-12,z+5]]],[y-2.4,[[-15.5,z],[-11.5,z-4.4],[11.5,z-4.4],[15.5,z],[11.5,z+4.4],[-11.5,z+4.4]]]],'granite')
    k.arch(0,y+15.5,z,15.4,11.5,1.6,1,11,6.5,c,{s:6,...O}).box(0,y+27,z,16.4,1,2.6,c,{ghost:1,...O}).slab(0,y+28,z,[[-7,0],[-3.4,1],[0,4.4],[3.4,1],[7,0]],1.2,c,O)
    for(const s of S2){const x=s*X;k.loft([[y-1,sq(2.6,3.2,x,z)],[y+27,sq(1.9,2.4,x,z)]],c,O).pin(x,y+28,z,1.6,3.6,4,c).ball(x,y+36.4,z,1.1,'gold',7)
      k.at(x,y+37.4,z,e>0?0:Math.PI,1,q=>q.bar([0,.9,-1.5],[0,1.7,.9],.55,'bronze',5,.35).bar([0,1.6,.8],[0,2.5,1.5],.34,'bronze',4,.1).quads(S2.flatMap(m=>[[[0,1.5,.6],[m*3.3,3.4,.2],[m*2.5,1.9,-1],[0,1,-.7]]]),'bronze'))
      k.box(s*9,-12,e*(h-5),5,12+dk(h)+5.6,8,'stone',{win:1,cw:4}).hip(s*9,dk(h)+5.6,e*(h-5),5.8,8.8,2.6,c,2,4)}}}

const bastion=k=>{const c='#fbf2dc',r='#e6d6b2',d='#e9dcbd'
  k.box(0,-14,0,134,17,8,c).box(0,-14,6,58,14.5,6,d).box(0,2.6,.2,136,.7,9.4,d,{ghost:1}).box(0,8.8,3.2,134,.9,1.9,d,{ghost:1}).arch(0,3,3.2,132,5.8,1,33,2.7,4.9,c).box(0,9.6,3.2,133,1,.5,c,{ghost:1}).box(0,3,-3.8,133,1.1,.5,c,{ghost:1})
  for(let i=0;i<34;i++)k.pin(-66+i*4,10.6,3.2,.55,.3,.9,c)
  for(let i=0;i<14;i++)k.box(-15.5+i*1.15,-14,10.6,1.3,17-i*1.05,4.6,d,{ghost:i%3});k.box(-8,-14,13.2,19,14.4,1,c)
  // tent-roofed round towers
  const tow=(x,z,q,b,h,R)=>{k.cyl(x,-14,z,q,q*1.22,14+b,c,12).cyl(x,b,z,q*1.14,q,.8,d,12,{ghost:1}).cyl(x,b+.8,z,q*.7,q*.7,h-b-.8,'#d9c9a4',10);for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;k.post(x+q*.92*Math.cos(a),b+.8,z+q*.92*Math.sin(a),.34,h-b-.8,c,5)}
    k.cyl(x,h-1.2,z,q*1.02,q*1.02,1.4,c,12,{ghost:1}).cyl(x,h,z,q*1.2,q*1.05,.8,d,12,{ghost:1}).lathe(x,h+.8,z,[[q*1.14,0],[q*.72,R*.3],[q*.34,R*.66],[q*.07,R]],r,10).ball(x,h+1.1+R,z,.45,d,5)}
  for(const[x,z,q,b,h,R]of[[-66,1,4,6,12,9.5],[-42,1.5,3.5,5,10.5,8.5],[-20,1,3.8,6,12.5,9.5],[30,1.5,3.7,5,11,9],[48,1,3.5,5.5,11.5,9],[66,1,4.2,6.5,13,10]])tow(x,z,q,b,h,R)
  const x=9;k.cyl(x,-14,0,7,8.4,24,c,14,{win:1,cw:5}).cyl(x,10,0,8,7,1,d,14,{ghost:1}).cyl(x,11,0,5.4,5.4,7.4,'#d9c9a4',12);for(let i=0;i<12;i++){const a=i*TAU/12;k.post(x+6.6*Math.cos(a),11,6.6*Math.sin(a),.42,6.4,c,5)}
  k.cyl(x,17.2,0,7.2,7,1.6,c,14,{ghost:1}).lathe(x,18.8,0,[[7.8,0],[5.4,2.4],[4,3.6]],r,14).cyl(x,21.4,0,3.7,3.9,5,c,10,{win:1,cw:2.4}).cyl(x,26.4,0,4.5,3.8,.7,d,10,{ghost:1}).lathe(x,27.1,0,[[4.4,0],[2.6,3.4],[1.1,7.4],[.2,11]],r,10).ball(x,38.6,0,.6,d,6)
  for(let i=0;i<4;i++){const a=.785+i*HP;k.cyl(x+6.6*Math.cos(a),14,6.6*Math.sin(a),1,.5,6.4,c,6,{ghost:1}).cone(x+6.6*Math.cos(a),20.4,6.6*Math.sin(a),1.3,3.6,r,6)}
  // King Stephen on horseback behind the arcade
  k.cyl(-34,-1,-20,4.2,4.6,3,c,12).cyl(-34,2,-20,2.4,2.8,3.4,c,8).at(-34,5.4,-20,0,1.35,q=>q.horse('bronze',1))}

const matthias=k=>{const c='#f6ebd1',d='#e4d3ac',T=['#d8742c','#7b3f2c','#f0dcae','#4a9468']
  k.box(0,-4,-2,25,21,50,c,{win:1,cw:6.2}).loft([[-4,[[-8.5,-27],[-8.5,-32],[-4,-37],[4,-37],[8.5,-32],[8.5,-27]]],[17,[[-8.5,-27],[-8.5,-32],[-4,-37],[4,-37],[8.5,-32],[8.5,-27]]]],c,{win:1,cw:7})
  // glazed roof tiles in a zigzag of four colours
  const q=T.map(()=>[]),n=22,m=8;for(const s of S2)for(let i=0;i<n;i++)for(let j=0;j<m;j++){const z=t=>-27+50*t/n,x=t=>s*13.3*(1-t/m),y=t=>17+15.5*t/m,f=[[x(j),y(j),z(i)],[x(j),y(j),z(i+1)],[x(j+1),y(j+1),z(i+1)],[x(j+1),y(j+1),z(i)]];q[[0,0,1,2,0,3][(Math.abs(i%6-3)+j)%6]].push(s>0?f.reverse():f)}
  q.forEach((l,i)=>k.quads(l,T[i]));k.hit(0,17,-2,12,9,50).loft([[17,[[-9.3,-27],[-9.3,-32.4],[-4.4,-38],[4.4,-38],[9.3,-32.4],[9.3,-27]]],[29,[[0,-27]]]],T[0],{ghost:1}).box(0,32.4,-2,.5,.9,50,T[3],{ghost:1}).slab(0,17,22.6,[[-13,0],[13,0],[0,16.4]],1.2,c).slab(0,17,-27,[[-13,0],[13,0],[0,15.4]],.6,c)
  k.disc(0,16.5,23.3,3.3,.5,d,16).disc(0,16.5,23.5,2.6,.5,'#4d6fa8',12).arch(0,0,24.4,8,9.5,2.6,1,4,7.4,d,{p:1}).slab(0,9.5,24.4,[[-4.6,0],[4.6,0],[0,4.6]],2.4,d).box(0,0,23.4,4,7,.4,'#7a4c33',{ghost:1})
  for(const s of S2)for(let i=0;i<6;i++)k.pin(s*13.1,-4,17-i*8.2,1.3,22,3.6,c,d)
  // tall south tower: square, then octagon, then stone spire
  const x=8.8,z=20;k.box(x,-4,z,9.6,38,9.6,c,{win:1,cw:4.8}).box(x,17,z,10.3,.8,10.3,d,{ghost:1}).box(x,33.4,z,10.6,1.1,10.6,d,{ghost:1}).loft([[34,ngon(8,5,x,z,.393)],[50,ngon(8,4.6,x,z,.393)]],c,{win:1,cw:3});each4((a,b)=>k.pin(x+a*4.6,30,z+b*4.6,1.5,10,6.5,c,d))
  for(let i=0;i<8;i++){const a=i*TAU/8;k.pin(x+4.9*Math.cos(a+.393),42,z+4.9*Math.sin(a+.393),.8,9,4.4,c).quads([[[x+4.7*Math.cos(a-.3),49.6,z+4.7*Math.sin(a-.3)],[x+4.3*Math.cos(a),55.6,z+4.3*Math.sin(a)],[x+4.7*Math.cos(a+.3),49.6,z+4.7*Math.sin(a+.3)]]],d)}
  k.loft([[50,ngon(8,4.3,x,z,.393)],[60,ngon(8,2.7,x,z,.393)],[76,[[x,z]]]],d,{ghost:1});for(let j=1;j<6;j++)for(let i=0;i<8;i+=2){const a=i*TAU/8+.393+(j%2)*.785,w=4.4*(1-j/6.4);k.pin(x+w*Math.cos(a),50+j*4,z+w*Math.sin(a),.4,.3,1.1,c)}
  k.ball(x,76.3,z,.6,'gold',6);cross(k,x,76.6,z,2.4)
  // short Bela tower
  k.box(-8.8,-4,z,9.4,31,9.4,c,{win:1,cw:4.7}).box(-8.8,26.6,z,10.2,.9,10.2,d,{ghost:1}).loft([[27.4,ngon(8,5.4,-8.8,z,.393)],[33,ngon(8,3.6,-8.8,z,.393)],[42,[[-8.8,z]]]],T[0],{ghost:1}).cyl(-8.8,30,z,4.7,4.8,.6,T[3],8,{ghost:1}).ball(-8.8,42.2,z,.4,'gold',5);each4((a,b)=>k.pin(-8.8+a*4.5,22,z+b*4.5,1.1,7,3.4,c,d))
  k.box(15,-4,4,8,14,9,c,{win:1,cw:4}).roof(15,10,4,8.6,5,9.6,T[0]).box(-15.5,-4,-6,8,13,24,c,{win:1,cw:6}).hip(-15,9,-6,9.5,25,5,T[0],0,18)
  k.slab(0,29.6,23,[[-1,0],[1,0],[0,4.6]],1,d)}

// classic parts: gable front with columns, and a drum with dome and lantern
const front=(k,z,w,h,n,c,o={})=>{const y=o.y??2,r=o.r||h*.055,d=o.d||5;k.posts(-w/2+r*1.6,w/2-r*1.6,n,y,z,r,h,c,8);for(let i=0;i<n;i++){const x=-w/2+r*1.6+(w-r*3.2)*i/(n-1);k.box(x,y+h-r*1.5,z,r*2.7,r*1.5,r*2.7,c,{ghost:1}).box(x,y,z,r*2.6,r*.8,r*2.6,c,{ghost:1})}k.box(0,y+h,z-d/2+r*1.5,w,h*.14,d,c).box(0,y+h*1.14,z-d/2+r*1.7,w+1.2,h*.035,d+1,'chalk',{ghost:1});return k.roof(0,y+h*1.175,z-d/2+r*1.6,d,o.g||w*.17,w+1,c,HP)}
const domed=(k,x,z,o)=>{const{y,r,h,n=16,c='lime',dc='patina',dh,cols=n,R=r*1.17,lan=dh*.45,s=24,rib=n}=o,f=[[1.02,0],[1,.18],[.93,.4],[.78,.63],[.55,.82],[.26,.96],[.16,1]]
  k.cyl(x,y,z,r,r,h,c,s,{win:1,cw:TAU*r/n});if(cols)for(let i=0;i<cols;i++){const a=(i+.5)*TAU/cols;k.post(x+R*.95*Math.cos(a),y+h*.06,z+R*.95*Math.sin(a),o.cr||r*.05,h*.82,o.cc||'chalk',6)}
  k.cyl(x,y,z,R*1.02,R*1.02,h*.06,c,s,{ghost:1}).cyl(x,y+h*.88,z,R*1.04,R*1.01,h*.12,'chalk',s,{ghost:1});k.lathe(x,y+h,z,f.map(([a,b])=>[a*r*(o.dr||1),b*dh]),dc,s,{hit:.75})
  for(let i=0;i<rib;i++){const a=i*TAU/rib,C=Math.cos(a)*r*(o.dr||1),D=Math.sin(a)*r*(o.dr||1);for(let j=0;j<5;j++)k.bar([x+C*f[j][0],y+h+f[j][1]*dh,z+D*f[j][0]],[x+C*f[j+1][0],y+h+f[j+1][1]*dh,z+D*f[j+1][0]],r*.022,o.rc||dc,3)}
  const q=y+h+dh*.98;k.cyl(x,q,z,r*.17,r*.19,lan*.5,'chalk',8,{ghost:1}).cyl(x,q+lan*.5,z,r*.23,r*.21,lan*.06,'chalk',8,{ghost:1}).lathe(x,q+lan*.56,z,[[r*.2,0],[r*.17,lan*.12],[r*.06,lan*.24],[r*.02,lan*.44]],dc,8);return q+lan}

const stephens=k=>{const c='#f3e3bf',g='#7f9f9c'
  k.box(0,-4,-4,52,26,76,c,{win:1,cw:6}).box(0,-4,-4,24,34,80,c,{win:1,cw:6}).roof(0,30,-4,80,6,25,g,HP).box(0,-4,-6,55,34,25,c,{win:1,cw:6}).roof(0,30,-6,55,6,26,g).box(0,21.6,-4,53.4,1.2,77.4,'chalk',{ghost:1}).box(0,29.6,-6,56.4,1,26.4,'chalk',{ghost:1}).box(0,-4,-6,34,38,33,c)
  // apse with its half ring of columns
  k.cyl(0,-4,-43,12,12,24,c,20,{win:1,cw:6}).cyl(0,19,-43,14.6,14.6,1.6,'chalk',20,{ghost:1}).lathe(0,20.6,-43,[[12,0],[10.6,4],[6,7.4],[0,8.6]],g,20);for(let i=0;i<10;i++){const a=Math.PI+(i+.5)*Math.PI/10;k.post(13.6*Math.cos(a),0,-43+13.6*Math.sin(a),.75,19,'chalk',6)}
  for(const s of S2){const x=s*20.5,z=30;k.box(x,-4,z,13.4,45,13.4,c,{win:1,cw:6.7}).box(x,21.6,z,14.2,1.1,14.2,'chalk',{ghost:1}).box(x,40.4,z,14.8,1.3,14.8,'chalk',{ghost:1}).box(x,41.7,z,10.6,13,10.6,c,{win:1,cw:5.3}).box(x,54.6,z,12.4,1.2,12.4,'chalk',{ghost:1});each4((a,b)=>k.pin(x+a*5.9,41.7,z+b*5.9,1.3,11,4.4,'chalk').post(x+a*4,41.7,z+b*5.9,.55,12.6,'chalk'))
    k.lathe(x,55.8,z,[[5.4,0],[5.2,2],[4,4.6],[1.7,6.6],[1.3,7]],g,12).cyl(x,62.4,z,1.2,1.4,3,'chalk',6,{ghost:1}).lathe(x,65.4,z,[[1.6,0],[.9,1.2],[.1,2.6]],g,6);cross(k,x,67.6,z,2.6)
    k.box(s*24,-4,-36,9,33,9,c,{win:1,cw:4.5}).dome(s*24,29,-36,4,1,g,10)}
  // west front: great arch between columns under a gable
  k.box(0,-4,36,27,36,5,c).arch(0,2,39.6,15,25,3,1,9.4,21,'chalk',{s:8}).box(0,2,38.6,9.2,16,.5,'#8a6a4a',{ghost:1}).disc(0,18.4,38.8,4.6,.4,'#d9a93f',16);front(k,42.6,29,18.6,6,'chalk',{d:8,r:1.05,g:6.4});for(let i=0;i<5;i++)k.box(0,-5,44+i*1.5,34+i*2,7-i*1.35,3,'granite')
  const top=domed(k,0,-6,{y:35,r:13,h:18,n:16,c,dc:g,dh:22,lan:16,rc:'#a9c0b8'});each4((a,b)=>k.box(a*14,30,-6+b*14,6,9,6,c,{ghost:1}).dome(a*14,39,-6+b*14,2.8,1.1,g,8));k.ball(0,top+.4,-6,1,'gold',8);cross(k,0,top+1,-6,96-top-1)}

const buda=k=>{const c='#f3e2bb',w='chalk',g='#5fb59b'
  k.box(0,-20,0,284,46,24,c,{win:1,cw:5}).box(0,-22,22,300,22,18,'#dcc9a0').box(0,-.4,30.6,300,1.6,.8,w,{ghost:1}).box(0,17,0,285,.9,25,w,{ghost:1}).box(0,25.4,0,286,1.2,26,w,{ghost:1}).hip(0,26.6,0,285,25,7.5,g,276,8)
  for(let x=-136;x<=136;x+=8)if(Math.abs(x)>32&&!(Math.abs(x)>90&&Math.abs(x)<130))k.box(x,2,12.3,1.4,23.4,.9,w,{ghost:1}).box(x+4,28.4,10.6,2.6,3.4,3,w,{ghost:1})
  for(const s of S2){ // end pavilions, courtyard wings
    k.box(s*110,-20,2,36,50,33,c,{win:1,cw:5}).box(s*110,29,2,38,1.2,35,w,{ghost:1}).hip(s*110,30.2,2,37,34,10,g,20,16);for(let i=0;i<6;i++)k.post(s*110-13+i*5.2,2,19.4,.95,24,w,6);k.box(s*110,26,18.6,31,2.6,4,w,{ghost:1}).box(s*110,-20,18.8,31,22,4,c)
    k.box(s*128,-20,-34,26,44,46,c,{win:1,cw:5}).hip(s*128,24,-34,27,47,8,g,10,30).box(s*42,-20,-34,24,44,48,c,{win:1,cw:5}).hip(s*42,24,-34,25,49,8,g,8,34)}
  k.box(-42,-20,-58,100,42,18,c,{win:1,cw:5}).hip(-42,22,-58,101,19,7,g,90,5)
  // centre with colonnade and dome
  k.box(0,-20,3,58,54,38,c,{win:1,cw:5}).box(0,33.4,3,60,1.3,40,w,{ghost:1}).hip(0,34.6,3,58,38,4,g,34,30);k.box(0,-20,24.6,46,22,8,c);k.posts(-20.5,20.5,10,2,26.6,1.15,24,w,8).box(0,26,25.4,46,3,7,w).box(0,29,28.4,46,2,.8,w,{ghost:1});for(let i=0;i<6;i++)k.fig(-20+i*8,31,28.4,3,'#d8c9a4')
  each4((a,b)=>k.box(a*13,34,3+b*13,6,8,6,w,{ghost:1}).dome(a*13,42,3+b*13,2.8,1,g,8));k.cyl(0,32,3,15,15.6,6,c,24)
  const t=domed(k,0,3,{y:37,r:12,h:10.4,n:16,c,dc:g,dh:11.6,lan:7,rc:'#8fd0bb'});k.ball(0,t,3,.8,'gold',7)}

const heroes=k=>{const c='#f0e2c0',b='#5f9d88'
  k.box(0,-3,0,26,4,26,'granite').box(0,1,0,17,1.6,17,c).box(0,2.6,0,8,5.2,8,c).box(0,7.8,0,9,.8,9,'chalk',{ghost:1}).cyl(0,8.6,0,1.3,1.6,20.6,c,14).box(0,29,0,4.2,1.4,4.2,'chalk',{ghost:1}).ball(0,31,0,1,'gold',8).fig(0,31.6,0,5,b,{arms:[[-.3,1.12,.1],[.34,1.05,.1]],s:7}).quads(S2.map(s=>[[s*.2,35.6,-.3],[s*2.6,37,-1],[s*2,33.4,-.9],[s*.3,33.6,-.4]]),b)
  k.at(0,2.6,7.6,0,1.35,q=>q.horse(b,1));for(const[x,z,a]of[[-5.4,6.4,-.5],[5.4,6.4,.5],[-7,1.4,-1.2],[7,1.4,1.2],[-6.6,-4,-1.8],[6.6,-4,1.8]])k.at(x,2.6,z,a,1.2,q=>q.horse(b,1))
  k.box(0,-1,14.6,7,1.8,4,c)
  // two curved colonnades with statues between the columns
  for(const s of S2){const P=i=>{const u=i/7;return[s*(13+43*Math.sin(u*1.15)/Math.sin(1.15)),-38+24*(1-Math.cos(u*1.15))/(1-Math.cos(1.15))]}
    for(let i=0;i<7;i++){const[x,z]=P(i),[X,Z]=P(i+1),l=Math.hypot(X-x,Z-z),r=-Math.atan2(Z-z,X-x),mx=(x+X)/2,mz=(z+Z)/2;k.box(mx,-3,mz,l+1,5,5,'granite',{r}).box(mx,11.4,mz,l+1.2,1.7,4.4,c,{r}).box(mx,13.1,mz,l+1.5,.5,5.2,'chalk',{r,ghost:1}).box(mx,2,mz-1.7,l,9.4,.4,'#e2d0a8',{r}).box(mx,2,mz+.6,1.9,2.6,1.9,c,{r,ghost:1}).fig(mx,4.6,mz+.6,4.2,b,{arms:[[.25,.55,.2]]})}
    for(let i=0;i<=7;i++){const[x,z]=P(i);k.post(x,2,z+1.5,.62,9.4,c,8).box(x,10.7,z+1.5,1.6,.7,1.6,'chalk',{ghost:1})}
    for(const i of[0,7]){const[x,z]=P(i);k.box(x,-3,z,5.4,17,5.4,c).box(x,14,z,6,.7,6,'chalk',{ghost:1});k.at(x,14.7,z,0,1,q=>{if(i){q.fig(0,0,0,5,b,{arms:[[.4,1.1,.1]]})}else{for(const m of S2)q.at(m*.9,0,.9,0,1,h=>h.horse(b));q.box(0,.6,-2,1.8,1.3,1.8,b,{ghost:1}).fig(0,1.6,-2,3,b,{arms:[[.4,1.2,.2]]})}})}}}

const esztergom=k=>{const c='#f4e6c6',w='chalk',g='#58b49c'
  k.box(0,-6,-8,48,31,90,c,{win:1,cw:7}).box(0,24.4,-8,50,1.4,92,w,{ghost:1}).roof(0,25.6,20,38,6.5,30,g,HP).roof(0,25.6,-42,24,6.5,30,g,HP).box(0,-6,-10,56,36,38,c,{win:1,cw:7}).box(0,29.6,-10,58,1.3,40,w,{ghost:1}).cyl(0,-6,-53,13,13,29,c,18,{win:1,cw:6}).dome(0,23,-53,13,.5,g,18)
  for(let i=0;i<8;i++)for(const s of S2)k.box(s*24.4,-2,-46+i*11,1.5,26.4,.9+.8,w,{ghost:1})
  front(k,46.6,44,20,8,w,{y:3,d:12,r:1.2,g:7.4});k.box(0,-6,40,44,34,6,c).box(0,3,43.2,6,12,.5,'#7d5b40',{ghost:1});for(let i=0;i<6;i++)k.box(0,-6,49+i*1.7,47+i*1.4,9-i*1.5,3,'granite')
  for(const s of S2){const x=s*37.5,z=36;k.box(x,-6,z,14,43,14,c,{win:1,cw:7}).box(x,20,z,15,1,15,w,{ghost:1}).box(x,36.4,z,15.6,1.3,15.6,w,{ghost:1}).box(x,37.7,z,11.4,10,11.4,c,{win:1,cw:5.7}).box(x,47.4,z,13,1.1,13,w,{ghost:1}).lathe(x,48.5,z,[[5.8,0],[5.4,2.6],[3.6,5.2],[1.2,6.6]],g,12).cyl(x,54.8,z,1,1.2,2,w,6,{ghost:1}).cone(x,56.8,z,1.2,2.4,g,6);each4((a,b)=>k.post(x+a*6,37.7,z+b*6,.6,9.6,w))
    k.arch(s*27.4,-1,36,9,21,7,1,6,16,c).box(s*27.4,20,36,9.6,1,8,w,{ghost:1})}
  k.box(0,24,-10,42,12,42,c).box(0,35.4,-10,43.4,1,43.4,w,{ghost:1})
  const t=domed(k,0,-10,{y:36,r:17,h:20,n:24,c,dc:g,dh:21.5,lan:18,R:20.4,cr:.95,dr:1.06,s:28,rib:24,rc:'#7fcdb6'});k.ball(0,t+.4,-10,1.1,'gold',8);cross(k,0,t+1.2,-10,100-t-1.2)}

const libertyStatue=k=>{const b='#6f9a84',s='#e9dcbd';k.box(0,-10,0,34,11,24,'granite').box(0,1,0,24,1.6,16,s).box(0,2.6,0,13,3.4,11,s)
  // clustered pillar
  const lobe=(r,q)=>Array.from({length:24},(_,i)=>{const a=i*TAU/24,R=r*(1+q*Math.cos(4*a));return[R*Math.cos(a),R*Math.sin(a)]});k.loft([[6,lobe(4,.16)],[8,lobe(3.5,.16)],[23.6,lobe(3.1,.16)],[24.4,lobe(3.9,.1)],[26,lobe(3.9,.1)]],s)
  robe(k,[[26,2.3,2.1,.1],[29,1.8,1.6,.12],[32,1.45,1.25,.1],[33.8,1.15,.95,.05],[35.6,1.5,1.05,.03],[36.8,1.35,.8],[37.3,.5,.5]],b,20,6)
  k.bar([0,37.1,0],[0,38,0],.42,b,6).ball(0,38.7,.05,.85,b,8).ball(0,38.9,-.4,.8,b,6);for(const m of S2)k.bar([m*1.3,36.6,0],[m*1.9,38.8,.5],.42,b,5,.32).bar([m*1.9,38.8,.5],[m*1.15,41.2,.8],.32,b,5,.22)
  const leaf=q=>[-4.6+9.2*q,41.3+.9*Math.sin(q*Math.PI)-.5*q,.8];k.bars(leaf,8,.34,b,4);for(let i=1;i<16;i++){const[x,y,z]=leaf(i/16),l=1.5*Math.sin(i/16*Math.PI)+.4;for(const m of S2)k.bar([x,y,z],[x-.7*(i<8?1:-1),y+.35*m,z+m*l],.24,b,3,.05)}
  // the two figures at the foot
  for(const m of S2)k.box(m*13.4,-10,3,6,13.5,6,s).box(m*13.4,3.5,3,6.6,.5,6.6,'chalk',{ghost:1});k.fig(-13.4,4,3,5.6,b,{s:7,arms:[[-.3,1.25,.25],[.3,.5,.1]]}).bar([-15,11,4.4],[-15.2,12.6,4.6],.14,b,4,.3).ball(-15.2,13,4.6,.5,'gold',6).fig(13.4,4,3,5.4,b,{s:7,arms:[[-.32,.95,.4],[.36,1.02,.2]]}).bars(q=>[12+3.4*q,4.4+1.6*Math.sin(q*6),4.8],6,.4,b,4)}

const mol=k=>{const g='#cfe3ea',w='#f4f6f8',X=y=>y<16?66:16.5+49.5*Math.max(0,1-(y-16)/58)**2.6,R=[],ring=(y,e=0)=>{const x1=X(y)+e,p=[],r=15+e,a0=-17-e;for(let i=0;i<=6;i++){const t=HP-i*Math.PI/6;p.push([x1-r+r*Math.cos(t),r*Math.sin(t)])}for(let i=0;i<=6;i++){const t=-HP-i*Math.PI/6;p.push([a0+r+r*Math.cos(t),r*Math.sin(t)])}return p}
  for(const y of[-6,16,19,22,26,30,35,41,48,56,66,80,100,122])R.push([y,ring(y)]);const top=e=>ring(130,e).map(([x,z])=>[x,z,133+(x+17)*.26]);R.push([133,top(0)],[143,top(-4).map(([x,z,y])=>[x,z,y+1.2])]);k.loft(R,g,{win:2,cw:3.2})
  // white floor bands
  for(let y=4;y<134;y+=y<74?5.2:7.4){const a=ring(y,.35),n=a.length;k.quads(a.flatMap((p,i)=>{const q=a[(i+1)%n];return Math.hypot(p[0]-q[0],p[1]-q[1])<.05?[]:[[[p[0],y,p[1]],[p[0],y+.8,p[1]],[q[0],y+.8,q[1]],[q[0],y,q[1]]].reverse()]}),w,{m:'metal'})}
  for(let i=0;i<5;i++)k.cyl(24+i*8.4,15.9,(i%2)*8-4,2.4,3,1.6,'#5fae5a',7,{ghost:1})}

// ---- Paris ----
const eiffel=k=>{const c='#b9834f',O={m:'metal'},W=y=>62.5*Math.exp(-y/(88+.06*y)),I=y=>y<115?W(y)-25*Math.exp(-y/120):Math.max(0,8.95*(1-(y-115)/78)),bar=(a,b,r,s=4)=>k.bar(a,b,r,c,s,r,O)
  each4((a,b)=>k.box(a*50,-5,b*50,27,8,27,'stone'))
  const Y=[2,15.5,29,42.5,56,71,86,100,114,129,144,159,175,193,206,219,232,246,260,275]
  for(let i=0;i<Y.length-1;i++){const y=Y[i],q=Y[i+1],w=W(y),v=W(q),n=I(y),m=I(q),r=.95-i*.032,l=.34-i*.008;each4((a,b)=>{bar([a*w,y,b*w],[a*v,q,b*v],r);if(n>.1)bar([a*n,y,b*w],[a*m,q,b*v],r*.85),bar([a*w,y,b*n],[a*v,q,b*m],r*.85);if(i<8)bar([a*n,y,b*n],[a*m,q,b*m],r*.8);k.hit(a*(w+n+v+m)/4,y,b*(w+n+v+m)/4,(w-n+v-m)/2,q-y,(w-n+v-m)/2)
      for(const f of[(x,z,Y)=>[a*x,Y,b*z],(x,z,Y)=>[a*z,Y,b*x]]){bar(f(n,w,y),f(v,v,q),l,3);bar(f(w,w,y),f(m,v,q),l,3);bar(f(m,v,q),f(v,v,q),l*1.2,3);if(i<8){const h=(y+q)/2,e=(w+v)/2,g=(n+m)/2;bar(f(g,e,h),f(e,e,h),l,3);bar(f(n,n,y),f(v,m,q),l,3)}}})}
  // great arches between the feet
  for(let s=0;s<4;s++)k.at(0,0,0,s*HP,1,()=>{const f=(R,q)=>{const t=.24+(Math.PI-.48)*(1-q),y=12+R*Math.sin(t);return[(R+.5)*Math.cos(t),y,W(y)+.3]};k.bars(q=>f(37,q),16,.7,c,4,O).bars(q=>f(40.5,q),16,.55,c,4,O);for(let i=1;i<28;i++)bar(f(37,i/28),f(40.5,(i+(i%2?.6:-.6))/28),.2,3)
    k.box(0,53.4,35.2,70.4,1.3,1.2,c,{ghost:1,...O}).box(0,58.6,35.2,71.6,1,1.2,c,{ghost:1,...O});for(let i=0;i<=22;i++)bar([-35+i*70/22,54,35.4],[-35+i*70/22,58.8,35.4],.2,3);k.box(0,55.6,25.5,70,1.4,19,c,O)
    k.box(0,112.6,20,40.6,1,1,c,{ghost:1,...O}).box(0,116.6,20,41.4,.8,1,c,{ghost:1,...O});for(let i=0;i<=14;i++)bar([-20+i*40/14,113,20.1],[-20+i*40/14,117,20.1],.17,3)})
  each4((a,b)=>a>0&&k.box(b*20,57,0,13,6,24,'#8f4f3c',{win:2,cw:4}).box(b*20,63,0,14,.7,25,c,{ghost:1,...O}));k.box(0,114.4,0,40,1.4,40,c,O).box(0,115.8,0,22,5,22,'#a8744a',{win:2,cw:4}).box(0,120.8,0,23.4,.7,23.4,c,{ghost:1,...O})
  k.box(0,193,0,11,2,11,c,{ghost:1,...O}).loft([[271,sq(9.4)],[275,sq(17)],[276.4,sq(17)]],c,O).box(0,276.4,0,13,5.6,13,'#a8744a',{win:2,cw:2.6}).box(0,282,0,16,.8,16,c,O).box(0,282.8,0,8,5,8,c,O).lathe(0,287.8,0,[[4.8,0],[4.4,2],[2.6,4.4],[1.6,5.4],[1.5,9]],c,10,O);each4((a,b)=>bar([a*6.4,282.8,b*6.4],[a*1.6,294,b*1.6],.3))
  k.cyl(0,296,0,1.1,1.5,12,c,8,{ghost:1,...O}).cyl(0,308,0,.6,.9,12,c,6,{ghost:1,...O}).cone(0,320,0,.4,10,'steel',5);for(let i=0;i<4;i++)k.box(0,299+i*4,0,3.2,1.6,3.2,'#e9e4da',{ghost:1})}

const arcTriomphe=k=>{const c='#eddcb6',d='chalk'
  k.box(0,-4,0,50,4.2,27,'granite');for(const s of S2)k.arch(s*14.9,0,0,22,45,15.2,1,8.4,18.7,c,{r:HP,s:8});k.arch(0,21.9,0,14.9,23.1,22,1,14.6,7.3,c,{s:12})
  k.box(0,33.6,0,46.4,1.2,23.4,d,{ghost:1}).box(0,37,0,47.6,1.4,24.6,d,{ghost:1}).box(0,45,0,46,1.2,23,d).box(0,46.2,0,42,3.4,19,c).box(0,49.4,0,43,.6,20,d,{ghost:1})
  for(let i=0;i<13;i++)for(const s of S2)k.disc(-20.4+i*3.4,41.6,s*11.2,1.15,.5,d,8);for(let i=0;i<6;i++)for(const s of S2)k.disc(s*22.7,41.6,-8.5+i*3.4,1.15,.5,d,8,HP)
  for(const f of S2){for(let i=0;i<22;i++)k.pin(-21.2+i*2.02,34.7,f*11.4,.8,1.5,.7,d);for(const s of S2){const x=s*14.9,z=f*11.6;k.box(x,0,z,8.4,4.6,2.6,d).box(x,22,f*11.1,8.6,6.4,.5,d,{ghost:1}).box(x,20.6,f*11.1,14.6,.9,.8,d,{ghost:1});for(let i=0;i<5;i++)k.fig(x-2.6+i*1.3,4.6,z+f*(i%2)*.4,5.2-i%3*.7,'#e2d0a8',{arms:[[.2,.9,f*.15]]});k.fig(x,9.4,z-f*.1,5.6,'#e2d0a8',{arms:[[-.36,1.05,f*.1],[.34,1.12,f*.1]]}).quads(S2.map(m=>[[x+m*.4,13.4,z],[x+m*3.4,15.4,z],[x+m*2.4,12,z]]),'#e2d0a8');for(let i=0;i<4;i++)k.fig(x-3+i*2,22.4,f*11.3,5,'#e2d0a8',{s:4})}
    k.box(0,28.8,f*11.1,2,3.4,.9,d,{ghost:1});for(const s of S2)k.fig(s*6.4,23.6,f*11.1,5,d,{arms:[[-s*.4,.9,0]]})}}

const notreDame=k=>{const c='#ecdcb8',d='#d9c59b',L='#8696a6'
  k.box(0,-4,4,14.5,38,92,c,{win:1,cw:6}).roof(0,34,4,92,10.4,15.6,L,HP).box(0,-4,6,36,13,88,c,{win:1,cw:5.6}).box(0,-4,6,27,24,88,c,{win:1,cw:5.6}).hip(0,20,6,28,89,2.6,L,15,86).hip(0,9,6,37,89,2,L,27,86)
  k.box(0,-4,2,47,38,14,c,{win:1,cw:7}).roof(0,34,2,47,10.4,15,L);for(const s of S2)k.disc(s*23.7,24,2,5.4,.5,d,16,HP).disc(s*23.9,24,2,4.6,.5,'#5a6fa6',12,HP).slab(s*23.6,34,2,[[-7,0],[7,0],[0,10.6]],.9,c,{r:HP}).pin(s*23.6,-4,9.2,1.7,38,8,c).pin(s*23.6,-4,-5.2,1.7,38,8,c)
  // round east end
  const half=(r,z)=>Array.from({length:9},(_,i)=>{const t=Math.PI*(1+i/8);return[r*Math.cos(t),z+r*Math.sin(t)]});k.loft([[-4,half(18,-38)],[9,half(18,-38)]],c,{win:1,cw:6}).loft([[-4,half(13.5,-38)],[20,half(13.5,-38)]],c,{win:1,cw:5}).loft([[9,half(18.4,-38)],[11,half(13.5,-38)]],L,{ghost:1}).loft([[20,half(13.8,-38)],[22,half(7.2,-38)]],L,{ghost:1}).loft([[-4,half(7.2,-42)],[34,half(7.2,-42)]],c,{win:1,cw:3}).loft([[34,half(7.8,-42)],[44.4,[[0,-42]]]],L,{ghost:1})
  // flying buttresses
  for(let i=0;i<13;i++){const z=44-i*6.8;if(Math.abs(z-2)<9)continue;for(const s of S2)k.pin(s*18.4,-4,z,1.5,25,5,c,d).bar([s*18.2,19.4,z],[s*7.3,29.5,z],.6,c,4).bar([s*18.2,13,z],[s*13.4,18.4,z],.5,c,4)}
  for(let i=0;i<9;i++){const t=Math.PI*(1+i/8),C=Math.cos(t),D=Math.sin(t);k.pin(19.4*C,-4,-38+19.4*D,1.4,23,5,c,d).bar([19.2*C,18,-38+19.2*D],[7.2*C,30,-42+7.2*D],.55,c,4)}
  // the spire over the crossing
  k.loft([[40,ngon(8,3,0,2)],[56,ngon(8,2.4,0,2)]],L,{win:1,cw:2,ghost:1}).loft([[56,ngon(8,2.7,0,2)],[93,[[0,2]]]],L,{ghost:1}).ball(0,93,2,.5,'gold',6);for(let i=0;i<8;i++)k.pin(3*Math.cos(i*.785),44,2+3*Math.sin(i*.785),.55,12,5,L);cross(k,0,93.4,2,2.6)
  // west front: portals, kings, rose, gallery, two towers
  const z=56,f=62.6;k.box(0,-4,z,41,38,12,c);for(const s of S2){const x=s*14.4;k.box(x,34,z,12.4,34,12.4,c).box(x,45,z,13.4,1,13.4,d,{ghost:1}).box(x,67.2,z,13.6,1.8,13.6,d);for(let q=0;q<4;q++)k.at(x,48,z,q*HP,1,()=>k.arch(0,0,6.3,12.4,19,.9,2,2.6,17,d,{p:1,s:3,ghost:1}).box(-2.9,.3,6.25,2.5,14.6,.2,'#5c5563',{ghost:1}).box(3.3,.3,6.25,2.5,14.6,.2,'#5c5563',{ghost:1}));each4((a,b)=>k.pin(x+a*6.2,34,z+b*6.2,1.5,33.4,2.6,c,d))}
  for(const x of[-20.4,-7.4,7.4,20.4])k.box(x,-4,f,2.2,49,1.8,c,{ghost:1})
  for(const[x,w,h]of[[-14,8.6,10.4],[0,9.6,12],[14,8.6,10.4]])k.arch(x,0,f+.2,11.4,14,1.6,1,w,h,c,{p:1,ghost:1}).arch(x,0,f-.3,w+.6,h,1.2,1,w*.62,h*.78,d,{p:1,ghost:1}).box(x,0,f-.6,w*.6,h*.6,.3,'#7a4a34',{ghost:1})
  k.box(0,14,f,41,.8,1.8,d,{ghost:1}).box(0,18.6,f,41,.9,1.9,d,{ghost:1});for(let i=0;i<28;i++)k.pin(-19+i*1.41,14.8,f+.2,.8,2.5,.9,d)
  k.disc(0,26,f-.2,5.6,.8,d,20).disc(0,26,f,4.8,.8,'#4c62a0',16);for(let i=0;i<12;i++)k.bar([0,26,f+.5],[4.8*Math.cos(i*TAU/12),26+4.8*Math.sin(i*TAU/12),f+.5],.16,d,3);for(const s of S2)k.arch(s*14,20,f-.1,9,11,.7,2,2.8,8,d,{p:1,s:3,ghost:1}).box(s*14,20.2,f-.3,7,6,.2,'#5a6fa6',{ghost:1})
  k.arch(0,34,f-.2,40,10,.8,20,1.3,8.6,d,{p:1,s:2,ghost:1}).box(0,34,57,17,9,9,c).box(0,44,f-.4,41,1.2,1.4,d,{ghost:1})}

const sacreCoeur=k=>{const c='#fbf6ea',d='#e9e0cc'
  k.box(0,-10,0,36,28,60,c,{win:1,cw:6}).box(0,17.6,0,37.4,1,61.4,d,{ghost:1}).box(0,-10,-2,46,24,26,c,{win:1,cw:6}).box(0,13.6,-2,47,1,27,d,{ghost:1}).cyl(0,-10,-30,14,14,24,c,18,{win:1,cw:6}).lathe(0,14,-30,[[14.4,0],[11,3.4],[0,6]],d,18).box(0,18,0,22,9,36,c,{win:1,cw:6}).roof(0,27,0,36,4,23,d,HP)
  // porch with three arches and two bronze riders
  k.arch(0,2,35,24,12,9,3,5,9.4,c,{s:6}).box(0,14,35,25.4,1,10,d,{ghost:1}).box(0,-10,36,32,12,14,'granite').box(0,15,31,20,13,5,c,{win:1,cw:6.6}).slab(0,28,31,[[-10.6,0],[10.6,0],[0,6.4]],5,c).box(0,20,33.8,3.6,7,.6,d,{ghost:1}).fig(0,20.6,34.2,5,'chalk',{arms:[[-.3,.6,.2],[.3,.6,.2]]});for(const s of S2)k.box(s*10,15,37,4.4,3,6.4,c,{ghost:1}).at(s*10,18,37,0,1.35,q=>q.horse('#4f9b84',1))
  for(let i=0;i<7;i++)k.box(0,-12,44+i*2.4,30+i*1.4,13.6-i*1.7,3.4,d,{ghost:i%2})
  // tall egg-shaped domes
  const egg=(x,z,y,r,h,dh,n,l)=>{k.cyl(x,y,z,r,r,h,c,n*2,{win:1,cw:TAU*r/n});for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;k.post(x+r*1.1*Math.cos(a),y,z+r*1.1*Math.sin(a),r*.065,h*.86,c,5)}k.cyl(x,y+h*.86,z,r*1.2,r*1.14,h*.14,d,n*2,{ghost:1}).lathe(x,y+h,z,[[r*1.05,0],[r*1.04,dh*.2],[r*.94,dh*.44],[r*.74,dh*.67],[r*.46,dh*.86],[r*.2,dh]],c,n*2,{hit:.8});for(const t of[.25,.45,.65])k.cyl(x,y+h+dh*t,z,r*(1.05-t*t*.72),r*(1.07-t*t*.66),dh*.018,d,n*2,{ghost:1})
    const q=y+h+dh*.98;k.cyl(x,q,z,r*.17,r*.2,l*.5,c,8,{ghost:1}).lathe(x,q+l*.5,z,[[r*.24,0],[r*.16,l*.2],[r*.02,l*.5]],c,8);return q+l}
  k.box(0,24,-4,25,9,25,c).box(0,32.6,-4,26.4,1,26.4,d,{ghost:1});const t=egg(0,-4,33.6,9.6,13.4,21,16,11);cross(k,0,t,-4,83-t);each4((a,b)=>{k.box(a*13,14,-4+b*13,10,10,10,c);cross(k,a*13,egg(a*13,-4+b*13,24,4.4,6.4,10,8,5),-4+b*13,2)})
  // bell tower behind
  k.box(0,-10,-45,10.6,66,10.6,c,{win:1,cw:5.3}).box(0,55.4,-45,12,1.1,12,d,{ghost:1}).box(0,56.6,-45,7,12,7,d);for(let q=0;q<4;q++)k.at(0,56.6,-45,q*HP,1,()=>k.arch(0,0,4.8,10.4,12,.9,3,2.2,10,c,{ghost:1}));k.box(0,68.4,-45,12,1.2,12,d,{ghost:1}).lathe(0,69.6,-45,[[4.7,0],[4.6,3],[3.8,6.6],[2.2,9.6],[.9,11.4]],c,14);each4((a,b)=>k.pin(a*4.9,69,-45+b*4.9,1.2,2.4,2.4,c));k.cyl(0,80.6,-45,.8,1,2.4,c,6,{ghost:1}).cone(0,83,-45,1,2.4,c,6);cross(k,0,85,-45,3)}

const louvre=k=>{const g='#bfe6f2',b=17.7,h=21.6,w='#e8eef2';k.box(0,-3,0,38,3.3,38,'#d9d2c4').loft([[.3,sq(2*b)],[h,[[0,0]]]],g,{m:'glass',ghost:1});for(let i=0;i<5;i++)k.hit(0,i*4.3,0,2*b*(1-i/5),4.3,2*b*(1-i/5))
  for(let s=0;s<4;s++)k.at(0,0,0,s*HP,1,()=>{const P=(u,v)=>[b*(u*2-1)*(1-v),.3+(h-.3)*v,b*(1-v)+.06],n=9;for(let i=0;i<n;i++){const v=i/n;if(i)k.bar(P(0,v),P(1,v),.09,w,3)}
    for(let i=1;i<n;i++){const t=i/n,Q=(x,v)=>[b*(x*2-1),.3+(h-.3)*v,b*(1-v)+.06];k.bar(Q(t,0),Q((1+t)/2,1-t),.08,w,3).bar(Q(t,0),Q(t/2,t),.08,w,3)}k.bar([b,.3,b],[0,h,0],.17,w,4)})
  k.box(0,0,b-.6,4.6,3.8,2.2,'#dfe7ea',{ghost:1,m:'metal'}).box(0,0,b+.6,3.6,3,.2,'#5b7f96',{ghost:1,m:'glass'})}

const montparnasse=k=>{const c='#6d5c50',P=[];for(let i=0;i<=8;i++){const t=i/8*2-1;P.push([t*27,16-3.4*t*t])}P.push([29,9.5],[29,3],[31,3],[31,-3],[29,-3],[29,-9.5]);for(let i=8;i>=0;i--){const t=i/8*2-1;P.push([t*27,-16+3.4*t*t])}P.push([-29,-9.5],[-29,-3],[-31,-3],[-31,3],[-29,3],[-29,9.5])
  k.loft([[-4,P],[205,P]],c,{win:2,cw:1.9}).loft([[205,P.map(([x,z])=>[x*.93,z*.9])],[209,P.map(([x,z])=>[x*.93,z*.9])]],'#4a4048').box(0,-4,0,74,14,46,'#8a7c74',{win:2,cw:4}).box(0,209,0,10,1.4,10,'#d8d4cc',{ghost:1});for(let i=0;i<17;i++){const t=(i+.5)/17*2-1,z=16.2-3.4*(t*27/27)**2;for(const s of S2)k.bar([t*27,10,s*z],[t*27,205,s*z],.32,'#8d7a68',3,.32,{m:'metal'})}
  for(const y of[62,63.6,146,147.6])k.loft([[y,P.map(([x,z])=>[x*1.008,z*1.014])],[y+.9,P.map(([x,z])=>[x*1.008,z*1.014])]],'#4a4048',{ghost:1,cap:0});k.cyl(8,210,0,.3,.5,7,'steel',5,{ghost:1})}

// ---- London ----
const bigBen=k=>{const c='#ecd6a2',d='#dcc188',g='gold',r='#5c6f86'
  k.box(0,-4,0,12,51,12,c,{win:1,cw:2.4}).box(0,-4,0,14,8,14,d);for(const y of[14,25,36,46.4])k.box(0,y,0,12.7,.8,12.7,d,{ghost:1});each4((a,b)=>k.loft([[-4,ngon(8,1.25,a*5.9,b*5.9,.39)],[69,ngon(8,1.15,a*5.9,b*5.9,.39)]],c,{ghost:1}).pin(a*5.9,69,b*5.9,1.3,1.6,5,c,g))
  k.box(0,47,0,12.6,15.4,12.6,c).box(0,62.2,0,14,1.1,14,d,{ghost:1}).box(0,63.3,0,10,6,10,'#7a6c60');for(let s=0;s<4;s++)k.at(0,0,0,s*HP,1,()=>{for(let i=-2;i<3;i++)k.box(i*2,-4,6.1,.5,50,.4,d,{ghost:1})
    k.box(0,50.4,6.4,9.4,9.4,.3,g,{ghost:1}).disc(0,55.1,6.55,4.3,.4,'#46546e',24).disc(0,55.1,6.7,3.75,.4,'#fffdf2',24).bar([0,55.1,7],[1.2,56.9,7],.24,'#2f3b57',3,.12).bar([0,55.1,7.05],[-1.6,58,7.05],.17,'#2f3b57',3,.08);for(let i=0;i<12;i++){const a=i*TAU/12;k.bar([2.9*Math.sin(a),55.1+2.9*Math.cos(a),6.95],[3.5*Math.sin(a),55.1+3.5*Math.cos(a),6.95],.11,'#2f3b57',3)}
    k.arch(0,63.3,5.9,11.8,6,.7,7,1.1,5,c,{p:1,s:2,ghost:1});for(let i=-1;i<2;i++)k.pin(i*3,71,5.6-1.1,1.1,1.4,2,g,r)})
  k.hip(0,69.3,0,13.6,13.6,9.6,r,6.6,6.6,{cap:1}).box(0,78.9,0,7.4,.6,7.4,g,{ghost:1}).box(0,79.5,0,4,4,4,'#7a6c60',{ghost:1});for(let s=0;s<4;s++)k.at(0,0,0,s*HP,1,()=>k.arch(0,79.5,2.9,6.2,4.2,.5,4,1,3.4,g,{p:1,s:2,ghost:1}));k.box(0,83.6,0,7.2,.5,7.2,g,{ghost:1}).loft([[84.1,sq(6.6)],[88,sq(3.1)],[94,[[0,0]]]],r,{ghost:1}).ball(0,94,0,.5,g,6).bar([0,94,0],[0,96.4,0],.14,g,4);k.hit(0,69,0,8,10,8);each4((a,b)=>k.pin(a*3.2,83.8,b*3.2,.5,1,2,g))}
const westminster=k=>{const c='#e9d3a0',d='#dabf88',r='#6b7a8e',tw=(x,z,s,h,t)=>{k.box(x,-6,z,s,h+6,s,c,{win:1,cw:s*.5});each4((a,b)=>k.pin(x+a*s*.48,h-8,z+b*s*.48,s*.17,10,s*.55,c,r));t&&k.hip(x,h,z,s*.94,s*.94,t,r,s*.3,0)}
  k.box(0,-6,52,270,8,12,'granite').box(0,-6,38,252,27,14,c,{win:1,cw:4}).hip(0,21,38,252,14,7,r,246).box(0,20.6,45.2,252,1.2,.6,d,{ghost:1});for(let i=0;i<41;i++)k.pin(-120+i*6,-4,45.3,.9,27,4,c,d)
  for(const s of S2){k.box(s*124,-6,36,16,34,20,c,{win:1,cw:4}).hip(s*124,28,36,16,20,8,r,6,8);each4((a,b)=>k.pin(s*124+a*7.6,-4,36+b*9.6,1.6,36,6,c,r));k.box(s*34,-6,38,14,34,17,c,{win:1,cw:3.5}).hip(s*34,28,38,14,17,8,r,5,6);each4((a,b)=>k.pin(s*34+a*6.7,-4,38+b*8.2,1.5,36,6,c,r))}
  k.box(0,-6,10,236,28,16,c,{win:1,cw:4}).hip(0,22,10,236,16,8,r,230).box(-10,-6,-16,220,22,14,c,{win:1,cw:4}).hip(-10,16,-16,220,14,6,r,214);for(const x of[-96,-62,-24,24,62,100])k.box(x,-6,14,13,26,54,c,{win:1,cw:4}).hip(x,20,14,13,54,6,r,0,48);for(let i=0;i<30;i++)k.pin(-114+i*7,-4,-23.2,.9,22,3.6,c,d)
  // Westminster Hall with its huge roof
  k.box(66,-6,-34,74,20,22,'#d9c391',{win:1,cw:6}).roof(66,14,-34,74,14,23.4,r);for(let i=0;i<8;i++)k.pin(32+i*9.7,-4,-46,1.7,19,4,c,d);for(const z of[-44,-24])k.box(104,-6,z,6,30,6,c,{win:1,cw:3}).pyr(104,24,z,6,5,r)
  // central octagon spire, smaller towers, Victoria Tower
  k.loft([[-6,ngon(8,10,0,4,.39)],[44,ngon(8,9,0,4,.39)]],c,{win:1,cw:4}).loft([[44,ngon(8,6.4,0,4,.39)],[60,ngon(8,5.6,0,4,.39)]],c,{win:1,cw:2.4}).loft([[60,ngon(8,5.8,0,4,.39)],[91,[[0,4]]]],d,{ghost:1});for(let i=0;i<8;i++){const a=.39+i*.785;k.pin(8.8*Math.cos(a),30,4+8.8*Math.sin(a),1.2,18,7,c,d).pin(5.8*Math.cos(a),50,4+5.8*Math.sin(a),.8,12,5,c,d)}
  tw(44,22,9,44,9);tw(-40,20,8,40,8);tw(92,-2,8,38,8)
  const x=-128,z=-33;k.box(x,-6,z,22,91,22,c,{win:1,cw:7.4}).box(x,84,z,23,1.4,23,d,{ghost:1}).hip(x,85,z,21,21,6,r,5,5,{cap:1});for(const y of[22,54])k.box(x,y,z,22.8,1,22.8,d,{ghost:1});each4((a,b)=>k.loft([[-6,ngon(8,2.7,x+a*11,z+b*11,.39)],[92,ngon(8,2.5,x+a*11,z+b*11,.39)]],c,{win:1,cw:1.6}).loft([[92,ngon(8,2.9,x+a*11,z+b*11,.39)],[98.5,[[x+a*11,z+b*11]]]],d,{ghost:1}));k.bar([x,90,z],[x,118,z],.3,'steel',5,.12)}

const towerBridge=(k,L)=>{const c='#ead9b4',d='#d3bd90',b='#58a7dd',w='#f1f6fa',r='#66758f',O={m:'metal'},h=L/2,t=41,q=134,dk=z=>9.4-Math.max(0,(Math.abs(z)-t)/(h-t))*5.4,D=(a,e)=>i=>[dk(a+(e-a)*i),a+(e-a)*i];k.dk=dk;k.way(D(-h,h),24,18,1.4,'#c5c0cd')
  for(const s of S2){k.rail(D(-h,h),24,s*9,2.2,b,O,-1);for(const e of S2)k.quads([[[s*8.4,8.2,e*t],[s*8.4,8.2,0],[s*8.4,7,0],[s*8.4,2,e*31]]],b,O)}
  for(const e of S2){const z=e*t
    k.loft([[-18,[[-28,z],[-17,z-11],[17,z-11],[28,z],[17,z+11],[-17,z+11]]],[6.6,[[-27,z],[-16.5,z-10.5],[16.5,z-10.5],[27,z],[16.5,z+10.5],[-16.5,z+10.5]]]],'granite')
    for(const x of[-7.6,7.6])k.box(x,6,z,5.4,15,16.4,c,{win:1,cw:5});k.arch(0,8,z,20.4,14,17.4,1,9.4,11,d,{s:6,ghost:1}).box(0,22,z,20,24,16.4,c,{win:1,cw:3.6});for(const y of[21.6,31,38.4,45.4])k.box(0,y,z,20.9,.8,17.4,d,{ghost:1})
    k.hip(0,46.2,z,18.6,15,14,r,7,1.6,{cap:1}).box(0,60,z,7.4,.7,2,'gold',{ghost:1});k.hit(0,46,z,10,10,8);for(const f of S2)k.box(0,46,z+f*7.6,6.6,4.6,2,c,{win:1,cw:3.3,ghost:1}).slab(0,50.6,z+f*7.6,[[-3.6,0],[3.6,0],[0,5]],2,c).slab(f*9.4,46,z,[[-3.2,0],[3.2,0],[3.2,4],[0,8.4],[-3.2,4]],2,c,{r:HP}).pin(f*2.8,60,z,.4,1,3.4,'gold')
    each4((a,f)=>{const x=a*10,v=z+f*8;k.loft([[4,ngon(8,2.1,x,v,.39)],[50,ngon(8,1.9,x,v,.39)]],c,{win:1,cw:1.6}).cyl(x,49.4,v,2.5,2,1,d,8,{ghost:1}).loft([[50.4,ngon(8,2.2,x,v,.39)],[60,[[x,v]]]],r,{ghost:1}).ball(x,60.2,v,.4,'gold',5)})
    // shore towers
    const y=dk(q);k.box(0,-14,e*(q+h)/2,17,12.4+dk(h),h-q,'granite');k.arch(0,y-.6,e*q,18.6,15,7,1,9,10,c,{s:6}).box(0,-14,e*q,22,13+y,10,'granite').box(0,y+14.4,e*q,19.4,.8,8,d,{ghost:1}).hip(0,y+15.2,e*q,13,6.4,5.4,r,8,0);each4((a,f)=>k.pin(a*8.8,y,e*q+f*3.2,1.9,17,5,c,r))
    // hanging trusses, a long and a short crescent each side
    for(const s of S2){const x=s*8.2,Z=t+8,E=q-3,N=11,lo=u=>40+(y+3-40)*Math.min(1,u/.68)**.62,hi=u=>u<.68?lo(u)+7*Math.sin(Math.PI*u/.68)*(1-.3*u):0,z0=u=>e*(Z+(E-Z)*u)
      const A=i=>i/N*.68,B=i=>.68+i/5*.32,l2=u=>y+3+10.4*((u-.68)/.32)**1.7,h2=u=>l2(u)+2.8*Math.sin(Math.PI*(u-.68)/.32);for(const[f,g,U,n]of[[u=>lo(u)-0,hi,A,N],[l2,h2,B,5]])for(let i=0;i<n;i++){const u=U(i),v=U(i+1);k.bar([x,f(u),z0(u)],[x,f(v),z0(v)],.42,b,4,.42,O).bar([x,g(u)||f(u),z0(u)],[x,g(v)||f(v),z0(v)],.42,b,4,.42,O).bar([x,f(u),z0(u)],[x,g(v)||f(v),z0(v)],.2,w,3,.2,O);if(i)k.bar([x,g(u),z0(u)],[x,f(u),z0(u)],.2,w,3,.2,O).bar([x,f(u),z0(u)],[x,dk(Z+(E-Z)*u),z0(u)],.14,w,3,.14,O)}}}
  // high walkways
  for(const s of S2){const x=s*5.6;k.box(x,37,0,3.4,.7,66,b,O).box(x,41.6,0,3.8,.7,66,b,O).box(x,37.7,0,2.6,3.9,66,'#cfe6f3',{m:'glass',ghost:1});for(let i=0;i<14;i++){const z=-33+i*66/14;for(const f of S2)k.bar([x+f*1.7,i%2?37.6:41.6,z],[x+f*1.7,i%2?41.6:37.6,z+66/14],.2,w,3,.2,O).bar([x+f*1.7,37.6,z],[x+f*1.7,41.6,z],.18,b,3,.18,O)}}}

const londonEye=k=>{const w='#f4f7fa',O={m:'metal'},H=70,p=(r,a,z)=>[r*Math.cos(a),H+r*Math.sin(a),z],n=32;for(const[r,z,q]of[[60,3.4,.42],[60,-3.4,.42],[55.6,0,.5]])k.bars(i=>p(r,i*TAU,z),48,q,w,4,O)
  for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n,m=a+TAU/n/2;k.bar(p(60,a,3.4),p(60,a,-3.4),.24,w,3,.24,O).bar(p(60,a,3.4),p(55.6,m,0),.2,w,3,.2,O).bar(p(60,a,-3.4),p(55.6,m,0),.2,w,3,.2,O).bar(p(60,b,3.4),p(55.6,m,0),.2,w,3,.2,O).bar(p(60,b,-3.4),p(55.6,m,0),.2,w,3,.2,O).bar(p(1.4,a+1.2,i%2?4.4:-4.4),p(55.6,a,0),.13,w,3,.13,O)
    const[x,y]=p(63.4,a,0);k.add(new THREE.SphereGeometry(1,8,6).rotateX(HP),'#bfe4f3',new THREE.Matrix4().makeScale(2.05,2.05,3.9).setPosition(x,y,0),0,{m:'glass'}).bar([x-Math.cos(a)*2.4,y-Math.sin(a)*2.4,0],p(59.6,a,0),.5,w,4,.5,O)}
  k.add(new THREE.CylinderGeometry(2.1,2.1,11,12).rotateX(HP),w,new THREE.Matrix4().setPosition(0,H,0),0,O).add(new THREE.CylinderGeometry(3.1,3.1,1.2,14).rotateX(HP),w,new THREE.Matrix4().setPosition(0,H,5),0,O).add(new THREE.CylinderGeometry(1.5,2,9,10).rotateX(-HP),w,new THREE.Matrix4().setPosition(0,H,-9),0,O)
  // two leaning legs and the back stays on the land side
  for(const s of S2)k.loft([[-4,sq(3.6,3.6,s*24,-31)],[34,sq(3.4,3.4,s*11.7,-20.6)],[H+1,sq(1.9,1.9,0,-10.5)]],w,O).box(s*24,-4,-31,8,5.4,8,'stone').bar([s*1.2,H,-12],[s*11,0,-58],.26,w,4,.26,O).bar([s*.6,H,-12],[s*6,0,-58],.22,w,4,.22,O);k.bar([-11.7,34,-20.6],[11.7,34,-20.6],.7,w,5,.7,O).box(0,-4,-58,28,5,7,'stone').box(0,-6,5,62,9,14,'#cfc8c0').box(0,3,-1.5,58,1,.3,w,{ghost:1,...O}).box(0,3,11.6,58,1,.3,w,{ghost:1,...O});k.hit(0,H-4,-3,8,8,14)}

const shard=k=>{const g='#c3dfe9',O={win:2,cw:3},B=[[-27,13],[-15,27],[11,28],[27,14],[26,-12],[12,-27],[-13,-26],[-28,-10]],P=(s,x=1,z=-1)=>B.map(q=>[q[0]*s+x*(1-s),q[1]*s+z*(1-s)]),sc=y=>1-.83*(y/306);k.loft([[-4,P(1)],[236,P(sc(236))],[272,P(sc(272)*.8)]],g,O).box(-14,-4,-24,36,62,24,g,O);
  // eight separate glass sheets that never quite meet
  [306,292,309.6,286,300,309,288,298].forEach((t,i)=>{const e=1.05,f=(y,m)=>{const q=P(sc(y)*e),a=q[i],b=q[(i+1)%8],u=m?.92:.08;return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]},n=[f(0,1)[0]+f(0,0)[0],f(0,1)[1]+f(0,0)[1]],l=Math.hypot(...n),d=[n[0]/l*-.5,n[1]/l*-.5],R=y=>{const a=f(y,0),b=f(y,1);return[a,b,[b[0]+d[0],b[1]+d[1]],[a[0]+d[0],a[1]+d[1]]]};k.loft([[i%2?9:4,R(4)],[t-24,R(t-24)],[t,R(t)]],i%3?g:'#d6ebf2',{...O,ghost:1,H:t})})
  for(let i=0;i<7;i++)k.loft([[244+i*7.6,P(sc(244+i*7.6)*.95)],[245+i*7.6,P(sc(245+i*7.6)*.95)]],'steel',{ghost:1});k.bar([1,285,-1],[1,303,-1],.5,'steel',5,.2)}

const gherkin=k=>{const N=18,M=24,g=['#a9d3df','#a9d3df','#a9d3df','#47718a'],R=y=>{const u=Math.min(1,y/180),q=u<.38?24.6+3.7*Math.sin(u/.38*HP):28.3*Math.sqrt(Math.max(0,1-((u-.38)/.62)**2.35));return Math.max(q,.6)},Y=i=>{const u=i/N;return u<.9?u*172/.9*.985:169.4+(u-.9)*106},pt=(i,j,e=0)=>{const a=(j+i/2)*TAU/M,r=R(Y(i))+e;return[r*Math.cos(a),Y(i),r*Math.sin(a)]},l=g.map(()=>[])
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const q=l[j%4===0?3:0];q.push([pt(i,j),pt(i+1,j),pt(i,j+1)],[pt(i,j+1),pt(i+1,j),pt(i+1,j+1)])}k.quads(l[0],g[0],{m:'glass'}).quads(l[3],g[3],{m:'glass'})
  for(let i=0;i<N;i++)for(let j=0;j<M;j+=2)k.bar(pt(i,j,.1),pt(i+1,j,.1),.24,'#eef3f5',3,.24,{m:'metal'}).bar(pt(i,j+1,.1),pt(i+1,j,.1),.24,'#eef3f5',3,.24,{m:'metal'})
  for(const i of[3,6,9,12,15,17])k.cyl(0,Y(i)-.3,0,R(Y(i))+.15,R(Y(i))+.15,.7,'#dfe7ea',24,{ghost:1,open:1,m:'metal'});k.cyl(0,-4,0,24.4,24.6,4.4,'#cfd6da',24).ball(0,179,0,1.2,g[0],8);for(let i=0;i<8;i++)k.hit(0,i*21.5,0,R(i*21.5+8)*1.7,21.5,R(i*21.5+8)*1.7)}

const stPauls=k=>{const c='#efe5cf',w='chalk',g='#93a3b3',d='#dccfb2'
  k.box(0,-4,0,37,34,140,c,{win:1,cw:6.5}).box(0,-4,-6,75,34,30,c,{win:1,cw:6}).box(0,14.4,0,38.2,.9,141,d,{ghost:1}).box(0,14.4,-6,76.4,.9,31.4,d,{ghost:1}).box(0,29.6,0,38.6,1.2,141.4,w,{ghost:1}).box(0,29.6,-6,76.6,1.2,31.8,w,{ghost:1}).hip(0,30.6,0,20,138,5,g,0,130).hip(0,30.6,-6,72,16,5,g,64)
  k.cyl(0,-4,-70,9.6,9.6,30,c,16,{win:1,cw:5}).lathe(0,26,-70,[[10,0],[8,3.4],[0,5.4]],g,16);for(let i=0;i<13;i++)for(const s of S2){const z=66-i*11;if(Math.abs(z+6)>17)k.box(s*18.8,-2,z,1.2,32,2,w,{ghost:1})}
  for(const s of S2){k.roof(s*37.6,31,-6,2,6,24,c).box(s*37.8,-2,-6,1.2,16,20,c,{ghost:1});for(let i=0;i<6;i++){const a=(i+.5)*Math.PI/6-HP;k.post(s*(38+5.6*Math.cos(a)),1,-6+5.6*Math.sin(a),.6,11,w)}k.cyl(s*38,12,-6,6.6,6.4,1.4,w,14,{ghost:1}).cyl(s*38,-4,-6,6.8,7.2,5,d,14);k.lathe(s*38,13.4,-6,[[6,0],[4.6,2],[0,3]],g,12)}
  // two-storey west front
  k.box(0,-4,71,53,34,10,c,{win:1,cw:6.6}).box(0,14.4,71,54,1,11,d,{ghost:1}).box(0,29.6,71,54,1.2,11,w,{ghost:1});for(const[y,h,q]of[[2,12.4,6],[16.6,12,4]]){for(let i=0;i<q;i++){const x=(i-(q-1)/2)*5.6;for(const e of[-.95,.95])k.post(x+e,y,81,.62,h,w,7)}k.box(0,y+h,79.4,q*5.6+1,2,6,w)}
  k.box(0,-4,79.6,36,6,9,d).roof(0,30.6,79.4,6,7,24.4,c,HP).box(0,2,76.6,4,8.5,.6,'#6b4a35',{ghost:1}).fig(0,37.6,79.8,4,w);for(let i=0;i<6;i++)k.box(0,-5,85+i*1.4,38+i*1.4,6.4-i*1,2.6,d,{ghost:i%2})
  for(const s of S2){const x=s*20.6,z=71;k.box(x,30,z,11.4,9,11.4,c,{win:1,cw:5.7}).box(x,38.6,z,12.4,1,12.4,w,{ghost:1}).cyl(x,39.6,z,3.9,3.9,11,c,12,{win:1,cw:3});each4((a,b)=>{for(const e of[0,1])k.post(x+a*(3.2+e*1.3),39.6,z+b*(4.5-e*1.3),.5,10,w);k.pin(x+a*5.2,39.6,z+b*5.2,1,1.4,2.2,w)});k.cyl(x,49.6,z,5.6,5.2,1.2,w,12,{ghost:1}).cyl(x,50.8,z,2.9,3.4,5,c,8,{win:1,cw:2.4,ghost:1}).lathe(x,55.8,z,[[3.5,0],[3,1.4],[1.9,3],[1.6,5],[.7,7],[.2,9.4]],g,10).ball(x,65.6,z,.6,'gold',6);if(s>0)k.disc(x,34.6,z+5.9,2,.4,'#fffdf2',14)}
  // the great dome
  k.box(0,26,-6,40,9,40,c).cyl(0,34,-6,20,21,6,c,32,{win:1,cw:8});const t=domed(k,0,-6,{y:40,r:16.6,h:16,n:32,c,dc:g,dh:0.001,lan:.001,R:20.6,cr:.72,cc:w,s:32,rib:0});k.cyl(0,56,-6,20.8,20.8,1.2,w,32,{ghost:1}).cyl(0,55,-6,16.4,16.6,10,c,32,{win:1,cw:6.6}).cyl(0,64.4,-6,17.6,17,1.2,w,32,{ghost:1})
  const f=[[16.9,0],[16.6,3.4],[15.2,8],[12.6,12.4],[8.8,16],[4.6,18.4],[3.6,18.8]];k.lathe(0,65.6,-6,f,g,32,{hit:.8});for(let i=0;i<32;i++){const a=i*TAU/32,C=Math.cos(a),D=Math.sin(a);for(let j=0;j<5;j++)k.bar([f[j][0]*C,65.6+f[j][1],-6+f[j][0]*D],[f[j+1][0]*C,65.6+f[j+1][1],-6+f[j+1][0]*D],.24,'#b7c3ce',3)}
  k.cyl(0,84,-6,4.6,4.4,1.2,'gold',16,{ghost:1}).cyl(0,85.2,-6,2.6,2.8,10,c,8,{win:1,cw:2.2,ghost:1});for(let i=0;i<8;i++)k.post(3.4*Math.cos(i*.785),85.2,-6+3.4*Math.sin(i*.785),.36,8,w,5);k.cyl(0,93.2,-6,3.9,3.6,1,w,12,{ghost:1}).cyl(0,94.2,-6,1.9,2.2,5,c,8,{ghost:1}).lathe(0,99.2,-6,[[2.4,0],[1.9,2],[.6,4.4],[.4,5]],g,10).ball(0,105,-6,1.1,'gold',8);cross(k,0,106,-6,5)}

// ---- New York ----
const ladyLiberty=k=>{const c='#77c0a8',s='#dcc9a2',g='gold'
  // star fort, pedestal
  const star=(a,b)=>Array.from({length:22},(_,i)=>{const t=(i+.5)*TAU/22+HP,r=i%2?b:a;return[r*Math.cos(t),r*Math.sin(t)]});k.loft([[-4,star(46,34)],[8.6,star(45,33.4)]],'#c9b48d').loft([[8.6,star(43,31.6)],[9.4,star(43,31.6)]],'#9ecb74',{ghost:1}).hip(0,9,0,37,37,8,'#d3bf96',29,29,{ghost:0,cap:1}).box(0,17,0,27,3,27,s)
  k.loft([[20,sq(19.6)],[23,sq(19)],[43,sq(14.6)]],s).box(0,23,0,20,.8,20,'chalk',{ghost:1}).box(0,42.6,0,17.4,1.2,17.4,'chalk',{ghost:1}).box(0,43.8,0,13.4,3.2,13.4,s).box(0,46.4,0,14.4,.7,14.4,'chalk',{ghost:1});for(let q=0;q<4;q++)k.at(0,0,0,q*HP,1,()=>{k.box(0,29,8.3,9,10,.6,'#6f6557',{ghost:1}).posts(-3.6,3.6,4,28.4,8.9,.6,10.6,'chalk').box(0,38.8,8.4,10.4,1.4,2.2,'chalk',{ghost:1}).box(0,27.4,8.8,10.4,1.1,2.4,'chalk',{ghost:1});for(let i=0;i<5;i++)k.disc(-5.4+i*2.7,25,9.45,.9,.4,'chalk',8)})
  // robe with folds, stola over the left shoulder
  robe(k,[[47,5.4,4.6,.05],[50,4.9,4.2,.07],[56,4.5,3.8,.08,.1,.1],[62,4.3,3.5,.08,.2,.1],[66.5,4,3.1,.06,.2],[69.5,3.7,2.7,.03,.1],[72.5,3.9,2.5,.02],[75,3.4,2,.01],[76.2,1.5,1.4]],c,28,9);k.hit(0,47,0,8,30,7)
  k.quads([[[3.4,75.4,1.3],[1.6,75.8,1.7],[-4,63,3.2],[-3.4,60,3.6]],[[3.4,75.4,1.3],[-3.4,60,3.6],[1.6,57,4.3],[4.4,62,2.8]],[[4.4,62,2.8],[1.6,57,4.3],[3.4,53.4,4.4],[5.6,55,2.6]]],'#8accb5')
  k.bar([0,75.6,0],[0,78.4,.1],1.25,c,8,1.05).add(new THREE.SphereGeometry(1,10,8),c,new THREE.Matrix4().makeScale(1.75,2.3,1.95).setPosition(0,79.6,.2)).ball(0,79.9,-.8,1.75,c,8).bar([0,79.8,2],[0,79,2.6],.28,c,4).cyl(0,80.6,.1,2.35,2.05,1,c,14,{ghost:1})
  for(let i=0;i<7;i++){const a=(i-3)*.42;k.bar([Math.sin(a)*2,81.2,.2+Math.cos(a)*.6],[Math.sin(a)*5,82.4+Math.cos(a)*3,.6+Math.cos(a)*1.4],.3,c,4,.05)}
  // her right arm with the torch, her left with the tablet
  k.bar([-2.9,74.4,0],[-4.6,79.4,.2],1.5,c,8,1.1).bar([-4.6,79.4,.2],[-4.9,85,.5],1.05,c,8,.62).ball(-4.9,85.4,.5,.75,c,6).bar([-4.9,84.2,.5],[-4.9,87.6,.5],.42,c,6,.6).cyl(-4.9,87.6,.5,1.55,.7,.9,c,10,{ghost:1}).cyl(-4.9,88.5,.5,1.6,1.6,.7,c,10,{ghost:1,open:1}).lathe(-4.9,88.4,.5,[[.7,0],[1.1,1.2],[.9,2.6],[.35,3.8],[.02,4.7]],g,8)
  k.bar([3.1,74.2,.1],[5,68,.9],1.35,c,7,1.1).bar([5,68,.9],[3.6,66.4,3.9],1.05,c,7,.7);k.at(5.1,64.6,3.7,.5,1,()=>k.box(0,0,0,3.7,7,.7,c,{ghost:1}).box(0,.4,.35,2.9,6.2,.2,'#8accb5',{ghost:1}))}

// stone skyscraper block with raised piers on all sides
const block=(k,x,z,w,d,y,c,o={})=>{const b=o.b??-4;k.box(x,b,z,w,y-b,d,c,{win:3,cw:o.cw||4.6}).box(x,y-1.6,z,w+.5,1.8,d+.5,o.t||'chalk',{ghost:1});const p=o.p;if(p)for(const s of S2){const n=Math.round(w/p),m=Math.round(d/p);for(let i=0;i<=n;i++)k.box(x-w/2+w*i/n,o.y||b,z+s*d/2,.9,y+1.2-(o.y||b),.8,o.pc||'chalk',{ghost:1});for(let i=0;i<=m;i++)k.box(x+s*w/2,o.y||b,z-d/2+d*i/m,.8,y+1.2-(o.y||b),.9,o.pc||'chalk',{ghost:1})}return k}
const empire=k=>{const c='#e8d8b6',t='#f3e8cd',m='#c4ced8';k.box(0,-4,0,129,28,57,c,{win:2,cw:6}).box(0,23.4,0,130,1.3,58,t,{ghost:1})
  block(k,0,0,104,50,76,c);block(k,0,0,88,48,92,c);block(k,0,0,72,45,112,c);block(k,0,0,57,34,281,c,{p:9.5,y:108});block(k,0,0,47,41,306,c,{p:7.8,y:108});block(k,0,0,40,35,320,c,{p:8,y:300})
  for(const s of S2)for(const x of[-46,46])block(k,x,s*17,16,14,62,c)
  // crown and mast
  k.box(0,320,0,28,6,26,t,{win:3}).box(0,326,0,18,7,18,c,{ghost:1}).cyl(0,320,0,5.6,6.6,47,m,16,{m:'metal'});for(let q=0;q<4;q++)k.at(0,0,0,q*HP+HP/2,1,()=>k.slab(0,326,0,[[0,0],[10.5,0],[10.5,7],[9,10],[8,19],[7.2,30],[6.4,38],[0,38]],2.6,'#d9e0e6',{m:'metal'}));for(let i=0;i<16;i++){const a=i*TAU/16;k.bar([6.4*Math.cos(a),334,6.4*Math.sin(a)],[5.7*Math.cos(a),366,5.7*Math.sin(a)],.22,'#eef2f5',3,.22,{m:'metal'})}
  k.cyl(0,366,0,6.8,6,1.4,'#eef2f5',16,{ghost:1,m:'metal'}).lathe(0,367.4,0,[[5.6,0],[5.2,3],[4,6],[3.6,8],[2.4,11],[1.4,13.6]],m,14,{m:'metal'}).cyl(0,381,0,1,1.3,18,'steel',8,{ghost:1}).cyl(0,399,0,.75,.9,20,'steel',6,{ghost:1}).cone(0,419,0,.55,24,'steel',5);for(const y of[386,392,398,406,414])k.cyl(0,y,0,1.7,1.7,1,'#e9eef2',8,{ghost:1})}
const chrysler=k=>{const c='#e9e5dc',g='#8f8d92',t='#cfd8e0',O={m:'metal'};k.box(0,-4,0,62,24,62,'#d8d2c8',{win:2,cw:6});for(const s of S2)block(k,s*21,0,19,61,61,c,{t:g});block(k,0,0,42,52,61,c,{t:g});for(const s of S2)block(k,s*15.5,0,17,46,96,c,{t:g});block(k,0,0,40,34,118,c,{t:g});block(k,0,0,33,33,238,c,{p:33,y:96,pc:'#f7f5ef'});block(k,0,0,37,22,200,c,{t:g});block(k,0,0,22,37,200,c,{t:g})
  for(let i=0;i<12;i++)k.box(0,126+i*9,0,33.3,1.5,33.3,g,{ghost:1});each4((a,b)=>k.bar([a*16.5,236,b*16.5],[a*20.6,238.6,b*20.6],.9,t,4,.5,O).cone(a*16.5,118,b*18.5,1.6,4,t,6))
  // seven stepped sunburst arches in steel
  const A=(w,s,h)=>{const p=[[-w/2,0],[w/2,0],[w/2,s]];for(let i=1;i<12;i++){const a=i/12*Math.PI;p.push([w/2*Math.cos(a),s+h*Math.sin(a)**.86])}p.push([-w/2,s]);return p}
  for(let i=0;i<7;i++){const w=30.5*(1-i*.118),y=238+i*5.2,s=3.4,h=13-i*.35,d=w+.02;for(const r of[0,HP])k.slab(0,y,0,A(w,s,h),d,i%2?'#dfe6ec':t,{r,...O});for(let q=0;q<4;q++)k.at(0,y,0,q*HP,1,()=>{const l=[],n=i<5?7:5;for(let j=0;j<n;j++){const a=Math.PI*(j+.5)/n,b=.13*7/n,P=(a,f)=>[w/2*f*Math.cos(a),s+h*f*Math.sin(a)**.86,d/2+.12];l.push([P(a-b,.76),P(a,.95),P(a+b,.76)].reverse())}k.quads(l,'#4b5a70',O)})}
  k.hit(0,238,0,26,22,26).hit(0,260,0,14,18,14).loft([[276,ngon(8,4.6)],[284,ngon(8,2.4)],[298,ngon(8,1)],[319,[[0,0]]]],'#e3eaef',{ghost:1,...O})}
const oneWtc=k=>{const b=31.2,h=22.1*Math.SQRT2/Math.SQRT2,g='#a8cfe6',B=[[-b,b],[b,b],[b,-b],[-b,-b]],T=[[0,b],[b,0],[0,-b],[-b,0]].map(p=>p.map(v=>v*.985));k.loft([[-4,B],[57,B]],'#cfdfe8',{win:2,cw:3}).loft([[57,[B[0],B[0],B[1],B[1],B[2],B[2],B[3],B[3]]],[417,[T[3],T[0],T[0],T[1],T[1],T[2],T[2],T[3]]]],g,{win:2,cw:4,ghost:1});for(let i=0;i<6;i++)k.solid.push({b:57+i*60,t:117+i*60,r:ngon(8,b*(1.38-.07*i),0,0,.393).map(([x,z])=>[Math.max(-b,Math.min(b,x)),Math.max(-b,Math.min(b,z))])})
  for(let i=0;i<4;i++)k.bar([B[i][0],57,B[i][1]],[T[i][0],417,T[i][1]],.35,'#eef4f8',3).bar([B[i][0],57,B[i][1]],[T[(i+3)%4][0],417,T[(i+3)%4][1]],.35,'#eef4f8',3).bar([T[i][0],417,T[i][1]],[T[(i+1)%4][0],417,T[(i+1)%4][1]],.5,'#eef4f8',3);for(let q=0;q<4;q++)k.at(0,0,0,q*HP,1,()=>{for(let i=0;i<=20;i++)k.box(-30+i*3,8,b+.2,.35,48,.5,'#eef4f8',{ghost:1,m:'metal'});k.box(0,0,b+.2,18,14,.6,'glass',{ghost:1})})
  k.cyl(0,417,0,15,15,3,'steel',20,{ghost:1}).cyl(0,420,0,17.5,17.5,1.2,'#eef4f8',20,{ghost:1,m:'metal'}).cyl(0,427,0,13,13,1.2,'#eef4f8',20,{ghost:1,m:'metal'});for(let i=0;i<8;i++){const a=i*TAU/8;k.bar([15*Math.cos(a),420,15*Math.sin(a)],[1.4*Math.cos(a),462,1.4*Math.sin(a)],.22,'steel',3)}
  k.cyl(0,417,0,1.9,2.4,60,'#dfe7ee',8,{ghost:1,m:'metal'}).cyl(0,477,0,1.2,1.8,34,'#dfe7ee',8,{ghost:1,m:'metal'}).cone(0,511,0,1.1,30.3,'#eef4f8',6);for(let i=0;i<6;i++)k.cyl(0,440+i*13,0,2.8-.2*i,2.8-.2*i,1,'steel',8,{ghost:1})}
const brooklyn=(k,L)=>{const c='#cdb48a',d='#bda276',t=243.15,h=L/2,s='#b99a78',O={m:'metal'},top=74,dk=z=>{const a=Math.abs(z);return a<t?33.5-5*(a/t)**2:28.5-9.5*(a-t)/(h-t)},D=i=>[dk(-h+L*i),-h+L*i];k.dk=dk;k.way(D,40,26,1.4,'#b8aeb4');for(const x of[-13,13])k.rail(D,40,x,3,s,O,-1.6);k.way(i=>[D(i)[0]+4.6,D(i)[1]],40,4.6,.5,'#d9b98c',{ghost:1})
  for(const e of S2){const z=e*t;k.loft([[-22,sq(45,20,0,z)],[2,sq(43,18,0,z)],[27,sq(42,16.6,0,z)]],d).arch(0,27,z,40.6,46,14.4,2,10.3,35.5,c,{p:1,s:5}).box(0,62.6,z,42.4,1.2,16.2,d,{ghost:1}).box(0,73,z,43.4,1.8,17,d).box(0,74.8,z,41,1.6,14.6,c).box(0,26.6,z,43.4,1.2,18,d,{ghost:1})
    for(const f of S2)for(const x of[-19.4,0,19.4])k.box(x,27,z+f*7.6,3.4,45.8,2,c,{ghost:1});for(const f of S2)for(const x of[-10.15,10.15])k.box(x,61,z+f*7.4,2,2.8,1,d,{ghost:1})
    k.box(0,-14,e*(h-17),30,14+dk(h)-1.6,36,d,{win:1,cw:9})
    // side span cables, fans of stays, hangers
    for(const x of[-12.4,-3.6,3.6,12.4]){const S=u=>[x,top+(dk(h-20)+1-top)*(1.35*u-.35*u*u),e*(t+(h-20-t)*u)];k.bars(S,10,.36,s,4,O);if(Math.abs(x)>9){for(let i=1;i<22;i++){const p=S(i/22);k.bar([x,dk(p[2]),p[2]],p,.12,s,3,.12,O)}for(let i=1;i<11;i++)for(const m of S2){const v=z+m*i*11.6;k.bar([x,top-1,z],[x,dk(v),v],.11,s,3,.11,O)}}}}
  const sag=z=>dk(0)+2.4+(top-dk(0)-2.4)*(z/t)**2;for(const x of[-12.4,-3.6,3.6,12.4]){k.bars(q=>{const z=-t+2*t*q;return[x,sag(z),z]},22,.36,s,4,O);if(Math.abs(x)>9)for(let i=1;i<44;i++){const z=-t+2*t*i/44;k.bar([x,dk(z),z],[x,sag(z),z],.12,s,3,.12,O)}}
  for(const x of[-4.4,4.4])for(let i=0;i<72;i++){const a=-h+L*i/72,b=a+L/72;k.bar([x,dk(a)+(i%2?3.4:0),a],[x,dk(b)+(i%2?0:3.4),b],.2,s,3,.2,O)}for(const x of[-4.4,4.4,-12.9,12.9])k.rail(D,40,x,.45,s,O,3.2)}
const flatiron=k=>{const c='#e6d2ac',d='#d5bd90',w='#f3e5c6',P=(e=0)=>[[9+e,-18-e],[9+e,35],[8.6+e*.7,36.6+e*.7],[7.6,37.2+e],[6.5-e*.7,36.6+e*.7],[5.9-e*1.05,35],[-17.6-e*1.35,-18-e]],B=(y,h,e,q)=>k.loft([[y,P(e*.4)],[y+h*.5,P(e)],[y+h,P(e)]],q,{ghost:1})
  k.loft([[-4,P(.5)],[15,P(.5)]],d,{win:2,cw:4.6}).loft([[15,P()],[80,P()]],c,{win:3,cw:3.1});B(14.4,1.4,1.2,w);B(19,.8,.6,w);B(62,1,.9,w);B(78,1.4,1,w);k.loft([[79,P(.2)],[83.4,P(.2)]],c,{win:2,cw:3}).loft([[83,P(.4)],[84.4,P(2.2)],[85.6,P(2.4)]],w).loft([[85.6,P(.6)],[86.9,P(.6)]],d);for(const y of[24,30,36,42,48,54,68,73])B(y,.5,.35,d)
  // oriel bays on both long sides
  for(const u of[.24,.5,.76]){k.loft([[27,sq(1.6,5,9.6,-18+53*u)],[61,sq(1.6,5,9.6,-18+53*u)]],w,{win:3,cw:2.4,ghost:1});const x=-17.6+23.5*u,z=-18+53*u;k.at(x-.5,0,z,-.417,1,()=>k.box(0,27,0,1.7,34,5,w,{win:3,cw:2.4,ghost:1}))}
  k.box(7.5,-4,38.6,5,8.4,4.4,d,{win:2,cw:2.4}).box(2,86.9,-12,8,3.4,7,d,{ghost:1}).box(-7,86.9,-13,4,2.6,4,d,{ghost:1})}
const rockefeller=k=>{const c='#dfd3bd',t='#ece3d0',o={t:'#c9bda6'};k.box(0,-4,-34,58,26,112,c,{win:2,cw:6}).box(0,21.6,-34,59,1.2,113,t,{ghost:1}).box(0,-4,-66,56,68,40,c,{win:3,cw:5}).box(0,63.4,-66,57,1.2,41,t,{ghost:1})
  // thin slab, stepped back towards the plaza
  block(k,0,-8,31,92,259,c,{...o,p:4.6,y:22,pc:t});block(k,0,-3,25,90,238,c,o);block(k,0,0,21,92,206,c,{...o,p:5.2,y:22,pc:t});block(k,0,3,16,94,168,c,{...o,p:5.3,y:22,pc:t});for(const s of S2){block(k,s*14,-12,12,66,214,c,o);block(k,s*18,-14,11,48,136,c,o);block(k,s*22,-18,12,40,78,c,o)}
  k.box(0,259,-10,20,4,60,'#cbbfa8',{ghost:1}).box(0,0,50.4,9,11,1.4,t,{ghost:1}).box(0,1,51.2,6,8.6,.4,'#b98d3e',{ghost:1,m:'metal'}).cyl(0,263,-6,2,2,2.6,'steel',8,{ghost:1})}

/* name, id, lat, lon, facing (deg), keep-clear radius (m), model. Bridges take two ends instead. */
export const MARKS=[
// ---- Hungary. Positions and angles measured on OpenStreetMap ----
['Hungarian Parliament',47.50710,19.04593,278,75,parliament],
['Chain Bridge',[47.49848,19.04108],[47.49954,19.04657],0,170,chainBridge],
['Buda Castle',47.49600,19.03979,62,150,buda],
["Fisherman's Bastion",47.50225,19.03500,70,34,bastion],
['Matthias Church',47.50202,19.03427,252,34,matthias],
["St. Stephen's Basilica",47.50076,19.05394,260,48,stephens],
['Elisabeth Bridge',[47.49017,19.04716],[47.49165,19.05126],0,190,elisabethBridge],
['Liberty Bridge',[47.48482,19.05316],[47.48667,19.05674],0,170,libertyBridge],
['Margaret Bridge',[47.51465,19.04003],[47.51472,19.04347],0,150,(k,L)=>margaretBridge(k,L,1)],
['Margaret Bridge, Pest side',[47.51472,19.04347],[47.51354,19.04691],0,150,(k,L)=>margaretBridge(k,L,0)],
['Citadel Liberty Statue',47.48676,19.04800,60,20,libertyStatue],
['Citadella',47.48699,19.04626,60,20,k=>{k.box(0,-8,0,150,22,30,'stone');for(const s of[-1,1])k.cyl(s*75,-8,0,24,26,22,'stone',16)}],
["Heroes' Square",47.51512,19.07813,226,36,heroes],
['Szechenyi Baths',47.51845,19.08251,150,62,k=>{const y='#ffcf3f';k.box(0,-2,34,130,16,20,y,{win:1,cw:5}).box(0,-2,-34,130,16,18,y,{win:1,cw:5}).box(-58,-2,0,18,16,60,y,{win:1,cw:5}).box(58,-2,0,18,16,60,y,{win:1,cw:5}).box(0,-.6,0,92,1,42,'#26c3f2')
  k.box(0,-2,36,30,22,26,'cream',{win:1,cw:5}).dome(0,20,36,13,.9,'copper');for(const s of[-1,1])k.dome(s*58,14,34,9,.9,'copper').dome(s*58,14,-34,9,.9,'copper')}],
['Vajdahunyad Castle',47.51509,19.08300,300,45,k=>{const r='red';k.box(0,-2,0,60,16,26,'stone',{win:1,cw:5}).roof(0,14,0,60,12,27,r).box(26,-2,-24,18,16,40,'cream',{win:1,cw:5}).roof(26,14,-24,40,10,19,r,Math.PI/2)
  k.spire(-30,-2,10,11,32,22,'stone',r).spire(12,-2,12,8,26,18,'cream',r).cyl(32,-2,12,6,6,26,'stone',12).cone(32,24,12,7,16,r,12).cyl(-34,-2,-14,5,5,20,'stone',12).cone(-34,18,-14,6,12,r)}],
['Puskas Arena',47.50305,19.09803,0,140,k=>{const n=56;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,a2=(i+1)/n*Math.PI*2,x=127*Math.cos(a),z=150*Math.sin(a);k.box(x*.94,0,z*.94,18,42,14,i%2?'#e9e4f5':'#c9c1dd',{r:Math.PI/2-a});k.beam([x,-1,z],[x,48,z],1.2,'white',5);const f=(q,A)=>[q*127*Math.cos(A),q*150*Math.sin(A)];const[o1x,o1z]=f(1.02,a),[i1x,i1z]=f(.52,a);k.beam([o1x,48,o1z],[i1x,41,i1z],2.6,'white',4);const[sx,sz]=f(.68,a);k.box(sx,-2,sz,20,18,56,i%3?'#e84e33':'#fff',{r:Math.PI/2-a,ghost:1})}k.box(0,0,0,72,1.2,108,'#4fd35f',{ghost:1})}],
['Esztergom Basilica',47.79909,18.73650,64,62,esztergom],
['Votive Church of Szeged',46.24896,20.14919,205,46,k=>{const b='#e07a48';k.box(0,-2,-38,26,26,72,b,{win:1,cw:6}).roof(0,24,-38,72,10,27,'#7a6a8c',Math.PI/2).box(0,-2,-46,62,24,22,b,{win:1,cw:6}).roof(0,22,-46,62,9,23,'#7a6a8c').cyl(0,24,-46,12,12,14,'cream',16).dome(0,38,-46,12,1.2,'copper').box(0,-2,-2,24,34,10,'cream',{win:1,cw:6})
  k.twin(17,0,12,68,22,b,'copper');for(const s of[-1,1])k.box(s*17,50,0,12.6,3,12.6,'cream')}],
['Great Church of Debrecen',47.53217,21.62430,165,40,k=>{const y='#ffd84f';k.box(0,-2,-14,54,26,22,y,{win:1,cw:6}).roof(0,24,-14,54,8,23,'red').box(0,-2,-20,26,24,38,y,{win:1,cw:6}).roof(0,22,-20,38,8,27,'red',Math.PI/2).box(0,-2,2,22,30,12,'white',{win:1,cw:5}).portico(9,22,14,4,'white')
  for(const s of[-1,1])k.box(s*18,-2,0,13,44,13,y,{win:1,cw:5}).box(s*18,42,0,14,2,14,'white').dome(s*18,44,0,6.5,1,'copper').cyl(s*18,50,0,2.4,2.8,5,'white',8).cone(s*18,55,0,2.6,7,'copper',8)}],
['Tihany Abbey',46.91384,17.88970,262,34,k=>{church(k,{l:44,w:17,h:16,tw:7.5,th:30,sp:14,c:'#ffe9a3',rc:'red',tc:'#5b4f73'});k.box(-24,-3,-22,26,15,40,'#ffe07a',{win:1,cw:5}).roof(-24,12,-22,40,8,27,'red',Math.PI/2)}],
['Nine-arch Bridge of Hortobagy',47.58180,21.14782,84,90,k=>{const L=167;k.box(0,5.4,0,9,1,L,'white').box(4.3,6.4,0,.7,1.1,L,'white').box(-4.3,6.4,0,.7,1.1,L,'white');for(let i=0;i<=9;i++)k.box(0,-3,-60+i*13.4,9,9,3.6,'white');for(const s of[-1,1]){for(let i=0;i<9;i++)k.curve(q=>[s*4.4,1.5+3.8*Math.sin(Math.PI*q),-60+13.4*(i+q)],6,.6,'white');k.box(0,-3,s*72,10,9,23,'white')}}],
['Eger Castle',47.90404,20.37979,200,70,k=>{k.box(0,-10,52,160,18,8,'stone').box(-80,-10,0,8,18,104,'stone').box(80,-10,0,8,18,104,'stone').box(0,-10,-52,160,18,8,'stone').box(-20,-2,-10,60,14,16,'cream',{win:1,cw:6}).roof(-20,12,-10,60,9,17,'red');for(const[x,z]of[[-80,52],[80,52],[-80,-52],[80,-52]])k.cyl(x,-10,z,12,14,20,'stone',14)}],
['Eger Minaret',47.90464,20.37640,180,9,k=>{k.cyl(0,-1,0,2.2,2.6,28,'sand',14).cyl(0,26,0,3.2,2.4,1.6,'white',14).cyl(0,27.6,0,1.7,1.9,7,'sand',14).cone(0,34.6,0,2.2,6,'dark',14)}],
['Mosque of Pasha Qasim, Pecs',46.07710,18.22791,320,28,k=>{k.box(0,-2,0,24,20,24,'#ffcf8f',{win:1,cw:7}).cyl(0,18,0,11,12,5,'cream',8).dome(0,23,0,11,.85,'copper').cone(0,32,0,.9,6,'gold',6).box(0,-2,-20,30,12,16,'#ffcf8f',{win:1,cw:6})}],
['Pannonhalma Archabbey',47.55296,17.76071,300,60,k=>{k.box(0,-8,0,26,26,90,'cream',{win:1,cw:5}).roof(0,18,0,90,9,27,'red',Math.PI/2).box(-34,-8,24,44,24,22,'cream',{win:1,cw:5}).roof(-34,16,24,44,8,23,'red').box(-34,-8,-28,44,24,22,'cream',{win:1,cw:5}).roof(-34,16,-28,44,8,23,'red').box(8,-8,40,15,46,15,'white',{win:1,cw:5}).cyl(8,38,40,6,6.6,9,'white',12).dome(8,47,40,6.4,1,'copper').cone(8,53,40,1.6,8,'copper')}],
['Visegrad Citadel',47.79361,18.98039,315,58,k=>{k.box(0,-10,26,64,22,6,'stone').box(-32,-10,0,6,22,54,'stone').box(32,-10,0,6,20,54,'stone').box(0,-10,-26,64,20,6,'stone').box(-14,-4,0,16,34,16,'cream',{win:1,cw:6}).pyr(-14,30,0,18,10,'red').box(14,-4,-12,30,18,14,'cream',{win:1,cw:6}).roof(14,14,-12,30,8,15,'red').cyl(32,-10,26,8,9,28,'stone').cone(32,18,26,9,9,'red')}],
['Festetics Palace',46.77076,17.24150,270,60,k=>{const y='#fff0c4';k.box(0,-1,0,40,17,20,y,{win:1,cw:4}).box(-36,-1,14,34,15,18,y,{win:1,cw:4}).box(36,-1,14,34,15,18,y,{win:1,cw:4}).roof(0,16,0,40,9,21,'red').roof(-36,14,14,34,8,19,'red').roof(36,14,14,34,8,19,'red').box(0,-1,-8,13,34,13,'white',{win:1,cw:4}).dome(0,33,-8,7,1,'#6d6188').cone(0,39,-8,2,14,'#6d6188',8)}],
['Kekes TV Tower',47.87250,20.00860,0,14,k=>{k.cyl(0,-2,0,5,7,60,'white',14).cyl(0,58,0,9,7,8,'red',14).cyl(0,66,0,6,7,14,'white',14).cyl(0,80,0,3,4,30,'red',10).cyl(0,110,0,1.6,2.4,30,'white',8).cone(0,140,0,1.6,40,'red',8)}],
['MOL Campus',47.46770,19.05977,180,50,k=>k.at(-24,0,0,0,1,mol)],
// ---- Veszprem county, sizes and angles measured from the map ----
['Szentkiralyszabadja, St. Stephen Church',47.05853,17.97433,261,17,k=>{const c='#fff3d6',q='#f1d9a8';k.box(0,-3,9.5,7,22,7,c,{win:1,cw:7}).box(0,11.6,9.5,7.5,.5,7.5,q).box(0,18.7,9.5,7.6,.5,7.6,q).pyr(0,19.2,9.5,8,7.6,'#c9563c').beam([0,26.5,9.5],[0,30.4,9.5],.12,'gold',5).beam([-.8,29.3,9.5],[.8,29.3,9.5],.12,'gold',5)
  for(const s of[-1,1]){k.beam([s*4.6,-2,14.1],[s*3.4,13,12.9],1,q,4);k.box(s*0,15,9.5+s*3.55,1.5,2.6,.2,'#6d6188',{ghost:1}).box(s*3.55,15,9.5,.2,2.6,1.5,'#6d6188',{ghost:1})}k.box(0,-1,13.1,2.2,4.2,.3,'#8a5a3a',{ghost:1}).roof(0,3.2,13.1,.4,1,2.8,q,Math.PI/2)
  k.box(0,-3,-3,11,11.5,18,c,{win:1,cw:4.5}).roof(0,8.5,-3,18.6,5.4,12.4,'red',Math.PI/2).cyl(0,-3,-12,4.6,4.6,10.4,c,18).cone(0,7.4,-12,5.2,4,'red',18);for(let i=0;i<8;i++)for(const s of[-1,1])k.box(s*5.6,7.4,-11+i*2.3,.25,.8,1.1,q,{ghost:1});for(const s of[-1,1])for(const z of[-10,-3,4])k.box(s*5.9,-3,z,.9,8.6,1.1,q)
  k.box(9.4,-3,-6,8,9.5,8,c,{win:1,cw:4}).roof(9.4,6.5,-6,8.6,3.6,8.8,'red')}],
['Szentkiralyszabadja, Reformed Church',47.05762,17.97033,41,14,k=>{church(k,{l:21,w:10,h:7.5,tw:5.4,th:16,sp:10,one:1,c:'#fff0c4',rc:'#d8503c',tc:'#6d6188',z:9});k.box(0,-1,13.8,1.9,3.8,.3,'#8a5a3a',{ghost:1}).box(0,13.6,11,5.9,.4,5.9,'white');for(const s of[-1,1])k.box(s*2.75,11,11,.15,1.7,1.7,'white',{ghost:1});k.box(0,11,13.75,1.7,1.7,.15,'white',{ghost:1}).beam([0,25.6,11],[0,27.6,11],.1,'gold',5).ball(0,27.7,11,.3,'gold')}],
['Talian-Horvath Manor',47.05708,17.97593,225,15,k=>{k.box(0,-1,0,25,8.5,15,'#ffe39a',{win:1,cw:3.6}).pyr(0,7.5,0,27,7,'red',17).box(0,-1,7,9,9.5,3,'white',{win:1,cw:3}).roof(0,8.5,7,9.6,3,4,'red')}],
['Veszprem Fire Tower',47.09482,17.90555,140,8,k=>{k.cyl(0,-4,0,5,5.6,26,'stone',16).cyl(0,22,0,6.2,5,1.4,'white',16).cyl(0,23.4,0,4.3,4.5,16,'cream',12,{win:1,cw:3.4}).cyl(0,39,0,5,4.4,1.2,'white',8).dome(0,40.2,0,4.6,.9,'#7a7e62',12).cyl(0,43.2,0,1.5,1.7,2.4,'cream',8).cone(0,45.6,0,1.9,3.4,'#7a7e62',8)}],
['Sumeg Castle',46.98222,17.28262,59,64,k=>{const S='#ffe3b0';for(const[a,b,c,d]of[[-62,-14,-40,-28],[-40,-28,34,-26],[34,-26,60,-6],[60,-6,48,22],[48,22,-30,28],[-30,28,-62,-14]])ruin(k,a,b,c,d,9,S,3,20)
  k.box(-20,-10,-8,46,20,12,S,{win:1,cw:6}).roof(-20,10,-8,46,7,13,'red').box(14,-10,-2,16,32,16,S,{win:1,cw:5}).pyr(14,22,-2,18,9,'red').box(38,-12,8,18,22,14,'cream',{win:1,cw:6}).roof(38,10,8,18,7,15,'red').cyl(-58,-20,-12,7,8,32,S,14).cone(-58,12,-12,8,9,'red',14).cyl(56,-20,-4,6,7,29,S,14)}],
['Kinizsi Castle, Nagyvazsony',46.98497,17.69578,111,30,k=>{const S='#f6dcae';for(const[a,b,c,d]of[[-26,-20,26,-22],[26,-22,28,18],[28,18,-24,22],[-24,22,-26,-20]])ruin(k,a,b,c,d,7,S,2.2,7);k.box(-12,-5,2,13,31,11,'cream',{win:1,cw:5}).roof(-12,26,2,14,7,12,'red').box(12,-5,-10,22,13,10,S,{win:1,cw:6}).roof(12,8,-10,22,5,11,'red').cyl(24,-7,16,6,7,16,S,14)}],
['Szigliget Castle',46.80455,17.43640,98,42,k=>{const S='#f2d6a2';for(const[a,b,c,d]of[[-16,-44,14,-40],[14,-40,18,4],[18,4,12,42],[12,42,-14,40],[-14,40,-20,0],[-20,0,-16,-44],[-18,2,16,6]])ruin(k,a,b,c,d,9,S,2.4,16);k.box(0,-12,-28,14,28,13,S,{win:1,cw:6}).box(-6,-12,20,12,22,16,'cream',{win:1,cw:6}).roof(-6,10,20,16,6,13,'red',Math.PI/2).box(8,-12,34,8,26,8,S,{win:1})}],
['Csesznek Castle',47.35124,17.88150,171,46,k=>{const S='#ffe0ae';for(const[a,b,c,d,h]of[[-44,-16,-6,-22,17],[-6,-22,40,-14,20],[40,-14,42,10,16],[42,10,6,20,19],[6,20,-40,14,15],[-40,14,-44,-16,14],[-6,-20,6,18,17],[20,-16,22,14,18]])ruin(k,a,b,c,d,h,S,2.2,18);k.box(-40,-18,0,9,38,9,S,{win:1}).box(34,-18,-4,10,40,10,S,{win:1})}],
['Thury Castle, Varpalota',47.20107,18.13905,42,44,k=>{const c='#ffeab8';for(const s of[-1,1]){k.box(0,-2,s*27,50,16,10,c,{win:1,cw:5}).roof(0,14,s*27,50,6,11,'red').box(s*20,-2,0,10,16,46,c,{win:1,cw:5}).roof(s*20,14,0,46,6,11,'red',Math.PI/2);for(const t of[-1,1])k.box(s*25,-2,t*32,15,24,15,'white',{win:1,cw:5}).pyr(s*25,22,t*32,17,11,'red')}}],
['Zirc Abbey Church',47.26372,17.87404,255,26,k=>church(k,{l:52,w:23,h:18,tw:8,th:33,sp:17,c:'#ffe9a3',rc:'red',tc:'copper',z:24})],
['Round Church, Balatonfured',46.95486,17.89266,242,13,k=>{k.cyl(0,-1,0,9.5,9.5,11,'white',24).dome(0,10,0,9.5,.8,'copper',20).cyl(0,17,0,1.6,1.8,2.6,'white',8).cone(0,19.6,0,1.9,4,'copper',8);for(let i=0;i<4;i++)k.cyl(-4.5+i*3,0,10.5,.6,.6,7,'cream',8,{ghost:1});k.roof(0,7,10,12,3,5,'copper')}],
['Esterhazy Mausoleum, Ganna',47.23246,17.53056,129,26,k=>{k.cyl(0,-2,-4,15,15,15,'white',28).dome(0,13,-4,15,.72,'copper',24).cyl(0,23.4,-4,2.4,2.8,3,'white',10).cone(0,26,-4,2.4,3,'copper').portico(15,22,9,8,'white')}],
['Hegyestu basalt columns',46.88962,17.64790,340,0,k=>{basalt(k,-46,46,0,27,1);basalt(k,-34,34,-6,35,3)}],
['Basalt organs, Szent Gyorgy Hill',46.84589,17.45137,45,0,k=>{basalt(k,-40,40,0,26,2);basalt(k,-26,30,-6,33,5)}],
['Basalt organs, west group',46.84632,17.44999,20,0,k=>{basalt(k,-26,26,0,22,4)}],
['Kisfaludy Lookout, Badacsony',46.80328,17.49624,90,7,k=>wood(k,17)],
['Koris Hill radar dome',47.29431,17.75366,0,24,k=>{k.box(0,-2,0,22,13,22,'grey',{win:1,cw:5}).cyl(0,11,0,9,10,3,'white',18).ball(0,22,0,12.5,'white');for(let i=1;i<4;i++)k.ring(0,22+(i-2)*6,0,Math.sqrt(156-((i-2)*6)**2),.16,'steel')}],
['Kab Hill TV Tower',47.04609,17.65694,0,18,k=>{k.box(0,-2,0,18,10,30,'grey',{win:1,cw:5}).cyl(0,8,0,3.4,4.4,56,'white',12).cyl(0,64,0,5.6,4,5,'red',12);for(let i=0;i<5;i++)k.cyl(0,69+i*9,0,1.6-.2*i,1.8-.2*i,9,i%2?'white':'red',8,{ghost:1});k.cone(0,114,0,.6,12,'red',6)}],
['Somlo Castle',47.15053,17.37016,20,24,k=>{for(const[a,b,c,d]of[[-24,-14,22,-16],[22,-16,26,12],[26,12,-20,16],[-20,16,-24,-14],[0,-15,2,14]])ruin(k,a,b,c,d,10,'#e6cfa4',2,10);k.box(-16,-8,-8,9,24,9,'#e6cfa4',{win:1})}],
['St. Stephen Lookout, Somlo',47.14670,17.37214,0,7,k=>k.box(0,-1,0,8,14,8,'stone',{win:1}).box(0,13,0,9.4,1.4,9.4,'white').box(0,14.4,0,4,4,4,'stone')],
['Csobanc Castle',46.87129,17.50363,70,20,k=>{for(const[a,b,c,d]of[[-20,-10,16,-13],[16,-13,20,8],[-20,-10,-16,12]])ruin(k,a,b,c,d,11,'#d9c4a6',2,7);k.box(-15,-6,8,8,20,3,'#d9c4a6')}],
['Szarvasko Castle, Dobronte',47.23003,17.54860,30,20,k=>{for(const[a,b,c,d]of[[-18,-9,14,-11],[14,-11,16,10],[16,10,-14,12]])ruin(k,a,b,c,d,10,'#f08a5a',2,8);k.box(12,-7,4,8,24,8,'#f08a5a',{win:1})}],
// ---- World ----
['Eiffel Tower',48.85837,2.29448,135,66,eiffel],
['Arc de Triomphe',48.87379,2.29503,117,30,arcTriomphe],
['Big Ben',51.50073,-.12463,90,12,bigBen],
['Tower Bridge',[51.50405,-0.07635],[51.50685,-0.07446],0,150,towerBridge],
['London Eye',51.50330,-.11954,270,72,londonEye],
['Statue of Liberty',40.68925,-74.04450,135,48,ladyLiberty],
['Empire State Building',40.74844,-73.98566,30,58,empire],
['Notre-Dame',48.85290,2.34984,296,50,notreDame],
['Sacre-Coeur',48.88680,2.34302,176,42,sacreCoeur],
['Louvre Pyramid',48.86101,2.33585,291,24,louvre],
['Tour Montparnasse',48.84211,2.32198,129,40,montparnasse],
['Palace of Westminster',51.49940,-.12461,97,125,westminster],
['The Shard',51.50440,-.08635,37,38,shard],
['30 St Mary Axe',51.51449,-.08031,0,30,gherkin],
["St Paul's Cathedral",51.51376,-.09844,253,60,stPauls],
['Chrysler Building',40.75160,-73.97534,29,38,chrysler],
['One World Trade Center',40.71300,-74.01319,27,42,oneWtc],
['Brooklyn Bridge',[40.70911,-74.00066],[40.70226,-73.99203],0,540,brooklyn],
['Flatiron Building',40.74103,-73.98958,29,24,flatiron],
['30 Rockefeller Plaza',40.75898,-73.97935,119,50,rockefeller],
['Capitol',38.88980,-77.00908,90,70,k=>{k.box(0,-1,0,60,24,60,'white',{win:1,cw:6}).box(-75,-1,0,50,22,74,'white',{win:1,cw:6}).box(75,-1,0,50,22,74,'white',{win:1,cw:6}).box(0,-1,0,150,18,34,'white',{win:1,cw:6}).cyl(0,23,0,17,19,20,'white',20).cyl(0,43,0,14,15,8,'white',20).dome(0,51,0,14,1.3,'white').cyl(0,68,0,3,3.4,9,'white',8).cone(0,77,0,2,8,'gold',6).portico(32,30,16,8,'white')}],
['Washington Monument',38.88947,-77.03524,0,15,k=>k.add(new THREE.CylinderGeometry(7.4,11.8,152,4).toNonIndexed().rotateY(Math.PI/4),'white',new THREE.Matrix4().setPosition(0,76,0)).pyr(0,152,0,10.4,17,'white')],
['Golden Gate Bridge',[37.80950,-122.47700],[37.83050,-122.47975],0,500,(k,L)=>k.suspension(L,27,67,-L/2+530,-L/2+530+1280,227,'#ff5a36','#ff5a36',{tw:8,td:12,beam:14,cr:1.3})],
['Space Needle',47.62051,-122.34930,0,25,k=>{for(let i=0;i<3;i++){const a=i*2.094;k.beam([16*Math.cos(a),0,16*Math.sin(a)],[3*Math.cos(a),110,3*Math.sin(a)],1.8,'white').beam([3*Math.cos(a),110,3*Math.sin(a)],[9*Math.cos(a),150,9*Math.sin(a)],1.6,'white')}k.cyl(0,148,0,21,10,6,'white',24).cyl(0,154,0,18,21,5,'#ff9a2e',24).cone(0,159,0,16,8,'white',24).cone(0,165,0,1.4,19,'white',6)}],
['CN Tower',43.64257,-79.38706,0,30,k=>k.cyl(0,0,0,5,16,335,'white',6).cyl(0,335,0,20,12,10,'steel',24).cyl(0,345,0,16,20,10,'red',24).cyl(0,355,0,4,5,90,'white',8).cyl(0,447,0,6,6,7,'steel',12).cone(0,454,0,2.4,99,'white',8)],
['Christ the Redeemer',-22.95192,-43.21049,90,20,k=>k.box(0,-3,0,10,11,10,'stone').cyl(0,8,0,2.4,3.6,22,'white',10,{ghost:1}).box(0,27,0,28,3.4,3,'white').ball(0,34,0,2.2,'white').box(0,22,0,6,8,3.4,'white')],
['Colosseum',41.89021,12.49223,0,95,k=>{const n=44;for(let i=0;i<n;i++){const a=i/n*6.2832,x=88*Math.cos(a),z=70*Math.sin(a),h=i<15||i>38?30:46;k.box(x,-2,z,13,h+2,9,i%2?'#ffd79a':'#f7c67e',{r:Math.PI/2-a,win:1,cw:4});k.box(x*.74,-2,z*.74,13,18,14,'stone',{r:Math.PI/2-a})}}],
['Leaning Tower of Pisa',43.72295,10.39660,90,14,k=>{const t=new THREE.Matrix4().makeRotationZ(-.07);for(let i=0;i<8;i++){const y=i*7;k.add(new THREE.CylinderGeometry(6.6,6.6,7,18),i%2?'white':'cream',new THREE.Matrix4().setPosition(0,y+3.5,0).premultiply(t)).add(new THREE.CylinderGeometry(8.2,8.2,1,18),'white',new THREE.Matrix4().setPosition(0,y+7,0).premultiply(t));for(let j=0;j<14&&i;j++)k.add(new THREE.CylinderGeometry(.35,.35,6,5),'white',new THREE.Matrix4().setPosition(7.7*Math.cos(j*.449),y+3,7.7*Math.sin(j*.449)).premultiply(t))}}],
['Sagrada Familia',41.40363,2.17436,45,50,k=>{church(k,{l:80,w:40,h:38,one:1,tw:1,th:1,sp:1,c:'sand',rc:'#c98b55'});for(const[x,z,h]of[[-14,0,86],[-5,2,98],[5,2,98],[14,0,86],[-26,-46,80],[-26,-56,90],[26,-46,80],[26,-56,90],[-9,-50,110],[9,-50,110],[0,-50,150]])k.cyl(x,-2,z,2.4,5,h*.75,'#e8b877',10).cone(x,h*.75-2,z,2.6,h*.25,h>140?'gold':'#d98f4e',10)}],
['Brandenburg Gate',52.51627,13.37770,85,26,k=>{for(const z of[-5,5])k.col(-27,27,6,0,z,1.4,14,'sand');k.box(0,14,0,62,6,13,'sand').box(0,20,0,36,3,10,'sand');for(let i=-1;i<2;i+=.67)k.box(i*3,23,2,1,2.4,3.6,'copper',{ghost:1});k.person(0,23,-2,6,'copper')}],
['Neuschwanstein',47.55757,10.74980,280,60,k=>{const b='#4a7fc0';k.box(0,-10,0,20,40,90,'white',{win:1,cw:5}).roof(0,30,0,90,14,21,b,Math.PI/2).box(0,-10,58,30,24,26,'pink',{win:1,cw:5}).roof(0,14,58,30,10,27,b);for(const[x,z,h,r]of[[13,20,62,4],[-13,-40,44,3.4],[12,-44,46,3.4],[-14,30,40,3.4],[14,66,30,4],[-14,66,30,4]])k.cyl(x,-10,z,r,r,h+10,'white',12).cone(x,h,z,r*1.35,r*4,b,12)}],
["St. Stephen's, Vienna",48.20849,16.37313,290,36,k=>{church(k,{l:80,w:36,h:26,one:1,tw:1,th:1,sp:1,c:'stone',rc:'#e0b23a'});k.box(24,-1,-34,13,60,13,'stone',{win:1,cw:4}).cone(24,59,-34,7.4,76,'stone',8);for(const s of[-1,1])k.cyl(s*12,-1,0,3.6,4,50,'stone',8).cone(s*12,49,0,4,16,'stone',8)}],
['Atomium',50.89495,4.34155,0,40,k=>{const q=[[0,18,0],[0,92,0],[0,54,0]];for(let i=0;i<3;i++){const a=i*2.094;q.push([34*Math.cos(a),42,34*Math.sin(a)],[34*Math.cos(a+1.047),66,34*Math.sin(a+1.047)])}q.forEach(p=>k.ball(...p,9,'steel'));for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++)if(Math.hypot(q[i][0]-q[j][0],q[i][1]-q[j][1],q[i][2]-q[j][2])<45)k.beam(q[i],q[j],1.6,'white')}],
['Parthenon',37.97153,23.72666,90,38,k=>{k.box(0,-3,0,34,5,72,'white');for(const x of[-14,14])for(let i=0;i<17;i++)k.cyl(x,2,-33+i*4.1,.95,1.1,10.4,'cream',8,{ghost:1});for(const z of[-33,33])k.col(-14,14,8,2,z,1.05,10.4,'cream');k.box(0,12.4,33,32,3,4,'white').box(0,12.4,-33,32,3,4,'white').box(14,12.4,0,4,3,70,'white').box(-14,12.4,0,4,3,70,'white')}],
['Hagia Sophia',41.00858,28.98017,300,55,k=>{k.box(0,-2,0,74,28,70,'#ffb48f',{win:1,cw:7}).box(0,26,0,44,12,44,'#ffc7a6').cyl(0,38,0,17,18,6,'cream',20).dome(0,44,0,17,.75,'steel').cone(0,56,0,1,6,'gold',6).dome(0,26,24,16,.8,'steel').dome(0,26,-24,16,.8,'steel');for(const x of[-44,44])for(const z of[-42,42])k.cyl(x,-2,z,2.4,3,52,'white',10).cone(x,50,z,2.8,16,'dark',10)}],
["St. Basil's Cathedral",55.75252,37.62309,300,26,k=>{k.box(0,-1,0,36,10,36,'#ff8d76',{win:1,cw:5}).cyl(0,9,0,4,7,26,'red',8).cone(0,35,0,5,16,'white',8).ball(0,52,0,2,'gold');[['green',12],['blue',9],['gold',12],['red',9],['#ff9a2e',12],['green',9],['blue',12],['red',9]].forEach(([c,h],i)=>{const a=i*.785,x=13*Math.cos(a),z=13*Math.sin(a);k.cyl(x,9,z,3,3.2,h,i%2?'cream':'red',10).ball(x,11+h,z,4,c).cone(x,14+h,z,1.6,6,c,8)})}],
['Stonehenge',51.17888,-1.82622,50,25,k=>{for(let i=0;i<24;i++){const a=i*.2618;if(i%7!==5)k.box(15*Math.cos(a),0,15*Math.sin(a),2.2,4.2,1.2,'grey',{r:Math.PI/2-a});if(i%4&&i%7!==5&&i%7!==4)k.box(15*Math.cos(a+.13),4.2,15*Math.sin(a+.13),4.2,.9,1.3,'#b9afca',{r:Math.PI/2-a-.13})}for(let i=0;i<5;i++){const a=.6+i*.75;for(const s of[-.16,.16])k.box(7.5*Math.cos(a+s),0,7.5*Math.sin(a+s),1.8,6.6,1.2,'grey',{r:Math.PI/2-a});k.box(7.5*Math.cos(a),6.6,7.5*Math.sin(a),4.4,1,1.4,'#b9afca',{r:Math.PI/2-a})}}],
['Pyramids of Giza',29.97605,31.13078,0,150,k=>k.pyr(0,-4,0,215,140,'#ffcf6e').pyr(0,108,0,46,29.6,'#fff0c4').pyr(-325,-4,-355,230,143,'#ffc65c').pyr(243,-4,393,108,69,'#ffd98a').solid.push({b:0,t:30,r:[[-80,-80],[80,-80],[80,80],[-80,80]]})],
['Taj Mahal',27.17501,78.04215,180,55,k=>{k.box(0,-1,0,95,7,95,'white').box(0,6,0,56,26,56,'white',{win:1,cw:14}).cyl(0,32,0,10,11,12,'white',20).ball(0,51,0,13.6,'#fffdf5').cone(0,62,0,5,9,'white').cone(0,69,0,1,9,'gold',6);for(const x of[-1,1])for(const z of[-1,1])k.cyl(x*17,32,z*17,3.4,3.4,6,'white',10).dome(x*17,38,z*17,4,1.2,'white').cyl(x*45,6,z*45,2,2.8,36,'white',12).dome(x*45,42,z*45,2.8,1.4,'white');for(const s of[-1,1])k.box(0,8,s*28.2,14,20,.6,'#c9d6f5',{ghost:1})}],
['Burj Khalifa',25.19720,55.27437,0,70,k=>{for(let t=0;t<3;t++){const a=t*2.094;for(let i=0;i<7;i++){const d=42-i*5.4,h=130+i*66+t*20;k.cyl(d*Math.cos(a),0,d*Math.sin(a),9,9,h,i%2?'glass':'#b9e6ff',10)}}k.cyl(0,0,0,12,14,600,'#d8f2ff',12).cyl(0,600,0,5,9,110,'glass',10).cone(0,710,0,4,118,'white',8)}],
['Petronas Towers',3.15785,101.71165,0,75,k=>{for(const s of[-1,1]){const x=s*29;k.cyl(x,0,0,22,23,240,'#c7e4f5',16).cyl(x,240,0,18,21,60,'#e3f3ff',16).cyl(x,300,0,13,17,50,'#c7e4f5',16).cyl(x,350,0,7,12,34,'#e3f3ff',16).cone(x,384,0,5,68,'steel',10);for(let i=1;i<9;i++)k.cyl(x,i*28,0,23.6,23.6,2,'steel',16,{ghost:1})}k.box(0,170,0,40,7,6,'white')}],
['Marina Bay Sands',1.28335,103.86070,115,90,k=>{for(const x of[-105,0,105])k.box(x,0,0,62,190,26,'#e9f4ff',{win:2,cw:5});k.box(12,192,0,340,8,38,'cream').box(0,200,0,150,2,14,'#26c3f2',{ghost:1});for(let i=0;i<12;i++)k.cone(-130+i*26,200,14,5,12,'#3fbf4f',7)}],
['Taipei 101',25.03398,121.56453,90,45,k=>{k.box(0,0,0,62,60,62,'#7fd6b8',{win:2,cw:5});for(let i=0;i<8;i++)k.add(new THREE.CylinderGeometry(39,31,40,4).toNonIndexed().rotateY(Math.PI/4),i%2?'#5cc9a7':'#7fe0c2',new THREE.Matrix4().setPosition(0,80+i*41,0));k.solid.push({b:0,t:405,r:[[-25,-25],[25,-25],[25,25],[-25,25]]});k.box(0,404,0,24,40,24,'#5cc9a7',{win:2}).cone(0,444,0,5,64,'steel')}],
['Tokyo Tower',35.65858,139.74543,0,45,k=>{const w=y=>40*Math.exp(-y/90)+1.6;for(let i=0;i<14;i++){const a=i*18,b=a+18,A=w(a),B=w(b),c=i%4===3?'white':'#ff5a2e';for(const x of[-1,1])for(const z of[-1,1])k.beam([x*A,a,z*A],[x*B,b,z*B],2.2,c,4).beam([x*A,a,z*A],[-x*B,b,z*B],.7,c,3).beam([x*A,a,z*A],[x*B,b,-z*B],.7,c,3)}k.box(0,140,0,26,12,26,'white',{win:2}).box(0,248,0,10,8,10,'white').cone(0,254,0,2,78,'#ff5a2e',6)}],
['Oriental Pearl Tower',31.23970,121.49980,0,40,k=>{const m='#ff6fae';for(let i=0;i<3;i++){const a=i*2.094;k.cyl(9*Math.cos(a),0,9*Math.sin(a),4,4.5,270,'white',10).beam([34*Math.cos(a+1),0,34*Math.sin(a+1)],[6*Math.cos(a+1),92,6*Math.sin(a+1)],3.4,'white')}k.ball(0,93,0,25,m).ball(0,263,0,22.5,m).cyl(0,270,0,3.4,4,80,'white').ball(0,342,0,8,m).cone(0,348,0,2.4,120,'white',8)}],
['Sydney Opera House',-33.85678,151.21530,0,80,k=>{k.box(0,-4,0,118,12,175,'#ffcfa6');const sh=(x,z,s,d)=>{for(const m of[-1,1]){const g=new THREE.SphereGeometry(s,10,8,m>0?0:Math.PI,Math.PI/2*1.02,0,Math.PI/2);k.add(g,'white',new THREE.Matrix4().makeScale(.62,1.55,1).setPosition(x,8,z-d*s*.2));const g2=new THREE.SphereGeometry(s,10,8,m>0?Math.PI*1.5:Math.PI/2,Math.PI/2*1.02,0,Math.PI/2);k.add(g2,'#fff4dc',new THREE.Matrix4().makeScale(.62,.75,.5).setPosition(x,8,z-d*s*.2))}};
  for(const[x,q]of[[-27,1],[27,.86]])for(const[z,s,d]of[[56,24,1],[28,29,1],[0,26,1],[-34,20,-1]])sh(x,z*q,s*q,d);sh(-44,-68,11,1)}],
['Chichen Itza',20.68285,-88.56866,17,35,k=>{for(let i=0;i<9;i++)k.box(0,i*2.6,0,55-i*4.6,2.6,55-i*4.6,i%2?'sand':'stone');k.box(0,23.4,0,13,6.4,13,'cream');for(const[x,z,r]of[[0,1,0],[0,-1,0],[1,0,1],[-1,0,1]])k.beam([x*28,0,z*28],[x*8,24,z*8],3,'cream',4)}],
['Moai of Ahu Tongariki',-27.1258,-109.2769,300,50,k=>{k.box(0,-1,0,95,3,10,'dark');for(let i=0;i<15;i++){const h=5+(i*7%5),x=-42+i*6;k.box(x,2,0,3.2,h,2.6,'#8f83a6',{ghost:1}).box(x,2+h,.3,2.8,3.4,3,'#a094b8',{ghost:1}).box(x,3+h,2,.8,1.8,.8,'#a094b8',{ghost:1})}}],
]
// how high the middle of the deck is above the water, in metres
const CLEAR={'Chain Bridge':13,'Elisabeth Bridge':15,'Liberty Bridge':14,'Margaret Bridge':14,'Margaret Bridge, Pest side':14,'Tower Bridge':10,'Brooklyn Bridge':42,'Golden Gate Bridge':70}
export const markInfo=MARKS.map(m=>{if(!Array.isArray(m[1]))return{name:m[0],lat:m[1],lon:m[2],face:m[3],clear:m[4],make:m[5],L:0}
  const[a,b]=[m[1],m[2]],la=(a[0]+b[0])/2,c=Math.cos(la*Math.PI/180),N=(b[0]-a[0])*111195,E=(b[1]-a[1])*111195*c
  return{name:m[0],lat:la,lon:(a[1]+b[1])/2,face:Math.atan2(E,N)*180/Math.PI,clear:m[4],make:m[5],L:Math.hypot(N,E),ends:[a,b],clearance:CLEAR[m[0]]||0}})
export function buildMark(m){const k=new Kit();m.make(k,m.L,m);const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(k.p,3));g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(k.n),4,true));g.setAttribute('col',new THREE.BufferAttribute(Uint8Array.from(k.c),4,true));g.setAttribute('aux',new THREE.Float32BufferAttribute(k.a,3));g.setIndex(k.i);g.computeBoundingSphere();return{geo:g,solid:k.solid,dk:k.dk}}
