import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DecisionEngine } from '../src/choice/decision-engine.js';
import { assembleRollResult } from '../src/dice/result.js';
import { SessionState } from '../src/state/session-state.js';

const engine = new DecisionEngine();

test('2–20 選項的有效骰面等量分配，多出的面全部重擲', () => {
  for (let n = 2; n <= 20; n++) {
    const plan = engine.buildPlan(n, 'dice');
    const buckets = Array(n).fill(0);
    const rejected = [];
    for (let raw = 1; raw <= plan.dice.sides; raw++) {
      const { accepted, mappedIndex } = engine.resolveDiceRoll(plan, raw);
      if (accepted) buckets[mappedIndex - 1]++;
      else {
        assert.equal(mappedIndex, null);
        rejected.push(raw);
      }
    }
    assert.deepEqual(rejected, plan.dice.rejectedOutcomes);
    assert.deepEqual(buckets, Array(n).fill(Math.floor(plan.dice.sides / n)));
    assert.throws(() => engine.resolveDiceRoll(plan, 0));
    assert.throws(() => engine.resolveDiceRoll(plan, plan.dice.sides + 1));
  }
  const seven = engine.buildPlan(7);
  assert.equal(seven.dice.die, 'd8');
  assert.equal(engine.resolveDiceRoll(seven, 8).accepted, false);
  assert.equal(engine.resolveDiceRoll(seven, 7).mappedIndex, 7);
  assert.equal(engine.buildPlan(11).recommended, 'slot');
  assert.throws(() => engine.buildPlan(1));
});

test('滾輪使用 1 起算，排除 32 位元取餘偏差', (t) => {
  for (let n = 2; n <= 20; n++) {
    assert.equal(engine.buildPlan(n, 'slot').method, 'slot');
    const value = engine.drawSlotIndex(n);
    assert.ok(Number.isInteger(value) && value >= 1 && value <= n);
  }
  const draws = [0xffffffff, 2, 0];
  t.mock.method(crypto, 'getRandomValues', array => {
    assert.ok(draws.length);
    array[0] = draws.shift();
    return array;
  });
  assert.equal(engine.drawSlotIndex(3), 3);
  assert.equal(engine.drawSlotIndex(3), 1);
  assert.equal(draws.length, 0);
});

test('D100 兩顆實體骰，100 種組合和混合骰池小計', () => {
  const body = { position: { x: 1, y: 2, z: 3 }, quaternion: { x: 0, y: 0, z: 0, w: 1 } };
  for (let i = 0; i < 100; i++) {
    const options = {
      logicalDice: [{ logicalId: 'a', type: 'd100' }, { logicalId: 'b', type: 'd6' }],
      records: [
        { body, logicalId: 'a', componentRole: 'ones', value: i % 10 },
        { body, logicalId: 'b', value: 5 },
        { body, logicalId: 'a', componentRole: 'tens', value: Math.floor(i / 10) },
      ],
      faceResolver: { resolve: record => ({ value: record.value }) },
    };
    const { dice, total } = assembleRollResult(options);
    assert.equal(dice[0].value, i || 100);
    assert.deepEqual(dice[0].componentResults.map(c => c.displayValue), [i - i % 10, i % 10]);
    assert.equal(total, (i || 100) + 5);
    assert.throws(() => assembleRollResult({ ...options, records: options.records.slice(1) }), /Incomplete d100/);
  }
});

test('切換模式保留設定，清除模式保留最近 20 筆，重新整理重設', () => {
  const state = new SessionState();
  state.setDieCount('d6', -1);
  state.setDieCount('d20', 2);
  state.setDiceModifier(-12000);
  state.setMode('choice');
  state.setChoiceLabel(2, '拉麵');
  state.setMode('dice');
  assert.deepEqual(state.getDicePool(), [{ type: 'd20', count: 2 }]);
  assert.equal(state.diceModifier, -9999);
  assert.equal(state.getChoiceLabel(2), '拉麵');
  for (let i = 0; i < 25; i++) state.pushHistory({ i });
  state.clearDiceMode();
  state.clearChoiceMode();
  assert.equal(state.diceModifier, 0);
  assert.equal(state.getChoiceLabel(2), '');
  assert.deepEqual(state.history.map(row => row.i), Array.from({ length: 20 }, (_, i) => 24 - i));
  assert.deepEqual(new SessionState().history, []);
});
