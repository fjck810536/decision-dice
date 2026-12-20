import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {cameras,position as seated} from '../refine/scene.js';
import {finish} from '../relief/edition.js';
import visual from '../home/idle.json';
import {circuits} from './lamps.js';
import {p} from './tune.js';

const sample={...visual,visualGeometry:new T.BoxGeometry(visual.side,visual.side,visual.side)};
export const idle={D6:{getPhysicalEntry:()=>sample}};
const {lerp,degToRad}=T.MathUtils;
export const shot={levels:[0,0],pointer:new T.Vector2(-1000,-1000),far:1,focus:-1,offset:0};
const corners=[];
for(const x of [-14.9,14.9])for(const y of [0,5.4])for(const z of [-10,10]){
  corners.push(new T.Vector3(x,y,z));
}
const aim=new T.Vector3();
function pose(camera,k,t,d){
  aim.set(0,lerp(1.45,2.6,t),lerp(k.z,0,t));
  camera.fov=lerp(k.fov,p.fov,t);
  camera.position.setFromSphericalCoords(d,degToRad(90-lerp(k.pitch,p.pitch,t)),degToRad(p.yaw*t));
  camera.position.add(aim);
  camera.lookAt(aim);
}
// Solve the projected envelope, not a distance slider. Lens shift then
// changes the composition without changing the selected angle of elevation.
function fit(camera,k){
  const desired=p.width*4.8;
  let d=15/Math.tan(degToRad(p.fov/2))*720/desired+10;
  let left,right,top,bottom;
  for(let i=0;i<10;i++){
    pose(camera,k,1,d);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const points=corners.map(v=>v.clone().project(camera));
    left=Math.min(...points.map(v=>v.x*240));
    right=Math.max(...points.map(v=>v.x*240));
    top=Math.min(...points.map(v=>-v.y*360));
    bottom=Math.max(...points.map(v=>-v.y*360));
    if(Math.abs(right-left-desired)<.04||i===9)break;
    d*= (right-left)/desired;
  }
  const h=bottom-top;
  const center=Math.min(p.center*7.2,645-h/2);
  const xOffset=(right+left)/2;
  const divider=240-xOffset;
  const y=center+h/2+32;
  const gap=Math.max(p.aim==='zones'?55:46,desired*.29);
  const labels=[Math.min(240-gap,divider-35),Math.max(240+gap,divider+35)];
  const bounds=[Math.min(240-desired/2-6,labels[0]-37),divider,Math.max(240+desired/2+6,labels[1]+37)];
  document.querySelector('#menu').classList.toggle('raised',bounds[0]<115&&y>614);
  document.querySelectorAll('[data-enter]').forEach((b,i)=>{
    b.style.setProperty('--top',(center-h/2-6)/7.2+'%');
    b.style.setProperty('--left',bounds[i]/4.8+'%');
    b.style.setProperty('--width',(bounds[i+1]-bounds[i])/4.8+'%');
    b.style.setProperty('--height',Math.max(70,h+68)/7.2+'%');
  });
  Object.assign(shot,{bounds,d,xOffset,yOffset:360+(top+bottom)/2-center,labels,y,top:center-h/2});
}
export function position(camera,key,far){
  shot.far=far;
  camera.clearViewOffset();
  camera.far=far?1000:100;
  if(!far)return seated(camera,key,0);
  const k=cameras[key],id=[p.width,p.center,p.pitch,p.yaw,p.fov,p.aim].join('/');
  if(id!==shot.id){fit(camera,k);shot.id=id;}
  pose(camera,k,far,k.distance*Math.pow(shot.d/k.distance,far));
  camera.setViewOffset(480,720,shot.xOffset*far,shot.yOffset*far,480,720);
}

// No scene lights, emission, texture glow, or slat shader in this pass.
// The cold graphite values describe three planes on the unpowered casing.
export function lights(rig){
  const set=finish.lights(rig),illuminate=circuits(rig,shot);
  const off=new T.Vector2(-1000,-1000);
  const uniforms={zones:{value:new T.Vector2()},centres:{value:new T.Vector3()},level:{value:1},tone:{value:1},gain:{value:1},outlineOnly:{value:false},probe:{value:shot.pointer}};
  const graphite=new T.ShaderMaterial({
    uniforms,vertexShader:`
    varying vec3 n;
    varying float height;
    void main(){
      n=normalMatrix*normal;
      height=(modelMatrix*vec4(position,1.)).y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec3 n;
    varying float height;
    uniform float level,tone,gain;
    uniform vec2 probe,zones;
    uniform vec3 centres;
    uniform bool outlineOnly;
    void main(){
      float slope=max(0.,dot(normalize(n),vec3(-.44,.81,.37)));
      float value=(.006+.089*slope*slope)*tone;
      if(height<.04)value*=.17*clamp(1.+height*.11,0.,1.);
      float boost=1.-smoothstep(0.,64.,length(gl_FragCoord.xy-probe));
      vec2 d=vec2(distance(gl_FragCoord.xy,centres.xz),distance(gl_FragCoord.xy,centres.yz));
      boost+=dot(zones,1.-smoothstep(vec2(0.),vec2(64.),d));
      value=outlineOnly ? .064 : value*(1.+1.8*gain*boost);
      gl_FragColor=vec4(vec3(.81,.89,.86)*value*level,1.);
      #include <colorspace_fragment>
    }`
  });
  graphite.onBeforeRender=(renderer,scene,camera,geometry,object)=>{
    const m=object.material;
    uniforms.tone.value=m.isMeshBasicMaterial ? .095 : .16+.84*Math.sqrt(m.color?.g??.1);
    graphite.uniformsNeedUpdate=true;
  };
  return profile=>{
    if(illuminate(profile,set))return;
    const dark=shot.far>0;
    rig.scene.overrideMaterial=dark?graphite:null;
    if(!dark)return set(profile);
    uniforms.level.value=p.shade/100;
    uniforms.gain.value=p.beam/100;
    const fixed=p.aim==='zones';
    uniforms.probe.value=p.spot&&!fixed?shot.pointer:off;
    uniforms.zones.value.fromArray(shot.levels).multiplyScalar(fixed&&p.spot?1:0);
    uniforms.centres.value.set(...shot.labels,720-(shot.top+shot.y-32)/2+10);
    uniforms.outlineOnly.value=p.silhouette;
    profile.dither=false;
  };
}

export function clip(table){
  const update=finish.clip(table);
  const titles=table.children.slice(-3);
  const top=table.getObjectByName('deskTop');
  const legs=new T.Group();
  table.add(legs);
  function board(x,y,z,w,h,l){
    const part=new T.Mesh(new T.BoxGeometry(w,h,l),top.material);
    part.position.set(x,y,z);legs.add(part);
  }
  board(9,-1.5,13.8,40,2.4,.38);
  for(const x of [-9,27])for(const z of [-12,12])board(x,-8,z,1.8,16,1.8);
  return state=>{
    shot.offset=table.position.x*-1;
    update(state);
    legs.visible=state.overview>0;
    if(legs.visible)for(const word of titles)word.visible=false;
    top.scale.set(legs.visible ? .75 : 1,1,legs.visible ? .52 : 1);
  };
}
