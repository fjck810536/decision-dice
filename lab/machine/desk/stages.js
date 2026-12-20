import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {art,sticker} from '../print.js';
import {number} from './ledger.js';

// Paint for individual enamel tiles on the two drums, also used for the
// terminal's block numerals. Counters and diagonal cuts stay on a coarse grid.
const figures=[
  '3e 63 63 67 6b 73 63 63 3e','0c 1c 3c 0c 0c 0c 0c 0c 3f',
  '3e 63 03 07 0e 1c 38 70 7f','7e 03 03 06 1e 03 03 63 3e',
  '06 0e 1e 36 66 66 7f 06 06','7f 60 60 7e 03 03 03 63 3e',
  '1e 30 60 7e 63 63 63 63 3e','7f 03 06 06 0c 0c 18 18 18',
  '3e 63 63 63 3e 63 63 63 3e','3e 63 63 63 63 3f 03 06 3c'
].map(str=>str.split(' ').map(x=>parseInt(x,16)));
function figure(p,n,x,y,w,h,ink){
  figures[n].forEach((row,j)=>{
    for(let i=0;i<7;i++)if(row&(64>>i))p.box(x+w*i,y+h*j,w,h,ink);
  });
}
const metal=0x9b7b49,ink=0x211e1b;
function drums(parts,small){
  const {body,box,cyl,group,mat,label,screw}=parts;
  const frame=group(body);
  const paint=mat(0x3b3830,{specular:0x98734c});
  const step=Math.PI/5;
  box(frame,0,.25,0,8.06,.8,7.57,ink);
  const wheels=[];
  for(const side of [-1,1]){
    const x=side*1.37;
    const hub=group(frame,x,-.9,small?-1.28:-.84);
    cyl(hub,0,0,0,2.58,2.58,2.55,0x191a17,20).rotation.z=Math.PI/2;
    for(const dir of [-1,1]){
      cyl(hub,dir*1.24,0,0,2.62,2.62,.088,0x83653c,20).rotation.z=Math.PI/2;
    }
    const tiles=[];
    for(let n=0;n<10;n++){
      const a=n*step,tile=art(56,44);
      tile.clear('#151a18');tile.box(2,1,52,1,'#514834');
      figure(tile,n,11,4,5,4,'#fce1a6');tile.wear(90+n,117,'#34231c7a');
      const face=label(hub,0,2.6*Math.cos(a),2.6*Math.sin(a),2.38,1.676,tile);
      face.rotation.x+=a;
      face.material.emissiveMap=face.material.map;
      face.material.emissive.setHex(0xaf9264);
      tiles.push(face);
    }
    wheels.push({hub,tiles});
    const rail=side*3.405;
    box(frame,rail,1.04,0,1.25,1.65,5.34,paint);
    box(frame,rail,1.91,0,.83,.08,4.57,0x171918);
    for(let i=-5;i<=5;i++)box(frame,rail,1.96,i*.37,.68,.07,.108,metal);
    const arrow=art(24,25);
    arrow.poly(side<0?[[0,2],[23,12],[0,22]]:[[23,2],[0,12],[23,22]],'#ff763a',1,true);
    label(frame,rail,2.06,.25,1.13,1.02,arrow);
    for(const z of [-3.27,3.27])screw(frame,rail,1.98,z);
  }
  for(const side of [-1,1]){
    box(frame,0,1.08,side*3.16,8.05,1.74,1.31,paint);
    box(frame,0,1.97,side*2.61,7.85,.095,.11,metal);
  }
  const tag=sticker(small?'JC-89C   /   COMBI':'JC-89A   /   COUNTER','#332119','#ddb67d','micro',1);
  label(frame,0,1.97,3.19,4.16,.64,tag);
  box(frame,0,2.02,.27,6.3,.016,.047,new T.MeshBasicMaterial({color:0xdb5726}),false);
  // Reflections on a second, thick sheet of smoked glass.
  const glass=box(frame,0,1.87,0,5.65,.11,5.08,mat(0x427562,{transparent:true,opacity:.11,depthWrite:false,shininess:27}),false);
  glass.receiveShadow=false;
  const scratch=art(112,86);
  scratch.poly([[0,0],[45,0],[0,33]],'#fff2ca1e',1,true);
  scratch.line(0,38,54,0,'#fff2ca24');scratch.line(55,85,111,44,'#fff2ca14');
  const reflection=label(frame,0,1.951,0,5.62,5.01,scratch,true);
  reflection.material.transparent=true;reflection.material.depthWrite=false;
  const pilot=mat(0x401909);
  cyl(frame,-2.61,2.01,-3.13,.16,.2,.12,pilot);
  label(frame,.22,1.99,-3.15,3.74,.67,sticker(small?'複合式':'叫號機','#ffe0a3','#302b22','press',4));
  return {frame,spin(s){
    const n=s.reel||1;
    wheels.forEach(({hub,tiles},i)=>{
      const selected=i?n%10:Math.floor(n/10);
      const offset=i||selected!==Math.floor(s.prior/10)?s.travel:0;
      hub.rotation.x=(small?.35:.24)-(selected+offset)*step+(s.bounce||0);
      tiles.forEach((tile,index)=>{
        const dim=small&&!s.mixed;
        const intensity=dim?.12:index===selected?1:.22;
        tile.material.color.setScalar(intensity);
        tile.material.emissiveIntensity=intensity;
      });
    });
    pilot.emissive.setHex(s.mixed?0xff5719:0x320b00);
  }};
}

function terminal(parts){
  const {body,box,group,mesh,mat,texture,screw,label}=parts;
  const frame=group(body);
  box(frame,0,.1,0,8.1,1.4,7.56,0x322f29);
  for(const side of [-1,1]){
    box(frame,side*3.79,1.03,0,.58,.74,7.51,0x575546);
    box(frame,0,1.03,side*3.39,7.2,.74,.8,0x575546);
    for(const z of [-3.41,3.41])screw(frame,side*3.74,1.43,z);
  }
  label(frame,0,1.433,3.42,3.23,.49,sticker('JC-89B  TERMINAL','#f5dba5','#211f16','micro'));
  const face=art(144,116,{willReadFrequently:true});
  const tube=new T.PlaneGeometry(7.16,6.27,12,10),points=tube.attributes.position;
  for(let i=0;i<points.count;i++){
    const r=(points.getX(i)/3.64)**2+(points.getY(i)/3.18)**2;
    points.setZ(i,.4*(1-r));
  }
  tube.computeVertexNormals();
  mesh(frame,tube,new T.MeshBasicMaterial({map:texture(face)}),0,1.28,0,false).rotation.x=-Math.PI/2;
  const panel=frame.children.at(-1);
  const phosphor=new T.PointLight(0x47ff85,7,5.6,1.5);
  phosphor.position.set(0,2.43,1.05);frame.add(phosphor);
  let last='';
  function spin(s){
    const offset=Math.round(53*s.travel);
    const n=number(s.reel||1),key=[n,s.phase,s.count,s.blink,offset].join('-');
    if(key===last)return;
    last=key;
    const green='#78ff9b',dull='#31a871';
    face.clear('#00120c');
    face.poly([[4,5],[139,5],[139,111],[4,111]],dull);
    face.box(6,7,132,15,dull);
    face.print('JC:SELECT.EXE',13,9,'#00120c','micro');
    face.box(123,10,8,8,'#021f14');face.line(124,11,129,16,green);
    face.line(124,16,129,11,green);
    const draw=(value,y,w,h,colour)=>{
      [...value].forEach((d,i)=>figure(face,+d,72+(i-1)*8*w+2,y,w,h,colour));
    };
    face.ctx.save();face.ctx.beginPath();face.ctx.rect(25,30,94,55);face.ctx.clip();
    if(offset)draw(number(s.prior),88-offset,5,5,dull);
    draw(n,35-offset,5,5,green);
    face.ctx.restore();
    for(const x of [12,131]){
      const d=x<50?1:-1;
      face.poly([[x,51],[x+d*11,58],[x,65]],'#d1ff95',1,true);
    }
    for(const y of [29,85])for(let x=9;x<135;x+=4)face.box(x,y,2,1,dull);
    face.print('1-'+number(s.count),13,92,green,'micro');
    face.print(s.phase==='rolling'?'RUN':'READY',70,92,green,'micro');
    if(s.blink)face.box(116,101,9,2,green);
    for(let i=0;i<116;i+=2)face.box(0,i,144,1,'#011d1245');
    face.poly([[4,5],[58,5],[4,45]],'#cefdd011',1,true);
    panel.material.map.needsUpdate=true;
  }
  return {frame,spin};
}

export function stages(parts){
  const a=drums(parts,false),b=terminal(parts),c=drums(parts,true);
  const {field}=parts;
  return (rack,chamber,s,p)=>{
    const which=p.variant;
    const slide=s.cover;
    a.frame.visible=which==='a'&&slide>0;
    b.frame.visible=which==='b'&&slide>0;
    c.frame.visible=which==='c';
    const compact=c.frame.visible;
    const mechanism={a,b,c}[which];
    if(mechanism.frame.visible)mechanism.spin(s);
    a.frame.position.set(0,.84-(1-slide)*2.2-s.lower*1.18,.46-(1-slide)*7.4);
    b.frame.position.set(0,1.04+(1-slide)*1.65-s.lower*1.16,.32-(1-slide)*8.6);
    b.frame.rotation.x=.07+(1-slide)*.96;
    b.frame.scale.z=.97*slide;
    c.frame.scale.set(.9,.66,.5);
    c.frame.position.set(0,1.03-s.lower*.62,-1.91);
    // Keep the collision volume and die faces unchanged. Scale the tray,
    // specimen and recorded poses together for the half-height window.
    const size=compact?.574:1;
    const z=compact?1.91:.36;
    field.position.z=z;field.scale.set(1,size,1);
    chamber.scale.setScalar(8.18/11.6*size);
    chamber.position.set(0,1.33+1.45*8.18/11.6*size,z);
    rack.scale.setScalar(size);rack.position.z=z+.53*size;
    field.material.emissiveIntensity=compact&&s.mixed?.2:1;
  };
}
