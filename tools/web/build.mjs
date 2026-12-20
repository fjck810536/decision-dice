import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';

const dir='dist/site/';
await mkdir(dir,{recursive:true});
const read=file=>readFile(file,'utf8');
const {version}=JSON.parse(await read('package.json'));
assert.match(version,/^\d+\.\d+\.\d+$/);
const html=await read('dist/player/index.html');
const registration=await read('tools/web/register.js');
const worker=await read('tools/web/sw.js');
const icon=await readFile('mobile/ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png');
const art=PNG.sync.read(icon);
const manifest=JSON.stringify({
  id:'./',name:'擲骰與選擇障礙輔助裝置',short_name:'擲骰與選擇',
  description:'在兩台桌上機器擲骰、抽選、翻閱存根。',lang:'zh-Hant',
  start_url:'./',scope:'./',display:'standalone',background_color:'#050706',theme_color:'#050606',
  icons:[192,512].map(size=>({src:'./icon-'+size+'.png',sizes:size+'x'+size,type:'image/png'}))
});
const hash=createHash('sha256');
for(const value of [version,html,manifest,icon,worker,registration,await read('tools/web/build.mjs')])hash.update(value);
const revision=hash.digest('hex').slice(0,16);
const versioned='player.js?v='+revision;
const start='<script type="module">',a=html.indexOf(start),b=html.indexOf('</script>',a);
assert(a>0&&b>a);
const player='// '+revision+'\n'+html.slice(a+start.length,b);
const page=(html.slice(0,a)+
    `<output id="offline" data-state="pending" data-version="${version}" data-revision="${revision}" hidden>正準備離線檔案</output>\n`+
    '<script type="module" src="./'+versioned+'"></script>\n'+
    '<script type="module">'+registration+html.slice(b))
  .replace('img-src data:',"img-src 'self' data:")
  .replace("script-src 'unsafe-inline'", "worker-src 'self'; manifest-src 'self'; script-src 'self' 'unsafe-inline'")
  .replace('<title>',`<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
<link rel="icon" type="image/png" href="./icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="擲骰與選擇">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="description" content="轉旋鈕、擲骰子、拉桿抽選。把這兩台機器加入主畫面，離線也能玩。">
<title>`);
const output={'index.html':page,'player.js':player,'manifest.webmanifest':manifest,'.nojekyll':''};
for(const size of [180,192,512]){
  const tile=new PNG({width:size,height:size});
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=Math.floor((x+.5)*art.width/size),v=Math.floor((y+.5)*art.height/size);
    const from=(v*art.width+u)*4;
    tile.data.set(art.data.subarray(from,from+4),(y*size+x)*4);
  }
  output[size===180?'apple-touch-icon.png':'icon-'+size+'.png']=PNG.sync.write(tile);
}
const assets=Object.keys(output).filter(k=>k!=='.nojekyll')
  .map(k=>k==='index.html'?'./':k==='player.js'?versioned:k);
output['sw.js']='const version='+JSON.stringify(version)+',revision='+JSON.stringify(revision)+',assets='+JSON.stringify(assets)+';\n'+worker;
for(const [name,data] of Object.entries(output))await writeFile(dir+name,data);
console.log('Web app',version,revision,Object.keys(output).join(', '));
