// Swap the local server's release while the same game and menu stay open.
// No live deployment or mutation of the files being published is needed.
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {chromium,webkit} from '@playwright/test';

const {version}=JSON.parse(await readFile('package.json','utf8'));
const next=version.replace(/\d+$/,n=>String(Number(n)+1));
const prefix='/decision-dice/',out='test-results/update';
await mkdir(out,{recursive:true});
const mime={js:'text/javascript',html:'text/html; charset=utf-8',webmanifest:'application/manifest+json',png:'image/png'};
const files=new Map();
for(const name of ['index.html','player.js','sw.js','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png']){
  files.set(name,await readFile('dist/site/'+name));
}
const current=files.get('player.js').toString('utf8',3,19);
const id='0000000000000002';
const simulated=new Map(files);
for(const name of ['index.html','player.js','sw.js']){
  const content=files.get(name).toString().replaceAll(current,id)
    .replace('data-version="'+version+'"','data-version="'+next+'"')
    .replace('const version="'+version+'"','const version="'+next+'"');
  simulated.set(name,content);
}
let release;
const server=createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(prefix.length)||'index.html';
  const data=(release==='old'?files:simulated).get(file);
  if(!data||!req.url.startsWith(prefix)){res.writeHead(404);res.end();return;}
  if(release==='broken'&&file==='player.js'){res.writeHead(503);res.end();return;}
  res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-store'});
  res.end(data);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+prefix;
try{
  for(const driver of [chromium,webkit]){
    release='old';
    const browser=await driver.launch(driver===chromium?{channel:'chrome'}:{});
    try{
      const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
      const ready=async expected=>{
        const p=await context.newPage();
        await p.goto(url);
        await p.waitForSelector('#offline[data-state=ready]',{state:'attached'});
        await p.locator('#menu').tap();
        const badge=p.locator('dialog .sheet > .status:last-child');
        assert.equal(await badge.textContent(),'VER '+expected+' 已可離線使用');
        return p;
      };
      const p=await ready(version);
      release='broken';
      await p.evaluate(async()=>{
        const reg=await navigator.serviceWorker.ready;
        const failure=new Promise(resolve=>reg.addEventListener('updatefound',()=>{
          const worker=reg.installing;
          worker.addEventListener('statechange',()=>{if(worker.state==='redundant')resolve();});
        },{once:true}));
        await reg.update();
        await Promise.race([failure,new Promise((_,reject)=>
          setTimeout(()=>reject(Error('Expected incomplete release to fail')),15000))]);
      });
      assert.equal(await p.locator('#offline').getAttribute('data-state'),'ready');
      await context.setOffline(true);
      await p.close();
      const old=await ready(version);
      const badge=old.locator('.sheet > .status');
      await old.locator('.stack').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      await badge.scrollIntoViewIfNeeded();
      await old.screenshot({path:out+'/'+driver.name()+'-current.png'});
      release='new';
      await context.setOffline(false);
      // The foreground handler asks for an update even without a navigation.
      await old.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      await old.waitForSelector('#offline[data-state=update]',{state:'attached',timeout:16000});
      assert.equal(await badge.textContent(),'VER '+version+' VER '+next+' 已備妥\n重新啟動以更新');
      assert((await old.locator('script[src]').getAttribute('src')).endsWith(current));
      assert(await badge.evaluate(el=>el.getBoundingClientRect().bottom<=el.parentElement.getBoundingClientRect().bottom+1));
      await old.screenshot({path:out+'/'+driver.name()+'-available.png'});
      await old.close();
      await context.setOffline(true);
      await ready(next);
      console.log(driver.name(),version,'failed update kept old cache, live notice, offline restart',next,'OK');
    }finally{await browser.close();}
  }
}finally{server.close();}
