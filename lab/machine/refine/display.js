import {art,icon,signed} from '../print.js';

// The three displays share a 160 × 84 dot matrix and the same state machine.
// Only the two LCDs have separately addressable seven-segment electrodes.
const glass={
  s1:{bg:'#031b13',ink:'#9cff9b',dim:'#55ca79',ghost:'#134936'},
  s2:{bg:'#a8b68a',ink:'#111e16',dim:'#263c23',ghost:'#9eac80'},
  s3:{bg:'#ccff69',ink:'#132d20',dim:'#344d19',ghost:'#bdef63'}
};
// Keep the electrodes dark while changing the brightness of the reflector.
// The two tints have similar relative luminance at the same drive level.
export function nightLCD({tint,lcd}){
  const t=tint/100;
  const channel=(a,b)=>Math.round((a+(b-a)*t)*lcd/100);
  const r=channel(168,108),g=channel(182,195),b=channel(138,161);
  const plate=k=>'rgb('+[r,g,b].map(value=>Math.round(value*k)).join(',')+')';
  // A lighter strip behind the small prompts keeps the large field subdued.
  return {bg:plate(.94),strip:plate(1.15),ink:'#040b07',dim:'#0d1a11',ghost:plate(.87)};
}
const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
export function digits(p,value,x,y,places,c){
  const text=String(value).padStart(places,' ');
  // The small break at each junction is part of the electrode.
  const h=[[2,0],[14,0],[11,3],[5,3]];
  const v=[[0,1],[3,4],[3,12],[0,15]];
  for(const char of text){
    const lit=char==='-'?'g':segments[Number(char)]||'';
    const part=(id,shape,dx,dy,flip=1)=>p.poly(shape.map(([a,b])=>[x+dx+flip*a,y+dy+b]),
      char!==' '&&lit.includes(id)?c.ink:c.ghost,1,true);
    part('a',h,0,0);part('d',h,0,31);part('g',[[1,17],[4,15],[12,15],[15,17],[12,19],[4,19]],0,0);
    part('b',v,16,0,-1);part('c',v,16,18,-1);
    part('f',v,0,0);part('e',v,0,18);
    x+=20;
  }
}
function header(p,s,c,tube){
  if(s.mixed!=null&&s.phase==='pool'){
    p.print('按查詢返回',80,0,c.ink,'terminal',1,0,true);
    return;
  }
  if(s.mixed!=null&&s.phase==='details'){
    p.print(s.roll.dice.length>3?'轉鈕翻頁':'按查詢返回',80,0,c.ink,'terminal',1,0,true);
    return;
  }
  if(s.mixed&&s.phase==='setup'){
    p.print('混擲',3,0,c.ink);
    p.print('共'+s.counts.reduce((n,v)=>n+v,0)+'顆',92,0,c.ink);
    return;
  }
  if(tube){
    p.box(1,1,158,14,c.dim);
    p.box(4,3,11,10,c.bg);p.box(6,3,6,4,c.dim);p.box(6,9,7,3,c.dim);
    p.print('DICE.EXE',19,2,c.bg,'micro',1,1);
    p.box(129,10,8,2,c.bg);
    p.line(145,5,152,11,c.bg,2);p.line(152,5,145,11,c.bg,2);
  }else{
    ['3','4','6','8','10','20','100'].forEach((d,i)=>{
      const x=[2,21,40,59,78,103,128][i];
      const selected=s.kind==='D'+d;
      p.print('D'+d,x,0,selected?c.ink:c.ghost,'micro');
      p.box(x,12,12+d.length*3,2,selected?c.dim:c.ghost);
    });
  }
}
function selection(p,s,c,tube){
  const {kind,count,mod,phase}=s;
  if(tube){
    p.box(2,18,43,40,c.dim);p.box(3,19,41,38,c.bg);
    if(kind==='D100'){
      for(const x of [16,29])p.poly([[x,24],[x+10,35],[x,49],[x-10,35]],c.ink,2);
    }else icon(p,kind,23,38,c.ink,c.ink);
    p.print(kind,kind==='D100'?48:51,20,c.ink,'press',2);
    p.print('x',114,32,c.dim);
    p.print(String(count).padStart(2,'0'),125,21,c.ink,'terminal',2);
    const cursor=[[32,43],[33,57],[36,54],[39,59],[42,56],[39,51],[44,50]];
    p.poly(cursor.map(([x,y])=>[x+1,y+1]),c.bg,2,true);
    p.poly(cursor,c.ink,1,true);
  }else{
    p.print('D',4,20,c.ink,'terminal',2);
    digits(p,kind.slice(1),25,20,3,c);
    p.line(92,33,101,42,c.dim,2);p.line(101,33,92,42,c.dim,2);
    digits(p,count,115,20,2,c);
  }
  if(c.strip)p.box(0,61,p.w,23,c.strip);
  p.line(2,60,157,60,c.dim);
  p.print('調整',3,64,c.ink);
  p.print(signed(mod),39,64,c.ink,'press',1,1);
  const direct=s.mixed!=null;
  const msg=s.warning||(phase==='rolling'?'運作中':direct?(s.total?'可擲骰':'請增加'):phase==='ready'?'請擲骰':count?'確認':'請增加');
  const active=s.warning||phase==='ready';
  if(active)p.box(97,62,62,21,c.ink);
  if(s.blink||active)p.poly([[82,66],[90,72],[82,78]],c.ink,1,true);
  p.print(msg,128,64,active?c.bg:c.ink,'terminal',1,1,true);
}
function page(p,s,c,tube){
  const {phase,roll}=s;
  if(phase==='boot'){
    ['吉成電機 88','RAM OK','啟動中...'].slice(0,s.boot).forEach((msg,i)=>p.print(msg,8,20+i*19,c.ink));
  }else if(phase==='pool'){
    ['D3','D4','D6','D8','D10','D20','D100','+/-'].forEach((label,i)=>{
      const x=i<4?4:82,y=18+(i%4)*16;
      p.print(label,x,y,c.dim);
      p.print(i===7?signed(s.mod):'x'+s.counts[i],x+38,y,i===7||s.counts[i]?c.ink:c.dim);
    });
  }else if(phase==='details'){
    roll.dice.slice(s.page*3,s.page*3+3).forEach((d,i)=>{
      const parts=d.componentResults;
      const hint=parts?String(parts[0].displayValue).padStart(2,'0')+'+'+parts[1].digit:'';
      p.print(d.type.toUpperCase()+' '+hint,5,17+i*16,c.dim);
      p.print(String(d.value).padStart(3,' '),129,17+i*16,c.ink,'press');
    });
    p.print('明細 '+(s.page+1)+'/'+Math.ceil(roll.dice.length/3),5,66,c.ink);
    if(s.mixed!=null)p.print('返回',122,66,c.ink);
  }else if(phase==='individual'){
    p.print('點數',4,19,c.dim);
    const batch=roll.dice.slice(s.batch*5,s.batch*5+5).map(d=>d.value).join(' ');
    const scale=batch.length<=9?2:1;
    p.print(batch,80,scale===2?41:47,c.ink,'press',scale,0,true);
  }else if(['sum','result','printing'].includes(phase)){
    const sum=phase==='sum',n=String(sum?roll.subtotal:roll.total);
    p.print(sum?'小計':'合計',5,26,c.dim);
    if(tube)p.print(n,103,22,c.ink,'press',2,3,true);
    else digits(p,n,72,19,4,c);
    if(c.strip)p.box(0,59,p.w,25,c.strip);
    p.line(2,58,157,58,c.dim);
    p.print(sum?'調整 '+signed(s.mod):phase==='result'?'再擲一次':'列印中...',6,63,c.ink);
    if(s.mixed!=null&&phase==='result')p.print(s.passive?'查看明細':'查詢明細',91,63,c.ink);
  }else selection(p,s,c,tube);
}

// Spread light one texel outside the lit phosphor. Keep the hot core intact.
// LCD glass only has an edge falloff and a little light leaking along the seal.
export function expose(p,tube,lit,scan){
  const pixels=p.ctx.getImageData(0,0,p.w,p.h),out=pixels.data;
  const src=tube?out.slice():out;
  for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++){
    const i=(y*p.w+x)*4;
    const edge=Math.min(x,p.w-x-1,y,p.h-y-1);
    const corners=((x-80)/80)**2+((y-42)/42)**2;
    if(tube){
      const halo=edge?Math.max(0,(src[i-3]+src[i+5]+src[i-p.w*4+1]+src[i+p.w*4+1])/4-src[i+1]):0;
      const v=(1-corners*.055)*(scan&&y%2?.87:1);
      out[i]=src[i]*v+halo*.05;out[i+1]=src[i+1]*v+halo*.19;out[i+2]=src[i+2]*v+halo*.06;
    }else{
      const v=1-.052*corners-.21*Math.max(0,1-edge/4);
      for(let j=0;j<3;j++)out[i+j]=src[i+j]*v;
      if(lit&&edge<5)out[i+1]+=(5-edge)*5;
    }
  }
  p.ctx.putImageData(pixels,0,0);
}
export function display(p,s,profile){
  const c=profile.screen==='s2'&&profile.lcd!=null?nightLCD(profile):glass[profile.screen];
  const tube=profile.screen==='s1';
  p.clear(c.bg);header(p,s,c,tube);page(p,s,c,tube);
  expose(p,tube,profile.screen==='s3',profile.scan);
}

export function legend(word){
  const p=art(19,37);
  p.clear('#382919');
  for(const [i,ch] of [...word].entries())p.print(ch,2,2+i*17,'#ffedbc','terminal');
  return p;
}
