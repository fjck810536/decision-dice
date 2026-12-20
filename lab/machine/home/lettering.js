import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {raisedType} from '../../kit/raised-type.js';
import {art} from '../print.js';
import {settings as p} from './tune.js';

// Characters are cut on a doubled 16-dot grid. Keep the small counters open
// and give the low, heavy strokes room to overhang their advance.
const rows=[
  [['擲',1.12,0],['骰',1.12,0],['與',.69,-2]],
  [['選',1.04,0],['擇',1.04,0],['障',1.04,0],['礙',1.04,0]],
  [['輔',.91,0],['助',.91,.35],['裝',.91,0],['置',.91,.3]]
];
const offsets=[-6,0,6];
const cuts={
  '擲':[0,6,2,1],'骰':[1,13,2,1],'與':[15,22,3,1],
  '選':[2,29,2,1],'擇':[15,16,2,1],'障':[20,26,1,1],'礙':[2,2,2,1],
  '輔':[26,5,1,1],'助':[5,27,2,1],'裝':[3,19,2,1],'置':[23,31,2,1]
};
function carve(char){
  const mask=art(32,32);
  mask.print(char,0,0,'white','press',2);
  mask.ctx.clearRect(...cuts[char]);
  const palette=char==='與'?{face:0xfca859,foot:0xd76932}:{face:0xffefd3,foot:0xd8bf8c};
  return raisedType(mask,{...palette,halo:0});
}

// Anchor to the distant camera only. The lettering remains in the world
// as the seated camera travels past it. z is camera-space depth.
export function placeAt(node,camera,x,y,z){
  const pixel=z*2*Math.tan(T.MathUtils.degToRad(camera.fov/2))/720;
  node.position.set((x-240)*pixel,(360-y)*pixel,-z)
    .applyQuaternion(camera.quaternion).add(camera.position);
  node.position.x+=9;
  return pixel;
}

export function lettering(table){
  const root=new T.Group();table.add(root);
  const letters=rows.map(line=>line.map(([char,em,dy])=>{
    const letter=carve(char);
    root.add(letter.group);
    return {letter,em,dy};
  }));
  const bounds=new T.Box2(),corner=new T.Vector3();
  const limits=rows.map(()=>new T.Box2());
  function measure(camera){
    root.updateWorldMatrix(true,true);
    bounds.makeEmpty();
    letters.forEach((line,i)=>{
      const rect=limits[i].makeEmpty();
      for(const {letter} of line){
        for(const x of [-16,16])for(const y of [-16,16])for(const z of [-1,0]){
          corner.set(x,y,z).applyMatrix4(letter.body.matrixWorld).project(camera);
          rect.expandByPoint(corner);
        }
      }
      bounds.expandByPoint(rect.min);bounds.expandByPoint(rect.max);
    });
  }
  function typeset(camera,ceiling,depth){
    const h=17.3+p.leading;
    for(const [i,line] of letters.entries()){
      let x=offsets[i]-(line.reduce((sum,c)=>sum+c.em*16,0)+(line.length-1)*p.tracking)/2;
      for(const {letter,em,dy} of line){
        letter.group.position.set(x+8*em,h*(1-i)+dy,0);
        letter.group.scale.set(em/2,em/2,.5);
        letter.paint(p.depth*.052,1);
        x+=16*em+p.tracking;
      }
    }
    root.rotation.set(T.MathUtils.degToRad(p.angle-90),-.09,.026,'YXZ');
    const y=ceiling/2+p.offset+4;
    const pixel=placeAt(root,camera,240,y,depth);
    const em=pixel*3.72*p.size/100;
    root.scale.set(em*1.14,em,em);
    // Protect the stroke spacing first. When the title is taller than
    // its slot, compact it vertically before reducing all three axes.
    const margin=Math.abs(p.offset)*.42;
    for(let pass=0;pass<6;pass++){
      measure(camera);
      const top=360*(1-bounds.max.y),bottom=360*(1-bounds.min.y);
      const left=240*(1+bounds.min.x),right=240*(1+bounds.max.x);
      const fitY=(ceiling-34-margin)/(bottom-top);
      const fitX=220/Math.max(240-left,right-240);
      if(fitX<.999)root.scale.multiplyScalar(fitX*.995);
      else if(fitY<.999){
        const uniform=Math.min(1,root.scale.y*fitY/(root.scale.x*.72));
        root.scale.x*=uniform;
        root.scale.y*=fitY*.995;
        root.scale.z*=fitY*.995;
      }
      else{
        const move=Math.max(17-top,Math.min(0,ceiling-15-bottom));
        if(Math.abs(move)<.2)break;
        root.position.addScaledVector(corner.set(0,1,0).applyQuaternion(camera.quaternion),-move*pixel);
      }
    }
  }
  let last='';
  return (camera,far,ceiling,entry,depth)=>{
    root.visible=far>.73;
    if(!root.visible)return;
    if(far===1){
      const key=[camera.fov,camera.position.y,camera.position.z,ceiling,p.size,p.offset,p.angle,p.depth,p.tracking,p.leading].join('/');
      if(key!==last){
        typeset(camera,ceiling,depth);last=key;
        measure(camera);
        // Record the projected front and side limits for visual regression.
        document.querySelector('h1').dataset.bounds=JSON.stringify(limits.map(({min,max})=>
          [240*(1+min.x),360*(1-max.y),240*(1+max.x),360*(1-min.y)].map(Math.round)));
        document.querySelector('h1').dataset.ceiling=Math.round(ceiling);
      }
    }
    const power=p.ink*.01*T.MathUtils.smoothstep(far,.73,1);
    letters.forEach((line,i)=>{
      const lit=.24+.76*T.MathUtils.smoothstep(entry,.06+i*.1,.64+i*.14);
      for(const {letter} of line)letter.paint(p.depth*.052,power*lit);
    });
  };
}
