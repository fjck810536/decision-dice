import {raster,randomStream} from '../kit/raster.js';
import {bindTravel} from '../kit/travel.js';

// Small pixel bench, driven by the same linkage as the full-size handle.
export function lever(host,type,say,sound){
  const p=raster(300,192);
  const {box,line,poly,oval,canvas}=p;
  const button=document.createElement('button');
  button.setAttribute('aria-label','拉動紅色握把');
  const frame=document.createElement('div');
  frame.className='linkage';canvas.setAttribute('aria-hidden','true');
  host.append(frame);frame.append(canvas,button);
  const ink='#191b16',light='#ead9a8',dark='#514735',green='#bfee8a';
  function bevel(x,y,w,h,c,a,b,n=2){
    box(x,y,w,h,c);
    for(let i=0;i<n;i++){
      line(x+i,y+i,x+w-i-1,y+i,a);line(x+i,y+i,x+i,y+h-i-1,a);
      line(x+w-i-1,y+i,x+w-i-1,y+h-i-1,b);line(x+i,y+h-i-1,x+w-i-1,y+h-i-1,b);
    }
  }
  function bolt(x,y,i){
    oval(x,y,4,4,'#6f624b',1,true);oval(x,y-1,3,3,'#e1cf9f',1,true);
    line(x-2,y-1+i,x+2,y-1-i,dark,2);
  }
  let count=0;
  function paint(f){
    p.clear();const seed=randomStream(47);
    for(let i=0;i<3;i++)box(52-3*i,26+2*i,205+5*i,145,'#030b0a74');
    bevel(45,21,209,151,dark,'#ac9164','#0b100e',3);
    bevel(44,17,209,147,'#a8986b','#f4e2b0','#79684a',3);
    bevel(48,21,201,139,'#cebd8b','#dacd99','#a58f66',1);
    for(let i=0;i<2400;i++)box(49+seed()*198,22+seed()*135,1+seed()**7*4,1,seed()<.6?'#6b442021':'#fff7cd3b');
    line(165,22,165,158,'#807252');line(166,22,166,158,light);
    for(const x of [55,241])for(const y of [29,152])bolt(x,y,x===55?-1:1);
    type.write(p,'行程試驗',68,26,ink,{gap:2});type.write(p,'01',141,26,'#863b22');
    bevel(62,48,94,68,'#383929','#80704c',light,2);
    bevel(66,52,86,59,'#1b3326','#111912','#6b6445');
    const n=String(Math.round(f*100)).padStart(3,'0');
    type.write(p,n,76,56,green,{scale:2,gap:1});
    type.write(p,'%',133,69,green);
    for(let i=0;i<18;i++)box(74+i*4,93,3,10,i<Math.round(18*f)?green:'#39553e');
    for(let j=0;j<28;j++)box(69,54+j*2,80,1,'#0f1a1521');
    poly([[69,54],[149,54],[149,57],[69,75]],'#f7ffdd10',1,true);
    for(let i=0;i<6;i++)bevel(65,123+i*4,42,3,'#4f3d2a','#726043','#f0ddb0',1);
    bevel(115,122,41,25,'#353128','#8a7c59',light,1);
    type.write(p,String(count%1000).padStart(3,'0'),121,126,light,{gap:2});
    bevel(187,32,40,115,'#776749','#443829',light);
    bevel(192,36,30,106,'#2a2b22','#0a0d09','#9c845b');
    for(let i=0;i<5;i++)box(201+i*2,41,2,96,['#111712','#443c2e','#98886c','#43392d','#181916'][i]);
    for(let j=0;j<=10;j++)box(179-(j%5?0:4),48+j*8,j%5?5:9,1,dark);
    poly([[168,111],[176,116],[168,121]],'#a62d13',1,true);
    poly([[238,111],[230,116],[238,121]],'#a62d13',1,true);
    const y=Math.round(48+80*f);
    box(176,y-7,66,32,'#37201466');bevel(177,y-10,61,28,'#37271d','#86714c',ink);
    for(let i=0;i<2;i++)bevel(172+i*62,y-10,8,23,'#b5a783','#f8e8ba','#665639');
    bevel(177,y-13,61,29,'#681d14','#ff8c4c','#331810',2);
    bevel(179,y-12,57,24,'#bd3518','#ff7845','#852516',1);
    box(182,y-8,51,16,'#db4417');box(182,y-8,51,2,'#ff9c5f');
    box(185,y-7,16,1,'#ffe9a7');
    for(let i=0;i<8;i++){
      box(188+i*5,y-3,2,8,'#982d13');box(189+i*5,y-3,1,7,'#ff892e');
    }
    p.ctx.save();p.ctx.beginPath();p.ctx.rect(46,18,205,143);p.ctx.clip();
    p.wear(8,80,'#ffe4ab55');p.ctx.restore();
    button.style.top=(y/192*100)+'%';
  }
  paint(0);
  const stop=bindTravel(button,{length:()=>canvas.getBoundingClientRect().height*80/192,
    move:paint,engage(){sound('arm','lock');say('已落榫，放手才計次');},
    release(ok){
      if(!host.isConnected)return;
      sound('arm',ok?'release':'cancel');
      if(ok)count++;
      paint(0);say((ok?'已計入':'已取消')+'　累計 '+count+' 次');
    }});
  return stop;
}
