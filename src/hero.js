import * as THREE from 'three'
// The hero: an original shaggy puli, the Hungarian sheepdog with the rope coat. It swims through the air and steers with its tail.
export function makeHero(U){
  const uw={wind:{value:new THREE.Vector3()},t:{value:0}}
  const FR=`uniform vec3 c,uSun,uUp;varying vec3 n;varying float k;void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float d=dot(N,uSun);float l=.72+.24*smoothstep(-.05,.1,d)+.16*smoothstep(.45,.6,d);gl_FragColor=vec4(c*l*k+vec3(.05,.07,.12)*max(0.,dot(N,uUp)),1.);}`
  const mat=c=>new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},uSun:U.uSun,uUp:U.uUp},side:THREE.DoubleSide,vertexShader:`varying vec3 n;varying float k;void main(){k=1.;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:FR})
  const rope=c=>new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},uSun:U.uSun,uUp:U.uUp,...uw},side:THREE.DoubleSide,
    vertexShader:`attribute vec2 tip;uniform vec3 wind;uniform float t;varying vec3 n;varying float k;void main(){float q=tip.x*tip.x;vec3 p=position+wind*q+vec3(sin(t*5.+tip.y*40.),sin(t*4.+tip.y*23.)*.4,cos(t*5.6+tip.y*31.))*.022*tip.x*(1.+length(wind)*3.);k=.80+.34*fract(tip.y*7.3)+.10*tip.x;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:FR})
  const M={skin:mat('#d9964a'),nose:mat('#1d1830'),white:mat('#ffffff'),eye:mat('#5a3517'),pink:mat('#ff7f9f'),paw:mat('#5d4136')},coat=rope('#f0b45c'),light=rope('#ffdc9a'),dark=rope('#6b4a3c')
  const root=new THREE.Group(),body=new THREE.Group();root.add(body)
  const joint=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g},mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,M[m]||m);o.position.set(x,y,z);p.add(o);return o}
  let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
  // a coat of ropes hanging from an ellipsoid
  function ropes(par,m,n,rx,ry,rz,len,w,y0=-.75,skip=()=>false){const P=[],N=[],T=[],I=[],S=3,K=5
    for(let i=0;i<n;i++){const y=1-(i+.5)/n*(1-y0),r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996+rnd()*.3,x=Math.cos(a)*r,z=Math.sin(a)*r;if(skip(x,y,z))continue
      const ph=rnd(),L=len*(.75+.5*rnd()),px=x*rx,py=y*ry,pz=z*rz,ox=x*.42+(rnd()-.5)*.12,oz=z*.42+(rnd()-.5)*.12,o=P.length/3
      for(let s=0;s<=S;s++){const q=s/S,cx=px+ox*L*(1-(1-q)**2)*1.1,cy=py+(.06*(1-q)*q*4-q)*L*.92+.02,cz=pz+oz*L*(1-(1-q)**2)*1.1,R=w*(q>.99?.55:1.05-.2*q);for(let e=0;e<K;e++){const b=e/K*6.2832,u=Math.cos(b),v=Math.sin(b);P.push(cx+u*R,cy,cz+v*R);N.push(u*.75+x*.45,.12,v*.75+z*.45);T.push(q,ph)}}
      for(let s=0;s<S;s++)for(let e=0;e<K;e++){const A=o+s*K+e,B=o+s*K+(e+1)%K;I.push(A,A+K,B,B,A+K,B+K)}const e=o+S*K;I.push(e,e+2,e+1,e,e+3,e+2,e,e+4,e+3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('tip',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);const o=new THREE.Mesh(g,m);o.frustumCulled=false;par.add(o);return o}
  const S=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b)
  const hips=joint(body,0,.52,0),chest=joint(hips,0,.36,0)
  mesh(S(1),'skin',chest,0,.02,0).scale.set(.27,.37,.25);ropes(chest,coat,104,.26,.36,.24,.22,.036);ropes(chest,light,34,.26,.35,.24,.21,.032,-.3)
  const neck=joint(chest,0,.36,.03),head=joint(neck,0,.2,.05)
  mesh(S(.21),'skin',head).scale.set(1.05,1,1)
  const muz=mesh(S(.105),'paw',head,0,-.06,.2);muz.scale.set(1.1,.8,1.05);mesh(S(.045,12,10),'nose',head,0,-.02,.3).scale.set(1.35,.95,.9)
  const jaw=joint(head,0,-.12,.2);mesh(S(.07),'paw',jaw,0,-.01,.02).scale.set(1.05,.5,1.1);const tongue=joint(jaw,.015,0,.07);mesh(new THREE.CapsuleGeometry(.032,.09,4,10).rotateX(1.2),'pink',tongue,0,-.01,.045).scale.set(1.15,.5,1)
  for(const s of[-1,1]){mesh(S(.05,12,10),'white',head,s*.085,.055,.165);mesh(S(.03,12,10),'eye',head,s*.08,.052,.2);mesh(S(.017,10,8),'nose',head,s*.079,.052,.222);mesh(S(.008,6,6),'white',head,s*.072,.064,.235)}
  ropes(head,coat,72,.22,.21,.21,.17,.03,-.35,(x,y,z)=>z>.42&&y<.72&&Math.abs(x)<.72);ropes(head,light,14,.13,.2,.17,.12,.028,.7,(x,y,z)=>z<-.1) // fringe stops above the eyes
  const ears=[-1,1].map(s=>{const e=joint(head,s*.2,.13,-.02);ropes(e,dark,18,.06,.05,.08,.34,.036,-.6);return[e,s]})
  const tail=joint(hips,0,.16,-.22),tj=joint(tail,0,0,0);for(let i=0;i<5;i++){const a=i/4*2.6;const q=joint(tj,0,.05+.15*Math.sin(a),-.05-.13*(1-Math.cos(a*.8)));ropes(q,i%2?coat:light,13,.055,.055,.055,.22,.03,-.7)}
  const limb=(p,x,y,z,l,r)=>{const a=joint(p,x,y,z);mesh(new THREE.CapsuleGeometry(r,l,5,10),'skin',a,0,-l/2,0);ropes(a,coat,20,r*1.35,l*.55,r*1.35,.1,.03,-.8).position.y=-l*.42;const f=mesh(S(r*1.25,12,9),'paw',a,0,-l-r*.55,r*.35);f.scale.set(1.1,.75,1.35);return a}
  const arm=[-1,1].map(s=>[limb(chest,s*.22,.2,.06,.27,.062),s]),leg=[-1,1].map(s=>[limb(hips,s*.135,.0,0,.33,.082),s])
  const st={fly:0,run:0,ph:0,bank:0,air:0,crouch:0,w:0,side:0,spin:0},L=(a,b,k)=>a+(b-a)*k
  return{root,update(dt,o){const k=1-Math.exp(-dt*7),fl=o.air?Math.min(1,Math.max(0,(o.speed-3)/16)):0
    st.fly=L(st.fly,fl,k);st.air=L(st.air,o.air?1:0,k);st.run=L(st.run,o.air?0:Math.min(1,o.speed/12),k);st.crouch=L(st.crouch,o.land||0,k*1.6);st.side=L(st.side,o.air?o.side||0:0,k)
    const mv=o.air?0:Math.min(1,o.speed/2.5);st.ph+=dt*(o.air?0:5+o.speed*.9)*(mv>.05?1:0);st.w+=dt*(o.boost?17:4.5+5*st.fly);const w=Math.sin(st.ph),b=Math.sin(st.w),hov=st.air*(1-st.fly),am=mv*(.55+.5*st.run)
    const tilt=st.fly*(o.boost?1.25:.98)*(o.back?-.3:1)+(1-st.air)*(.06+st.run*.35)
    body.rotation.set(tilt,0,-st.side*.5+(1-st.air)*w*.07*mv);body.position.y=(1-st.air)*(Math.abs(w)*.07*mv-st.crouch*.18)+hov*b*.05-st.fly*.05
    chest.rotation.set(-st.fly*.12+st.crouch*.35,(1-st.air)*w*.12*am,0);head.rotation.set(-tilt*.82+Math.sin(st.w*.5)*.03,st.side*.4,Math.sin(st.w*.31)*.08*(1-st.fly));neck.position.z=.03+st.fly*.04
    // legs: walk on the ground, paddle in the air
    leg.forEach(([l,s])=>{l.rotation.set(L(-w*s*.95*am-st.crouch*.9,L(.12+b*s*.12,.55+Math.sin(st.w*1.1+s*1.5)*.42,st.fly),st.air),0,s*(.06+.1*st.fly))})
    arm.forEach(([a,s])=>{const p=st.w*1.1+(s>0?0:Math.PI);a.rotation.set(L(w*s*.9*am-.25-st.crouch*.6,L(-.7+b*s*.18,-1.9+Math.sin(p)*.75,st.fly),st.air),0,s*L(.18,L(.45,.3+Math.cos(p)*.22,st.fly),st.air))})
    st.spin+=dt*(o.air?9+st.fly*16+(o.boost?14:0):3+mv*6);if(st.air>.4){tail.rotation.set(-.5*st.fly,0,st.spin)}else tail.rotation.set(0,0,Math.sin(st.spin*2.2)*.55)
    const f=Math.min(1,o.speed/60);ears.forEach(([e,s])=>e.rotation.set(-.6*f*st.air,0,s*(.25+.5*f*st.air+Math.sin(st.w*2.4)*.14*(f+hov*.4))))
    jaw.rotation.x=.18+.3*f+.05*b;tongue.rotation.set(-.5*f*st.air,.5*f*Math.sin(st.w*1.7),0)
    // the wind on the coat, turned into the body's own axes
    const q=Math.min(.34,o.speed*.007)*(o.air?1:.5),wz=-q*(o.back?-1:1),c=Math.cos(tilt),s2=Math.sin(tilt);uw.wind.value.set(-st.side*q,wz*s2-(st.fly*.0),wz*c);uw.t.value+=dt*(1+f*2)}}}
