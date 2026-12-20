import {bank,rack} from './rig.js';
import {playerMix,defaults,secondDefaults,thirdDefaults,fourthDefaults,checked,strike,roundTwo,roundThree,roundFour,voiced,printFor} from './score.js';

import {observeRoll} from './impact-trace.js';
import {impact} from './impacts.js';

// The offline app uses a fixed mix. Only the audition frame can exchange
// settings or contact traces with a parent window.
export async function mount(engine){
  const tape=await bank(new OfflineAudioContext(2,128,48000));
  const round=import.meta.env.PLAYER_ONLY?'4':new URLSearchParams(location.search).get('round');
  const fourth=round==='4';
  let chosen=import.meta.env.PLAYER_ONLY?playerMix:fourth?fourthDefaults:round==='3'?thirdDefaults:round==='2'?secondDefaults:defaults;
  let levels=[1,1,1,1],rig,diceRig,muted=false,down,spin=false,loops=[],drag=[];
  const count={};
  let position=0,lastDrag=-1,lastMotion=-1;
  function bus(){
    if(muted||engine.isMuted||!engine.master||document.hidden)return;
    if(!rig){
      const ctx=engine.context,limit=ctx.createDynamicsCompressor();
      limit.threshold.value=-7;limit.knee.value=6;limit.ratio.value=8;
      limit.attack.value=.002;limit.release.value=.1;
      limit.connect(engine.master);
      rig=rack(ctx,tape,limit);
      if(fourth)diceRig=rack(ctx,tape,limit);
      (diceRig??rig).levels(levels);
    }
    return rig;
  }
  function fire(part,action,delay=0,velocity=1,station){
    if(!bus())return [];
    const key=part==='slide'?part:part+'.'+action+(station?'.'+station:'');
    const id=part==='print'?printFor(chosen,station):chosen[part];
    const first=part==='paper'?({older:1,newer:2,close:2,return:2,file:1}[action]??0):0;
    const i=count[key]??first,time=engine.context.currentTime+delay;
    count[key]=(i+1)%3;
    const handles=strike(voiced(rig,id),part,id,action,time,i,velocity);
    if(!import.meta.env.PLAYER_ONLY)window.dispatchEvent(new CustomEvent('mechanism',{detail:{part,action,id,time}}));
    return handles;
  }
  function cut(){
    rig?.stop();diceRig?.stop();loops=[];drag=[];spin=false;position=0;down=null;
  }
  function motion(x){
    const d=Math.abs(x-position),now=performance.now();
    if(!d)return;
    const velocity=Math.min(1,d*420/Math.max(12,now-lastMotion));
    lastMotion=now;position=x;
    if(!x||x===1||now-lastDrag<34)return;
    lastDrag=now;
    drag=fire('arm','drag',0,velocity);
  }
  function quietDrag(){
    drag.forEach(h=>h.stop());drag=[];position=0;
  }
  function reel({final}){
    if(final){
      loops.forEach(h=>h.stop(undefined,.033));loops=[];
      if(spin)fire('reel','stop');
      spin=false;
    }else if(!spin){
      spin=true;
      loops=fire('reel','spin').filter(h=>h.loop);
    }
  }
  const buttons={fire:'big',add:'small',sub:'small',up:'small',down:'small'};
  function press(id,choice){
    if(choice||!buttons[id])return;
    down=id;fire(buttons[id],'down');
  }
  function release(id,simulate=false){
    if(!buttons[id])return;
    if(down===id){fire(buttons[id],'up');down=null;}
    else if(simulate){fire(buttons[id],'down');fire(buttons[id],'up',.087);}
  }
  function print(signal,short,station){
    if(signal?.aborted)return;
    const voices=fire('print',short?'short':'feed',0,1,station);
    signal?.addEventListener('abort',()=>voices.forEach(h=>h.stop()),{once:true});
  }
  function configure(data){
    chosen=checked(data.selected,fourth?roundFour:data.round===3?roundThree:data.round===2?roundTwo:undefined);
    levels=[0,1,2,3].map(i=>Number.isFinite(data.levels?.[i])?Math.max(0,Math.min(1.5,data.levels[i])):1);
    (diceRig??rig)?.levels(levels);
    if(muted!==!!data.paused){
      muted=!!data.paused;
      if(muted)cut();
      // Also silence any retained 2.9 impacts in the hidden machine.
      if(engine.master&&!engine.isMuted)
        engine.master.gain.setTargetAtTime(muted?0:.9,engine.context.currentTime,.008);
    }
  }
  if(!import.meta.env.PLAYER_ONLY)window.addEventListener('message',e=>{
    if(e.origin===location.origin&&e.source===parent&&e.data?.type==='near-config')configure(e.data);
  });
  window.addEventListener('pagehide',cut);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cut();});
  if(!import.meta.env.PLAYER_ONLY&&parent!==window)parent.postMessage({type:'near-ready'},location.origin);
  // Successive substeps can arrive in a single animation frame. Keep their
  // spacing on the audio clock without letting a slow frame queue a long echo.
  function collision(note,index){
    if(!bus())return;
    const now=engine.context.currentTime;
    if(!index)last=null;
    const time=last?Math.max(now,Math.min(now+.042,last.time+(note.at-last.at)/1000)):now;
    last={time,at:note.at};
    impact(diceRig,chosen,note,index,time);
    if(!import.meta.env.PLAYER_ONLY)window.dispatchEvent(new CustomEvent('mechanism',{detail:{
      part:note.kind,action:'impact',id:chosen[note.kind],time
    }}));
  }
  let last;
  function watch(engine){
    const track=observeRoll(engine,collision,!import.meta.env.PLAYER_ONLY);
    return {...track,finish(){
      track.stop();
      if(!import.meta.env.PLAYER_ONLY&&parent!==window&&track.trace.length)
        parent.postMessage({type:'near-trace',trace:track.trace},location.origin);
    }};
  }
  return {press,release,motion,reel,print,cut,
    watch:fourth?watch:null,collision:fourth?collision:null,
    paper(action,kind){
      if(!chosen.paper)return false;
      void engine.unlock();
      const single=kind==='ticket';
      const cue=single&&action==='open'?'sheet':single&&action==='close'?'return':action;
      fire('paper',cue);
      return true;
    },
    lock(){quietDrag();fire('arm','lock');},
    auto(){for(let i=0;i<3;i++)fire('arm','drag',i*.05);},
    back(cancel=false){quietDrag();fire('arm',cancel?'cancel':'release');},
    turn(n){
      for(let i=0;i<Math.abs(n);i++)fire('dial','step',i*.024);
    },
    slide(on){fire('slide',on?'on':'off');},
    cancel(id,choice){
      if(id==='fire'&&choice){if(position) this.back(true);else quietDrag();}
      else release(id);
    }
  };
}
