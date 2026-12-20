import * as base from '../relief/edition.js';
import * as quiet from '../quiet/edition.js';
import {position,lights,clip,idle,shot} from './scene.js';
import {p,tune,wide} from './tune.js';
import {art} from '../print.js';
import {reduced} from '../desk/play.js';
import {sheet,beat,sign,inspect} from './lettering.js';
import {field} from './field.js';
export {notice,createReader} from '../relief/edition.js';

const $=s=>document.querySelector(s);
const shop=$('#shop'),frame=$('#frame'),prints=$('#prints'),tools=$('aside');
const entries=[...document.querySelectorAll('[data-enter]')];
const skip=document.createElement('button');
skip.className='skip';skip.setAttribute('aria-label','略過進場');skip.hidden=true;
frame.insertBefore(skip,entries[0]);
const labels=['擲骰','選擇'].map(text=>[false,true].map(on=>{
  const tag=art(38,16);
  tag.print(text,19,0,on?'#fff8d5':'#c9c9a9','terminal',1,3,true);
  return tag.canvas;
}));
const panes=['a','b','c'].map(()=>sheet());
const names=['A　舊街機','B　打烊以後','C　決策作業'];
Object.assign(base.look,{crossAngle:69,filesAngle:90,slit:'l3',power:115});
export const finish={...base.finish,position,idle,lights,clip};
export const duration=()=>p.push;

let elapsed=0,paused=false,compare=false,moving=false,hover=-1,choose;
let last='',start=true,returning=false;
function mount(side){
  compare=side;
  const url=new URL(location.href);
  if(side)url.searchParams.set('compare','1');
  else url.searchParams.delete('compare');
  if(url.href!==location.href)history.replaceState(history.state,'',url);
  document.body.classList.toggle('comparing',side);
  $('#compare').setAttribute('aria-pressed',side);
  prints.setAttribute('aria-hidden',!side);
  if(!side)prints.replaceChildren(panes[0].canvas);
  else prints.replaceChildren(...panes.map(({canvas},i)=>{
    const b=document.createElement('button');
    const label=document.createElement('span');label.textContent=names[i];
    b.append(canvas,label);
    b.onclick=()=>choose('abc'[i]);
    return b;
  }));
}
function restart(short=false){
  elapsed=reduced.matches?1600:0;
  returning=short;paused=false;start=true;
  $('#pause').textContent='暫停';controls();
}
function controls(){
  const home=shop.dataset.stop==='home',proof=p.glyph!=='-';
  const cues=home&&!compare&&!proof;
  for(const b of entries)b.hidden=!cues;
  $('#menu').hidden=home&&!cues;
  skip.hidden=!cues||p.title!=='c'||elapsed>=1600||paused;
  $('#clock').hidden=!home;
  for(const key of ['#versions','#controls','#pause','#step','#restore'])$(key).hidden=!home;
  $('#compare').disabled=proof;
  $('#reveal').textContent=home?'重播進場':'回首頁';
  $('#play').hidden=home;
}
function change(reason){
  if(reason==='preset'||reason==='glyph'||!wide.matches||tools.hidden)mount(false);
  if(reason==='preset'||reason==='compare')restart();
  last='';controls();
}
export function bind(api){
  quiet.bind({...api,paper:{guide:options=>api.paper.guide({...options,showTools(){
    options.showTools();rememberTools();
  },extras:api.table.home?[
    ['翻閱存根',()=>api.act('files')],[$('#mute').getAttribute('aria-label'),()=>$('#mute').click()]
  ]:[]})}});
  function rememberTools(){
    const url=new URL(location.href);
    if(tools.hidden)url.searchParams.delete('tools');
    else url.searchParams.set('tools','1');
    history.replaceState(history.state,'',url);
  }
  $('#hide').addEventListener('click',rememberTools);
  base.bindFeedback();
  const refresh=reason=>{change(reason);api.invalidate();};
  choose=tune(refresh);
  mount(wide.matches&&!tools.hidden&&p.glyph==='-'&&new URLSearchParams(location.search).get('compare')==='1');
  frame.tabIndex=-1;
  for(const [i,b] of entries.entries()){
    for(const e of ['pointerenter','pointerdown','focus'])b.addEventListener(e,()=>{hover=i;});
    b.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')hover=-1;});
    for(const e of ['pointerleave','pointercancel','blur'])b.addEventListener(e,()=>{if(hover===i)hover=-1;});
    b.onclick=()=>{if(!api.locked()&&!api.gestures.holding())api.to(b.dataset.enter);};
  }
  function aim(e){
    if(!p.spot||!api.table.home)return;
    const r=panes[0].canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width;
    if(e.type==='pointerleave'||e.type==='pointercancel'||e.type==='pointerup'&&e.pointerType!=='mouse'){
      shot.pointer.set(-1000,-1000);
    }else shot.pointer.set(480*(x%1),720*(r.bottom-e.clientY)/r.height);
    api.invalidate();
  }
  for(const key of ['pointermove','pointerleave','pointerdown','pointerup','pointercancel'])frame.addEventListener(key,aim);
  $('#spot').addEventListener('input',()=>shot.pointer.set(-1000,-1000));
  $('#compare').onclick=()=>{mount(!compare);refresh('compare');};
  wide.addEventListener('change',()=>refresh('resize'));

  $('#reveal').onclick=()=>{
    if(api.locked()||api.gestures.holding())return;
    if(api.table.home)restart();else api.to('home');
  };
  function pause(on){
    paused=on;$('#pause').textContent=on?'繼續':'暫停';controls();
  }
  $('#pause').onclick=()=>pause(!paused);
  $('#step').onclick=()=>{pause(true);elapsed+=1000/60;};
  skip.onclick=()=>{elapsed=1600;controls();frame.focus({preventScroll:true});};
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat||api.locked()||api.gestures.holding()||e.defaultPrevented)return;
    if(!api.table.home&&e.key==='Escape'){api.to('home');return;}
    if(e.target.closest('aside,button'))return;
    if(!skip.hidden&&['Enter',' '].includes(e.key)){e.preventDefault();skip.click();}
    if(e.key==='Escape'&&compare){mount(false);refresh('single');}
  });
  restart();
}
export function update(info){
  quiet.update(info);
  const {pan,home,s,locked}=info;
  shop.dataset.stop=pan?'moving':home?'home':s.station;
  shop.inert=home||!!pan;
  $('h1').hidden=!home||!!pan;
  for(const b of entries)b.disabled=locked||!home;
  if(locked)hover=-1;
  for(const id of ['#files','#mute','#cross'])$(id).hidden=home||!!pan;
  $('#cross').disabled=home||locked;
  $('#reveal').disabled=locked;
  if(moving&&!pan){
    if(home)restart(true);
    frame.focus({preventScroll:true});
  }
  if(!home&&compare)mount(false);
  moving=!!pan;last='';controls();
}
function compose(ctx,face,background,source,alpha){
  ctx.clearRect(0,0,480,720);
  if(compare&&!p.noDesk)ctx.drawImage(source,0,0,480,720);
  if(p.glyph!=='-'){
    ctx.fillStyle='black';ctx.fillRect(0,0,480,720);
    inspect(ctx,face,p.glyph,p.cut,p.zoom);
    return;
  }
  ctx.save();
  ctx.globalAlpha=alpha;
  field(ctx,background,elapsed,shot.top);
  if(!p.noTitle){
    ctx.save();
    const scale=Math.min(1,(shot.top-18)/470);
    ctx.translate(Math.round(240-240*scale),Math.round((shot.top-460*scale)/2));
    ctx.scale(scale,scale);
    sign(ctx,face,p.cut,elapsed,p.silhouette);
    ctx.restore();
  }
  if(!p.noTitle)labels.forEach((pair,i)=>{
    const on=hover===i;
    const a=face==='c'?beat(elapsed,1300+i*130,1470+i*130):1;
    ctx.globalAlpha=alpha*a;
    ctx.drawImage(pair[+on],Math.round(shot.labels[i])-29,Math.round(shot.y-12-on*2),58,24);
  });
  ctx.restore();
}
export function advance(now,dt,state){
  const dirty=base.advance(now,dt,state,!!state.overview);
  const far=state.overview;
  prints.hidden=!far;
  const hide=far===1&&(p.noDesk||p.glyph!=='-');
  if(shop.hidden!==hide)shop.hidden=hide;
  if(!far||!shot.id)return dirty;
  if(!paused&&!start&&!reduced.matches&&!document.hidden&&!$('dialog[open]')&&!moving){
    elapsed+=dt*p.tempo/100*(returning&&elapsed<1600?4:1);
  }
  start=false;
  if(reduced.matches&&!paused)elapsed=1600;
  if(elapsed>=1600&&!skip.hidden)skip.hidden=true;
  const alpha=beat(far,.86,1);
  const source=compare?$('#shop figure:not([hidden]) canvas'):null;
  const time=(compare||(!p.black&&p.field!=='b')||p.title==='a'||elapsed<=1700)&&p.glyph==='-';
  const key=[shot.id,alpha,hover,time?elapsed:'still'].join();
  if(!compare&&last===key)return dirty;
  last=key;
  if(!tools.hidden)$('#clock').textContent=Math.round(elapsed)+'ms';
  if(compare){
    panes.forEach((ctx,i)=>{
      const id='abc'[i];compose(ctx,id,id,source,1);
    });
  }else compose(panes[0],p.title,p.field,source,alpha);
  return dirty;
}
