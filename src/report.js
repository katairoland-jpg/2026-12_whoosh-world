// "Problem or idea?": a player writes a few words, the game adds a picture of the world and where it was taken.
// Goes to one table that the public key can only add to (tools/feedback.sql). No name, no e-mail. Reports are deleted after 90 days.
import {L,LOC} from './i18n.js'
export const REPORT={url:'https://ouvgzpzpjjewctagjibr.supabase.co/rest/v1/whoosh_feedback',key:'sb_publishable_usl45F7qxpL7gIOZqmu3aA_Y02zt6MS'} // this key is made to be public
const WIDE=960,MAX=270000
// the last faults of the page travel along, they often say more than the words
const errs=[],note=m=>{m=String(m||'').slice(0,220);if(m&&!errs.includes(m)){errs.push(m);if(errs.length>5)errs.shift()}}
addEventListener('error',e=>{if(e.message)note(e.message+' @'+(e.lineno||0)+':'+(e.colno||0))});addEventListener('unhandledrejection',e=>note('promise: '+(e.reason?.message||e.reason)))
// canvas: the game. draw(): paints it now, a WebGL picture is gone after the frame. map: the small map or null
function snap({canvas,draw,map}){if(!canvas)return null;try{draw();const k=Math.min(1,WIDE/Math.max(canvas.width,canvas.height)),c=document.createElement('canvas'),x=c.getContext('2d');c.width=Math.max(1,Math.round(canvas.width*k));c.height=Math.max(1,Math.round(canvas.height*k));x.drawImage(canvas,0,0,c.width,c.height)
    if(map?.width){const w=Math.round(c.width*.24),h=Math.round(w*map.height/map.width);x.fillStyle='#fffaf0';x.fillRect(c.width-w-14,10,w+4,h+4);x.drawImage(map,c.width-w-12,12,w,h)}
    for(const q of[.72,.55,.4,.25]){const u=c.toDataURL('image/jpeg',q);if(u.length<MAX&&u.startsWith('data:image/jpeg'))return u}}catch(e){note('picture: '+e.message)}return null}
export function makeReport({$,open,close,toast,context,shot}){
  let kind='bug',pic=null,info={},busy=false,from=null
  // Only the submitted draft may be cleared when a slow request succeeds.
  function pending(on){
    busy=on
    $('#rpW').readOnly=on
    for(const b of [...$('#rpK').children,$('#rpP'),$('#rpG')])b.disabled=on
    if(on)$('#rpX').focus({preventScroll:true})
  }
  const kinds=()=>{for(const b of $('#rpK').children)b.setAttribute('aria-pressed',b.dataset.k===kind);$('#rpW').placeholder=kind==='bug'?L('What went wrong?','Mi nem jó?'):L('What would make the game better?','Mitől lenne jobb a játék?')}
  const say=t=>{$('#rpS').textContent=t;$('#rpS').hidden=!t}
  for(const b of $('#rpK').children)b.onclick=()=>{kind=b.dataset.k;kinds()}
  // says what really goes out: the picture only when it is ticked, the place only when there is one
  const told=()=>{
    const picture=pic&&$('#rpP').checked
    $('#rpI').hidden=!picture
    const details=[
      L('your words','a szöveged'),
      picture&&L('the picture','a kép'),
      'la'in info&&L('place in the game and game state','játékbeli hely és játékállapot'),
      L('device type','eszköztípus'),
      L('recent errors, if any','esetleges hibaüzenetek')
    ].filter(Boolean)
    $('#rpD').textContent=L('Sent to us: ','Ezt kapjuk meg: ')+details.join(', ')+L('. Deleted after 90 days.','. 90 nap után töröljük.')
  }
  // from: the button that opened the form, it gets the keyboard back
  const shut=()=>{close();from?.focus({preventScroll:true})}
  $('#rpX').onclick=shut
  // the keyboard belongs to the form while it is open: Tab goes round in it, and no key reaches the game behind
  $('#repP').onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'&&!e.isComposing){e.preventDefault();shut()}
    if(e.key==='Tab'){const l=[...$('#repP').querySelectorAll('button,textarea,input')].filter(q=>q.offsetParent&&!q.disabled),i=l.indexOf(document.activeElement),to=e.shiftKey?i<1&&l.at(-1):i===l.length-1&&l[0];if(to){e.preventDefault();to.focus()}}}
  // the picture is taken before the panel opens, words that were not sent stay, and so does a picture that was left out
  const show=by=>{const fresh=$('#repP').hidden;if(fresh)from=by;if(fresh&&!busy){info=context();pic=snap(shot());$('#rpC').hidden=!pic;if(pic)$('#rpI').src=pic;told();say('');kinds()}open('#repP');$('#repP').scrollTop=0;if(fresh)$(busy?'#rpX':'#rpK [aria-pressed=true]').focus({preventScroll:true})}
  $('#rpP').onchange=told
  $('#rpF').onsubmit=async e=>{e.preventDefault();if(busy)return;const words=$('#rpW').value.trim();if(words.length<3){say(L('Write a few words first.','Előbb írj pár szót.'));$('#rpW').focus();return}
    pending(true);say(L('Sending…','Küldés…'));const stop=new AbortController(),t=setTimeout(()=>stop.abort(),20000)
    try{const r=await fetch(REPORT.url,{method:'POST',signal:stop.signal,headers:{apikey:REPORT.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({kind,words:words.slice(0,800),shot:$('#rpP').checked?pic:null,info:{...info,err:errs.slice()}})});if(!r.ok)throw r.status
      $('#rpW').value='';$('#rpP').checked=true;kind='bug';if(!$('#repP').hidden)shut();toast(L('Thank you! We read every report.','Köszönjük! Minden jelzést elolvasunk.'),3400)}
    catch(e){say(e===429?L('Too many reports right now. Please try again in an hour.','Most túl sok jelzés érkezik. Próbáld újra egy óra múlva.'):L('It could not be sent. Your words are still here, please try again.','Nem sikerült elküldeni. A szöveged megmaradt, próbáld újra.'))}
    finally{clearTimeout(t);pending(false)}}
  return{show}}
// what kind of device, without anything that names a person
export const device=()=>({lang:LOC,ua:navigator.userAgent.slice(0,200),w:innerWidth,h:innerHeight,dpr:Math.round((devicePixelRatio||1)*100)/100,ver:document.lastModified,test:/\/test\.html$/.test(location.pathname)||undefined})
// The game can't start without 3D graphics, but its player can still tell us: the card in index.html gets a button for the form, without a picture and a place
export function noPicture($){const b=$('#syR'),back=()=>{$('#repP').hidden=true;$('#sorry').hidden=false},R=makeReport({$,close:back,toast(t){back();b.disabled=true;b.textContent=t;$('#syA').focus()},open(q){$('#sorry').hidden=true;$(q).hidden=false},shot:()=>({}),context:()=>({mode:'no 3D',...device()})});b.hidden=false;b.onclick=()=>R.show(b)}
