import {test,expect} from '@playwright/test';

const desk=page=>page.locator('#shop');
const key=(page,id)=>page.locator('figure:visible').first().locator('[data-control='+id+']');
const attr=(page,k,v)=>expect(desk(page)).toHaveAttribute('data-'+k,String(v),{timeout:19000});
const phase=(page,v)=>attr(page,'phase',v);
const quiet=page=>page.waitForTimeout(420);
async function start(page,params=''){
  await page.goto('./machine/relief/'+params);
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

test('雙機暖光、空夾、存根與切光比較',async({page},info)=>{
  const errors=[];
  page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error(msg.text().slice(0,620));}});
  await page.setViewportSize({width:390,height:844});
  await start(page);
  await snap(page,info,'choice');
  await press(page,'fire');await phase(page,'result');await quiet(page);
  await snap(page,info,'printed');
  await tap(page,'#cross');
  await page.waitForTimeout(172);await snap(page,info,'pan');
  await attr(page,'station','dice');await quiet(page);await snap(page,info,'dice');
  await tap(page,'#files');await quiet(page);await snap(page,info,'stack');await done(page);
  await tap(page,'#menu');await byName(page,'顯示開發工具');await quiet(page);
  await tap(page,'[data-pane=slit]');
  for(const id of ['l1','l2','l3']){
    await tap(page,'[data-slit='+id+']');await quiet(page);await snap(page,info,id);
  }
  await tap(page,'#cross');await attr(page,'station','choice');await phase(page,'result');
  await attr(page,'history',1);await attr(page,'serial',1);
  await tap(page,'#hide');await quiet(page);await snap(page,info,'cold');
  await press(page,'paper');await expect(page.locator('.sheet')).toContainText('NO.0001');await done(page);
  await press(page,'list');await quiet(page);await snap(page,info,'list');await done(page);
  await drag(page,page.locator('#files'),48,26);await quiet(page);
  await expect(page.locator('.folio')).toContainText('01 / 01');await done(page);
  expect(errors).toEqual([]);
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

      if([320,390,768].includes(width))await snap(page,info,station+'-'+width+'x'+height);
    }
    await tap(page,'#cross');await attr(page,'station',station==='choice'?'dice':'choice');
  }
});

test('字體外框與側面在橫移期間完整入鏡',async({page})=>{
  await start(page);
  const errors=await page.evaluate(async()=>{
    const T=await import('https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js');
    const {position}=await import('/lab/machine/refine/scene.js');
    const {titles}=await import('/lab/machine/relief/titles.js');
    const camera=new T.PerspectiveCamera(30,2/3,.2,100);
    position(camera,'k2',0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const table=new T.Group(),look={depth:160,power:100,focus:{files:0,cross:0},press:0,slit:'l2',crossMotion:'h2',filesMotion:'h2'};
    const pose=titles(table,look);
    const vector=new T.Vector3(),errors=[];
    for(const [crossAngle,filesAngle] of [[35,90],[90,35],[80,80],[55,65],[70,75],[90,90]])
    for(let i=0;i<=20;i++)for(const [wave,press] of [[-.126,0],[.126,0],[.126,1],[-.126,1]]){
      Object.assign(look,{crossAngle,filesAngle});
      const t=i/20;table.position.x=-18*t;look.wave=wave;look.press=press;
      pose({position:t});table.updateMatrixWorld();
      const visible=[];
      for(const title of table.children){
        if(!title.visible)continue;
        const clip=title===table.children[2];
        const up=vector.set(0,0,1).applyQuaternion(title.quaternion).y;
        const angle=T.MathUtils.radToDeg(Math.acos(up));
        if(Math.abs(angle-(clip?filesAngle:crossAngle))>1e-4)errors.push(['angle',angle]);
        const body=title.children[0],pos=body.geometry.attributes.position;
        let l=480,r=0,u=720,d=0;
        for(let j=0;j<pos.count;j++){
          vector.fromBufferAttribute(pos,j).applyMatrix4(body.matrixWorld).project(camera);
          const x=(vector.x+1)*240,y=(1-vector.y)*360;
          l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);d=Math.max(y,d);
        }
        if(l<0||r>480||u<0||d>720)errors.push(['crop',angle,i,l,r,u,d]);
        if(t===0||t===1){
          const min=t===0?(clip?420:264):0,max=t===1?(clip?60:216):480;
          if(l<min||r>max||u<(clip?67:0)||d>(clip?269:67))errors.push(['miss',angle,i,l,r,u,d]);
        }
        visible.push({l,r,u,d});
      }
      if(visible.length===2&&visible[0].d>=visible[1].u)errors.push(['overlap',i,visible]);
    }
    return errors.slice(0,10);
  });
  expect(errors).toEqual([]);
});

test('待機、漂浮、感應、減少動態與厚度調校',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await start(page,'?tools=1');
  await expect(page.locator('.cross button[aria-pressed=true]')).toHaveText('H3');
  await expect(page.locator('.files button[aria-pressed=true]')).toHaveText('H2');
  await snap(page,info,'angles');
  const pixels=()=>page.locator('figure:visible canvas').evaluate(canvas=>{
    const values=canvas.getContext('2d').getImageData(0,0,230,64).data;
    return values.reduce((sum,n)=>Math.imul(sum,31)+n|0,0);
  });
  const base=await pixels();
  await quiet(page);expect(await pixels()).toBe(base);
  await tap(page,'.cross [value=h2]');await quiet(page);
  await expect.poll(pixels).not.toBe(base);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(pixels).toBe(base);
  await quiet(page);expect(await pixels()).toBe(base);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await tap(page,'.cross [value=h3]');await quiet(page);
  await page.locator('#cross').hover();await quiet(page);
  expect(await pixels()).not.toBe(base);
  await page.mouse.down();await quiet(page);await snap(page,info,'press');
  await page.mouse.move(200,470);await page.mouse.up();await quiet(page);
  await attr(page,'station','choice');
  await tap(page,'[data-pane=slit]');
  await page.locator('#depth').press('Home');await quiet(page);
  await snap(page,info,'flat');expect(await pixels()).not.toBe(base);
  await page.locator('#depth').press('End');
  await page.locator('#power').press('End');await quiet(page);
  await snap(page,info,'deep');
  await tap(page,'#resetLook');await quiet(page);
  await expect.poll(pixels).toBe(base);
  await attr(page,'history',0);
});

test('兩組字各自改變角度與動態，重新載入調校網址',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await start(page,'?tools=1&slit=l3&power=115');
  const cross=page.locator('#crossAngle'),files=page.locator('#filesAngle');
  const sample=()=>page.locator('figure:visible canvas').evaluate(canvas=>{
    const ctx=canvas.getContext('2d');
    const hash=(x,y,w,h)=>ctx.getImageData(x,y,w,h).data.reduce((sum,n)=>Math.imul(sum,31)+n|0,0);
    return {cross:hash(0,0,220,64),files:hash(0,67,52,58)};
  });
  const a=await sample();
  await expect.poll(async()=>(await sample()).files).not.toBe(a.files);
  expect((await sample()).cross).toBe(a.cross);
  await snap(page,info,'current');
  await page.emulateMedia({reducedMotion:'reduce'});await quiet(page);
  const b=await sample();
  await quiet(page);expect(await sample()).toEqual(b);
  await cross.press('End');await quiet(page);
  const c=await sample();
  expect(c.cross).not.toEqual(b.cross);expect(c.files).toEqual(b.files);
  await files.press('End');await quiet(page);
  const d=await sample();
  expect(d.cross).toEqual(c.cross);expect(d.files).not.toEqual(c.files);
  await snap(page,info,'upright');
  await tap(page,'#cross');await attr(page,'station','dice');await quiet(page);
  await snap(page,info,'upright-dice');
  await cross.press('Home');await files.press('Home');await quiet(page);await snap(page,info,'low');
  await files.press('ArrowRight');await tap(page,'.files [value=h1]');
  await page.reload();await expect(page.locator('#loading')).toBeHidden();
  await expect(cross).toHaveValue('35');await expect(files).toHaveValue('36');
  await expect(page.locator('.cross button[aria-pressed=true]')).toHaveText('H3');
  await expect(page.locator('.files button[aria-pressed=true]')).toHaveText('H1');
  await expect(page.locator('#power')).toHaveValue('115');
  await tap(page,'#resetLook');
  await expect(page.locator('.files button[aria-pressed=true]')).toHaveText('H2');
  await expect(page).toHaveURL(/relief\/\?tools=1$/);
  await page.setViewportSize({width:1280,height:840});await quiet(page);
  await snap(page,info,'wide');
});

test('最窄直向可原地調校並重播，不改原存根',async({page},info)=>{
  await page.setViewportSize({width:320,height:568});
  await start(page,'?tools=1&motion=h3&slit=l3');
  await expect(page.locator('.files button[aria-pressed=true]')).toHaveText('H3');
  await press(page,'fire');await phase(page,'result');
  await page.locator('#crossAngle').press('End');
  await tap(page,'[data-pane=files]');
  await page.locator('#filesAngle').press('Home');
  await tap(page,'.files [value=h2]');
  await quiet(page);await snap(page,info,'tiny');
  await tap(page,'#tune');
  await page.locator('#depth').press('ArrowRight');
  await page.locator('#power').press('ArrowLeft');
  await quiet(page);await snap(page,info,'compact');
  expect(await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])).toEqual([320,568]);
  await tap(page,'[data-pane=slit]');await tap(page,'[data-slit=l1]');
  await tap(page,'#play');await phase(page,'rolling');await phase(page,'result');
  await attr(page,'history',1);await attr(page,'serial',1);
  await tap(page,'#files');await expect(page.locator('.sheet')).toContainText('NO.0001');await done(page);
  await tap(page,'#hide');await expect(page.locator('aside')).toBeHidden();
});
