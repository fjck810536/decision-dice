import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {randomStream} from '../../kit/raster.js';
import {surfaces} from '../refine/scene.js';

// Treat unprinted areas of a screen print as bare plastic. Retain paper
// only on the recessed card, and baked enamel only on the two nameplates.
export function printing(role,part){
  const old=part.material,canvas=old.map.image;
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const image=ctx.getImageData(0,0,w,h),d=image.data,r=randomStream(w*127+h);
  const lens=role==='key'||role==='grip',card=role==='card';
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    if(!d[i+3])continue;
    if((role==='slider'||role==='dial')&&d[i]>181&&d[i+1]>124){
      if(role==='slider'||h<30){d[i+3]=0;continue;}
    }
    if(lens&&d[i]<185){d[i+3]=0;continue;}
    const border=Math.min(x,w-x-1,y,h-y-1);
    let k=.975+.062*r();
    if(card){
      k*=border<1?.54:border<2?.87:1;
      k*=1.03-.1*x/w+(y===19?-.09:0);
    }else if(role==='plaque'){
      k*=1.05-.17*x/w;
    }
    if(r()<.033)k*=.71;
    for(let j=0;j<3;j++)d[i+j]*=k;
    if(!card&&!lens&&r()<.06)d[i+3]=202;
  }
  ctx.putImageData(image,0,0);
  old.map.needsUpdate=true;
  if(card){
    part.material=new T.MeshPhongMaterial({map:old.map,specular:0x0b0704,shininess:5,
      emissiveMap:old.map,emissive:0x51493e});
    old.dispose();
  }
  if(role==='slider'){
    old.emissive.setHex(0);old.emissiveMap=null;
  }
  if(role==='plaque'){
    old.specular.setHex(0x655a41);old.shininess=21;
  }
  if(lens){
    // Wrap the two characters over the same cylindrical lens as the lever.
    if(role==='grip'){
      const g=new T.PlaneGeometry(1.37,.73,1,12);
      const pos=g.attributes.position;
      for(let i=0;i<pos.count;i++){
        const a=pos.getY(i)/.674;
        pos.setXYZ(i,pos.getX(i),.674*Math.sin(a),.674*Math.cos(a)-.688);
      }
      g.computeVertexNormals();part.geometry.dispose();part.geometry=g;
    }
    part.userData.translucent=true;
    old.transparent=true;old.opacity=.94;old.depthWrite=false;
    old.specular.setHex(0x784534);old.shininess=39;
  }
  return part;
}

export function materials(parts){
  const update=surfaces(parts);
  const plaque=parts.logo.at(-1);
  return profile=>{
    update(profile);
    // Preserve the amber reflector, remove self illumination from the plaque.
    plaque.material.emissive.setHex(0x353225);
    parts.legend.material.emissive.setHex(0xe9daa6);
    parts.ticket.material.emissive.setHex(0x7d766b);
  };
}

export function cotton(p,seed){
  const r=randomStream(seed+1982);
  for(let x=0;x<p.w;x++){
    const shade=.105*(x/p.w)**2+.015*r();
    p.box(x,0,1,p.h,'rgba(81,43,21,'+shade+')');
  }
  p.wear(seed+781,260,'#6235190e');
}
