// The picture setting: one for this device, not for the player. The same child can play on a phone and on a computer.
//   auto measures and adapts, the others are fixed. ?pic=smooth in the address tries one without saving it
import {L,T} from './i18n.js'
const K='whooshPicture',Q=new URLSearchParams(location.search)
export const PICKS=['auto','smooth','balanced','beautiful']
let v='auto';try{v=localStorage[K]}catch(e){}const t=Q.get('pic');if(PICKS.includes(t))v=t;if(!PICKS.includes(v))v='auto'
export const PIC={get pick(){return v},save(p){if(!PICKS.includes(p))return;v=p;try{localStorage[K]=p}catch(e){}}}
export const PICN=[['auto','Auto'],['smooth','Smooth'],['balanced','Balanced'],['beautiful','Beautiful']]
// the small line under the setting: what the device does now and why. s is PACE.status(), why is MEM.why. '' when there is nothing to tell
export function picLine(pick,s,why){const tab=Math.min(screen.width,screen.height)>=600,en=tab?'tablet':'phone',hu=tab?'tablet':'telefon'
  if(pick==='smooth'&&s.phone)return L(`The simplest picture, the easiest one for this ${en}.`,`A legegyszerűbb kép, ezt bírja a legkönnyebben a ${hu}.`)
  if(pick!=='auto')return pick==='beautiful'&&s.mem>0?L(`As beautiful as this ${en} can safely show.`,`Ennél szebbet ez a ${hu} nem bír biztonságosan.`):''
  const slow=s.target===30||s.step>=3,now=s.auto||(slow||s.mem===2?'smooth':!s.target&&!s.step&&!s.mem?'beautiful':'balanced')
  const r=why==='crash'?L('The game crashed, so the picture is simpler for now. Flights without trouble bring it back.','A játék összeomlott, ezért most egyszerűbb a kép. Gond nélküli repülésekkel visszajön.')
    :why==='old'?L(`The picture is simpler, to suit this ${en}.`,`Egyszerűbb a kép, hogy ez a ${hu} is bírja.`)
    :why==='start'&&!slow?L('It gets richer after a few flights without trouble.','Néhány gond nélküli repülés után szebb lesz.') // no promise when speed is what holds it back
    :s.target===30&&!s.step?L(`The game keeps a calm, even pace that suits this ${en}.`,`A játék nyugodt, egyenletes tempót tart, ahogy ennek a ${hu==='tablet'?'tabletnek':'telefonnak'} jó.`)
    :now!=='beautiful'&&(slow||s.step>0)?L('The picture is simpler so it stays smooth.','Egyszerűbb a kép, hogy folyamatos maradjon.'):''
  const n=T(PICN.find(p=>p[0]===now)[1]);return L(`Auto, currently ${n}.`,`Automata, most: ${n}.`)+(r?' '+r:'')}
