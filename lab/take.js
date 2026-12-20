import { quantize } from './artwork.js';

// The engine owns randomness. This adapter records transforms, never mutates bodies,
// and paints both surfaces from one camera, including when the review clock stops.
export class Take {
  constructor(engine) {
    this.engine=engine;
    this.frames=[];
    this.duration=0;
    this.result=null;
  }

  async record(pool,modifier,onFrame) {
    const {engine}=this;
    let start;
    const sample=()=>{
      const t=engine.renderer.lastRenderAt;
      if(!t || t===this.frames.at(-1)?.t) return;
      start??=t;
      const poses=engine.feeder.records.map(({id,body,frozen})=>({
        id, frozen, body:{position:body.position.clone(),quaternion:body.quaternion.clone()}
      }));
      this.duration=t-start;
      this.frames.push({t,ms:this.duration,poses});
      onFrame();
    };
    const physics=await engine.roll({pool,onProgress:sample});
    sample();
    this.result={...physics,subtotal:physics.total,modifier,total:physics.total+modifier};
  }

  at(ms) {
    return this.frames.findLast(frame=>frame.ms<=ms) ?? this.frames[0];
  }

  paint(ms, surfaces, force=false) {
    const frame=this.at(ms);
    if (!frame || (!force && this.painted===frame))return;
    this.painted=frame;
    const r=this.engine.renderer;
    // Late arrivals must not be visible while scrubbing an earlier frame.
    r.records.forEach((entry,i)=>{
      const visible=i<frame.poses.length;
      r.meshById.get(entry.id).visible=visible;
    });
    // Keep playback off the live physics renderer's time base.
    r.sync(frame.poses);
    const shadow=r.sun.shadow.intensity, light=r.sun.intensity;
    // Use the highest required sample size. Resize the backing buffer only
    // when the setting changes, without resetting the engine's frame clock.
    const edge=Math.max(360,...surfaces.map(s=>s.params.resolution));
    if(r.canvas.width!==edge)r.renderer.setSize(edge,edge,false);
    try{
      let previous=null;
      for (const {canvas,params} of surfaces) {
        if(!canvas) continue;
        if(previous?.shadow!==params.shadow||previous?.light!==params.light){
          r.sun.shadow.intensity=params.shadow/100;
          r.sun.intensity=light*params.light/100;
          r.renderer.render(r.scene,r.camera);
          previous=params;
        }
        canvas.dataset.painted=String(frame.ms);
        const size=params.resolution;
        if(canvas.width!==size)canvas.width=canvas.height=size;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(r.canvas,0,0,size,size);
        quantize(ctx,params.tones);
      }
    }finally{
      r.sun.shadow.intensity=shadow;
      r.sun.intensity=light;
    }
  }
}

export const loadEngine=()=>import('../src/dice/engine.js');

export async function createTake(stage) {
  const {DiceEngine}=await loadEngine();
  const canvas=document.createElement('canvas');
  const engine=new DiceEngine({canvas,stage,rendererOptions:{internalWidth:360}});
  return new Take(engine);
}

export function release(take){
  if(!take)return;
  const r=take.engine.renderer;
  take.engine.dispose();
  r.renderer.forceContextLoss();
}
