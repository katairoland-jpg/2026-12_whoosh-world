import * as THREE from 'three'
// An explorer with a helmet and a two-fan backpack. Everything moves by code, no model files.
export function makeHero(U){
  const V=`varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
  const mat=c=>new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},uSun:U.uSun,uUp:U.uUp},side:THREE.DoubleSide,vertexShader:V,
    fragmentShader:`uniform vec3 c,uSun,uUp;varying vec3 n;void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float d=dot(N,uSun);float l=.74+.2*smoothstep(-.05,.08,d)+.12*smoothstep(.5,.6,d);gl_FragColor=vec4(c*l+vec3(.04,.06,.1)*max(0.,dot(N,uUp)),1.);}`})
  const ink=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*.014,1.);}`,fragmentShader:`void main(){gl_FragColor=vec4(.13,.12,.3,1.);}`})
  const M={suit:mat('#ff8a2b'),dark:mat('#2f6fd6'),pack:mat('#5b5f8f'),shell:mat('#f4f1ff'),glass:mat('#5fd4ff'),skin:mat('#ffc79a'),hair:mat('#5b3420'),boot:mat('#ffc928'),red:mat('#ff5d47'),white:mat('#ffffff'),eye:mat('#2a2348')}
  const root=new THREE.Group(),body=new THREE.Group();root.add(body)
  const mesh=(g,m,par,x=0,y=0,z=0,line=1)=>{const o=new THREE.Mesh(g,M[m]);o.position.set(x,y,z);par.add(o);if(line){const k=new THREE.Mesh(g,ink);o.add(k)}return o}
  const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12),joint=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g}
  const hips=joint(body,0,.92,0),chest=joint(hips,0,.1,0)
  mesh(cap(.145,.06).rotateZ(Math.PI/2),'dark',hips);const t=mesh(cap(.175,.26),'suit',chest,0,.2,0);t.scale.set(1.12,1,.8)
  mesh(new THREE.TorusGeometry(.16,.025,8,20).rotateX(Math.PI/2),'boot',hips,0,.09,0,0)
  mesh(new THREE.BoxGeometry(.018,.34,.012),'white',chest,0,.2,.143,0)
  const neck=joint(chest,0,.46,0);mesh(cap(.055,.05),'skin',neck,0,.02,0,0)
  const head=joint(neck,0,.17,0);mesh(new THREE.SphereGeometry(.155,18,14),'skin',head).scale.set(.95,1.08,.97)
  const cap2=mesh(new THREE.SphereGeometry(.182,20,14,0,7,0,1.6),'shell',head,0,.03,-.012);cap2.rotation.x=-.3
  mesh(new THREE.TorusGeometry(.176,.014,6,24).rotateX(Math.PI/2),'red',head,0,.032,-.014,0).rotation.x=-.3
  mesh(new THREE.TorusGeometry(.17,.018,6,20,Math.PI).rotateZ(Math.PI),'pack',head,0,.03,-.01,0) // chin strap
  mesh(new THREE.SphereGeometry(.05,10,8),'hair',head,.03,.085,.128,0).scale.set(1.7,.6,.6)
  for(const s of[-1,1]){const g=mesh(new THREE.CylinderGeometry(.05,.05,.03,14).rotateX(Math.PI/2),'pack',head,s*.056,.135,.118,0);g.rotation.x=-.5;const l=mesh(new THREE.CylinderGeometry(.038,.038,.034,14).rotateX(Math.PI/2),'glass',head,s*.056,.137,.122,0);l.rotation.x=-.5}
  for(const s of[-1,1]){mesh(new THREE.SphereGeometry(.027,8,8),'white',head,s*.055,.015,.135,0).scale.set(1,1.35,.5);mesh(new THREE.SphereGeometry(.014,8,8),'eye',head,s*.053,.012,.149,0).scale.set(1,1.5,.5);mesh(new THREE.SphereGeometry(.03,8,8),'skin',head,s*.15,-.005,0,0)}
  mesh(new THREE.TorusGeometry(.036,.008,5,10,Math.PI).rotateZ(Math.PI),'eye',head,0,-.05,.142,0);mesh(new THREE.SphereGeometry(.02,8,8),'skin',head,0,-.02,.155,0)
  const arm=[],leg=[]
  for(const s of[-1,1]){const a=joint(chest,s*.225,.36,0);mesh(cap(.056,.2),'suit',a,0,-.13,0);const e=joint(a,0,-.28,0);mesh(cap(.05,.18),'suit',e,0,-.11,0);mesh(new THREE.SphereGeometry(.062,10,8),'boot',e,0,-.26,0);arm.push([a,e,s])
    const l=joint(hips,s*.09,-.03,0);mesh(cap(.075,.28),'dark',l,0,-.19,0);const k=joint(l,0,-.42,0);mesh(cap(.062,.26),'boot',k,0,-.17,0);const f=mesh(cap(.055,.1).rotateX(Math.PI/2),'boot',k,0,-.4,.055);f.scale.y=.8;leg.push([l,k,s])}
  // backpack with two fans, like a small drone, and a hockey stick strapped to it
  const pack=joint(chest,0,.24,-.2);mesh(new THREE.BoxGeometry(.26,.34,.13),'pack',pack);mesh(new THREE.BoxGeometry(.2,.09,.02),'red',pack,0,.06,-.07,0)
  for(const s of[-1,1])mesh(new THREE.TorusGeometry(.15,.02,6,14,Math.PI),'pack',chest,s*.11,.2,-.02,0).rotation.set(0,Math.PI/2,-Math.PI/2)
  const fans=[-1,1].map(s=>{const f=joint(pack,s*.37,.14,-.02);mesh(new THREE.BoxGeometry(.2,.035,.05),'pack',f,-s*.17,-.02,0,0);mesh(new THREE.TorusGeometry(.17,.026,8,22).rotateX(Math.PI/2),'boot',f);const b=joint(f,0,0,0);for(const k of[0,1])mesh(new THREE.BoxGeometry(.31,.008,.045),'shell',b,0,0,0,0).rotation.y=k*Math.PI/2;mesh(new THREE.SphereGeometry(.03,8,6),'red',b,0,.01,0,0);return[f,b,s]})
  const stick=joint(pack,.02,.05,-.1);stick.rotation.z=.5;mesh(new THREE.BoxGeometry(.028,1.05,.02),'hair',stick,0,.02,0);const bl=mesh(new THREE.BoxGeometry(.27,.07,.02),'eye',stick,.12,-.5,0,0);bl.rotation.z=.28;mesh(new THREE.BoxGeometry(.034,.2,.026),'white',stick,0,.46,0,0)
  const st={prone:0,run:0,phase:0,bank:0,air:0,crouch:0,wave:0,side:0}
  const L=(a,b,k)=>a+(b-a)*k
  return{root,update(dt,o){ // o: speed, air, moving, climb, bank, boost
    const k=1-Math.exp(-dt*7),fly=o.air?Math.min(1,Math.max(0,(o.speed-3)/16)):0
    st.prone=L(st.prone,fly,k);st.air=L(st.air,o.air?1:0,k);st.run=L(st.run,o.air?0:Math.min(1,o.speed/12),k);st.bank=L(st.bank,o.bank,k*.7);st.crouch=L(st.crouch,o.land||0,k*1.6)
    const mv=o.air?0:Math.min(1,o.speed/2.5);st.phase+=dt*(o.air?0:4+o.speed*.75)*(mv>.05?1:0);st.wave+=dt*(4+Math.min(18,o.speed*.12))
    const sd=(st.side=L(st.side,o.air?o.side||0:0,k),st.side),w=Math.sin(st.phase),am=mv*(.45+.55*st.run),hov=st.air*(1-st.prone),b=Math.sin(st.wave*.5)
    const tilt=st.prone*(o.boost?1.02:.74)*(o.back?-.35:1);body.rotation.set(tilt+(1-st.air)*st.run*.22,0,-sd*.45);body.position.y=st.prone*-.04+(1-st.air)*(Math.abs(w)*.06*mv-st.crouch*.35)+hov*b*.05;root.userData.bank=st.bank
    head.rotation.set(-tilt*.72-(1-st.air)*st.run*.15,-st.bank*.3,0);chest.rotation.set(-st.prone*.06+st.crouch*.5,(1-st.prone)*w*.12*am,0)
    leg.forEach(([l,n,s])=>{const g=w*s,walk=-g*.85*am,kn=Math.max(0,Math.sin(st.phase*1+(s>0?1.9:1.9+Math.PI)))*1.3*am
      l.rotation.set(L(walk-st.crouch*1.1,L(s>0?-.42:.1,(s>0?-.34:.2)+Math.sin(st.wave*.5+s)*.05,st.prone),st.air),0,s*(.03+.04*hov));n.rotation.x=L(kn+st.crouch*1.6,L(s>0?.85:.25,s>0?.95:.45,st.prone),st.air)})
    arm.forEach(([a,e,s])=>{const g=-w*s // hands on the pack's little handles, elbows out
      a.rotation.set(L(-g*.95*am-st.crouch*.5,L(-.35,-.28,st.prone)+b*.04,st.air),0,L(s*.12+s*st.crouch*.5,s*(.5+.12*st.prone+b*.05),st.air));e.rotation.x=L(-.25-1.15*st.run*mv,-1.15+.35*st.prone,st.air)})
    const spin=o.air?1:.12;for(const[f,b2,s]of fans){b2.rotation.y+=dt*s*(8+spin*46);f.rotation.set(-tilt*.55,0,-sd*.25);f.position.y=.14+(o.air?Math.sin(st.wave*3+s)*.004:0)}}}}
