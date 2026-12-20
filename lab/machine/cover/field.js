import {sheet,bitmap,beat} from './lettering.js';
import {reel} from './reel.js';
import {p} from './tune.js';

const dice=await bitmap(new URL('../home/strip.png',import.meta.url));
const ribbons=[
  ['top',32,39,-.02,22000,1],
  ['back',147,125,-.13,31000,-1],['back',246,125,-.13,37000,1],['back',345,125,-.13,28000,-1],
  ['front',415,74,.13,19000,1],['front',480,74,.13,23000,-1]
];
function tile(index){
  const ctx=sheet(82*7,58);
  for(let i=0;i<7;i++){
    ctx.drawImage(dice,(i*3+index)%7*82,0,82,58,i*82,0,82,58);
  }
  return ctx.canvas;
}
const tiles=ribbons.map((_,i)=>tile(i));
// Translate whole periods using elapsed milliseconds, never 18 fps scene ticks.
function arcade(ctx,time){
  ribbons.forEach(([id,y,size,angle,period,dir],i)=>{
    if(!p[id+'On'])return;
    const h=size*p[id+'Size']/100,w=574*h/58;
    const offset=(i*.23+time/period*p[id+'Speed']/100*dir*(p[id+'Reverse']?-1:1))%1;
    ctx.save();ctx.translate(240,y);ctx.rotate(angle);
    ctx.globalAlpha*=p[id+'Alpha']/100;
    ctx.imageSmoothingEnabled=true;
    ctx.scale(w/574,h/58);
    ctx.translate(574*offset,-29);
    for(let k=-4;k<=4;k++)ctx.drawImage(tiles[i],574*k,0);
    ctx.restore();
  });
}
// A repeating punch-feed. The same diagonal cut passes from a blank slip
// to a pair of facets and back, with a mechanical dwell between advances.
function die(){
  const ctx=sheet(144,107);
  const path=(d,color)=>{ctx.fillStyle=color;ctx.fill(new Path2D(d));};
  path('M0 21 L37 0 H75 L116 29 L96 74 L51 104 L0 78Z','#111718');
  path('M0 21 L37 0 L51 46 Z M51 46 L116 29 L96 74Z','#1e2927');
  path('M0 21 L51 46 V104 L0 78Z','#161c1c');
  path('M51 46 L75 0 L116 29Z','#151e1d');
  path('M110 105 L141 35 V105 Z','#2a1815');
  for(let k=0;k<3;k++)ctx.clearRect(132,74+k*10,5,5);
  return ctx.canvas;
}
const slug=die();
function feed(ctx,ms){
  ctx.save();
  ctx.globalAlpha*=beat(ms,280,610)*.45;
  const t=Math.max(0,ms-280)/1060;
  for(let i=0;i<4;i++){
    const pos=Math.max(0,t-i*.065);
    const phase=Math.floor(pos)+1-(1-beat(pos%1,0,.37))**3;
    const step= Math.round(phase%2*72)*(i%2?-1:1);
    for(let k=-2;k<=4;k++)ctx.drawImage(slug,k*144+step-32+i%2*72,51+i*113);
  }
  ctx.restore();
}
export function field(ctx,id,ms,top,paint,assortment){
  if(id==='b'||p.black)return;
  if(id!=='a'&&id!=='c')return reel(ctx,ms,top,id,paint,p.density,assortment);
  ctx.save();
  ctx.scale(1,Math.min(1,(top-4)/554));
  if(id==='a')arcade(ctx,ms);else feed(ctx,ms);
  ctx.restore();
}
