// With npm run cover listening, export only the locked drawing surfaces.
// No physics or scene state in the resulting browser assets.
import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:5183/src/render/dice-preview.js');
  const {geometry,png}=await page.evaluate(async()=>{
    const {GeometryRegistry}=await import('/src/dice/geometry-registry.js');
    const {FaceMarkingFactory}=await import('/src/render/face-markings.js');
    const registry=new GeometryRegistry(),factory=new FaceMarkingFactory();
    const atlas=document.createElement('canvas');
    const size=384;
    atlas.width=size*4;atlas.height=size*2;
    const ctx=atlas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    const geometry={};
    const round=v=>+v.toFixed(6);
    for(const [i,name] of ['d3','d4','d6','d8','d10','d20','tens','ones'].entries()){
      const role=i<6?null:name;
      const entry=registry.getPhysicalEntry(role?'d100':name);
      const {geometry:g,material}=factory.getMesh({entry,componentRole:role});
      const body=entry.visualGeometry;
      const x=i%4,y=Math.floor(i/4);
      ctx.drawImage(material.map.image,x*size,y*size,size,size);
      const vertices=mesh=>Array.from((mesh.index?mesh.toNonIndexed():mesh).attributes.position.array,round);
      geometry[name]={body:vertices(body),mark:vertices(g),
        uv:Array.from(g.attributes.uv.array,(v,j)=>round(j%2?(1-y+v)/2:(x+v)/4))};
    }
    factory.dispose();
    return {geometry,png:atlas.toDataURL().split(',')[1]};
  });
  const asset=ext=>new URL('../../lab/machine/cover/polyhedra.'+ext,import.meta.url);
  await writeFile(asset('json'),JSON.stringify(geometry)+'\n');
  await writeFile(asset('png'),Buffer.from(png,'base64'));
}finally{await browser.close();}
