// Convert only the eleven title glyphs. Geometry uses a 1000-unit em.
import opentype from 'opentype.js';
import { copyFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));
const drawings = {};
for (const family of ['serif','sans']) {
  const prefix = 'noto-' + family + '-tc';
  const dir = root + 'node_modules/@fontsource/' + prefix;
  const font = opentype.loadSync(dir + '/files/' + prefix + '-chinese-traditional-900-normal.woff');
  const letters = drawings[family] = {};
  for (const char of '擲骰與選擇障礙輔助裝置') {
    const g = font.charToGlyph(char);
    if (!g.index) throw new Error('Missing glyph ' + char);
    letters[char] = g.getPath(0, 880, 1000).toPathData(0);
  }
  copyFileSync(dir + '/LICENSE', root + '../lab/art/' + prefix + '-LICENSE.txt');
}
writeFileSync(root + '../lab/art/letters.json', JSON.stringify(drawings) + '\n');
