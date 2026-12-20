import {linkage} from './direct.js';

// Bind a vertical handle to a button. The host supplies presentation and sound.
// Emitting on release lets the same gesture trigger a camera, stamp, or switch.
export function bindTravel(button,{length,move,release,engage=()=>{}}){
  const abort=new AbortController();
  const listen=(target,name,fn)=>target.addEventListener(name,fn,{signal:abort.signal});
  let gesture,timer;
  function pulse(){
    if(gesture||timer)return;
    move(1);engage();
    timer=setTimeout(()=>{timer=null;move(0);release(true);},140);
  }
  function cancel(){
    if(!gesture&&!timer)return;
    clearTimeout(timer);timer=null;gesture=null;
    move(0);release(false);
  }
  listen(button,'pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||gesture||timer)return;
    const travel=length();
    if(!(travel>0))return;
    gesture={id:event.pointerId,...linkage(event.clientX,event.clientY,[0,travel])};
    button.setPointerCapture(gesture.id);
  });
  function sample(event){
    const state=gesture.sample(event.clientX,event.clientY);
    move(state.position);
    if(state.click)engage();
    return state;
  }
  listen(button,'pointermove',e=>{if(e.pointerId===gesture?.id)sample(e);});
  listen(button,'pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const {dragged,latched}=sample(e);
    gesture=null;
    if(!dragged)return pulse();
    move(0);release(latched);
  });
  for(const name of ['pointercancel','lostpointercapture'])
    listen(button,name,e=>{if(e.pointerId===gesture?.id)cancel();});
  listen(button,'click',e=>{if(!e.detail)pulse();});
  listen(window,'blur',cancel);
  return ()=>{abort.abort();cancel();};
}
