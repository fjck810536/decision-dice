import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {art} from '../print.js';
import {display as choice,plaque} from '../desk/ink.js';
import {kinds,number,signed,poolText,nameAt} from '../desk/ledger.js';
import {display,expose,nightLCD} from '../refine/display.js';
import {dotType,stock} from '../../kit/dot-type.js';

export const type=await dotType(new URL('../type/terminal-spool.bin',import.meta.url));
const {write}=type;
function diceLCD(p,s,profile){
  if(!s.mixed||s.phase!=='setup')return display(p,s,profile);
  const c=nightLCD(profile);
  p.clear(c.bg);
  write(p,'混擲',4,0,c.ink);
  write(p,'共 '+s.counts.reduce((n,v)=>n+v,0)+' 顆',156,0,c.ink,{align:'right'});
  p.line(2,16,157,16,c.dim);
  [...kinds,'調整'].forEach((key,i)=>{
    const x=i<4?1:81,y=18+i%4*16;
    const selected=s.kind===key.toUpperCase(),ink=selected?c.strip:c.ink;
    if(selected){
      p.box(x,y,78,16,c.ink);
      p.poly([[x+3,y+4],[x+8,y+8],[x+3,y+12]],ink,1,true);
    }
    write(p,key.toUpperCase(),x+11,y,ink);
    write(p,i===7?signed(s.mod):s.counts[i],x+74,y,ink,{align:'right'});
  });
  expose(p,false,false,false);
}

const ink='#36230e',red='#971f11',pale='#745336',center={align:'center'};
function receipt(entry){
  const {setup:s,serial}=entry,dice=s.kind==='dice';
  const p=art(152,182);
  stock(p,serial);
  write(p,dice?'擲骰單':'抽選單',8,6,ink);
  write(p,'NO.'+number(serial,4),144,6,red,{align:'right'});
  for(let x=6;x<146;x+=6)for(const y of [26,136])p.box(x,y,4,1,ink);
  if(dice){
    write(p,poolText(s.pool),76,30,ink,{...center,width:140,max:1});
    write(p,'小計',10,51,ink);write(p,entry.subtotal,140,51,ink,{align:'right'});
    write(p,'調整',10,71,ink);write(p,signed(s.mod),140,71,ink,{align:'right'});
    write(p,entry.total,76,94,red,{...center,scale:2,gap:2});
  }else{
    write(p,s.count+' 選一',8,32,ink);write(p,s.method==='slot'?'滾輪':entry.plan.dice.die.toUpperCase(),108,32,ink);
    write(p,'第',29,64,ink);write(p,'號',106,64,ink);
    write(p,number(entry.mappedIndex),76,54,red,{...center,scale:2,gap:2});
    write(p,nameAt(s,entry.mappedIndex),76,96,ink,{...center,width:140,max:2,lead:17});
  }
  write(p,'吉凶自負',76,139,ink,{...center,gap:2});
  write(p,'查看明細',76,159,red,{...center,gap:4});
  return p;
}

// One physical clip in the gap between stations. The near corner at either
// end remains visible even under the K2 perspective foreshortening.
function clip(table){
  const base=new T.Group();table.add(base);base.position.set(9,.42,-6.7);
  const box=(x,y,z,w,h,d,color)=>{
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshPhongMaterial({color,shininess:8}));
    base.add(part);part.position.set(x,y,z);return part;
  };
  function label(y,z,width,depth,p){
    const map=new T.CanvasTexture(p.canvas);
    map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter;
    const plane=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map}));
    base.add(plane);plane.rotation.x=-Math.PI/2;plane.position.set(0,y,z);return plane;
  }
  box(0,0,0,6.6,.18,7.6,0x655442);
  box(0,.12,0,6.48,.08,7.42,0x383a30);
  const leaves=Array.from({length:20},(_,i)=>{
    const slip=box(Math.sin(i*3)*.07,.19+i*.025,.37,6.05,.025,6.43,i%2?0xeacc91:0xba975e);
    slip.rotation.y=Math.cos(i*2)*.043;
    return slip;
  });
  const paper=art(152,182);
  const face=label(.3,.37,6.05,6.43,paper);
  const clamp=box(0,.38,-2.95,6.7,.21,1.52,0x908270);
  const tag=art(140,31);
  tag.clear('#6a6454');
  tag.box(0,0,140,2,'#cfbb8a');
  tag.box(0,26,140,4,'#3a2b20');
  tag.box(0,24,140,2,'#958568');
  for(const x of [48,91]){
    tag.oval(x,14,4,4,'#231913',1,true);
    tag.oval(x,13,3,3,'#b59d73',1,true);
    tag.line(x-2,12,x+2,14,'#563426');
  }
  tag.box(55,7,30,15,'#3c392e');tag.box(58,10,24,14,'#958568');
  for(const x of [3,97]){
    tag.box(x,3,40,20,'#d8bf8b');
    write(tag,'存根',x+4,5,'#461f10');
  }
  tag.wear(932,81,'#371a1180');
  const tabs=label(.5,-2.95,6.68,1.5,tag);
  // Age the exposed edge, rather than printing a second legible result on
  // the desk beneath a ticket which is still in the machine.
  const lip=box(0,.2,3.57,6.16,.035,.09,0x755136);
  let last;
  return state=>{
    const items=state.history;
    if(last!==items[0]){
      last=items[0];
      if(last){
        stock(paper,last.serial);
        write(paper,'NO.'+number(last.serial,4),76,9,red,center);
        for(let i=0;i<12;i++){
          const y=33+10*i;
          paper.box(6,y,138,1,'#79442150');
          paper.box(17,y+3,4+i%4*2,3,pale);
          paper.box(38,y+3,17+(i*3)%9,3,pale);
        }
        for(const x of [5,129]){
          paper.box(x,26,18,2,red);
          paper.line(x,163,x+17,163,red);
          paper.line(x,166,x+17,166,red);
        }
        face.material.map.needsUpdate=true;
      }
    }
    const n=items.length;
    face.visible=n>0&&!state.unfiled;
    face.position.y=.215+n*.025;
    lip.visible=face.visible;lip.position.y=face.position.y;
    leaves.forEach((slip,i)=>slip.visible=face.visible&&i<n);
    clamp.position.y=.38+n*.025;tabs.position.y=.5+n*.025;
    base.position.z=-6.7+(state.tug||0);
  };
}

export const finish={passive:true,clip,receipt,plaque:()=>plaque(true),display:diceLCD,
  choiceDisplay:(p,s,profile)=>choice(p,s,profile,(p,text,x,y,width,max,size,ink)=>
    write(p,text,x+width/2,y,ink,{...center,width,max}))};
