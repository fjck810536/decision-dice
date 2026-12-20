import {test,expect} from '@playwright/test';

const desk=page=>page.locator('#shop');
const attr=(page,k,v)=>expect(desk(page)).toHaveAttribute('data-'+k,String(v),{timeout:19000});
const stop=(page,v)=>attr(page,'stop',v);
const tap=(page,selector)=>page.locator(selector).tap();
async function start(page,params=''){
  await page.goto('./machine/home/'+params);
  await expect(page.locator('#loading')).toBeHidden();
  await stop(page,'home');
  await page.waitForTimeout(820);
}
async function snap(page,info,name){
  await page.screenshot({path:info.outputPath(name+'.png'),scale:'css'});
}
test.beforeEach(({page})=>{
  page.on('pageerror',e=>console.error(e.stack));
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,500));});
});
test.afterEach(async({page})=>expect((await page.pageErrors()).map(e=>e.message)).toEqual([]));

test('雙機遠景',async({page},info)=>{
  await page.setViewportSize({width:480,height:720});
  await start(page);
  await snap(page,info,'home');
  await tap(page,'[data-enter=dice]');
  await page.waitForTimeout(270);await snap(page,info,'push');
  await stop(page,'dice');await page.waitForTimeout(600);await snap(page,info,'dice');
  await page.keyboard.press('Escape');
  await stop(page,'home');
  await tap(page,'[data-enter=choice]');
  await stop(page,'choice');await page.waitForTimeout(400);await snap(page,info,'choice');
});

test('鏡位調校',async({page},info)=>{
  await page.setViewportSize({width:1120,height:850});
  await start(page,'?tools=1&fixed=1');
  await snap(page,info,'wide');
  await page.setViewportSize({width:320,height:568});
  await page.waitForTimeout(300);
  await snap(page,info,'compact');await titleFits(page);
  await page.locator('#compact select').selectOption('angle');
  await page.locator('#angle').press('ArrowRight');
  await expect(page).toHaveURL(/angle=73/);
  await tap(page,'#marquee');await expect(page).toHaveURL(/marquee=0/);
  await tap(page,'#restore');await expect(page).toHaveURL(/\?tools=1$/);
  await tap(page,'#reveal');
  await tap(page,'[data-enter=choice]');await stop(page,'choice');
  await snap(page,info,'tools-choice');await hits(page);
  await tap(page,'#reveal');await stop(page,'home');
  await tap(page,'#hide');await expect(page.locator('aside')).toBeHidden();
  for(const [name,q] of [
    ['low','pitch=42&distance=82&aim=-.55&fov=30&size=120&offset=-20&depth=160&angle=90&leading=6&tracking=4'],
    ['high','pitch=58&distance=106&aim=3.45&fov=40&size=120&offset=20&depth=160&angle=48&leading=6&tracking=4'],
    ['tall','pitch=58&distance=82&aim=3.45&fov=30&angle=90&offset=20']
  ]){
    await start(page,'?tools=1&fixed=1&'+q);
    await snap(page,info,name);await titleFits(page);await hits(page);
  }
});

const byName=(page,name)=>page.getByRole('button',{name,exact:true}).tap();
const press=(page,id)=>tap(page,'figure:visible [data-control='+id+']');
async function titleFits(page){
  const title=page.getByRole('heading',{name:'擲骰與選擇障礙輔助裝置'});
  await expect(title).toBeAttached();
  const {bounds,ceiling}=await title.evaluate(t=>t.dataset);
  const rows=JSON.parse(bounds);
  expect(rows.length).toEqual(3);
  for(const [left,top,right,bottom] of rows){
    expect(Math.min(left,top,480-right,Number(ceiling)-bottom)).toBeGreaterThan(8);
  }
}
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
    await hits(page);await titleFits(page);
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
  await tap(page,'#files');await expect(page.locator('.sheet')).toContainText('還沒有存根');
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
  await tap(page,'#files');await byName(page,'照單設定');await byName(page,'取代設定');
  await stop(page,'choice');await attr(page,'count',4);await attr(page,'phase','setup');await attr(page,'history',1);
  expect(physics).toEqual([]);
  await tap(page,'#cross');await stop(page,'dice');
  await press(page,'add');await attr(page,'count',2);
  await press(page,'fire');await attr(page,'phase','result');await attr(page,'history',2);
  expect(physics.length).toBeGreaterThan(0);
  await page.keyboard.press('Escape');await stop(page,'home');
  await tap(page,'#files');await byName(page,'較舊');
  await expect(page.locator('.sheet')).toContainText('抽選作業存根');
  await byName(page,'照單設定');await stop(page,'choice');
  await attr(page,'count',4);await attr(page,'phase','setup');await attr(page,'history',2);
  await tap(page,'#cross');await stop(page,'dice');
  await attr(page,'count',2);await attr(page,'phase','result');await attr(page,'serial',2);
});
