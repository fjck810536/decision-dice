import {art} from '../print.js';
import {sheet} from './lettering.js';

const tints={
  ivory:['#c9c9a9','#fff8d5'],
  leaf:['#8bd176','#ccff91'],
  jade:['#88edaa','#bbffcd'],
  tube:['#60ff7b','#afffa8']
};
const cache=new Map();
function glyph(text,key,on){
  function stamp(color){
    const tag=art(38,16);
    tag.print(text,19,0,color,'terminal',1,3,true);
    return tag.canvas;
  }
  const tag=stamp(tints[key][+on]);
  if(key==='ivory')return tag;
  // Two output pixels to a source dot. The glow sits behind the ink and
  // the projected sides keep the inside of each counter transparent.
  const ctx=sheet(92,48);
  if(key==='jade'){
    ctx.shadowColor='#40c772b8';ctx.shadowBlur=6;
    ctx.drawImage(stamp('#104a36'),6,11,76,32);
    ctx.shadowBlur=0;
    ctx.drawImage(stamp('#227847'),7,9,76,32);
  }
  if(key==='tube'){
    ctx.shadowColor='#0af148';ctx.shadowBlur=9;
    ctx.drawImage(tag,8,8,76,32);
    ctx.shadowBlur=4;
  }
  ctx.drawImage(tag,8,8,76,32);
  return ctx.canvas;
}
export function entrance(ctx,key,i,on,x,y){
  const id=[key,i,on].join();
  if(!cache.has(id))cache.set(id,glyph(i?'選擇':'擲骰',key,on));
  const image=cache.get(id);
  const [w,h]=key==='ivory'?[58,24]:[image.width,image.height];
  ctx.drawImage(image,Math.round(x)-w/2,Math.round(y-h/2-on*2),w,h);
}
