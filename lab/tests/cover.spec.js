import {test,expect} from '@playwright/test';

const stop=(page,name)=>expect(page.locator('#shop')).toHaveAttribute('data-stop',name,{timeout:15000});
const tap=(page,key)=>page.locator(key).tap();
const snap=(page,info,name)=>page.screenshot({path:info.outputPath(name+'.png'),scale:'css'});
async function start(page,q=''){
  await page.goto('./machine/cover/'+q);
  await expect(page.locator('#loading')).toBeHidden();
  await stop(page,'home');
  await page.waitForTimeout(300);
}
test.beforeEach(({page})=>{
  page.on('pageerror',e=>console.error(e.stack));
  page.on('console',msg=>{if(msg.type()==='error')throw Error(msg.text().slice(0,900));});
});
test.afterEach(async({page})=>expect((await page.pageErrors()).map(e=>e.message)).toEqual([]));

test('封面打樣',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:480,height:720});
  await start(page);
  await snap(page,info,'front');
  await page.setViewportSize({width:1500,height:840});
  await start(page,'?tools=1');
  await tap(page,'#compare');await page.waitForTimeout(350);
  await snap(page,info,'proof');
  await tap(page,'#prints button:nth-child(2)');
  await expect(page).toHaveURL(/preset=b/);
  await page.locator('#cut').selectOption('2');
  await page.locator('#glyph').selectOption('礙');
  await page.waitForTimeout(170);
  await snap(page,info,'glyph');
  await tap(page,'#restore');
  await page.setViewportSize({width:320,height:568});
  await page.waitForTimeout(220);
  await snap(page,info,'compact');
  await page.locator('#topic').selectOption('pitch');
  await page.locator('#pitch').press('ArrowRight');
  await expect(page).toHaveURL(/pitch=31/);
});

const attr=(page,key,value)=>expect(page.locator('#shop')).toHaveAttribute('data-'+key,String(value),{timeout:19000});
const byName=(page,name)=>page.getByRole('button',{name,exact:true}).tap();
const press=(page,id)=>tap(page,'figure:visible [data-control='+id+']');
const files=async page=>{await tap(page,'#menu');await byName(page,'翻閱存根');};

test('無聲進場與逐格',async({page},info)=>{
  await start(page,'?tools=1');
  await tap(page,'#reveal');await tap(page,'#pause');
  const clock=()=>page.locator('#clock').evaluate(el=>Number.parseInt(el.textContent));
  const ms=await clock();
  await tap(page,'#step');
  await expect.poll(clock).toBeGreaterThan(ms);
  expect((await clock())-ms).toBeLessThanOrEqual(17);
  await tap(page,'#reveal');
  await tap(page,'.skip');
  await expect(page.locator('.skip')).toBeHidden();
  await tap(page,'#hide');
  await tap(page,'[data-enter=dice]');
  await stop(page,'moving');
  await page.waitForTimeout(610);await snap(page,info,'walking');
  await stop(page,'dice');await snap(page,info,'seated');
  await page.keyboard.press('Escape');await stop(page,'home');
  await expect(page.locator('.skip')).toBeHidden();
  await attr(page,'history',0);
});

test('三款字面與極端鏡位',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:480,height:720});
  for(const key of ['a','b','c','c&cut=0','c&cut=2','c&cut=3']){
    await start(page,'?preset='+key);
    await snap(page,info,'plate-'+key.replace('&cut=',''));
    const bounds=await page.locator('#prints canvas').evaluate(async el=>{
      const {sign,sheet}=await import('/lab/machine/cover/lettering.js');
      const params=new URLSearchParams(location.search);
      const ctx=sheet(480,460);
      sign(ctx,params.get('preset'),+(params.get('cut')??1),1600,false);
      const ink=ctx.getImageData(0,0,480,460).data;
      let margin=460;
      for(let i=0;i<480*460;i++)if(ink[i*4+3]){
        const x=i%480,y=Math.floor(i/480);
        margin=Math.min(margin,x,479-x,y,459-y);
      }
      return margin;
    });
    expect(bounds).toBeGreaterThan(2);expect(bounds).toBeLessThan(80);
  }
  await page.setViewportSize({width:320,height:568});
  for(const options of ['width=18&center=87&pitch=12&yaw=-18&fov=22','width=70&center=58&pitch=65&yaw=18&fov=58']){
    await start(page,'?'+options);
    await hits(page);await snap(page,info,'extreme-'+options.slice(6,8));
  }
});
async function hits(page){
  const issues=await page.locator('#frame').evaluate(root=>{
    const problems=[];
    for(const key of root.querySelectorAll('button:enabled')){
      if(!key.clientWidth)continue;
      const {left,top,width,height,right,bottom}=key.getBoundingClientRect();
      const id=key.id||key.dataset.control||key.dataset.enter;
      if(width<44||height<44||left<-.5||top<-.5||right>innerWidth+.5||bottom>innerHeight+.5)problems.push(id);
      for(const x of [-21,21])for(const y of [-21,21]){
        const hit=document.elementFromPoint(left+width/2+x,top+height/2+y);
        if(key.dataset.control?!hit?.closest('figure'):hit?.closest('button')!==key)problems.push('blocked '+id);
      }
    }
    if(document.documentElement.scrollWidth>innerWidth)problems.push('overflow');
    return problems;
  });
  expect(issues).toEqual([]);
}

test('六組直向尺寸與減少動態',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await start(page);
  for(const [width,height] of [[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(150);
    await hits(page);
    await snap(page,info,'home-'+width+'x'+height);
    for(const target of ['dice','choice']){
      await tap(page,'[data-enter='+target+']');
      await stop(page,target);await page.waitForTimeout(120);await hits(page);
      await page.keyboard.press('Escape');await stop(page,'home');
    }
  }
  await attr(page,'history',0);
});

test('首頁、滾輪與存根不載入物理，照單只回到待命',async({page},info)=>{
  const physics=[];
  page.on('request',r=>{if(/cannon-es|geometry-registry/.test(r.url()))physics.push(r.url());});
  await start(page);
  await page.keyboard.press('Space');await attr(page,'history',0);
  await files(page);await expect(page.locator('.sheet')).toContainText('還沒有存根');
  await byName(page,'收回');await expect(page.locator('dialog')).toBeHidden();
  await page.locator('[data-enter=choice]').press('Enter');
  await stop(page,'moving');
  await page.keyboard.press('Space');await page.keyboard.press('Escape');
  await stop(page,'choice');await attr(page,'phase','setup');await attr(page,'mode','slot');
  await press(page,'dial');await attr(page,'count',4);
  await press(page,'fire');await attr(page,'phase','result');await attr(page,'history',1);
  await tap(page,'#menu');await byName(page,'回首頁');await stop(page,'home');
  await page.waitForTimeout(300);await snap(page,info,'filed');
  await tap(page,'[data-enter=choice]');await stop(page,'choice');
  await attr(page,'count',4);await attr(page,'phase','result');await attr(page,'serial',1);
  await press(page,'dial');await page.keyboard.press('Escape');await stop(page,'home');
  await files(page);await byName(page,'照單設定');await byName(page,'取代設定');
  await stop(page,'choice');await attr(page,'count',4);await attr(page,'phase','setup');await attr(page,'history',1);
  expect(physics).toEqual([]);
  await tap(page,'#cross');await stop(page,'dice');
  await press(page,'add');await attr(page,'count',2);
  await press(page,'fire');await attr(page,'phase','result');await attr(page,'history',2);
  expect(physics.length).toBeGreaterThan(0);
  await page.keyboard.press('Escape');await stop(page,'home');
  await files(page);await byName(page,'較舊');
  await expect(page.locator('.sheet')).toContainText('抽選作業存根');
  await byName(page,'照單設定');await stop(page,'choice');
  await attr(page,'count',4);await attr(page,'phase','setup');await attr(page,'history',2);
  await tap(page,'#cross');await stop(page,'dice');
  await attr(page,'count',2);await attr(page,'phase','result');await attr(page,'serial',2);
});

test('斷電材質與局部探照，外觀網址可回復',async({page},info)=>{
  await page.setViewportSize({width:1280,height:820});
  await page.emulateMedia({reducedMotion:'reduce'});
  await start(page,'?tools=1&width=60&pitch=42&center=66');
  const canvas=page.locator('#shop figure:visible canvas');
  const sample=()=>canvas.evaluate(el=>{
    const rgb=el.getContext('2d').getImageData(0,0,480,720).data;
    let peak=0,chroma=0,left=0,right=0;
    for(let i=0;i<rgb.length;i+=4){
      const r=rgb[i],g=rgb[i+1],b=rgb[i+2];
      peak=Math.max(peak,r,g,b);
      chroma=Math.max(chroma,Math.abs(r-g),Math.abs(b-g));
      if(i/4%480<240)left+=g;else right+=g;
    }
    return {peak,chroma,left,right};
  });
  const dark=await sample();
  expect(dark.peak).toBeLessThan(110);
  expect(dark.chroma).toBeLessThan(18);
  expect(dark.left).toBeGreaterThan(20000);
  const r=await canvas.boundingBox();
  const point=()=>page.mouse.move(r.x+r.width*.32,r.y+r.height*.66);
  await point();await page.waitForTimeout(180);
  expect(await sample()).toEqual(dark);
  await tap(page,'#spot');await point();
  await expect.poll(async()=>(await sample()).left).toBeGreaterThan(dark.left);
  expect((await sample()).right).toBe(dark.right);
  await snap(page,info,'spot');
  await tap(page,'#spot');
  await expect.poll(sample).toEqual(dark);
  await tap(page,'#compare');await page.reload();await stop(page,'home');
  await expect(page.locator('#prints button')).toHaveCount(3);
  await expect(page.locator('#width')).toHaveValue('60');
  await tap(page,'#prints button:first-child');
  await tap(page,'#hide');
  await expect(page).not.toHaveURL(/tools=|compare=/);
  await tap(page,'#menu');await byName(page,'顯示開發工具');
  await expect(page).toHaveURL(/tools=1/);
  await page.setViewportSize({width:320,height:568});
  await page.locator('#topic').selectOption('quick-20');
  await expect(page.locator('#width')).toHaveValue('20');
  await expect(page.locator('#width')).toBeVisible();
  await attr(page,'history',0);
});
