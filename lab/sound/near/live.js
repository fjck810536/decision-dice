import {bank,rack} from './rig.js';
import {defaults,secondDefaults,thirdDefaults,checked,strike,roundTwo,roundThree,voiced,printFor} from './score.js';

// Only mounted by the opt-in lab frame. No outcome, pool or random stream
// travels over this interface. The parent may only change acoustic settings.
export async function mount(engine){
  const tape=await bank(new OfflineAudioContext(2,128,48000));
  const round=new URLSearchParams(location.search).get('round');
  let chosen=round==='3'?thirdDefaults:round==='2'?secondDefaults:defaults;
  let levels=[1,1,1,1],rig,muted=false,down,spin=false,loops=[],drag=[];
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
      rig.levels(levels);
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
    window.dispatchEvent(new CustomEvent('mechanism',{detail:{part,action,id,time}}));
    return handles;
  }
  function cut(){
    rig?.stop();loops=[];drag=[];spin=false;position=0;down=null;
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
    chosen=checked(data.selected,data.round===3?roundThree:data.round===2?roundTwo:undefined);
    levels=[0,1,2,3].map(i=>Number.isFinite(data.levels?.[i])?Math.max(0,Math.min(1.5,data.levels[i])):1);
    rig?.levels(levels);
    if(muted!==!!data.paused){
      muted=!!data.paused;
      if(muted)cut();
      // Also silence any retained 2.9 impacts in the hidden machine.
      if(engine.master&&!engine.isMuted)
        engine.master.gain.setTargetAtTime(muted?0:.9,engine.context.currentTime,.008);
    }
  }
  window.addEventListener('message',e=>{
    if(e.origin===location.origin&&e.source===parent&&e.data?.type==='near-config')configure(e.data);
  });
  window.addEventListener('pagehide',cut);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cut();});
  if(parent!==window)parent.postMessage({type:'near-ready'},location.origin);
  return {press,release,motion,reel,print,cut,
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
