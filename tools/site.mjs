import { readFileSync, lstatSync } from 'node:fs';
import { dirname, extname, join } from 'node:path/posix';
import { init, parse } from 'es-module-lexer';

// Publish the entry page and its reachable assets without bundling or altering them.
export async function siteFiles() {
  await init();
  const files = new Set(['index.html']);
  for (const file of files) {
    if (!lstatSync(file).isFile()) throw new Error('不是一般檔案 ' + file);
    const ext = extname(file);
    if (!['.html', '.js', '.css'].includes(ext)) continue;
    const source = readFileSync(file, 'utf8');
    const add = ref => {
      if (/^(https?:|data:|#)/.test(ref)) return;
      const asset = join(dirname(file), ref.split(/[?#]/)[0]);
      if (!/^src\/[\w./-]+\.(js|css|png|svg|webp|woff2|ogg|mp3)$/.test(asset)) {
        throw new Error('請確認發布路徑 ' + ref + ' (' + file + ')');
      }
      files.add(asset);
    };
    if (ext === '.js') {
      for (const entry of parse(source)[0]) {
        if (entry.type === 'import-meta') continue;
        if (!entry.specifier) throw new Error('請確認動態模組路徑 ' + file);
        add(entry.specifier);
      }
    } else {
      const pattern = ext === '.html'
        ? /\b(?:href|src)=["']([^"']+)["']/g
        : /url\(\s*["']?([^)'"\s]+)["']?\s*\)/g;
      for (const match of source.matchAll(pattern)) add(match[1]);
    }
  }
  return [...files].sort();
}
