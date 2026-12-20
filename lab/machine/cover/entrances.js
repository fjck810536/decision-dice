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

// Keep the 16-dot skeleton hard even at 36 and 40 px. The two glyphs are
// fitted individually so rounding can never alter the inter-character gap.
export function phosphor(ctx,p,i,x,y,level,down,focus){
  const {entry,size,hue,rest,hot,halo}=p;
  const thick=entry==='g6',lime=entry==='g5';
  const depth=lime?p.depth:thick?4:0;
  const gap=lime?8:thick?5:6;
  const w=size*2+gap;
  const height=down?2:-Math.round(level*Math.max(1,depth));
  const value=(rest+(hot-rest)*level)/100;
  const lum=level*(lime ? .52 : .72)+(down ? .13 : 0);
  const saturation=lime ? .36+.48*level : thick ? .72 : .65;
  const H=(hue/60)%6;
  const pure=[5,3,1].map(n=>{
    const k=(H+n)%6;
    const c=1-saturation*Math.max(0,Math.min(k,4-k,1));
    return Math.round(255*Math.min(1,value*(c+(1-c)*lum)));
  });
  const face='rgb('+pure.join(',')+')';
  const pad=18;
  const key=[entry,size,hue,rest,hot,halo,depth,i,Math.round(level*32),down].join('/');
  if(!cache.has(key)){
    const out=sheet(w+pad*2,size+pad*2);
    const word=i?'選擇':'擲骰';
    function stroke(color,dx,dy){
      for(let j=0;j<2;j++){
        const a=art(16,16);
        a.print(word[j],0,0,color,'terminal');
        out.drawImage(a.canvas,pad+j*(size+gap)+dx,pad+dy,size,size);
      }
    }
    if(halo>0){
      out.shadowBlur=halo*(.4+level*.75);
      out.shadowColor='hsla('+hue+',96%,65%,'+(.27+.68*level)+')';
      stroke(face,0,0);
      out.shadowBlur=0;
    }
    if(depth){
      for(let d=depth;d>0;d--){
        const wall=lime?'hsl('+hue+',35%,'+Math.round(11+12*(1-d/depth)+level*6)+'%)':d>2?'#092c1d':'#206343';
        stroke(wall,-Math.round(d*.5),d);
      }
    }
    // A single extra column at casting weight. The open counters in 擲
    // have only two columns of daylight at the original 32px size.
    if(lime&&depth>=3&&size>=32)stroke(face,1,0);
    stroke(face,0,0);
    if(cache.size>290)cache.clear();
    cache.set(key,out.canvas);
  }
  ctx.save();
  ctx.translate(Math.round(x-w/2),Math.round(y-size/2+height));
  ctx.drawImage(cache.get(key),-pad,-pad);
  if(focus){
    ctx.fillStyle=face;
    for(const a of [-1,1])for(const b of [-1,1]){
      const x=a<0?-7:w+7,y=b<0?-6:size+7;
      ctx.fillRect(x,y,-a*8,-b*2);ctx.fillRect(x,y,-a*2,-b*8);
    }
  }
  ctx.restore();
}
