import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {raisedType} from '../../kit/raised-type.js';
import {raster} from '../../kit/raster.js';
import {type} from '../quiet/surfaces.js';

// Optical spacing is in source dots. The two titles use the same advance
// and mirror the stepped, asymmetric arrow, never the strokes themselves.
function inscription(side){
  const mask=raster(66,16);
  const offset=side>0?0:13;
  const words=side>0?'選擇機':'擲骰機';
  const bearings=side>0?[0,18,37]:[0,19,37];
  Array.from(words).forEach((char,i)=>type.write(mask,char,offset+bearings[i],0,'#fff'));
  const x=i=>side>0?i:65-i;
  for(let n=0;n<6;n++){
    for(const y of [2+n,13-n])mask.box(Math.min(x(57+n),x(59+n)),y,3,1,'#fff');
  }
  return raisedType(mask);
}

export function titles(table,look){
  const switches=[inscription(1),inscription(-1)];
  const mask=raster(16,34);
  type.write(mask,'存',0,0,'#fff');type.write(mask,'根',0,18,'#fff');
  const stub=raisedType(mask,{shade:true});
  for(const title of [...switches,stub])table.add(title.group);
  function pose(word,id,x,y,z,scale,yaw,boost){
    const {group}=word;
    const angle=look[id+'Angle'];
    // Turn around the desk normal, then tilt locally. At 90° the up-stroke
    // is parallel to world Y even while the clip swings through the pan.
    group.rotation.set(T.MathUtils.degToRad(angle-90),yaw,0,'YXZ');
    const lift=look[id+'Motion']==='h2'?look.wave:look.focus[id]*(id==='files'?.12:.1);
    group.position.set(x,y+lift,z);
    // At the back of the desk K2 looks down at the glyphs by about 40°.
    // Reserve some height for the counters as the face turns upright.
    const upright=T.MathUtils.smoothstep(angle,50,90);
    group.scale.set(scale,scale*(1+.14*upright),id==='files'?scale*.84:scale);
    word.paint(look.depth*(.058-.024*upright),look.power*.01*boost);
  }
  return state=>{
    const t=state.position;
    switches.forEach((word,i)=>{
      const side=i===0?1:-1;
      const travel=Math.abs(t-i);
      const retreat=T.MathUtils.smoothstep(travel,0,.42);
      const push=look.reduced?0:look.press*(1-retreat);
      const scale=.079*(1-.28*retreat+.055*push);
      word.group.visible=travel<.42&&!(state.overview>.32);
      pose(word,'cross',18*i+side*4.04,2.86+push*.19,-11.52+push*.25,
        scale,side*(.06+.30*retreat),
        (1-retreat)*(1+look.press*.65+look.focus.cross*.16)*(1-T.MathUtils.smoothstep(state.overview||0,.04,.32)));
    });
    // The centre of the clip is outside the frame at both endpoints.
    // Slide a single word along the jaw; it reaches the middle at half-pan.
    const side=1-2*t;
    stub.group.visible=look.slit!=='l1'&&!state.unfiled;
    const far=state.overview||0;
    pose(stub,'files',9-side*2.24,2.45+far*1.25,-8.61+(state.tug||0),.055+.071*far,
      -side*.15,1.2+look.focus.files*.28);
  };
}
