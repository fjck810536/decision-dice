import {test,expect} from '@playwright/test';

const start='./machine/cover/?preset=e2';
const latch=(page,key,value)=>expect(page.locator('#shop')).toHaveAttribute('data-'+key,String(value));
const capture=(p,info,file)=>p.screenshot({path:info.outputPath(file+'.png'),scale:'css'});
const press=(page,key)=>page.locator('figure:visible [data-control='+key+']').tap();
test.afterEach(async({page})=>expect(await page.pageErrors()).toEqual([]));

test('首份 HTML 可切七顆線稿，三格循環不靠 Three 或字庫',async({page},info)=>{
  let resume;
  const gate=new Promise(resolve=>{resume=resolve;});
  await page.route('**/desk/app.js*',async route=>{await gate;await route.continue();});
  await page.goto(start,{waitUntil:'commit'});
  const next=page.locator('#nextDie');
  await expect(next).toBeVisible();
  const active=page.locator('#wire .on');
  for(const id of ['D6','D8','D10','D20','D100','D3','D4']){
    await expect(active).toHaveAttribute('data-die',id);
    const paths=active.locator('.turn path');
    await expect(paths).toHaveCount(3);
    expect(await paths.evaluateAll(els=>new Set(els.map(el=>el.getAttribute('d'))).size)).toBe(3);
    await page.touchscreen.tap(4,10);
  }
  await expect(active).toHaveAttribute('data-die','D6');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(active.locator('.turn path:visible')).toHaveCount(1);
  resume();
  await expect(page.locator('#wire')).toBeHidden();
  await latch(page,'stop','home');
  // WebKit waits for all font loads before taking a screenshot. Photograph
  // the same SVG in the inspection mode, outside the blocked request.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(start+'&wire=1&depth=4');
  await expect(page.locator('#enterCover')).toBeVisible();
  await next.tap();await expect(active).toHaveAttribute('data-die','D8');
  await next.tap();await next.tap();
  await capture(page,info,'D20');
  await next.tap();await capture(page,info,'D100');
  await page.locator('#enterCover').tap();
  await expect(page.locator('#wire')).toBeHidden();
  await expect(page.locator('[data-enter=dice]')).toBeEnabled();
});

test('陰極三種字厚比較，原色原字級，網址可回復',async({page},info)=>{
  await page.setViewportSize({width:1520,height:850});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(start+'&axis=depth&compare=1&tools=1');
  await expect(page.locator('#wire')).toBeHidden();
  await expect(page.locator('#prints button')).toHaveCount(3);
  await page.waitForTimeout(250);
  await capture(page,info,'cast');
  await page.locator('#prints button').last().tap();
  await expect(page.locator('#depth')).toHaveValue('4');
  await page.reload();
  await expect(page.locator('#wire')).toBeHidden();
  for(const [id,value] of Object.entries({depth:4,size:32,hue:92,entry:'g5',halo:10})){
    await expect(page.locator('#'+id)).toHaveValue(String(value));
  }
  await page.locator('#restore').tap();
  await expect(page.locator('#depth')).toHaveValue('0');
});

test('滾輪停下才能直達，跳過讀號和送料、重播不增加存根，投骰才備妥物理',async({page},info)=>{
  const physics=[];
  page.on('request',r=>{if(/cannon-es|dice\/engine\.js/.test(r.url()))physics.push(r.url());});
  await page.goto(start+'&tools=1&push=500');
  await expect(page.locator('#wire')).toBeHidden();
  await page.locator('[data-enter=choice]').tap();await latch(page,'stop','choice');
  const reveal=page.locator('#resultNow');
  await press(page,'fire');
  await latch(page,'phase','rolling');await expect(reveal).toBeHidden();
  await expect(reveal).toBeVisible();await capture(page,info,'ready');
  const r=await page.locator('figure:visible .glass').boundingBox();
  await page.mouse.move(r.x+r.width*.5,r.y+r.height*.47);
  await page.mouse.down();
  await page.mouse.move(r.x+r.width*.39,r.y+r.height*.47);
  await page.mouse.up();
  await expect(reveal).toBeVisible();
  await page.touchscreen.tap(r.x+r.width/2,r.y+r.height*.47);
  await expect(page.locator('#shop')).toHaveAttribute('data-phase','result',{timeout:600});
  await latch(page,'history',1);await latch(page,'serial',1);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.locator('#play').tap();await latch(page,'phase','printing');
  await reveal.tap();await latch(page,'phase','result');
  await expect(reveal).toBeHidden();
  await latch(page,'history',1);await latch(page,'serial',1);
  expect(physics).toEqual([]);
  await page.locator('#cross').tap();await latch(page,'stop','dice');
  await expect.poll(()=>physics.length).toBeGreaterThan(0);
  await press(page,'fire');await latch(page,'phase','rolling');
  await expect(reveal).toBeHidden();
  await expect(reveal).toBeVisible({timeout:28000});
  await reveal.tap();await latch(page,'phase','result');
  await latch(page,'history',2);await latch(page,'serial',2);
  await page.waitForTimeout(1100);await latch(page,'history',2);
});
