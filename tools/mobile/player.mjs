import {build} from 'esbuild';
import {packAudio} from './audio.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {dirname,resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
process.chdir(root);
const output='dist/player';
await mkdir(output,{recursive:true});
const read=file=>readFile(file,'utf8');
const audio=await packAudio();
const result=await build({
  entryPoints:['lab/machine/desk/app.js'],bundle:true,format:'esm',platform:'browser',
  target:['safari16.4','chrome109'],write:false,minify:true,charset:'utf8',metafile:true,
  define:{'import.meta.env.PLAYER_ONLY':'true'},legalComments:'none',
  plugins:[{name:'offline',setup(b){
    b.onResolve({filter:/^https:/},({path})=>{
      if(path==='https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js')return {path:resolve('node_modules/three/build/three.module.js')};
      if(path==='https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js')return {path:resolve('node_modules/cannon-es/dist/cannon-es.js')};
      throw Error('Unexpected network dependency '+path);
    });
    b.onResolve({filter:/\/tune\.js$/},()=>({path:resolve('mobile/player-config.js')}));
    b.onLoad({filter:/\/near\/cuts\.json$/},()=>({contents:JSON.stringify(audio.index),loader:'json'}));
    b.onLoad({filter:/\.js$/},async({path})=>{
      if(path.includes('node_modules'))return;
      const contents=(await read(path)).replace(/new URL\('([^']+)',import\.meta\.url\)/g,(_,src)=>{
        const media={'.png':'image/png','.bin':'application/octet-stream','.wav':'audio/wav'}[extname(src)];
        if(!media)throw Error(src);
        const bytes=src==='./tape.wav'?audio.wave:readFileSync(resolve(dirname(path),src));
        return JSON.stringify('data:'+media+';base64,'+bytes.toString('base64'));
      });
      return {contents};
    });
  }}]
});
const js=result.outputFiles[0].text;
const cover='lab/machine/cover/';
const original=await read(cover+'index.html');
const section=(start,end)=>{
  const a=original.indexOf(start),b=original.indexOf(end,a);
  if(a<0||b<0)throw Error(start);
  return original.slice(a,b);
};
const css=(await Promise.all(['../quiet/quiet.css','cover.css','../../kit/thermal.css','../../../mobile/player.css'].map(s=>read(cover+s)))).join('\n').replaceAll('1px dashed #bef6a7','none');
const licenses=await Promise.all(['node_modules/three/LICENSE','node_modules/cannon-es/LICENSE','lab/machine/type/press-OFL.txt','lab/machine/type/micro-OFL.txt','lab/machine/type/terminal-OFL.txt','lab/sound/CREDITS.md'].map(async f=>f+'\n'+await read(f)));
const doc=`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#050606">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; connect-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src blob: data:">
<title>擲骰與選擇障礙輔助裝置</title><style>${css}</style></head>
${section('<body data-cover','<aside')}
<div id="source" aria-hidden="true"></div><div id="loading" hidden></div>
<div id="wire"><button id="nextDie" aria-label="點一下切換骰子">${section('<!-- wire:start -->','<!-- wire:end -->')}</button>
<div class="progress" aria-hidden="true"><i></i><i></i><i></i></div></div>
<script>
const wire=document.getElementById('wire'),frame=document.getElementById('frame'),next=document.getElementById('nextDie'),dice=next.querySelectorAll('[data-die]');
frame.inert=true;
const editable=target=>target instanceof Element&&target.closest('input,textarea,[contenteditable="true"]');
document.addEventListener('selectstart',event=>{if(!editable(event.target))event.preventDefault();});
document.addEventListener('contextmenu',event=>{if(!editable(event.target))event.preventDefault();});
document.addEventListener('pointerdown',()=>document.body.setAttribute('data-touch',''),true);
document.addEventListener('keydown',()=>document.body.removeAttribute('data-touch'),true);
let n=0;
next.onclick=()=>{dice[n].classList.remove('on');n=(n+1)%dice.length;dice[n].classList.add('on');next.setAttribute('aria-label',dice[n].dataset.die+'，點一下切換骰子');};
function failed(){if(!wire.hidden){next.textContent='無法啟動，輕點重試';next.onclick=()=>location.reload();}}
window.addEventListener('error',event=>{if(event.target===window||event.target?.tagName==='SCRIPT')failed();},true);
window.addEventListener('unhandledrejection',failed);
</script>
<script type="text/plain" id="recordings">${audio.credits.join('\n')}</script>
<script type="module">
${js}
document.getElementById('wire').hidden=true;
document.getElementById('frame').inert=false;
</script><script type="text/plain" id="credits">${licenses.join('\n\n')}</script></body></html>`;
for(const term of ['<aside','開發工具','封面調校','重播進場','data-preset=','cdn.jsdelivr.net','?tools=','封面版本','調校項目','near-config','near-ready','near-trace','mechanism','盲聽比較','分層試音','偏好紀錄','dashed #']){
  if(doc.includes(term))throw Error('Unexpected player content '+term);
}
await writeFile(output+'/index.html',doc);
console.log('Offline player',Buffer.byteLength(doc),'bytes');
