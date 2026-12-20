// This runs inside the browser. Record the output of the same compressor and
// master used by the opted-in machine, without monitoring the user's devices.
export async function sequence(round=1){
  const {mount}=await import('/lab/sound/near/live.js');
  const {audioEngine:engine}=await import('/src/audio/audio-engine.js');
  const ctx=engine.context;
  await ctx.resume();
  const sampleRate=ctx.sampleRate;
  const code=`class Capture extends AudioWorkletProcessor {
    process([input]){
      if(input[0])this.port.postMessage([currentFrame,input[0],input[1]||input[0]]);
      return true;
    }
  }
  registerProcessor('near-recorder',Capture);`;
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  await ctx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);
  const recorder=new AudioWorkletNode(ctx,'near-recorder',{channelCount:2,channelCountMode:'explicit'});
  const m=await mount(engine),chunks=[];
  // For the final full-chain check use the author's per-contact choices.
  // Keep the comparison renders and the blind starting preset independent.
  const selected=round===4?(await import('/lab/sound/near/score.js')).playerMix:undefined;
  if(round>1)window.postMessage({type:'near-config',round,selected},location.origin);
  engine.master.disconnect();
  engine.master.connect(recorder).connect(ctx.destination);
  recorder.port.onmessage=e=>chunks.push(e.data);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const marks={};
  const mark=id=>marks[id]=Math.round(ctx.currentTime*sampleRate);
  await wait(120);
  mark('start');
  m.press('fire',false);
  await wait(510);mark('up');m.release('fire');
  await wait(300);mark('keys');
  for(let i=0;i<3;i++){
    m.press('add',false);await wait(95);m.release('add');await wait(141);
  }
  mark('dial');m.turn(1);await wait(240);m.turn(6);
  await wait(420);mark('slider');m.slide(true);await wait(480);m.slide(false);
  await wait(470);mark('drag');
  for(const d of [.15,.31,.44]){m.motion(d);await wait(57);}
  await wait(430);mark('cancel');m.back(true);
  await wait(510);mark('swing');
  m.auto();await wait(145);m.lock();await wait(55);m.back();
  mark('spin');m.reel({final:false});await wait(920);m.reel({final:true});mark('stop');
  await wait(780);mark('paper');m.print(undefined,false,'choice');await wait(1270);
  if(round>1){mark('dicePaper');m.print(undefined,false,'dice');await wait(1270);}
  const paperActions=['open','older','newer','close','file'];
  if(round>=3){
    for(const act of paperActions){
      mark(act);m.paper(act,'stack');await wait(450);
    }
  }
  const kinds=['floor','pair','rim','roll'];
  if(round===4){
    for(const kind of kinds){
      mark(kind);
      m.collision({kind,at:0,pan:-.35,power:4,density:0},0);
      await wait(280);
    }
    mark('crowd');
    for(let i=0;i<50;i++){
      m.collision({kind:kinds[i%4],at:22*i,pan:i%2?.72:-.72,power:13,density:Math.min(4,i)},i);
      await wait(22);
    }
    await wait(360);
  }
  const skip=new AbortController();
  mark('skip');m.print(skip.signal);await wait(230);skip.abort();mark('abort');await wait(930);
  mark('muted');engine.setMuted(true);m.turn(4);await wait(240);mark('unmute');engine.setMuted(false);
  m.reel({final:false});await wait(180);m.cut();mark('cut');await wait(380);
  mark('end');await wait(80);
  recorder.disconnect();await ctx.close();
  const first=marks.start-Math.round(sampleRate*.08);
  const length=marks.end-first,pcm=new Int16Array(length*2);
  let peak=0,energy=0,diff=0;
  for(const [frame,l,r] of chunks){
    for(let i=0;i<l.length;i++){
      const j=frame+i-first;
      if(j<0||j>=length)continue;
      peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
      diff+=Math.abs(l[i]-r[i]);energy+=l[i]**2+r[i]**2;
      pcm[2*j]=Math.round(l[i]*32767);pcm[2*j+1]=Math.round(r[i]*32767);
    }
  }
  function region(start,end){
    let max=0;
    for(let i=(start-first)*2;i<(end-first)*2;i++)max=Math.max(max,Math.abs(pcm[i]));
    return max/32767;
  }
  const gaps=['up','cancel','muted','unmute','end'].map(k=>region(marks[k]-Math.floor(sampleRate*.12),marks[k]-256));
  const dice=round===4?kinds.map(k=>region(marks[k],marks[k]+Math.round(sampleRate*.2))):[];
  const leaves=round>=3?paperActions.map(k=>region(marks[k],marks[k]+Math.round(sampleRate*.34))):[];
  const friction=region(marks.drag,marks.cancel);
  const bearing=Array.from({length:7},(_,i)=>region(marks.spin+Math.round(sampleRate*(.1+i*.1)),marks.spin+Math.round(sampleRate*(.2+i*.1))));
  let data='';
  const view=new Uint8Array(pcm.buffer);
  for(let i=0;i<view.length;i+=12000)data+=btoa(String.fromCharCode(...view.subarray(i,i+12000)));
  for(const key of Object.keys(marks))marks[key]=(marks[key]-first)/sampleRate;
  return {data,selected,dice,leaves,sampleRate,marks,gaps,bearing,peak,friction,rms:Math.sqrt(energy/(length*2)),difference:diff/length};
}
