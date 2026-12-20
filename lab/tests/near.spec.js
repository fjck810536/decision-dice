import {test,expect} from '@playwright/test';

const start='./sound/near/';
const mode=(p,id)=>p.locator('[data-mode='+id+']').tap();
const store=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('decision-dice:near:1')));
const shot=(page,info,file)=>page.screenshot({path:info.outputPath(file+'.png'),scale:'css',fullPage:true});
test.beforeEach(async({page})=>{
  page.on('response',r=>{if(!r.ok()&&r.status()>=400)console.error(r.status(),r.url().slice(0,160));});
  await page.goto(start);
  await expect(page.locator('#choices button')).toHaveCount(6);
});
test.afterEach(async({page})=>expect(await page.pageErrors()).toEqual([]));

test('盲聽先選再揭曉、分層播放、真機與本機偏好',async({page},info)=>{
  const choices=page.locator('#choices button');
  await expect(choices.allTextContents()).resolves.toEqual(['A','B','C','D','E','F']);
  await expect(page.locator('#vote')).toBeDisabled();
  for(const [width,height] of [[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024],[1200,850]]){
    await page.setViewportSize({width,height});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    const rect=await choices.last().boundingBox();expect(rect.width).toBeGreaterThanOrEqual(44);
    if([320,390,1200].includes(width))await shot(page,info,'blind'+width);
  }
  await choices.first().tap();
  await expect(page.locator('#lamp')).toContainText('PLAY');
  await choices.last().tap();
  await page.locator('#vote').tap();
  await expect(page.locator('#vote')).toBeHidden();
  const history=(await store(page)).history;
  expect(history).toHaveLength(1);
  expect(history[0].pick).toEqual(history[0].order[5]);
  await page.locator('#shuffle').tap();
  await expect(choices.last()).toHaveText('F');
  await mode(page,'mix');
  await choices.first().tap();
  await expect(page.locator('#lamp')).toContainText('PLAY');
  await page.locator('#loop').tap();
  await page.locator('#faders button').first().tap();
  await expect(page.locator('#faders button').first()).toHaveAttribute('aria-pressed','true');
  await page.locator('input').first().fill('68');
  await shot(page,info,'mix');
  await page.locator('#stop').tap();
  await expect(page.locator('#lamp')).toContainText('STANDBY');
  await mode(page,'study');
  await page.locator('#source').selectOption('zebra');
  await expect(page.locator('#notes')).toContainText('電磁');
  await page.locator('#repeat').tap();
  await expect(page.locator('#lamp')).toContainText('PLAY');
  await page.reload();await expect(choices).toHaveCount(6);
  expect((await store(page)).gains[0]).toBe(.68);
  await page.locator('#memory').tap();
  await expect(page.locator('li')).toHaveCount(1);
  const file=page.waitForEvent('download');
  await page.locator('#export').click();
  expect((await file).suggestedFilename()).toContain('near.json');
});

test('雙機同桌切音色，拖動取消、停輪、快進與按住回彈',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await mode(page,'live');
  const frame=page.frameLocator('#live iframe');
  const shop=frame.locator('#shop');
  const attr=(key,val)=>expect(shop).toHaveAttribute('data-'+key,val);
  await attr('stop','home');
  await shop.evaluate(()=>{window.events=[];window.addEventListener('mechanism',e=>window.events.push(e.detail));});
  const events=()=>shop.evaluate(()=>window.events);
  const acts=async()=> (await events()).map(e=>e.part+'.'+e.action);
  await frame.locator('[data-enter=choice]').tap();await attr('stop','choice');
  await shot(page,info,'machine');
  const hand=async()=>{
    const r=await frame.locator('figure:visible .glass').boundingBox();
    const pos=(x,y)=>[r.x+r.width*x/390,r.y+r.height*y/585];
    await page.mouse.move(...pos(307,361));await page.mouse.down();
    await page.mouse.move(...pos(307,400),{steps:6});
    await page.waitForTimeout(120);
    const count=(await events()).length;await page.waitForTimeout(130);
    expect((await events()).length).toBe(count);
    await page.mouse.up();
  };
  await hand();
  expect(await acts()).toContain('arm.drag');
  expect(await acts()).toContain('arm.cancel');
  expect(await acts()).not.toContain('arm.lock');
  await attr('history','0');
  await page.locator('#choices button').first().tap();
  await frame.locator('figure:visible [data-control=fire]').tap();
  await attr('phase','printing');
  await frame.locator('#resultNow').tap();
  await attr('phase','result');await attr('history','1');
  const list=await events();
  expect(list.filter(e=>e.action==='spin')).toHaveLength(1);
  expect(list.filter(e=>e.action==='stop')).toHaveLength(1);
  expect(list.find(e=>e.action==='feed').id).toBe('P1');
  await page.locator('#choices button').last().tap();
  await attr('history','1');
  await frame.locator('#cross').tap();await attr('stop','dice');
  await frame.locator('#shop').evaluate(el=>{el.tabIndex=-1;el.focus();});
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(220);
  expect((await acts()).at(-1)).toBe('small.down');
  await page.keyboard.up('ArrowUp');
  expect((await acts()).at(-1)).toBe('small.up');
  for(const key of ['add','fire']){
    const r=await frame.locator('figure:visible [data-control='+key+']').boundingBox();
    await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
    await page.waitForTimeout(370);
    expect((await events()).at(-1).action).toBe('down');
    await page.mouse.up();
    const pair=(await events()).slice(-2);
    expect(pair[1].action).toBe('up');
    expect(pair[1].time-pair[0].time).toBeGreaterThan(.2);
  }
  await expect(frame.locator('#resultNow')).toBeVisible({timeout:30000});
  await frame.locator('#resultNow').tap();
  await attr('history','2');
  expect((await acts()).filter(x=>x==='print.feed')).toHaveLength(1);
  await frame.locator('#mute').tap();
  const n=(await events()).length;
  await frame.locator('figure:visible [data-control=dial]').tap();
  expect((await events()).length).toBe(n);
  await frame.locator('#mute').tap();
  await frame.locator('figure:visible [data-control=mode]').tap();
  expect((await acts()).at(-1)).toMatch(/^slide/);
});
test('送紙與拉桿第二輪，連聽、記下整組及實際機台各自獨立',async({page},info)=>{
  const choices=page.locator('#choices button');
  await choices.first().tap();
  await page.locator('#vote').tap();
  const before=await store(page);
  await page.locator('#round').tap();
  await expect(choices.first()).toHaveText('P4連續推送');
  const lineup=page.locator('#setlist');
  const approved='擲骰機　P4　／　選擇機　R3 → R1 → P5';
  await expect(lineup).toHaveText(approved);
  for(const [width,height] of [[320,568],[390,844],[1024,820]]){
    await page.setViewportSize({width,height});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await shot(page,info,'second'+width);
  }
  await page.setViewportSize({width:390,height:844});
  await choices.last().tap();
  await expect(lineup).toHaveText('擲骰機　P5　／　選擇機　R3 → R1 → P5');
  await page.locator('#parts button').nth(1).tap();
  await expect(choices.first()).toHaveText('P4連續推送');
  await choices.first().tap();
  await expect(lineup).toHaveText('擲骰機　P5　／　選擇機　R3 → R1 → P4');
  await page.locator('#approved').tap();
  await expect(lineup).toHaveText(approved);
  await page.locator('#chain').tap();
  await expect(page.locator('#title')).toHaveText('連聽選擇機');
  await expect(page.locator('#sub')).toHaveText('R3 → R1 → P5');
  await page.locator('#stop').tap();
  await expect(page.locator('#count')).toHaveText('00');
  await page.locator('#remember').tap();
  await expect(page.locator('#remember')).toBeDisabled();
  await page.reload();
  await expect(page.locator('#count')).toHaveText('01');
  await page.locator('#memory').tap();
  await expect(page.locator('li')).toContainText(approved);
  await page.locator('#close').tap();
  await mode(page,'blind');
  await expect(choices).toHaveCount(3);
  await mode(page,'study');
  await expect(page.locator('#title')).toContainText('送紙');
  await mode(page,'live');
  const f=page.frameLocator('#live iframe'),shop=f.locator('#shop');
  await expect(shop).toHaveAttribute('data-stop','home');
  await shop.evaluate(()=>{window.events=[];window.addEventListener('mechanism',e=>window.events.push(e.detail.id));});
  await f.locator('[data-enter=choice]').tap();
  await expect(shop).toHaveAttribute('data-stop','choice');
  await f.locator('figure:visible [data-control=fire]').tap();
  await expect(shop).toHaveAttribute('data-history','1');
  expect(await shop.evaluate(()=>[...new Set(window.events)])).toEqual(['R3','R1','P5']);
  await f.locator('figure:visible [data-control=mode]').tap();
  await expect(shop).toHaveAttribute('data-mode','dice');
  await f.locator('figure:visible [data-control=fire]').tap();
  await expect(shop).toHaveAttribute('data-history','2',{timeout:30000});
  await f.locator('#cross').tap();
  await expect(shop).toHaveAttribute('data-stop','dice');
  await f.locator('figure:visible [data-control=fire]').tap();
  await expect(shop).toHaveAttribute('data-history','3',{timeout:30000});
  expect(await shop.evaluate(()=>window.events.filter(id=>id.startsWith('P')))).toEqual(['P5','P5','P4']);
  expect(await store(page)).toEqual(before);
});

test('舊的共用送紙設定保留歷史與音量，分機後可獨立保存',async({page})=>{
  const storage='decision-dice:near:2';
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    version:1,selected:{print:'P5',arm:'R4',reel:'R2'},gains:[.83,1,1,1],
    history:[{name:'上次試音',part:'arm',pick:'R4'}]
  })),storage);
  await page.locator('#round').tap();
  await expect(page.locator('#setlist')).toHaveText('擲骰機　P4　／　選擇機　R3 → R1 → P5');
  await expect(page.locator('#count')).toHaveText('01');
  await expect(page.locator('input').first()).toHaveValue('83');
  await page.locator('#choices button').last().tap();
  await page.reload();
  await expect(page.locator('#setlist')).toHaveText('擲骰機　P5　／　選擇機　R3 → R1 → P5');
  const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storage);
  expect(state.history[0].pick).toBe('R4');
  expect(state.selected).toMatchObject({print:'P5',choicePrint:'P5',arm:'R3',reel:'R1'});
});

test('單獨試玩定案音色，縮短演出時仍按機台分流',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./machine/cover/?preset=e2&depth=4&audio=near&round=2');
  const shop=page.locator('#shop');
  await expect(shop).toHaveAttribute('data-stop','home');
  await shop.evaluate(()=>{window.sounds=[];window.addEventListener('mechanism',e=>window.sounds.push(e.detail));});
  await page.locator('[data-enter=choice]').tap();
  for(const [i,station] of ['choice','dice'].entries()){
    if(i)await page.locator('#cross').tap();
    await expect(shop).toHaveAttribute('data-stop',station);
    await page.locator('figure:visible [data-control=fire]').tap();
    await expect(shop).toHaveAttribute('data-history',String(i+1),{timeout:30000});
  }
  const sounds=await shop.evaluate(()=>window.sounds);
  expect(sounds.filter(e=>e.action==='short').map(e=>e.id)).toEqual(['P5','P4']);
  expect(sounds.find(e=>e.action==='lock').id).toBe('R3');
  expect(sounds.find(e=>e.action==='spin').id).toBe('R1');
});
const thirdState=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('decision-dice:near:3')));
test('第三輪盲聽與混搭沿用同一套代號，重整保留，洗牌不投票',async({page},info)=>{
  const before=await store(page);
  await page.locator('#third').tap();
  const choices=page.locator('#choices button'),parts=page.locator('#parts button');
  await expect(choices).toHaveText(['A','B','C']);
  await expect(page.locator('#title')).toHaveText('整套');
  for(const [width,height] of [[320,568],[390,844],[1024,820]]){
    await page.setViewportSize({width,height});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    expect((await parts.last().boundingBox()).width).toBeGreaterThanOrEqual(44);
    await shot(page,info,'third'+width);
  }
  await choices.nth(1).tap();
  await expect(page.locator('#lamp')).toContainText('PLAY');
  const {key,selected}=await thirdState(page);
  expect(selected).toMatchObject({print:'P4',choicePrint:'P5',arm:'R3',reel:'R1'});
  for(const id of ['big','small','dial','slide','paper'])expect(selected[id][1]).toBe(String(key[1]+3));
  for(let i=1;i<=5;i++){
    await parts.nth(i).tap();
    await expect(choices).toHaveText(['A','B','C']);
    await choices.first().tap();
    await expect(page.locator('#vote')).toBeEnabled();
  }
  await page.locator('#vote').tap();
  const state=await thirdState(page);
  expect(state.history).toHaveLength(1);
  expect(state.history[0].pick).toEqual('F'+(key[0]+3));
  await mode(page,'mix');
  await expect(choices.first()).toContainText(state.selected.paper);
  await page.locator('#faders button').nth(1).tap();
  await expect(page.locator('#lamp')).toContainText('PLAY');
  await parts.first().tap();
  await choices.last().tap();
  await expect(page.locator('#lamp')).toContainText('PLAY');
  await parts.last().tap();
  await choices.first().tap();
  await parts.first().tap();
  await expect(page.locator('#choices [aria-pressed=true]')).toHaveCount(0);
  await page.locator('#chain').tap();
  await expect(page.locator('#title')).toHaveText('連聽目前組合');
  await page.locator('#remember').tap();
  const mixed=await thirdState(page);
  expect(mixed.history[0].set.paper).toEqual(state.selected.paper);
  expect(mixed.history[0].set.big).not.toEqual(state.selected.big);
  await mode(page,'study');
  await page.locator('#source').selectOption('pad');
  await expect(page.locator('#title')).toContainText('厚紙');
  await page.locator('#repeat').tap();
  await expect(page.locator('#lamp')).toContainText('PLAY');
  await page.reload();await expect(choices).toHaveText(['A','B','C']);
  expect(await thirdState(page)).toEqual(mixed);
  await page.locator('#shuffle').tap();
  await expect(choices).toHaveCount(3);
  expect((await thirdState(page)).key).not.toEqual(key);
  expect((await thirdState(page)).history).toHaveLength(2);
  expect(await store(page)).toEqual(before);
  await page.locator('#memory').tap();
  const file=page.waitForEvent('download');
  await page.locator('#export').tap();
  expect((await file).suggestedFilename()).toContain('near-3.json');
});

test('第三輪實操保留雙機送紙與拉桿，紙張跟隨抽出、翻閱、收回與歸檔',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(start+'?round=3');
  const choices=page.locator('#choices button');
  await choices.last().tap();
  const {selected}=await thirdState(page);
  await mode(page,'live');
  await expect(choices).toHaveText(['A','B','C']);
  await expect(choices.last()).toHaveAttribute('aria-pressed','true');
  const f=page.frameLocator('#live iframe'),shop=f.locator('#shop');
  const tap=id=>f.locator('figure:visible [data-control='+id+']').tap();
  const station=id=>expect(shop).toHaveAttribute('data-stop',id);
  const events=()=>shop.evaluate(()=>window.events);
  const back=async()=>{
    await f.locator('.reader .return').tap();
    await expect(f.locator('.reader')).toBeHidden();
  };
  await station('home');
  await shop.evaluate(()=>{window.events=[];window.addEventListener('mechanism',e=>window.events.push(e.detail));});
  await f.locator('[data-enter=choice]').tap();await station('choice');
  await tap('list');await back();
  await tap('fire');await expect(shop).toHaveAttribute('data-history','1');
  await tap('paper');await back();
  await page.locator('#parts button').last().tap();
  await choices.first().tap();
  const other=(await thirdState(page)).selected;
  expect(other.paper).not.toBe(selected.paper);
  expect(other.big).toBe(selected.big);
  await shot(page,info,'third-live');
  await tap('fire');await expect(shop).toHaveAttribute('data-history','2');
  await f.locator('#files').tap();
  for(const [name,number] of [['較舊','02'],['較新','01']]){
    await f.getByRole('button',{name}).tap();
    await expect(f.locator('.folio')).toContainText(number+' / 02');
  }
  await back();
  const leaves=(await events()).filter(e=>e.part==='paper');
  expect(leaves.map(e=>e.action)).toEqual(['open','close','sheet','return','file','open','older','newer','close']);
  expect(leaves.map(e=>e.id)).toEqual([...Array(4).fill(selected.paper),...Array(5).fill(other.paper)]);
  await f.locator('#cross').tap();await station('dice');
  for(const id of ['dial','add','mode','mode','fire'])await tap(id);
  await expect(shop).toHaveAttribute('data-history','3',{timeout:30000});
  const list=await events();
  for(const k of ['dial','small','slide','big'])expect(list.some(e=>e.id===selected[k])).toBeTruthy();
  expect(list.filter(e=>e.action==='feed').map(e=>e.id)).toEqual(['P5','P5','P4']);
  expect(list.find(e=>e.action==='lock').id).toBe('R3');
  expect(list.find(e=>e.action==='spin').id).toBe('R1');
  expect((await thirdState(page)).history).toHaveLength(0);
});
