import {test,expect} from '@playwright/test';
import {parts} from '../parts/catalog.js';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

async function start(page){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(process.env.PARTS_FILE)await page.context().setOffline(true);
  await page.goto(process.env.PARTS_FILE?pathToFileURL(process.env.PARTS_FILE).href:'parts/');
  await expect(page.locator('.linkage button')).toBeVisible();
  return errors;
}
test('零件獨立操作、取消、紙張、選料與新作開工單',async({page})=>{
  const errors=await start(page);
  const pick=id=>page.locator('#items [data-id="'+id+'"]').click();
  const handle=page.locator('.linkage button');
  const box=await handle.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  const length=(await page.locator('.linkage canvas').boundingBox()).height*80/192;
  await page.mouse.move(x,y);
  await page.mouse.down();await page.mouse.move(x,y+length*.5);
  await page.mouse.up();await expect(page.locator('#readout')).toContainText('已取消　累計 0');
  await page.mouse.move(x,y);
  await page.mouse.down();await page.mouse.move(x,y+length*.93);
  await expect(page.locator('#readout')).toContainText('已落榫');
  await page.mouse.up();await expect(page.locator('#readout')).toContainText('累計 1');
  await handle.tap();await expect(page.locator('#readout')).toContainText('累計 2');
  await handle.press('Space');await expect(page.locator('#readout')).toContainText('累計 3');
  await page.locator('#pick').tap();
  await pick('type');await page.locator('.letters input').fill('靜候一片葉');
  await page.getByRole('button',{name:'磷光',exact:true}).click();
  await expect(page.locator('#readout')).toContainText('磷光');
  await pick('paper');await page.locator('.stubs').tap();
  await expect(page.locator('.sheet')).toContainText('拉桿行程');
  await page.getByRole('button',{name:'較舊'}).click();
  await expect(page.locator('.sheet')).toContainText('送紙節拍');
  await page.keyboard.press('Escape');
  await expect(page.locator('.reader')).not.toBeVisible();
  await page.locator('#pick').tap();await page.locator('#brief').tap();
  await page.getByText('從空白開始',{exact:true}).click();
  await page.locator('#body input').fill('一片葉');
  await expect(page.locator('#body')).toContainText('反悔');
  await expect(page.locator('#body')).toContainText('找回');
  const request=page.waitForEvent('download');
  await page.locator('.export').click();
  const md=await readFile(await (await request).path(),'utf8');
  expect(md).toContain('一片葉');expect(md).toContain('lab/kit/direct.js');
  expect(md).toContain('lab/kit/thermal.js');
  await page.reload();await page.locator('#brief').click();
  await expect(page.locator('#body input')).toHaveValue('一片葉');
  expect(errors).toEqual([]);
});
test('圖錄、來源、試音、開工單與窄螢幕',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const errors=await start(page);
  await page.evaluate(()=>{
    window.started=0;
    const fn=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){window.started++;return fn.apply(this,args);};
  });
  for(const p of parts){
    await page.locator('[data-id="'+p.id+'"]').click();
    await expect(page.locator('#name')).toHaveText(p.title);
    if(p.stage==='gallery'){
      for(const [label,path] of Object.entries(p.shots)){
        await page.locator('.viewer').getByRole('button',{name:label,exact:true}).click();
        await page.locator('.viewer img').evaluate(img=>img.decode());
        expect(await page.locator('.viewer img').getAttribute('alt')).toContain(label);
      }
    }
    for(const button of await page.locator('.pads button').all()){
      if(await button.textContent()==='停止試聽')continue;
      const before=await page.evaluate(()=>window.started);
      await button.click();await page.waitForFunction(n=>window.started>n,before,{timeout:6000});
    }
    await expect(page.locator('#files a')).toHaveCount(p.files.length);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await page.locator('#catalog').tap();
  await expect(page.locator('#body')).toContainText('研究原文');
  await page.locator('#body summary').first().click();
  await expect(page.locator('.reading')).toContainText('第一指');
  await expect(page.locator('.reading section').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('input[type=search]').fill('暗室');
  await expect(page.locator('#items button')).toHaveCount(0);
  await page.locator('input[type=search]').fill('85%');
  await expect(page.locator('#items button')).toHaveCount(1);
  expect(errors).toEqual([]);
});
