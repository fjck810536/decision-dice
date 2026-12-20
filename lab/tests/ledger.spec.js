import {test,expect} from '@playwright/test';
import {Ledger,drawChoice,diceOutcome,documentFor} from '../machine/desk/ledger.js';
import {pullGesture} from '../kit/mechanics.js';

test('只收已送出的正本，跨機留存最近 20 張，歷史與機身資料相互獨立',()=>{
  const ledger=new Ledger();
  ledger.session.setChoiceLabel(20,'留存');
  ledger.switchBank();ledger.turn(1);ledger.adjust('add');ledger.adjust('down');
  for(let i=1;i<=23;i++){
    const kind=i%2?'choice':'dice';
    const setup=ledger.setup(kind);
    const entry=ledger.prepare(setup,kind==='choice'?
      {plan:ledger.plan,mappedIndex:1,rawRolls:[1]}:
      {dice:[{type:'d6',value:3},{type:'d8',value:5}],subtotal:8,total:7});
    expect(ledger.serial).toBe(i-1);
    expect(ledger.file(entry)).toBe(true);
    expect(ledger.file(entry)).toBe(false);
    expect(Object.isFrozen(entry.setup.names||entry.setup.pool[0])).toBe(true);
    expect(Object.isFrozen(entry.rawRolls||entry.dice)).toBe(true);
  }
  ledger.clear('dice');ledger.clear('choice');
  expect(ledger.history.map(e=>e.serial)).toEqual(Array.from({length:20},(_,i)=>23-i));
  const [choice,dice]=ledger.history;
  expect(ledger.differs(dice.setup)).toBe(true);
  ledger.restore(dice.setup);ledger.restore(choice.setup);
  expect(ledger.kind).toBe('d8');expect(ledger.mixed).toBe(true);
  expect(ledger.differs(dice.setup)).toBe(false);
  expect(ledger.session.getChoiceLabel(20)).toBe('留存');
  ledger.changeCount(8);
  expect(ledger.plan.method).toBe('slot');
  ledger.session.setChoiceLabel(20,'修改');
  expect(choice.setup.names[19]).toBe('留存');
  expect(ledger.serial).toBe(23);
});

test('2–20 項的每個號碼等量分組，失敗或不計不開票，滾輪不跑物理',async()=>{
  const ledger=new Ledger();
  ledger.session.setChoiceMethodOverride('dice');
  for(let count=2;count<=20;count++){
    ledger.session.setChoiceCount(count);
    const plan=ledger.plan,hits=Array(count).fill(0);
    for(let i=1;i<=plan.dice.validRange[1];i++){
      const values=[...plan.dice.rejectedOutcomes,i];
      const r=await drawChoice(plan,{roll:async()=>values.shift(),reject:async()=>{}});
      hits[r.mappedIndex-1]++;
      expect(r.rawRolls).toEqual([...plan.dice.rejectedOutcomes,i]);
    }
    expect(hits).toEqual(Array(count).fill(plan.dice.groupSize));
  }
  ledger.session.setChoiceCount(7);
  await expect(drawChoice(ledger.plan,{roll:async()=>8,reject:async()=>{throw Error('中斷');}})).rejects.toThrow('中斷');
  ledger.session.setChoiceMethodOverride('slot');
  const ticks=[];
  const result=await drawChoice(ledger.plan,{spin:async n=>ticks.push(n)});
  expect(result.rawRolls).toEqual([]);
  expect(ticks).toEqual([result.mappedIndex]);
  expect(ledger.history).toEqual([]);
  const saved=ledger.setup('choice');
  ledger.clear('choice');ledger.restore(saved);
  expect(ledger.plan.method).toBe('slot');
});

test('D100 零點保留兩個原始讀數，存根不攜帶動畫與姿態',()=>{
  const ledger=new Ledger();
  ledger.turn(4);
  const dice=[{type:'d100',value:100,componentResults:[{displayValue:0},{displayValue:0}],finalPose:{}}];
  const outcome=diceOutcome({dice,subtotal:100,total:100});
  expect(outcome.dice).toEqual([{type:'d100',value:100,parts:[0,0]}]);
  const entry=ledger.prepare(ledger.setup('dice'),outcome);
  expect(documentFor(entry).rows[1]).toEqual(['D100  01','00 + 0 = 100']);
});

test('拉動 85% 才落榫，回頭不誤判為輕點或重複落榫',()=>{
  const arm=pullGesture(5,10,100);
  expect(arm.sample(5,10).dragged).toBe(false);
  expect(arm.sample(30,94)).toMatchObject({dragged:true,latched:false});
  expect(arm.sample(5,10)).toMatchObject({dragged:true,latched:false});
  expect(arm.sample(5,95)).toMatchObject({click:true,latched:true,position:1});
  expect(arm.sample(5,10)).toMatchObject({click:false,latched:true,position:1});
});
