// How fast the pictures come and how rich they are.
// The quality ladder: step down only if that really makes the game faster, never below a sharp picture
//   each step: resolution, trees, small things, view distance
export const LAD=[[1,1,1,1],[.88,.75,1,1],[.78,.55,.85,.92],[.68,.4,.7,.86],[.5,.28,.55,.8]]
// apply(step) puts a step of LAD to work. loading(): map pieces that are still missing. drive, night: extras with their own small steps, {on(), get q, down()}
export function makePace({phone,mem,pick,apply,loading,drive,night}){
  const AD={l:0,trial:0,was:0,hold:0,ok:0};let fps=0
  const set=l=>{AD.l=Math.max(0,Math.min(LAD.length-1,l));apply(LAD[AD.l])}
  function adapt(f){const now=performance.now();if(loading()>12||now<6000)return
    if(drive.on()&&f<48&&now>AD.hold&&drive.q>0){drive.down();AD.hold=now+6000;return}
    if(night.on()&&night.q>0&&f<51&&now>AD.hold&&!AD.trial){night.down();AD.hold=now+5000;return} // at night the extras go first, the sharp picture stays
    if(AD.trial){AD.trial=0;if(f<AD.was*1.08){set(AD.l-1);AD.hold=now+60000}return} // no gain: the browser itself caps the rate
    if(f<50&&AD.l<LAD.length-1&&now>AD.hold){AD.trial=1;AD.was=f;set(AD.l+1);AD.ok=0}
    else if(f>57&&AD.l>0&&++AD.ok>9){AD.ok=0;AD.hold=now+8000;set(AD.l-1)}}
  return{AD,set,
    // asked before every picture: true leaves this one out
    skip(now){return false},
    // once in about 1.2 seconds, with the rate that was reached
    tick(f){fps=f;adapt(f)},
    // for the settings and the ?perf display. target: 0 is no limit
    status:()=>({pick,fps,target:0,step:AD.l,steps:LAD.length,mem,phone})}}
