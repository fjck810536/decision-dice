import press from './type/press.json';
import terminal from './type/terminal.json';
import micro from './type/micro.json';
import {raster,randomStream} from '../kit/raster.js';

export const art=(w,h,options)=>raster(w,h,{press,terminal,micro},options);
export const title='擲骰與選擇障礙輔助裝置';
export const signed=n=>n>=0?'+'+n:String(n);

export function plaque(clean=false){
  const p=art(224,26);
  const top=[4,4,5,4,3,4,4,5,4,4,3];
  const left=[12,31,49,67,86,105,123,143,161,180,198];
  p.clear('#192e29');
  p.box(2,1,220,1,'#f0ba65');p.box(2,24,220,1,'#be9450');
  [...title].forEach((c,i)=>{
    if(!clean)p.print(c,left[i]-1,top[i]+1,'#8b3b23','press');
    p.print(c,left[i],top[i],i===2?'#ff9940':'#ffe49c','press');
  });
  if(!clean)for(const [x,y] of [[13,9],[39,4],[89,6],[143,17],[192,10],[205,16]]){
    p.dot(x,y,'#243029');
  }
  for(const x of [5,218])p.oval(x,12,2,2,'#d29742');
  p.wear(832,clean?24:114,'#1c191288');
  return p;
}
export function sticker(text,ink,paper='#e6c884',font='press',gap=0){
  const n=[...text].reduce((w,c)=>w+({press,terminal,micro}[font][c]?.[0]||16)+gap,0);
  const p=art(n+6,font==='micro'?15:20);
  p.clear(paper);
  p.print(text,3,2,ink,font,1,gap);
  return p;
}
export function repair(neutral=false){
  const p=art(62,65);
  p.clear('#efdbac');
  p.box(0,0,62,18,'#bb3925');
  p.print('檢查合格',5,3,'#ffe8bc','micro');
  p.print('87.06',8,22,'#2a2933','terminal');
  p.line(3,37,57,37,'#982616');
  p.print(neutral?'合格':'吉成',6,42,'#ad3222','press');
  p.oval(46,48,13,14,'#bd3924',2);
  p.print('修',39,40,'#af3619','press');
  p.poly([[0,55],[0,64],[9,64]],'#865d38',1,true);
  p.wear(15,155,'#58351166');
  return p;
}
export function paperTexture(){
  const p=art(128,256);
  p.clear('#b59d74');
  p.box(8,8,112,29,'#7b2e26');
  p.print('電機服務單',19,14,'#ebd2a0','press',1,2);
  p.print('NO. 008753',10,41,'#54371f','micro',1,2);
  for(let i=0;i<13;i++){
    p.line(8,59+i*14,120,59+i*14,'#754833');
    p.box(10,63+i*14,12+i%4*6,4,'#62483577');
  }
  for(const x of [8,45,88,120])p.line(x,59,x,227,'#724431');
  p.wear(88,560,'#53221233');
  return p;
}
export function felt(){
  const p=art(256,256);
  p.clear('#0a5045');
  for(let i=8;i<256;i+=12){
    p.box(i,0,1,256,'#122b2838');
    p.box(0,i,256,1,'#14252938');
  }
  const gold='#bb9a54',dull='#7e814f';
  for(const radius of [113,109,98,76,73])p.oval(128,128,radius,radius,radius===109?gold:dull);
  for(let i=0;i<72;i++){
    const a=Math.PI*i/36;
    const polar=r=>[128+Math.sin(a)*r,128+Math.cos(a)*r];
    p.line(...polar(105),...polar(i%3?103:99),gold,i%3?1:2);
    if(i%6===0)p.poly([polar(80),[...polar(92)].map((n,k)=>n+5*[Math.cos(a),-Math.sin(a)][k]),
      polar(96),[...polar(92)].map((n,k)=>n-5*[Math.cos(a),-Math.sin(a)][k])],gold,1,true);
  }
  for(let i=0;i<4;i++){
    const x=i%2?233:23,y=i>1?233:23;
    p.poly([[x-12,y],[x-3,y-3],[x,y-13],[x+3,y-3],[x+11,y],[x+3,y+3],[x,y+12],[x-3,y+3]],gold,1,true);
  }
  p.print('J C    8 8',128,222,'#c0aa6c','micro',1,1,true);
  p.wear(154,5300,'#02282055');p.wear(48,2400,'#a3aa682e');
  return p;
}
export function desk(){
  const p=art(256,256);
  const r=randomStream(74);
  p.clear('#633421');
  for(let i=0;i<1800;i++){
    const x=r()*256,y=r()*256;
    p.line(x,y,x+Math.floor(90*r()),y-1,r()>.6?'#c179402a':'#1d10092d');
  }
  for(const y of [1,63,127,191]){
    p.box(0,y,256,2,'#25140d');p.box(0,y+2,256,1,'#905025');
  }
  for(let i=0;i<45;i++){
    const x=r()*256,y=r()*256;
    p.line(x,y,x+r()*14-7,y+r()*22-11,'#f8c8844a');
  }
  p.oval(52,156,26,26,'#140b073c',2);
  return p;
}
export function patina(){
  const p=art(128,128);
  p.clear('#f8f5e5');
  p.wear(77,1360,'#45231726');p.wear(9,520,'#ffffff8a');
  const rand=randomStream(471);
  for(let i=0;i<65;i++){
    const x=rand()*128,y=rand()*128;
    p.line(x,y,x+rand()*5,y+rand()*5,'#64392550');
  }
  for(let i=0;i<4;i++){
    p.box(i,0,1,128,'#35170023');p.box(0,i,128,1,'#35170023');
  }
  return p;
}
const teal='#1dffdc',blue='#143388',white='#ffface',orange='#ffac46';
function windowBar(p,s,paint,ink,bar){
  const line=paint?'#161447':white;
  const busy=['rolling','printing','individual','sum'].includes(s.phase);
  p.box(1,1,158,15,bar);
  const glyph=busy?['1111111','0100010','0111110','0011100','0001000','0010100','0100010','0111110','1111111']
    :['1111110','1010011','1010011','1000001','1111111','1000001','1011101','1000001','1111111'];
  glyph.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==='1')p.dot(5+x,4+y,line);}));
  p.print(paint?'DICE.EXE':'JC-DOS V2.1',16,2,line,'micro');
  if(paint){
    for(const x of [126,143]){
      p.box(x,2,14,13,'#1d1f3b');p.box(x,2,13,12,'#fffef5');p.box(x+1,3,12,11,'#999ab7');
    }
    p.box(129,10,8,2,line);
    p.line(147,5,153,11,line,2);p.line(153,5,147,11,line,2);
  }else{
    p.print('88',137,2,ink,'micro');
    for(let j=0;j<7;j++){
      const active=s.phase==='boot'?j<s.boot*2:busy?j%2===Number(s.blink):s.counts[j];
      p.box(94+j*5,6,3,6,active?ink:'#345488');
    }
  }
  p.line(0,16,159,16,ink);
}
export function icon(p,type,x,y,teal='#1dffdc',white='#ffface'){
  const line=(a,b,c,d)=>p.line(x+a,y+b,x+c,y+d,teal,2);
  const box=(dx)=>p.poly([[x-12+dx,y-14],[x+12+dx,y-14],[x+12+dx,y+12],[x-12+dx,y+13]],teal,2);
  const diamond=dx=>p.poly([[x+dx,y-16],[x+14+dx,y-2],[x+dx+1,y+15],[x+dx-13,y-2]],teal,2);
  if(type==='D6'||type==='D3'){
    box(0);
    if(type==='D6')for(const i of [-6,6])for(const j of [-7,0,7])p.dot(x+i,y+j,white,3);
    else {line(-6,-7,6,6);line(-6,6,6,-7);}
  }else if(type==='D4'){
    p.poly([[x,y-16],[x+15,y+11],[x-15,y+11]],teal,2);line(0,-12,4,11);
  }else if(type==='D20'){
    p.poly([[x,y-17],[x+15,y-9],[x+15,y+8],[x,y+17],[x-15,y+8],[x-15,y-9]],teal,2);
    line(-15,-9,15,-9);line(-15,-9,0,17);line(15,-9,0,17);line(-15,8,15,8);
  }else{
    diamond(type==='D100'?-7:0);
    if(type==='D100')diamond(6);
    if(type==='D8')line(-13,-2,14,-2);
    else {line(-11,-3,1,6);line(1,6,13,-3);line(1,6,1,15);}
  }
}
export function display(p,s,variant){
  const paint=variant==='c3',mono=variant==='c1';
  const ink=mono?'#c9ff67':teal,bar=paint?'#d9dff2':mono?'#0e5847':blue;
  p.clear(paint?'#171b66':mono?'#042723':'#06163a');
  windowBar(p,s,paint,ink,bar);
  if(s.phase==='boot'){
    ['吉成電機 88','RAM OK','啟動中...'].slice(0,s.boot).forEach((v,i)=>p.print(v,8,20+i*18,ink));
    return;
  }
  const {kind,count,mod,phase,roll}=s;
  if(phase==='pool'){
    const items=['D3','D4','D6','D8','D10','D20','D100','+/-'];
    items.forEach((id,i)=>{
      const x=i<4?4:83,y=18+i%4*16;
      const n=i===7?signed(mod):'x'+s.counts[i];
      p.print(id,x,y,ink);
      p.print(n,x+38,y,n==='x0'?'#828dac':white);
    });
    return;
  }
  if(phase==='individual'||phase==='sum'||phase==='result'||phase==='printing'||phase==='details'){
    const faces=roll.dice;
    if(phase==='details'){
      const start=s.page*3;
      for(const [i,d] of faces.slice(start,start+3).entries()){
        const parts=d.componentResults;
        const hint=parts?String(parts[0].displayValue).padStart(2,'0')+'+'+parts[1].digit:'';
        p.print(d.type.toUpperCase()+' '+hint,6,19+i*16,ink);
        p.print(String(d.value).padStart(3,' '),124,19+i*16,white);
      }
      p.print('明細 '+(s.page+1)+'/'+Math.ceil(faces.length/3),4,69,orange,'micro');
      return;
    }
    if(phase==='individual'){
      p.print('點數',5,20,ink);
      const start=s.batch*5;
      p.print(faces.slice(start,start+5).map(d=>d.value).join(' '),4,41,white);
    }else{
      p.print(phase==='sum'?'小計':'合計',5,26,ink);
      p.print(String(phase==='sum'?roll.subtotal:roll.total),100,21,white,'press',2,2,true);
    }
    p.print(phase==='printing'?'列印中...':phase==='result'?'再擲一次':phase==='sum'?'調整 '+signed(mod):'讀取...',7,63,orange);
    return;
  }
  const x=kind==='D100'?43:52,gap=kind==='D100'?0:1;
  if(paint){
    p.box(1,17,158,41,'#303487');
    p.box(2,18,39,39,'#bfc0d1');p.box(4,20,37,37,'#0c1949');
    p.box(108,20,50,36,'#080f3b');
    p.print(kind,x+2,24,'#da6193','press',2,gap);
  }
  icon(p,kind,paint||kind==='D100'?21:26,39);
  p.print(kind,x,22,white,'press',2,gap);
  p.print('x'+String(count).padStart(2,'0'),110,25,ink,'terminal',2);
  p.line(4,58,155,58,ink);
  p.print('調整'+signed(mod),4,62,white);
  const msg=s.warning||(phase==='rolling'?'運作中':phase==='ready'?'請擲骰':count?'確認':'請增加');
  p.print(msg,153-msg.length*16,62,orange);
  if(s.blink)p.poly([[79,65],[86,70],[79,75]],orange,1,true);
  if(paint){
    const cursor=[[29,42],[30,58],[34,54],[38,60],[41,57],[37,52],[43,51]];
    p.poly(cursor.map(([x,y])=>[x+1,y+2]),'#0f1325',2,true);
    p.poly(cursor,white,1,true);
  }
}
export function receipt(roll){
  const p=art(128,148);
  p.clear('#ffedbc');
  const ink='#311c0f',red='#ab2314';
  p.print('吉成電機',64,7,ink,'press',1,3,true);
  for(let x=4;x<125;x+=5){p.box(x,26,3,1,ink);p.box(x,110,3,1,ink);}
  p.print('小計',7,31,ink);
  p.print(String(roll.subtotal).padStart(5,' '),78,31,ink);
  p.print('調整',7,51,ink);
  p.print(signed(roll.modifier).padStart(4,' '),86,51,ink);
  p.print(String(roll.total),64,71,red,'press',2,2,true);
  p.print('吉凶自負',64,117,ink,'terminal',1,3,true);
  p.print('JC-88',64,135,red,'micro',1,1,true);
  p.wear(227,470,'#31150925');
  return p;
}
