// The cartoon look: clearly drawn. Roofs in one clean colour, windows as a light rhythm, two steps of light, calm water, little clutter.
// So a missing bench or a wrong window reads as style and not as a mistake, and it is less work for the phone. Chosen by Roland on 2026-12-30.
// ?look=old shows the cartoon look from before, to compare. The realistic look never comes here: each piece below is asked only for the cartoon part (uReal below 1).
export const LOOK=new URLSearchParams(location.search).get('look')==='old'?0:2
const on=s=>LOOK?s:''
// light in two clear steps. The shade is a little blue, so it reads as painted shade and not as dirt
const TWO=`vec3 two(vec3 n){float s=smoothstep(.06,.12,dot(n,uSun));return uAmb*mix(vec3(.95,.97,1.07),vec3(1.),s)+uKey*mix(.05,.36,s);}`
export const LKS={cart:LOOK?'cartL':'cart',
  // clutter that is still made (benches, lamps, bins), how far small things are drawn, the shore in the water
  small:LOOK?.4:1,mirror:!LOOK,
  ground:on(`${TWO}
  vec3 cartL(vec3 c){vec3 n=normalize(vN);float w=1.-smoothstep(.08,.2,distance(c,vec3(.11,.706,.96))),up=dot(n,uUp),land=1.-w;vec2 p=uO+vUv*uM;float px=max(fwidth(p.x),fwidth(p.y));
    if(uSea.x+uSea.z>.01){float wd=smoothstep(.10,.20,c.g-max(c.r,c.b))*smoothstep(.74,.63,c.g)*smoothstep(1700.,1000.,vH);c=mix(c,vec3(.88,.50,.16),uSea.x*wd*.75);c=mix(c,mix(vec3(.62,.55,.45),vec3(.76,.82,.87),uCov),uSea.z*wd*.6);}
    // rock in two tones, snow with a clear edge
    float k=bare(c,land,up);if(k>.01)c=mix(c,mix(vec3(.63,.60,.62),vec3(.79,.76,.73),smoothstep(.62,.68,up)),smoothstep(.35,.65,k));
    c=mix(c,vec3(.97,.985,1.),smoothstep(.45,.55,smoothstep(uSnow-180.,uSnow+320.,vH+up*350.-300.)*smoothstep(.45,.75,up))*land);
    c=mix(c,min(c*1.04+.02,vec3(1.)),land);
    if(w>.01){c=mix(c,seaT(c,px),w);c=mix(c,vec3(.10,.64,.90),w*.6);
      // calm water: a few flat light patches near you, plain colour from higher up
      float f=(1.-smoothstep(.10,.40,px))*w;if(f>.01){vec2 q=vec2(p.x*.125,p.y*.1875)+vec2(uT*.05,sin(uT*.3)*.1);float s=N(q,32.)*.72+N(q*2.+9.,64.)*.28,e=fwidth(s)+.006;c=mix(c,vec3(.36,.80,.97),smoothstep(.735-e,.735+e,s)*f*.75);}}
    c*=1.-.12*uWet*land;c=mix(c,vec3(.93,.965,1.),uCov*land*smoothstep(.55,.8,up)*.9);
    c*=mix(two(n),uAmb+uKey*.3,w*.8);
    if(w>.01&&uMrK>.01){vec3 v=normalize(-vP);vec4 m=mirr(vec2(sin(p.y*.6+uT)*.0025,0.));c=mix(c,m.rgb*vec3(.86,.95,1.)+vec3(0.,.02,.04),m.a*(.16+.5*pow(1.-max(dot(v,uUp),0.),3.))*w);}
    if(w>.01&&uHzG.a>.01){float vu=max(dot(normalize(-vP),uUp),0.);c=mix(c,hz(hzS())*.96,w*uHzG.a*(.03+.76*pow(1.-vu,5.)));}
    if(uCv.x>.01&&vD<40000.)c*=mix(mix(1.,csh(vP),.7),1.,smoothstep(20000.,40000.,vD));
    return fog(c,vD);}
  `),
  // houses. t is the kind of surface, see buildMat. Landmarks (home 0) and churches (t below -.5) never come here, they keep every detail
  house:on(`${TWO}
  vec3 houseL(vec3 n,float t,float B){vec3 c=vC,V=normalize(vP);float l=dot(c,vec3(.3,.59,.11)),em=0.,sh=1.;vec3 ec=vec3(1.,.83,.47);
    float roof=step(.05,t)*step(t,.15),wall=step(.5,t),red=smoothstep(.10,.25,c.r-c.b)*(1.-wall);bool tall=t>38.;
    // clear colours: roofs of one kind get nearly one colour, red tiles or warm grey. Walls keep their own hue
    float cap=step(.35,dot(n,uUp))*(1.-wall)*smoothstep(1.,3.,vA.y)*step(t,.15);roof=max(roof,cap);
    if(!tall){c=max(mix(vec3(l),c,1.12),0.);c=mix(c,mix(mix(vec3(l),vec3(.72,.68,.64),.6),vec3(.88,.38,.25),red),roof*(red*.45+.30));c=min(c*1.03+.02,vec3(1.));}
    if(wall>.5){float T=t>1000.?t-1000.:t,fl=max(1.,floor(T/(tall?3.7:3.4)+.3));vec2 q=vec2(vA.x,vA.y/T*fl),fw=max(fwidth(q),vec2(1e-4)),f=fract(q),id=floor(q);W=fw;float m=max(fw.x,fw.y),ok=step(0.,q.y)*step(q.y,fl),shop=(id.y<.5&&fl>2.5&&!tall)?1.:0.,r=H(id+floor(dot(vC,vec3(64.)))),near=1.-smoothstep(.10,.34,m);
      if(tall&&t<1000.&&B>=.36){ // a glass tower: one clean sheet that mirrors the sky, with the lines of the floors. The same towers are glass as in the realistic look
        vec3 tint=B<.45?vec3(.62,.80,1.):B<.62?vec3(.70,.93,.90):B<.80?vec3(1.,.90,.74):vec3(.86,.90,.98),k=mir(reflect(V,n));float fr=.50+.45*pow(1.-abs(dot(V,n)),2.5),ln=max(E(.09-f.y,fw.y),E(.05-f.x,fw.x)*.6)*near;
        c=mix(tint*vec3(.26,.38,.50)*(uAmb+.45),k*tint,fr);c=mix(c,c*.62+.10,ln*.8);em=(1.-ln)*step(r,.42)*near*uNite*.8;sh=0.;}
      else{ // only a light rhythm, a darker tone of the wall itself. Far away the wall is one colour. Stone towers have tall dark bays
        vec2 lo=vec2(.32,.30),hi=vec2(.68,.80);if(shop>.5){lo=vec2(.16,.0);hi=vec2(.84,.70);}if(tall){lo=vec2(.24,.22);hi=vec2(.76,.92);c=mix(c,vec3(.80,.73,.62),.74);}
        float gl=box(f,lo,hi)*ok;vec3 d=mix(c*vec3(.66,.72,.84),vec3(.40,.55,.76),.35);if(tall)d=vec3(.25,.29,.37);c=mix(mix(c,d,tall?.36:.10),mix(c,d,gl),near);em=gl*near*step(r,tall?.40:.55)*uNite;}
      // the drawn edge: a light band under the roof, a soft line where two walls meet and where the house stands on the ground
      vec3 w0=c;float hw=max(fwidth(vA.y),1e-4),dn=1.-smoothstep(350.,1100.,vD),band=E(vA.y-(T-.75),hw);c=mix(c,min((tall?w0:max(mix(vec3(l),vC,1.12),0.))*1.13+.11,vec3(1.)),band*(1.-smoothstep(.4,1.6,hw)));em*=1.-band;
      float ln=E(.035+fw.x*.6-vA.x,fw.x),un=E(.10+hw*.5-abs(vA.y-(T-.85)),hw);c=mix(c,w0*vec3(.52,.46,.60),max(ln*.75,un*.40)*dn);
      c*=mix(.84,1.,smoothstep(-.5,2.2,vA.y));}
    else if(t>.35){float s=smoothstep(.0,.05,dot(reflect(V,n),uUp)-.35);c=mix(t>.45?vec3(.40,.54,.68):c,vec3(.80,.90,.96),s*.25);}
    if(uCov>.01)c=mix(c,vec3(.95,.975,1.),uCov*smoothstep(.45,.55,dot(n,uUp)));
    c*=mix(vec3(1.),two(n)*mix(1.,vS,.7),sh);if(uNite>.02)c+=vC*vec3(1.,.70,.38)*wall*(.50*uNite*exp(-max(vA.y,0.)/4.2));return fog(mix(c,ec,em),vD);}
  `),
  houseRun:LOOK?`vec3 lk=vec3(0.);bool lkd=home>.5&&t>-.5&&!(t>.15&&t<.25)&&uReal<1.;if(lkd){lk=houseL(n,t,B);if(uReal<=0.){gl_FragColor=vec4(lk,1.);return;}}`:'',
  houseEnd:LOOK?`if(lkd)gl_FragColor.rgb=mix(lk,fog(rc,vD),uReal);`:'',
  // trees: two tones, no single leaves, a darker rim like a drawn line
  tree:on(TWO),
  treeRun:LOOK?`if(uCov>.01)c=mix(c,vec3(.95,.975,1.),uCov*vT*smoothstep(.35,.45,dot(n,uUp)));if(vT>.5)c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08)*vec3(1.06,1.05,.98);
    vec3 kl=two(n);if(vT>.5){float e=abs(dot(n,normalize(vP)));kl*=mix(vec3(.62,.66,.74),vec3(1.),mix(1.,smoothstep(.22,.34,e),1.-smoothstep(120.,320.,vD)));}if(uHzG.a>.01&&vT>.5)kl+=vec3(1.,.72,.30)*uHzG.a*hzS()*.42;gl_FragColor=vec4(fog(c*kl,vD),1.);return;`:''}
