// Convex D6 solids behind the lettering. Use the same face normals as the
// resting D6, without loading physics or allocating another WebGL context.
import {Euler,Quaternion,Vector3} from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import visual from '../home/idle.json';
import {beat,sheet} from './lettering.js';
import {palettes} from './study.js';

const V=(...a)=>new Vector3(...a);
const axes=[V(1,0,0),V(0,1,0),V(0,0,1)];
const signs=[-1,1],edge=.91;
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
const facets=[];
const points=(n,u,v)=>corners.map(([x,y])=>n.clone().addScaledVector(u,x*edge).addScaledVector(v,y*edge));
function pits(n,u,v,count){
  const offsets=[];
  if(count%2)offsets.push([0,0]);
  if(count>=2)offsets.push([-1,1],[1,-1]);
  if(count>=4)offsets.push([1,1],[-1,-1]);
  if(count===6)offsets.push([-1,0],[1,0]);
  return offsets.map(([x,y])=>{
    const center=n.clone().addScaledVector(u,x*.5).addScaledVector(v,y*.5);
    return Array.from({length:10},(_,i)=>{
      const r=count===1 ? .32 : .167,a=Math.PI*i/5;
      return center.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a));
    });
  });
}
for(const {value,normal} of visual.faces){
  const n=V(...normal),u=normal[0]?axes[2]:axes[0],v=n.clone().cross(u);
  facets.push({n,poly:points(n,u,v),pips:pits(n,u,v,value),value});
}
// Twelve real bevels and the eight triangular corners catch the light in
// sequence. Each face is a supporting plane, so back-face culling is enough.
for(let k=0;k<3;k++)for(const x of signs)for(const y of signs){
  const a=axes[k].clone().multiplyScalar(x),b=axes[(k+1)%3].clone().multiplyScalar(y);
  const c=axes[(k+2)%3];
  const poly=corners.map(([side,end])=>a.clone().multiplyScalar(side<0?1:edge)
    .addScaledVector(b,side<0?edge:1).addScaledVector(c,end*edge));
  facets.push({n:a.add(b).normalize(),poly});
}
for(const x of signs)for(const y of signs)for(const z of signs){
  const n=V(x,y,z);
  const poly=axes.map(a=>n.clone().multiplyScalar(edge).addScaledVector(a,(1-edge)*n.dot(a)));
  facets.push({n:n.normalize(),poly});
}

const lamp=V(-.44,.81,.4).normalize();
const jewel=V(-.27,.47,.84).normalize();
const q=new Quaternion(),axis=V(0,1,0),tumble=new Quaternion();
const temp=V(),normal=V(),angle=new Euler();
function die(ctx,x,y,r,phase,seed,color){
  q.setFromEuler(angle.set(.51+.23*Math.sin(seed),.59+seed*1.7,.11*Math.cos(seed),'ZXY'));
  axis.set(.32*Math.sin(seed),1,.31*Math.cos(seed)).normalize();
  tumble.setFromAxisAngle(axis,phase*Math.PI/2);
  q.premultiply(tumble);
  function plane(vertices,fill,seam=false){
    ctx.beginPath();
    for(const v of vertices){
      temp.copy(v).applyQuaternion(q);
      // Short perspective camera at nine half-edges from the centre.
      const s=r*9/(9-temp.z);
      ctx.lineTo(Math.round(x+s*temp.x),Math.round(y-s*temp.y));
    }
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(seam){ctx.strokeStyle=fill;ctx.lineWidth=.7;ctx.stroke();}
  }
  for(const {n,poly,pips,value} of facets){
    normal.copy(n).applyQuaternion(q);
    if(normal.z*9<=poly[0].dot(n))continue;
    const diffuse=Math.max(0,normal.dot(lamp));
    const shine=Math.max(0,normal.dot(jewel))**16;
    const luminance=Math.round(3+diffuse*13+normal.z*3+shine*4+(pips?0:4));
    const rgb=color.map(c=>Math.round(c*luminance*3.2));
    plane(poly,'rgb('+rgb.join(',')+')',true);
    if(pips)for(const pit of pips)plane(pit,value===1?'#160b08':'#030707');
  }
}

// Preserve C's 1060 ms escapement, 65 ms delay per row and 72 px stroke.
// Each die keeps its own orientation as its column crosses the screen edge.
const cache=new Map();
let drawPolyhedra;
export async function prepareDice(gl){
  const module=await import('./polyhedra.js');
  module.useStudio(gl);
  await module.loaded;
  drawPolyhedra=module.polyhedra;
  cache.clear();
}
export function reel(ctx,ms,top,style,paint,density,assortment='six'){
  const fixed=style==='still';
  const time=fixed?1600:ms;
  const enter=beat(time,280,610);
  if(!enter||!density)return;
  const space=Math.min(115,(top-18)/4);
  const phases=Array.from({length:4},(_,i)=>{
    const pos=Math.max(0,(time-280)/1060-i*.065);
    const t=beat(pos%1,0,.37);
    return Math.floor(pos)+1-(1-t)**3;
  });
  const mixed=assortment!=='six'&&drawPolyhedra;
  const mode=paint+style+assortment;
  if(!cache.has(mode))cache.set(mode,{ctx:sheet()});
  const layer=cache.get(mode);
  const key=[space,style,...phases].join();
  if(layer.key!==key){
    const draw=layer.ctx;
    draw.clearRect(0,0,480,720);
    if(mixed)drawPolyhedra(draw,space,phases,style==='roll',palettes[paint].dice,assortment==='shadow');
    else phases.forEach((phase,i)=>{
      const dir=i%2?-1:1;
      const advance=phase*72*dir+i%2*72+38;
      const first=Math.floor(-advance/144);
      for(let k=first;k<=first+5;k++){
        const x=advance+144*k;
        if(x < -72||x>552)continue;
        const seed=i*7+((k%7)+7)%7;
        die(draw,x,7+(i+.5)*space,space*.288,style==='roll'?dir*phase:0,seed,palettes[paint].dice);
      }
    });
    layer.key=key;
  }
  ctx.save();
  if(mixed){
    ctx.beginPath();ctx.rect(0,0,480,top);ctx.clip();
    ctx.globalCompositeOperation='screen';
  }
  ctx.globalAlpha*=enter*density/220;
  ctx.drawImage(layer.ctx.canvas,0,0);
  ctx.restore();
}
