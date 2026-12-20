// Record only the game's master bus, without a microphone or system capture.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';

const out='dist/sound';
await mkdir(out,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:0},cacheDir:'node_modules/.vite-sound'});
await server.listen();
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]+'lab/sound/');
  const press=name=>page.getByRole('button',{name,exact:true}).click();
  await press('按鍵取樣');
  await page.waitForTimeout(500);
  await page.evaluate(async()=>{
    const {audioEngine:bus}=await import('/src/audio/audio-engine.js');
    const c=bus.context;
    window.pcm=[];
    const processor=`class Capture extends AudioWorkletProcessor {
      process(inputs){
        const mono=inputs[0][0];
        if(mono)this.port.postMessage(mono);
        return true;
      }
    }
    registerProcessor('capture',Capture)`;
    const url=URL.createObjectURL(new Blob([processor],{type:'text/javascript'}));
    await c.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const n=new AudioWorkletNode(c,'capture');
    n.port.onmessage=({data})=>window.pcm.push(data);
    n.connect(c.destination);
    const original=c.createGain.bind(c);
    c.createGain=()=>{
      const g=original(),connect=g.connect.bind(g);
      g.connect=(dest,...params)=>connect(dest===c.destination?n:dest,...params);
      return g;
    };
  });
  for(const [id,label] of Object.entries({sample:'取樣',synth:'合成',classic:'電子'})){
    await page.evaluate(()=>{window.pcm=[];});
    await press('整段'+label);
    await page.waitForTimeout(4700);
    const {samples,rate}=await page.evaluate(async()=>{
      const {audioEngine:bus}=await import('/src/audio/audio-engine.js');
      return {samples:window.pcm.map(a=>Array.from(a)),rate:bus.context.sampleRate};
    });
    const data=samples.flat();
    let peak=0,sum=0;
    const wav=Buffer.alloc(44+data.length*2);
    wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
    wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
    wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);
    wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
    wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
    for(const [i,v] of data.entries()){
      peak=Math.max(peak,Math.abs(v));sum+=v*v;
      assert(Math.abs(v)<1,'clipping');
      wav.writeInt16LE(Math.round(32767*v),44+2*i);
    }
    assert(peak>.01 && data.length>rate*4,'empty or incomplete capture');
    const db=x=>(20*Math.log10(x)).toFixed(1);
    console.log(id,rate,'Hz',db(peak),'dBFS peak',db(Math.sqrt(sum/data.length)),'dBFS RMS');
    await writeFile(out+'/'+id+'.wav',wav);
    await press('停止');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await server.close();
}
