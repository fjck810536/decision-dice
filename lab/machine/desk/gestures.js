import {grip} from '../controls/operation.js';
import {pullGesture} from '../../kit/mechanics.js';
import {audioEngine} from '../../../src/audio/audio-engine.js';
import {sound} from './play.js';

export function controls({shop,current,act,usable,invalidate,locked,model}){
  let hold,releaseTimer;
  const stroke=(id,s=current())=>{
    clearTimeout(releaseTimer);s.pressed=id;invalidate();
  };
  const release=(s,delay=42)=>{
    clearTimeout(releaseTimer);
    releaseTimer=setTimeout(()=>{s.pressed='';invalidate();},delay);
  };
  function hit(e,surface){
    const r=surface.getBoundingClientRect();
    return model.pick((e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height,r.width,r.height,usable);
  }
  function cancel(){
    if(!hold)return;
    const {s}=hold;hold=null;
    s.pullTarget=0;release(s,0);
  }
  shop.addEventListener('pointerdown',e=>{
    if(hold||locked()||e.button!==0||!e.isPrimary)return;
    const area=e.target.closest('.glass');
    if(!area)return;
    const id=hit(e,area);
    if(!id)return;
    void audioEngine.unlock();
    const s=current(),choice=s.station==='choice';
    const key=area.querySelector('[data-control='+id+']');
    const rect=key.getBoundingClientRect();
    hold={id,s,area,x:e.clientX,y:e.clientY,num:e.pointerId};
    if(id==='dial')hold.grip=grip(rect,e.clientX,e.clientY,choice?17:24,choice?24:7);
    if(id==='fire'){
      if(choice)hold.arm=pullGesture(e.clientX,e.clientY,area.clientWidth*.20);
      else sound('catch');
    }
    area.setPointerCapture(e.pointerId);
    stroke(id);
  });
  function move(e){
    if(!hold||hold.num!==e.pointerId)return;
    const h=hold,dx=e.clientX-h.x,dy=e.clientY-h.y;
    if(h.arm){
      h.sample=h.arm.sample(e.clientX,e.clientY);
      if(h.sample.click){h.s.pull=1;sound('catch');}
      h.s.pullTarget=h.sample.position;invalidate();return;
    }
    if(h.grip){
      const steps=h.grip.move(e.clientX,e.clientY);
      if(steps!=null)h.drag=true;
      if(steps)act('dial',steps);
    }else if(h.id==='mode'){
      if(Math.abs(dx)>13){
        h.drag=true;
        if((dx>0)!==h.s.mixed)act('mode');
      }
    }else if(h.id==='files'||h.id==='list'){
      h.drag||=Math.hypot(dx,dy)>7;
      h.pulled||=h.id==='list'?dy>18:Math.hypot(dx,dy)>20;
    }else if(!h.drag&&hit(e,h.area)!==h.id){
      h.drag=true;release(h.s,0);
    }
  }
  shop.addEventListener('pointermove',move);
  shop.addEventListener('pointerup',e=>{
    if(!hold||hold.num!==e.pointerId)return;
    move(e);
    const h=hold;hold=null;
    const tap=hit(e,h.area)===h.id;
    const commit=h.arm?h.sample.latched||(!h.sample.dragged&&tap):h.pulled||(!h.drag&&tap);
    release(h.s,commit?56:0);
    h.s.pullTarget=0;
    if(commit)act(h.id,h.grip?.tap??1,h.sample?.latched);
    else if(h.id==='fire')sound('release');
  });
  for(const event of ['pointercancel','lostpointercapture'])shop.addEventListener(event,e=>{
    if(hold?.num===e.pointerId)cancel();
  });
  window.addEventListener('blur',cancel);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&hold){e.preventDefault();return cancel();}
    if(locked()||hold||e.target.closest('input,select,dialog,textarea'))return;
    if(e.key===' '&&e.target.closest('button,a')&&!e.target.matches('[data-control=fire]'))return;
    const id={ArrowUp:'add',ArrowDown:'sub',ArrowRight:'dial',ArrowLeft:'dial',
      '[':'down',']':'up',q:current().passive?null:'query',m:'mode',h:'files',' ':'fire'}[e.key.length===1?e.key.toLowerCase():e.key];
    if(!id||!usable(id))return;
    e.preventDefault();
    if(e.repeat&&!['dial','add','sub','up','down'].includes(id))return;
    if(id==='fire'){
      const s=current();
      hold={s,id,keyboard:true};stroke(id);
      if(s.station==='choice')s.pullTarget=1;
      sound('catch');
    }else act(id,e.key==='ArrowLeft'?-1:1);
  });
  window.addEventListener('keyup',e=>{
    if(hold?.keyboard&&e.key===' '){
      const s=hold.s;hold=null;release(s);s.pullTarget=0;
      if(!locked())act('fire',1,true);
    }
  });
  return {cancel,holding:()=>!!hold};
}
