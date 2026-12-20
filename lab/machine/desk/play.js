import {createTake,Take} from '../../take.js';
import {audioEngine} from '../../../src/audio/audio-engine.js';
import {animateSlot} from '../../../src/choice/slot-presenter.js';
import {drawChoice,diceOutcome,nameAt} from './ledger.js';
import {ready,play} from '../../sound/foley.js';

export const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sounds={
  dial:[1360,428],key:[515,256],catch:[129,51],release:[255,106],slide:[236,749,301],
  print:[780,961,698,821,703,926,761,865],end:[934,1275],invalid:[255,131],
  paper:[1250,810,540],cross:[330,242,180],pull:[98,62,104]
};
export async function sound(key,signal){
  if(!await audioEngine.unlock()||signal?.aborted)return;
  // The first camera move may unlock Web Audio before its sample has decoded.
  // Wait for that sound only. Camera and simulation clocks keep running.
  if(import.meta.env.PLAYER_ONLY){
    await ready();
    if(audioEngine.isMuted||signal?.aborted)return;
  }else void ready();
  if(play(key,signal))return;
  const ctx=audioEngine.context;
  if(key==='paper'){
    const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*.2),ctx.sampleRate);
    const values=buffer.getChannelData(0);
    for(let i=0;i<values.length;i++){
      const t=i/values.length;values[i]=(Math.random()-.5)*Math.sin(t*Math.PI)*(.09+.06*Math.cos(13*t));
    }
    const paper=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    paper.buffer=buffer;filter.type='bandpass';filter.frequency.value=2020;filter.Q.value=.53;
    paper.connect(filter).connect(audioEngine.master);paper.start();return;
  }
  sounds[key].forEach((hz,i)=>{
    const osc=ctx.createOscillator(),env=ctx.createGain();
    const start=ctx.currentTime+i*(key==='print'?.099:key==='end'?.066:.028);
    osc.type=key==='end'?'sine':hz<300?'triangle':'square';
    osc.frequency.value=hz;
    if(key!=='end')osc.frequency.exponentialRampToValueAtTime(hz*.36,start+.04);
    env.gain.setValueAtTime(.0001,start);
    env.gain.exponentialRampToValueAtTime(hz<300?.17:.037,start+.003);
    env.gain.exponentialRampToValueAtTime(.0001,start+(key==='end'?.18:.051));
    osc.connect(env).connect(audioEngine.master);osc.start(start);osc.stop(start+.21);
    signal?.addEventListener('abort',()=>osc.stop(),{once:true});
  });
}

// Each machine retains just its most recent performance. Maps preserve the
// matching meshes when the single engine clears its renderer for a new run.
export function player(ledger,notify,mechanics){
  let engine;
  async function run(s,review=false,canSkip=false){
    const choice=s.station==='choice';
    const setup=ledger.setup(s.station);
    const events=review?s.events:[];
    let cursor=0;
    function change(phase){
      s.phase=phase;notify();
    }
    async function roll(type){
      change('rolling');
      let take;
      if(review){
        take=events[cursor++];
        s.take=take;
        const start=performance.now();
        let next=0;
        do{
          const elapsed=performance.now()-start;
          while(take.impacts?.[next]?.at<=elapsed){
            mechanics.collision(take.impacts[next],next++);
          }
          s.frame=take.at(elapsed);
          await wait(24);
        }while(performance.now()-start<take.duration);
      }else{
        if(!engine)engine=(await createTake(document.querySelector('#source'))).engine;
        take=new Take(engine);
        s.take=take;
        const track=mechanics?.watch?.(engine);
        try{
          await take.record(choice?[{type,count:1}]:setup.pool,choice?0:setup.mod,()=>{
            track?.frame();
            s.frame=take.frames.at(-1);
          });
        }catch(error){track?.stop();throw error;}
        if(track){take.impacts=track.trace;track.finish();}
        take.engine={renderer:{meshById:new Map(engine.renderer.meshById)}};
        events.push(take);
      }
      s.frame=take.frames.at(-1);
      return choice?take.result.dice[0].value:take.result;
    }
    async function reject(raw){
      s.raw=raw;change('reject');sound('invalid');await wait(600);
      s.frame=null;s.take=null;
    }
    async function spin(finalIndex){
      change('rolling');
      const origin=performance.now();
      function tick(value){
        s.prior=s.reel;s.reel=value;s.tickAt=performance.now();
      }
      if(review){
        for(const {at,value,final} of events){
          await wait(Math.max(0,at-(performance.now()-origin)));
          tick(value);audioEngine.playSlotTick({final});
        }
      }else{
        await animateSlot({
          choiceCount:setup.count,finalIndex,
          onTick(value,{final}){
            events.push({value,final,at:performance.now()-origin});tick(value);
          }
        });
      }
      s.reel=finalIndex;s.stopAt=performance.now();
    }

    const previous=s.ticket;
    if(s.feed){
      if(!mechanics?.paper('file'))sound('paper');
      if(!reduced.matches){
        for(let step=1;step<=6;step++){s.filing=step/6;await wait(40);}
      }
      s.feed=0;s.filing=0;
    }
    s.frame=null;s.take=null;s.ticket=null;s.index=null;s.raw=null;s.label='';s.batch=0;
    // There is exactly one route to file(). Abort only presentation delays
    // after ALL physical attempts (including rejects) or the drum have ended.
    const finish=canSkip?new AbortController():null;
    const skipped=()=>finish?.signal.aborted;
    function pause(ms){
      if(!finish)return wait(ms);
      if(skipped())return;
      return new Promise(resolve=>{
        const timer=setTimeout(done,ms);
        function done(){
          clearTimeout(timer);
          finish.signal.removeEventListener('abort',done);
          resolve();
        }
        finish.signal.addEventListener('abort',done);
      });
    }
    let outcome;
    if(choice){
      if(!review)outcome=await drawChoice(ledger.plan,{roll,reject,spin});
      else{
        outcome=previous;
        if(setup.method==='slot')await spin(previous.mappedIndex);
        else for(let i=0;i<previous.rawRolls.length;i++){
          const raw=await roll();
          if(i<previous.rawRolls.length-1)await reject(raw);
        }
      }
      s.index=outcome.mappedIndex;
      s.label=nameAt(setup,s.index);
    }else{
      s.roll=await roll();
      outcome=diceOutcome(s.roll);
    }
    if(finish)s.finishNow=()=>finish.abort();
    if(choice){
      change('number');await pause(390);
      if(!skipped()){change('name');await pause(390);}
    }else{
      for(let i=0;i<s.roll.dice.length&&!skipped();i+=5){
        s.batch=Math.floor(i/5);change('individual');await pause(650);
      }
      if(!skipped()){change('sum');await pause(410);}
    }
    // On crowded throws even a second layer can pierce the paper path.
    // Retract only the display copies. Keep the last measured frame intact.
    if(s.frame){
      const {ms,poses}=s.frame;
      if(!reduced.matches){
        for(const depth of [.32,1.12,2.44,4]){
          if(skipped())break;
          s.frame={ms,poses:poses.map(({id,body})=>{
            const {x,y,z}=body.position;
            return {id,body:{quaternion:body.quaternion,position:{x,y:y-depth,z}}};
          })};
          await pause(55);
        }
      }
      s.frame={ms,poses:[]};
    }
    s.ticket=review?previous:ledger.prepare(setup,outcome);
    if(!skipped()){
      change('printing');
      if(mechanics)mechanics.print(finish?.signal,reduced.matches,s.station);else sound('print',finish?.signal);
      for(let i=1;i<=12&&!skipped();i++){
        await pause(reduced.matches?18:83);s.feed=i/12;
      }
    }
    s.finishNow=null;
    s.feed=1;
    if(!review)ledger.file(s.ticket);
    s.events=events;
    change('result');if(!mechanics)sound('end');
  }
  return run;
}
