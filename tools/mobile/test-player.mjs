import {chromium,webkit} from '@playwright/test';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {mkdir,readFile} from 'node:fs/promises';
import {packAudio} from './audio.mjs';
import {playerMix} from '../../lab/sound/near/score.js';

assert.deepEqual(playerMix,{
  print:'P4',choicePrint:'P5',arm:'R3',reel:'R1',big:'B4',small:'S5',dial:'D5',
  slide:'T4',paper:'F3',floor:'L3',pair:'K2',rim:'W2',roll:'G3'
});
const {wave,index}=await packAudio(),src=await readFile('lab/sound/near/tape.wav');
const original=JSON.parse(await readFile('lab/sound/near/cuts.json'));
const html=await readFile('dist/player/index.html','utf8');
assert(html.includes(wave.toString('base64'))&&!html.includes(src.toString('base64')));
for(const [id,{start,end,offset}] of Object.entries(index)){
  const old=original[id.split('/')[0]],size=(end-start)*64;
  const a=44+Math.round(offset*64000),b=44+Math.round(old.offset*64000)+(start-old.start)*64;
  assert(wave.subarray(a,a+size).equals(src.subarray(b,b+size)),id);
}
await mkdir('test-results/player',{recursive:true});
for(const kind of [chromium,webkit]){
  const b=await kind.launch(kind===chromium?{channel:'chrome'}:{});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
    p.setDefaultTimeout(9000);
    // Observe only the packaged player's Web Audio output. No hooks in the app.
    await p.addInitScript(()=>{
      window.samples=[];window.tones=0;
      const play=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.length>1){
          const data=this.buffer.getChannelData(0);
          window.samples.push({ms:Math.round(this.buffer.duration*1000),loop:this.loop,
            signal:data.some(v=>Math.abs(v)>.001)});
        }
        return play.apply(this,args);
      };
      const tone=OscillatorNode.prototype.start;
      OscillatorNode.prototype.start=function(...args){window.tones++;return tone.apply(this,args);};
    });
    const errors=[],req=[];
    const take=()=>p.evaluate(()=>window.samples.splice(0));
    const control=id=>tap('figure:visible [data-control='+id+']');
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200));});
    p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,160));});
    p.on('request',r=>{if(/^https?:/.test(r.url()))req.push(r.url());});
    const tap=sel=>p.locator(sel).tap();
    const state=value=>p.waitForSelector('#shop[data-stop='+value+']');
    const shot=stage=>p.screenshot({path:'test-results/player/'+kind.name()+'-'+stage+'.png'});
    await p.goto(pathToFileURL('dist/player/index.html').href+'?tools=1&compare=1&wire=1&preset=d0&view=all&audio=classic&round=1');
    await p.waitForSelector('#wire',{state:'hidden'});
    await state('home');
    await p.waitForTimeout(1600);await shot('home');
    assert.equal(await p.locator('aside,#play,#compare,#versions,#inspector').count(),0);
    await p.keyboard.press('Tab');
    // Mobile WebKit may send Tab to browser chrome. Exercise keyboard
    // modality independently of the browser's full keyboard access setting.
    await p.locator('#menu').focus();
    assert.equal(await p.locator('#menu').evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
    await tap('#menu');await p.waitForSelector('dialog[open]');
    assert(!/開發工具/.test(await p.locator('dialog[open]').innerText()));
    await tap('.credits summary');
    await p.locator('.credits').getByText(/^YleArkisto · CC BY/).waitFor({state:'attached'});
    assert.match(await p.locator('.credits').textContent(),/designerschoice/);
    await p.keyboard.press('Escape');
    for(const name of ['choice','dice']){
      if(name==='choice')await tap('[data-enter=choice]');else await tap('#cross');
      await state(name);await shot(name);
      assert.equal(await p.evaluate(()=>window.tones),0,'no electronic fallback on entry');
      await take();
      if(name==='dice'){
        await tap('#mute');await control('dial');
        assert.deepEqual(await take(),[]);
        await tap('#mute');
        for(const key of ['dial','mode','mode','add','add'])await control(key);
        assert((await take()).length>=16,'dial, switch and keys');
      }
      await control('fire');
      await p.waitForSelector('#resultNow',{timeout:30000});
      const voices=await take();
      assert(voices.every(v=>v.signal));
      if(name==='choice'){
        assert.equal(voices.filter(v=>v.loop).length,3,'R1 bearings');
        assert(voices.some(v=>v.ms===245),'R3 latch');
      }else{
        assert(voices.length>10&&voices.some(v=>v.ms<=84),'live contacts');
        assert(!voices.some(v=>v.loop));
      }
      await p.waitForSelector('#shop[data-phase=printing]');
      await p.waitForSelector('#shop[data-phase=result]');
      const feed=(await take()).map(v=>v.ms);
      assert(feed.includes(name==='choice'?376:930)&&!feed.includes(name==='choice'?930:376),
        'printer '+name+' '+feed.join());
      await p.waitForTimeout(200);await shot(name+'-result');
      assert.equal(await p.locator('#shop').getAttribute('data-history'),name==='choice'?'1':'2');
    }
    await control('paper');await p.waitForSelector('dialog[open]');
    const receipt=p.locator('.sheet');
    await receipt.evaluate(node=>node.closest('.stack').getAnimations()[0]?.finished);
    assert.equal(await receipt.evaluate(node=>getComputedStyle(node).userSelect),'none');
    const rect=await receipt.boundingBox();
    await p.mouse.move(rect.x+15,rect.y+35);
    await p.mouse.down();
    await p.mouse.move(rect.x+rect.width-15,rect.y+rect.height-25,{steps:8});
    await p.mouse.up();
    assert.equal(await p.evaluate(()=>String(getSelection())), '');
    assert((await take()).length>=4,'F3');
    await tap('.reader .return');await p.waitForSelector('dialog[open]',{state:'hidden'});
    assert.equal(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'none');
    await control('fire');await p.waitForSelector('#resultNow',{timeout:30000});
    await p.touchscreen.tap(7,8);
    await p.waitForSelector('#shop[data-phase=result]',{timeout:800});
    assert.equal(await p.locator('#shop').getAttribute('data-history'),'3');
    assert.equal(await p.evaluate(()=>window.tones),0,'no chime or electronic fallback');
    assert.deepEqual(errors,[]);assert.deepEqual(req,[]);
    console.log(kind.name(),'offline player · arm, reels, live contacts, controls, separate feeds, ticket, mute, skip, no chime/tools');
  }finally{await b.close();}
}
