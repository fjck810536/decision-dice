import {grip} from '../controls/operation.js';
import {coordinates,onPanel,linkage,sweep} from '../../kit/direct.js';
import {pullGesture} from '../../kit/mechanics.js';
import {audioEngine} from '../../../src/audio/audio-engine.js';
import {sound} from './play.js';

export function controls({shop,current,mechanics,act,usable,invalidate,locked,model,direct,panelKey,select,slide}){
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
  function glassPoint(e,rect){
    return onPanel(model.panelUV(...coordinates(rect,e)),160,84);
  }
  function preview(h,point){
    const key=point?panelKey(h.s,point):null;
    if(h.s.preview!==key){
      h.s.preview=key;
      shop.dataset.preview=key||'';
      invalidate();
    }
  }
  function cancel(){
    if(!hold)return;
    const h=hold,{s}=h;hold=null;
    mechanics?.cancel(h.id,s.station==='choice');
    if(h.id==='glass')preview(h,null);
    if(h.swipe&&h.drag)slide(0,false);
    if(h.area?.hasPointerCapture(h.num))h.area.releasePointerCapture(h.num);
    s.pullTarget=0;release(s,0);
  }
  window.addEventListener('pointerdown',e=>{
    if(direct()&&!e.isPrimary)cancel();
  },true);
  shop.addEventListener('pointerdown',e=>{
    if(hold||locked()||e.button!==0||!e.isPrimary)return;
    const area=e.target.closest('.glass');
    if(!area)return;
    const s=current(),choice=s.station==='choice',active=direct();
    const r=area.getBoundingClientRect(),point=active&&glassPoint(e,r);
    let id=point?'glass':hit(e,area);
    let track,gripTap=false;
    if(active&&choice&&!point&&(!id||id==='fire')){
      const link=model.linkage(r.width,r.height);
      const dx=Math.abs(e.clientX-r.left-link.x),y=e.clientY-r.top;
      const inHead=dx<=Math.max(22,link.unit*1.45)&&Math.abs(y-link.y)<=Math.max(22,link.unit*.73);
      const inSlot=dx<=Math.max(22,link.unit*.83)&&y>=link.y&&y<=link.track.at(-1)+link.unit*.35;
      if(inHead||inSlot||id==='fire'){
        id='fire';track=link.track;gripTap=inHead;
      }
    }
    if(!id&&!active)return;
    void audioEngine.unlock();
    hold={id,s,area,x:e.clientX,y:e.clientY,num:e.pointerId};
    mechanics?.press(id,choice);
    if(point)preview(hold,point);
    else if(!id)hold.swipe=sweep(e,r.width,choice?1:-1);
    else if(id==='dial'){
      const rect=area.querySelector('[data-control=dial]').getBoundingClientRect();
      hold.grip=grip(rect,e.clientX,e.clientY,choice?17:24,choice?24:7);
    }else if(id==='fire'){
      if(track){
        hold.arm=linkage(e.clientX,e.clientY,track);
        hold.gripTap=gripTap;
      }else if(choice)hold.arm=pullGesture(e.clientX,e.clientY,area.clientWidth*.20);
      else if(!mechanics)sound('catch');
    }
    area.setPointerCapture(e.pointerId);
    if(id)stroke(id);
  });
  function move(e){
    if(!hold||hold.num!==e.pointerId)return;
    const h=hold,dx=e.clientX-h.x,dy=e.clientY-h.y;
    if(h.id==='glass'){
      const point=glassPoint(e,h.area.getBoundingClientRect());
      if(!point)h.cancelled=true;
      return preview(h,h.cancelled?null:point);
    }
    if(h.swipe){
      const drag=h.swipe(e);
      if(drag){h.drag=drag;slide(drag.progress);}
      return;
    }
    if(h.arm){
      h.sample=h.arm.sample(e.clientX,e.clientY);
      mechanics?.motion(h.sample.position);
      if(h.sample.click){h.s.pull=1;if(mechanics)mechanics.lock();else sound('catch');}
      if(h.gripTap!=null)h.s.pull=h.sample.position;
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
    if(h.swipe){
      if(h.drag)slide(h.drag.progress,h.drag.commit);
      return;
    }
    if(h.id==='glass'){
      const key=h.s.preview;
      preview(h,null);release(h.s,0);
      if(key&&!locked())select(key);
      return;
    }
    const tap=h.gripTap??(hit(e,h.area)===h.id);
    const commit=h.arm?h.sample.latched||(!h.sample.dragged&&tap):h.pulled||(!h.drag&&tap);
    release(h.s,commit?56:0);
    h.s.pullTarget=0;
    if(commit)act(h.id,h.grip?.tap??1,h.sample?.latched);
    else if(h.id==='fire'&&h.arm&&(h.gripTap==null||h.sample.dragged)){
      if(mechanics)mechanics.back(true);else sound('release');
    }else if(mechanics)mechanics.release(h.id);
    else if(h.id==='fire'&&h.gripTap==null)sound('release');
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
    if(mechanics)void audioEngine.unlock();
    if(id==='fire'){
      const s=current();
      hold={s,id,keyboard:true};stroke(id);
      if(s.station==='choice')s.pullTarget=1;
      if(!mechanics)sound('catch');
      else if(s.station==='choice')mechanics.lock();else mechanics.press('fire',false);
    }else if(mechanics&&['add','sub','up','down'].includes(id)){
      hold={s:current(),id,keyboard:true,key:e.key};
      mechanics.press(id,false);stroke(id);
      act(id,1,false,true);
    }else act(id,e.key==='ArrowLeft'?-1:1);
  });
  window.addEventListener('keyup',e=>{
    if(hold?.keyboard&&hold.key===e.key){
      mechanics.release(hold.id);release(hold.s);hold=null;
    }else if(hold?.keyboard&&hold.id==='fire'&&e.key===' '){
      const s=hold.s;hold=null;release(s);s.pullTarget=0;
      if(!locked())act('fire',1,true);
    }
  });
  return {cancel,holding:()=>!!hold};
}
