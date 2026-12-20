import { feedback } from './kit/feedback.js';
import { audioEngine as audio } from '../src/audio/audio-engine.js';
import { SessionState } from '../src/state/session-state.js';
import { icon, bindActions, key } from './kit/parts.js';
import { settings } from './kit/preferences.js';
import { ready, furnish } from './artwork.js';
import { countBodies, renderUnit, styleUnit, updateValues } from './views.js';
import { createTake, release } from './take.js';

const $=s=>document.querySelector(s);
const bench=$('#bench');
const phases={home:'首頁',pressed:'按下',setup:'選骰',ready:'待機',rolling:'運作',individual:'個別點數',sum:'小計',result:'結算',error:'錯誤'};
const ids=Object.keys(phases);
const skins=['a','b'];
const state={phase:'home',pressed:false,counts:new SessionState().diceCounts,mod:0,roll:null};
const phone=matchMedia('(max-width:740px)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let view=phone.matches?'a':'both', muted=false, paused=false;
let take=null, loading=false, position=0, lastTick=0, raf=0, noticeTimer, run=0;
let runSkin='a', scale=1, live=false;
const units={};
let params;
function notify(text){
  $('#notice').textContent=text;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',2800);
}

furnish();
for(const skin of skins){
  const card=document.createElement('section');
  card.className='specimen';
  const shop=skin==='a';
  const title=shop?'舊店裡的決策器':'年代不明的私人軟體';
  card.innerHTML=`<header><b>${skin.toUpperCase()}</b>${title}<small>${shop?'JC–88':'DECIDE.EXE'}</small></header>
    <article class="unit ${skin}" aria-label="${title}" data-skin="${skin}"></article>`;
  bench.append(card);
  units[skin]=card.querySelector('article');
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
$('#state').innerHTML=Object.entries(phases).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');

function paint(force=false){
  if (!['rolling','individual','sum','result'].includes(state.phase))return;
  const visible=skins.filter(skin=>!units[skin].parentElement.hidden);
  take?.paint(position,visible.map(skin=>({canvas:units[skin].querySelector('.roll-frame'),params:params[skin]})),force);
}
const panel=$('#panel');
const prefs=settings(panel, next=>{
  params=next;
  const nextScale=params[runSkin].speed/100;
  if(take?.result && position>=take.duration){
    position=take.duration+(position-take.duration)*nextScale/scale;
    scale=nextScale;
    timecode();
  }else scale=nextScale;
  for(const skin of skins)styleUnit(units[skin],skin,params[skin]);
  paint(true);
},notify,'decision-dice:lab:v1');
panel.insertAdjacentHTML('beforeend','<a class="gallery" href="./kit/" target="_blank" rel="noopener">獨立試玩共用元件 ↗</a>');
params=prefs.initial;
function selectView(v){
  view=v;
  bench.dataset.view=view;
  // Showing a hidden specimen must not restart its reveal or shrink its hit area.
  for(const result of bench.querySelectorAll('.settle'))result.dataset.revealed='true';
  for(const btn of document.querySelectorAll('[data-view]:is(button)'))btn.setAttribute('aria-pressed',btn.dataset.view===view);
  for (const skin of skins) units[skin].parentElement.hidden=view!=='both'&&skin!==view;
  if(view!=='both')prefs.select(view);
  paint(true);
}
phone.addEventListener('change',()=>selectView(phone.matches?'a':'both'));
$('#views').onclick=e=>{
  const btn=e.target.closest('button');
  if(btn)selectView(btn.dataset.view);
};
function openPanel(open) {
  panel.hidden=!open;
  document.body.classList.toggle('open',open);
  $('#tune').setAttribute('aria-expanded',open);
  if(open)$('#dismiss').focus();
  else $('#tune').focus();
}
$('#tune').onclick=()=>openPanel(panel.hidden);
$('#dismiss').onclick=()=>openPanel(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)openPanel(false);});
$('#linked').onclick=()=>notify('兩款連動，同一骰池、同一姿態。重播只回看，按「再擲一次」才會重新取值。');

function soundUI(){
  audio.setMuted(muted||paused||(loading&&!live));
  $('#mute').innerHTML=icon(muted?'muted':'sound');
  $('#mute').setAttribute('aria-pressed',muted);
  $('#mute').title=muted?'開啟音效':'靜音';
  $('#mute').setAttribute('aria-label',$('#mute').title);
}
$('#mute').onclick=()=>{muted=!muted;soundUI();if(!muted)void audio.playTestSound();};
async function cue(skin,finish=false){
  try{
    if(!await audio.unlock()||audio.isMuted)return;
    feedback(audio.context, audio.master, skin, finish);
  }catch {notify('音效目前無法使用');}
}

function render(){
  const focusSkin=bench.contains(document.activeElement)?document.activeElement.closest('.unit')?.dataset.skin:null;
  for(const skin of skins)renderUnit(units[skin],state,skin,params[skin]);
  if(focusSkin)units[focusSkin].querySelector('.primary:enabled')?.focus({preventScroll:true});
  $('#state').value=state.pressed?'pressed':state.phase;
  if(loading)bench.setAttribute('aria-busy','true');else bench.removeAttribute('aria-busy');
  paint(true);transport();
}
function updatePool(field,value) {
  const mod=field==='mod';
  const remaining=50-countBodies(state.counts);
  const max=mod?99:state.counts[field]+Math.floor(remaining/(field==='d100'?2:1));
  const clamped=Math.max(mod?-99:0,Math.min(max,Math.trunc(Number(value)||0)));
  if(mod)state.mod=clamped;
  else state.counts[field]=clamped;
  if(Number(value)>max)notify(mod?'調整值上限為 99':'每次最多 50 個物理骰體');
  for(const unit of Object.values(units))updateValues(unit,state);
  clearTake();transport();
}
function details(skin) {
  const dialog=document.createElement('dialog');
  dialog.className='breakdown '+skin;
  dialog.innerHTML=`<header><strong>擲骰明細</strong>${key('close',icon('close'),'','aria-label="關閉明細"')}</header>
    ${state.roll.dice.map(d=>`<div><span>${d.type.toUpperCase()} ${d.componentResults?d.componentResults[0].displayValue.toString().padStart(2,'0')+' + '+d.componentResults[1].digit:''}</span><b>${d.value}</b></div>`).join('')}
    <div>小計<b>${state.roll.subtotal}</b></div><div>調整值<b>${state.mod}</b></div><div>合計<b>${state.roll.total}</b></div>`;
  document.body.append(dialog);
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
}
bindActions(bench,(action,el)=>{
  const skin=el.closest('.unit').dataset.skin;
  const {field,delta}=el.dataset;
  void cue(skin);
  if(action==='input'||action==='step'){
    const current=field==='mod'?state.mod:state.counts[field];
    updatePool(field,action==='input'?el.value:current+Number(delta));
  }else if(action==='roll'){
    if(!loading)void roll(skin);
  }else if(action==='details')details(skin);
  else go(({start:'setup',arm:'ready'})[action]||action,skin);
});

function clearTake(){
  ++run; loading=false;position=0;
  cancelAnimationFrame(raf);
  release(take);take=null;state.roll=null;
}
function setPaused(value){
  paused=value;
  if(value&&loading)live=false;
  document.body.classList.toggle('paused',paused);
  soundUI();lastTick=performance.now();
  transport();
}
const reviewing=()=>['rolling','individual','sum','result'].includes(state.phase);
function markers(){
  const ms=take?.duration||0;
  return {rolling:0,individual:ms,sum:ms+520*scale,result:ms+910*scale};
}
function transport(){
  const movie=reviewing() && !!take?.result;
  $('#play').innerHTML=icon(paused||state.phase==='result'?'play':'pause');
  $('#play').title=state.phase==='result'?'重播':paused?'繼續':'暫停動畫';
  $('#play').setAttribute('aria-label',$('#play').title);
  $('#prev').disabled=$('#state').value==='home';
  $('#next').disabled=state.phase==='error';
  $('#seek').disabled=!movie;
  timecode();
}
function timecode(){
  const end=markers().result;
  $('#seek').value=reviewing()?Math.round(position/end*1000):0;
  $('#clock').textContent=(reviewing()?position/1000:0).toFixed(1).padStart(4,'0');
}

function seek(ms) {
  const points=markers();
  position=Math.max(0,Math.min(ms,points.result));
  const phase=!take?.result?'rolling':Object.keys(points).findLast(k=>points[k]<=position);
  if(phase!==state.phase){
    state.phase=phase;render();
    if(phase==='result'&&!paused)void cue(runSkin,true);
  }else paint();
  timecode();
}
function tick(now) {
  if(!reviewing()||paused||state.phase==='result')return;
  const nextTime=position+Math.max(0,now-lastTick);
  lastTick=now;
  seek(take?.result?nextTime:Math.min(nextTime,take?.duration||0));
  if(state.phase!=='result')raf=requestAnimationFrame(tick);
}
function resume(){
  setPaused(false);cancelAnimationFrame(raf);
  if(reviewing())raf=requestAnimationFrame(tick);
}

async function roll(skin,preview=null) {
  if(!countBodies(state.counts))return go('setup');
  clearTake();
  const token=run;
  runSkin=skin;scale=params[skin].speed/100;
  loading=true;live=true;state.pressed=false;state.phase='rolling';
  setPaused(false);render();
  try{
    const fresh=await createTake($('#source'));
    if(run!==token){release(fresh);return;}
    take=fresh;
    const pool=Object.entries(state.counts).filter(([,count])=>count).map(([type,count])=>({type,count}));
    await take.record(pool,state.mod,()=>{
      if(live){
        position=take.duration;paint();timecode();
      }
    });
    if(token!==run)return;
    state.roll=take.result;loading=false;
    bench.removeAttribute('aria-busy');
    soundUI();
    if(preview){
      setPaused(true);
      seek(preview==='rolling'?take.duration*.46:markers()[preview]);
    } else if(live){
      seek(take.duration);resume();
    }
    transport();
  }catch(error){
    if(token!==run)return;
    console.error(error);
    clearTake();setPaused(false);
    state.phase='error';render();
  }
}

function go(phase,skin=view==='b'?'b':'a') {
  if(!countBodies(state.counts)&&!['home','setup','pressed','error'].includes(phase)){
    notify('請先選一顆骰子');phase='setup';
  }
  if (phase in markers()) {
    if(loading){notify('記錄擲骰姿態中，稍後可逐格查看');$('#state').value=state.phase;return;}
    if(!take?.result){
      if(phase!=='rolling')notify('先擲一次，再停在選定階段');
      return void roll(skin,phase);
    }
    setPaused(true);state.pressed=false;
    seek(phase==='rolling'?take.duration*.46:markers()[phase]);
    return;
  }
  if(loading)clearTake();
  setPaused(false);
  state.pressed=phase==='pressed';
  state.phase=state.pressed?'home':phase;
  render();
}
function replay(){
  if(reviewing()&&take?.result){
    seek(0);resume();return;
  }
  if(loading){notify('擲骰完成後即可重播');return;}
  setPaused(false);
  for(const unit of Object.values(units))for(const motion of unit.getAnimations({subtree:true}))motion.currentTime=0;
}
$('#state').onchange=e=>go(e.target.value);
$('#first').onclick=()=>go('home');
$('#prev').onclick=()=>go(ids[ids.indexOf($('#state').value)-1]);
$('#next').onclick=()=>go(ids[ids.indexOf($('#state').value)+1]);
$('#play').onclick=()=>{
  if(state.phase==='result')return replay();
  if(paused)resume();else setPaused(true);
};
$('#seek').oninput=e=>{
  const target=Number(e.target.value)*markers().result/1000;
  setPaused(true);seek(target);
};
$('#replay').onclick=replay;
render();selectView(view);soundUI();setPaused(reduced.matches);
ready.then(()=>{if(state.phase==='home')render();}).catch(()=>notify('首頁物件未載入，請重新整理'));
