import times from './workshop.json';
import {audioEngine as engine} from '../../src/audio/audio-engine.js';

let mode='classic', mix, target, buffer, pending, loading, hooked=false, enabled=()=>true;
const source=new URL('./workshop.wav',import.meta.url);
const original={};
let lastImpact=-Infinity,lastSpin=-Infinity,alternate=0;
export function selectSound(id,active=()=>true,reels,physical=false){
  mode=id;enabled=active;
  if(mode==='sample'&&!pending){
    pending=fetch(source).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
      .catch(()=>null);
  }
  if(hooked)return;
  hooked=true;
  // Only the cover opts in. Keep the production engine, clocks and random
  // stream untouched. One physical contact drives one short transient.
  for(const key of ['playCollision','playSlotTick','playRollCue']){
    original[key]=engine[key].bind(engine);
    engine[key]=arg=>{
      if(physical&&key!=='playSlotTick'&&enabled())return;
      if(reels&&key==='playSlotTick'&&enabled())return reels(arg);
      if(!enabled()||mode==='classic'||!mix)return original[key](arg);
      const now=performance.now();
      if(key==='playCollision'){
        const velocity=Math.abs(arg||0);
        if(velocity<.55||now-lastImpact<46)return;
        lastImpact=now;
        return play('impact',null,Math.min(1,velocity/8));
      }
      if(key==='playSlotTick'){
        if(!arg?.final&&now-lastSpin<32)return;
        lastSpin=now;
        return play(arg?.final?'stop':'tick');
      }
      play('throw');
    };
  }
}
// Safari permits decoding in an offline context before a user gesture.
export async function prepareTransition(){
  if(!pending)return;
  const bytes=await pending;
  if(bytes){
    const offline=new OfflineAudioContext(1,128,48000);
    buffer=await offline.decodeAudioData(bytes);
    pending=null;
  }
}
export async function ready(){
  const ctx=engine.context;
  if(!ctx||mode==='classic'||!enabled())return;
  if(target!==engine.master){
    target=engine.master;
    mix=ctx.createDynamicsCompressor();
    mix.threshold.value=-12;mix.knee.value=8;mix.ratio.value=4;
    mix.attack.value=.002;mix.release.value=.12;
    const trim=ctx.createGain();trim.gain.value=.32;
    mix.connect(trim);trim.connect(target);
  }
  if(mode==='sample'&&!buffer&&!loading){
    loading=pending.then(bytes=>bytes&&ctx.decodeAudioData(bytes.slice(0))).then(b=>{buffer=b;}).catch(()=>{buffer=null;});
  }
  return loading;
}
// Each dry contact has its own short envelope. The housing resonates a little
// longer than the actuator. Audio-time scheduling keeps motor teeth even.
export function play(key,signal,strength=.7){
  if(!enabled()||mode==='classic'||engine.isMuted||!mix||signal?.aborted)return false;
  return scheduleSample(engine.context,mix,mode,buffer,key,engine.context.currentTime,signal,strength);
}
// Reuse the same 2.9.1 sounds on an isolated offline audio graph for blind tests.
export function scheduleSample(ctx,mix,mode,buffer,key,start,signal,strength=.7){
  const voices=[];
  function voice(node,gain,offset,decay,clip){
    const env=ctx.createGain(),t=start+offset;
    node.connect(env);env.connect(mix);voices.push(node);
    env.gain.setValueAtTime(gain,t);
    if(clip){
      const [pos,duration]=times[clip];
      node.start(t,pos,duration);
    }else{
      env.gain.exponentialRampToValueAtTime(.0001,t+decay);
      node.start(t);node.stop(t+decay+.002);
    }
  }
  function ring(freq,gain,length,delay=0,end=freq){
    const osc=ctx.createOscillator();
    osc.frequency.setValueAtTime(freq,start+delay);
    osc.frequency.exponentialRampToValueAtTime(end,start+delay+length);
    voice(osc,gain,delay,length);
  }
  function hit(clip,gain,rate,freq,delay=0){
    if(buffer&&mode==='sample'){
      const node=ctx.createBufferSource();node.buffer=buffer;
      node.playbackRate.value=rate;
      voice(node,gain,delay,0,clip);
    }else{
      ring(freq,gain*.36,.065,delay,freq*.56);
      ring(freq*2.63,gain*.16,.024,delay,freq*1.38);
      ring(freq*.31,gain*.28,.09,delay,freq*.26);
    }
  }
  switch(key){
    case 'dial':hit('switch6',.47,1.35,1260);break;
    case 'key':hit('switch22',.54,1.14,860);break;
    case 'slide':hit('metalClick',.46,1.32,1150);hit('switch18',.22,.96,410,.125);break;
    case 'catch':hit('metalLatch',.47,.78,660);hit('impactWood_medium_002',.41,.78,320,.012);break;
    case 'release':hit('switch22',.44,.83,1110);ring(255,.09,.12,.014,500);break;
    case 'pull':hit('switch18',.54,.83,600);break;
    case 'throw':ring(155,.14,.095,0,73);break;
    case 'impact':{
      const i=alternate++%4;
      hit(i%2?'dieThrow1':'diceThrow1',.16+.39*strength,.84+.07*i,565+i*69);
      ring(293,.08*strength,.06,0,170);break;
    }
    case 'tick':hit('tick_001',.31,.66,1530);break;
    case 'stop':hit('switch18',.44,.9,730);ring(510,.058,.105);break;
    case 'paper':hit('bookFlip3',.57,.91,1400);break;
    case 'cross':hit('cardShove1',.3,.82,420);break;
    case 'print':
      hit('cardShove1',.22,.79,550);
      for(let i=0;i<10;i++){
        const t=i*.081;
        hit('tick_001',.095+(i%2)*.04,.59,1240,t);
        ring(240+24*(i%3),.05,.086,t,198);
      }
      hit('switch6',.29,.81,630,.808);
      break;
    case 'end':ring(662,.07,.12);ring(992,.047,.16,.065);break;
    case 'invalid':ring(275,.095,.12,0,164);ring(182,.06,.09,.086,120);break;
    default:return false;
  }
  signal?.addEventListener('abort',()=>{
    for(const node of voices)node.stop(ctx.currentTime+.003);
  },{once:true});
  return true;
}
