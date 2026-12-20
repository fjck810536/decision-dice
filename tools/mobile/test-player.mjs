import {chromium,webkit} from '@playwright/test';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
await mkdir('test-results/player',{recursive:true});
for(const kind of [chromium,webkit]){
  const b=await kind.launch(kind===chromium?{channel:'chrome'}:{});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true});
    p.setDefaultTimeout(9000);
    const errors=[],req=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200));});
    p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,160));});
    p.on('request',r=>{if(/^https?:/.test(r.url()))req.push(r.url());});
    const tap=sel=>p.locator(sel).tap();
    const state=value=>p.waitForSelector('#shop[data-stop='+value+']');
    const shot=stage=>p.screenshot({path:'test-results/player/'+kind.name()+'-'+stage+'.png'});
    await p.goto(pathToFileURL('dist/player/index.html').href+'?tools=1&compare=1&wire=1&preset=d0&view=all');
    await p.waitForSelector('#wire',{state:'hidden'});
    await state('home');
    await p.waitForTimeout(1600);await shot('home');
    assert.equal(await p.locator('aside,#play,#compare,#versions,#inspector').count(),0);
    await tap('#menu');await p.waitForSelector('dialog[open]');
    assert(!/開發工具/.test(await p.locator('dialog[open]').innerText()));
    await p.keyboard.press('Escape');
    for(const name of ['choice','dice']){
      if(name==='choice')await tap('[data-enter=choice]');else await tap('#cross');
      await state(name);await shot(name);
      await tap('figure:visible [data-control=fire]');
      await p.waitForSelector('#resultNow',{timeout:30000});
      await p.touchscreen.tap(7,8);
      await p.waitForSelector('#shop[data-phase=result]',{timeout:800});
      await p.waitForTimeout(200);await shot(name+'-result');
      assert.equal(await p.locator('#shop').getAttribute('data-history'),name==='choice'?'1':'2');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(req,[]);
    console.log(kind.name(),'pure player · offline slot, throw, fullscreen skip, no tooling');
  }finally{await b.close();}
}
