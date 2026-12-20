import {art} from '../print.js';
import {nightLCD,expose,digits} from '../refine/display.js';
import {number,nameAt,poolText,signed} from './ledger.js';

// Player text has an open alphabet. Rasterise whole graphemes at print size
// and threshold coverage before putting them on glass or paper.
function writing(p,text,x,y,width,lines,size,ink){
  const stamp=art(width,lines*(size+1));
  const ctx=stamp.ctx;
  ctx.font='bold '+size+'px "Songti TC", "PingFang TC", serif';
  ctx.textBaseline='top';
  const chars=Array.from(new Intl.Segmenter('zh-Hant').segment(text),s=>s.segment);
  for(let row=0;row<lines&&chars.length;row++){
    let line='';
    while(chars.length&&ctx.measureText(line+chars[0]).width<=width)line+=chars.shift();
    if(chars.length&&row===lines-1){
      const units=Array.from(new Intl.Segmenter('zh-Hant').segment(line),s=>s.segment);
      while(units.length&&ctx.measureText(units.join('')+'…').width>width)units.pop();
      line=units.join('')+'…';
    }
    ctx.fillText(line,Math.round((width-ctx.measureText(line).width)/2),row*(size+1));
  }
  const data=ctx.getImageData(0,0,stamp.w,stamp.h).data;
  for(let i=3;i<data.length;i+=4)if(data[i]>93)p.dot(x+(i>>2)%width,y+Math.floor((i>>2)/width),ink);
}

export function plaque(dice=false){
  const p=art(220,26);
  p.clear('#253534');p.box(2,1,216,1,'#d2af61');p.box(2,24,216,1,'#d2af61');
  p.print(dice?'JC-88':'JC-89',10,6,'#ffad59','terminal',1,1);
  p.box(60,5,1,16,'#997659');
  p.print(dice?'擲骰裝置':'抽選決策裝置',134,5,'#ffe8a6','press',1,5,true);
  for(const x of [5,214])p.oval(x,13,2,2,'#bf9a5f');
  p.wear(829,44,'#381c1755');return p;
}

export function display(p,s,profile,write=writing){
  const c=nightLCD(profile);
  const rejected=s.phase==='reject';
  const visible=['number','name','printing','result'].includes(s.phase);
  const count=number(s.count);
  p.clear(c.bg);
  p.print('抽選',4,1,c.ink);
  p.print(s.mixed?'滾輪':s.kind,155-(s.mixed?32:s.kind.length*8),1,c.ink);
  p.line(3,17,156,17,c.dim);
  if(rejected||visible){
    p.print(rejected?'不計':'中選',12,29,c.ink);
    digits(p,number(rejected?s.raw:s.index),82,21,2,c);
  }else{
    digits(p,count,25,21,2,c);
    p.print('選一',79,29,c.ink,'press',1,5);
  }
  p.box(0,60,160,24,c.strip);p.line(1,60,158,60,c.dim);
  if(['name','result','printing'].includes(s.phase)){
    write(p,s.label,4,63,152,1,16,c.ink);
  }else{
    const message=s.reading?'查詢':rejected?'不計  重擲':s.phase==='rolling'?'抽選中':s.phase==='number'?'中選號碼':'拉動拉桿';
    p.print(message,80,64,c.ink,'terminal',1,2,true);
    if(s.blink&&s.phase==='setup')p.poly([[24,66],[31,72],[24,78]],c.ink,1,true);
  }
  expose(p,false,false,false);
}

export function letterhead(text,seed){
  const logo=art(86,18);
  logo.print(text,43,1,'#99442659','press',1,5,true);
  logo.print(text,42,1,'#36200f','press',1,5,true);
  logo.wear(521+seed,28,'#f8e9bd6a');
  return logo.canvas;
}

export function receipt(entry){
  const {setup:s,serial}=entry,dice=s.kind==='dice';
  const p=art(152,182),ink='#311c0f',red='#a12416';
  p.clear('#ffedbc');
  p.print('吉成電機',76,4,ink,'press',1,4,true);
  p.print(dice?'擲骰單':'抽選單',6,23,ink);
  p.print('NO.'+number(serial,4),86,23,red);
  for(let x=3;x<150;x+=6){p.box(x,41,4,1,ink);p.box(x,139,4,1,ink);}
  if(dice){
    const pool=poolText(s.pool);
    p.print(pool.length>17?pool.slice(0,14)+'...':pool,76,44,ink,'terminal',1,0,true);
    p.print('小計',8,63,ink);p.print(String(entry.subtotal).padStart(4),103,63,ink);
    p.print('調整',8,81,ink);p.print(signed(s.mod).padStart(4),103,81,ink);
    p.print(String(entry.total),76,101,red,'press',2,2,true);
  }else{
    p.print(s.count+'選一',6,46,ink);p.print(s.method==='slot'?'滾輪':'骰子',112,46,ink);
    p.print('第',30,76,ink);p.print('號',106,76,ink);
    p.print(number(entry.mappedIndex),76,66,red,'press',2,3,true);
    writing(p,nameAt(s,entry.mappedIndex),5,103,142,2,16,ink);
  }
  p.print('吉凶自負',76,142,ink,'terminal',1,2,true);
  p.print('查看明細',76,162,red,'press',1,4,true);
  p.wear(227+serial,390,'#31150925');
  return p;
}
