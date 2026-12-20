import {chromium,webkit} from '@playwright/test';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const baseline=process.argv[2];
const url=pathToFileURL(baseline||'dist/player/index.html').href;
for(const driver of [chromium,webkit]){
  const browser=await driver.launch(driver===chromium?{channel:'chrome'}:{});
  try{
    for(const first of ['dice','choice']){
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
      await page.addInitScript(()=>{
        const work=window.work={programs:0,decodes:0};
        for(const [proto,fn,key] of [[WebGL2RenderingContext.prototype,'linkProgram','programs'],
          [BaseAudioContext.prototype,'decodeAudioData','decodes']]){
          const original=proto[fn];
          proto[fn]=function(...args){work[key]++;return original.apply(this,args);};
        }
        window.AudioContext=class extends AudioContext{
          constructor(...args){
            const t=performance.now();
            super(...args);
            work.openAudio=Math.round(performance.now()-t);
          }
        };
        const deltas=[];
        let last;
        function tick(){
          const now=performance.now();
          if(last)deltas.push(now-last);
          last=now;
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        window.sample=()=>({at:Math.round(performance.now()),...work,worst:Math.round(Math.max(0,...deltas.splice(0)))});
      });
      await page.goto(url);
      await page.locator('#wire').waitFor({state:'hidden'});
      const home=await page.evaluate(()=>window.sample());
      await page.waitForTimeout(1100);
      const entry=await page.evaluate(()=>window.sample());
      const results=[];
      for(const target of [first,first==='choice'?'dice':'choice']){
        await page.locator(target===first?'[data-enter='+target+']':'#cross').tap();
        await page.waitForSelector('#shop[data-stop='+target+']');
        await page.waitForTimeout(200);
        results.push(await page.evaluate(()=>window.sample()));
      }
      console.log(driver.name(),first,'ready / home / approach / cross',JSON.stringify([home,entry,...results]));
      if(!baseline){
        assert(home.programs>0&&home.decodes>=2&&home.openAudio>=0);
        assert.equal(results.at(-1).openAudio,home.openAudio);
        assert.equal(results.at(-1).programs,home.programs,'late shader link');
        assert.equal(results.at(-1).decodes,home.decodes,'late sound decode');
        assert.equal(await page.locator('#shop').getAttribute('data-history'),'0');
      }
      await page.close();
    }
  }finally{await browser.close();}
}
