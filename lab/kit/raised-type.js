import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {raster} from './raster.js';

// A scanline gives one cap per continuous horizontal run. Walls exist only
// at exposed edges, including the inside contours of the glyphs.
export function raisedType(mask){
  const {w,h,ctx}=mask;
  const pixels=ctx.getImageData(0,0,w,h).data;
  const on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&pixels[(y*w+x)*4+3]>127;
  const positions=[],colors=[];
  const dark=new T.Color(0x0a382b),side=new T.Color(0x1b674a);
  const lower=new T.Color(0x124f36),top=new T.Color(0x58b473);
  const edge=new T.Color(0xcaffb4);
  function quad(a,b,c,d,color){
    for(const [x,y,z] of [a,b,c,a,c,d]){
      positions.push(x-w/2,h/2-y,z);
      colors.push(color.r,color.g,color.b);
    }
  }
  function wall(x,y,dx,dy,c){
    quad([x,y,0],[x+dx,y+dy,0],[x+dx,y+dy,-1],[x,y,-1],c);
  }
  for(let y=0;y<h;y++){
    const tint=new T.Color(0xbbffb9).lerp(new T.Color(0x7cf595),y/h);
    for(let x=0;x<w;x++){
      if(!on(x,y))continue;
      let end=x+1;
      while(on(end,y))end++;
      for(const z of [0,-1]){
        quad([x,y,z],[x,y+1,z],[end,y+1,z],[end,y,z],z===0?tint:dark);
      }
      wall(x,y,0,1,side);wall(end,y,0,1,lower);
      for(let i=x;i<end;i++){
        if(!on(i,y+1))wall(i,y+1,1,0,dark);
        if(!on(i,y-1))wall(i,y,1,0,(i*13+y*7)%11<2?edge:top);
      }
      x=end-1;
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const solid=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const body=new T.Mesh(geometry,solid);
  const group=new T.Group();group.add(body);

  // Precompute a short light falloff around the actual pixels. The geometry
  // writes depth, so it masks the halo even as the observer moves sideways.
  const pad=4;
  const glow=raster(w+2*pad,h+2*pad);
  for(let y=-pad;y<h+pad;y++)for(let x=-pad;x<w+pad;x++){
    let strength=0;
    for(let j=-pad;j<=pad;j++)for(let i=-pad;i<=pad;i++){
      if(on(x+i,y+j))strength+=Math.exp(-(i*i+j*j)*.31);
    }
    if(strength>.01)glow.dot(x+pad,y+pad,'rgba(94,255,132,'+Math.min(.6,strength*.09)+')');
  }
  const map=new T.CanvasTexture(glow.canvas);
  map.colorSpace=T.SRGBColorSpace;
  const bloom=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const spill=new T.Mesh(new T.PlaneGeometry(glow.w,glow.h),bloom);
  spill.position.z=-.08;group.add(spill);
  return {group,body,paint(depth,power){
    body.scale.z=Math.max(.002,depth);
    solid.color.setScalar(power);
    bloom.opacity=.218*power;
  }};
}
