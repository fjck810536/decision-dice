import {test,expect} from '@playwright/test';
const saved='tools=1&preset=d2&lamp=rake&shade=50&beam=120&entry=tube&density=220';
const stop=(page,name)=>expect(page.locator('#shop')).toHaveAttribute('data-stop',name);
const attr=(p,key,val)=>expect(p.locator('#shop')).toHaveAttribute('data-'+key,String(val));
const shot=(page,info,id)=>page.screenshot({path:info.outputPath(id+'.png'),scale:'css'});
const tap=(page,css)=>page.locator(css).tap();
const enter=async(page,id)=>{
  await tap(page,'[data-enter='+id+']');await stop(page,id);
};
async function open(page,params='preset=e1'){
  await page.goto('./machine/cover/?'+params);
  await expect(page.locator('#loading')).toBeHidden();
  await stop(page,'home');
  await page.waitForTimeout(350);
}
test.beforeEach(async({page})=>{
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,700));});
  await page.emulateMedia({reducedMotion:'reduce'});
});
test.afterEach(async({page})=>expect(await page.pageErrors()).toEqual([]));

test('E0 對回 2.8，三組比較可以獨立選取，維持時間及網址',async({page},info)=>{
  await page.setViewportSize({width:480,height:860});
  await open(page,saved);
  const snap=()=>page.locator('#frame').screenshot({scale:'css'});
  const original=await snap();
  await open(page,'tools=1&preset=e0');
  expect((await snap()).equals(original)).toBe(true);
  await tap(page,'[data-preset=e1]');
  await page.setViewportSize({width:1520,height:850});
  await tap(page,'#pause');
  const select=(id,value)=>page.locator('#'+id).selectOption(value);
  await tap(page,'#compare');
  for(const [axis,key,value] of [['entry','entry','g6'],['tube','tube','t2'],['assortment','assortment','shadow']]){
    await select('axis',axis);
    await expect(page.locator('#prints button')).toHaveCount(3);
    await page.waitForTimeout(330);
    await shot(page,info,axis);
    await tap(page,'#prints button:last-child');
    await expect(page.locator('#'+key)).toHaveValue(value);
    await expect(page.locator('#clock')).toHaveText('1600ms');
    if(axis!=='assortment')await tap(page,'#compare');
  }
  await page.locator('#size').fill('36');
  await page.reload();await stop(page,'home');
  for(const [key,val] of Object.entries({size:36,entry:'g6',tube:'t2',assortment:'shadow'})){
    await expect(page.locator('#'+key)).toHaveValue(String(val));
  }
  await tap(page,'#restore');
  await expect(page.locator('#entry')).toHaveValue('g4');
  await select('series','mix');
  await expect(page.locator('#title')).toHaveValue('d2');
  await select('series','finish');
  await expect(page.locator('#beam')).toHaveValue('120');
});

test('左右投光固定，骰型、影像與入口在同一畫面',async({page},info)=>{
  const physics=[];
  page.on('request',r=>{if(/cannon-es|geometry-registry/.test(r.url()))physics.push(r.url());});
  await page.setViewportSize({width:480,height:720});
  await open(page);
  await shot(page,info,'e1');
  const measure=()=>page.locator('#shop figure:visible canvas').evaluate(el=>{
    const data=el.getContext('2d').getImageData(0,0,480,720).data;
    const sums=[0,0];
    for(let i=1;i<data.length;i+=4)sums[Number(i%1920>960)]+=data[i];
    return sums;
  });
  const base=await measure();
  await page.mouse.move(96,553);
  await expect.poll(async()=>(await measure())[0]).toBeGreaterThan(base[0]);
  const left=await measure();
  expect(left[1]).toEqual(base[1]);
  await page.mouse.move(175,656);await page.waitForTimeout(250);
  expect(await measure()).toEqual(left);
  await shot(page,info,'left');
  await page.mouse.move(355,571);
  await expect.poll(async()=>(await measure())[1]).toBeGreaterThan(base[1]);
  expect((await measure())[0]).toEqual(base[0]);
  await page.mouse.move(20,200);
  await expect.poll(measure).toEqual(base);
  await open(page,'preset=e1&noTitle=1');
  await shot(page,info,'cast');
  expect(physics).toEqual([]);
});

const key=id=>'figure:visible [data-control='+id+']';
const sizes=[[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]];
async function hand(page){
  const {x,y,width:w,height:h}=await page.locator('figure:visible .glass').boundingBox();
  // Independent visual reference from the 390 × 585 K2 still.
  const pos=(u,v)=>[x+w*u/390,y+h*v/585];
  const panel=(u,v)=>pos(63+u*1.21,86+v*1.07);
  return {pos,panel,lcd:(u,v)=>page.touchscreen.tap(...panel(u,v))};
}

test('六組直向，原尺寸液晶兩欄七種骰、滑動改選、取消及抽法',async({page},info)=>{
  await open(page);
  await enter(page,'dice');
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(150);
    const {lcd,panel,pos}=await hand(page);
    await shot(page,info,'single-'+height);
    for(const [i,x] of [10,29,48,67,89,114,143].entries()){
      await lcd(x,7);await attr(page,'kind',['D3','D4','D6','D8','D10','D20','D100'][i]);
    }
    await lcd(147,35);await attr(page,'count',2);
    await lcd(116,35);await attr(page,'count',1);
    await tap(page,key('mode'));await attr(page,'mode','mixed');
    for(const [i,k] of ['D3','D4','D6','D8','D10','D20','D100'].entries()){
      await lcd(i<4?15:146,26+i%4*16);await attr(page,'kind',k);
    }
    await page.mouse.move(...panel(40,26));await page.mouse.down();
    await page.mouse.move(...panel(40,58),{steps:4});
    await attr(page,'preview','d6');await attr(page,'kind','D100');
    await page.waitForTimeout(90);
    if(width===390)await shot(page,info,'selected');
    await page.mouse.up();await attr(page,'kind','D6');
    await page.mouse.move(...panel(40,26));await page.mouse.down();
    await page.mouse.move(...pos(223,268));
    await page.mouse.up();await attr(page,'kind','D6');
    await tap(page,key('mode'));await attr(page,'mode','single');
    await tap(page,'#cross');await stop(page,'choice');
    await lcd(60,36);await attr(page,'count',4);
    await lcd(28,36);await attr(page,'count',3);
    await lcd(140,8);await attr(page,'mode','dice');
    await lcd(140,8);await attr(page,'mode','slot');
    await tap(page,'#cross');await stop(page,'dice');
    await attr(page,'history',0);
  }
});

test('跟手換機、退回、旋鈕優先、拉桿三處起拉與票據互斥',async({page},info)=>{
  await open(page,'preset=e1&push=500');
  await enter(page,'dice');
  await page.emulateMedia({reducedMotion:'no-preference'});
  const {pos}=await hand(page);
  const drag=async(x,y,dx,dy,pause=0)=>{
    await page.mouse.move(...pos(x,y));await page.mouse.down();
    await page.mouse.move(...pos(x+dx,y+dy),{steps:8});
    if(pause)await page.waitForTimeout(pause);
  };
  await drag(177,275,-70,0,180);
  await attr(page,'travel','0.179');
  await page.mouse.up();await stop(page,'dice');
  await drag(175,275,54,0,120);await page.mouse.up();await stop(page,'dice');
  await drag(84,430,108,2);await page.mouse.up();await stop(page,'dice');
  await drag(270,258,-185,4,120);await shot(page,info,'slide');
  await page.mouse.up();await stop(page,'choice');
  await page.waitForTimeout(190);await shot(page,info,'choice');
  await page.mouse.click(...pos(307,427));await page.mouse.click(...pos(307,457));
  await attr(page,'history',0);await attr(page,'phase','setup');
  await drag(307,361,0,42,130);
  await shot(page,info,'pull');
  const amount=Number(await page.locator('#shop').getAttribute('data-pull'));
  expect(amount).toBeGreaterThan(.2);expect(amount).toBeLessThan(.8);
  await page.mouse.up();await attr(page,'phase','setup');
  await page.waitForTimeout(200);
  await drag(307,361,0,114,130);
  await attr(page,'pull','1.000');await attr(page,'history',0);
  await page.keyboard.press('Escape');await page.mouse.up();
  await attr(page,'phase','setup');await attr(page,'history',0);
  await page.emulateMedia({reducedMotion:'reduce'});
  let count=0;
  for(const y of [362,409,449]){
    await drag(307,y,0,116,90);await attr(page,'pull','1.000');
    await attr(page,'history',count);
    await page.mouse.up();await attr(page,'history',++count);await attr(page,'phase','result');
  }
  await tap(page,key('fire'));await attr(page,'history',4);await attr(page,'phase','result');
  await tap(page,key('paper'));
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await drag(54,285,151,0);await page.mouse.up();await stop(page,'dice');
  await tap(page,'#cross');await stop(page,'choice');
  await attr(page,'history',4);await attr(page,'serial','4');
});

for(const ratio of [1,2,3]){
  test.describe('DPR '+ratio,()=>{
    test.use({deviceScaleFactor:ratio});
    test('掃描線整數間距、放大檢視與液晶點選',async({page},info)=>{
      await open(page,'tools=1&preset=e1');
      const period=await page.locator('.lines').evaluate(e=>parseFloat(e.style.backgroundSize.split(' ')[1])*devicePixelRatio);
      expect(period).toBeCloseTo(Math.round(1.5*ratio),3);
      await page.setViewportSize({width:320,height:568});
      await page.waitForTimeout(130);
      for(const el of ['[data-enter=dice]','[data-enter=choice]','#menu','#versions button[data-preset=e0]','#versions button[data-preset=e3]']){
        const r=await page.locator(el).boundingBox();
        expect(Math.min(r.width,r.height)).toBeGreaterThanOrEqual(44);
        await page.locator(el).tap({trial:true});
      }
      await tap(page,'#hide');
      await page.screenshot({path:info.outputPath('screen-'+ratio+'.png')});
      await enter(page,'dice');await tap(page,key('mode'));
      const {lcd}=await hand(page);
      await lcd(110,58);await attr(page,'kind','D100');
      await tap(page,key('add'));await attr(page,'count',1);
      await lcd(25,58);await attr(page,'kind','D6');
      await attr(page,'pool','1D6 + 1D100');
      await tap(page,'#menu');
      await expect(page.locator('dialog[open]')).toContainText('點液晶選骰');
    });
  });
}

test('序列重現、手勢臨界點與末段速度',async({page})=>{
  await open(page,'preset=e1&tools=1');
  const result=await page.evaluate(async()=>{
    const {reel}=await import('/lab/machine/cover/reel.js');
    const {sheet}=await import('/lab/machine/cover/lettering.js');
    const {sweep,linkage}=await import('/lab/kit/direct.js');
    const print=(time,kind='mixed')=>{
      const ctx=sheet();
      reel(ctx,time,468,'roll','celadon',220,kind);
      return ctx.canvas.toDataURL();
    };
    const point=(clientX,timeStamp,clientY=0)=>({clientX,timeStamp,clientY});
    const flick=sweep(point(150,0),390,-1);
    const move=flick(point(99,55)),pause=flick(point(99,180));
    const arm=linkage(5,0,[10,60,110]);
    const a=print(830);
    return [a===print(830+1060*16),a!==print(830,'six'),a!==print(830,'shadow'),
      print(940)===print(1220),move.commit,!pause.commit,
      !arm.sample(5,84).latched,arm.sample(5,85).click,!arm.sample(5,99).click];
  });
  expect(result).toEqual(Array(9).fill(true));
});

test('單擲直接跳格保留顆數，D100 超限不會被部分套用',async({page})=>{
  await open(page);
  await enter(page,'dice');
  const {lcd}=await hand(page);
  await lcd(10,7);
  for(let i=0;i<25;i++)await page.keyboard.press('ArrowUp');
  await attr(page,'pool','26D3');
  await lcd(143,7);await attr(page,'pool','26D3');
  await lcd(115,7);await attr(page,'pool','26D20');
  await lcd(112,35);await lcd(145,7);await attr(page,'pool','25D100');
  await lcd(148,37);await attr(page,'pool','25D100');
  await attr(page,'history',0);
});
