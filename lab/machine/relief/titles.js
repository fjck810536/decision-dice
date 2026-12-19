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
  const stub=raisedType(mask);
  const pitch=new T.Quaternion(),yaw=new T.Quaternion();
  const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0);
  for(const title of [...switches,stub])table.add(title.group);
  function pose(word,camera,x,y,z,scale,angle,tilt,lift,boost){
    const {group}=word;
    group.scale.setScalar(scale);
    group.position.set(x,y+lift,z);
    // Base orientation uses the K2 camera; the residual yaw shows the edges.
    yaw.setFromAxisAngle(yAxis,angle);pitch.setFromAxisAngle(xAxis,tilt);
    group.quaternion.copy(camera.quaternion).multiply(yaw).multiply(pitch);
    word.paint(look.depth*.058,look.power*.01*boost);
  }
  return (state,camera)=>{
    const t=state.position;
    switches.forEach((word,i)=>{
      const side=i===0?1:-1;
      const travel=Math.abs(t-i);
      const retreat=T.MathUtils.smoothstep(travel,0,.42);
      const push=look.reduced?0:look.press*(1-retreat);
      const scale=.079*(1-.28*retreat+.055*push);
      word.group.visible=travel<.42;
      pose(word,camera,18*i+side*4.04,3.04+push*.19,-11.52+push*.25,
        scale,side*(.135+.6*retreat),-.055,look.wave+look.focus.cross*.1,
        (1-retreat)*(1+look.press*.65+look.focus.cross*.16));
    });
    // The centre of the clip is outside the frame at both endpoints.
    // Slide a single word along the jaw; it reaches the middle at half-pan.
    const side=1-2*t;
    stub.group.visible=look.slit!=='l1'&&!state.unfiled;
    pose(stub,camera,9-side*2.24,2.65,-8.61+(state.tug||0),.055,
      -side*.40,-.09,look.wave+look.focus.files*.12,1.2+look.focus.files*.28);
  };
}
