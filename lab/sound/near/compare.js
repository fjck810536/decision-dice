import {scheduleSample} from '../foley.js';
import {strike,parts,references,roundTwo,roundThree,voiced,printFor} from './score.js';
import {families} from './contacts.js';
import {examples} from './impact-fixtures.js';
import {diceFamilies,impact,roundFour} from './impacts.js';
import {rack} from './rig.js';

const oldFlows={
  big:['catch','pull'],small:['key'],dial:['dial'],slide:['slide'],
  arm:['catch','release'],reel:['tick','stop'],print:['print','end']
};
export function perform(rig,part,id,t=0){
  const cue=(act,ms=0,v=0)=>strike(rig,part,id,act,t+ms/1000,v);
  switch(part){
    case 'arm':
      cue('drag');cue('drag',52,1);cue('drag',105,2);
      cue('lock',145);cue('release',200);break;
    case 'reel':
      for(const node of cue('spin'))if(node.loop)node.stop(t+.92,.035);
      cue('stop',920);break;
    case 'big':case 'small':
      cue('down');cue('up',275);break;
    case 'dial':cue('step');cue('step',262,1);cue('step',351,2);cue('step',437);break;
    case 'slide':cue('on');cue('off',530,1);break;
    case 'paper':cue('open');cue('older',462,1);cue('close',943,2);break;
    case 'print':cue('feed');break;
  }
}
function old(ctx,bus,recordings,part){
  const [a,b]=oldFlows[part],run=(key,ms)=>scheduleSample(ctx,bus,'sample',recordings.old,key,ms/1000);
  if(part==='reel'){
    for(let ms=0;ms<920;ms+=34+Math.round((ms/920)**2*105))run(a,ms);
  }else if(part==='dial')for(const ms of [0,262,351,437])run(a,ms);
  else{run(a,0);if(part==='slide')run(a,530);}
  if(b)run(b,{print:996,arm:200,big:275,reel:920}[part]);
}
// Measure the same sounding portion for short clicks and long mechanisms.
// K-weighting at 48 kHz, 100 ms windows with an energy gate. This comparison
// metric is intentionally shorter than an integrated programme LUFS block.
export function measure(buffer){
  const power=[],rate=buffer.sampleRate;
  let peak=0,end=0;
  for(let ch=0;ch<2;ch++){
    const y=Float64Array.from(buffer.getChannelData(ch));
    for(let i=0;i<y.length;i++){
      peak=Math.max(peak,Math.abs(y[i]));
      if(Math.abs(y[i])>.00012)end=Math.max(end,i);
    }
    for(const [b0,b1,b2,a1,a2] of [
      [1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585],
      [1,-2,1,-1.99004745483398,.99007225036621]
    ]){
      let u=0,v=0;
      for(let i=0;i<y.length;i++){
        const z=y[i]-a1*u-a2*v;
        y[i]=b0*z+b1*u+b2*v;v=u;u=z;
      }
    }
    let sum=0,j=0;
    for(let i=0;i<y.length;i++){
      sum+=y[i]**2-(i>=4800?y[i-4800]**2:0);
      if(i>=4799&&i%1200===1199){power[j]=(power[j]||0)+sum/4800;j++;}
    }
  }
  const floor=Math.max(...power)*.01;
  const live=power.filter(x=>x>floor);
  if(!live.length)throw Error('音檔沒有訊號');
  return {peak,end:end/rate,level:Math.sqrt(live.reduce((s,x)=>s+x,0)/live.length)};
}
export async function render(recordings,part,id,solo=-1,chain=null,trace=null){
  const ref=id.startsWith('@')?id.slice(1):null;
  const hits=ref?null:trace??(chain?.floor?examples.set:roundFour[part]?examples[part]:null);
  const duration=hits?hits.at(-1).at/1000+.32:chain?.paper?5.2:chain?3.18:ref?(references[ref][1]-references[ref][0])/1000+0.1:1.44;
  const ctx=new OfflineAudioContext(2,Math.ceil(48000*duration),48000);
  const rig=rack(ctx,recordings,ctx.destination);
  if(ref){
    const src=ctx.createBufferSource();
    src.buffer=recordings.clip(ref,...references[ref]);src.connect(ctx.destination);src.start();
  }else if(id==='old')old(ctx,ctx.destination,recordings,part);
  else{
    if(solo>=0)rig.channels.forEach((g,i)=>g.gain.value=Number(i===solo));
    if(hits){
      const mix=chain??{[part]:id};
      hits.forEach((e,i)=>impact(rig,mix,e,i,.018+e.at/1000));
    }else if(chain){
      // Mirror the 145+55 ms pull, 920 ms spin and two 390 ms readouts.
      const run=chain.paper?[['big',0],['small',.73],['dial',1.4],['slide',2.34],['paper',3.55]]:
        [['arm',0],['reel',.2],['print',1.9]];
      for(const [key,t] of run){
        const voice=key==='print'?printFor(chain,'choice'):chain[key];
        perform(voiced(rig,voice),key,voice,t);
      }
    }else perform(rig,part,id);
  }
  const buffer=await ctx.startRendering();
  return {id,buffer,...measure(buffer)};
}
export async function compare(recordings,part,round=1,trace=null){
  const second=round===2,third=round===3,fourth=round===4;
  // Retain the original headroom even though only two choices are displayed.
  if(second&&part==='reel')return (await compare(recordings,part))
    .filter(item=>Object.hasOwn(parts.reel.versions,item.id));
  const suite=(third||fourth)&&part==='set';
  const choices=(fourth?roundFour:third?roundThree:second?roundTwo:parts)[part],list=[];
  const refs=third||fourth?[]:second?{print:['@lxFeed'],arm:['@arm']}[part]:
    ['@'+choices.ref,...(part==='print'?['@bill']:[]),'old'];
  if(suite){
    for(const [i,family] of (fourth?diceFamilies:families).entries())
      list.push(await render(recordings,part,'set-'+(i+1),-1,family,trace));
  }else{
    for(const id of [...refs,...Object.keys(choices.versions)])
      list.push(await render(recordings,part,id));
  }
  // Lower the entire group if any member would clip. Never normalise the
  // individual stems — their ratios are the subject of the comparison.
  const target=Math.min(.059,...list.map(t=>.70*t.level/t.peak));
  for(const item of list)item.trim=target/item.level;
  return list;
}
