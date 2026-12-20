import {test,expect} from '@playwright/test';

const baseline='?tools=1&center=81&width=70&cut=0&spot=1&shade=55&tempo=50&frontOn=0&topSpeed=10&title=a';
const tap=(page,key)=>page.locator(key).tap();
const select=(page,id,value)=>page.locator('#'+id).selectOption(value);
const snap=(page,info,name)=>page.screenshot({path:info.outputPath(name+'.png'),scale:'css'});
const stop=(page,name)=>expect(page.locator('#shop')).toHaveAttribute('data-stop',name);
async function start(page,query){
  await page.goto('./machine/cover/'+query);
  await expect(page.locator('#loading')).toBeHidden();
  await stop(page,'home');
  await page.waitForTimeout(230);
}
test.beforeEach(async({page})=>{
  page.on('console',m=>{if(m.type()==='error')throw Error(m.text().slice(0,1000));});
  page.on('pageerror',e=>console.error(e));
  await page.emulateMedia({reducedMotion:'reduce'});
});
test.afterEach(async({page})=>expect(await page.pageErrors()).toEqual([]));

test('混合字標與入口打樣',async({page},info)=>{
  await page.setViewportSize({width:480,height:720});
  for(const id of ['d0','d1','d2','d3']){
    await start(page,'?preset='+id);
    await snap(page,info,id);
  }
  await page.setViewportSize({width:1520,height:840});
  await start(page,'?tools=1&preset=d2&compare=1');
  await snap(page,info,'proof');
  await select(page,'axis','entry');
  await expect(page.locator('#prints button').first()).toContainText('G1');
  await tap(page,'#prints button:last-child');
  await expect(page.locator('#entry')).toHaveValue('tube');
  await expect(page.locator('#title')).toHaveValue('d2');
  await expect(page).toHaveURL(/entry=tube/);
  await tap(page,'#restore');
  for(const lamp of ['off','rake','desk','live']){
    await select(page,'lamp',lamp);
    await page.waitForTimeout(220);
    await page.locator('#frame').screenshot({path:info.outputPath(lamp+'.png'),scale:'css'});
  }
  await select(page,'field','roll');
  await tap(page,'#noTitle');
  await snap(page,info,'dice');
});

test('D0 對回作者網址，切換世代保留構圖與自訂值',async({page})=>{
  await page.setViewportSize({width:1160,height:780});
  await start(page,baseline);
  const snapshot=()=>page.locator('#frame').screenshot({scale:'css'});
  const original=await snapshot();
  await select(page,'series','mix');
  await tap(page,'[data-preset=d0]');
  await expect(page.locator('#width')).toHaveValue('70');
  await expect(page.locator('#center')).toHaveValue('81');
  await expect(page.locator('#tempo')).toHaveValue('50');
  await expect(page.locator('#shade')).toHaveValue('55');
  await expect(page.locator('#frontOn')).not.toBeChecked();
  await expect(page.locator('#spot')).toBeChecked();
  await page.waitForTimeout(250);
  expect((await snapshot()).equals(original)).toBeTruthy();
  await tap(page,'[data-preset=d2]');
  await select(page,'entry','leaf');
  await select(page,'lamp','rake');
  await select(page,'series','legacy');
  await expect(page.locator('#title')).toHaveValue('a');
  await expect(page.locator('#field')).toHaveValue('c');
  await expect(page.locator('#tempo')).toHaveValue('50');
  await select(page,'series','mix');
  await page.reload();await stop(page,'home');
  await expect(page.locator('#entry')).toHaveValue('leaf');
  await expect(page.locator('#lamp')).toHaveValue('rake');
  await expect(page.locator('#ink')).toHaveValue('celadon');
});

test('六組直向尺寸，從入口進機與返回',async({page},info)=>{
  const physics=[];
  page.on('request',r=>{if(/cannon-es|geometry-registry/.test(r.url()))physics.push(r.url());});
  await start(page,'?tools=1&preset=d2');
  for(const [width,height] of [[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(150);
    if(width===320||width===390)await snap(page,info,'mobile-'+height);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    for(const selector of ['[data-enter=dice]','[data-enter=choice]','#menu','#series','[data-preset=d0]','[data-preset=d3]']){
      const el=page.locator(selector);
      const r=await el.boundingBox();
      expect(r.width).toBeGreaterThanOrEqual(44);
      expect(r.height).toBeGreaterThanOrEqual(44);
      expect(r.x+r.width).toBeLessThanOrEqual(width+.5);
      expect(r.y+r.height).toBeLessThanOrEqual(height+.5);
      await el.tap({trial:true});
    }
  }
  await tap(page,'#hide');
  await tap(page,'[data-enter=choice]');await stop(page,'choice');
  await tap(page,'figure:visible [data-control=fire]');
  await expect(page.locator('#shop')).toHaveAttribute('data-history','1');
  await page.keyboard.press('Escape');await stop(page,'home');
  expect(physics).toEqual([]);
  await tap(page,'[data-enter=dice]');await stop(page,'dice');
  await page.keyboard.press('Escape');await stop(page,'home');
  await tap(page,'[data-enter=choice]');await stop(page,'choice');
  await expect(page.locator('#shop')).toHaveAttribute('data-serial','1');
  await expect(page.locator('#shop')).toHaveAttribute('data-history','1');
});

test('逐拍比較不重置時間，翻面、平移與停格各自獨立',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:1280,height:770});
  await start(page,'?tools=1&preset=d2');
  await tap(page,'#pause');
  const clock=()=>page.locator('#clock').innerText();
  const time=await clock();
  for(const id of ['d1','d3','d2'])await tap(page,'[data-preset='+id+']');
  await tap(page,'#compare');
  await select(page,'axis','field');
  await tap(page,'#prints button:last-child');
  expect(await clock()).toBe(time);
  await expect(page.locator('#field')).toHaveValue('roll');
  const signature=await page.evaluate(async()=>{
    const {reel}=await import('/lab/machine/cover/reel.js');
    const {sheet}=await import('/lab/machine/cover/lettering.js');
    function draw(ms,id){
      const ctx=sheet();
      reel(ctx,ms,465,id,'celadon',100);
      return ctx.canvas.toDataURL();
    }
    return {
      pause:draw(920,'roll')===draw(1210,'roll'),
      spins:draw(890,'roll')!==draw(890,'slide'),
      fixed:draw(910,'still')===draw(1750,'still'),
      deterministic:draw(661,'roll')===draw(661,'roll'),
      travel:draw(535,'slide')!==draw(676,'slide')
    };
  });
  expect(signature).toEqual({pause:true,spins:true,fixed:true,deterministic:true,travel:true});
  await expect(page.locator('#shop')).toHaveAttribute('data-history','0');
});

test('桌面局部照亮與機件通電分離',async({page},info)=>{
  await page.setViewportSize({width:480,height:720});
  await start(page,'?preset=d2');
  const measure=()=>page.locator('#shop figure:visible canvas').evaluate(el=>{
    const rgb=el.getContext('2d').getImageData(0,0,480,720).data;
    let left=0,right=0,red=0;
    for(let j=0;j<rgb.length;j+=4){
      if((j/4)%480<240)left+=rgb[j+1];else right+=rgb[j+1];
      if(rgb[j]>150&&rgb[j]-rgb[j+1]>96)red++;
    }
    return {left,right,red};
  });
  const base=await measure();
  await page.mouse.move(143,577);
  await expect.poll(async()=>(await measure()).left).toBeGreaterThan(base.left);
  const lit=await measure();
  expect(lit.right).toEqual(base.right);
  await snap(page,info,'hover');
  await page.mouse.move(9,80);
  await expect.poll(measure).toEqual(base);
  await page.locator('[data-enter=choice]').focus();
  await expect.poll(async()=>(await measure()).right).toBeGreaterThan(base.right);
  await start(page,'?preset=d2&lamp=live');
  expect((await measure()).red).toBeGreaterThan(base.red);
  await snap(page,info,'powered');
  await start(page,'?preset=d2&lamp=desk&spot=0');
  await page.mouse.move(143,577);
  await page.waitForTimeout(150);
  expect(await measure()).toEqual(base);
});

test('窄視窗可在同一拍檢查字、配色、背景和提示',async({page},info)=>{
  await page.setViewportSize({width:680,height:750});
  await start(page,'?preset=d2&tools=1&compare=1');
  for(const axis of ['field','ink','title','entry']){
    await select(page,'topic','axis');
    await select(page,'axis',axis);
    await expect(page.locator('#prints button')).toHaveCount(3);
    await snap(page,info,'compare-'+axis);
  }
  await tap(page,'#prints button:first-child');
  await expect(page.locator('#entry')).toHaveValue('leaf');
  await expect(page.locator('#ink')).toHaveValue('celadon');
  await expect(page.locator('#field')).toHaveValue('roll');
  await page.setViewportSize({width:390,height:664});
  await expect(page.locator('#compare')).toBeHidden();
  await expect(page.locator('#topic')).not.toHaveValue('axis');
});
