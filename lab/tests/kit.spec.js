import { test, expect } from '@playwright/test';

test('共用元件能單獨操作，沒有骰子引擎或產品資源', async({page},info)=>{
  const outside=[];
  page.on('request',request=>{
    const path=new URL(request.url()).pathname;
    if(!path.startsWith('/lab/kit/')&&!path.startsWith('/@')&&!path.startsWith('/node_modules/')) outside.push(path);
  });
  await page.setViewportSize({width:320,height:568});
  await page.goto('./kit/');
  for(const skin of ['a','b']){
    const unit=page.locator('.unit.'+skin);
    await unit.getByRole('switch').tap();
    await expect(unit.getByRole('switch')).not.toBeChecked();
    await unit.getByRole('button',{name:'次數增加'}).tap();
    await unit.getByLabel('間隔').selectOption('180');
    await unit.getByRole('button',{name:'送出訊號'}).tap();
    await expect(unit.locator('.lamp')).toHaveText('傳送中');
    await expect(unit.locator('.well strong')).toHaveText('04');
    await expect(unit.locator('.lights .on')).toHaveCount(4);
    await unit.locator('summary').tap();
    await expect(unit.locator('details strong').first()).toBeVisible();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({width:1000,height:810});
  await page.screenshot({path:info.outputPath('kit.png'),scale:'css'});
  expect(outside).toEqual([]);
  expect((await page.pageErrors()).map(e=>e.message)).toEqual([]);
});
