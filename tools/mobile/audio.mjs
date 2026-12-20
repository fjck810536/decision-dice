import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {playerMix,strike,voiced} from '../../lab/sound/near/score.js';
import {impact} from '../../lab/sound/near/impacts.js';

// Ask the same score that runs on the phone which clips it actually plays.
// Include alternate takes, both printers, reduced motion and cancelled pulls.
function selectedCuts(){
  const edits=new Map();
  const probe={hit(layer,time,key,start,end){
    const index=[key,start,end].join('/');
    edits.set(index,{key,index,start,end});
  }};
  const actions={
    print:['feed','short'],choicePrint:['feed','short'],
    arm:['drag','lock','cancel','release'],reel:['spin','stop'],
    big:['down','up'],small:['down','up'],dial:['step'],slide:['on','off'],
    paper:['open','sheet','older','newer','close','file','return']
  };
  for(const [part,cues] of Object.entries(actions)){
    const id=playerMix[part];
    for(const cue of cues)for(let i=0;i<3;i++)
      strike(voiced(probe,id),part==='choicePrint'?'print':part,id,cue,0,i);
  }
  for(const kind of ['floor','pair','rim','roll']){
    // Adjacent contact indices cycle all four takes. The sparse case includes
    // the extra reflection used by some surfaces.
    for(let i=0;i<4;i++)impact(probe,playerMix,{kind,power:1,pan:0,density:0},i,0);
  }
  return [...edits.values()];
}

export async function packAudio(){
  const base=new URL('../../lab/sound/near/',import.meta.url);
  const read=name=>readFile(new URL(name,base));
  const [wave,cuts,sources]=await Promise.all([read('tape.wav'),read('cuts.json').then(JSON.parse),
    read('sources.json').then(JSON.parse)]);
  // Original RIFF is 32 kHz, mono PCM16. Keep the original samples with
  // filter margins for decodeAudioData's 32 -> 48 kHz resampler.
  assert.equal(wave.toString('ascii',36,40),'data');
  assert.equal(wave.readUInt32LE(20),0x00010001);
  assert.equal(wave.readUInt32LE(24),32000);
  assert.equal(wave.readUInt16LE(34),16);
  assert.equal(wave.readUInt32LE(40),wave.length-44);
  const spans=[],index={},used=new Set();
  for(const edit of selectedCuts().sort((a,b)=>a.key.localeCompare(b.key,'en')||a.start-b.start)){
    const {key,start,end}=edit,src=cuts[key];
    assert(src.start<=start&&start<end&&end<=src.end,edit.index);
    used.add(key);
    const prev=spans.at(-1);
    if(prev?.key===key&&start-8<=prev.end){
      prev.end=Math.max(prev.end,end+8);
      prev.edits.push(edit);
    }else spans.push({key,start:start-8,end:end+8,edits:[edit]});
  }
  const header=Buffer.from(wave.subarray(0,44)),buffers=[header];
  let ms=0;
  for(const {key,start,end,edits} of spans){
    const src=cuts[key],from=Math.round(src.offset*1000)+start-src.start;
    const samples=Buffer.alloc((end-start)*64);
    const first=Math.max(0,from),last=Math.min(from+end-start,(wave.length-44)/64);
    wave.copy(samples,(first-from)*64,44+first*64,44+last*64);
    buffers.push(samples);
    for(const e of edits)index[e.index]={start:e.start,end:e.end,offset:(ms+e.start-start)/1000};
    ms+=end-start;
  }
  header.writeUInt32LE(ms*64+36,4);
  header.writeUInt32LE(ms*64,40);
  const authors=new Map();
  for(const key of used){
    const src=sources.find(s=>s.id===key);
    assert(src?.author&&src.page&&['CC0 1.0','CC BY 4.0'].includes(src.license),key);
    if(!authors.has(src.page))authors.set(src.page,src);
  }
  const credits=['Freesound · 單聲道節錄、裁切、濾波、變速及分層混音',
    'CC BY 4.0','https://creativecommons.org/licenses/by/4.0/',
    'CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/',
    ...[...authors.values()].flatMap(s=>[s.title,s.author+' · '+s.license,s.page]),
    'Kenney · CC0 1.0','Casino Audio · cardShove1','https://kenney.nl/'];
  console.log('Player audio',Object.keys(index).length,'cuts,',ms,'ms of PCM');
  return {wave:Buffer.concat(buffers),index,credits};
}
