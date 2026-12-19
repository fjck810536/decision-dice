import {raster} from './raster.js';

// Keep the DOM name and pointer target independent of the printed silhouette.
export function mark(element,p,text){
  const caption=document.createElement('span');
  caption.className='spoken';caption.textContent=text;
  p.canvas.setAttribute('aria-hidden','true');
  element.replaceChildren(p.canvas,caption);
}
export function fallbackNotice(element){
  const p=raster(246,52);
  p.ctx.font='16px sans-serif';p.ctx.fillStyle='#95d698';
  const text=element.textContent;
  p.ctx.fillText(text.slice(0,11),6,18);p.ctx.fillText(text.slice(11),6,40);
  const data=p.ctx.getImageData(0,0,p.w,p.h);
  for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>90?255:0;
  p.ctx.putImageData(data,0,0);mark(element,p,text);
}
export function phosphor(type){
  function arrow(direction,color){
    const p=raster(12,16);
    const coords=direction==='down'?[[0,5],[10,5],[5,11]]:[[2,2],[9,8],[2,14]];
    p.poly(coords.map(([x,y])=>[direction==='left'?11-x:x,y]),color,1,true);
    p.canvas.className='pointer '+direction;p.canvas.setAttribute('aria-hidden','true');
    return p.canvas;
  }
  function cue(el,text,dir='',gap=2){
    const glow=document.body.dataset.glow||'g1';
    const color={g1:'#93cf91',g2:'#a4ffad',g3:'#85f59f'}[glow];
    const lines=type.layout(text,256,4,gap);
    const p=raster(Math.max(1,...lines.map(l=>l.w-gap))+4,lines.length*21-1);
    type.draw(p,lines,p.w/2,2,color,{align:'center',gap,lead:21});
    if(glow==='g3'){
      const ctx=p.ctx;
      ctx.globalAlpha=.34;ctx.drawImage(p.canvas,1,1);ctx.globalAlpha=1;
      for(let i=10;i<p.w;i+=19)ctx.clearRect(i,4+i%11,1,2);
      ctx.drawImage(p.canvas,0,13,p.w,1,1,13,p.w,1);
    }
    mark(el,p,text);
    el.classList.add('cue');
    if(dir)el[dir==='right'?'append':'prepend'](arrow(dir,color));
    el.dataset.lightMode=glow;
    el.dataset.direction=dir;
    el.dataset.gap=gap;
  }
  function set(mode){
    const light=['g1','g2','g3'].includes(mode)?mode:'g1';
    document.body.dataset.glow=light;
    for(const el of document.querySelectorAll('.cue[data-light-mode]')){
      cue(el,el.textContent,el.dataset.direction,+el.dataset.gap);
    }
    for(const b of document.querySelectorAll('[data-light]'))b.setAttribute('aria-pressed',b.dataset.light===light);
  }
  return {cue,set};
}
