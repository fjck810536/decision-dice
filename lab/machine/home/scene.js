import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {cameras,position as seated} from '../refine/scene.js';
import {lightRig} from '../relief/window.js';
import {settings as p,distance} from './tune.js';
import {placeAt,lettering} from './lettering.js';
import visual from './idle.json';
import {art} from '../print.js';
import {randomStream} from '../../kit/raster.js';
import {raisedType} from '../../kit/raised-type.js';
import {type} from '../quiet/surfaces.js';

const {side}=visual;
const sample={...visual,visualGeometry:new T.BoxGeometry(side,side,side)};
export const idle={D6:{getPhysicalEntry:()=>sample}};

const {lerp,degToRad,smoothstep}=T.MathUtils;
const aim=new T.Vector3(),point=new T.Vector3();
export function position(camera,key,far){
  camera.far=100+100*far;
  if(!far)return seated(camera,key,0);
  const k=cameras[key];
  const pitch=degToRad(lerp(k.pitch,p.pitch,far));
  aim.set(0,lerp(1.45,p.aim,far),lerp(k.z,-6,far));
  camera.fov=lerp(k.fov,p.fov,far);
  camera.position.set(0,Math.sin(pitch),Math.cos(pitch)).multiplyScalar(lerp(k.distance,distance(),far)).add(aim);
  camera.lookAt(aim);
}

export function lighting(rig,animation){
  const set=lightRig(rig);
  const pools=[-9,9].map(x=>{
    const lamp=new T.PointLight(0xffdf96,0,16,1.8);
    lamp.position.set(x-2.6,10,1);
    rig.scene.add(lamp);
    return lamp;
  });
  const amber=new T.PointLight(0xffb669,0,31,1.6);
  amber.position.set(-7,10,-16);
  rig.scene.add(amber);
  return profile=>{
    set(profile);
    const f=animation.far;
    const ambient=lerp(1,p.ambient*.009,f);
    amber.intensity=f*47*p.ambient/100;
    rig.hemi.intensity*=ambient;
    rig.sun.intensity*=ambient;
    rig.bounce.intensity*=1-f;
    rig.lamp.intensity*=1-.86*f;
    pools.forEach((lamp,i)=>{
      lamp.intensity=f*(52+animation.focus[i]*67)*p.local/100;
    });
  };
}

function tile(){
  const paint=art(192,192),r=randomStream(728);
  paint.clear('#122620');
  for(let y=0;y<192;y+=48)for(let x=0;x<192;x+=48){
    paint.box(x+1,y+1,46,46,['#374b3d','#344337','#3d4c43','#434a38'][Math.floor(4*r())]);
    paint.line(x+1,y+1,x+46,y+1,'#756951');
    paint.line(x+2,y+2,x+2,y+45,'#4a5744');
    paint.line(x+2,y+46,x+46,y+46,'#182721');
  }
  for(let i=0;i<1900;i++)paint.dot(r()*192,r()*192,r()<.4?'#d0b79c21':'#05160f45');
  for(let i=0;i<38;i++){
    const x=r()*192,y=r()*192;
    paint.line(x,y,x+1,y+r()*35,'#0c0c072e');
  }
  const map=new T.CanvasTexture(paint.canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.NearestFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(3,2);
  return map;
}
function box(root,x,y,z,w,h,d,color){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}));
  m.position.set(x,y,z);root.add(m);
  return m;
}

function counter(table){
  const back=new T.Group();table.add(back);
  const wall=box(back,9,23,-22.5,72,48,1,0xfafbe1);
  wall.material.map=tile();
  box(back,9,1,-21.5,67,2,.75,0x4f2d19);
  box(back,9,2,-21.5,67,.21,.92,0x976733);
  for(const x of [-6.5,24.5]){
    box(back,x,14,-21.5,.8,30,.8,0x382c24);
    box(back,x-.34,14,-21,.13,30,.13,0x876b42);
    for(const y of [4,12,20])box(back,x,y,-21,1.1,.5,.55,0x6a6959);
  }
  // Keep the old tabletop UVs at the seated stops. The lip obscures the
  // unused board in the wide shot, leaving a darker foreground for labels.
  box(back,9,0,16.45,54,.68,1.12,0x462b1c);
  box(back,9,.32,16,54,.13,.19,0x93643e);
  box(back,9,.04,22,54,.06,10.8,0x120e0b);
  return back;
}

const strip=await new T.TextureLoader().loadAsync(new URL('./strip.png',import.meta.url).href);
function ticker(table){
  strip.wrapS=T.RepeatWrapping;
  strip.magFilter=strip.minFilter=T.NearestFilter;
  strip.colorSpace=T.SRGBColorSpace;
  const group=new T.Group();table.add(group);
  box(group,0,0,-1.8,350,39,3.4,0x4b3925);
  box(group,0,18,0,349,1.6,1,0xbaa069);
  box(group,0,-17,0,348,1.5,1,0x896536);
  box(group,0,0,.24,319,32,1,0x151b14);
  for(const x of [-167,167]){
    box(group,x,0,.6,6,6,1.5,0xb68b59);
    box(group,x,0,1.42,5,1,1,0x241a10);
  }
  const tape=new T.Mesh(new T.PlaneGeometry(311,31.4),new T.MeshBasicMaterial({
    map:strip,color:0xffecb3,alphaTest:.4
  }));
  tape.position.z=1;
  group.add(tape);
  return (camera,far,y,elapsed)=>{
    group.visible=far>.55;
    if(!group.visible)return;
    if(far===1){
      const pixel=placeAt(group,camera,240,y,distance()-9);
      group.scale.setScalar(pixel);
      group.rotation.x=-degToRad(p.pitch-5);
    }
    strip.offset.x=elapsed/22000;
    tape.material.color.setHex(0xffedc8).multiplyScalar(smoothstep(far,.55,.92));
  };
}

function word(table,text){
  const mask=art(35,16);
  type.write(mask,text,0,0,'#fff',{gap:2});
  const label=raisedType(mask,{shade:true});
  table.add(label.group);
  return label;
}

function hit(node,x,y,w,h){
  for(const [key,value] of Object.entries({x:x/4.8,y:y/7.2,w:w/4.8,h:h/7.2})){
    node.style.setProperty('--'+key,value+'%');
  }
}

export function scenery(table,animation){
  const logo=lettering(table),reel=ticker(table),back=counter(table);
  const labels=['擲骰','選擇'].map(text=>word(table,text));
  const entries=document.querySelectorAll('[data-enter]'),clip=document.querySelector('#files');
  let rail,baseline,span,last='';
  return (state,camera)=>{
    const far=state.overview;
    back.visible=far>0;
    if(far===1){
      const key=[p.fov,p.pitch,p.distance,p.aim].join('/');
      if(key!==last){
        const y=(h,z)=>360*(1-point.set(0,h,z).project(camera).y);
        const head=y(5.3,-10.1),foot=y(0,10.35);
        rail=head-38;
        baseline=Math.min(621,foot+41);
        span=240*point.set(9,2,2).project(camera).x;
        for(const [i,b] of entries.entries()){
          hit(b,i?274:0,head-7,206,baseline+37-head);
        }
        hit(clip,206,head-7,68,Math.max(84,y(0,-1)-head+12));
        last=key;
      }
    }
    logo(camera,far,rail-23,animation.arrival,distance()-20);
    reel(camera,far,rail,animation.elapsed);
    labels.forEach(({group,paint},i)=>{
      group.visible=far>.76;
      if(!group.visible)return;
      const focus=animation.focus[i];
      if(far===1){
        const pixel=placeAt(group,camera,240+(i?span:-span),baseline-4*focus,distance()-23);
        group.scale.set(pixel*2.42,pixel*2.69,pixel*2);
        group.rotation.set(degToRad(-21),i?-.07:.07,0,'YXZ');
      }
      paint(3.3,(.88+.6*focus)*smoothstep(far,.76,1));
    });
  };
}
