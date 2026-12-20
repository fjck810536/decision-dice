// Work entirely in CSS coordinates until a hit on the actual glass. Don't
// quantise to a framebuffer pixel or multiply the pointer by devicePixelRatio.
export function coordinates(rect,event){
  return [(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height];
}
export function onPanel(uv,width,height){
  return uv?{x:uv.x*width,y:(1-uv.y)*height}:null;
}

// Delta from pickup keeps the lever stationary on first contact, even when
// pulling on the shaft. Invert a sampled projection to follow the grip's arc.
export function linkage(x,y,track){
  const length=track.at(-1)-track[0];
  let dragged=false,latched=false;
  return {sample(px,py){
    if(Math.hypot(px-x,py-y)>6)dragged=true;
    const f=Math.max(0,Math.min(1,(py-y)/length));
    const click=!latched&&f>=.85;
    latched||=click;
    const point=track[0]+length*(f+.075*f*(1-f));
    const i=Math.max(1,track.findIndex(v=>v>=point));
    const t=(point-track[i-1])/(track[i]-track[i-1]);
    return {dragged,latched,click,position:latched?1:(i-1+t)/(track.length-1)};
  }};
}

// 'direction' is the allowed finger direction. A vertical start never steals
// the gesture later. Use recent samples only, so a pause cancels a flick.
export function sweep(event,width,direction){
  let axis=0;
  const samples=[event];
  return next=>{
    const dx=(next.clientX-event.clientX)*direction;
    const dy=Math.abs(next.clientY-event.clientY);
    if(!axis&&Math.max(Math.abs(dx),dy)>10)axis=Math.abs(dx)>1.3*dy?1:-1;
    samples.push(next);
    while(samples.length>1&&next.timeStamp-samples[0].timeStamp>100)samples.shift();
    if(axis!==1)return null;
    const speed=direction*(next.clientX-samples[0].clientX)/Math.max(1,next.timeStamp-samples[0].timeStamp);
    return {progress:dx<0?-.045*Math.tanh(-dx/(.18*width)):Math.min(1,dx/width),
      commit:dx>width*.25||(dx>32&&speed>.55)};
  };
}
