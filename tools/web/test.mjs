import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {chromium,webkit} from '@playwright/test';

const remote=process.argv.includes('--public'),prefix='/decision-dice/';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const output='test-results/'+(remote?'public':'site');
await mkdir(output,{recursive:true});
const mime={'html':'text/html; charset=utf-8',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'};
const server=createServer(async(req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(prefix.length)||'index.html';
  if(!req.url.startsWith(prefix)||!/^[a-z0-9.-]+$/.test(file)||!(file.split('.').pop() in mime)){
    res.writeHead(404);res.end();return;
  }
  try{
    const data=await readFile('dist/site/'+file);
    res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-store'});
    res.end(data);
  }catch{res.writeHead(404);res.end();}
});
if(!remote)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=(remote?'https://fjck810536.github.io':'http://127.0.0.1:'+server.address().port)+prefix;
const revision=(await readFile('dist/site/player.js','utf8')).slice(3,19);
try{
  for(const driver of [chromium,webkit]){
    const browser=await driver.launch(driver===chromium?{channel:'chrome'}:{});
    try{
      const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
      const errors=[];
      async function open(query){
        const p=await context.newPage();
        p.setDefaultTimeout(16000);
        p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,150));});
        p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,140));});
        const response=await p.goto(url+query,{timeout:60000});
        assert(response.ok(),String(response.status()));
        if(query)assert(response.fromServiceWorker(),'offline document not from worker');
        await p.locator('#wire').waitFor({state:'hidden'});
        assert((await p.locator('script[src]').getAttribute('src')).endsWith(revision),'release mismatch');
        await p.waitForSelector('#offline[data-state=ready]',{state:'attached'});
        assert.equal(await p.locator('aside,#play,#compare,#versions').count(),0);
        return p;
      }
      const first=await open('');
      const info=await first.evaluate(async()=>{
        const c=await caches.open((await caches.keys()).find(k=>k.startsWith('decision-dice:')));
        const entries=await c.keys();
        const manifest=await (await c.match('./manifest.webmanifest')).json();
        return {manifest,n:entries.length,scope:(await navigator.serviceWorker.ready).scope};
      });
      assert.equal(info.scope,url);
      assert.equal(info.manifest.display,'standalone');
      assert.equal(info.manifest.start_url,'./');
      assert.equal(info.n,6);
      await first.locator('#menu').tap();
      await first.locator('dialog .status').waitFor();
      const label='VER '+version+' 已可離線使用';
      assert.equal(await first.locator('dialog .sheet > .status:last-child').textContent(),label);
      await first.locator('.stack').evaluate(node=>Promise.all(node.getAnimations().map(a=>a.finished)));
      await first.screenshot({path:output+'/'+driver.name()+'-guide.png',scale:'css'});
      await first.close();
      await context.setOffline(true);
      const p=await open('?offline-test=1&tools=1');
      const tap=sel=>p.locator(sel).tap();
      const control=id=>tap('figure:visible [data-control='+id+']');
      await tap('#menu');
      assert.equal(await p.locator('dialog .sheet > .status:last-child').textContent(),label);
      await tap('.reader .return');
      await p.waitForSelector('dialog',{state:'hidden'});
      await tap('[data-enter=choice]');
      await p.waitForSelector('#shop[data-stop=choice]');
      await control('list');
      const input=p.locator('.entry input').first();
      await input.fill('豆花加花生');
      await input.selectText();
      assert.deepEqual(await input.evaluate(el=>[el.selectionStart,el.selectionEnd,getComputedStyle(el).userSelect]),[0,5,'text']);
      await tap('.reader .return');
      await p.waitForSelector('dialog',{state:'hidden'});
      assert.equal(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'none');
      for(const node of ['#state','.glass button','#menu','.spoken']){
        assert.equal(await p.locator(node).first().evaluate(el=>getComputedStyle(el).userSelect),'none');
      }
      for(const [name,count] of [['choice',1],['dice',2]]){
        if(count===2){
          await tap('#cross');await p.waitForSelector('#shop[data-stop=dice]');
        }
        await control('fire');
        await p.waitForSelector('#resultNow',{timeout:30000});
        await p.touchscreen.tap(9,11);
        await p.waitForSelector('#shop[data-phase=result]');
        assert.equal(await p.locator('#shop').getAttribute('data-history'),String(count));
        await p.screenshot({path:output+'/'+driver.name()+'-'+name+'.png',scale:'css'});
      }
      assert.deepEqual(errors,[]);
      console.log(driver.name(),url,revision,'offline relaunch, controls, text editing, slot, physical dice and ledger OK');
    }finally{await browser.close();}
  }
}finally{server.close();}
