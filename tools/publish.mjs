import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { siteFiles } from './site.mjs';

const repo = 'fjck810536/decision-dice';
const branch = 'dev/mac-workbench';
const target = 'gh-pages';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const api = (path, ...args) => JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + path, ...args], { encoding: 'utf8' }));
const requireState = (ok, message) => { if (!ok) throw new Error(message); };

function verifySource(sha) {
  requireState(git('branch', '--show-current') === branch, '請在 ' + branch + ' 發布');
  requireState(git('remote', 'get-url', '--push', 'origin') === 'https://github.com/' + repo + '.git', '請確認 origin 推送網址');
  requireState(git('rev-parse', 'HEAD') === sha && !git('status', '--porcelain'), '請先確認並提交工作區的變更');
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

// The temporary index keeps the current checkout, branch and staging area intact.
function makeTree(files, sha) {
  const dir = mkdtempSync(join(tmpdir(), 'decision-dice-'));
  const index = join(dir, 'index');
  const env = { ...process.env, GIT_INDEX_FILE: index };
  try {
    const entries = git('ls-tree', '-r', sha, '--', ...files).split('\n');
    requireState(entries.length === files.length && entries.every(line => line.startsWith('100644 blob ')), '請確認發布檔均已納入版本控制');
    const empty = execFileSync('git', ['hash-object', '-w', '--stdin'], { input: '', encoding: 'utf8' }).trim();
    entries.push('100644 blob ' + empty + '\t.nojekyll');
    execFileSync('git', ['update-index', '--index-info'], { env, input: entries.join('\n') + '\n' });
    return execFileSync('git', ['write-tree'], { env, encoding: 'utf8' }).trim();
  } finally {
    try { unlinkSync(index); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    rmdirSync(dir);
  }
}

async function publish() {
  const args = process.argv.slice(2);
  requireState(!args.length || (args.length === 1 && args[0] === '--dry-run'), '僅支援 --dry-run');
  const files = await siteFiles();
  console.log('產品檔案共 ' + files.length + ' 份，另含 .nojekyll');
  if (args.length) return console.log(files.join('\n'));

  const sha = git('rev-parse', 'HEAD');
  verifySource(sha);
  const env = { ...process.env };
  delete env.PREVIEW_URL;
  execFileSync('npm', ['run', 'check'], { stdio: 'inherit', env });
  verifySource(sha);
  readSite();
  const previous = git('ls-remote', 'origin', 'refs/heads/' + target).split(/\s/)[0];
  if (previous) git('fetch', '--no-tags', 'origin', 'refs/heads/' + target);
  const tree = makeTree(files, sha);
  if (!previous || git('rev-parse', previous + '^{tree}') !== tree) {
    const parents = previous ? ['-p', previous] : [];
    const commit = git('commit-tree', tree, ...parents, '-m', 'Preview decision-dice ' + sha);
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
