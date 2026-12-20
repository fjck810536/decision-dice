import cuts from './cuts.json';
import {layers} from './score.js';

const url=new URL('./tape.wav',import.meta.url);
async function fetchBuffer(ctx,url){
  const response=await fetch(url);
  if(!response.ok)throw Error('無法讀取錄音');
  return ctx.decodeAudioData(await response.arrayBuffer());
}
export async function bank(ctx,legacy=false){
  const [tape,old]=await Promise.all([fetchBuffer(ctx,url),!import.meta.env.PLAYER_ONLY&&legacy?fetchBuffer(ctx,new URL('../workshop.wav',import.meta.url)):null]);
  const cache=new Map();
  function clip(key,a,b){
    const index=[key,a,b].join('/');
    if(cache.has(index))return cache.get(index);
    const {start,end,offset}=cuts[import.meta.env.PLAYER_ONLY?index:key];
    if(start>a||end<b||a>=b)throw Error('Invalid edit '+index);
    const rate=tape.sampleRate,from=Math.round((offset+(a-start)/1000)*rate);
    const buffer=ctx.createBuffer(1,Math.round((b-a)*rate/1000),rate);
    const data=buffer.getChannelData(0);
    tape.copyFromChannel(data,0,from);
    let peak=0,power=0,window=0;
    const n=Math.round(rate*.02);
    for(let i=0;i<data.length;i++){
      peak=Math.max(peak,Math.abs(data[i]));
      window+=data[i]**2-(i>=n?data[i-n]**2:0);
      power=Math.max(power,window);
    }
    const gain=Math.min(.89/peak,.123/Math.sqrt(power/n),48);
    for(let i=0;i<data.length;i++){
      data[i]*=gain*Math.min(1,i/(rate*.00055),(data.length-1-i)/(rate*.009));
    }
    cache.set(index,buffer);
    return buffer;
  }
  return {clip,old};
}

export function rack(ctx,recordings,out,trim=1){
  const master=ctx.createGain();
  master.gain.value=trim;master.connect(out);
  const channels=layers.map(()=>{
    const g=ctx.createGain();g.connect(master);return g;
  });
  // Only the case sends two damped, early reflections into the stereo field.
  for(const [delay,pan,level] of [[.006,-.53,.2],[.013,.48,.135]]){
    const tap=ctx.createDelay(),g=ctx.createGain(),p=ctx.createStereoPanner();
    tap.delayTime.value=delay;g.gain.value=level;p.pan.value=pan;
    channels[2].connect(tap).connect(g).connect(p).connect(master);
  }
  const active=new Set();
  function hit(layer,t,key,a,b,amp,rate,hz,pan,opt={}){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain(),p=ctx.createStereoPanner();
    src.buffer=recordings.clip(key,a,b);src.loop=!!opt.loop;
    src.playbackRate.setValueAtTime(rate,t);
    if(opt.endRate)src.playbackRate.linearRampToValueAtTime(opt.endRate,t+(opt.ramp||b-a)/1000);
    p.pan.value=opt.pan??pan;
    filter.type='lowpass';filter.Q.value=-3;filter.frequency.value=Math.min(ctx.sampleRate*.46,hz);
    src.connect(filter).connect(env).connect(p).connect(channels[layer]);
    if(opt.attack){
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(amp,t+opt.attack/1000);
    }else env.gain.setValueAtTime(amp,t);
    if(opt.decay)env.gain.exponentialRampToValueAtTime(.00001,t+opt.decay/1000);
    src.start(t);
    const handle={loop:src.loop,stop(at=ctx.currentTime,fade=.012){
      const when=Math.max(at,ctx.currentTime);
      if(when<t){src.stop(when);return;}
      if(env.gain.cancelAndHoldAtTime)env.gain.cancelAndHoldAtTime(when);
      else{
        env.gain.cancelScheduledValues(when);
        const elapsed=(when-t)*1000;
        const scale=opt.decay?Math.pow(.00001/amp,elapsed/opt.decay):
          opt.attack?Math.min(1,elapsed/opt.attack):1;
        env.gain.setValueAtTime(amp*scale,when);
      }
      env.gain.linearRampToValueAtTime(0,when+fade);
      src.stop(when+fade+.001);
    }};
    active.add(handle);
    src.onended=()=>active.delete(handle);
    return handle;
  }
  return {hit,master,channels,active,
    levels(values){channels.forEach((g,i)=>g.gain.setTargetAtTime(values[i],ctx.currentTime,.005));},
    stop(){for(const node of active)node.stop();}
  };
}
