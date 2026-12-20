import {digits,nightLCD} from '../refine/display.js';
import {kinds} from '../desk/ledger.js';
import {finish} from '../quiet/surfaces.js';

// The same boundaries govern the preview ink and the hit on the 160×84 LCD.
const stops=[0,20,39,58,77,102,127,160];
function counter(choice){
  return choice?[6,44,75]:[104,132,160];
}
export function panelKey(s,{x,y}){
  if(s.phase!=='setup')return null;
  const choice=s.station==='choice';
  if(!choice&&s.mixed){
    if(y<18)return null;
    const index=(x>=80?4:0)+Math.min(3,Math.floor((y-18)/16));
    return kinds[index]??null;
  }
  if(y<18)return choice?(x>=108?'mode':null):kinds[stops.findIndex(v=>v>x)-1];
  const [left,middle,right]=counter(choice);
  if(y>=60||x<left||x>=right)return null;
  return x<middle?'sub':'add';
}

function arrows(p,c,choice,key){
  const [left,,right]=counter(choice);
  const arrow=(x,d,on)=>{
    if(on)p.box(d>0?x-6:x-1,27,8,20,c.ink);
    p.poly([[x,37],[x-4*d,32],[x-4*d,42]],on?c.strip:c.dim,1,true);
  };
  arrow(left+2,-1,key==='sub');arrow(right-3,1,key==='add');
}
export function display(p,s,profile){
  const choice=s.station==='choice';
  const paint=choice?finish.choiceDisplay:finish.display;
  const key=s.preview;
  const i=kinds.indexOf(key);
  const touched=s.direct&&s.phase==='setup';
  const state=touched&&i>=0?{...s,kind:key.toUpperCase()}:s;
  paint(p,state,profile);
  if(!touched)return;
  const c=nightLCD(profile);
  if(!choice&&s.mixed){
    if(i>=0){
      p.box(42,0,118,16,c.bg);
      p.print(state.kind+' x '+s.counts[i],110,0,c.ink,'terminal',1,0,true);
    }
    return;
  }
  if(choice){
    const active=key==='mode';
    if(active){
      p.box(109,0,51,17,c.ink);
      const method=s.mixed?'滾輪':s.kind;
      p.print(method,155-(s.mixed?32:s.kind.length*8),1,c.strip);
    }
    p.poly([[111,6],[118,6],[114,11]],active?c.strip:c.dim,1,true);
  }else{
    // Leave daylight between the last segment of a two-digit count and
    // the increment arrow. Ghost segments stay behind the digits only.
    p.box(104,19,56,38,c.bg);
    digits(p,s.count,113,20,2,c);
    p.box(0,0,160,15,c.bg);
    kinds.forEach((kind,j)=>{
      const x=stops[j],w=stops[j+1]-x;
      const on=state.kind===kind.toUpperCase();
      if(on)p.box(x,0,w-1,15,c.ink);
      p.print(kind.toUpperCase(),x+Math.floor(w/2),1,on?c.strip:'#303f31','micro',1,0,true);
    });
  }
  arrows(p,c,choice,key);
}
