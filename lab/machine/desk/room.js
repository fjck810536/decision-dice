import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import * as sceneKit from '../refine/scene.js';
import {panel,selectorParts} from '../controls/parts.js';
import {art,sticker} from '../print.js';
import {buildMachine} from '../hardware.js';
import {stages} from './stages.js';
import {plaque,receipt,display} from './ink.js';

function fittings(parts,choice){
  const {body,scene,box,group,label,control,screw}=parts;
  const side=choice?-1:1;
  // Table-end directions face the operator, outside the selector's travel.
  const sign=group(scene,side*2.9,.54,-14.26);sign.rotation.x=.47;
  box(sign,0,0,0,6.72,.3,1.92,0x67442d);
  box(sign,0,.19,0,6.55,.14,1.73,0x181b16);
  const plate=art(103,32);
  plate.clear('#183631');
  plate.box(0,0,103,1,'#d5a259');plate.box(0,31,103,1,'#d5a259');
  plate.print(choice?'擲骰機':'選擇機',choice?62:41,8,'#ffe69d','press',1,2,true);
  const x=choice?10:92;
  plate.poly([[x,15],[x-10*side,7],[x-10*side,12],[x-19*side,12],[x-19*side,18],[x-10*side,18],[x-10*side,23]],'#ffb248',1,true);
  const face=label(sign,0,.27,0,6.39,1.68,plate,true);
  const center=face.getWorldPosition(new T.Vector3());
  control('cross',center.x,center.y,center.z,6.6,2);
  parts.controls.at(-1).anchor.rotation.x=sign.rotation.x;
  // An index tab on either side leads to the same stack between the machines.
  const tab=group(body,side*4.98,2.1,2.57);
  box(tab,0,0,0,1.46,.4,2.63,0x643720);
  box(tab,0,.21,0,1.44,.12,2.5,0x93663e);
  const paper=art(23,45);
  paper.clear('#f2d59e');
  paper.print('存',4,3,'#492313','press');paper.print('根',4,20,'#492313','press');
  paper.poly([[6,37],[17,37],[11,42]],'#8b260e',1,true);
  label(tab,0,.28,0,1.22,2.34,paper,true);
  control('files',side*4.98,2.39,2.57,1.54,2.79,tab);
  if(choice)return;
  const stack=group(scene,9.43,.06,1.1);stack.rotation.y=-.13;
  box(stack,0,0,0,4.92,.1,8.65,0x563222);
  for(let i=0;i<6;i++){
    const slip=group(stack,0,.07+i*.047,.1);
    slip.rotation.y=.018*Math.sin(i*2);
    box(slip,0,0,0,4.41,.047,8.06,0xe8cd94);
    box(slip,0,.03,3.24,3.62,.016,.04,0x995c40);
  }
  label(stack,0,.38,-1.74,3.33,1.36,sticker('存根夾','#642d19','#f5d898','press',2));
  box(stack,0,.44,-3.49,2.62,.25,1.21,0x78654b);
  box(stack,0,.6,-3.59,2.97,.14,.52,0xbd9769);
  for(const x of [-1,1])screw(stack,x,.68,-3.59);
}

function choicePanel(parts){
  if(!parts.passive)fittings(parts,true);
  const selector=selectorParts(parts,true);
  const layout=stages(parts);
  const {body,hood,group,box,cyl,mesh,label,control,mat,screw}=parts;
  const pivot=group(body,3.57,2.39,7.72);
  const brass=mat(0x966831,{shininess:18,specular:0xffd693});
  const chrome=mat(0xc3b897,{shininess:18,specular:0xffedc7});
  box(body,3.57,2.12,7.21,3.54,.24,4.16,0x49352a);
  box(body,3.57,2.28,7.21,3.3,.17,3.91,brass);
  box(body,3.57,2.39,7.21,1.52,.13,3.74,0x1d1e19);
  for(const dx of [-1,1]){
    for(const z of [5.59,8.81])screw(body,3.57+dx*1.36,2.41,z);
    box(body,3.57+dx,2.41,7.27,.14,.08,2.68,0x352e1c);
    for(let i=0;i<5;i++)box(body,3.57+dx*1.19,2.427,6.1+i*.52,.31,.04,.08,0x442511);
  }
  cyl(pivot,0,.12,0,.59,.59,1.98,0x292722).rotation.z=Math.PI/2;
  cyl(pivot,0,1.34,0,.14,.19,2.41,chrome);
  cyl(pivot,0,2.04,0,.31,.24,.51,brass);
  const ruby=mat(0x3b0c09,{specular:0xffad75,shininess:31,emissive:0xf81e08});
  const lens=mat(0x590f0b,{specular:0xffcfb3,shininess:46,emissive:0xff4811});
  const head=group(pivot,0,2.63,0);
  cyl(head,0,0,0,.65,.65,2.21,ruby,16).rotation.z=Math.PI/2;
  cyl(head,0,0,0,.666,.666,1.75,lens,16).rotation.z=Math.PI/2;
  for(const dx of [-1,1]){
    cyl(head,dx*1.13,0,0,.59,.59,.11,brass).rotation.z=Math.PI/2;
    mesh(head,new T.SphereGeometry(.548,10,7),ruby,dx*1.16,0,0).scale.x=.43;
  }
  const glow=new T.PointLight(0xff2605,0,3.5,1.65);head.add(glow);
  const legend=label(head,0,.688,0,1.37,.73,sticker('抽選','#fff0b6','#822615','press'));
  parts.printOn('grip',legend);
  control('fire',3.57,4.41,5.75,3.17,2.94);
  const tray=group(body,0,2.12,7.17);
  box(tray,0,0,0,3.47,.21,3.81,0x3e2e21);
  box(tray,0,.14,0,3.18,.15,3.39,brass);
  box(tray,0,.25,0,2.99,.14,2.96,0xedd197);
  const text=art(44,46);
  text.clear('#edcf97');
  text.print('填寫',5,2,'#312715','press',1,1);
  text.print('選項',5,20,'#312715','press',1,1);
  text.poly([[17,38],[27,38],[22,43]],'#7e2514',1,true);
  const card=label(tray,0,.328,-.19,2.62,2.54,text,true);
  parts.printOn('card',card);
  box(tray,0,.49,1.36,3.25,.36,.4,0x46362a);
  box(tray,0,.69,1.32,3.14,.064,.32,brass);
  control('list',0,2.6,7.17,3.4,3.64);
  const lamps=[-.6,.6].map(x=>{
    const led=mat(0x392611,{emissive:0xffbc33});
    cyl(hood,4.08+x,.867,-1.67,.104,.126,.068,led,10);
    return led;
  });
  const angle=t=>-.86+1.46*t;
  function paint(s){
    selector(s);
    pivot.rotation.x=angle(s.pull);
    head.rotation.x=.47-pivot.rotation.x;
    ruby.emissiveIntensity=.53*s.heat;lens.emissiveIntensity=.83*s.heat;
    glow.intensity=s.heat*6;legend.material.emissiveIntensity=legend.userData.translucent?.14+1.05*s.heat:.55+.56*s.heat;
    tray.position.z=7.17+(s.pressed==='list'?.27:0);
    lamps.forEach((lamp,i)=>lamp.emissiveIntensity=Number(i===Number(s.suggestSlot)));
  }
  return {paint,legend,layout,link:{pivot,head,angle}};
}

// Translate the workbench under a stationary camera. Both endpoints use the
// identical K2 projection and the light stays centred over the working area.
export function deskFinish(edition){
  const common={...sceneKit,desk:true,receipt,...edition};
  const left={...common,panel:parts=>{if(!parts.passive)fittings(parts,false);return panel(parts);}};
  const right={...common,choice:true,panel:choicePanel,plaque,display:edition?.choiceDisplay||display};
  let registry;
  async function specimens(){
    if(!registry)registry=import('../../../src/dice/geometry-registry.js').then(({GeometryRegistry})=>{
      left.registry=right.registry=new GeometryRegistry();
    }).catch(err=>{registry=null;throw err;});
    return registry;
  }
  function room(scene,snap){
    const table=new T.Group();scene.add(table);
    const sides=[new T.Group(),new T.Group()];table.add(...sides);
    const dice=buildMachine(sides[0],snap,left);
    const choice=buildMachine(sides[1],snap,right);
    sides[1].position.x=18;
    const updateClip=edition?.clip(table);
    let selected=dice;
    return {
      get controls(){return selected.controls;},
      get face(){return selected.face;},
      get link(){return selected.link;},
      update(state,profile,camera){
        selected=state.station==='choice'?choice:dice;
        table.position.x=-18*state.position;
        updateClip?.(state,camera);
        sides[1].visible=state.position>0;
        dice.update(state.dice,profile);choice.update(state.choice,profile);
        for(const [part,s] of [[dice,state.dice],[choice,state.choice]]){
          if(part.take!==s.take){part.detach();part.take=s.take;}
          part.pose(s.frame,s.take);
        }
      }
    };
  }
  return {...sceneKit,room,specimens,useStudio:edition?.useStudio,position:edition?.position??sceneKit.position,lights:edition?.lights??sceneKit.lights};
}
