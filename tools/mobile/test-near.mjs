import {chromium,webkit} from '@playwright/test';
import {createServer} from 'vite';
import {sequence} from './near-sequence.mjs';
import {mkdir,writeFile,copyFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const second=process.argv.includes('--second');
const third=process.argv.includes('--third');
const fourth=process.argv.includes('--fourth');
const round=fourth?4:third?3:second?2:1;
const root=fourth?'dist/near-4':third?'dist/near-3':second?'dist/near-2':'dist/near';
await mkdir(root,{recursive:true});
for(const file of ['CREDITS.md','sources.json','cuts.json'])await copyFile('lab/sound/near/'+file,root+'/'+file);
await copyFile('lab/sound/CREDITS.md',root+'/legacy-credits.md');
async function save(name,data,rate=48000){
  const pcm=Buffer.from(data,'base64'),header=Buffer.alloc(44);
  header.write('RIFF');header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8);
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22);
  header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*4,28);
  header.writeUInt16LE(4,32);header.writeUInt16LE(16,34);header.write('data',36);
  header.writeUInt32LE(pcm.length,40);
  await writeFile(root+'/'+name+'.wav',Buffer.concat([header,pcm]));
}
const server=await createServer({server:{host:'127.0.0.1',port:0},cacheDir:'node_modules/.vite-near-render'});
await server.listen();
try{
  for(const driver of [chromium,webkit]){
    const chrome=driver===chromium;
    const browser=await driver.launch(chrome?{channel:'chrome'}:{});
    try{
      const p=await browser.newPage();
      await p.goto(server.resolvedUrls.local[0]+'lab/sound/?round='+round);
      const names=await p.evaluate(async()=>{
        const {bank}=await import('./near/rig.js');
        window.tape=await bank(new OfflineAudioContext(2,256,48000),true);
        return (await import('./near/score.js')).names;
      });
      const report={};
      for(const name of fourth?['floor','pair','rim','roll','set']:third?['big','small','dial','slide','paper','chain']:second?['print','arm','reel','chain']:names){
        const results=await p.evaluate(async({name,chrome,round})=>{
          const {compare,render}=await import('./near/compare.js');
          const legacyRun=round===2&&name==='chain';
          const group=legacyRun?[]:await compare(window.tape,name==='chain'?'set':name,round);
          if(legacyRun){
            for(const arm of ['R3','R4'])for(const reel of ['R1','R2'])for(const choicePrint of ['P4','P5']){
              const id=[arm,reel,choicePrint].join('-');
              const item=await render(window.tape,name,id,-1,{arm,reel,choicePrint,print:'P4'});
              group.push({...item,trim:1});
            }
          }
          if(round>=3&&name!=='chain'){
            for(const item of group){
              // Every layer must have audible samples and sum back to the same mix.
              const mix=new Float32Array(item.buffer.length);
              const sequence=name==='set'?(await import('./near/impacts.js')).diceFamilies[group.indexOf(item)]:null;
              for(let k=0;k<4;k++){
                const stem=await render(window.tape,name,item.id,k,sequence);
                const samples=stem.buffer.getChannelData(0);
                for(let i=0;i<mix.length;i++)mix[i]+=samples[i];
              }
              const dry=item.buffer.getChannelData(0);
              // Separate browser renders can differ slightly at automation boundaries.
              item.delta=Math.sqrt(mix.reduce((d,s,i)=>d+(s-dry[i])**2,0)/mix.length);
              if(item.delta>.000032)throw Error('Layer RMS '+item.id+' '+item.delta);
            }
          }
          return group.map(({id,buffer,trim,peak,end,level,delta})=>{
            const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
            const pcm=new Int16Array(l.length*2);
            let left=0,right=0,last=0;
            for(let i=0;i<l.length;i++){
              const a=l[i]*trim,b=r[i]*trim;
              left+=a*a;right+=b*b;
              if(i>=l.length-960)last=Math.max(last,Math.abs(a),Math.abs(b));
              pcm[2*i]=Math.round(a*32767);pcm[2*i+1]=Math.round(b*32767);
            }
            let data='';
            if(chrome){
              const view=new Uint8Array(pcm.buffer);
              for(let i=0;i<view.length;i+=12000)data+=btoa(String.fromCharCode(...view.subarray(i,i+12000)));
            }
            return {id,trim,delta,peak:20*Math.log10(peak*trim),level:20*Math.log10(level*trim),
              left:Math.sqrt(left/l.length),right:Math.sqrt(right/l.length),last,end,data};
          });
        },{name,chrome,round});
        report[name]={};
        for(const {data,...result} of results){
          const {id,peak,left,right,last,level}=result;
          assert(peak<-2.9&&left>.0001&&right>.0001&&last<.0001,name+id+JSON.stringify(result));
          if(third||name!=='chain')assert(Math.abs(level-results[0].level)<.1);
          report[name][id]=result;
          if(!chrome)continue;
          await save(name+'-'+id,data);
        }
        console.log(driver.name(),name,results[0].level.toFixed(2),results.map(t=>t.id+' '+t.peak.toFixed(1)).join(' / '));
      }
      await p.evaluate(async()=>{
        const {audioEngine:engine}=await import('/src/audio/audio-engine.js');
        const b=document.createElement('button');
        b.id='unlock';b.textContent='錄製測試';b.onclick=()=>engine.unlock();document.body.prepend(b);
      });
      await p.locator('#unlock').click();
      const {data,...capture}=await p.evaluate(sequence,round);
      const {peak,sampleRate,marks,gaps,bearing,difference}=capture;
      console.log(driver.name(),'live',sampleRate,'Hz, peak dBFS',(20*Math.log10(peak)).toFixed(2),'silent gaps',gaps);
      await writeFile(root+'/'+driver.name()+'-live.json',JSON.stringify(capture,null,2));
      if(fourth)assert(capture.dice.every(x=>x>.002),'missing collision channel');
      if(third||fourth)assert(capture.leaves.every(v=>v>.005),'missing paper action');
      assert(peak<.99&&peak>.03&&difference>.0001,'live stereo');
      assert(capture.friction>.022&&capture.friction<.35,'rail outside audition range');
      assert(gaps.every(v=>v<.0005),'unexpected sound during hold, skip, mute or reset');
      assert(bearing.every(v=>v>.001)&&marks.stop-marks.spin>.82,'bearing interrupted');
      if(chrome)await save('live',data,sampleRate);
      await writeFile(root+'/'+driver.name()+'.json',JSON.stringify(report,null,2));
    }finally{await browser.close();}
  }
}finally{await server.close();}
