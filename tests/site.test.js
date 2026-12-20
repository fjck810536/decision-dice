import test from 'node:test';
import assert from 'node:assert/strict';
import { siteFiles } from '../tools/site.mjs';

test('Pages 包含延遲載入的兩個模式與素材，排除實驗、文件和工具', async () => {
  const files = await siteFiles();
  for (const file of ['index.html', 'src/app.js', 'src/boot-d20-strip.svg', 'src/dice-stage-readout.css',
    'src/views/dice.js', 'src/views/choice.js', 'src/dice/engine.js', 'src/render/dice-preview.js',
    'src/audio/audio-engine.js', 'src/result/settlement-presenter.js']) {
    assert.ok(files.includes(file), file);
  }
  for (const file of files) {
    assert.match(file, /^(index\.html|src\/)/);
    assert.doesNotMatch(file, /probe|home-p[12]|\.test\./);
  }
});
