import * as THREE from 'three'
// A simple man: T-shirt, jeans, sneakers. Everything moves by code, no model files.
export function makeHero(U){
  const V=`varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
  const mat=c=>new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(c)},uSun:U.uSun,uUp:U.uUp,uAmb:U.uAmb,uKey:U.uKey},side:THREE.DoubleSide,vertexShader:V,
    fragmentShader:`uniform vec3 c,uSun,uUp,uAmb,uKey;varying vec3 n;void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float d=dot(N,uSun);vec3 l=max(uAmb,vec3(.50,.52,.62))+.04+uKey*(.2*smoothstep(-.05,.08,d)+.12*smoothstep(.5,.6,d));gl_FragColor=vec4(c*l+vec3(.04,.06,.1)*max(0.,dot(N,uUp)),1.);}`})
  const ink=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*.014,1.);}`,fragmentShader:`void main(){gl_FragColor=vec4(.13,.12,.3,1.);}`})
  const M={suit:mat('#ff6a4d'),dark:mat('#3a6fc4'),belt:mat('#6b4632'),skin:mat('#ffc79a'),hair:mat('#5b3420'),boot:mat('#ffffff'),sole:mat('#ffc928'),white:mat('#ffffff'),eye:mat('#2a2348')}
  const root=new THREE.Group(),body=new THREE.Group();root.add(body)
  const mesh=(g,m,par,x=0,y=0,z=0,line=1)=>{const o=new THREE.Mesh(g,M[m]);o.position.set(x,y,z);par.add(o);if(line){const k=new THREE.Mesh(g,ink);o.add(k)}return o}
  const cap=(r,l)=>new THREE.CapsuleGeometry(r,l,5,12),joint=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g}
  const hips=joint(body,0,.92,0),chest=joint(hips,0,.1,0)
  mesh(cap(.145,.06).rotateZ(Math.PI/2),'dark',hips);const t=mesh(cap(.175,.26),'suit',chest,0,.2,0);t.scale.set(1.12,1,.8)
  mesh(new THREE.TorusGeometry(.158,.018,8,20).rotateX(Math.PI/2),'belt',hips,0,.075,0,0).scale.z=.85
  const neck=joint(chest,0,.46,0);mesh(cap(.055,.05),'skin',neck,0,.02,0,0)
  const head=joint(neck,0,.17,0);mesh(new THREE.SphereGeometry(.155,18,14),'skin',head).scale.set(.95,1.08,.97)
  const hair=mesh(new THREE.SphereGeometry(.17,20,14,0,7,0,1.62),'hair',head,0,.028,-.02);hair.rotation.x=-.5;hair.scale.set(.97,1.06,1)
  for(const[x,y,z,a]of[[.06,.15,.1,1.5],[-.03,.165,.095,1.35],[-.09,.135,.085,1.1]])mesh(new THREE.SphereGeometry(.05,10,8),'hair',head,x,y,z,0).scale.set(a,.75,.9)
  for(const s of[-1,1])mesh(new THREE.BoxGeometry(.05,.012,.012),'hair',head,s*.055,.07,.145,0).rotation.z=-s*.12
  for(const s of[-1,1]){mesh(new THREE.SphereGeometry(.027,8,8),'white',head,s*.055,.015,.135,0).scale.set(1,1.35,.5);mesh(new THREE.SphereGeometry(.014,8,8),'eye',head,s*.053,.012,.149,0).scale.set(1,1.5,.5);mesh(new THREE.SphereGeometry(.03,8,8),'skin',head,s*.15,-.005,0,0)}
  mesh(new THREE.TorusGeometry(.036,.008,5,10,Math.PI).rotateZ(Math.PI),'eye',head,0,-.05,.142,0);mesh(new THREE.SphereGeometry(.02,8,8),'skin',head,0,-.02,.155,0)
  const arm=[],leg=[]
  for(const s of[-1,1]){const a=joint(chest,s*.225,.36,0);mesh(cap(.064,.1),'suit',a,0,-.08,0);mesh(cap(.046,.16),'skin',a,0,-.17,0);const e=joint(a,0,-.28,0);mesh(cap(.042,.17),'skin',e,0,-.11,0);mesh(new THREE.SphereGeometry(.053,10,8),'skin',e,0,-.25,0);arm.push([a,e,s])
    const l=joint(hips,s*.09,-.03,0);mesh(cap(.075,.28),'dark',l,0,-.19,0);const k=joint(l,0,-.42,0);mesh(cap(.062,.24),'dark',k,0,-.16,0);const f=mesh(cap(.056,.11).rotateX(Math.PI/2),'boot',k,0,-.395,.055);f.scale.y=.85;mesh(new THREE.BoxGeometry(.1,.026,.22),'sole',k,0,-.44,.055,0);leg.push([l,k,s])}
  const st={prone:0,run:0,phase:0,bank:0,air:0,crouch:0,wave:0,side:0}
  const L=(a,b,k)=>a+(b-a)*k
  return{root,update(dt,o){ // o: speed, air, stand (feet down: landing or falling), climb (angle of the movement, up is positive), bank, boost
    const k=1-Math.exp(-dt*7),fly=o.air&&!o.stand?Math.min(1,Math.max(0,(o.speed-2.5)/11)):0
    st.prone=L(st.prone,fly,o.stand?1-Math.exp(-dt*9):k);st.climb=L(st.climb||0,o.climb||0,k);st.air=L(st.air,o.air?1:0,k);st.run=L(st.run,o.air?0:Math.min(1,o.speed/12),k);st.bank=L(st.bank,o.bank,k*.7);st.crouch=L(st.crouch,o.land||0,k*1.6)
    const mv=o.air?0:Math.min(1,o.speed/2.5);st.phase+=dt*(o.air?0:4+o.speed*.75)*(mv>.05?1:0);st.wave+=dt*(4+Math.min(18,o.speed*.12))
    const w=Math.sin(st.phase),am=mv*(.45+.55*st.run),hov=st.air*(1-st.prone),b=Math.sin(st.wave*.5)
    // the body points where it moves: level flight lies flat, climbing raises the head, descending puts the head down
    const tilt=st.prone*Math.min(2.45,Math.max(.08,1.48-st.climb*.95)),lean=tilt+(1-st.air)*st.run*.22;body.rotation.set(lean,0,0)
    const pv=.92*Math.min(1,st.prone*1.4);body.position.z=-pv*Math.sin(tilt);body.position.y=pv*(1-Math.cos(tilt))+(1-st.air)*(Math.abs(w)*.06*mv-st.crouch*.35)+hov*b*.05;root.userData.bank=st.bank
    head.rotation.set(-st.prone*(.42+.30*Math.min(1.3,tilt/1.48))-(1-st.air)*st.run*.15,-st.bank*.3,0);chest.rotation.set(-st.prone*.06+st.crouch*.5,(1-st.prone)*w*.12*am,0)
    leg.forEach(([l,n,s])=>{const g=w*s,walk=-g*.85*am,kn=Math.max(0,Math.sin(st.phase*1+(s>0?1.9:1.9+Math.PI)))*1.3*am
      l.rotation.set(L(walk-st.crouch*1.1,L(s>0?-.42:.1,.14+Math.sin(st.wave*.5+s*1.4)*.09,st.prone),st.air),0,s*(.03+.04*hov));n.rotation.x=L(kn+st.crouch*1.6,L(s>0?.85:.25,.22+Math.sin(st.wave*.5+s*1.4+.8)*.12,st.prone),st.air)})
    arm.forEach(([a,e,s])=>{const g=-w*s;st.sweep=L(st.sweep||0,o.boost?1:0,k*.5)
      a.rotation.set(L(-g*.95*am-st.crouch*.5,L(-.15,L(.12,.5,st.sweep),st.prone)+b*.03,st.air),0,L(s*.12+s*st.crouch*.5,s*L(.6+b*.07,L(1.32,.42,st.sweep)+b*.05,st.prone),st.air));e.rotation.x=L(-.25-1.15*st.run*mv,L(-.45,-.14,st.prone),st.air)})}}}
