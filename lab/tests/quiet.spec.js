import {test,expect} from '@playwright/test';

const desk=page=>page.locator('#shop');
const key=(page,id)=>page.locator('figure:visible').first().locator('[data-control='+id+']');
const attr=(page,k,v)=>expect(desk(page)).toHaveAttribute('data-'+k,String(v),{timeout:19000});
const phase=(page,v)=>attr(page,'phase',v);
const quiet=page=>page.waitForTimeout(420);
async function start(page,params=''){
  await page.goto('./machine/quiet/'+params);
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

const tap=(page,selector)=>page.locator(selector).tap();
const byName=(page,name)=>page.getByRole('button',{name,exact:true}).tap();
const done=async page=>{await byName(page,'收回');await expect(page.locator('dialog[open]')).toHaveCount(0);};

test('桌邊、點陣名單、單張明細、跨機存根',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await start(page);
  await snap(page,info,'choice');
  await tap(page,'#files');await quiet(page);await snap(page,info,'empty');await done(page);
  await press(page,'list');
  await quiet(page);await snap(page,info,'edit');
  await page.locator('input').nth(0).fill('臺南擔仔麵🍜');
  await page.locator('input').nth(1).fill('臺南擔仔麵🍜');
  await page.locator('input').nth(1).blur();
  await quiet(page);await snap(page,info,'list');
  await done(page);
  await press(page,'fire');await phase(page,'result');await quiet(page);
  await snap(page,info,'short');
  await press(page,'paper');await quiet(page);
  await expect(page.getByText('照單設定')).toHaveCount(0);
  await snap(page,info,'detail');await done(page);
  await tap(page,'#cross');await attr(page,'station','dice');await quiet(page);
  await snap(page,info,'dice');
  await press(page,'mode');await press(page,'add');await press(page,'down');await quiet(page);
  await snap(page,info,'mixed');
  await tap(page,'#files');await quiet(page);await snap(page,info,'stack');
  await byName(page,'照單設定');await attr(page,'station','choice');
  await attr(page,'history',1);await phase(page,'setup');
  await tap(page,'#menu');await quiet(page);await snap(page,info,'menu');
  await byName(page,'顯示開發工具');
  await tap(page,'[data-light=g3]');await quiet(page);await snap(page,info,'tools');
});

test('六組直向尺寸、無查詢熱區與 44px 觸控',async({page},info)=>{
  await start(page);
  await expect(page.locator('aside')).toBeHidden();
  await expect(page.locator('[data-control=query],[data-control=screen],[data-control=cross],[data-control=files]')).toHaveCount(0);
  for(const station of ['choice','dice']){
    for(const [width,height] of [[320,568],[375,667],[390,664],[390,844],[430,932],[768,1024]]){
      await page.setViewportSize({width,height});await page.waitForTimeout(180);
      const issues=await page.locator('#frame').evaluate(frame=>{
        const errors=[];
        const controls=[...frame.querySelectorAll('button:enabled')].filter(el=>el.clientWidth).map(el=>{
          const {x,y,width,height}=el.getBoundingClientRect();
          const name=el.id||el.dataset.control;
          if(width<44||height<44||x<-.5||y<-.5||x+width>innerWidth+.5||y+height>innerHeight+.5)errors.push([name,x,y,width,height]);
          return {x:x+width/2,y:y+height/2,el,name};
        });
        for(const a of controls){
          for(const b of controls){
            if(a!==b&&Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<44)errors.push([a.name,b.name]);
          }
          for(const dx of [-21,21])for(const dy of [-21,21]){
            const hit=document.elementFromPoint(a.x+dx,a.y+dy);
            if(a.el.dataset.control?!hit.closest('figure'):hit.closest('button')!==a.el)errors.push('blocked '+a.name);
          }
        }
        if(document.documentElement.scrollWidth>innerWidth)errors.push('overflow');
        return errors;
      });
      expect(issues,[station,width,height].join('/')).toEqual([]);
      const box=await desk(page).boundingBox();
      await page.touchscreen.tap(box.x+box.width*.4,box.y+box.height*.22);
      await page.keyboard.press('q');await expect(page.locator('dialog')).toBeHidden();
      await press(page,'mode');await quiet(page);
      await snap(page,info,station+'-'+width+'x'+height);
    }
    await tap(page,'#cross');await attr(page,'station',station==='choice'?'dice':'choice');
  }
  await page.setViewportSize({width:320,height:568});await quiet(page);
  for(let i=0;i<17;i++)await page.keyboard.press('ArrowRight');
  await attr(page,'count',20);
  await drag(page,key(page,'list'),0,36);
  const names=page.locator('input');
  await expect(names).toHaveCount(20);
  const text='第廿個夜市攤位🍜'.repeat(8);
  await names.last().fill(text);
  await names.last().dispatchEvent('keydown',{key:'Enter',isComposing:true});
  await expect(names.last()).toBeFocused();
  await names.last().blur();await quiet(page);await snap(page,info,'long-form');
  await done(page);
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowRight');
  await press(page,'list');await expect(names.last()).toHaveValue(text);await done(page);
  await press(page,'fire');await phase(page,'result');
  await press(page,'paper');await quiet(page);
  const last=page.locator('.sheet .line').last();
  await last.scrollIntoViewIfNeeded();await expect(last).toContainText(text);
  await snap(page,info,'long');
  await page.touchscreen.tap(5,200);await expect(page.locator('dialog')).toBeHidden();
  await attr(page,'history',1);
});

test('七種混擲、紙疊手勢、取消取代、跨機恢復',async({page},info)=>{
  await start(page);
  await press(page,'fire');await phase(page,'result');
  await press(page,'dial');await attr(page,'count',4);
  await tap(page,'#cross');await attr(page,'station','dice');
  await press(page,'mode');
  for(let i=0;i<6;i++){
    await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');
  }
  await page.keyboard.press('[');await quiet(page);await snap(page,info,'seven');
  await expect(page.locator('#state')).toHaveText('1D3 + 1D4 + 1D6 + 1D8 + 1D10 + 1D20 + 1D100 -1');
  await press(page,'fire');await phase(page,'rolling');await phase(page,'result');
  await attr(page,'history',2);await press(page,'paper');await quiet(page);
  await expect(page.locator('.sheet .line')).toHaveCount(11);
  await expect(page.locator('.sheet')).toContainText('D100 01');
  await expect(page.locator('.folio')).toBeHidden();
  await expect(page.locator('.secondary')).toHaveCount(0);
  await snap(page,info,'dice-paper');
  await page.keyboard.press('Escape');await expect(page.locator('dialog')).toBeHidden();
  await drag(page,page.locator('#files'),-40,37);await quiet(page);
  await expect(page.locator('.folio')).toContainText('01 / 02');
  await expect(page.getByRole('button',{name:'較新'})).toBeDisabled();
  await drag(page,page.locator('.sheet'),-120,3);
  await expect(page.locator('.folio')).toContainText('02 / 02');
  await expect(page.getByRole('button',{name:'較舊'})).toBeDisabled();
  await byName(page,'較新');await expect(page.locator('.folio')).toContainText('01 / 02');
  await byName(page,'較舊');await expect(page.locator('.folio')).toContainText('02 / 02');
  await byName(page,'照單設定');await quiet(page);await snap(page,info,'replace');
  await byName(page,'取消');await attr(page,'station','dice');
  await byName(page,'照單設定');await byName(page,'取代設定');
  await attr(page,'station','choice');await phase(page,'setup');await attr(page,'count',3);await attr(page,'history',2);
  await tap(page,'#menu');await byName(page,'重設全部');await byName(page,'取消');await done(page);
  await attr(page,'history',2);
});

test('實擲五十個骰體與長單核對',async({page},info)=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:320,height:568});
  await start(page,'?station=dice');
  for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');
  for(let i=0;i<25;i++)await page.keyboard.press('ArrowUp');
  await expect(page.locator('#notice')).toContainText('50');
  await page.keyboard.press('[');
  await expect(page.locator('#state')).toHaveText('25D100 -1');
  await page.keyboard.press(' ');await phase(page,'rolling');
  await expect(desk(page)).toHaveAttribute('data-phase','result',{timeout:55000});
  await attr(page,'history',1);await press(page,'paper');await quiet(page);
  const lines=page.locator('.sheet .line');
  await expect(lines).toHaveCount(29);
  const values=await lines.allTextContents();
  let sum=0;
  for(const line of values.slice(1,26)){
    const [,tens,ones,n]=line.match(/^D100  \d+ (\d+) \+ (\d+) = (\d+)$/).map(Number);
    expect(n).toEqual(tens+ones||100);sum+=n;
  }
  expect(values.slice(-3)).toEqual(['小計 '+sum,'調整 -1','合計 '+(sum-1)]);
  await lines.last().scrollIntoViewIfNeeded();await snap(page,info,'d100');
  await done(page);
  await tap(page,'#menu');await byName(page,'清除此機');await byName(page,'清除');
  await phase(page,'setup');await attr(page,'history',1);
});

test('七選一拒絕重擲，三種綠字和重播不增加存根',async({page},info)=>{
  await start(page,'?method=dice&tools=1');
  // Boundary fixture only in this browser context. Live throws are exercised separately.
  await page.evaluate(async()=>{
    const {DiceEngine}=await import('/src/dice/engine.js');
    const seq=[8,3];
    DiceEngine.prototype.roll=async()=>{
      if(!seq.length)throw Error('多擲一次');
      return {dice:[{value:seq.shift(),type:'d8'}]};
    };
  });
  for(let n=0;n<4;n++)await page.keyboard.press('ArrowRight');
  await attr(page,'count',7);
  await press(page,'fire');await phase(page,'reject');await phase(page,'result');
  for(const light of ['g1','g2','g3']){
    await tap(page,'[data-light='+light+']');
    await expect(page.locator('body')).toHaveAttribute('data-glow',light);
    await quiet(page);await snap(page,info,light);await attr(page,'serial',1);
  }
  await press(page,'paper');
  await expect(page.locator('.sheet')).toContainText('8　不計');
  await expect(page.locator('.sheet')).toContainText('3　採用');
  await expect(page.locator('.sheet')).toContainText('中選號碼 03');await done(page);
  await tap(page,'#play');await phase(page,'reject');await phase(page,'result');await attr(page,'history',1);
  await tap(page,'#hide');await expect(page.locator('aside')).toBeHidden();
  await tap(page,'#mute');await expect(page.locator('#mute')).toHaveAttribute('aria-pressed','true');
});

test('同一票夾裝滿二十張，首尾不循環，關閉後可重設',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await start(page);
  // Supply completed snapshots, not a result to the live machine. The two
  // real physical runs above exercise the shared desk's normal filing path.
  await page.evaluate(async()=>{
    const {Ledger,documentFor}=await import('/lab/machine/desk/ledger.js');
    const {createReader}=await import('/lab/machine/quiet/edition.js');
    const ledger=new Ledger();
    for(let i=1;i<=23;i++){
      const setup=ledger.setup(i%2?'choice':'dice');
      const result=i%2?{plan:ledger.plan,mappedIndex:1,rawRolls:[1]}:
        {dice:[{type:'d6',value:4}],subtotal:4,total:4};
      ledger.file(ledger.prepare(setup,result));
    }
    const testReader=createReader({noise(){},onClose(){}});
    testReader.read(ledger.history.map(documentFor),{origin:'stack',changed:()=>false,restore(){}});
  });
  const paper=page.locator('dialog[open]');
  await expect(paper).toContainText('NO.0023');
  await page.keyboard.press('ArrowLeft');
  await expect(paper).toContainText('01 / 20');
  for(let i=0;i<20;i++)await page.keyboard.press('ArrowRight');
  await expect(paper).toContainText('20 / 20');
  await expect(paper).toContainText('NO.0004');
  await done(page);
  await press(page,'dial');await attr(page,'count',4);
  await tap(page,'#menu');await byName(page,'重設全部');
  await Promise.all([page.waitForEvent('load'),byName(page,'全部清除')]);
  await attr(page,'count',3);await attr(page,'history',0);
});

test('直接打開本機 HTML 時提供正確的伺服器入口',async({page})=>{
  const local=new URL('../machine/quiet/index.html?station=dice',import.meta.url);
  await page.goto(local.href);
  await expect(page.getByRole('link',{name:'開啟本機試玩'})).toHaveAttribute('href','http://127.0.0.1:5183/lab/machine/quiet/?station=dice');
  await expect(page.locator('#loading')).toContainText('雙機試玩.command');
});
