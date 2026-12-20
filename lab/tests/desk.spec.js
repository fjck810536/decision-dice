import {test,expect} from '@playwright/test';

const desk=page=>page.locator('#shop');
const key=(page,id)=>page.locator('figure:visible').first().locator('[data-control='+id+']');
const attr=(page,k,v)=>expect(desk(page)).toHaveAttribute('data-'+k,String(v),{timeout:19000});
const phase=(page,v)=>attr(page,'phase',v);
const quiet=page=>page.waitForTimeout(420);
async function start(page,params=''){
  await page.goto('./machine/desk/'+params);
  await expect(page.locator('#loading')).toBeHidden();
  await quiet(page);
}
async function press(page,id){
  await key(page,id).tap();
}
async function snap(page,info,name){
  await page.screenshot({path:info.outputPath(name+'.png'),scale:'css'});
}
async function drag(page,target,dx,dy){
  const r=await target.boundingBox();
  const x=r.x+r.width/2,y=r.y+r.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+dx,y+dy,{steps:8});await page.mouse.up();
}
test.beforeEach(({page})=>{
  page.on('pageerror',e=>console.error(e.stack));
});
test.afterEach(async({page})=>expect((await page.pageErrors()).map(e=>e.message)).toEqual([]));

test('三款滾輪、拉桿、填寫與存根',async({page},info)=>{
  const physics=[];
  page.on('request',r=>{if(/cannon-es|dice\/engine\.js/.test(r.url()))physics.push(r.url());});
  await page.setViewportSize({width:1440,height:940});
  await start(page,'?method=slot&view=all');
  await snap(page,info,'all');
  await expect(page.locator('figure:visible')).toHaveCount(3);
  await page.locator('[data-view=a]').click();
  await page.setViewportSize({width:390,height:844});await quiet(page);
  await snap(page,info,'a');
  await drag(page,key(page,'fire'),0,36);await quiet(page);
  await attr(page,'history',0);await phase(page,'setup');
  await press(page,'list');
  const inputs=page.locator('.paper-entry input');
  await expect(inputs).toHaveCount(3);
  for(const [i,value] of ['牛肉麵','拉麵','牛肉麵'].entries())await inputs.nth(i).fill(value);
  await expect(page.locator('.duplicate')).toBeVisible();
  await inputs.nth(2).fill('水餃');
  await quiet(page);await snap(page,info,'names');
  await page.getByText('收回名單').tap();
  await drag(page,key(page,'fire'),0,84);
  await phase(page,'rolling');
  await expect(key(page,'cross')).toBeDisabled();
  await expect(page.locator('#files')).toBeDisabled();
  await page.keyboard.press(' ');
  await phase(page,'result');
  await attr(page,'history',1);await quiet(page);
  await snap(page,info,'ticket');
  await press(page,'paper');await quiet(page);await snap(page,info,'slip');
  await expect(page.locator('.paper-scroll')).toContainText('牛肉麵');
  await page.getByRole('button',{name:'收回',exact:true}).tap();
  for(const id of ['b','c']){
    await page.locator('[data-view='+id+']').tap();
    await press(page,'dial');await quiet(page);await snap(page,info,id);
    await press(page,'fire');await phase(page,'rolling');await phase(page,'result');
  }
  await attr(page,'history',3);
  expect(physics).toEqual([]);
  await press(page,'files');await quiet(page);await snap(page,info,'stack');
  await drag(page,page.locator('.paper-scroll'),-130,6);
  await expect(page.locator('.file-counter')).toContainText('第 2 張');
  await page.getByText('較舊',{exact:true}).tap();
  await expect(page.locator('.file-counter')).toContainText('第 3 張');
  await expect(page.getByText('較舊',{exact:true})).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.locator('[data-view=all]').tap();
  await page.setViewportSize({width:1440,height:940});
  await page.locator('#play').tap();await phase(page,'rolling');await phase(page,'result');
  await attr(page,'history',3);
  await quiet(page);
  await snap(page,info,'parallel-ticket');
});

test('雙機換機、實擲與跨機照單設定',async({page},info)=>{
  await start(page);
  await snap(page,info,'dice-choice');
  await press(page,'fire');
  await phase(page,'rolling');await phase(page,'result');
  await attr(page,'history',1);
  await press(page,'cross');
  await page.waitForTimeout(165);await snap(page,info,'pan');
  await attr(page,'station','dice');await quiet(page);
  await snap(page,info,'jc88');
  await press(page,'add');await press(page,'down');await press(page,'mode');
  await press(page,'dial');await press(page,'add');
  await press(page,'query');
  await expect(page.locator('.paper-scroll')).toContainText('D6× 2');
  await page.keyboard.press('Escape');
  await press(page,'fire');
  await phase(page,'rolling');await phase(page,'result');
  await attr(page,'history',2);await quiet(page);await snap(page,info,'dice-ticket');
  await press(page,'screen');await quiet(page);await snap(page,info,'dice-slip');
  await expect(page.locator('.paper-scroll')).toContainText('調整-1');
  await page.keyboard.press('Escape');
  await press(page,'cross');
  await attr(page,'station','choice');await phase(page,'result');
  await press(page,'paper');
  await expect(page.locator('.file-counter')).toContainText('第 2 張／共 2 張');
  await drag(page,page.locator('.paper-scroll'),125,2);
  await expect(page.locator('.paper-scroll')).toContainText('NO.0002');
  await page.keyboard.press('Escape');
  await press(page,'dial');
  await attr(page,'count',4);
  await press(page,'files');
  await page.getByText('較舊',{exact:true}).tap();
  await expect(page.locator('.file-counter')).toContainText('第 2');
  await page.getByText('照單設定',{exact:true}).tap();
  await page.getByText('取消',{exact:true}).tap();await attr(page,'count',4);
  await page.getByText('照單設定',{exact:true}).tap();
  await page.getByText('取代設定',{exact:true}).tap();await attr(page,'count',3);
  await phase(page,'setup');await attr(page,'history',2);
  await page.locator('#files').tap();
  await page.getByText('照單設定',{exact:true}).tap();
  await attr(page,'station','dice');await phase(page,'setup');
  await attr(page,'mode','mixed');await attr(page,'history',2);
  await expect(page.locator('#state')).toHaveText('2D6 + 1D8 -1');
});

test('六組直向尺寸、44px 機件邊界、名單長字與 20 項',async({page},info)=>{
  test.setTimeout(95000);
  await start(page,'?view=c');
  const sizes=[[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]];
  for(const station of ['choice','dice']){
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});await page.waitForTimeout(130);
      const issues=await page.locator('figure:visible').evaluate(fig=>{
        const errors=[];
        const keys=Array.from(fig.querySelectorAll('button:enabled'),el=>{
          const {x,y,width:w,height:h}=el.getBoundingClientRect();
          const name=el.dataset.control;
          if(w<44||h<44)errors.push(name+' size');
          return {name,x:x+w/2,y:y+h/2};
        });
        for(const a of keys){
          for(const b of keys){
            if(a.name!==b.name&&Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<44)errors.push([a,b]);
          }
          for(const x of [-21,21])for(const y of [-21,21]){
            if(document.elementFromPoint(a.x+x,a.y+y)?.closest('figure')!==fig)errors.push('blocked '+a.name);
          }
        }
        if(document.documentElement.scrollWidth>innerWidth)errors.push('overflow');
        return errors;
      });
      expect(issues,[station,width,height].join('/')).toEqual([]);
      await press(page,'mode');await quiet(page);
      await snap(page,info,station+'-'+width+'x'+height);
      await press(page,'query');
      await expect(page.locator('.stationery')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(key(page,'cross')).toBeEnabled();
    }
    await press(page,'cross');
    await attr(page,'station',station==='choice'?'dice':'choice');
  }
  await page.setViewportSize({width:320,height:568});await quiet(page);
  for(let i=0;i<17;i++)await page.keyboard.press('ArrowRight');
  await attr(page,'count',20);
  await drag(page,key(page,'list'),0,36);
  const names=page.locator('.paper-entry input');
  await expect(names).toHaveCount(20);
  const text='深夜的電機行🧋'.repeat(9);
  await names.last().fill(text);
  await page.getByText('收回名單').tap();
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowRight');
  await press(page,'list');await expect(names.last()).toHaveValue(text);
  await page.getByText('收回名單').tap();
  await press(page,'query');await quiet(page);
  const last=page.locator('.paper-scroll .name').last();
  await last.scrollIntoViewIfNeeded();await expect(last).toContainText(text);
  await snap(page,info,'long');
});

test('七選一的 8 不計、3 採用，重播不重抽、三款共享同一張',async({page},info)=>{
  await page.setViewportSize({width:1440,height:940});
  await start(page,'?view=all');
  // Simulate the boundary at the physics adapter only in this isolated test.
  await page.evaluate(async()=>{
    const {DiceEngine}=await import('/src/dice/engine.js');
    const seq=[8,3];
    DiceEngine.prototype.roll=async()=>{
      if(!seq.length)throw Error('重播多擲了一次');
      return {dice:[{value:seq.shift(),type:'d8'}]};
    };
  });
  for(let n=0;n<4;n++)await page.keyboard.press('ArrowRight');
  await attr(page,'count',7);
  await press(page,'fire');await phase(page,'reject');
  await snap(page,info,'reject');await phase(page,'result');await quiet(page);
  await attr(page,'history',1);await snap(page,info,'shared');
  await press(page,'query');
  const text=page.locator('.paper-scroll');
  await expect(text).toContainText('8　不計');await expect(text).toContainText('3　採用');
  await expect(text).toContainText('中選號碼03');await quiet(page);
  await snap(page,info,'rejection-slip');
  await page.keyboard.press('Escape');
  await page.locator('#play').tap();await phase(page,'reject');await phase(page,'result');
  await attr(page,'history',1);
});

test('實擲 25D100，核對 50 個骰體、負調整與長存根',async({page},info)=>{
  await page.setViewportSize({width:320,height:568});
  await start(page,'?station=dice');
  for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');
  for(let i=0;i<25;i++)await page.keyboard.press('ArrowUp');
  await expect(page.locator('#notice')).toContainText('50');
  await page.keyboard.press('[');
  await expect(page.locator('#state')).toHaveText('25D100 -1');
  await page.keyboard.press(' ');
  await phase(page,'rolling');
  await expect(desk(page)).toHaveAttribute('data-phase','result',{timeout:40000});
  await attr(page,'history',1);
  await quiet(page);await snap(page,info,'full-ticket');
  // At K2 a stack of physical dice used to pierce the ticket. Check the
  // projected paper as well as the separately rendered HTML below.
  const coverage=await page.locator('figure:visible canvas').evaluate(canvas=>{
    const pixels=canvas.getContext('2d').getImageData(146,254,188,182).data;
    let lit=0;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>180&&pixels[i+1]>149)lit++;
    return 4*lit/pixels.length;
  });
  expect(coverage).toBeGreaterThan(.80);
  await press(page,'paper');await quiet(page);
  const lines=page.locator('.paper-scroll .paper-line');
  await expect(lines).toHaveCount(29);
  const values=await lines.locator('b').allTextContents();
  let sum=0;
  for(const line of values.slice(1,26)){
    const [tens,ones,n]=line.split(/ [+＝=] /).map(Number);
    expect(n).toEqual(tens+ones||100);
    sum+=n;
  }
  expect(values.slice(-3)).toEqual([String(sum),'-1',String(sum-1)]);
  await snap(page,info,'d100');
  await lines.last().scrollIntoViewIfNeeded();
  await snap(page,info,'d100-total');
  await page.keyboard.press('Escape');
  await page.locator('#menu').tap();
  await page.locator('#clear').tap();
  await phase(page,'setup');await attr(page,'history',1);
  await page.locator('#files').tap();
  await page.getByRole('button',{name:'照單設定'}).tap();
  await page.getByRole('button',{name:'取代設定'}).tap();
  await expect(page.locator('#state')).toHaveText('25D100 -1');
  await attr(page,'history',1);await phase(page,'setup');
});

test('三款共用實擲與重播，從 B 切 C 不改存根，重拉才開下一張',async({page},info)=>{
  await page.setViewportSize({width:1440,height:940});
  await start(page,'?view=all&method=slot');
  await press(page,'mode');await quiet(page);
  await snap(page,info,'three-trays');
  await press(page,'fire');await phase(page,'rolling');
  await page.waitForFunction(()=>Number(document.querySelector('figure:not([hidden]) canvas').dataset.frame)>250);
  await snap(page,info,'physical');
  await phase(page,'result');await quiet(page);
  const frames=await page.locator('figure:visible canvas').evaluateAll(cs=>cs.map(c=>Number(c.dataset.frame)));
  expect(frames).toHaveLength(3);
  expect(new Set(frames).size).toBe(1);
  expect(frames[0]).toBeGreaterThan(250);
  const original=await page.locator('#state').textContent();
  await page.locator('[data-view=b]').tap();
  await page.locator('#play').tap();await phase(page,'rolling');
  await page.locator('[data-view=c]').tap();await phase(page,'result');
  await expect(page.locator('#state')).toHaveText(original);
  await attr(page,'history',1);
  await press(page,'fire');await phase(page,'rolling');await phase(page,'result');
  await attr(page,'serial',2);await attr(page,'history',2);
});
