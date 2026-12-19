// The old console and its replay logic keep using SessionState. These two
// selector positions only replace the active pool, never the dice engine.
export function selector(session,kinds){
  let mixed=false;
  const banks=[];
  function swap(selected){
    banks[+mixed]={...session.diceCounts,selected,mod:session.diceModifier};
    mixed=!mixed;
    const next=banks[+mixed]||banks[0];
    for(const key of kinds)session.setDieCount(key,next[key]);
    session.setDiceModifier(next.mod);
    return {selected:next.selected,mixed};
  }
  function turn(selected,step){
    const next=(selected+step+kinds.length)%kinds.length;
    const count=session.diceCounts[kinds[selected]];
    if(!mixed){
      if(kinds[next]==='d100'&&count>25)return null;
      session.setDieCount(kinds[selected],0);
      session.setDieCount(kinds[next],count);
    }
    return next;
  }
  return {swap,turn};
}

export const canRoll=s=>s.total>0&&s.total<=50&&(s.phase==='setup'||s.phase==='result');
export function active(s,id){
  if(id==='fire')return canRoll(s);
  if(id==='paper')return s.phase==='result'||s.phase==='details';
  if(id==='query'||id==='screen')return ['setup','pool','result','details'].includes(s.phase);
  if(s.phase==='details')return id==='dial'&&s.roll.dice.length>3;
  return s.phase==='setup'||s.phase==='result';
}

// Lock the gesture after the initial slop. A tangent on the rim follows the
// shaft, while a stroke starting on the handle advances by CSS pixels.
export function grip(rect,startX,startY,stride,detents=7){
  const x0=rect.left+rect.width/2,y0=rect.top+rect.height/2;
  const sx=(startX-x0)*2/rect.width,sy=(startY-y0)*2/rect.height;
  let angle=Math.atan2(sy,sx),travel=0,steps=0,axis;
  return {
    tap:sx<-.07?-1:1,
    move(x,y){
      const dx=x-startX,dy=y-startY;
      if(!axis){
        if(Math.hypot(dx,dy)<6)return null;
        const tangent=Math.abs(sx*dy-sy*dx)>Math.abs(sx*dx+sy*dy);
        axis=Math.hypot(sx,sy)>.51&&tangent?'arc':Math.abs(dx)>Math.abs(dy)?'x':'y';
      }
      if(axis==='arc'){
        const a=Math.atan2((y-y0)/rect.height,(x-x0)/rect.width);
        travel+=Math.atan2(Math.sin(a-angle),Math.cos(a-angle))*detents/(2*Math.PI);
        angle=a;
      }else travel=(axis==='x'?dx:-dy)/stride;
      const offset=travel-steps;
      const delta=Math.abs(offset)<.7?0:Math.round(offset);
      steps+=delta;
      return delta;
    }
  };
}

export function movement(s){
  s.mixed=false;s.heat=0;s.depth={};s.lever=0;
  let power=false,energized=0,from=0,angle=s.turn,velocity=0;
  let last=performance.now();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  return (now,p)=>{
    const dt=Math.min(64,Math.max(0,now-last));
    last=now;
    const on=canRoll(s)&&!s.blocked;
    let changed=false;
    if(on!==power){
      power=on;energized=now;from=s.heat;changed=true;
    }
    const t=reduced.matches?1:Math.min(1,(now-energized)/(power?p.warm:p.cool));
    const heat=from+(Number(on)-from)*(power?t*t*(3-2*t):1-(1-t)**2);
    if(s.heat!==heat){s.heat=heat;changed=true;}
    for(const id of ['fire','query','dial','add','sub','up','down']){
      const was=s.depth[id]||0,down=s.pressed===id;
      const progress=reduced.matches?1:dt/(down?40:p.spring);
      const next=down?Math.min(1,was+progress):Math.max(0,was-progress);
      if(next!==was){s.depth[id]=next;changed=true;}
    }
    const lever=Number(s.mixed);
    if(lever!==s.lever){
      s.lever+=Math.sign(lever-s.lever)*Math.min(Math.abs(lever-s.lever),reduced.matches?1:dt/90);
      changed=true;
    }
    // Integrate the detent spring in short substeps, preserving direction at 6→0.
    const target=s.turnTarget;
    if(angle!==target||velocity){
      for(let left=dt;left>0;left-=4){
        const h=Math.min(left,4)/1000;
        velocity+=((target-angle)*2600-velocity*(31+p.damping*.72))*h;
        angle+=velocity*h;
      }
      if(reduced.matches||(Math.abs(target-angle)<.002&&Math.abs(velocity)<.04)){
        angle=target;velocity=0;
      }
      s.turn=angle;changed=true;
    }
    return changed;
  };
}
