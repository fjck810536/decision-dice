// Normalised travel and activation are separate from the toy's action.
export function pullGesture(x,y,length){
  let dragged=false,latched=false;
  function sample(px,py){
    if(Math.hypot(px-x,py-y)>6)dragged=true;
    const distance=Math.max(0,Math.min(1,(py-y)/length));
    const click=!latched&&distance>=.85;
    latched||=click;
    return {dragged,latched,click,position:latched?1:distance*(1.18-.18*distance)};
  }
  return {sample};
}

export function bindLeaves(area,{go,preview,cancel}){
  let start;
  area.addEventListener('pointerdown',e=>{
    if(start||!e.isPrimary||e.button!==0||e.target.closest('input,textarea'))return;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  area.addEventListener('pointermove',e=>{
    if(start?.id!==e.pointerId)return;
    const x=e.clientX-start.x,y=e.clientY-start.y;
    if(!start.axis){
      if(Math.hypot(x,y)<9)return;
      start.axis=Math.abs(x)>Math.abs(y)*1.2?'x':'y';
      if(start.axis==='x')area.setPointerCapture(e.pointerId);
    }
    if(start.axis==='x')preview(x);
  });
  function end(e){
    if(start?.id!==e.pointerId)return;
    const x=e.clientX-start.x,axis=start.axis;
    start=null;
    if(axis!=='x')return;
    if(e.type==='pointerup'&&Math.abs(x)>Math.min(62,area.clientWidth*.18))go(x<0?1:-1);
    else cancel();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(type,end);
  window.addEventListener('pointerup',end);
  window.addEventListener('blur',()=>{start=null;cancel();});
}
