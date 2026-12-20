import {test,expect} from '@playwright/test';

const sizes=[[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]];
const root=page=>page.locator('#machines');
const phase=(page,name)=>expect(root(page)).toHaveAttribute('data-phase',name,{timeout:20000});
const select=(page,id)=>page.locator('[data-mode='+id+']').tap();
async function capture(page,info,name){
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('figure:not([hidden]) canvas'))
    .every(el=>el.dataset.phase===document.querySelector('#machines').dataset.phase));
  await nextDraw(page);
  await page.screenshot({path:info.outputPath(name+'.png'),scale:'css'});
}
const nextDraw=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
async function point(page,id,slot=0){
  await nextDraw(page);
  const button=page.locator('figure:visible [data-control='+id+']').nth(slot);
  await expect(button).toBeEnabled();
  const b=await button.boundingBox();
  const x=b.x+b.width/2,y=b.y+b.height/2;
  const {width,height}=page.viewportSize();
  expect(Math.min(b.width,b.height),id+' target').toBeGreaterThanOrEqual(43.99);
  expect(Math.min(x,y,width-x,height-y),id+' on screen').toBeGreaterThanOrEqual(22);
  return {x,y};
}
// Exercise the actual projected controls through the raycaster.
async function press(page,id,slot=0,dx=0,dy=0){
  const {x,y}=await point(page,id,slot);
  await page.touchscreen.tap(x+dx,y+dy);
}

test.beforeEach(async({page})=>{
  await page.goto('./machine/');
  await phase(page,'setup');
});
test.afterEach(async({page})=>{
  expect((await page.pageErrors()).map(e=>e.message)).toEqual([]);
});

test('六種直向尺寸，七段旋鈕和四個加減鍵，空池防誤觸',async({page},info)=>{
  for(const [i,[width,height]] of sizes.entries()){
    await page.setViewportSize({width,height});
    await select(page,['c1','c2','c3'][i%3]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await press(page,'add',0,19,19);
    await expect(root(page)).toHaveAttribute('data-total','2');
    await press(page,'sub',0,-19,-19);
    await press(page,'down',0,-19,19);
    await expect(page.locator('#pool')).toHaveText('1D6 -1');
    await press(page,'up',0,19,-19);
    await expect(page.locator('#pool')).toHaveText('1D6 +0');
    await press(page,'screen');await phase(page,'pool');
    await press(page,'screen');await phase(page,'setup');
    await press(page,'fire');await phase(page,'ready');
    await press(page,'dial');await phase(page,'setup');
    await expect(root(page)).toHaveAttribute('data-kind','D8');
    await page.keyboard.press('ArrowLeft');
    await expect(root(page)).toHaveAttribute('data-kind','D6');
    await nextDraw(page);
    await capture(page,info,'controls-'+width+'x'+height);
  }
  await press(page,'sub');await press(page,'fire');
  await expect(page.locator('#notice')).toContainText('請先增加');
  await phase(page,'setup');
  for(const type of ['D8','D10','D20','D100','D3','D4','D6']){
    await press(page,'dial');
    await expect(root(page)).toHaveAttribute('data-kind',type);
  }
  const {x,y}=await point(page,'dial');
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+96,y,{steps:8});await page.mouse.up();
  await expect(root(page)).toHaveAttribute('data-kind','D100');
  for(let i=0;i<26;i++)await page.keyboard.press('ArrowUp');
  await expect(root(page)).toHaveAttribute('data-total','50');
  await expect(page.locator('#notice')).toContainText('最多 50');
});

test('手機混擲 D100，分段列印、查明細、保留骰池再擲',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await capture(page,info,'start');
  for(let n=0;n<4;n++)await press(page,'dial');
  await expect(root(page)).toHaveAttribute('data-kind','D100');
  await press(page,'add');await press(page,'down');
  await expect(root(page)).toHaveAttribute('data-total','3');
  await expect(page.locator('#pool')).toHaveText('1D6 + 1D100 -1');
  await page.waitForTimeout(240);await capture(page,info,'d100');
  await press(page,'fire');await phase(page,'ready');
  await press(page,'fire');await phase(page,'rolling');
  await page.waitForTimeout(840);
  await capture(page,info,'tray');
  await phase(page,'result');
  await capture(page,info,'ticket');
  const result=await page.locator('#announce').textContent();
  const [total,a,b]=result.match(/合計 (-?\d+)，d6 (\d+)，d100 (\d+)/).slice(1).map(Number);
  expect(total).toBe(a+b-1);expect(b).toBeGreaterThan(0);expect(b).toBeLessThanOrEqual(100);
  await press(page,'paper');await phase(page,'details');await capture(page,info,'detail');
  await press(page,'fire');await phase(page,'result');
  await page.locator('#prev').tap();await page.locator('#prev').tap();
  await phase(page,'printing');
  for(let i=0;i<5;i++)await page.locator('#prev').tap();
  await capture(page,info,'printing');
  await page.locator('#play').tap();await phase(page,'result');
  await press(page,'fire');await phase(page,'rolling');await phase(page,'result');
  await expect(page.locator('#pool')).toHaveText('1D6 + 1D100 -1');
  await expect(page.locator('#mute')).toHaveAttribute('aria-pressed','false');
  await page.locator('#mute').tap();await expect(page.locator('#mute')).toHaveAttribute('aria-pressed','true');
});

test('鍵盤選七種骰，實擲後逐頁查看點數',async({page},info)=>{
  for(let i=0;i<6;i++){
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
  }
  await page.keyboard.press(']');
  await expect(root(page)).toHaveAttribute('data-total','8');
  await page.keyboard.press('Space');await phase(page,'ready');
  await page.keyboard.press('Space');await phase(page,'rolling');
  await phase(page,'result');
  const text=await page.locator('#announce').textContent();
  const dice=Array.from(text.matchAll(/d(\d+) (\d+)/g),m=>[Number(m[1]),Number(m[2])]);
  expect(dice.map(([n])=>n)).toEqual([3,4,6,8,10,20,100]);
  for(const [n,v] of dice){expect(v).toBeGreaterThan(0);expect(v).toBeLessThanOrEqual(n);}
  await expect(root(page)).toHaveAttribute('data-score',String(dice.reduce((a,d)=>a+d[1],1)));
  await press(page,'paper');await phase(page,'details');
  for(let i=0;i<3;i++){
    await capture(page,info,'seven-'+(i+1));
    await press(page,'dial');
  }
  await press(page,'screen');await phase(page,'result');
});

test('三款同一鏡位與姿態，暫停、逐格、重播和設定檔',async({page},info)=>{
  await page.setViewportSize({width:1440,height:960});
  await select(page,'all');await page.locator('#lock').click();
  await page.locator('#play').click();
  await nextDraw(page);
  const prints=()=>page.locator('figure canvas').evaluateAll(els=>els.map(el=>[el.width,el.height,el.dataset.frame]));
  expect(await prints()).toEqual([[240,360,'-1'],[360,540,'-1'],[320,480,'-1']]);
  await capture(page,info,'profiles');
  await press(page,'add',2);await press(page,'fire');await press(page,'fire',1);
  await phase(page,'result');await capture(page,info,'receipts');
  const score=await root(page).getAttribute('data-score');
  await page.locator('#seek').fill('240');await nextDraw(page);
  const frames=(await prints()).map(p=>p[2]);
  expect(new Set(frames).size).toBe(1);expect(Number(frames[0])).toBeGreaterThan(0);
  await page.locator('#next').tap();await nextDraw(page);
  expect(Number((await prints())[0][2])).toBeGreaterThan(Number(frames[0]));
  await page.locator('#prev').tap();await nextDraw(page);
  expect((await prints()).map(p=>p[2])).toEqual(frames);
  await capture(page,info,'freeze');
  await page.locator('#replay').tap();await phase(page,'rolling');await phase(page,'result');
  await expect(root(page)).toHaveAttribute('data-score',score);
  await select(page,'c2');await page.locator('#tune').tap();
  for(const [name,n] of [['width',480],['fps',24],['shadow',256]])await page.locator('#'+name).selectOption(String(n));
  await page.locator('#snap').fill('0');await page.locator('#logo').uncheck();
  await expect(page.locator('figure:visible canvas')).toHaveAttribute('width','480');
  await page.locator('#save').tap();
  const download=page.waitForEvent('download');
  await page.locator('#export').tap();
  const file=await (await download).path();
  await page.locator('#reset').tap();await expect(page.locator('#width')).toHaveValue('360');
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.locator('#width')).toHaveValue('480');
  await page.locator('input[type=file]').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await expect(page.locator('#notice')).toContainText('無法匯入');
  await expect(page.locator('#width')).toHaveValue('480');
  await page.reload();await phase(page,'setup');await page.locator('#tune').tap();
  await expect(page.locator('#logo')).not.toBeChecked();
  await expect(page.locator('#shadow')).toHaveValue('256');
  await page.locator('#close').tap();await nextDraw(page);
  await capture(page,info,'no-plaque');
});
