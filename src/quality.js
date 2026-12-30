// The picture setting: one for this device, not for the player. The same child can play on a phone and on a computer.
//   auto measures and adapts, the others are fixed. ?pic=smooth in the address tries one without saving it
const K='whooshPicture',Q=new URLSearchParams(location.search)
export const PICKS=['auto','smooth','balanced','beautiful']
let v='auto';try{v=localStorage[K]}catch(e){}const t=Q.get('pic');if(PICKS.includes(t))v=t;if(!PICKS.includes(v))v='auto'
export const PIC={get pick(){return v},save(p){if(!PICKS.includes(p))return;v=p;try{localStorage[K]=p}catch(e){}}}
