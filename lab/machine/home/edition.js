import * as base from '../relief/edition.js';
import * as quiet from '../quiet/edition.js';
import {settings,tune} from './tune.js';
import {position,lighting,scenery,idle} from './scene.js';
import {reduced} from '../desk/play.js';
export {notice,createReader} from '../relief/edition.js';

const $=s=>document.querySelector(s);
const frame=$('#frame'),shop=$('#shop'),entries=[...document.querySelectorAll('[data-enter]')];
Object.assign(base.look,{crossAngle:69,filesAngle:90,slit:'l3',power:115});
const animation={focus:[0,0],elapsed:0,arrival:0,far:1};
let started,over=null,wasMoving=false;

export const finish={...base.finish,position,idle,lights:rig=>lighting(rig,animation),
  clip(table){
    const clip=base.finish.clip(table),room=scenery(table,animation);
    return (state,camera)=>{clip(state);room(state,camera);};
  }
};
export const duration=()=>settings.fixed?1:settings.push;

function arrive(){
  started=performance.now();animation.elapsed=0;
  frame.classList.remove('arrival');
  if(!settings.fixed&&!reduced.matches){
    void frame.offsetWidth;frame.classList.add('arrival');
  }
}
export function bind(api){
  quiet.bind(api);base.bindFeedback();tune(api.invalidate);
  frame.tabIndex=-1;
  for(const [i,button] of entries.entries()){
    const focus=()=>{if(!button.disabled)over=i;};
    const leave=()=>{if(over===i)over=null;};
    for(const name of ['pointerenter','pointerdown','focus'])button.addEventListener(name,focus);
    for(const name of ['pointerleave','pointercancel','blur'])button.addEventListener(name,leave);
    button.onclick=()=>{if(!api.locked()&&!api.gestures.holding())api.to(button.dataset.enter);};
  }
  $('#reveal').onclick=()=>{
    if(api.locked()||api.gestures.holding())return;
    if(api.table.home){arrive();api.invalidate();}else api.to('home');
  };
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.isComposing||e.repeat||api.locked()||api.gestures.holding()||api.table.home||e.defaultPrevented)return;
    api.to('home');
  });
  arrive();
}
export function update(info){
  quiet.update(info);
  const {pan,home,locked,s}=info;
  const wide=home&&!pan;
  shop.dataset.stop=pan?'moving':home?'home':s.station;
  shop.inert=home||!!pan;
  $('h1').hidden=!wide;
  for(const button of entries){
    button.hidden=!wide;button.disabled=locked||!wide;
  }
  if(!wide||locked)over=null;
  $('#cross').hidden=home||!!pan;
  $('#cross').disabled=home||locked;
  $('#files').hidden=!!pan;
  $('#reveal').textContent=home?'重播進場':'回首頁';
  $('#play').hidden=home;
  for(const key of ['#controls','#compact','#actions'])$(key).inert=!!pan;
  $('#reveal').disabled=locked;
  if(pan)frame.classList.remove('arrival');
  if(wasMoving&&!pan)frame.focus({preventScroll:true});
  wasMoving=!!pan;
}
export function advance(now,dt,state){
  let dirty=base.advance(now,dt,state,settings.fixed);
  const stop=settings.fixed||reduced.matches||document.hidden;
  animation.far=state.overview;
  if(!state.overview)return dirty;
  const entry=stop?1:Math.min(1,Math.max(0,(now-started)/640));
  if(animation.arrival!==entry){animation.arrival=entry;dirty=true;}
  if(!stop&&settings.marquee&&!state.unfiled){
    animation.elapsed=(animation.elapsed+dt*settings.speed/100)%22000;
    dirty=true;
  }
  for(let i=0;i<2;i++){
    const v=animation.focus[i],end=Number(over===i);
    if(v!==end){
      animation.focus[i]=stop?end:v+Math.sign(end-v)*Math.min(Math.abs(end-v),dt/140);
      dirty=true;
    }
  }
  return dirty;
}
