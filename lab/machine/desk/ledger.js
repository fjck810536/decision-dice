import {SessionState} from '../../../src/state/session-state.js';
import {DecisionEngine} from '../../../src/choice/decision-engine.js';
import {selector} from '../controls/operation.js';

export const planFor=new DecisionEngine();
export const kinds=Object.keys(new SessionState().diceCounts);
export const number=(n,digits=2)=>String(n).padStart(digits,'0');
export const signed=n=>n<0?String(n):'+'+n;
export const nameAt=(settings,i)=>settings.names[i-1]?.trim()||'選項 '+i;
export const poolText=pool=>pool.map(d=>d.count+d.type.toUpperCase()).join(' + ');
export const bodies=pool=>pool.reduce((n,d)=>n+d.count*(d.type==='d100'?2:1),0);
function immutable(value){
  if(value&&typeof value==='object'){
    for(const v of Object.values(value))immutable(v);
    Object.freeze(value);
  }
  return value;
}

// A serial is reserved for the print animation. Only the completed original
// reaches the till. Neither a take nor a Three object belongs to the ledger.
export class Ledger {
  session=new SessionState();
  serial=0;
  selector=selector(this.session,kinds);
  selected=kinds.indexOf('d6');
  mixed=false;

  get history(){return this.session.history;}
  get plan(){return planFor.buildPlan(this.session.choiceCount,this.session.choiceMethodOverride);}
  get kind(){return kinds[this.selected];}
  setup(kind){
    const s=this.session;
    if(kind==='choice')return {kind,count:s.choiceCount,method:this.plan.method,override:s.choiceMethodOverride,
      names:Array.from({length:20},(_,i)=>s.getChoiceLabel(i+1))};
    return {kind,selected:this.selected,mixed:this.mixed,pool:s.getDicePool(),mod:s.diceModifier};
  }
  changeCount(delta){
    const n=Math.min(20,Math.max(2,this.session.choiceCount+delta));
    this.session.setChoiceCount(n);
  }
  switchBank(){
    const {selected,mixed}=this.selector.swap(this.selected);
    this.selected=selected;this.mixed=mixed;
  }
  turn(steps){
    let moved=0;
    for(let i=0;i<Math.abs(steps);i++){
      const next=this.selector.turn(this.selected,Math.sign(steps));
      if(next===null)break;
      this.selected=next;
      moved+=Math.sign(steps);
    }
    return moved;
  }
  adjust(key){
    const s=this.session;
    if(key==='up'||key==='down'){
      const mod=s.diceModifier+(key==='up'?1:-1);
      if(Math.abs(mod)>99)return '調整值限於 −99 到 +99';
      s.setDiceModifier(mod);
    }else{
      const n=s.diceCounts[this.kind]+(key==='add'?1:-1);
      if(n<0)return '此骰型已是 0 顆';
      if(key==='add'&&bodies(s.getDicePool())+(this.kind==='d100'?2:1)>50)return '單次最多 50 個物理骰體';
      s.setDieCount(this.kind,n);
    }
  }
  clear(kind){
    if(kind==='choice')return this.session.clearChoiceMode();
    this.session.clearDiceMode();
    this.selector=selector(this.session,kinds);
    this.selected=kinds.indexOf('d6');this.mixed=false;
  }
  differs(saved){return JSON.stringify(saved)!==JSON.stringify(this.setup(saved.kind));}
  restore(saved){
    const s=this.session;
    if(saved.kind==='choice'){
      s.setChoiceCount(saved.count);
      saved.names.forEach((name,i)=>s.setChoiceLabel(i+1,name));
      s.setChoiceMethodOverride(saved.override);
    }else{
      if(this.mixed!==saved.mixed)this.switchBank();
      this.selected=saved.selected;
      for(const kind of kinds)s.setDieCount(kind,saved.pool.find(d=>d.type===kind)?.count||0);
      s.setDiceModifier(saved.mod);
    }
  }
  prepare(setup,outcome){
    return immutable(structuredClone({kind:setup.kind,serial:this.serial+1,timestamp:Date.now(),setup,...outcome}));
  }
  file(entry){
    if(entry.serial!==this.serial+1)return false;
    this.serial=entry.serial;
    this.session.pushHistory(entry);
    return true;
  }
}

export async function drawChoice(plan,{roll,reject,spin}){
  if(plan.method==='slot'){
    const mappedIndex=planFor.drawSlotIndex(plan.choiceCount);
    await spin(mappedIndex);
    return {plan,mappedIndex,rawRolls:[]};
  }
  const rawRolls=[];
  for(;;){
    const raw=await roll(plan.dice.die);
    rawRolls.push(raw);
    const {accepted,mappedIndex}=planFor.resolveDiceRoll(plan,raw);
    if(accepted)return {plan,mappedIndex,rawRolls};
    await reject(raw);
  }
}

export function diceOutcome(result){
  const dice=result.dice.map(({type,value,componentResults})=>({
    type,value,parts:componentResults?.map(part=>part.displayValue)??null
  }));
  return {dice,subtotal:result.subtotal,total:result.total};
}

export function documentFor(entry){
  const {setup:s,serial,timestamp}=entry;
  const clock=new Date(timestamp);
  const time=[clock.getHours(),clock.getMinutes(),clock.getSeconds()].map(v=>number(v)).join(':');
  const dice=s.kind==='dice';
  const rows=[];
  if(dice){
    rows.push(['骰池',poolText(s.pool)]);
    const indices={};
    for(const d of entry.dice){
      indices[d.type]=(indices[d.type]||0)+1;
      const parts=d.parts?number(d.parts[0])+' + '+d.parts[1]+' = ':'';
      rows.push([d.type.toUpperCase()+'  '+number(indices[d.type]),parts+d.value]);
    }
    rows.push(['小計',entry.subtotal],['調整',signed(s.mod)],['合計',entry.total,'result']);
  }else{
    const {mappedIndex:i,plan,rawRolls}=entry;
    rows.push(['選項數',s.count],['抽選方式',s.method==='slot'?'滾輪　01–'+number(s.count):plan.dice.die.toUpperCase()]);
    if(s.method==='dice'){
      const d=plan.dice;
      rows.push(['有效點數',d.validRange.join('–')+'　每 '+d.groupSize+' 點一項']);
      rawRolls.forEach((v,j)=>rows.push(['第 '+(j+1)+' 次',v+(j===rawRolls.length-1?'　採用':'　不計')]));
    }
    rows.push(['中選號碼',number(i)],['中選項目',nameAt(s,i),'result'],['原始名單','','section']);
    for(let n=1;n<=s.count;n++)rows.push([number(n),nameAt(s,n),n===i?'winner':'name']);
  }
  return {title:dice?'擲骰作業存根':'抽選作業存根',code:'NO.'+number(serial,4),time,rows,
    machine:dice?'JC-88':'JC-89',seed:serial};
}
