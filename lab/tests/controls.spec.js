import {test,expect} from '@playwright/test';

const sizes=[[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]];
const key=(page,id)=>page.locator('[data-control='+id+']');
const state=(page,name,value)=>expect(page.locator('#machines')).toHaveAttribute('data-'+name,String(value),{timeout:20000});
const phase=(page,name)=>state(page,'phase',name);
const pool=(page,value)=>expect(page.locator('#pool')).toHaveText(value);
const paint=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
async function point(page,id,dx=0,dy=0){
  const b=await key(page,id).boundingBox();
  return [b.x+b.width/2+dx,b.y+b.height/2+dy];
}
async function tap(page,id,dx,dy){await page.touchscreen.tap(...await point(page,id,dx,dy));}
async function shot(page,info,name){
  await paint(page);
  await page.screenshot({path:info.outputPath(name+'.png'),scale:'css'});
}
const heat=page=>page.locator('figure canvas').evaluate(c=>Number(c.dataset.heat));
const settled=async(page,on)=>expect.poll(()=>heat(page)).toBe(on?1:0);

test.beforeEach(async({page})=>{
  page.on('pageerror',err=>console.error(err.message));
  await page.goto('./machine/controls/');
  await phase(page,'setup');await settled(page,true);
});
test.afterEach(async({page})=>expect((await page.pageErrors()).map(e=>e.message)).toEqual([]));

test('熱燈、熄燈、鍵程及取消，無提示試玩',async({page},info)=>{
  await page.setViewportSize({width:1440,height:960});
  await shot(page,info,'workbench');
  await expect(page.locator('#lcd')).toHaveValue('74');
  await expect(page.locator('#tint')).toHaveValue('31');
  await expect(page.locator('#underlight')).toHaveValue('129');
  await expect(page.locator('#camera')).toHaveValue('k2');
  await page.locator('#clean').click();
  await page.setViewportSize({width:390,height:844});await paint(page);
  const frame=await page.locator('figure canvas').boundingBox();
  expect(Math.abs(frame.y+frame.height/2-422)).toBeLessThan(1);
  await expect(page.locator('footer')).toBeHidden();
  await tap(page,'sub');await settled(page,false);
  await shot(page,info,'off');
  await expect(key(page,'fire')).toBeDisabled();
  await tap(page,'fire');await phase(page,'setup');
  await expect(page.locator('#notice')).toContainText('先增加');
  await tap(page,'add');await settled(page,true);
  await expect(page.locator('#notice')).toBeEmpty();
  await shot(page,info,'lit');
  const [x,y]=await point(page,'fire');
  await page.mouse.move(x,y);await page.mouse.down();
  await expect(page.locator('figure canvas')).toHaveAttribute('data-stroke','1');
  await shot(page,info,'held');
  await page.mouse.move(x,y-145);await page.mouse.up();
  await expect(page.locator('figure canvas')).toHaveAttribute('data-stroke','0');
  await phase(page,'setup');
  await shot(page,info,'released');
  await page.keyboard.press('Escape');await shot(page,info,'phone');
  await page.locator('#shots').click();await shot(page,info,'samples');
  await expect(page.locator('.samples canvas')).toHaveCount(4);
  await page.locator('.samples').screenshot({path:info.outputPath('caps.png'),scale:'css'});
  const red=await page.locator('.samples canvas').evaluateAll(canvases=>canvases.map(c=>{
    const side=Math.floor(c.width*.25);
    const rgba=c.getContext('2d').getImageData(side,side,side*2,side*2).data;
    let colour=0;
    for(let i=0;i<rgba.length;i+=4)colour+=rgba[i]-rgba[i+1];
    return colour/(side*side*4);
  }));
  expect(red[1]).toBeGreaterThan(red[0]+42);
  expect(red[2]).toBeGreaterThan(red[0]+30);
  expect(red[3]).toBeGreaterThan(red[0]);
  expect(red[3]).toBeLessThan(red[1]);
});

test('查詢、混擲和獨立單擲，亮燈一按實擲、再擲與重播',async({page},info)=>{
  await tap(page,'dial',20);await pool(page,'1D8 +0');
  await tap(page,'dial',-20);await pool(page,'1D6 +0');
  await tap(page,'add');await tap(page,'up');
  await tap(page,'mode');await state(page,'selector','mixed');await pool(page,'2D6 +1');
  await tap(page,'dial',18);await pool(page,'2D6 +1');
  await tap(page,'add');await tap(page,'add');await tap(page,'down');
  await pool(page,'2D6 + 2D8 +0');
  await tap(page,'query');await phase(page,'pool');await settled(page,false);
  await shot(page,info,'lookup');
  await tap(page,'fire');await phase(page,'pool');
  await tap(page,'screen');await phase(page,'setup');
  await tap(page,'mode');await pool(page,'2D6 +1');
  await page.keyboard.press('ArrowRight');await pool(page,'2D8 +1');
  await page.keyboard.press('m');await pool(page,'2D6 + 2D8 +0');
  await settled(page,true);await shot(page,info,'mixed');
  await tap(page,'fire');await phase(page,'rolling');await settled(page,false);
  await tap(page,'fire');await tap(page,'mode');await tap(page,'query');
  await phase(page,'rolling');await state(page,'selector','mixed');
  await shot(page,info,'rolling');await phase(page,'result');await settled(page,true);
  const total=await page.locator('#machines').getAttribute('data-score');
  await shot(page,info,'receipt');
  await tap(page,'query');await phase(page,'details');await settled(page,false);
  await tap(page,'dial',18);await shot(page,info,'details');
  await tap(page,'query');await phase(page,'result');
  await tap(page,'paper');await phase(page,'details');
  await tap(page,'paper');await phase(page,'result');
  await page.locator('#replay').click();await phase(page,'rolling');
  await phase(page,'result');await state(page,'score',total);
  await settled(page,true);await key(page,'fire').focus();
  await page.keyboard.down('Space');await phase(page,'result');
  await page.keyboard.up('Space');await phase(page,'rolling');
  await phase(page,'result');await pool(page,'2D6 + 2D8 +0');
});

test('五個鏡位、六組直向尺寸，44px 機件觸控與邊界',async({page},info)=>{
  test.setTimeout(120000);
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    for(const camera of ['k0','k1','k2','k3','k4']){
      await page.locator('#tune').click();
      await page.locator('#camera').selectOption(camera);
      await page.locator('#close').click();
      await expect(page.locator('figure canvas')).toHaveAttribute('data-camera',camera);
      await paint(page);
      await expect(page.locator('#play')).toBeInViewport({ratio:1});
      const errors=await page.evaluate(()=>{
        const errors=[];
        const buttons=[...document.querySelectorAll('figure [data-control]:enabled')].map(el=>{
          const r=el.getBoundingClientRect();
          if(Math.min(r.width,r.height)<44)errors.push(el.dataset.control+' size');
          return {id:el.dataset.control,x:r.left+r.width/2,y:r.top+r.height/2};
        });
        for(const {id,x,y} of buttons){
          for(const b of buttons)if(id!==b.id&&Math.max(Math.abs(x-b.x),Math.abs(y-b.y))<44)
            errors.push(id+' overlaps '+b.id);
          for(const dx of [-21,21])for(const dy of [-21,21])
            if(!document.elementFromPoint(x+dx,y+dy)?.closest('figure'))errors.push(id+' blocked');
        }
        if(document.documentElement.scrollWidth>innerWidth)errors.push('overflow');
        return errors;
      });
      expect(errors,[width,height,camera].join(' ')).toEqual([]);
      if(width===320||camera==='k2')await shot(page,info,camera+'-'+width+'x'+height);
      await tap(page,'mode',-19,19);await state(page,'selector','mixed');
      await tap(page,'mode',19,-19);await state(page,'selector','single');
      await tap(page,'query',-19,-19);await phase(page,'pool');
      await tap(page,'query',19,19);await phase(page,'setup');
      await tap(page,'sub',19,19);await state(page,'total',0);
      await tap(page,'add',-19,19);await state(page,'total',1);
      await tap(page,'down',19,-19);await pool(page,'1D6 -1');
      await tap(page,'up',-19,-19);await pool(page,'1D6 +0');
    }
  }
});

test('七段旋鈕、垂直滑動、繞圈與 D100 上限',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});await paint(page);
  const [x,y]=await point(page,'dial');
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+2,y-24,{steps:5});await page.mouse.move(x+32,y-24);await page.mouse.up();
  await pool(page,'1D8 +0');
  await page.mouse.move(x,y-32);await page.mouse.down();
  for(let i=1;i<=14;i++){
    const a=i*Math.PI/49;
    await page.mouse.move(x+42*Math.sin(a),y-32*Math.cos(a));
  }
  await page.mouse.up();await pool(page,'1D10 +0');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');await pool(page,'1D100 +0');await state(page,'total',2);
  await page.keyboard.press('ArrowRight');await pool(page,'1D3 +0');
  await page.keyboard.press('ArrowRight');await pool(page,'1D4 +0');
  await page.keyboard.press('ArrowRight');await pool(page,'1D6 +0');
  for(let i=0;i<25;i++)await page.keyboard.press('ArrowUp');
  for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');
  await pool(page,'26D20 +0');await expect(page.locator('#notice')).toContainText('25');
  await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowRight');
  await pool(page,'25D100 +0');await state(page,'total',50);
  await page.keyboard.press('ArrowUp');await pool(page,'25D100 +0');
  await page.keyboard.press('q');await phase(page,'pool');
  await page.keyboard.press('q');await phase(page,'setup');
});

test('v5 機件參數匯出與還原，不覆蓋舊 D 組',async({page})=>{
  await page.setViewportSize({width:1440,height:960});
  const old=()=>page.evaluate(()=>localStorage.getItem('decision-dice:lab:machine:v4'));
  const before=await old();
  for(const field of ['warm','cool','spring','reach','watts','stroke','stride','damping','transmission']){
    await page.locator('#'+field).press('End');
  }
  await page.locator('#save').click();
  const waiting=page.waitForEvent('download');await page.locator('#export').click();
  const file=await waiting;expect(file.suggestedFilename()).toBe('JC-88-v5.json');
  await page.reload();await phase(page,'setup');await expect(page.locator('#warm')).toHaveValue('500');
  await page.locator('#reset').click();await expect(page.locator('#warm')).toHaveValue('160');
  const input=page.locator('input[type=file]');
  await input.setInputFiles(await file.path());await expect(page.locator('#warm')).toHaveValue('500');
  await input.setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from('{"version":4}')});
  await expect(page.locator('#notice')).toContainText('v5');
  await expect(page.locator('#warm')).toHaveValue('500');
  expect(await old()).toEqual(before);
});
