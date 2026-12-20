import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {art} from '../print.js';
import {randomStream} from '../../kit/raster.js';
export {display,legend} from './display.js';

// Altitude and yaw are measured from the position of a seated operator.
// K0 deliberately uses the original camera path, including its lens.
export const cameras={
  k0:{title:'原始構圖',pitch:63},
  k1:{title:'正面俯視',pitch:74,yaw:0,distance:41,fov:28.6,x:0,z:.26},
  k2:{title:'玩家坐姿',pitch:52,yaw:0,distance:46,fov:25.35,x:0,z:.94},
  k3:{title:'左側近景',pitch:56,yaw:-7,distance:34,fov:35.8,x:.72,z:1.21},
  k4:{title:'低角正面',pitch:46,yaw:0,distance:34,fov:36,x:0,z:1.5}
};
const close=new T.Vector3(0,34.3,3.45);
const center=new T.Vector3(0,1.45,.4);
const aim=new T.Vector3();
export function position(camera,key,zoom){
  const c=cameras[key];
  aim.set(c.x,1.45,c.z);
  camera.fov=T.MathUtils.lerp(c.fov,21.46,zoom);
  camera.position.setFromSphericalCoords(c.distance,T.MathUtils.degToRad(90-c.pitch),T.MathUtils.degToRad(c.yaw));
  camera.position.add(aim).lerp(close,zoom);
  camera.lookAt(aim.lerp(center,zoom));
}

// The nap is brushed in one direction. The two shallow depressions catch less light.
export function velvet(){
  const p=art(256,256),r=randomStream(884);
  const data=p.ctx.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const brush=Math.sin(x*.08+y*.035+Math.sin(y*.07))*.045;
    const nap=1+brush+.18*Math.cos((x+y*.75)/81)+.37*(r()-.5)
      -.14*Math.exp(-(((x-97)/38)**2+((y-163)/27)**2))
      -.24*Math.exp(-Math.min(x,y,255-x,255-y)/8);
    data.data.set([10*nap,54*nap,43*nap,255],4*(x+y*256));
  }
  p.ctx.putImageData(data,0,0);
  for(let i=0;i<4600;i++){
    const x=r()*256,y=r()*256;
    p.line(x,y,x+r()*2,y+1,r()<.5?'#10221f41':'#82b69716');
  }
  return p;
}
function gridTexture(){
  const p=art(256,256);
  const data=p.ctx.createImageData(256,256);
  const line=n=>Math.abs((n+8)%16-8);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const d=Math.min(line(x),line(y));
    const edge=Math.min(1,Math.min(x,y,255-x,255-y)/24);
    const f=(d===0?.93:.39*Math.exp(-d*.79))*edge;
    data.data.set([22*f,236*f,170*f,255],4*(x+y*256));
  }
  p.ctx.putImageData(data,0,0);
  return p;
}
export function surfaces({field,ticket,face,reflection,texture,red,legend,logo}){
  const grid=texture(gridTexture());
  grid.magFilter=grid.minFilter=T.LinearFilter;
  field.material.emissiveMap=grid;
  field.material.specular.setHex(0x030504);
  field.material.shininess=7;
  // A small diffuse contribution through the paper keeps ink legible at night.
  ticket.material.emissiveMap=ticket.material.map;
  for(const part of [legend,...logo]){
    part.material.emissiveMap=part.material.map;
    part.material.emissive.setHex(part===legend?0x969177:0x595448);
  }
  face.material.map.minFilter=T.LinearFilter;
  return profile=>{
    const projected=profile.tray==='f2';
    field.material.color.setHex(projected?0x566370:0xffffff);
    field.material.emissive.setHex(projected?0x97fbe5:0);
    ticket.material.emissive.setHex(profile.rig==='l1'?0x28241e:0x989080);
    const tube=profile.screen==='s1';
    const nightLCD=profile.screen==='s2'&&profile.lcd!=null;
    face.material.map.magFilter=tube||nightLCD?T.NearestFilter:T.LinearFilter;
    reflection.material.opacity=tube ? .034 : nightLCD ? .05*(profile.lcd/100)**2 : .05;
    if(red&&profile.rig!=='l1')red.emissive.r+=.17;
  };
}

// Separate sources at the top glass, the two sides of the tray and the desk.
// Distances are deliberately short so the paper, case and desk do not share a tint.
export function lights({scene,hemi,sun,lamp,bounce}){
  const under=new T.PointLight(0x2bffac,0,6.1,1.7);
  under.position.set(-1.3,1.42,3.65);
  const rim=new T.PointLight(0x74ffb3,0,6.2,1.9);
  rim.position.set(3.65,1.86,-.42);
  const gridRim=rim.clone();
  scene.add(under,rim);
  bounce.position.set(-1.26,4.86,-4.54);
  bounce.distance=8.9;
  const exposure={
    l1:[1.1,2.54,65,4,0,0],
    l2:[.53,1.02,25,60,0,6],
    l3:[.64,1.13,16,10,6,7]
  };
  return p=>{
    const [fill,key,warm,glass,below,side]=exposure[p.rig];
    const power=p.light/100;
    hemi.intensity=fill;
    sun.color.setHex({l1:0xffd79a,l2:0xb6cebd,l3:0x91bbec}[p.rig]);
    sun.intensity=key*power;
    lamp.intensity=warm*power;
    lamp.position.set(-5.6,9,p.rig==='l1'?1:5.5);
    bounce.color.setHex(p.screen==='s3'?0xb5ff59:0x5aff90);
    bounce.intensity=glass*power;
    rim.position.set(...(p.rig==='l2'?[-4.45,3.98,-3.41]:[3.65,1.86,-.42]));
    // C's light below the dice and on the inner wall is independent of B's
    // upper-left reflection. L3 already contains this pair of lights.
    const separate=p.underlight!=null;
    const gridPower=separate?p.underlight/100:0;
    if(separate&&!gridRim.parent)scene.add(gridRim);
    gridRim.intensity=7*gridPower;
    under.intensity=separate?6*gridPower:below*power;
    rim.intensity=separate&&p.rig==='l3'?0:side*power;
  };
}
