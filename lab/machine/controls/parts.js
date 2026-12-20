import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {art,sticker} from '../print.js';
import {randomStream} from '../../kit/raster.js';

// A diffusing insert behind a thick moulded lens. The centre of the insert
// is warmer than its edge. The abrasion map stays on the outside in both states.
function insert(texture){
  const p=art(96,96),r=randomStream(8842);
  const pixels=p.ctx.createImageData(p.w,p.h);
  const polish=art(96,96),reflection=polish.ctx.createImageData(p.w,p.h);
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
    const u=(x-48)/48,v=(y-48)/48,d=Math.hypot(u,v);
    const core=Math.exp(-((u-.12)**2+(v+.08)**2)*4);
    const glass=(1-.59*d**5)*(.97+r()*.05);
    const i=(y*96+x)*4;
    pixels.data.set([(216+54*core)*glass,(12+60*core)*glass,(5+17*core)*glass,255],i);
    // Finger wear diffuses the desk lamp on the centre more than on the rim.
    reflection.data.set([37+205*d**5,0,0,255],i);
  }
  p.ctx.putImageData(pixels,0,0);
  polish.ctx.putImageData(reflection,0,0);
  const shine=art(96,96);
  shine.clear('#e7c0ce');
  for(let i=0;i<110;i++){
    const x=10+r()*72,y=8+r()*80;
    shine.line(x,y,x+1+r()*7,y-2,'#60555050');
  }
  return {map:texture(shine),specularMap:texture(polish),emissiveMap:texture(p)};
}

// Low facet count on the roll-over gives the glass a broken specular edge.
// Project UVs from above so the diffuser doesn't wrap around the skirt.
function lensMould(){
  const rings=[[1.16,.47],[1.134,.54],[1.065,.58],[.957,.598],[.4,.603],[0,.603]];
  const g=new T.LatheGeometry(rings.map(([x,y])=>new T.Vector2(x,y)),24);
  const {position,uv}=g.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/2.32,.5-position.getZ(i)/2.32);
  return g;
}

export function selectorParts({body,hood,group,box,cyl,cast,label,mat,control,controls,passive,printOn},choice=false){
  const brass=mat(0x997244,{specular:0xb48e5c,shininess:18});
  const ivory=0xf9cc7d;
  // A ridged two-stop slide, lettering on the stationary part.
  const mode=group(hood,4.08,.80,-.26);
  box(mode,0,.02,0,2.43,.12,1.16,0x362a20);
  box(mode,0,.10,0,2.23,.08,.95,brass);
  box(mode,0,.16,0,2.04,.08,.79,0x151312);
  const handle=group(mode,-.51,.26,0);
  box(handle,0,.05,0,1.02,.32,.81,0x28251f);
  for(let i=-2;i<=2;i++)box(handle,i*.17,.23,0,.095,.065,.68,i?0x786349:new T.MeshBasicMaterial({color:ivory}));
  const type=sticker(choice?'骰子 滾輪':'單擲 混擲','#2c1f11','#d6b580','terminal');
  const sign=label(mode,0,.055,-.915,2.71,.73,type);
  sign.material.emissiveMap=sign.material.map;
  sign.material.emissive.setHex(0x828270);
  printOn('slider',sign);
  const switchCenter=mode.getWorldPosition(new T.Vector3());
  control('mode',switchCenter.x,switchCenter.y,switchCenter.z,2.64,1.91);
  controls.at(-1).anchor.rotation.x=hood.rotation.x;

  let jewel;
  if(!passive){
    // The service button replaces the first vents on the right-hand rail.
    box(body,4.98,1.954,-1.38,1.42,.14,2.72,0x39291e);
    const query=group(body,4.98,2.19,-1.38);
    const cap=group(query);
    cap.scale.set(.8,1,1.64);
    cast(cap,'key',0,0,0,0x375148);
    const ink=art(20,38);
    for(const [i,ch] of [...'查詢'].entries())ink.print(ch,2,2+i*17,'#ffe4a7','press');
    const lettering=label(query,0,.30,0,.94,2.04,ink);
    lettering.material.emissiveMap=lettering.material.map;
    lettering.material.emissive.setHex(0xa9a89b);
    lettering.receiveShadow=false;
    control('query',4.98,2.48,-1.38,1.5,2.66,query);
    jewel=mat(0x473217,{shininess:14});
    cyl(body,4.98,1.951,.38,.20,.24,.078,0x261914,12);
    cyl(body,4.98,2.011,.38,.155,.182,.078,jewel,12);
  }

  // A seven-position bakelite knob with a raised pointer and a recessed index ring.
  const hub=group(body,-3.68,2.04,7.14);
  cyl(hub,0,.063,0,1.77,1.83,.16,brass,28);
  cyl(hub,0,.16,0,1.70,1.75,.08,0x241c17,28);
  const scale=art(144,144);
  const stops=choice?19:7;
  for(let i=0;i<stops;i++){
    const a=choice?(i-9)*Math.PI/12:(i-3)*Math.PI*2/7;
    const at=r=>[72+Math.sin(a)*r,72-Math.cos(a)*r];
    scale.line(...at(choice&&i%3?57:50),...at(67),'#f5ce86',3);
    if(choice)continue;
    for(const j of [-1,1]){
      const b=a+j*.145;
      scale.line(72+Math.sin(b)*59,72-Math.cos(b)*59,72+Math.sin(b)*66,72-Math.cos(b)*66,'#b99c63',2);
    }
  }
  printOn('dial',label(hub,0,.21,0,3.46,3.46,scale));
  const dial=group(hub);
  const bakelite=mat(0x37251c,{specular:0x927456,shininess:13});
  cyl(dial,0,.46,0,1.12,1.21,.54,0x1c140f,20);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    box(dial,1.134*Math.sin(a),.54,1.134*Math.cos(a),.20,.54,.19,bakelite).rotation.y=a;
  }
  cyl(dial,0,.82,0,.94,1.14,.18,bakelite,16);
  cyl(dial,0,.937,0,.82,.92,.067,0x211811,16);
  box(dial,0,.99,0,.54,.21,1.93,bakelite);
  box(dial,0,1.105,-.19,.17,.03,1.56,new T.MeshBasicMaterial({color:ivory}),false);
  box(dial,0,1.075,-1.004,.17,.126,.064,ivory,false);
  control('dial',-3.68,2.89,7.14,3.54,3.54);
  return s=>{
    jewel?.emissive.setHex(s.reading||['pool','details'].includes(s.phase)?0xffaf27:0);
    handle.position.x=(s.lever-.5)*1.02;
    dial.rotation.y=choice?-(s.turn-11)*Math.PI/12:-(s.turn-3)*Math.PI*2/7;
    dial.position.y=-.06*(s.depth.dial||0);
  };
}

export function panel(parts){
  const {body,group,mesh,cyl,label,mat,control,texture}=parts;
  const paintSelector=selectorParts(parts);
  const brass=mat(0x997244,{specular:0xb48e5c,shininess:18});
  // The rim stays on the deck. Only the lens, lettering and its local light travel.
  const socket=group(body,3.68,2.04,7.03);
  cyl(socket,0,.04,0,1.739,1.82,.20,0x281916,28);
  cyl(socket,0,.17,0,1.55,1.704,.15,brass,28);
  cyl(socket,0,.24,0,1.48,1.52,.1,0x221413,28);
  const seam=mat(0x220e0a,{emissive:0xa21101});
  cyl(socket,0,.30,0,1.38,1.4,.034,seam,28);
  const fire=group(body,3.68,2.43,7.03);
  const skirt=mat(0x210b0c,{emissive:0xa00a02,specular:0x473533});
  const bevel=mat(0x380e0e,{emissive:0xd41504,specular:0x996856,shininess:22});
  const lens=mat(0x46101a,{...insert(texture),emissive:0xffffff,specular:0xdbbbaa,shininess:57});
  cyl(fire,0,.098,0,1.318,1.34,.58,skirt,24);
  cyl(fire,0,.44,0,1.157,1.318,.153,bevel,24);
  mesh(fire,lensMould(),lens,0,0,0,false);
  const print=art(40,20);
  print.print('擲骰',21,3,'#451916','press',1,2,true);
  print.print('擲骰',20,2,'#fff0c0','press',1,2,true);
  const legend=label(fire,0,.616,0,2.03,1.03,print);
  legend.receiveShadow=false;parts.printOn('key',legend);
  control('fire',3.68,2.99,7.03,3.31,3.31,fire);
  const spill=new T.PointLight(0xff3211,0,2.92,1.52);
  spill.position.set(0,.97,0);fire.add(spill);
  function paint(s,p){
    const heat=s.heat*p.watts/100;
    lens.emissiveIntensity=heat*(.55+p.transmission/160);
    bevel.emissiveIntensity=heat*p.transmission/100;
    skirt.emissiveIntensity=heat*p.transmission/115;
    seam.emissiveIntensity=heat*.82;
    spill.distance=2.92*p.reach/100;
    spill.intensity=heat*5.6;
    legend.material.emissiveIntensity=legend.userData.translucent?.18+.9*s.heat:.64+.35*s.heat;
    paintSelector(s);
  }
  return {legend,paint};
}
