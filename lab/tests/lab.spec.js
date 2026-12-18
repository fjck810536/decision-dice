import {test,expect} from '@playwright/test';
const sizes=[[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]];
const screenshot=(page,info,id)=>page.screenshot({path:info.outputPath(id+'.png'),scale:'css'});
const action=(page,skin,id)=>page.locator('.unit.'+skin+' [data-action="'+id+'"]');
const choose=(page,view)=>page.locator('#views [data-view="'+view+'"]').tap();

test.beforeEach(async({page})=>{
  await page.goto('./');
  await expect(page.locator('.a canvas.hero')).toBeAttached();
});
test.afterEach(async({page})=>{
  expect((await page.pageErrors()).map(e=>e.message)).toEqual([]);
});

test('首頁字形、陰影與按鍵在兩種瀏覽器的六種尺寸內',async({page},info)=>{
  for(const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    for(const skin of ['a','b']){
      await choose(page,skin);
      const unit=page.locator('.unit.'+skin);
      await expect(unit.getByRole('heading',{name:'擲骰與選擇障礙輔助裝置'})).toBeVisible();
      await expect(unit.locator('.word-line')).toHaveCount(2);
      const measure=()=>unit.evaluate(el=>{
        const box=sel=>el.querySelector(sel).getBoundingClientRect();
        const frame=box('.screen');
        const rows=[...el.querySelectorAll('.word-line')].map(row=>{
          const glyphs=row.getBoundingClientRect();
          // Include the outer SVG stroke, 1.3cqw drop shadow and a spare pixel.
          const margin=Math.ceil(el.clientWidth*.024);
          return Math.min(glyphs.left-frame.left,frame.right-glyphs.right,
            glyphs.top-frame.top,frame.bottom-glyphs.bottom)-margin;
        });
        const primary=box('.primary');
        return {rows,inside:primary.bottom<=frame.bottom&&primary.height>=44,
          overflow:document.documentElement.scrollWidth-innerWidth};
      });
      const report=await measure();
      expect(Math.min(...report.rows),skin+width+' '+JSON.stringify(report)).toBeGreaterThanOrEqual(0);
      expect(report.inside).toBe(true);
      expect(report.overflow).toBe(0);
      await screenshot(page,info,skin+'-'+width+'x'+height);
      await page.locator('#tune').tap();
      const spacing=page.locator('[data-param=tracking]');
      for(const value of ['-50','110']){
        await spacing.fill(value);
        expect(Math.min(...(await measure()).rows),skin+width+' at '+value).toBeGreaterThanOrEqual(0);
      }
      await spacing.fill('0');
      await page.locator('#dismiss').tap();
    }
  }
  await page.setViewportSize({width:1356,height:904});
  await choose(page,'both');
  await screenshot(page,info,'comparison');
});

test('並排共用實體骰與調整值，重播保留結果，重新擲骰重新模擬',async({page},info)=>{
  await page.setViewportSize({width:1356,height:904});
  await choose(page,'both');
  await action(page,'a','start').tap();
  for(const n of [3,4,8,10,20,100]){
    await page.locator('.a [aria-label="D'+n+'增加"]').tap();
  }
  await page.locator('.b [aria-label="調整值減少"]').tap();
  await expect(page.locator('.amount')).toHaveText(['8 / 50 骰體','8 / 50 骰體']);
  await expect(page.locator('.a input[data-field=mod]')).toHaveValue('-1');
  await screenshot(page,info,'setup');
  await action(page,'b','arm').tap();
  await action(page,'a','roll').tap();
  await expect(page.locator('.a canvas[data-painted]')).toBeVisible();
  await page.locator('#play').tap();
  const frame=await page.locator('.a canvas').getAttribute('data-painted');
  await page.waitForTimeout(350);
  await expect(page.locator('.b canvas')).toHaveAttribute('data-painted',frame);
  await page.locator('#play').tap();
  await expect(action(page,'b','details')).toBeVisible({timeout:18000});
  await page.waitForTimeout(400);
  const results=await page.locator('.settle strong').allTextContents();
  expect(results[0]).toEqual(results[1]);
  expect(Number(results[0])).toBeGreaterThan(0);
  await screenshot(page,info,'total');
  await action(page,'a','details').tap();
  const values=(await page.locator('dialog div b').allTextContents()).map(Number);
  expect(values).toHaveLength(10);
  expect(values.slice(0,7).reduce((a,b)=>a+b,0)-1).toEqual(Number(results[0]));
  await page.locator('dialog button').tap();
  await page.locator('#prev').tap();
  await expect(page.locator('#state')).toHaveValue('sum');
  await page.locator('#prev').tap();
  await expect(page.locator('#state')).toHaveValue('individual');
  await page.locator('#prev').tap();
  await expect(page.locator('#state')).toHaveValue('rolling');
  await screenshot(page,info,'paused');
  const hash=()=>page.locator('.a canvas').evaluate(c=>c.toDataURL());
  const pose=await hash();
  await page.locator('#next').tap();
  await page.locator('#prev').tap();
  expect(await hash()).toBe(pose);
  await page.locator('#replay').tap();
  await expect(page.locator('.settle strong')).toHaveText(results);
  await action(page,'b','roll').tap();
  await expect(page.locator('#bench')).toHaveAttribute('aria-busy','true');
  await expect(page.locator('.a .settle.result')).toBeVisible({timeout:18000});
});

test('小螢幕限制、狀態切換、錯誤復原', async({page},info)=>{
  await page.setViewportSize({width:320,height:568});
  await page.selectOption('#state','pressed');
  await expect(page.locator('.a .primary')).toHaveClass(/pressed/);
  await action(page,'a','start').tap();
  await page.locator('.a [aria-label="D6減少"]').tap();
  await expect(action(page,'a','arm')).toBeDisabled();
  await page.locator('.a input[data-field=d100]').fill('26');
  await page.locator('.a input[data-field=d100]').blur();
  await expect(page.locator('.a .amount')).toHaveText('50 / 50 骰體');
  await expect(page.locator('.a [aria-label="D6增加"]')).toBeDisabled();
  await page.locator('.a [aria-label="調整值增加"]').tap();
  await expect(page.locator('.a input[data-field=mod]')).toHaveValue('1');
  await action(page,'a','arm').tap();
  await expect(action(page,'a','roll')).toBeInViewport({ratio:.99});
  await choose(page,'b');
  await expect(action(page,'b','roll')).toBeInViewport({ratio:.99});
  await page.selectOption('#state','error');
  await expect(page.locator('.b .failure')).toBeVisible();
  await action(page,'b','setup').tap();
  await screenshot(page,info,'small-setup');
});

test('手機單看 B 擲骰，再切換兩款逐一檢查明細與再擲觸控範圍',async({page},info)=>{
  await page.setViewportSize({width:320,height:568});
  await choose(page,'b');
  for(const id of ['start','arm','roll'])await action(page,'b',id).tap();
  await expect(action(page,'b','details')).toBeVisible({timeout:18000});
  await page.waitForTimeout(400);
  const total=await page.locator('.b .settle strong').textContent();
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    for(const skin of ['a','b']){
      await choose(page,skin);
      const unit=page.locator('.unit.'+skin);
      await expect(unit.locator('.settle strong')).toHaveText(total);
      await expect(unit.locator('canvas[data-painted]')).toBeVisible();
      for(const id of ['details','roll']){
        const btn=action(page,skin,id);
        await expect(btn).toBeInViewport({ratio:.98});
        const usable=await btn.evaluate(el=>{
          const box=el.getBoundingClientRect();
          const x=box.left+box.width/2;
          return box.height>=44 && box.width>=44 &&
            [.12,.5,.88].every(t=>el.contains(document.elementFromPoint(x,box.top+t*box.height)));
        });
        expect(usable,skin+' '+width+' '+id).toBe(true);
      }
      if(width===320)await screenshot(page,info,skin+'-settled-320');
    }
  }
  await action(page,'b','details').tap();
  await expect(page.locator('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
});

test('兩款調校、儲存、回復、JSON 匯入與無效資料保護',async({page},info)=>{
  await page.setViewportSize({width:1440,height:940});
  await choose(page,'both');
  await page.locator('#tune').tap();
  const input=page.locator('[data-param=tracking]');
  await input.fill('95');
  await page.locator('summary').tap();
  await page.locator('textarea').fill('A 的機械按鍵');
  await page.locator('#save').tap();
  await page.locator('#reset').tap();
  await expect(input).toHaveValue('0');
  await page.locator('#undo').tap();
  await expect(input).toHaveValue('95');
  const download=page.waitForEvent('download');
  await page.locator('#export').tap();
  const file=await (await download).path();
  await page.locator('#reset').tap();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(input).toHaveValue('95');
  await page.locator('input[type=file]').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await expect(page.locator('#notice')).toContainText('無法匯入');
  await expect(input).toHaveValue('95');
  await page.locator('.tabs [data-skin=b]').tap();
  await expect(input).toHaveValue('0');
  await screenshot(page,info,'adjust');
  await page.reload();
  await page.locator('#tune').tap();
  await expect(input).toHaveValue('95');
});
