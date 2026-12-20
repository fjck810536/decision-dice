import {type} from './surfaces.js';
import {phosphor} from '../../kit/phosphor.js';
import {thermalReader} from '../../kit/thermal.js';
export {finish} from './surfaces.js';

const $=s=>document.querySelector(s);
const {cue,set}=phosphor(type);
const frame=$('#frame'),cross=$('#cross'),files=$('#files'),tools=$('aside');
const params=new URLSearchParams(location.search);
export function createReader(options){
  return thermalReader({...options,type,cue,origin(key){
    const id={ticket:'paper',edit:'list'}[key];
    return id?$('figure:not([hidden]) [data-control='+id+']'):key==='stack'&&!files.hidden?files:$('#menu');
  }});
}
let timer;
export function notice(text){
  const box=$('#notice');
  clearTimeout(timer);
  cue(box,text,'',1);
  box.classList.add('on');
  timer=setTimeout(()=>{
    box.classList.remove('on');
    timer=setTimeout(()=>box.replaceChildren(),230);
  },2450);
}

export function bind({act,gestures,mechanics,paper,audio,sound,notify,locked,clear,pull,table,to}){
  if(!import.meta.env.PLAYER_ONLY){
    set(params.get('glow'));
    tools.hidden=params.get('tools')!=='1';
    for(const button of tools.querySelectorAll('[data-light]')){
      button.onclick=()=>set(button.dataset.light);
    }
    $('#hide').onclick=()=>{tools.hidden=true;$('#menu').focus({preventScroll:true});};
  }
  cue($('#menu'),'選單');
  function mute(){
    const b=$('#mute');
    cue(b,audio.isMuted?'已靜音':'聲音');
    b.setAttribute('aria-label',audio.isMuted?'開啟聲音':'靜音');
    b.setAttribute('aria-pressed',audio.isMuted);
  }
  mute();
  $('#mute').onclick=()=>{
    audio.toggleMuted();mute();
    if(mechanics)mechanics.cut();else if(!audio.isMuted)sound('key');
    notice(audio.isMuted?'聲音已關閉':'聲音已開啟');
  };
  $('#menu').onclick=()=>{
    if(locked())return;
    gestures.cancel();
    paper.guide({clear:table?.home?null:clear,home:table?.home===false?()=>to('home'):null,
      reset:()=>location.reload(),...import.meta.env.PLAYER_ONLY?{}:{showTools:()=>{tools.hidden=!tools.hidden;},
      toolLabel:tools.hidden?'顯示開發工具':'隱藏開發工具'}});
    notify();
  };
  cross.onclick=()=>{if(!gestures.holding())act('cross');};
  let grab;
  files.onpointerdown=e=>{
    if(locked()||gestures.holding()||!e.isPrimary||e.button!==0)return;
    files.setPointerCapture(e.pointerId);
    grab={x:e.clientX,y:e.clientY,id:e.pointerId};pull(.18);
  };
  files.onpointermove=e=>{
    if(grab?.id!==e.pointerId)return;
    const d=Math.hypot(e.clientX-grab.x,e.clientY-grab.y);
    grab.distance=Math.max(d,grab.distance||0);
    pull(Math.min(1.8,.18+d/35));
  };
  files.onlostpointercapture=files.onpointercancel=()=>{grab=null;pull(0);};
  files.onpointerup=e=>{
    if(grab?.id!==e.pointerId)return;
    if(!grab.distance||grab.distance<8||grab.distance>=18)act('files');
    grab=null;pull(0);
  };
  files.onclick=e=>{if(!e.detail&&!gestures.holding())act('files');};
}

export function update({s,pan,locked,count}){
  const choice=s.station==='choice';
  frame.classList.toggle('moving',!!pan);
  const label=choice?'擲骰機':'選擇機';
  if(cross.textContent!==label){
    if(!cross.hasAttribute('data-spatial'))cue(cross,label,choice?'left':'right',3);
    else cross.textContent=label;
    cross.setAttribute('aria-label','切換至'+label);
  }
  files.setAttribute('aria-label','抽出存根夾，共 '+count+' 張');
  cross.disabled=files.disabled=$('#menu').disabled=locked;
  $('#mute').disabled=!!pan;
}
