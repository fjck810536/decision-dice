import * as quiet from '../quiet/edition.js';
import {titles} from './titles.js';
import {lightRig,binder} from './window.js';
import {printing,materials,cotton} from './printing.js';
export {notice,update} from '../quiet/edition.js';

const params=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const defaults={motion:'h1',slit:'l2',depth:100,power:100};
const look={...defaults,wave:0,press:0,focus:{cross:0,files:0}};
const target={cross:false,files:false,press:false};
let heldUntil=0;
const $=s=>document.querySelector(s);
export const createReader=options=>quiet.createReader({...options,finishPaper:cotton});
export const finish={...quiet.finish,printing,surfaces:materials,lights:lightRig,
  clip(table){
    const light=binder(table,look),text=titles(table,look);
    return (state,camera)=>{light(state);text(state,camera);};
  }
};

export function bind(api){
  quiet.bind(api);
  const tools=$('aside');
  const tune=$('#tune');
  tune.onclick=()=>{
    const open=tools.classList.toggle('tuning');
    tune.setAttribute('aria-pressed',open);
    tune.textContent=open?'返回':'調校';
  };
  function paint(){
    for(const key of ['motion','slit']){
      for(const button of tools.querySelectorAll('[data-'+key+']')){
        const active=button.dataset[key]===look[key];
        button.title=button.getAttribute('aria-label');
        button.setAttribute('aria-pressed',active);
        if(active)$('#'+key+'Name').textContent=button.title.slice(3);
      }
    }
    for(const id of ['depth','power']){
      const input=$('#'+id);
      input.value=look[id];
      input.nextElementSibling.value=input.value+'%';
    }
    api.invalidate();
  }
  for(const key of ['motion','slit']){
    for(const button of tools.querySelectorAll('[data-'+key+']')){
      if(params.get(key)===button.dataset[key])look[key]=params.get(key);
      button.onclick=()=>{look[key]=button.dataset[key];paint();};
    }
  }
  for(const id of ['depth','power']){
    const input=$('#'+id);
    if(params.has(id)&&Number.isFinite(+params.get(id)))input.value=params.get(id);
    look[id]=Number(input.value);
    input.oninput=()=>{look[id]=Number(input.value);paint();};
  }
  $('#resetLook').onclick=()=>{Object.assign(look,defaults);paint();};
  for(const id of ['cross','files']){
    const key=$('#'+id);
    const hover=()=>{target[id]=!key.disabled;};
    const clear=()=>{target[id]=false;if(id==='cross')target.press=false;};
    key.addEventListener('pointerenter',hover);
    key.addEventListener('focus',()=>{if(key.matches(':focus-visible'))hover();});
    for(const name of ['pointerleave','blur','pointercancel'])key.addEventListener(name,clear);
    key.addEventListener('pointerdown',e=>{
      if(e.button||!e.isPrimary)return;
      hover();
      if(id==='cross'){
        target.press=true;
        heldUntil=performance.now()+95;
      }
    });
    key.addEventListener('click',()=>{target[id]=false;target.press=false;});
    key.addEventListener('pointerup',e=>{
      if(e.pointerType!=='mouse')clear();
      if(id==='cross')target.press=false;
    });
    key.addEventListener('keydown',e=>{
      if(id==='cross'&&['Enter',' '].includes(e.key))target.press=true;
    });
    key.addEventListener('keyup',()=>{target.press=false;});
    window.addEventListener('blur',clear);
  }
  paint();
}

// Render motion at the machine's 18 fps. Only request extra frames while
// something is moving. Physics, hit areas and lever timing are independent.
export function advance(now,dt,state){
  const still=reduced.matches||state.unfiled||document.hidden;
  look.reduced=reduced.matches;
  const wave=!still&&look.motion==='h2'?Math.sin(now*Math.PI/1500)*.126:0;
  let dirty=wave!==look.wave;
  look.wave=wave;
  function ease(obj,key,wanted){
    const change=wanted-obj[key];
    if(!change)return;
    obj[key]+=Math.sign(change)*Math.min(Math.abs(change),still?1:dt/104);
    dirty=true;
  }
  for(const id of ['files','cross']){
    ease(look.focus,id,Number(!still&&look.motion==='h3'&&target[id]));
  }
  ease(look,'press',Number(target.press||now<heldUntil));
  return dirty;
}
