import {studio} from '../render.js';
import {movement} from '../controls/operation.js';
import profile from '../controls/profile.json';
import {icon} from '../../kit/parts.js';
import {stationery} from '../../kit/papers.js';
import {audioEngine as audio} from '../../../src/audio/audio-engine.js';
import {deskFinish} from './room.js';
import {letterhead} from './ink.js';
import {Ledger,number,nameAt,poolText,bodies,kinds,documentFor,signed} from './ledger.js';
import {sound,player,reduced} from './play.js';
import {controls} from './gestures.js';
import {loadEngine} from '../../take.js';

const $=s=>document.querySelector(s);
const shop=$('#shop'),guide=$('#guide'),ledger=new Ledger();
const params=new URLSearchParams(import.meta.env.PLAYER_ONLY?'':location.search);
const hasHome=document.body.hasAttribute('data-home');
const edition=import.meta.env.PLAYER_ONLY||document.body.hasAttribute('data-cover')?await import('../cover/edition.js'):
  hasHome?await import('../home/edition.js'):
  document.body.hasAttribute('data-relief')?await import('../relief/edition.js'):
  document.body.hasAttribute('data-quiet')?await import('../quiet/edition.js'):null;
if(edition&&!params.has('method'))ledger.session.setChoiceMethodOverride('slot');
const titles={a:'老式叫號機',b:'綠色映像管',c:'複合式抽獎機'};
const buttons=[...document.querySelectorAll('[data-view]')];
let view=!hasHome&&buttons.some(b=>b.dataset.view===params.get('view'))?params.get('view'):'a';
const station=params.get('station')==='dice'?'dice':'choice';
if(['dice','slot'].includes(params.get('method')))ledger.session.setChoiceMethodOverride(params.get('method'));
function make(station,turn){
  const s={passive:!!edition,station,turn,turnTarget:turn,phase:'setup',feed:0,frame:null,pull:0,pullTarget:0,
    reel:1,prior:1,travel:0,lower:0,stopAt:0,pressed:'',blink:false};
  s.advance=movement(s);return s;
}
const table={station,position:Number(station==='choice'),dice:make('dice',2),choice:make('choice',3)};
// The overview is a camera stop. The selected machine and its ticket stay
// live behind it, even when we return to the same machine via the clip.
if(hasHome)Object.assign(table,{home:true,overview:1,position:.5});
const current=()=>table[table.station];
const finish=deskFinish(edition?.finish);
const model=studio(()=>notice('顯示器中斷，請重新整理。'),finish);
const rows={};
let dirty=true,playing=false,pan=null,last=performance.now(),next=0,timer;
const invalidate=()=>{dirty=true;};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const wrap=diff=>((diff%7)+10)%7-3;
// Fetch modules during the walk. Only a real throw constructs a DiceEngine.
let warming;
function warm(station){
  if(!edition?.direct?.()||station==='home'||(station==='choice'&&table.choice.mixed))return;
  warming??=loadEngine().catch(()=>{warming=null;});
}
function notice(text){
  if(edition)return edition.notice(text);
  $('#notice').textContent=text;
  clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',2450);
}
function sync(){
  const {dice:d,choice:c}=table;
  const {session:s,plan}=ledger;
  const pool=s.getDicePool();
  Object.assign(d,{kind:ledger.kind.toUpperCase(),count:s.diceCounts[ledger.kind],
    counts:Object.values(s.diceCounts),mixed:ledger.mixed,pool:poolText(pool),
    total:bodies(pool),mod:s.diceModifier});
  d.turnTarget+=wrap(ledger.selected-d.turnTarget);
  Object.assign(c,{kind:plan.dice.die.toUpperCase(),count:s.choiceCount,turnTarget:s.choiceCount,
    total:s.choiceCount,mixed:plan.method==='slot',suggestSlot:plan.recommended==='slot'});
  if(!table.home&&(table.station==='dice'||!c.mixed)){
    warm(table.station);
    finish.specimens().then(invalidate).catch(()=>notice('無法載入骰子，請檢查連線。'));
  }
}
sync();
table.choice.cover=Number(table.choice.mixed);

function returned(){
  current().reading=false;current().lifted=false;table.unfiled=false;notify();
}
const paper=edition?edition.createReader({noise:sound,onClose:returned,paperNoise:(action,kind)=>mechanics?.paper(action,kind)}):
  stationery({brand:'吉成電機',letterhead,footer:'吉凶自負',stamp:'存根',noise:sound,onClose:returned});
const locked=()=>!!(playing||pan||paper.open||guide?.open);
const mechanics=import.meta.env.PLAYER_ONLY||(params.get('audio')==='near'&&edition?.direct?.())
  ?await (await import('../../sound/near/live.js')).mount(audio):null;
const run=player(ledger,notify,mechanics);
const phases={rolling:'運作中',reject:'不計 · 重擲',number:'中選號碼',name:'中選項目',
  printing:'出紙中',individual:'個別點數',sum:'小計',result:'已開單',pulling:'啟動',review:'重播'};
function labels(){
  const c=table.station==='choice',result=current().phase==='result';
  const legacy=edition?{}:{cross:c?'切換至擲骰機':'切換至選擇機',files:'抽出存根夾',
    query:result?'查詢明細':c?'查詢名單':'查詢骰池',screen:'液晶查詢'};
  return {...legacy,mode:c?'切換骰子與滾輪':'切換單擲與混擲',
    dial:c?'選項數量旋鈕':'選骰旋鈕',fire:c?'拉桿抽選':'擲骰',paper:'查看明細',
    ...(c?{list:'填寫選項'}:{sub:'數量減少',add:'數量增加',down:'調整值減少',up:'調整值增加'})};
}
function usable(id){
  if(locked()||(edition&&['screen','query'].includes(id)))return false;
  if(table.home)return id==='files';
  const s=current();
  if(id==='paper')return s.phase==='result';
  if(id==='fire')return s.total>0;
  if(id==='list')return s===table.choice;
  if(['add','sub','up','down'].includes(id))return s===table.dice;
  return true;
}
function visible(){
  return table.station==='dice'?['dice']:view==='all'?Object.keys(titles):[view];
}
function row(id){
  const fig=document.createElement('figure');
  fig.innerHTML='<figcaption><b></b><span></span><small>K2 · 18 FPS</small></figcaption><div class="glass"><canvas aria-hidden="true"></canvas></div>';
  fig.dataset.viewId=id;
  fig.querySelector('b').textContent=id==='dice'?'JC–88':'JC–89 '+id.toUpperCase();
  fig.querySelector('span').textContent=titles[id]||'擲骰裝置';
  shop.append(fig);
  return {fig,area:fig.querySelector('.glass'),canvas:fig.querySelector('canvas'),keys:{}};
}
for(const id of ['dice',...Object.keys(titles)])rows[id]=row(id);
function notify(){
  const s=current(),isChoice=s===table.choice,result=s.phase==='result';
  const active=visible();
  shop.dataset.station=s.station;shop.dataset.phase=s.phase;
  shop.dataset.mode=isChoice?(s.mixed?'slot':'dice'):(s.mixed?'mixed':'single');
  shop.dataset.serial=s.ticket?.serial??'';
  shop.dataset.count=s.count;
  shop.dataset.kind=s.kind;
  shop.dataset.pool=s.pool||'';
  shop.dataset.history=ledger.history.length;
  shop.classList.toggle('compare',active.length>1);
  for(const [id,r] of Object.entries(rows)){
    r.fig.hidden=!active.includes(id);
    if(r.fig.hidden)continue;
    for(const [action,text] of Object.entries(labels())){
      let key=r.keys[action];
      if(!key){
        key=document.createElement('button');key.dataset.control=action;
        key.onclick=e=>{if(!e.detail&&usable(action))act(action);};
        r.area.append(key);r.keys[action]=key;
      }
      key.setAttribute('aria-label',text);
      key.disabled=!usable(action);
      if(action==='mode')key.setAttribute('aria-pressed',s.mixed);
    }
  }
  for(const b of buttons){
    b.setAttribute('aria-pressed',isChoice&&b.dataset.view===view);
    b.disabled=!!pan||paper.open||guide?.open||(!isChoice&&playing);
  }
  if(!import.meta.env.PLAYER_ONLY)$('#play').disabled=locked()||!result||!!table.home;
  if(edition){
    table.history=ledger.history;
    edition.update({s,pan,locked:locked(),count:ledger.history.length,home:table.home});
  }else{
    $('#files').disabled=locked();
    $('#files b').textContent=number(ledger.history.length);
    $('#menu').disabled=playing||!!pan;
  }
  const desc=isChoice?s.count+' 選 1　'+(s.mixed?'滾輪':s.kind):(s.pool||'空池')+' '+signed(s.mod);
  $('#state').textContent=pan?(pan.target==='home'?'返回首頁':'換機中'):table.home?'首頁':result?(isChoice?'第 '+number(s.index)+' 號':'合計 '+s.roll.total):
    s.phase==='setup'?desc:phases[s.phase]||'準備中';
  $('#tip').textContent=pan?(edition?'':'吉成電機行'):table.home?'選擇一台機器，或翻閱存根':result?(isChoice?s.label:'點紙條查明細'):playing?desc:
    isChoice?'轉鈕選數量，拉桿抽選':s.total?'亮紅燈即可擲骰':'按 ＋ 加入骰子';
  table.choice.blocked=table.dice.blocked=locked();
  dirty=true;
}
const direct=()=>!!edition?.direct?.()&&!table.home;
function select(key){
  if(!direct()||locked()||current().phase!=='setup')return;
  if(!kinds.includes(key)){
    if(key==='mode'||current()===table.dice)return act(key);
    return act('dial',key==='add'?1:-1);
  }
  const index=kinds.indexOf(key);
  if(index===ledger.selected)return;
  if(!ledger.mixed){
    // A direct pick is atomic, even if the shortest arc crosses D100.
    const count=table.dice.count;
    if(key==='d100'&&count>25)return notice('D100 最多 25 顆，請先減少數量');
    ledger.session.setDieCount(ledger.kind,0);
    ledger.session.setDieCount(key,count);
  }
  if(mechanics)mechanics.turn(wrap(index-ledger.selected));else sound('dial');
  ledger.selected=index;sync();notify();
}
function slide(progress,commit){
  const from=Number(table.station==='choice');
  if(commit===undefined){
    if(!reduced.matches)table.position=from+(from?-1:1)*progress;
    shop.classList.add('tracking');
    invalidate();return;
  }
  shop.classList.remove('tracking');
  const end=commit?1-from:from;
  if(commit)warm(end?'choice':'dice');
  const distance=Math.abs(end-table.position);
  pan={from:table.position,to:end,target:end?'choice':'dice',start:performance.now(),far:0,
    duration:Math.max(95,Math.min(commit?450:240,450*distance))};
  if(commit)sound('cross');
  notify();
}
const gestures=controls({shop,current,mechanics,act,usable,invalidate,locked,model,direct,panelKey:edition?.panelKey,select,slide});
function reset(s){
  Object.assign(s,{phase:'setup',ticket:null,take:null,frame:null,events:null,roll:null,
    label:'',index:null,feed:0,reel:1,raw:null,batch:0,reading:false});
}
function to(target){
  if(locked())return;
  if(target===(table.home?'home':table.station))return notify();
  gestures.cancel();
  warm(target);
  const wide=target==='home';
  pan={from:table.position,to:wide ? .5 : Number(target==='choice'),target,start:performance.now(),
    far:table.overview||0,duration:wide||table.home?edition.duration():450};
  sound('cross');notify();
}
function restore(entry){
  ledger.restore(entry.setup);
  reset(table[entry.kind]);sync();
  to(entry.kind);notice('已照單設定　NO.'+number(entry.serial,4));
}
function history(single=false){
  if(edition){
    current().lifted=single;
    table.unfiled=!single;
    const items=single?[current().ticket]:ledger.history.slice();
    paper.read(items.map(documentFor),{origin:single?'ticket':'stack',
      changed:i=>ledger.differs(items[i].setup),restore:single?null:i=>restore(items[i])});
    return notify();
  }
  current().reading=true;
  const items=ledger.history.slice();
  const index=single?items.indexOf(current().ticket):0;
  // A parked machine can still show a ticket that aged out of the shared clip.
  if(index<0)items.splice(0,items.length,current().ticket);
  paper.read(items.map(documentFor),{index:Math.max(0,index),origin:single?'ticket':'stack',
    changed:i=>ledger.differs(items[i].setup),restore:i=>restore(items[i])});
  notify();
}
function settings(edit=false){
  const s=current(),setup=ledger.setup(s.station);
  s.reading=!edition;
  if(edit){
    paper.edit({title:'抽選登記表',values:setup.names.slice(0,s.count),placeholder:i=>'選項 '+(i+1),
      change(i,value){
        ledger.session.setChoiceLabel(i+1,value);
        if(s.ticket){reset(s);s.reading=!edition;}
      }});
  }else{
    const choice=s===table.choice;
    const lines=choice?Array.from({length:s.count},(_,i)=>[number(i+1),nameAt(setup,i+1),'name']):
      [...kinds.map((k,i)=>[k.toUpperCase(),'× '+s.counts[i]]),['調整',signed(s.mod)]];
    paper.read([{title:choice?'抽選名單':'骰池明細',code:choice?'JC-89':'JC-88',
      time:choice?s.count+' 選 1':s.mixed?'混擲':'單擲',rows:lines,seed:0}]);
  }
  notify();
}
async function start(review=false,latched=false){
  if(locked()||table.home||!current().total)return;
  const s=current(),isChoice=s===table.choice;
  playing=true;
  s.phase=review?'review':'pulling';
  notify();
  try{
    if(!review&&isChoice){
      s.pullTarget=1;
      if(!latched){
        mechanics?.auto();
        await wait(reduced.matches?0:145);
        if(mechanics)mechanics.lock();else sound('catch');
      }
      await wait(reduced.matches?0:55);
      s.pullTarget=0;if(mechanics)mechanics.back();else sound('release');
    }else if(!review){if(mechanics)mechanics.release('fire',true);else sound('pull');}
    await run(s,review,direct());
  }catch(error){
    mechanics?.cut();console.error(error);reset(s);
    notice('未完成，請檢查連線後再試。');
  }finally{
    playing=false;s.finishNow=null;s.pullTarget=0;notify();
  }
}
function act(id,dir=1,latched=false,heldKey=false){
  if(!usable(id))return;
  const s=current(),choice=s===table.choice;
  if(id==='cross')return to(choice?'dice':'choice');
  if(id==='fire')return start(false,latched);
  if(id==='files')return history();
  if(id==='list')return settings(true);
  if(id==='paper'||(!edition&&['query','screen'].includes(id)))return s.ticket?history(true):settings();
  if(id==='mode'){
    if(choice)ledger.session.setChoiceMethodOverride(s.mixed?'dice':'slot');
    else ledger.switchBank();
    if(mechanics)mechanics.slide(!s.mixed);else sound('slide');
  }else if(id==='dial'){
    let steps;
    if(choice){
      ledger.changeCount(dir);steps=ledger.session.choiceCount-s.count;
      if(s.count===ledger.session.choiceCount)return notice('選項數量為 2–20');
    }else{
      const moved=ledger.turn(dir);
      if(moved!==dir)notice('D100 最多 25 顆，請先減少數量');
      if(!moved)return;
      s.turnTarget+=moved;steps=moved;
    }
    if(mechanics)mechanics.turn(steps);else sound('dial');
  }else{
    if(!heldKey)mechanics?.release(id,true);
    const warning=ledger.adjust(id);
    if(warning){sound('invalid');return notice(warning);}
    if(!mechanics)sound('key');
  }
  reset(s);sync();notify();
}
for(const b of buttons)b.onclick=()=>{
  if(gestures.holding())return;
  view=b.dataset.view;to('choice');shop.scrollLeft=0;
};
if(!import.meta.env.PLAYER_ONLY)$('#play').onclick=()=>{if(!gestures.holding())start(true);};
if(edition){
  edition.bind({act,gestures,mechanics,paper,audio,sound,notify,locked,invalidate,to,table,reveal(){
    if(playing&&direct()&&!paper.open)current().finishNow?.();
  },clear(){
    mechanics?.cut();ledger.clear(table.station);reset(current());sync();notify();
  },pull(amount){table.tug=amount;invalidate();}});
}else{
  $('#files').onclick=()=>{if(!gestures.holding())history();};
  $('#menu').onclick=()=>{gestures.cancel();guide.showModal();notify();};
  $('#close').onclick=()=>guide.close();
  guide.onclose=notify;
  $('#clear').onclick=()=>{
    mechanics?.cut();ledger.clear(table.station);reset(current());sync();guide.close();
  };
  $('#reset').onclick=()=>{if(confirm('清除兩台設定和所有存根？'))location.reload();};
  const mute=$('#mute');
  mute.innerHTML=icon('sound');
  mute.onclick=()=>{
    audio.toggleMuted();mute.innerHTML=icon(audio.isMuted?'muted':'sound');
    mute.setAttribute('aria-pressed',audio.isMuted);if(!audio.isMuted)sound('key');
  };
}

function draw(){
  for(const id of visible()){
    const r=rows[id],s=current();
    const params={...profile,variant:id==='dice'?(view==='all'?'a':view):id};
    model.view(table.overview||0,profile.camera);
    table.phase=s.phase;table.frame=s.frame?.ms??-1;
    table.dice.direct=table.choice.direct=direct();
    model.draw(r.canvas,params,table);
    edition?.exposed?.();
    if(direct()){
      shop.dataset.travel=table.position.toFixed(3);
      shop.dataset.pull=table.choice.pull.toFixed(3);
    }
    r.canvas.classList.toggle('enlarge',r.canvas.clientWidth>profile.width);
    const {width,height}=r.area.getBoundingClientRect();
    for(const {id:action,x,y,w,h} of model.projected(width,height)){
      const key=r.keys[action];
      if(!key)continue;
      Object.assign(key.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    }
  }
  $('#loading').hidden=true;
}
function tick(now){
  const dt=Math.min(70,now-last);last=now;
  if(pan){
    const t=reduced.matches?1:Math.max(0,Math.min(1,(now-pan.start)/pan.duration));
    const step=t*t*(3-2*t);
    table.position=pan.from+(pan.to-pan.from)*step;
    if(hasHome)table.overview=pan.far+(Number(pan.target==='home')-pan.far)*step;
    if(t>=1){
      if(hasHome)table.home=pan.target==='home';
      if(!table.home)table.station=pan.target;
      pan=null;next=0;sync();notify();shop.scrollLeft=0;
    }
  }
  for(const s of [table.dice,table.choice]){
    const blink=Math.floor(now/520)%2===0;
    if(s.blink!==blink){s.blink=blink;invalidate();}
    if(s.advance(now,profile))dirty=true;
  }
  const c=table.choice;
  const lower=Number(c.feed>0||c.phase==='printing');
  for(const [name,target,ms] of [['pull',c.pullTarget,125],['cover',+c.mixed,295],['lower',lower,180]]){
    const distance=target-c[name];
    if(!distance)continue;
    c[name]+=Math.sign(distance)*Math.min(Math.abs(distance),reduced.matches?1:dt/ms);
    dirty=true;
  }
  c.hideSample=c.mixed||c.cover>.05;
  c.travel=!reduced.matches&&c.phase==='rolling'&&c.tickAt?Math.max(0,1-(now-c.tickAt)/95):0;
  const t=now-c.stopAt;
  const bounce=t<280&&!reduced.matches?.14*Math.sin(t*.044)*(1-t/280):0;
  if(c.bounce!==bounce){c.bounce=bounce;dirty=true;}
  if(edition?.advance?.(now,dt,table))dirty=true;
  if((playing||dirty||pan)&&now>=next){
    draw();dirty=false;
    next=now+1000/profile.fps-Math.min(9,now-next);
  }
  requestAnimationFrame(tick);
}
window.addEventListener('resize',invalidate);

if(import.meta.env.PLAYER_ONLY){
  // The remote lab still loads geometry on demand. The player already ships
  // these modules locally. No DiceEngine, throw or random outcome is created.
  audio.prepare();
  const {prepareTransition}=await import('../../sound/foley.js');
  await Promise.all([edition.ready(),prepareTransition(),finish.specimens()]);
  notify();
  table.choice.hideSample=table.choice.mixed;
  draw();
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const scratch=document.createElement('canvas');
  // The arrival and both travelling directions use different light counts
  // and materials. Draw them once offscreen without moving the real table.
  for(const position of [0,.15,.5,.85,1]){
    await nextFrame();
    model.view(0,profile.camera);
    model.draw(scratch,{...profile,variant:'a'},{...table,position,overview:0,home:false});
  }
  await nextFrame();
  draw();
  edition.primeCover(rows[visible()[0]].canvas);
  await nextFrame();
  last=performance.now();
}else{
  if(edition?.ready)await edition.ready();
  notify();draw();
}
requestAnimationFrame(tick);
