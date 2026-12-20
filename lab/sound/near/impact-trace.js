// Observe the solver after each fixed step. No changes to forces, feeder,
// random numbers, materials, renderer or outcome. Keep only acoustic events.
export function observeRoll(engine,emit,capture=true){
  const physics=engine.physicsWorld;
  let world,start,index=0;
  const history=new Map(),recent=[],trace=capture?[]:null;
  function step(){
    const at=Math.round((world.stepnumber-start)*1000/60);
    const pairs=new Map();
    for(const c of world.contacts){
      if(!c.enabled||c.multiplier<=0)continue;
      const a=c.bi.material===physics.dieMaterial?c.bi:c.bj,b=a===c.bi?c.bj:c.bi;
      const key=a.id<b.id?a.id+':'+b.id:b.id+':'+a.id;
      // Sum the normal impulse at all corners of a single contacting face.
      if(!pairs.has(key))pairs.set(key,{a,b,key,j:0});
      pairs.get(key).j+=c.multiplier*world.dt;
    }
    const hits=[];
    for(const {a,b,key,j} of pairs.values()){
      const other=b.material===physics.dieMaterial;
      if(!other&&b.position.y>physics.cage.ceilingY)continue;
      const floor=!other&&b.position.y<physics.cage.floorY;
      const last=history.get(key);
      const impulse=j-(last&&at-last.seen<=21?Math.min(last.j,1.6):0);
      const rolling=floor&&last&&impulse<2.65;
      const kind=other?'pair':floor?rolling?'roll':'floor':'rim';
      const cutoff=rolling?.28:other?.39:.52;
      const prior=last?.hit??-Infinity;
      history.set(key,{j,seen:at,hit:prior});
      if(impulse<cutoff||at-prior<(rolling?44:31))continue;
      const x=other?(a.position.x+b.position.x)/2:a.position.x;
      hits.push({key,kind,j:impulse,pan:Math.max(-1,Math.min(1,x/physics.cage.halfWidth))});
    }
    while(recent.length&&at-recent[0]>=100)recent.shift();
    // Up to two distinct impacts per step and five per 100 ms, strongest first.
    hits.sort((a,b)=>b.j-a.j);
    for(const h of hits.slice(0,Math.min(2,5-recent.length))){
      history.get(h.key).hit=at;
      const note={at,kind:h.kind,power:+Math.min(h.j,16).toFixed(2),
        pan:+h.pan.toFixed(2),density:recent.length};
      trace?.push(note);recent.push(at);
      emit(note,index++);
    }
  }
  return {
    trace,
    frame(){
      // DiceEngine resets its Cannon world on roll. The first progress callback
      // happens during free fall, well before the first desk contact.
      if(world)return;
      world=physics.world;start=world.stepnumber;
      world.addEventListener('postStep',step);
    },
    stop(){world?.removeEventListener('postStep',step);}
  };
}
