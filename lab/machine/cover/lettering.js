import {palettes} from './study.js';
import {title} from '../print.js';

export function sheet(width=480,height=720){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  return ctx;
}
export async function bitmap(url){
  const img=new Image();
  img.src=url;
  await img.decode();
  return img;
}
const [atlas,casting]=await Promise.all([
  bitmap(new URL('./signs.png',import.meta.url)),bitmap(new URL('./mix.png',import.meta.url))
]);
const hybrid=id=>id.startsWith('d');
const {round}=Math;
const masks=new Map(),plates=new Map();
// Column, height on a load-bearing stroke. Notches are cut before extrusion.
const stem=[[7,6],[6,30],[7,13],[10,26],[7,16],[4,27],[7,30],[11,17],[6,19],[17,5],[10,24]];
function incise(ctx,index,cut){
  const [x,y]=stem[index];
  ctx.save();
  ctx.translate(x+2,y+2);
  ctx.globalCompositeOperation='destination-out';
  if(cut===1){
    ctx.fill(new Path2D('M-4 0 L0 -4 L3 -2 L3 1 L0 4 Z'));
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#000';
    ctx.fill(new Path2D('M-2 0 L0 -2.7 L1.8 -1.5 L0 -.6 Z M-1.6 1 L-.4 .4 L-.4 2.1 Z M.5 .3 L2 -1 L2 1 L.5 2.4 Z'));
  }else if(cut===2){
    ctx.lineWidth=1.3;
    ctx.stroke(new Path2D('M-4 -4 L0 .5 L4 -4 M0 .5 V7'));
  }else if(cut===3){
    for(let i=-1;i<=1;i++)ctx.fillRect(-2.9,3*i-1,2,1.6);
    ctx.fill(new Path2D('M-3 4 L1 4 L.5 3 L4 3 L4 4 L2 4 L2.5 5 L-3 5 Z'));
  }
  ctx.restore();
}
function glyph(face,c,cut,width,height){
  const key=[face,c,cut,width,height].join();
  if(masks.has(key))return masks.get(key);
  const i=title.indexOf(c),row=hybrid(face)?+face[1]-1:'abc'.indexOf(face);
  const ctx=sheet(width,height);
  ctx.scale(width/52,height/52);
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(hybrid(face)?casting:atlas,i*208,row*208,208,208,0,0,52,52);
  if((face==='c'||hybrid(face))&&cut)incise(ctx,i,cut);
  const data=ctx.getImageData(0,0,width,height),pixels=data.data;
  for(let j=3;j<pixels.length;j+=4){
    const wear=(face==='a'||face==='b'||face==='d1')&&(j*79+i*193)%659<3;
    pixels[j]=!wear&&pixels[j]>=(face==='b'?84:108)?255:0;
  }
  ctx.putImageData(data,0,0);
  masks.set(key,ctx.canvas);
  return ctx.canvas;
}

function ink(source,color){
  const ctx=sheet(source.width,source.height);
  ctx.drawImage(source,0,0);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle=color;ctx.fillRect(0,0,source.width,source.height);
  return ctx.canvas;
}
// Keep all three editions in the original A bounding boxes. Draw the
// shadow first so the next line of type occludes the previous one's wall.
function cast(mask,id,paint,depth){
  const colors=palettes[paint];
  const wall=sheet(480,460),face=sheet(480,460);
  const [foot,side,rim,edge,light,paper]=['foot','wall','rim','edge','light','paper'].map(k=>ink(mask,colors[k]));
  const dx={d1:-.88,d2:-.50,d3:-.2}[id];
  const perspective={d1:0,d2:.003,d3:.006}[id];
  for(let i=depth;i>=1;i--){
    const k=i*perspective;
    const x=round(dx*i+240*k),y=round(i+120*k);
    const layer=i>=depth-1?foot:i===1?edge:i===2?rim:side;
    wall.drawImage(layer,x,y,round(480*(1-k)),round(460*(1-k)));
  }
  wall.drawImage(light,0,-1);
  if(id==='d3')wall.drawImage(rim,1,0);
  face.drawImage(paper,0,0);
  if(id!=='d1'){
    // A single shallow bevel follows the negative space of every counter.
    face.globalCompositeOperation='source-atop';
    face.drawImage(edge,0,0);
    face.drawImage(paper,-1,-1);
  }
  return {wall:wall.canvas,face:face.canvas};
}

// Working area 480 x 460. Ramp the stroke rows towards a common vanishing
// point. Each successive depth slice is narrower than the face above it.
function block(face,text,x,y,w,h,spacing,depth,cut,red=false,paint){
  const mask=sheet(480,460);
  for(const c of text){
    const g=glyph(face,c,cut,w,h);
    for(let j=0;j<h;j++){
      const t=(y+j)/460;
      const factor=face==='c'?1.07-.14*t:1;
      const shear=face==='a'||hybrid(face)?(0.5-t)*44:face==='b'?(j/h-.5)*-2:0;
      mask.drawImage(g,0,j,w,1,round(240+(x-240)*factor+shear),y+j,round(w*factor),1);
    }
    x+=w+spacing;
  }
  if(hybrid(face))return cast(mask.canvas,face,paint,depth);
  const wall=sheet(480,460);
  const colors=red?['#391614','#77251e','#b43825','#ff6c47']:['#131819','#34413e','#78877c','#fff4d6'];
  if(face==='c'){
    const tones=colors.map(color=>ink(mask.canvas,color));
    for(let i=depth;i>0;i--){
      const scale=1-i*.0062;
      const dx=round(240*(1-scale)),dy=round(460*(1-scale)+i*.56);
      const shade=i>depth*.76?0:i===1?2:1;
      wall.drawImage(tones[shade],dx,dy,round(480*scale),round(460*scale));
    }
    wall.drawImage(tones[3],0,-1);
  }else if(face==='a'){
    wall.drawImage(ink(mask.canvas,'#140908'),-6,8);
    wall.drawImage(ink(mask.canvas,'#841e11'),-3,4);
  }
  const color=red?'#db482c':{a:'#f5e8bf',b:'#d9cdb0',c:'#e6e2ca'}[face];
  return {wall:wall.canvas,face:ink(mask.canvas,color)};
}

function lettering(face,cut,paint){
  if(face==='a'||hybrid(face)){
    const depth={a:0,d1:6,d2:10,d3:14}[face];
    return [
      ['擲骰',42,42,161,143,-4],['與',360,83,92,98,0],
      ['選擇障礙',34,183,109,110,-3],['輔助裝置',56,294,99,96,-2]
    ].map((row,i)=>block(face,...row,round(depth*[1,.66,.85,.72][i]),cut,false,paint));
  }
  if(face==='b'){
    const result=[];
    for(const [text,x,y,w,h] of [['擲骰與',300,28,83,125],['選擇障礙',204,45,74,96],['輔助裝置',106,64,63,85]]){
      for(const [i,c] of [...text].entries()){
        const small=c==='與';
        result.push(block(face,c,x+(small?10:i%2),y+i*h,small?53:w,small?75:h-2,0,0,0));
      }
    }
    return result;
  }
  return [
    block(face,'擲骰',53,38,147,135,-2,13,cut),
    block(face,'與',358,79,69,77,0,8,cut,true),
    block(face,'選擇',127,189,151,138,-2,14,cut),
    block(face,'障礙輔助裝置',39,367,65,63,3,5,0)
  ];
}
export const beat=(ms,start,end)=>Math.max(0,Math.min(1,(ms-start)/(end-start)));
export function sign(ctx,face,cut,ms,silhouette,paint){
  const id=hybrid(face)?face+paint+cut:face==='c'?face+cut:face;
  if(!plates.has(id)){
    if(plates.size>=6)plates.delete(plates.keys().next().value);
    const blocks=lettering(face,cut,paint);
    // A hybrid is one moving sign. Collapse its four casts once so the
    // comparison view needs only one blit per title on each tick.
    if(hybrid(face)){
      const plain=sheet(480,460),solid=sheet(480,460);
      for(const layer of blocks){
        plain.drawImage(layer.face,0,0);
        solid.drawImage(layer.wall,0,0);
        solid.drawImage(layer.face,0,0);
      }
      plates.set(id,{plain:plain.canvas,solid:solid.canvas});
    }else plates.set(id,blocks);
  }
  const layers=plates.get(id);
  const bob=face==='a'||hybrid(face)?round(3*Math.sin(Math.floor(ms/125)*Math.PI/9)):0;
  if(hybrid(face)){
    ctx.drawImage(silhouette?layers.plain:layers.solid,0,bob);
    return;
  }
  const beats=[[600,818],[705,880],[784,980],[980,1300]];
  layers.forEach(({wall,face:front},i)=>{
    const progress=face==='c'?beat(ms,...beats[i]):1;
    if(!progress)return;
    const t=(1-progress)**3;
    const x=round((i===0?-42:i===2?42:0)*t);
    const y=bob+round((i===3?30:-17)*t);
    ctx.save();
    ctx.globalAlpha*=Math.min(1,progress*3);
    if(!silhouette){
      ctx.save();ctx.globalAlpha*=progress;
      ctx.drawImage(wall,x,y);
      ctx.restore();
    }
    ctx.drawImage(front,x,y);
    ctx.restore();
  });
}
export function inspect(ctx,face,c,cut,zoom){
  const g=glyph(face,c,cut,104,104);
  const size=104*zoom;
  ctx.drawImage(ink(g,'#ede6cb'),240-size/2,360-size/2,size,size);
}
