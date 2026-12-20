import {raster} from '../../kit/raster.js';
import {dotType} from '../../kit/dot-type.js';

const ink='#caefa1',dim='#699158',dark='#14291c',lit='#f5b16c';
export async function heading(el){
  const type=await dotType(new URL('../../machine/type/terminal-spool.bin',import.meta.url));
  const p=raster(99,17);
  type.write(p,el.textContent,0,0,ink,{gap:4});
  el.setAttribute('aria-label',el.textContent);
  el.replaceChildren(p.canvas);p.canvas.style.height='1.1em';
}

export function schematic(canvas,id){
  const p=raster(124,88);
  const rect=(x,y,w,h,c=ink,fill=dark)=>{
    p.box(x,y,w,h,c);p.box(x+2,y+2,w-4,h-4,fill);
  };
  const plus=(x,y)=>{p.box(x-3,y,7,1,dim);p.box(x,y-3,1,7,dim);};
  for(const x of [4,119])for(const y of [5,81])plus(x,y);
  if(['floor','pair','rim','roll','dice'].includes(id)){
    const die=(x,y,r)=>{
      for(const s of [-1,1]){
        const dx=x+s*r;
        p.line(x,y-r,dx,y-r/2,ink,2);p.line(x,y,dx,y-r/2,ink,2);
        p.line(dx,y-r/2,dx,y+r/2,ink,2);p.line(x,y+r,dx,y+r/2,ink,2);
        for(let i=0;i<(s===1?3:2);i++)p.box(x+s*(r/2+(i-1)*4)-1,y+2+i*4,3,3,ink);
      }
      p.line(x,y,x,y+r,ink,2);p.box(x-2,y-r/2-2,5,5,lit);
    };
    p.box(13,74,98,2,dim);
    if(id==='pair'||id==='dice'){
      die(35,41,20);die(86,37,22);
      for(const x of [53,62,72])p.line(61,30,x,18,lit,2);
    }else if(id==='roll'){
      for(const x of [20,38,57])p.line(x-4,72,x+7,65,lit,2);
      die(86,52,20);p.line(24,34,53,44,dim,2);p.line(37,22,66,32,dim,2);
    }else if(id==='rim'){
      die(69,43,20);rect(98,12,7,62,dim);
      for(const y of [26,43,56])p.line(92,42,96,y,lit,2);
    }else{
      die(62,37,22);
      for(const x of [46,62,78])p.line(62,63,x,70,lit,2);
    }
  }else if(id==='paper'){
    for(let i=3;i>=0;i--)rect(33+i*4,12+i*3,49,57,i?dim:ink);
    for(let i=0;i<7;i++)p.box(39+i*6,16,3,2,dim);
    p.box(42,24,20,5,lit);
    for(let i=0;i<4;i++)p.box(42,36+i*6,[28,23,17,29][i],2,dim);
    p.line(70,66,79,57,ink,2);
  }else if(id==='set'){
    rect(15,20,94,48,dim);rect(19,16,86,46);
    p.oval(39,38,12,12,ink,2);p.line(39,38,45,30,lit,2);
    rect(59,26,34,7,dim);rect(59,39,11,12,ink,dim);rect(77,39,16,12,lit,lit);
    for(let i=0;i<5;i++)p.box(27+i*7,70,4,2,dim);
  }else if(id==='print'){
    rect(24,31,77,35,dim);rect(29,27,67,34);
    rect(38,8,49,26,dim);rect(32,31,60,6);
    p.box(76,42,7,3,lit);p.box(85,42,4,3,dim);p.box(36,48,53,6,dim);
    rect(39,50,45,31,ink,ink);
    for(const i of [0,1,2])p.box(44,55+4*i,17+i*6,1,dark);
    for(let x=44;x<80;x+=3)p.box(x,69,x%2+1,5,dark);
    for(let x=39;x<84;x+=4)p.box(x,79,2,2,dark);
  }else if(id==='arm'){
    rect(52,18,23,60,dim);rect(58,22,11,51,dim,'#071008');
    for(let i=0;i<9;i++)p.box(80,24+i*6,i%2?5:9,1,dim);
    p.oval(63,59,11,11,ink,2);rect(59,24,9,36,ink,dim);rect(36,12,54,18,ink,dim);
    rect(39,9,48,17,ink,lit);p.box(44,13,35,2,dark);
  }else if(id==='reel'){
    rect(13,17,97,55,dim);
    for(const x of [25,63]){
      rect(x,13,35,63,ink);
      for(const y of [19,23,27,61,65,69])p.box(x+7,y,22,1,dim);
      rect(x+9,32,17,24,lit);
      if(x===63)p.box(x+10,42,15,2,lit);else p.box(x+24,35,3,6,dark);
    }
    p.box(9,43,105,1,dim);p.box(12,42,9,3,lit);p.box(102,42,9,3,lit);
  }else if(id==='dial'){
    for(let i=0;i<26;i++){
      const a=i*.2-2.5;
      p.line(62+Math.round(33*Math.sin(a)),45-Math.round(33*Math.cos(a)),62+Math.round(37*Math.sin(a)),45-Math.round(37*Math.cos(a)),dim,2);
    }
    p.oval(62,48,26,27,dim,3);p.oval(62,43,26,26,ink,2);
    p.oval(62,43,20,20,dim,1);p.line(64,41,77,23,lit,4);
  }else if(id==='slide'){
    rect(15,31,95,30,dim);rect(20,38,84,13,ink);
    rect(66,23,26,42,ink,dim);
    for(let i=0;i<4;i++)p.box(71+i*5,29,2,27,dark);
    p.box(25,18,14,4,dim);p.box(80,12,14,4,lit);
  }else{
    for(const x of id==='big'?[62]:[41,83]){
      const w=id==='big'?66:30;
      rect(x-w/2-4,41,w+8,23,dim);rect(x-w/2,26,w,31,ink,dim);
      rect(x-w/2,20,w,26,ink,id==='big'?lit:dark);
      p.box(x-w/2+4,24,w-8,2,ink);
      if(id==='small'){p.box(x-7,33,14,2,lit);if(x===83)p.box(x-1,27,2,14,lit);}
    }
  }
  canvas.getContext('2d').drawImage(p.canvas,0,0);
}
export function scope(el,take,hidden,progress=0){
  const ctx=el.getContext('2d'),data=take?.buffer.getChannelData(0);
  ctx.clearRect(0,0,360,52);
  for(let i=0;i<360;i+=3){
    ctx.fillStyle=hidden?dim:i<progress*360?lit:ink;
    let h=1;
    if(!hidden&&data){
      const start=Math.floor(i*data.length/360),end=Math.floor((i+3)*data.length/360);
      for(let j=start;j<end;j++)h=Math.max(h,Math.round(24*Math.sqrt(Math.abs(data[j])/take.peak)));
    }else if(hidden)h=2+Math.round(5*(1+Math.sin(i*.16))*Math.sin(i*.04)**2);
    ctx.fillRect(i,26-h,2,h*2);
  }
}
