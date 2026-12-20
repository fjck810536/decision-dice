import * as quiet from '../quiet/edition.js';
import {titles} from './titles.js';
import {lightRig,binder} from './window.js';
import {printing,materials,cotton} from './printing.js';
export {notice,update} from '../quiet/edition.js';

const params=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const defaults={crossMotion:'h3',filesMotion:'h2',crossAngle:80,filesAngle:80,slit:'l2',depth:100,power:100};
export const look={...defaults,wave:0,press:0,focus:{cross:0,files:0}};
const target={cross:false,files:false,press:false};
let heldUntil=0;
const $=s=>document.querySelector(s);
export const createReader=options=>quiet.createReader({...options,finishPaper:cotton});
export const finish={...quiet.finish,printing,surfaces:materials,lights:lightRig,
  clip(table){
    const light=binder(table,look),text=titles(table,look);
    return state=>{light(state);text(state);};
  }
};

export function bind(api){
  quiet.bind(api);
  const tools=$('aside');
  const tabs=tools.querySelectorAll('[data-pane]');
  function show(pane){
    tools.dataset.page=pane;
    for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.pane===pane);
  }
  for(const tab of tabs)tab.onclick=()=>show(tab.dataset.pane);
  matchMedia('(max-height:619px)').addEventListener('change',()=>{
    if(tools.dataset.page==='files')show('cross');
    if(tools.dataset.page==='settings')show('slit');
  });
  show('cross');
  const groups=tools.querySelectorAll('[data-setting]');
  const ranges=tools.querySelectorAll('input[type=range]');
  // Store only the appearance in the address, never a result or name.
  function remember(){
    const url=new URL(location.href);
    url.searchParams.delete('motion');
    for(const key of Object.keys(defaults)){
      if(look[key]===defaults[key])url.searchParams.delete(key);
      else url.searchParams.set(key,look[key]);
    }
    history.replaceState(history.state,'',url);
  }
  function paint(){
    for(const group of groups){
      for(const button of group.querySelectorAll('button')){
        const active=button.value===look[group.dataset.setting];
        button.setAttribute('aria-pressed',active);
        if(active&&group.dataset.setting==='slit')$('#slitName').textContent=button.title;
      }
    }
    for(const input of ranges){
      input.value=look[input.id];
      const value=input.value+(input.id.endsWith('Angle')?'°':'%');
      input.nextElementSibling.value=value;
      input.setAttribute('aria-valuetext',value);
    }
    api.invalidate();
  }
  for(const group of groups){
    const key=group.dataset.setting;
    const param=params.get(key)??(key.endsWith('Motion')?params.get('motion'):null);
    for(const button of group.querySelectorAll('button')){
      if(param===button.value)look[key]=param;
      button.setAttribute('aria-label',button.textContent+' '+button.title);
      button.onclick=()=>{look[key]=button.value;paint();remember();};
    }
  }
  for(const input of ranges){
    const {id}=input;
    input.value=defaults[id];
    if(params.get(id)?.trim()&&Number.isFinite(+params.get(id)))input.value=params.get(id);
    look[id]=Number(input.value);
    input.oninput=()=>{look[id]=Number(input.value);paint();};
    input.onchange=remember;
  }
  $('#resetLook').onclick=()=>{Object.assign(look,defaults);paint();remember();};
  bindFeedback();
  paint();
}

export function bindFeedback(){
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
}

// Render motion at the machine's 18 fps. Only request extra frames while
// something is moving. Physics, hit areas and lever timing are independent.
export function advance(now,dt,state,fixed=false){
  const still=fixed||reduced.matches||state.unfiled||document.hidden;
  look.reduced=reduced.matches;
  const floating=look.crossMotion==='h2'||(look.filesMotion==='h2'&&look.slit!=='l1');
  const wave=!still&&floating?Math.sin(now*Math.PI/1500)*.126:0;
  let dirty=wave!==look.wave;
  look.wave=wave;
  function ease(obj,key,wanted){
    const change=wanted-obj[key];
    if(!change)return;
    obj[key]+=Math.sign(change)*Math.min(Math.abs(change),still?1:dt/104);
    dirty=true;
  }
  for(const id of ['files','cross']){
    ease(look.focus,id,Number(!still&&look[id+'Motion']==='h3'&&target[id]));
  }
  ease(look,'press',Number(target.press||now<heldUntil));
  return dirty;
}
