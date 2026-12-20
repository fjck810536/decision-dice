import { test, expect } from '@playwright/test';

async function capture(page, info, name) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: info.outputPath(name + '.png'), scale: 'css' });
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => console.error(error.message));
  page.on('requestfailed', request => console.warn('未載入', request.url(), request.failure()?.errorText));
  page.on('response', response => {
    if (response.status() >= 400) console.warn(response.status(), response.url());
  });
  await page.goto('./');
  await expect(page.locator('#boot-loader')).toHaveCount(0);
  await expect(page.locator('.home-scene [data-preview-ready="1"] img').first()).toBeAttached();
});

test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map(e => e.message)).toEqual([]);
  await expect(page.locator('.error-box:visible')).toHaveCount(0);
});

test('七種骰子混擲、調整值、結算與歷史', async ({ page }, info) => {
  const $ = selector => page.locator(selector);
  await capture(page, info, 'home');
  await $('#home-dice').tap();
  await expect($('[data-die-preview][data-preview-ready="1"]')).toHaveCount(7);
  await capture(page, info, 'dice-setup');
  for (const type of [3, 4, 8, 10, 20, 100]) {
    if (type === 100) await $('[data-setup-panel="percentile"]').tap();
    await $('[data-type="d' + type + '"] [data-action="plus"]').tap();
  }
  await expect($('#dice-setup-pool-summary')).toContainText('8 BODY');
  await $('[data-setup-panel="modifier"]').tap();
  await $('[data-modifier-delta="-10"]').tap();
  await expect($('#dice-setup-modifier-summary')).toHaveText('-10');
  await $('#confirm-pool').tap();
  await expect($('#dice-stage .dice-stage-readout')).toBeVisible();
  await $('#roll-button').tap();
  await expect($('#roll-button')).toBeDisabled();
  await expect($('#stage-badge')).toContainText(/ROLL \/ [1-8]|SETTLE|LOCKED/);
  await capture(page, info, 'dice-rolling');
  await expect($('.settlement-details.is-visible')).toBeVisible({ timeout: 20_000 });
  await expect($('#roll-button')).toBeEnabled();
  expect(await $('#dice-canvas').evaluate(c => {
    const gl = c.getContext('webgl2');
    return !!gl && !gl.isContextLost() && gl.drawingBufferWidth > 0;
  })).toBe(true);
  await capture(page, info, 'dice-total');
  const total = Number(await $('.settlement-total strong').innerText());
  await $('.settlement-details').tap();
  await expect($('.details-sheet')).toBeVisible();
  const sides = [3, 4, 6, 8, 10, 20, 100];
  const values = (await $('.result-die strong').allTextContents()).map(Number);
  expect(values).toHaveLength(sides.length);
  for (const [i, n] of sides.entries()) {
    expect(values[i]).toBeGreaterThanOrEqual(1);
    expect(values[i]).toBeLessThanOrEqual(n);
  }
  const digits = (await $('.result-die small').innerText()).split(' + ').map(Number);
  expect(digits[0] + digits[1] || 100).toBe(values.at(-1));
  const sum = values.reduce((a, b) => a + b, 0);
  expect(total).toBe(sum - 10);
  await expect($('.choice-provenance strong')).toHaveText([String(sum), '-10']);
  await expect($('.total-line strong')).toHaveText(String(total));
  await $('.details-sheet [data-close]').tap();
  await $('#back-setup').tap();
  await expect($('.history-item summary')).toContainText('TOTAL ' + total);
  await expect($('.history-item .history-detail')).toHaveText(sides.map((n, i) => 'd' + n + ':' + values[i]).join(' / '));
  await $('#global-home').tap();
  await $('#home-dice').tap();
  await expect($('#dice-setup-modifier-summary')).toHaveText('-10');
  await page.reload();
  await $('#home-dice').tap();
  await expect($('#dice-setup-modifier-summary')).toHaveText('+0');
  await expect($('.history-item')).toHaveCount(0);
});

test('選項範圍、抽屜、滾輪、骰子與切換模式', async ({ page }, info) => {
  const $ = selector => page.locator(selector);
  await $('#home-choice').tap();
  for (const count of [1, 21]) {
    await $('#choice-count').fill(String(count));
    await $('#confirm-choice-count').tap();
    await expect($('#choice-count-error')).toBeVisible();
  }
  await $('#choice-count').fill('20');
  await $('#confirm-choice-count').tap();
  await $('[data-method="slot"]').tap();
  await $('#choice-label-toggle').tap();
  await expect($('[data-choice-label]')).toHaveCount(20);
  await $('[data-choice-label="1"]').fill('牛肉麵');
  await capture(page, info, 'choice-drawer');
  await $('#choice-label-toggle').tap();
  await capture(page, info, 'choice-slot');
  await $('#choice-roll').tap();
  await expect($('#choice-roll')).toBeDisabled();
  await expect($('.settlement-details.is-visible')).toBeVisible();
  const index = Number(await $('.choice-settlement-index').innerText());
  expect(index).toBeGreaterThanOrEqual(1);
  expect(index).toBeLessThanOrEqual(20);
  await expect($('#slot-number')).toHaveText(String(index).padStart(2, '0'));
  await expect($('.choice-settlement-label')).toHaveText(index === 1 ? '牛肉麵' : '選項 ' + index);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('cannon-es')))).toBe(false);
  await capture(page, info, 'choice-result');
  await $('[data-method="dice"]').tap();
  await $('#choice-roll').tap();
  await expect($('.settlement-details.is-visible')).toBeVisible({ timeout: 20_000 });
  await $('.settlement-details').tap();
  await expect($('.choice-provenance strong').first()).toContainText('D20');
  await $('.details-sheet [data-close]').tap();
  await $('#edit-count').tap();
  await expect($('.history-item')).toHaveCount(2);
  await expect($('.history-item').first()).toContainText('DICE');
  await expect($('.history-item').last()).toContainText('SLOT');
});

test('小螢幕觸控、快速連按、橫向提示與返回', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.locator('#home-dice').tap();
  const row = page.locator('[data-type="d6"]');
  await row.locator('[data-action="plus"]').tap();
  await row.locator('[data-action="plus"]').tap();
  await expect(row.locator('output')).toHaveText('3');
  await page.setViewportSize({ width: 667, height: 375 });
  await expect(page.locator('.orientation-block')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(page.locator('.orientation-block')).toBeHidden();
  await expect(row.locator('output')).toHaveText('3');
  await capture(page, info, 'small-screen');
  await page.locator('#confirm-pool').tap();
  await expect(page.locator('#roll-button')).toBeInViewport();
});

test('逐面檢查實體朝向、D4 底面、D10 與百分骰的值域', async ({ page }) => {
  const faces = await page.evaluate(async () => {
    const { GeometryRegistry, PUBLIC_DIE_TYPES } = await import('./src/dice/geometry-registry.js');
    const { FaceResolver } = await import('./src/dice/face-resolver.js');
    const { CANNON } = await import('./src/dice/physics-world.js');
    const registry = new GeometryRegistry();
    const resolver = new FaceResolver();
    return Object.fromEntries(PUBLIC_DIE_TYPES.map(type => {
      const entry = registry.getPhysicalEntry(type);
      const direction = new CANNON.Vec3(0, type === 'd4' ? -1 : 1, 0);
      const values = entry.faces.map(face => {
        const quaternion = new CANNON.Quaternion();
        quaternion.setFromVectors(new CANNON.Vec3(...face.normal), direction);
        const result = resolver.resolve({ entry, body: { quaternion } });
        if (result.faceId !== face.id || result.alignment < 0.999) throw new Error(face.id);
        return result.value;
      });
      return [type, values.sort((a, b) => a - b)];
    }));
  });
  expect(faces.d3).toEqual([1, 1, 2, 2, 3, 3]);
  for (const sides of [4, 6, 8, 10, 20]) {
    expect(faces['d' + sides]).toEqual(Array.from({ length: sides }, (_, i) => i + 1));
  }
  expect(faces.d100).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('七選一遇到 8 會重擲，保留完整紀錄', async ({ page }) => {
  // This isolated page exercises rejection handling. Other tests run the real physics engine.
  await page.evaluate(async () => {
    const { DiceEngine } = await import('./src/dice/engine.js');
    const sequence = [8, 3];
    DiceEngine.prototype.roll = async () => ({ dice: [{ value: sequence.shift() }] });
  });
  await page.locator('#home-choice').tap();
  await page.locator('#choice-count').fill('7');
  await page.locator('#confirm-choice-count').tap();
  await page.locator('#choice-roll').tap();
  await expect(page.locator('.rejection-word')).toHaveText('INVALID');
  await expect(page.locator('.choice-settlement-index')).toHaveText('3');
  await page.locator('.settlement-details').tap();
  await expect(page.locator('.choice-provenance strong')).toHaveText(['D8 / 1 REROLL', '8 [INVALID] → 3', '3']);
  await page.locator('.details-sheet [data-close]').tap();
  await page.locator('#edit-count').tap();
  await expect(page.locator('.history-detail')).toContainText('RAW 8 → 3 / REROLL 1');
});
