import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {lights} from '../refine/scene.js';
import {art} from '../print.js';
import {stock} from '../../kit/dot-type.js';
import {type} from '../quiet/surfaces.js';

export function lightRig(rig){
  const studio=lights(rig);
  return profile=>{
    studio(profile);
    rig.hemi.intensity*=.83;
    rig.lamp.intensity*=.92;
  };
}

// A narrow shaft admitted by a slat. Project in desk coordinates (including
// height) so the light doesn't follow a moving clip or jump during the pan.
function slats(table){
  const origin={value:0},tint={value:new T.Color()},tug={value:0};
  function receive(material,kind){
    const prior=material.onBeforeCompile;
    material.customProgramCacheKey=()=> 'slat-v1-'+kind;
    material.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      Object.assign(shader.uniforms,{uBench:origin,uSlit:tint,uTug:tug});
      shader.vertexShader='varying vec3 worldPoint;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',
        'worldPoint=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
      shader.fragmentShader='varying vec3 worldPoint; uniform float uBench,uTug; uniform vec3 uSlit;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 p=worldPoint-vec3(uBench,0.,-6.7);
          float v=p.z+1.62-p.x*.35-p.y*.43;
          float penumbra=0.09+abs(p.y-1.)*.07;
          float beam=(1.-smoothstep(1.32-penumbra,1.32+penumbra,abs(v)))*
                     (1.-smoothstep(3.25,4.85,abs(p.x)));
          float groove=fract(sin(dot(floor(p.xz*36.),vec2(13.79,73.27)))*4375.64);
          vec3 sunInk=diffuseColor.rgb*uSlit;
          #ifdef SLAT_WOOD
            vec2 d=abs(p.xz-vec2(.10,uTug+.14))-vec2(3.26,3.80);
            float contact=smoothstep(-.12,.46,max(d.x,d.y));
            outgoingLight=(outgoingLight*.52+sunInk*beam*1.42)*mix(.22,1.,contact);
          #elif defined(SLAT_METAL)
            float edge=pow(1.-abs(normal.z),2.);
            float glint=.038+edge*.56+step(.94,groove)*.25;
            outgoingLight=outgoingLight*.64+beam*(sunInk*.79+uSlit*glint);
          #else
            float shade=smoothstep(-2.02,-1.59,p.z-uTug);
            // The top of each .032-unit leaf shades the exposed thickness
            // below it. The printed face keeps the same paper and light.
            float layer=fract((p.y-.446)/.032);
            float seam=mix(.57+.43*smoothstep(.0,.55,layer),1.,step(.72,abs(normal.z)));
            outgoingLight=(outgoingLight*.31+sunInk*(.08+beam*.96))*mix(.38,1.,shade)*seam;
          #endif
          #include <opaque_fragment>`);
    };
    material.defines={...material.defines,['SLAT_'+kind]:1};
    return material;
  }
  receive(table.getObjectByName('deskTop').material,'WOOD');
  return {receive,aim(cold,pull){
    origin.value=table.position.x+9;tug.value=pull;
    tint.value.setHex(cold?0x68ffbd:0xffe6b6);
  }};
}

export function binder(table,look){
  const {receive,aim}=slats(table);
  const base=new T.Group();table.add(base);
  const metal=(color,shininess=18)=>receive(new T.MeshPhongMaterial({
    color,specular:0xb68d62,shininess,flatShading:true
  }),'METAL');
  const paper=color=>receive(new T.MeshPhongMaterial({color,specular:0x0c0906}),'PAPER');
  const brass=metal(0x806847),steel=metal(0xaea086,36),black=metal(0x35271c);
  function place(parent,geometry,m,x,y,z){
    const obj=new T.Mesh(geometry,m);
    obj.position.set(x,y,z);parent.add(obj);obj.receiveShadow=true;
    return obj;
  }
  const box=(parent,x,y,z,w,h,d,m)=>place(parent,new T.BoxGeometry(w,h,d),m,x,y,z);
  box(base,0,0,0,6.6,.18,7.6,brass);
  box(base,0,.12,0,6.48,.08,7.42,black);
  // Rolled lip on the two ends catches light even when there are no slips.
  for(const side of [-1,1]){
    box(base,side*3.2,.19,.2,.11,.09,6.95,steel);
    box(base,side*3.09,.19,.2,.05,.05,6.94,black);
  }
  const jaw=new T.Group();base.add(jaw);
  box(jaw,0,0,-2.95,6.64,.28,1.44,black);
  box(jaw,0,.17,-2.93,6.54,.13,1.31,brass);
  box(jaw,0,.23,-2.43,6.53,.16,.24,steel);
  box(jaw,0,.10,-2.18,6.58,.23,.14,black);
  for(const side of [-1,1]){
    const x=side*2.62;
    place(jaw,new T.CylinderGeometry(.23,.27,.09,8),steel,x,.27,-3.06);
    box(jaw,x,.321,-3.06,.31,.04,.06,black).rotation.y=side*.64;
    box(jaw,side*1.48,.24,-2.87,.64,.29,.64,black);
  }
  place(jaw,new T.CylinderGeometry(.14,.14,4.04,8),steel,0,.4,-2.87).rotation.z=Math.PI/2;
  for(const x of [-.93,-.66,-.39,.39,.66,.93]){
    place(jaw,new T.TorusGeometry(.23,.056,5,10),brass,x,.4,-2.87).rotation.y=Math.PI/2;
  }

  const tones=[paper(0xdbc69d),paper(0x967450),paper(0xe9c486)];
  const leaves=Array.from({length:20},(_,i)=>{
    const leaf=box(base,Math.sin(2.4*i)*.092,.192+i*.032,.38,6.04,.032,6.36,tones[i%3]);
    leaf.rotation.y=.046*Math.sin(i*1.7);return leaf;
  });
  const sheet=art(152,182);
  const map=new T.CanvasTexture(sheet.canvas);map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  const face=place(base,new T.PlaneGeometry(6.04,6.36),
    receive(new T.MeshPhongMaterial({map,specular:0x14130e}),'PAPER'),0,.22,.38);
  face.rotation.x=-Math.PI/2;
  let serial;
  return state=>{
    const pull=state.tug||0;
    aim(look.slit==='l3',pull);
    base.position.set(9,.27,-6.7+pull);
    const count=state.unfiled?0:state.history.length;
    const latest=state.history[0]?.serial;
    if(latest&&latest!==serial){
      serial=latest;stock(sheet,serial);
      type.write(sheet,'NO.'+String(serial).padStart(4,'0'),76,21,'#902b1c',{align:'center'});
      for(let i=0;i<10;i++){
        const y=49+i*10;
        sheet.box(6,y,138,1,'#703c2688');
        sheet.box(15,y+3,4+i%4*2,3,'#765232');
        sheet.box(117,y+3,18-i%3*2,3,'#765232');
      }
      for(const y of [40,155,158])sheet.box(5,y,142,2,'#9f3418');
      map.needsUpdate=true;
    }
    leaves.forEach((leaf,i)=>leaf.visible=i<count);
    face.visible=count>0;
    if(count){
      const top=leaves[count-1];
      face.position.set(top.position.x,top.position.y+.019,.38);
      face.rotation.z=top.rotation.y;
    }
    jaw.position.y=.35+count*.032;
  };
}
