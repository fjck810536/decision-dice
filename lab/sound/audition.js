import {selectSound,ready} from './foley.js';
import {sound} from '../machine/desk/play.js';
import {audioEngine as bus} from '../../src/audio/audio-engine.js';
const modes={classic:'電子',sample:'取樣',synth:'合成'};
const events={dial:'旋鈕',key:'按鍵',catch:'拉桿',impact:'落骰',tick:'雙鼓輪',print:'送料',paper:'撥紙',all:'整段'};
const board=document.querySelector('section'),status=document.querySelector('output');
let run;
function stop(){
  run?.abort();
  if(bus.master){
    bus.master.disconnect();
    bus.master=bus.context.createGain();
    bus.master.gain.value=.9;bus.master.connect(bus.context.destination);
  }
  document.querySelectorAll('[aria-pressed=true]').forEach(b=>b.setAttribute('aria-pressed',false));
}
document.querySelector('#stop').onclick=()=>{stop();status.textContent='已停止';};
async function listen(key,mode,b){
  stop();run=new AbortController();
  const {signal}=run;
  b.setAttribute('aria-pressed',true);
  status.textContent=modes[mode]+' ／ '+events[key];
  selectSound(mode);
  if(!await bus.unlock())return;
  await ready();
  if(signal.aborted)return;
  const play=(k,t)=>setTimeout(()=>{
    if(signal.aborted)return;
    if(k==='impact')bus.playCollision(6);
    else if(k==='tick'||k==='stop')bus.playSlotTick({final:k==='stop'});
    else sound(k,signal);
  },t);
  const series=key==='all'?['dial','key','impact','catch','tick','print','paper']:[key];
  let t=0;
  for(const id of series){
    play(id,t);
    if(id==='impact'){play('impact',t+92);play('impact',t+198);}
    if(id==='catch')play('release',t+180);
    if(id==='tick'){for(let i=1;i<=4;i++)play('tick',t+i*i*19+25);play('stop',t+480);}
    t+=({print:1120,tick:780,impact:655,catch:580}[id]||425);
  }
  setTimeout(()=>{if(!signal.aborted)b.setAttribute('aria-pressed',false);},t);
}
for(const [key,name] of Object.entries(events)){
  const title=document.createElement('b');title.textContent=name;board.append(title);
  for(const [mode,label] of Object.entries(modes)){
    const button=document.createElement('button');
    button.textContent=label;button.setAttribute('aria-label',name+label);
    button.onclick=()=>listen(key,mode,button);board.append(button);
  }
}
board.append(document.createElement('b'));
for(const [mode,label] of Object.entries(modes)){
  const a=document.createElement('a');a.href='../machine/cover/?preset=e2&depth=4&audio='+mode;
  a.textContent='玩'+label;board.append(a);
}
