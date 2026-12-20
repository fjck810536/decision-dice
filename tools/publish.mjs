import { execFileSync } from 'node:child_process';
import { readFileSync, lstatSync } from 'node:fs';

const repo = 'fjck810536/decision-dice';
const branch = 'main';
const target = 'gh-pages';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const api = (path, ...args) => JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + path, ...args], { encoding: 'utf8' }));
const requireState = (ok, message) => { if (!ok) throw new Error(message); };

function verifySource(sha) {
  requireState(git('rev-parse', 'HEAD^{tree}') === git('rev-parse', sha + '^{tree}'), '目前內容與正式版不同');
  requireState(git('remote', 'get-url', '--push', 'origin') === 'https://github.com/' + repo + '.git', '請確認 origin 推送網址');
  requireState(!git('status', '--porcelain'), '請先確認並提交工作區的變更');
  requireState(git('ls-remote', 'origin', 'refs/heads/' + branch).split(/\s/)[0] === sha, '請先將工作分支備份至 GitHub');
}

function readSite() {
  if (!api('').has_pages) return null;
  const site = api('/pages');
  requireState(site.source?.branch === target && site.source.path === '/' && site.build_type === 'legacy',
    'Pages 來源已更改，停止發布以免覆蓋其他部署');
  return site;
}

function ensureSite() {
  // GitHub can enable branch publishing automatically on the first push to gh-pages.
  const existing = readSite();
  if (existing) return existing;
  try {
    return api('/pages', '--method', 'POST', '-f', 'source[branch]=' + target, '-f', 'source[path]=/');
  } catch (error) {
    if (!String(error.stderr).includes('HTTP 409')) throw error;
    const activated = readSite();
    if (!activated) throw error;
    return activated;
  }
}

// Build a tree from the release allowlist. Never stage dist, device builds,
// working files, or test reports. Keep the previous Pages commit as parent.
const files = ['.nojekyll','index.html','player.js','sw.js','manifest.webmanifest',
  'apple-touch-icon.png','icon-192.png','icon-512.png'];
function makeTree() {
  const entries = files.map(name => {
    const path = 'dist/site/' + name;
    requireState(lstatSync(path).isFile(), '請檢查網頁輸出 ' + name);
    const hash = execFileSync('git', ['hash-object','-w','--stdin'], {
      input: readFileSync(path), encoding: 'utf8'
    }).trim();
    return '100644 blob ' + hash + '\t' + name;
  });
  return execFileSync('git', ['mktree'], {input: entries.join('\n') + '\n', encoding: 'utf8'}).trim();
}

async function publish() {
  const args = process.argv.slice(2);
  requireState(!args.length || (args.length === 1 && args[0] === '--dry-run'), '僅支援 --dry-run');
  const env = { ...process.env };
  delete env.PREVIEW_URL;
  const run = name => execFileSync('npm', ['run', name], { stdio: 'inherit', env });
  if (args.length) {
    run('build:site');
    return console.log(files.join('\n'));
  }
  const sha = git('rev-parse', 'origin/main');
  verifySource(sha);
  run('check');
  run('build:site');
  run('test:site');
  run('test:update');
  verifySource(sha);
  readSite();
  const previous = git('ls-remote', 'origin', 'refs/heads/' + target).split(/\s/)[0];
  if (previous) git('fetch', '--no-tags', 'origin', 'refs/heads/' + target);
  const tree = makeTree();
  if (!previous || git('rev-parse', previous + '^{tree}') !== tree) {
    const parents = previous ? ['-p', previous] : [];
    const commit = git('commit-tree', tree, ...parents, '-m', 'Release decision-dice ' + sha);
    git('push', 'origin', commit + ':refs/heads/' + target);
  } else {
    console.log('網頁檔案沒有變更，沿用現有發布版本。');
  }
  const site = ensureSite();
  console.log('GitHub Pages 已設定，部署完成後可試玩 ' + site.html_url);
}

publish().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
