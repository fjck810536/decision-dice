import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';

const sizes=[[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]];
const keys=['k0','k1','k2','k3','k4'];
const stage=page=>page.locator('#machines');
const image=page=>page.locator('figure:visible canvas').first();
const click=(page,q)=>page.locator(q).click();
const mode=(page,id)=>click(page,'[data-mode='+id+']');
const paint=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
const phase=(page,name)=>expect(stage(page)).toHaveAttribute('data-phase',name,{timeout:20000});
async function shot(page,info,name){
  await paint(page);
  await page.screenshot({path:info.outputPath(name+'.png'),scale:'css'});
}
async function camera(page,key){
  if(!await page.locator('#rail').isVisible())await click(page,'#shots');
  await click(page,'[data-angle='+key+']');
  await expect(image(page)).toHaveAttribute('data-camera',key);
}
async function hit(page,id,dx=0,dy=0,slot=0){
  const b=page.locator('figure:visible [data-control='+id+']').nth(slot);
  const box=await b.boundingBox();
  expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(44);
  await page.touchscreen.tap(box.x+box.width/2+dx,box.y+box.height/2+dy);
}

test.beforeEach(async({page})=>{
  await page.goto('./machine/refine/');
  await phase(page,'setup');
  await expect(image(page)).toHaveAttribute('data-camera','k2');
});
test.afterEach(async({page})=>{
  expect((await page.pageErrors()).map(e=>e.message)).toEqual([]);
});

test('五個鏡位在六種直向尺寸的機件命中與邊界',async({page},info)=>{
  test.setTimeout(120000);
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    for(const [i,key] of keys.entries()){
      await camera(page,key);await paint(page);
      const problems=await page.evaluate(()=>{
        const errors=[];
        const el=document.querySelector('figure:not([hidden])');
        const all=[...el.querySelectorAll('[data-control]:enabled')].map(b=>{
          const r=b.getBoundingClientRect();
          return {id:b.dataset.control,x:r.x+r.width/2,y:r.y+r.height/2};
        });
        for(const {id,x,y} of all){
          if(Math.min(x,y,innerWidth-x,innerHeight-y)<22)errors.push(id+' clipped');
          for(const b of all){
            if(id!==b.id&&Math.max(Math.abs(x-b.x),Math.abs(y-b.y))<44)errors.push(id+' overlaps '+b.id);
          }
          for(const dx of [-21,21])for(const dy of [-21,21]){
            if(!el.contains(document.elementFromPoint(x+dx,y+dy)))errors.push(id+' blocked');
          }
        }
        if(document.documentElement.scrollWidth>innerWidth)errors.push('overflow');
        return errors;
      });
      expect(problems,width+' '+key).toEqual([]);
      // Test the edges nearest an adjacent key, moving between rows.
      await hit(page,'add',-20,20);
      await expect(stage(page)).toHaveAttribute('data-total','2');
      await hit(page,'sub',20,20);await hit(page,'down',20,-20);
      await expect(page.locator('#pool')).toHaveText('1D6 -1');
      await hit(page,'up',-20,-20);
      await expect(page.locator('#pool')).toHaveText('1D6 +0');
      await hit(page,'screen');await phase(page,'pool');
      await hit(page,'screen');await phase(page,'setup');
      await hit(page,'fire');await phase(page,'ready');
      await hit(page,'dial');await phase(page,'setup');
      await expect(stage(page)).toHaveAttribute('data-kind','D8');
      await page.keyboard.press('ArrowLeft');
      if(width===320||i===2)await shot(page,info,key+'-'+width+'x'+height);
    }
  }
});

test('三組搭配、同次落定與送紙的五個鏡位，重播和實擲',async({page},info)=>{
  await page.setViewportSize({width:1440,height:960});
  await expect(page.locator('#lock')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#angles canvas[data-phase=setup]')).toHaveCount(5);
  await shot(page,info,'workbench');
  // Inspect the actual 480px framebuffer at 4×, avoiding CSS/DPR resampling.
  const inspection=await image(page).evaluate(canvas=>{
    const sheet=document.createElement('canvas');
    sheet.width=1360;sheet.height=1280;
    const ctx=sheet.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(canvas,62,55,340,160,0,0,1360,640);
    ctx.drawImage(canvas,87,463,340,160,0,640,1360,640);
    return sheet.toDataURL('image/png').split(',')[1];
  });
  await writeFile(info.outputPath('type-4x.png'),Buffer.from(inspection,'base64'));
  await mode(page,'all');
  const pics=page.locator('figure:visible canvas');
  await expect(pics).toHaveCount(3);
  await paint(page);
  expect(await pics.evaluateAll(cs=>cs.map(c=>[c.width,c.height,c.dataset.camera]))).toEqual(
    [[480,720,'k1'],[480,720,'k2'],[480,720,'k3']]);
  await shot(page,info,'presets');
  await hit(page,'sub');await hit(page,'fire',0,0,2);
  await expect(page.locator('#notice')).toContainText('請先增加');
  await hit(page,'add',0,0,1);
  for(let n=0;n<4;n++)await hit(page,'dial',0,0,n%3);
  await hit(page,'add');await hit(page,'down');
  await expect(page.locator('#pool')).toHaveText('1D6 + 1D100 -1');
  await hit(page,'screen');await phase(page,'pool');await shot(page,info,'pools');
  await hit(page,'screen',0,0,2);await hit(page,'fire',0,0,1);
  await phase(page,'ready');await shot(page,info,'ready');
  await hit(page,'fire',0,0,2);await phase(page,'rolling');await phase(page,'result');
  const values=(await page.locator('#announce').textContent()).match(/合計 (-?\d+)，d6 (\d+)，d100 (\d+)/).slice(1).map(Number);
  expect(values[0]).toBe(values[1]+values[2]-1);
  await shot(page,info,'receipts');
  await hit(page,'paper',0,0,2);await phase(page,'details');await shot(page,info,'details');
  await hit(page,'fire');await mode(page,'b');
  const last=await image(page).getAttribute('data-frame');
  for(const still of ['setup','individual','printing']){
    await click(page,'[data-still='+still+']');await phase(page,still);
    await expect(page.locator('#angles canvas[data-phase='+still+']')).toHaveCount(5);
    await shot(page,info,'still-'+still);
    for(const k of keys){
      await camera(page,k);
      await expect(image(page)).toHaveAttribute('data-frame',still==='setup'?'-1':last);
      await expect(stage(page)).toHaveAttribute('data-score',String(values[0]));
      if(still==='setup')await image(page).screenshot({path:info.outputPath(k+'.png'),scale:'css'});
    }
  }
  await click(page,'#lock');await click(page,'#replay');await phase(page,'rolling');
  await page.waitForTimeout(660);await shot(page,info,'push');
  await phase(page,'result');await expect(stage(page)).toHaveAttribute('data-score',String(values[0]));
  await hit(page,'fire');await phase(page,'rolling');await phase(page,'result');
  await expect(page.locator('#pool')).toHaveText('1D6 + 1D100 -1');
});

test('七種骰可讀，三台同步同鏡，v3 混搭和舊設定隔離',async({page},info)=>{
  await page.setViewportSize({width:1440,height:960});
  const legacy='decision-dice:lab:machine:v2';
  const before=await page.evaluate(k=>localStorage.getItem(k),legacy);
  await mode(page,'all');
  await click(page,'#tune');
  await expect(page.locator('#width')).toHaveValue('480');
  await click(page,'#match');
  await expect(page.locator('figure canvas[data-camera=k2]')).toHaveCount(3);
  await shot(page,info,'same-view');
  for(const kind of ['D8','D10','D20','D100','D3','D4','D6']){
    await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');
    await expect(stage(page)).toHaveAttribute('data-kind',kind);
    await paint(page);await shot(page,info,'read-'+kind);
  }
  await mode(page,'b');
  await page.locator('#scan').uncheck();await page.locator('#logo').uncheck();
  await shot(page,info,'no-scan-no-logo');
  for(const n of ['360','640','480']){
    await page.locator('#width').selectOption(n);
    await expect(image(page)).toHaveAttribute('width',n);
  }
  for(const [field,value] of [['material','f2'],['screen','s2'],['rig','l1'],['camera','k4']]){
    await page.locator('#'+field).selectOption(value);
  }
  await expect(page.locator('#scan')).toBeDisabled();
  await click(page,'#save');
  const download=page.waitForEvent('download');
  await click(page,'#export');
  const file=await (await download).path();
  await click(page,'#reset');await expect(page.locator('#material')).toHaveValue('f1');
  const input=page.locator('input[type=file]');
  await input.setInputFiles(file);
  await expect(page.locator('#rig')).toHaveValue('l1');
  await input.setInputFiles({name:'v2.json',mimeType:'application/json',buffer:Buffer.from('{"version":2}')});
  await expect(page.locator('#notice')).toContainText('無法匯入');
  await expect(page.locator('#camera')).toHaveValue('k4');
  await page.reload();await phase(page,'setup');
  await expect(image(page)).toHaveAttribute('data-camera','k4');
  await expect(page.locator('#screen')).toHaveValue('s2');
  expect(await page.evaluate(k=>localStorage.getItem(k),legacy)).toBe(before);
});

// Sample the same area inside K2's glass in the original 480px framebuffer.
// An LCD and a CRT have opposite polarities, so compare the whole lit area.
function luminance(page,x=88,y=112,w=222,h=96){
  return page.locator('figure:visible canvas').evaluateAll((nodes,rect)=>{
    const linear=Array.from({length:256},(_,v)=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4);
    return nodes.map(c=>{
      const data=c.getContext('2d').getImageData(...rect).data;
      let sum=0;
      for(let i=0;i<data.length;i+=4)
        sum+=.2126*linear[data[i]]+.7152*linear[data[i+1]]+.0722*linear[data[i+2]];
      return sum*4/data.length;
    });
  },[x,y,w,h]);
}

test('夜間液晶的亮度、獨立盤底光、三款實擲和設定隔離',async({page},info)=>{
  await page.setViewportSize({width:1440,height:960});
  await click(page,'#save');
  const v3=()=>page.evaluate(()=>localStorage.getItem('decision-dice:lab:machine:v3'));
  const old=await v3();
  const [crt]=await luminance(page);
  await click(page,'#series');await phase(page,'setup');
  await expect(page.locator('[data-mode=d2]')).toHaveAttribute('aria-pressed','true');
  for(const [field,value] of Object.entries({material:'f2',screen:'s2',rig:'l2',camera:'k2'}))
    await expect(page.locator('#'+field)).toHaveValue(value);
  await shot(page,info,'lcd-workbench');
  await mode(page,'all');await paint(page);
  await shot(page,info,'lcd-trials');
  const [olive,jade,bright]=await luminance(page);
  await writeFile(info.outputPath('lcd-light.json'),JSON.stringify({crt,olive,jade,bright}));
  for(const value of [olive,jade])expect(Math.abs(value-crt)).toBeLessThan(.012);
  expect(Math.abs(olive-jade)).toBeLessThan(.01);
  expect(bright).toBeGreaterThan(jade+.035);
  await mode(page,'d2');await paint(page);
  const bottom=async()=> (await luminance(page,195,346,52,42))[0];
  const lit=await bottom();
  await page.locator('#underlight').press('Home');await paint(page);
  expect(await bottom()).toBeLessThan(lit-.01);
  expect((await luminance(page))[0]).toBeCloseTo(jade,2);
  await page.locator('#lcd').press('End');await paint(page);
  expect((await luminance(page))[0]).toBeGreaterThan(jade+.1);
  await page.locator('#tint').press('End');
  await click(page,'#save');await page.reload();await phase(page,'setup');
  await expect(page.locator('#underlight')).toHaveValue('0');
  await expect(page.locator('#tint')).toHaveValue('100');
  expect(await v3()).toEqual(old);
  const download=page.waitForEvent('download');
  await click(page,'#export');
  const file=await download;
  expect(file.suggestedFilename()).toBe('JC-88-C3-v4.json');
  await click(page,'#reset');
  await page.locator('input[type=file]').setInputFiles(await file.path());
  await expect(page.locator('#underlight')).toHaveValue('0');
  await click(page,'#reset');
  await expect(page.locator('#notice')).toBeEmpty();
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await paint(page);
    await expect(image(page)).toHaveAttribute('data-camera','k2');
    await hit(page,'add');await hit(page,'sub');
    await expect(page.locator('#pool')).toHaveText('1D6 +0');
    await click(page,'#tune');
    const display=await page.locator('figure:visible [data-control=screen]').boundingBox();
    const panel=await page.locator('#panel').boundingBox();
    expect(panel.y).toBeGreaterThan(display.y+display.height);
    await expect(page.locator('#lcd')).toBeInViewport({ratio:1});
    if(width===320)await shot(page,info,'lcd-tuning');
    await click(page,'#close');
    if(width===320)await shot(page,info,'lcd-compact');
    if(width===390&&height===844)await shot(page,info,'lcd-phone');
  }
  await page.setViewportSize({width:390,height:844});await paint(page);
  await hit(page,'add');await hit(page,'up');await hit(page,'fire');await phase(page,'ready');
  await hit(page,'fire');await phase(page,'result');
  await shot(page,info,'lcd-result');
  await mode(page,'all');
  await page.setViewportSize({width:1440,height:960});await paint(page);
  const frames=await page.locator('figure:visible canvas').evaluateAll(cs=>cs.map(c=>c.dataset.frame));
  expect(frames).toHaveLength(3);expect(new Set(frames).size).toBe(1);
  await shot(page,info,'lcd-receipts');
});
