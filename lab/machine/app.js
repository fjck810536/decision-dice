import {studio} from './render.js';
import {signed} from './print.js';
import {createTake,release} from '../take.js';
import {SessionState} from '../../src/state/session-state.js';
import {audioEngine as audio} from '../../src/audio/audio-engine.js';
import {icon} from '../kit/parts.js';

const $=s=>document.querySelector(s);
const refined=document.body.hasAttribute('data-refine');
const {names,profiles,tuning,finish,initial}=refined?await import('./refine/edition.js'):await import('./tune.js');
const root=$('#machines'),session=new SessionState();
const kinds=Object.keys(session.diceCounts);
const phases={boot:'開機',setup:'選骰',ready:'待命',rolling:'擲骰中',individual:'個別點數',sum:'小計',printing:'出紙中',result:'合計',details:'明細',pool:'骰池'};
const actions={dial:'選骰旋鈕',sub:'數量減少',add:'數量增加',down:'調整值減少',up:'調整值增加',fire:'確認',paper:'查看明細',screen:'檢查骰池'};
const red={setup:'確認骰池',ready:'擲骰',result:'再擲一次',details:'返回',pool:'返回'};
const hints={
  boot:'吉成電機　·　JC-88',
  setup:'轉旋鈕選骰　·　上排改數量　·　下排改調整值',
  ready:'按紅鍵擲骰　·　轉旋鈕可返回設定',rolling:'實體骰盤運作中',
  individual:'讀取每顆骰的點數',sum:'計入調整值',printing:'正在列印結果',
  result:'點紙條看明細　·　按紅鍵再擲一次',details:'轉旋鈕翻頁　·　按紅鍵返回',pool:'點螢幕或紅鍵返回'
};
const defaultMode=initial||'c2';
let mode=new URL(location.href).searchParams.get('view')||defaultMode;
if(![...profiles,'all'].includes(mode))mode=defaultMode;
let muted=false,paused=false,locked=refined||matchMedia('(prefers-reduced-motion:reduce)').matches;
let take=null,rolling=false,position=0,last=performance.now(),elapsed=0,dirty=true;
let selected=kinds.indexOf('d6'),returnTo='setup',pointer=null,noticeTimer,warningTimer,live=false;
const state={phase:'boot',boot:0,kind:'D6',turn:selected,page:0,feed:0,frame:-1,pressed:'',blink:false};
const rows={};
function notice(msg){
  $('#notice').textContent=msg;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('#notice').textContent='',2700);
}
const prefs=tuning($('#panel'),()=>{dirty=true;},notice);
const model=studio(()=>{
  $('#loading').hidden=false;
  $('#loading').textContent='顯示器中斷，請重新整理。';
},finish);
const showing=()=>mode==='all'?profiles:[mode];
const reviewing=()=>['rolling','individual','sum','printing','result'].includes(state.phase);
const canSeek=()=>!!take?.result&&(reviewing()||(refined&&state.phase==='setup'));
const pageTime=650;
const readTime=()=>Math.ceil((state.roll?.dice.length||1)/5)*pageTime;
const printStart=()=>readTime()+410;
const end=()=>take.duration+printStart()+1000;
function enabled(id){
  if(!red[state.phase])return false;
  if(id==='paper')return state.phase==='result';
  if(id==='screen'||id==='fire')return true;
  if(state.phase==='pool')return false;
  if(state.phase==='details')return id==='dial';
  return true;
}

function initScenes(){
  for(const id of profiles){
    const fig=document.createElement('figure');
    fig.innerHTML=`<figcaption><b>${refined?'C3-':''}${id.toUpperCase()}</b> ${names[id]}<small></small></figcaption>
      <div class="glass"><canvas aria-label="${names[id]} 吉成電機 JC-88"></canvas></div><div></div>`;
    root.append(fig);
    const surface=fig.querySelector('.glass');
    const buttons={};
    for(const [action,name] of Object.entries(actions)){
      const b=document.createElement('button');
      b.dataset.control=action;b.setAttribute('aria-label',name);
      b.onclick=e=>{if(!e.detail)act(action);};
      surface.append(b);buttons[action]=b;
    }
    rows[id]={fig,surface,buttons,canvas:fig.querySelector('canvas'),next:0};
    attach(surface,id);
  }
}
function changeMode(m){
  mode=m;
  document.body.classList.toggle('compare',mode==='all');
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',mode===b.dataset.mode);
  for(const k of profiles)rows[k].fig.hidden=!showing().includes(k);
  if(mode!=='all')prefs.target(mode);
  prefs.layout?.(mode);
  dirty=true;
}
function samplePool(){
  state.kind=kinds[selected].toUpperCase();
  state.count=session.diceCounts[kinds[selected]];
  state.mod=session.diceModifier;
  state.total=Object.entries(session.diceCounts).reduce((n,[k,v])=>n+v*(k==='d100'?2:1),0);
  state.counts=Object.values(session.diceCounts);
  state.pool=session.getDicePool().map(d=>d.count+d.type.toUpperCase()).join(' + ');
}
function status(){
  const {phase,kind,mod,count,pool,roll}=state;
  const ok=canSeek();
  if(refined){
    for(const b of document.querySelectorAll('[data-still]')){
      b.disabled=!ok;
      b.setAttribute('aria-pressed',ok&&b.dataset.still===phase);
    }
    $('#lock').textContent=locked?'固定鏡位':'擲骰推鏡';
    $('#lock').title=locked?'切換至擲骰推鏡':'切換至固定鏡位';
  }
  for(const id of ['seek','prev','next','replay'])$('#'+id).disabled=!ok;
  $('#play').innerHTML=icon(paused||phase==='result'?'play':'pause');
  $('#play').setAttribute('aria-label',phase==='result'?'重播擲骰':paused?'繼續':'暫停');
  $('#lock').setAttribute('aria-pressed',locked);
  $('#mute').setAttribute('aria-pressed',muted);
  $('#mute').innerHTML=icon(muted?'muted':'sound');
  const detail=phase==='result'||phase==='details';
  $('#phase').textContent=phases[phase]+(detail?' '+roll.total:'');
  $('#pool').textContent=(pool||'空')+' '+signed(mod);
  $('#pool').title=$('#pool').textContent;
  $('#announce').textContent=detail?
    '合計 '+roll.total+'，'+roll.dice.map(d=>d.type+' '+d.value).join('，'):
    phases[phase]+'，'+kind+' '+count+' 顆，調整值 '+mod;
  root.dataset.phase=phase;
  root.dataset.kind=kind;
  root.dataset.total=String(state.total);
  root.dataset.score=String(roll?.total??'');
  for(const r of Object.values(rows)){
    r.surface.nextElementSibling.textContent=phase==='setup'&&!count?
      kind+' 目前是 0 顆　·　按上排 ＋ 加入骰池':hints[phase];
    r.buttons.fire.setAttribute('aria-label',red[phase]||phases[phase]);
    for(const [k,b] of Object.entries(r.buttons))b.disabled=!enabled(k);
  }
  dirty=true;
}
function audioState(){audio.setMuted(muted||paused||(rolling&&!live));}
async function sound(type){
  if(!await audio.unlock())return;
  const c=audio.context;
  const patterns={
    dial:[1460,475],fire:[177,74,105],key:[519,224],power:[440,880,665],
    print:[760,935,606,895,715,913,706,786],ready:[640,960],stop:[289,181],coin:[1175,1568]
  };
  const notes=patterns[type];
  for(const [i,hz] of notes.entries()){
    const osc=c.createOscillator(),gain=c.createGain();
    const long=['power','ready','coin'].includes(type);
    const t=c.currentTime+i*(type==='print'?.09:long?.07:.026);
    osc.type=long?'sine':type==='fire'?'triangle':'square';
    osc.frequency.setValueAtTime(hz,t);
    if(!long)osc.frequency.exponentialRampToValueAtTime(hz*.38,t+.032);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(type==='fire'?.22:long?.06:.038,t+.002);
    gain.gain.exponentialRampToValueAtTime(.0001,t+(long?.136:.045));
    osc.connect(gain).connect(audio.master);osc.start(t);osc.stop(t+.16);
  }
}
function pause(on){
  paused=on;
  if(on&&rolling)live=false;
  last=performance.now();audioState();status();
}
function discard(){
  model.detach();release(take);take=null;
  state.feed=0;state.roll=null;state.frame=-1;position=0;
  $('#seek').value=0;
}
function setPosition(ms,quiet=false){
  const previous=state.phase;
  const done=!!take?.result;
  position=done?Math.max(0,Math.min(ms,end())):Math.min(ms,take?.duration||0);
  const t=position-(take?.duration||0);
  state.phase=!done||t<0?'rolling':t<readTime()?'individual':t<printStart()?'sum':position<end()?'printing':'result';
  state.batch=state.phase==='individual'?Math.floor(t/pageTime):0;
  state.feed=Math.max(0,Math.min(1,Math.floor((t-printStart())/83)/12));
  if(state.phase==='result')state.feed=1;
  if(state.phase!==previous){
    if(!quiet&&!paused){
      if(state.phase==='printing')void sound('print');
      if(state.phase==='result')void sound('coin');
    }
    status();
  }
  if(done)$('#seek').value=Math.round(1000*position/end());
}
async function start(){
  if(rolling||!state.total)return;
  discard();rolling=live=true;
  state.phase='rolling';state.page=0;pause(false);
  try{
    take=await createTake($('#source'));
    // Keep extra samples for the 18 and 24 fps profiles, with no change to physics.
    take.engine.renderer.renderInterval=1000/24;
    await take.record(session.getDicePool(),session.diceModifier,()=>{
      if(live)position=take.duration;
    });
    state.roll=take.result;
    rolling=false;audioState();
    if(live)setPosition(take.duration);
    status();
  }catch(err){
    console.error(err);rolling=false;discard();
    state.phase='setup';pause(false);notice('骰盤暫時無法啟動，請檢查網路與 WebGL。');
  }
}
function warn(text,label){
  notice(text);state.warning=label;
  clearTimeout(warningTimer);warningTimer=setTimeout(()=>{state.warning='';dirty=true;},1100);
  void sound('stop');dirty=true;
}
let liftTimer;
function press(id){
  clearTimeout(liftTimer);
  state.pressed=id;dirty=true;
}
function lift(){
  clearTimeout(liftTimer);
  liftTimer=setTimeout(()=>{state.pressed='';dirty=true;},96);
}
function act(id,dir=1){
  if(!enabled(id))return;
  if(paused)pause(false);
  if(id!=='dial'){press(id);lift();}
  const phase=state.phase;
  if(phase==='details'||phase==='pool'){
    if(id==='dial'){
      const n=Math.ceil(state.roll.dice.length/3);
      state.page=((state.page+dir)%n+n)%n;void sound('dial');
    }else {state.phase=returnTo;void sound('key');}
    return status();
  }
  if(id==='screen'||id==='paper'){
    returnTo=phase;state.page=0;state.phase=phase==='result'?'details':'pool';
    void sound('key');return status();
  }
  if(id==='fire'){
    if(!state.total)return warn('請先增加一顆骰子','空');
    if(phase==='setup'){
      state.phase='ready';void sound('ready');status();
    }else{void sound('fire');void start();}
    return;
  }
  if(take)discard();
  state.phase='setup';state.warning='';
  const key=kinds[selected];
  if(id==='dial'){
    selected=((selected+dir)%kinds.length+kinds.length)%kinds.length;
    void sound('dial');
  }else if(id==='up'||id==='down'){
    const next=state.mod+(id==='up'?1:-1);
    if(Math.abs(next)>99)warn('調整值限於 −99 到 +99','上限');
    else{session.setDiceModifier(next);void sound('key');}
  }else{
    if(id==='add'&&state.total+(key==='d100'?2:1)>50)warn('單次最多 50 個物理骰體','已滿');
    else if(id==='sub'&&state.count===0)warn('這款目前是 0 顆','空');
    else{session.setDieCount(key,state.count+(id==='add'?1:-1));void sound('key');}
  }
  samplePool();status();
}

function attach(surface,slot){
  function hit(e){
    const b=surface.getBoundingClientRect();
    if(refined)model.view(0,prefs.get(slot).camera);
    return model.pick((e.clientX-b.x)/b.width,(e.clientY-b.y)/b.height,b.width,b.height,enabled);
  }
  surface.addEventListener('pointerdown',e=>{
    if(pointer||e.button!==0)return;
    void audio.unlock();
    const id=hit(e);if(!id)return;
    pointer={id,x:e.clientX,y:e.clientY,num:e.pointerId,steps:0,drag:false};
    surface.setPointerCapture(e.pointerId);
    press(id);
  });
  surface.addEventListener('pointermove',e=>{
    if(!pointer){
      if(e.pointerType==='mouse')surface.style.cursor=hit(e)?'pointer':'default';
      return;
    }
    if(pointer.num!==e.pointerId||pointer.id!=='dial')return;
    const x=e.clientX-pointer.x,y=pointer.y-e.clientY;
    const n=Math.trunc((Math.abs(x)>Math.abs(y)?x:y)/23);
    if(n!==pointer.steps){
      pointer.drag=true;
      act('dial',n-pointer.steps);
      pointer.steps=n;
    }
  });
  const cancel=()=>{pointer=null;lift();};
  surface.onpointercancel=cancel;
  surface.onlostpointercapture=cancel;
  surface.onpointerup=e=>{
    if(pointer?.num!==e.pointerId)return;
    const {id,drag}=pointer;
    cancel();
    if(!drag&&hit(e)===id)act(id);
  };
}
window.addEventListener('keydown',e=>{
  if($('#help').open)return;
  if(e.key==='Escape'){openPanel(false);prefs.closeShots?.();return;}
  if(e.target.closest('#panel,input,select,a'))return;
  if(e.code==='Space'&&e.target.closest('button'))return;
  const id={ArrowUp:'add',ArrowDown:'sub',ArrowLeft:'dial',ArrowRight:'dial','[':'down',']':'up',' ':'fire'}[e.key];
  if(id){
    e.preventDefault();
    if(!e.repeat||id!=='fire')act(id,e.key==='ArrowLeft'?-1:1);
  }
});
function openPanel(on){
  if(on)prefs.closeShots?.();
  document.body.classList.toggle('tuning',on);$('#tune').setAttribute('aria-expanded',on);
  if(on&&refined&&!$('#lcd-controls').hidden)$('#panel').scrollTop=0;
  dirty=true;
}
$('#close').onclick=()=>openPanel(false);
$('#tune').onclick=()=>openPanel(!document.body.classList.contains('tuning'));
$('#guide').onclick=()=>$('#help').showModal();
$('#dismiss').onclick=()=>$('#help').close();
$('#mute').onclick=()=>{muted=!muted;audioState();status();if(!muted)void sound('power');};
$('#lock').onclick=()=>{locked=!locked;status();};
for(const b of document.querySelectorAll('nav [data-mode]'))b.onclick=()=>changeMode(b.dataset.mode);
for(const id of ['prev','next','play','replay'])$('#'+id).innerHTML=icon(id);
function replay(){if(canSeek()){setPosition(0,true);pause(false);}}
$('#replay').onclick=replay;
$('#play').onclick=()=>state.phase==='result'?replay():pause(!paused);
$('#seek').oninput=e=>{if(canSeek()){pause(true);setPosition(Number(e.target.value)*end()/1000,true);}};
function step(dir){
  pause(true);
  const points=[...take.frames.map(f=>f.ms),
    ...Array.from({length:readTime()/pageTime},(_,i)=>take.duration+(i+1)*pageTime),
    ...Array.from({length:13},(_,i)=>take.duration+printStart()+i*83),end()];
  const ms=dir>0?points.find(t=>t>position+.05):points.findLast(t=>t<position-.05);
  setPosition(ms??position,true);dirty=true;
}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
// Keep the last real take available while inspecting the pre-roll setup.
// Changing the pool or starting a new throw still discards the old take.
for(const b of document.querySelectorAll('[data-still]'))b.onclick=()=>{
  if(!canSeek())return;
  locked=true;
  pause(true);
  if(b.dataset.still==='setup'){
    state.phase='setup';state.feed=0;position=0;$('#seek').value=0;
  }else setPosition(take.duration+(b.dataset.still==='printing'?printStart()+6*83:0),true);
  status();
};
window.addEventListener('resize',()=>{dirty=true;});

// Tie the camera to each recorded moment, including pauses and reverse steps.
function ease(ms){
  const x=Math.max(0,Math.min(1,ms/410));
  return x*x*(3-2*x);
}
function tick(now){
  const delta=Math.max(0,now-last);last=now;
  if(!paused){
    elapsed+=delta;
    if(state.phase==='boot'){
      state.boot=1+Math.floor(elapsed/225);
      if(elapsed>=840){state.phase='setup';status();}
    }
    if(reviewing()&&state.phase!=='result'&&(!live||!rolling))setPosition(position+delta);
    const turn=state.phase==='details'?state.page%kinds.length:selected;
    if(turn!==state.turn){
      state.turn=Math.abs(turn-state.turn)<.005?turn:state.turn+(turn-state.turn)*Math.min(1,delta/65);
      dirty=true;
    }
    const blink=Math.floor(elapsed/520)%2===0;
    if(blink!==state.blink&&red[state.phase])dirty=true;
    state.blink=blink;
  }
  const animated=state.phase==='boot'||(reviewing()&&state.phase!=='result');
  const due=showing().filter(id=>dirty||(!paused&&animated&&now>=rows[id].next-1));
  if(due.length){
    const zoom=locked||!take?0:ease(position)*(1-ease(position-take.duration));
    const frame=state.phase==='setup'||state.phase==='ready'||state.phase==='pool'?null:take?.at(position);
    state.frame=frame?.ms??-1;
    model.pose(frame,take);
    for(const id of due){
      const p=prefs.get(id),r=rows[id];
      model.view(zoom,p.camera);
      const interval=1000/p.fps;
      if(now>=r.next-1)r.next=r.next>now-interval?r.next+interval:now+interval;
      model.draw(r.canvas,p,state);
      if(refined)r.canvas.classList.toggle('enlarge',r.canvas.clientWidth>p.width);
      r.fig.querySelector('small').textContent=(p.camera?p.camera.toUpperCase()+'  ·  ':'')+p.width+' px  /  '+p.fps+' fps';
      for(const c of model.projected(r.surface.clientWidth,r.surface.clientHeight)){
        Object.assign(r.buttons[c.id].style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});
      }
    }
    prefs.thumbnails?.(model,state,paused);
    dirty=false;
    $('#loading').hidden=true;
  }
  requestAnimationFrame(tick);
}
initScenes();samplePool();changeMode(mode);status();tick(last);
