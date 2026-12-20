import * as base from '../relief/edition.js';
import * as quiet from '../quiet/edition.js';
import {position,lights,clip,idle,shot} from './scene.js';
import {p,tune,wide,enhanced} from './tune.js';
import {options,series,letters} from './study.js';
import {entrance,phosphor} from './entrances.js';
import {reduced} from '../desk/play.js';
import {sheet,beat,sign,inspect} from './lettering.js';
import {optics,resetGlass} from './glass.js';
import {prepareDice} from './reel.js';
import {display,panelKey} from './panel.js';
import {phosphor as prompts} from '../../kit/phosphor.js';
import {type} from '../quiet/surfaces.js';
import {selectSound} from '../../sound/foley.js';
export {panelKey};
import {field} from './field.js';
export {notice,createReader} from '../relief/edition.js';

const $=s=>document.querySelector(s);
const shop=$('#shop'),frame=$('#frame'),prints=$('#prints'),tools=$('aside');
const entries=[...document.querySelectorAll('[data-enter]')];
const skip=document.createElement('button');
skip.className='skip';skip.setAttribute('aria-label','略過進場');skip.hidden=true;
frame.insertBefore(skip,entries[0]);
const panes=['a','b','c'].map(()=>sheet());
Object.assign(base.look,{crossAngle:69,filesAngle:90,slit:'l3',power:115});
let renderer,preparing,pressed=-1,exposure=0;
export function exposed(){exposure++;}
export const direct=enhanced;
export const finish={...base.finish,position,idle,lights,clip,display,choiceDisplay:display,useStudio(gl){renderer=gl;}};
function prepare(){
  if(enhanced()&&!preparing&&(p.assortment!=='six'||p.axis==='assortment'))preparing=prepareDice(renderer).then(()=>{last='';}).catch(()=>{
    preparing=null;quiet.notice('背景骰暫用 D6');
  });
}
export const ready=()=>preparing;

// Warm the background dice, type and CRT compositor on the actual GPU.
// Use the wire screen as a curtain and keep the title clock at zero.
export function primeCover(source){
  const time=elapsed;
  elapsed=1600;
  compose(panes[0],p,source,1);
  elapsed=time;
  compose(panes[0],p,source,1);
}
export const duration=()=>p.push;

let elapsed=0,paused=false,compare=false,moving=false,hover=-1,pick;
let last='',start=true,returning=false;
function mount(side){
  for(const pane of panes)resetGlass(pane.canvas);
  compare=side;hover=pressed=-1;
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
    const label=document.createElement('span');label.textContent=options(p)[i].label;
    b.append(canvas,label);
    b.onclick=()=>pick(options(p)[i]);
    return b;
  }));
}
function restart(short=false){
  elapsed=reduced.matches?1600:0;
  returning=short;paused=false;start=true;
  if(!import.meta.env.PLAYER_ONLY)$('#pause').textContent='暫停';
  controls();
}
function controls(){
  const home=shop.dataset.stop==='home',proof=p.glyph!=='-';
  const cues=home&&!compare&&!proof;
  for(const b of entries)b.hidden=!cues;
  $('#menu').hidden=home&&!cues;
  skip.hidden=!cues||p.title!=='c'||elapsed>=1600||paused;
  if(import.meta.env.PLAYER_ONLY)return;
  $('#clock').hidden=!home;
  for(const key of ['#versions','#controls','#pause','#step','#restore','#series'])$(key).hidden=!home;
  $('#compare').disabled=proof;
  $('#reveal').textContent=home?'重播進場':'回首頁';
  $('#play').hidden=home;
}
function change(reason){
  if(reason==='preset'||reason==='pick'||reason==='glyph'||!wide.matches||tools.hidden)mount(false);
  else if(reason==='axis')mount(true);
  // Freeze-frame comparison in D keeps the exact phase, including a pause.
  if(reason==='aim'||reason==='preset')shot.pointer.set(-1000,-1000);
  prepare();
  if(series(p.preset)==='legacy'&&(reason==='preset'||reason==='compare'))restart();
  last='';controls();
}
export function bind(api){
  const audio=import.meta.env.PLAYER_ONLY?'sample':new URLSearchParams(location.search).get('audio');
  selectSound(['classic','synth'].includes(audio)?audio:'sample',enhanced,api.mechanics?.reel,!!api.mechanics?.watch);
  quiet.bind({...api,paper:{guide:options=>api.paper.guide({...options,
    status:import.meta.env.PLAYER_ONLY?$('#offline'):null,
    credits:import.meta.env.PLAYER_ONLY?$('#recordings').textContent.split('\n'):null,
    additionalHints:enhanced()?[
    '左右拖動桌面換機','點液晶選骰，放開確定','點數量兩側減加','點抽法切換骰子或滾輪','拉到底放開或點紅握把',
    '出現「看結果」時輕點畫面直接出單'
  ]:[],showTools:import.meta.env.PLAYER_ONLY?null:()=>{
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
  if(!import.meta.env.PLAYER_ONLY)$('#hide').addEventListener('click',rememberTools);
  base.bindFeedback();
  const reveal=$('#resultNow');
  prompts(type).cue(reveal,'點一下看結果');
  let touch;
  reveal.onpointerdown=e=>{
    touch=e.isPrimary&&e.button===0?e:null;
    if(touch)reveal.setPointerCapture(e.pointerId);
  };
  reveal.onpointermove=e=>{
    if(touch&&Math.hypot(e.clientX-touch.clientX,e.clientY-touch.clientY)>10)touch=null;
  };
  reveal.onpointercancel=reveal.onlostpointercapture=()=>{touch=null;};
  reveal.onpointerup=e=>{
    if(touch?.pointerId===e.pointerId&&Math.hypot(e.clientX-touch.clientX,e.clientY-touch.clientY)<=10)api.reveal();
    touch=null;
  };
  reveal.onclick=e=>{if(!e.detail)api.reveal();};
  const refresh=reason=>{change(reason);api.invalidate();};
  if(import.meta.env.PLAYER_ONLY){
    document.body.classList.add('finish');
    prints.replaceChildren(panes[0].canvas);
  }else{
    pick=tune(refresh);
    mount(wide.matches&&!tools.hidden&&p.glyph==='-'&&new URLSearchParams(location.search).get('compare')==='1');
  }
  prepare();
  frame.tabIndex=-1;
  for(const [i,b] of entries.entries()){
    for(const e of ['pointerenter','pointerdown','focus'])b.addEventListener(e,()=>{hover=i;});
    b.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')hover=-1;});
    for(const e of ['pointerleave','pointercancel','blur'])b.addEventListener(e,()=>{if(hover===i)hover=-1;});
    b.addEventListener('pointerdown',()=>{pressed=i;});
    b.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key))pressed=i;});
    for(const name of ['pointerleave','pointerup','pointercancel','keyup','blur'])b.addEventListener(name,()=>{pressed=-1;});
    b.onclick=()=>{if(!api.locked()&&!api.gestures.holding())api.to(b.dataset.enter);};
  }
  window.addEventListener('blur',()=>{hover=pressed=-1;shot.pointer.set(-1000,-1000);});
  function aim(e){
    if(!api.table.home)return;
    if(!import.meta.env.PLAYER_ONLY&&compare&&enhanced()&&shot.bounds){
      const pane=e.target.closest('#prints button');
      hover=-1;
      if(pane&&!['pointercancel','pointerleave'].includes(e.type)){
        const r=pane.getBoundingClientRect(),x=(e.clientX-r.x)*480/r.width,y=(e.clientY-r.y)*720/r.height;
        const [left,mid,right]=shot.bounds;
        if(x>=left&&x<=right&&y>=shot.top-6&&y<=shot.y+32)hover=Number(x>=mid);
      }
    }
    if(p.aim==='zones'||!p.spot)return;
    const r=panes[0].canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width;
    if(e.type==='pointerleave'||e.type==='pointercancel'||e.type==='pointerup'&&e.pointerType!=='mouse'){
      shot.pointer.set(-1000,-1000);
    }else shot.pointer.set(480*(x%1),720*(r.bottom-e.clientY)/r.height);
    api.invalidate();
  }
  for(const key of ['pointermove','pointerleave','pointerdown','pointerup','pointercancel'])frame.addEventListener(key,aim);
  if(!import.meta.env.PLAYER_ONLY){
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
  }
  skip.onclick=()=>{elapsed=1600;controls();frame.focus({preventScroll:true});};
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat||api.locked()||api.gestures.holding()||e.defaultPrevented)return;
    if(!api.table.home&&e.key==='Escape'){api.to('home');return;}
    if(e.target.closest('aside,button'))return;
    if(!skip.hidden&&['Enter',' '].includes(e.key)){e.preventDefault();skip.click();}
    if(!import.meta.env.PLAYER_ONLY&&e.key==='Escape'&&compare){mount(false);refresh('single');}
  });
  restart();
}
export function update(info){
  quiet.update(info);
  const {pan,home,s,locked}=info;
  $('#resultNow').hidden=!enhanced()||!s.finishNow||home||!!pan;
  shop.dataset.stop=pan?'moving':home?'home':s.station;
  shop.inert=home||!!pan;
  $('h1').hidden=!home||!!pan;
  for(const b of entries)b.disabled=locked||!home;
  if(locked){hover=pressed=-1;shot.pointer.set(-1000,-1000);}
  for(const id of ['#files','#mute','#cross'])$(id).hidden=home||!!pan;
  $('#cross').disabled=home||locked;
  if(!import.meta.env.PLAYER_ONLY)$('#reveal').disabled=locked;
  if(moving&&!pan){
    if(home)restart(true);
    frame.focus({preventScroll:true});
  }
  if(!home&&compare)mount(false);
  moving=!!pan;last='';controls();
}
function compose(ctx,settings,source,alpha){
  const {title:face,field:background,ink,entry}=settings;
  ctx.clearRect(0,0,480,720);
  const glass=enhanced()&&settings.tube!=='t0'&&alpha>0&&p.glyph==='-';
  if((compare||glass)&&!p.noDesk)ctx.drawImage(source,0,0,480,720);
  if(!glass)resetGlass(ctx.canvas);
  if(p.glyph!=='-'){
    ctx.fillStyle='black';ctx.fillRect(0,0,480,720);
    inspect(ctx,face,p.glyph,p.cut,p.zoom);
    return;
  }
  ctx.save();
  ctx.globalAlpha=alpha;
  field(ctx,background,elapsed,shot.top,ink,settings.assortment);
  if(!p.noTitle){
    ctx.save();
    const scale=Math.min(1,(shot.top-18)/470);
    ctx.translate(Math.round(240-240*scale),Math.round((shot.top-460*scale)/2));
    ctx.scale(scale,scale);
    sign(ctx,face,p.cut,elapsed,p.silhouette,ink);
    ctx.restore();
  }
  if(!p.noTitle)shot.labels.forEach((x,i)=>{
    const on=hover===i;
    const a=face==='c'?beat(elapsed,1300+i*130,1470+i*130):1;
    ctx.globalAlpha=alpha*a;
    if(letters[entry])phosphor(ctx,settings,i,x,shot.y,shot.levels[i],pressed===i,
      entries[i].matches(':focus-visible')&&!document.body.hasAttribute('data-touch'));
    else entrance(ctx,entry,i,on,x,shot.y);
  });
  ctx.restore();
  if(glass)optics(renderer,ctx,settings,alpha);
}
export function advance(now,dt,state){
  let dirty=base.advance(now,dt,state,!!state.overview);
  if(shot.focus!==hover){shot.focus=hover;dirty=true;}
  if(enhanced()&&state.overview){
    const focus=letters[p.entry]?'dots':'legacy';
    if(frame.dataset.focus!==focus)frame.dataset.focus=focus;
    for(let i=0;i<2;i++){
      const d=Number(i===hover)-shot.levels[i];
      if(d){
        shot.levels[i]+=Math.sign(d)*Math.min(Math.abs(d),reduced.matches?1:dt/(hover<0?180:160));
        dirty=true;
      }
    }
  }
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
  const source=compare||enhanced()?$('#shop figure:not([hidden]) canvas'):null;
  const animatedField=!p.black&&!['b','still'].includes(p.field);
  const time=(compare||animatedField||p.title==='a'||p.title.startsWith('d')||elapsed<=1700)&&p.glyph==='-';
  const key=[shot.id,alpha,hover,pressed,window.devicePixelRatio,...shot.levels,enhanced()?exposure:0,time?elapsed:'still'].join();
  if(last===key&&(!compare||enhanced()))return dirty;
  last=key;
  if(!import.meta.env.PLAYER_ONLY&&!tools.hidden)$('#clock').textContent=Math.round(elapsed)+'ms';
  if(!import.meta.env.PLAYER_ONLY&&compare){
    const views=options(p);
    panes.forEach((ctx,i)=>compose(ctx,{...p,...views[i]},source,1));
  }else compose(panes[0],p,source,alpha);
  return dirty;
}
