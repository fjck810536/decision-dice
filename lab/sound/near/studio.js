import {layers,parts as first,roundTwo,roundThree,secondDefaults,checked,references} from './score.js';
import {families} from './contacts.js';
import recordings from './sources.json';
import {bank} from './rig.js';
import {compare,render} from './compare.js';
import {schematic,scope,heading} from './display.js';

const $=s=>document.querySelector(s);
const requested=new URLSearchParams(location.search).get('round');
const second=requested==='2',third=requested==='3',round=third?3:second?2:1;
const suite={title:'整套',ref:'push',versions:{'set-1':'厚殼','set-2':'脆響','set-3':'柔觸'}};
const parts=third?{set:suite,...roundThree}:second?roundTwo:first,names=Object.keys(parts);
const channels=Object.keys(roundThree);
const sourceChannel={press:'big',push:'small',mini:'small',radial:'dial',dial:'dial',toggle:'slide',
  switch:'slide',leaf:'paper',pad:'paper',book:'paper',rustle:'paper'};
const mechanism=key=>key==='choicePrint'?'print':key;
const sources=recordings.filter(s=>third?Object.hasOwn(sourceChannel,s.id):second?['lxFeed','arm','armClean','olympia','reel','rustle'].includes(s.id):!s.recording);
const status=message=>$('#status').textContent=message;
const button=(label,fn)=>{
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;
};
const selected=(el,value)=>el.setAttribute('aria-pressed',String(value));
const letter=i=>String.fromCharCode(65+i);
const sourceFor=id=>sources.find(s=>s.id===id.slice(1));
const storage='decision-dice:near:'+round;
let saved;
try{saved=JSON.parse(localStorage.getItem(storage));}catch{}
const history=Array.isArray(saved?.history)?saved.history:[];
// v1 had a single preview printer. Preserve votes and faders, but start both
// stations at the approved settings before persisting independent edits.
// One shuffle for all five channels. The letter survives a reload and a
// trip to the live desk. Only the explicit shuffle button changes the key.
const indices=[0,1,2];
let key=third&&Array.isArray(saved?.key)&&saved.key.length===3&&indices.every(i=>saved.key.includes(i))
  ?saved.key:shuffle(indices);
const initial=third&&!saved?.selected?families[key[0]]:saved?.selected;
const selection=checked(second&&saved?.version!==2?undefined:initial,third?roundThree:parts);
const pickFor=(channel,i)=>channel==='set'?'set-'+(i+1):families[i][channel];
const currentLetter=channel=>key.findIndex(i=>channel==='set'?
  channels.every(k=>selection[k]===families[i][k]):selection[channel]===families[i][channel]);
function applyTake(i){
  if(part==='set')Object.assign(selection,families[key[i]]);
  else selection[part]=order[i].id;
  persist();send();
}
const gains=layers.map((_,i)=>Number.isFinite(saved?.gains?.[i])?Math.max(0,Math.min(1.5,saved.gains[i])):1);
function snapshot(){return JSON.stringify({version:round,round,key:third?key:undefined,selected:selection,gains,history},null,2);}
const choiceRun=()=>third?channels.map(k=>selection[k]).join(' · '):[selection.arm,selection.reel,selection.choicePrint].join(' → ');
const itinerary=()=>third?choiceRun():'擲骰機　'+selection.print+'　／　選擇機　'+choiceRun();
function persist(){
  $('#count').textContent=String(history.length).padStart(2,'0');
  if(second||third){
    $('#setlist').textContent=third&&blind()?channels.map(k=>parts[k].title+' '+letter(currentLetter(k))).join(' · '):itinerary();
    $('#approved').hidden=third||names.every(key=>selection[key]===secondDefaults[key]);
    const recorded=history[0]?.set&&history[0].name===itinerary()&&history[0].gains.every((n,i)=>n===gains[i]);
    $('#remember').disabled=!!recorded;
    $('#remember').textContent=recorded?'已記下這組':'記下這組';
  }
  try{localStorage.setItem(storage,snapshot());}catch{status('這次偏好僅在分頁內保留，請匯出紀錄。');}
}
function tag(id){
  if(id==='old')return '2.9 取樣';
  if(id.startsWith('@'))return sourceFor(id).title;
  return parts[part].versions[id];
}
function shuffle(items){
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
let part=third?'set':'print',mode='blind',sealed=true,order=[],current=-1,solo=-1,loop=false,playing,ctx;
let generation=0,playId=0,ref='lx',tape;
const cache=new Map(),stems=new Map(),heard=new Set();
const blind=()=>mode==='blind'&&sealed||third&&mode==='live';
const frame=()=>$('#live iframe');
function send(){
  frame()?.contentWindow.postMessage({type:'near-config',round,selected:selection,
    levels:gains.map((g,i)=>solo<0||solo===i?g:0),paused:mode!=='live'||document.hidden},location.origin);
}
window.addEventListener('message',e=>{
  if(e.origin===location.origin&&e.source===frame()?.contentWindow&&e.data?.type==='near-ready')send();
});
function halt(){
  playId++;
  const wasChain=playing?.chain;
  playing?.stop();playing=null;
  if(wasChain)focus();
  $('#lamp').textContent='●　STANDBY';
  scope($('#trace'),order[current],blind());
}
function fail(e){
  console.error(e);halt();status('無法播放，請確認聲音權限與連線後重新載入。');
}
function group(id){
  if(!cache.has(id))cache.set(id,compare(tape,id,second,third));
  return cache.get(id);
}
function focus(){
  const item=order[current];
  $('#title').textContent=mode==='study'?sourceFor(item.id).title:parts[part].title;
  $('#sub').textContent=mode==='study'?'FIELD RECORDING':blind()?current<0?mode==='live'?'已混搭':'請點選下方聲帶':'聲帶　'+letter(current):item?tag(item.id):'';
  $('#serial').textContent='CH '+String(names.indexOf(part)+1).padStart(2,'0')+'　/　'+(blind()?'BLIND':'MONITOR');
  $('#repeat').disabled=!item;
  $('#vote').disabled=!item||!heard.has(current);
  [...$('#choices').children].forEach((b,i)=>selected(b,i===current));
  scope($('#trace'),item,blind());
}
function animate(token,t,item){
  if(token!==playId||!playing||blind())return;
  scope($('#trace'),item,false,Math.min(1,(ctx.currentTime-t)/item.end));
  requestAnimationFrame(()=>animate(token,t,item));
}
async function listen(i,chain=false){
  if(!order[i])return;
  halt();if(!chain)current=i;
  let item=order[i];
  const token=playId;
  if(!chain&&(mode==='mix'||mode==='live'||third&&mode==='blind'))applyTake(i);
  focus();
  if(mode==='live'){status('已套用'+parts[part].title+'，請操作對應零件。');return;}
  ctx??=new AudioContext();
  if(ctx.state!=='running')await ctx.resume();
  if(token!==playId)return;
  const sequence=chain?{...selection}:part==='set'&&mode==='mix'?families[key[i]]:null;
  if(chain){
    item=await render(tape,'chain',choiceRun(),-1,sequence);
    if(token!==playId)return;
    item.trim=1;
  }
  let buffers=[item.buffer];
  if(mode==='mix'){
    const cacheKey=chain?item.id:part+item.id;
    if(!stems.has(cacheKey)){
      const kind=mechanism(part);
      stems.set(cacheKey,(async()=>{
        const out=[];
        for(let n=0;n<4;n++)out.push((await render(tape,kind,item.id,n,sequence)).buffer);
        return out;
      })());
    }
    buffers=await stems.get(cacheKey);
    if(token!==playId)return;
  }
  const bus=ctx.createGain();bus.gain.value=.68*item.trim;bus.connect(ctx.destination);
  const t=ctx.currentTime+.01;
  const channels=buffers.map((buffer,index)=>{
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    node.buffer=buffer;
    gain.gain.value=buffers.length===1?1:solo===-1||solo===index?gains[index]:0;
    node.connect(gain).connect(bus);node.start(t);
    return {node,gain};
  });
  playing={channels,chain,stop(){
    const now=ctx.currentTime;
    bus.gain.setTargetAtTime(0,now,.002);
    for(const v of channels)v.node.stop(now+.015);
  }};
  heard.add(current);focus();$('#lamp').textContent='●　PLAY';
  if(chain){
    $('#title').textContent=third?'連聽目前組合':'連聽選擇機';
    $('#sub').textContent=choiceRun();
  }
  channels[0].node.onended=()=>{
    bus.disconnect();
    if(token!==playId)return;
    playing=null;
    if(chain)focus();
    $('#lamp').textContent='●　STANDBY';
    if(loop)setTimeout(()=>{if(token===playId&&loop)listen(i,chain).catch(fail);},320);
  };
  animate(token,t,item);
}
function choices(){
  $('#choices').replaceChildren();
  $('#choices').style.setProperty('--n',order.length);
  order.forEach(({id},i)=>{
    const btn=button('',()=>listen(i).catch(fail));
    const head=document.createElement('span');head.className='letter';
    head.textContent=mode==='blind'||third?letter(i):id;
    btn.append(head);
    if(!blind()){
      const desc=document.createElement('span');desc.textContent=(third&&part!=='set'?id+' ':'')+tag(id);btn.append(desc);
    }
    $('#choices').append(btn);
  });
  focus();
}
function reveal(){
  if(!blind()||!heard.has(current))return;
  halt();sealed=false;
  const pick=order[current].id;
  const set=part==='set'?{...selection}:undefined;
  history.unshift({date:new Date().toISOString(),part,pick,name:set?itinerary():tag(pick),
    order:order.map(o=>o.id),set,gains:set?[...gains]:undefined});
  if(!set&&Object.hasOwn(parts[part].versions,pick))selection[part]=pick;
  $('#prompt').textContent='你選了 '+letter(current)+' ／ '+tag(pick);
  $('#vote').hidden=true;
  document.body.classList.remove('sealed');choices();persist();
  status('偏好已記錄。可點選其他聲帶來回比較。');
}
function refreshLevels(){
  [...$('#faders').children].forEach((row,i)=>{
    selected(row.firstChild,i===solo);
    row.querySelector('input').value=Math.round(gains[i]*100);
    row.querySelector('output').textContent=Math.round(gains[i]*100)+'%';
    const level=solo===-1||i===solo?gains[i]:0;
    playing?.channels[i]?.gain.gain.setTargetAtTime(level,ctx.currentTime,.007);
  });
  send();
}
async function show(next,channel=part){
  const gen=++generation;
  halt();mode=next;part=channel;sealed=true;solo=-1;
  heard.clear();order=[];current=-1;
  const isLive=mode==='live',study=mode==='study';
  document.body.classList.toggle('sealed',blind());
  document.body.classList.toggle('live',isLive);
  document.querySelectorAll('nav button').forEach(b=>selected(b,b.dataset.mode===mode));
  document.querySelectorAll('#parts button').forEach((b,i)=>selected(b,names[i]===part));
  $('#parts select').value=part;
  $('#choices').hidden=study;
  $('#choices').replaceChildren();
  $('#vote').hidden=false;$('#vote').disabled=$('#repeat').disabled=true;
  $('#answer').hidden=mode!=='blind';
  $('#credits').hidden=!study;
  $('#mix').hidden=mode!=='mix'&&!isLive;
  $('#chain').disabled=$('#remember').disabled=true;
  $('#player').hidden=isLive;$('#live').hidden=!isLive;
  $('#title').textContent=parts[part].title;
  $('#sub').textContent='準備錄音帶…';
  $('#prompt').textContent={
    blind:third?(part==='set'?'整套連聽　大鍵 → 小鍵 → 旋鈕 → 撥桿 → 翻紙':
      part==='paper'?'聽三個動作　抽出 → 翻頁 → 收回':'點字母試聽，切到實際操作可沿用同一組。'):'點字母試聽同一個機件，選出最有實感的一段。',
    study:'原始錄音節選',
    mix:second?'兩台分開選送紙聲，連聽只播選擇機。':'點選版本試聽，調整四層聲音。',
    live:third?'選「整套」切換五種聲音，選機件可單獨混搭。':'選擇音色後，直接在機台操作。'
  }[mode];
  status('');schematic($('#diagram'),mechanism(part));
  refreshLevels();
  if(isLive&&!frame()){
    const f=document.createElement('iframe');
    f.title='雙機實際操作';f.allow='autoplay';
    f.src='../../machine/cover/?preset=e2&depth=4&audio=near'+(round>1?'&round='+round:'');
    $('#live').append(f);
  }
  if(study){
    const row=sources.find(s=>s.id===ref);
    $('#source').value=ref;
    $('#notes').textContent=row.note;
    const link=document.createElement('a');
    link.href=row.page;link.target='_blank';link.rel='noopener';
    link.textContent=row.author+' ↗';
    const license=document.createElement('a');
    license.href='https://creativecommons.org/'+(row.license==='CC BY 4.0'?'licenses/by/4.0/':'publicdomain/zero/1.0/');
    license.target='_blank';license.rel='noopener';license.textContent=row.license+' ↗';
    $('#by').replaceChildren(link,'　',license,'　·　'+references[ref].map(x=>(x/1000).toFixed(2)).join('–')+' s');
    const take=await render(tape,part,'@'+ref);
    if(gen!==generation)return;
    take.trim=Math.min(.059/take.level,.7/take.peak);
    order=[take];current=0;focus();$('#repeat').textContent='▶　播放';
    return;
  }
  $('#repeat').textContent='↺　重播';
  const data=await group(mechanism(part));
  if(gen!==generation)return;
  if(third){
    order=key.map(i=>data.find(t=>t.id===pickFor(part,i)));
    current=mode==='blind'?-1:currentLetter(part);
    $('#chain').disabled=false;
    persist();
    status(isLive?'可左右換機。開啟存根夾，就能試翻紙與收回。':
      blind()?'三組已平衡音量。字母與實操相同，選好揭曉才記一票。':
      '可單聽各層，也可以連聽目前混搭的五個機件。');
  }else if(blind()){
    order=shuffle(data);
    status(second?'已平衡音量。選好揭曉才會記錄這一票。':'已平衡音量。含真機、舊版與新設計，選好才揭曉。');
  }else{
    order=data.filter(t=>Object.hasOwn(parts[part].versions,t.id));
    current=order.findIndex(t=>t.id===selection[part]);
    if(second){$('#chain').disabled=false;persist();}
    status(isLive?'可左右換機。調整聲音保留目前的設定與存根。':'移動滑桿時可循環播放。再點一次層名返回全混音。');
  }
  choices();
}
function switchTo(mode,id=part){
  ref=parts[id].ref;
  show(mode,id).catch(fail);
}
function initialise(){
  if(second||third){
    document.body.classList.add('second');
    document.title='機械近聽室 ｜ 送紙與拉桿';
    $('.brand small').textContent='DECISION DICE　/　03.1';
    $('#round').href='./';$('#round').textContent='回到第一輪 →';
    $('#runline').hidden=false;
    $('#log p').textContent='第二輪的盲聽投票與手動記下的組合。試聽和切換不投票。紀錄只存於這個瀏覽器。';
    if(third){
      document.body.classList.add('third');
      document.title='機械近聽室 ｜ 按鍵、旋鈕、撥桿與紙張';
      $('.brand small').textContent='DECISION DICE　/　03.2';
      $('#third').href='?round=2';$('#third').textContent='第二輪　送紙與拉桿 →';
      $('#chain').textContent='▶　連聽目前組合';
      $('#log p').textContent='第三輪的揭曉與整組偏好。字母只在這台裝置有效，記錄會保存實際音色編號。';
    }
    $('#chain').onclick=()=>listen(Math.max(0,current),true).catch(fail);
    $('#approved').onclick=()=>{
      Object.assign(selection,secondDefaults);
      persist();
      switchTo(mode);
    };
    $('#remember').onclick=()=>{
      history.unshift({date:new Date().toISOString(),name:itinerary(),set:{...selection},gains:[...gains]});
      persist();status('已記下這組音色與四層音量。');
    };
  }
  for(const tab of document.querySelectorAll('nav button'))tab.onclick=()=>switchTo(tab.dataset.mode);
  const select=document.createElement('select');select.setAttribute('aria-label','機件');
  for(const [i,id] of names.entries()){
    const b=button(parts[id].title,()=>switchTo(mode,id));
    const n=document.createElement('small');n.textContent='0'+(i+1);b.prepend(n);
    $('#parts').append(b);
    select.append(new Option(parts[id].title,id));
  }
  select.onchange=()=>switchTo(mode,select.value);$('#parts').append(select);
  for(const row of sources)$('#source').append(new Option(row.title,row.id));
  $('#source').onchange=e=>{
    ref=e.target.value;
    const family=third?sourceChannel:{label:'print',bill:'print',zebra:'print',rustle:'print',reel:'reel',arm:'arm'};
    show('study',family[ref]||names.find(n=>parts[n].ref===ref)||part).catch(fail);
  };
  layers.forEach((name,i)=>{
    const row=document.createElement('div');row.className='fader';
    const b=button(name,()=>{
      solo=i===solo?-1:i;refreshLevels();
      if(!playing&&mode==='mix')listen(Math.max(0,current),current<0).catch(fail);
    });
    const input=document.createElement('input');
    input.type='range';input.min=0;input.max=150;input.step=1;
    input.setAttribute('aria-label',name+'音量');
    input.oninput=()=>{gains[i]=Number(input.value)/100;refreshLevels();persist();};
    row.append(b,input,document.createElement('output'));$('#faders').append(row);
  });
  $('#flat').onclick=()=>{solo=-1;gains.fill(1);refreshLevels();persist();};
  $('#shuffle').onclick=()=>{
    if(third){
      const next=shuffle(indices);
      if(next.every((i,n)=>i===key[n]))next.push(next.shift());
      key=next;
    }
    switchTo('blind');
  };
  $('#vote').onclick=reveal;
  $('#repeat').onclick=()=>listen(current).catch(fail);
  $('#stop').onclick=halt;
  $('#loop').onclick=e=>{loop=!loop;selected(e.target,loop);if(!playing&&loop&&current>=0)listen(current).catch(fail);};
  $('#memory').onclick=()=>{
    halt();
    const list=$('#log ol');list.replaceChildren();
    if(!history.length)list.textContent='還沒有揭曉紀錄。';
    for(const entry of history){
      const li=document.createElement('li');
      li.textContent=(entry.set?'整組':parts[entry.part]?.title)+'　'+entry.name+'　'+new Date(entry.date).toLocaleString('zh-TW');
      list.append(li);
    }
    $('#log').showModal();
  };
  $('#close').onclick=()=>$('#log').close();
  $('#export').onclick=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([snapshot()],{type:'application/json'}));link.download=third?'decision-dice-near-3.json':second?'decision-dice-near-2.json':'decision-dice-near.json';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();send();});
  window.addEventListener('pagehide',halt);
  persist();switchTo(second?'mix':'blind');
}
heading($('h1')).catch(console.warn);
try{
  tape=await bank(new OfflineAudioContext(2,128,48000),!third);
  initialise();
}catch(e){fail(e);}
