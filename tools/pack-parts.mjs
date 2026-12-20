// Export only the catalogue and its workshop dependencies. No player or device files.
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir,readdir,copyFile,rename,access,mkdtemp,rm} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parts,benches} from '../lab/parts/catalog.js';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=path=>readFile(path,'utf8');
const photos=[...new Set(parts.flatMap(p=>Object.values(p.shots)))];
for(const p of parts)for(const file of [...p.files,p.doc])await access(file);
for(const [,path] of benches)await access('lab/'+path.split('?')[0]+'index.html');
const inline=async(file,type)=>'data:'+type+';base64,'+(await readFile(file)).toString('base64');
const pics={};
for(const name of photos)pics[name]=await inline('docs/'+name+'.png','image/png');
const assets={
  './tape.wav':await inline('lab/sound/near/tape.wav','audio/wav'),
  '../machine/type/terminal-spool.bin':await inline('lab/machine/type/terminal-spool.bin','application/octet-stream')
};
const bundle=await build({
  entryPoints:['lab/parts/app.js'],format:'iife',bundle:true,write:false,metafile:true,charset:'utf8',
  define:{'import.meta.env.PLAYER_ONLY':'false'},loader:{'.txt':'text','.md':'text'},
  plugins:[{name:'workshop',setup(b){
    b.onLoad({filter:/\/(rig|samples)\.js$/},async({path})=>{
      const contents=(await read(path)).replace(/new URL\('([^']+)',import.meta.url\)/g,(_,file)=>{
        if(file==='../workshop.wav')return 'null'; // Only the current bank is used.
        if(!assets[file])throw Error(file);
        return JSON.stringify(assets[file]);
      });
      return {contents};
    });
  }}]
});
const files=Object.keys(bundle.metafile.inputs).map(s=>s.split('?')[0]);
if(files.some(f=>f.startsWith('src/')))throw Error('Unexpected game dependency');
const css=['lab/kit/thermal.css','lab/parts/style.css'];
const styles=(await Promise.all(css.map(read))).join('\n');
const script='globalThis.partsPictures='+JSON.stringify(pics)+';'+bundle.outputFiles[0].text;
const html=(await read('lab/parts/index.html')).replace(/<link rel="stylesheet".*?>/g,'')
  .replace('</head>',()=>'<style>'+styles+'</style></head>')
  .replace('<script type="module" src="app.js"></script>',()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>');
await mkdir('dist',{recursive:true});
const staging=await mkdtemp('dist/parts-build-');
const include=new Set([...files,...css,'lab/parts/index.html','lab/machine/type/terminal-spool.bin',
  'lab/sound/near/tape.wav','docs/retrospective.md','docs/start-a-toy.md','docs/parts.md','docs/ui-decisions.md',
  'docs/mobile.md','docs/web-app.md','docs/Decision-Dice-review.pdf','tools/pack-parts.mjs','art-source/machine-type.mjs','art-source/sound/near.py',
  ...photos.map(name=>'docs/'+name+'.png')]);
for(const dir of ['lab/kit','lab/machine/type','.agents/skills/interactive-toy-art-direction']){
  for(const file of await readdir(dir,{recursive:true,withFileTypes:true})){
    if(file.isFile()&&!file.name.startsWith('.'))include.add(file.parentPath+'/'+file.name);
  }
}
for(const f of include){
  await mkdir(dirname(staging+'/'+f),{recursive:true});
  await copyFile(f,staging+'/'+f);
}
await writeFile(staging+'/parts.html',html);
await writeFile(staging+'/README.txt',[
  '互動媒體玩具 01 ｜ 實驗零件庫','',
  '雙擊 parts.html，無須安裝或連線。這份檔案內含操作試片、印刷、錄音、考察、開工單與使用中的授權。',
  '七頁可列印版見 docs/Decision-Dice-review.pdf，可編輯版見 docs/retrospective.md。新作可先只取 lab/kit/direct.js 和 travel.js，範例見 docs/parts.md。',
  '這是離線零件選集。完整機台、打包工具環境與其餘紀錄留在原專案 experiment/ui-lab-v1，執行 npm ci 與 npm run parts。',
  'https://github.com/fjck810536/decision-dice/tree/experiment/ui-lab-v1',
  '保留 lab/sound/near/CREDITS.md 與 lab/machine/type 內字型授權。第三方來源沒有轉授為自有素材。'
].join('\n'));
execFileSync('zip',['-q','-X',resolve(staging,'source.zip'),...include,'parts.html','README.txt'],{cwd:staging});
await rename(staging+'/source.zip','dist/toy-parts.zip');
await copyFile(staging+'/parts.html','dist/toy-parts.html');
await rm(staging,{recursive:true});
console.log(parts.length+' parts, '+photos.length+' frames, '+benches.length+' benches. Open dist/toy-parts.html or dist/toy-parts.zip.');
