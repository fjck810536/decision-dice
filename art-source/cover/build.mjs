// node art-source/cover/build.mjs   (or --raster after editing the SVG)
import {writeFile,readFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {shapes} from './strokes.mjs';
const letters='擲骰與選擇障礙輔助裝置';
const file=new URL('./signs.svg',import.meta.url);
const fixed=n=>Math.round(n*100)/100;
const path=points=>'<path d="M'+points.map(([x,y])=>fixed(x)+','+fixed(y)).join('L')+'Z"/>';
function stroke(line,face,gain,seed){
  let svg='';
  const wobble=(x,y)=>face==='b'?.23*Math.sin(x*5+y*11+seed):0;
  for(let i=0;i<line.length-2;i+=2){
    const [x,y,X,Y]=line.slice(i,i+4);
    const length=Math.hypot(Y-y,X-x);
    const dx=(X-x)/length,dy=(Y-y)/length;
    const heavy=Math.abs(dy),ming=face==='a',brush=face==='b';
    const weight=gain*(ming?2.15+heavy*3.72:brush?1.97+heavy*1.64:3.18+heavy*1.56);
    function vertex(end,side,pad){
      const w=weight/2*(brush?(end?.79:1.15):1);
      const a=end?X:x,b=end?Y:y;
      const length=pad*(brush?.67:1.1);
      return [a+dx*length-dy*w*side+wobble(a,b),b+dy*length+dx*w*side+wobble(b,a)];
    }
    svg+=path([vertex(0,-1,-1),vertex(0,1,-1),vertex(1,1,1),vertex(1,-1,brush?0:1)]);
    if(ming&&dy===0&&dx>0)svg+=path([[X-5.1,Y],[X-2.2,Y-3.9],[X+1.6,Y+.7],[X-3,Y+.7]]);
    if(ming&&dx===0&&dy>0)svg+=path([[x-3.7,y-1.6],[x+3.7,y-.8],[x,y+3.2]]);
    if(brush&&dx>0&&dy===0)svg+=path([[X-3,Y],[X-.5,Y-1.65],[X+1,Y+.2]]);
  }
  return svg;
}
// Compensate congested compartments without thinning the silhouette.
function optical(c,i){
  if(c==='擲'&&i>=3&&i<=8)return i>=7?.45:.74;
  if(c==='骰'&&i<3)return .78;
  if(c==='選'&&[3,4].includes(i))return .82;
  if(c==='礙'&&i>=4)return .79;
  if(c==='與'&&i>=3&&i<6)return .86;
  return 1;
}
if(!process.argv.includes('--raster')){
  const groups=['a','b','c'].map((face,row)=>[...letters].map((c,col)=>{
    const [,gain,lines]=shapes[c];
    const body=lines.map((line,i)=>stroke(line,face,gain*optical(c,i),i+col)).join('');
    return '<g id="'+face+'-'+c+'" transform="translate('+(col*52+2)+' '+(row*52+2)+')">'+body+'</g>';
  }).join('\n'));
  await writeFile(file,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 572 156" width="2288" height="624">\n'+groups.join('\n')+'\n</svg>\n');
}
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage();
  const png=await page.evaluate(async svg=>{
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=img.width;canvas.height=img.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    return canvas.toDataURL().split(',')[1];
  },await readFile(file,'utf8'));
  await writeFile(new URL('../../lab/machine/cover/signs.png',import.meta.url),Buffer.from(png,'base64'));
}finally{await browser.close();}
