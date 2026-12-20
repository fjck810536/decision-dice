// Run with npm run home listening on 5183. Reuse the product preview art
// offline so the opening shot needs no second renderer or physics module.
import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:5183/src/render/dice-preview.js');
  const png=await page.evaluate(async()=>{
    const {hydrateDicePreviews}=await import('/src/render/dice-preview.js');
    const slots=['d3','d4','d6','d8','d10','d20','d100'].map((type,i)=>{
      const slot=document.createElement('span');
      slot.dataset.diePreview=type;
      slot.dataset.previewVariant=i%3;
      document.body.append(slot);
      return slot;
    });
    await hydrateDicePreviews(document.body);
    const out=document.createElement('canvas');
    out.width=7*82;out.height=58;
    const ctx=out.getContext('2d');
    for(const [i,slot] of slots.entries()){
      const img=slot.firstChild;
      await img.decode();
      ctx.drawImage(img,82*i+(82-img.naturalWidth)/2,0);
    }
    return out.toDataURL().split(',')[1];
  });
  await writeFile(new URL('../lab/machine/home/strip.png',import.meta.url),Buffer.from(png,'base64'));
  // Capture only the D6 visual parameters for the idle rack. The renderer
  // will use the same marking factory and the same mesh as the working die.
  const visual=await page.evaluate(async()=>{
    const {GeometryRegistry}=await import('/src/dice/geometry-registry.js');
    const {key,radius,faces,visualGeometry}=new GeometryRegistry().getPhysicalEntry('d6');
    if(visualGeometry.type!=='BoxGeometry')throw Error('Check D6 geometry before exporting');
    return {key,radius,faces,side:visualGeometry.parameters.width};
  });
  await writeFile(new URL('../lab/machine/home/idle.json',import.meta.url),JSON.stringify(visual,null,2)+'\n');
}finally{
  await browser.close();
}
