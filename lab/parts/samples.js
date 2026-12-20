import {bank,rack} from '../sound/near/rig.js';
import {strike,playerMix,roundTwo,roundThree,roundFour,voiced} from '../sound/near/score.js';
import {impact} from '../sound/near/impacts.js';
import {examples} from '../sound/near/impact-fixtures.js';
import {thermalReader} from '../kit/thermal.js';
import {dotType,stock} from '../kit/dot-type.js';
import {raster} from '../kit/raster.js';
import {phosphor} from '../kit/phosphor.js';
import {lever} from './lever.js';

const font=dotType(new URL('../machine/type/terminal-spool.bin',import.meta.url));
const mix={...roundTwo,...roundThree,...roundFour};
let ctx,rig,ready,generation=0,enabled=true,origin,reader,stop;
const tell=text=>document.querySelector('#readout').textContent=text;
function silence(){
  generation++;rig?.stop();
}
export function mute(off){enabled=!off;if(off)silence();}
function sound(key,action){
  if(!enabled){tell('已靜音');return;}
  const stamp=generation;
  ctx??=new AudioContext();
  ready??=bank(ctx).then(tape=>rig=rack(ctx,tape,ctx.destination,.55));
  Promise.all([ctx.resume(),ready]).then(()=>{
    if(stamp!==generation)return;
    const t=ctx.currentTime+.012;
    if(key==='single'||roundFour[key]){
      const notes=key==='single'?examples.set.filter(n=>n.at<1530):examples[key];
      notes.forEach((note,i)=>impact(rig,playerMix,note,i,t+note.at/1000));return;
    }
    const id=playerMix[key],part=key==='choicePrint'?'print':key;
    const hit=(act,dt=0)=>strike(voiced(rig,id),part,id,act,t+dt);
    if(action){hit(action);return;}
    if(part==='print')hit('feed');
    if(part==='reel'){
      for(const node of hit('spin'))if(node.loop)node.stop(t+.92,.035);
      hit('stop',.92);
    }
    if(part==='arm'){hit('drag');hit('drag',.07);hit('lock',.15);hit('release',.23);}
    if(part==='big'||part==='small'){hit('down');hit('up',.24);}
    if(part==='dial')for(const dt of [0,.22,.315,.4])hit('step',dt);
    if(part==='slide'){hit('on');hit('off',.52);}
    if(part==='paper'){hit('open');hit('older',.52);hit('close',1.07);}
  }).catch(()=>{ready=null;tell('錄音未載入，請再試一次');});
}
window.addEventListener('pagehide',silence);
export function button(parent,text,act){
  const b=document.createElement('button');b.type='button';b.textContent=text;
  b.onclick=act;parent.append(b);return b;
}
function recordings(host,contacts){
  const pads=document.createElement('div');pads.className='pads';host.append(pads);
  for(const key of contacts?[...Object.keys(roundFour),'single']:[...Object.keys(roundTwo),...Object.keys(roundThree)]){
    const id=playerMix[key],name=key==='single'?'一顆 D6':mix[key].title;
    const label=id?mix[key].versions[id]:'同一次實擲';
    const b=button(pads,name,()=>{
      for(const other of pads.children)other.classList.toggle('selected',b===other);
      tell(name+' · '+label);silence();sound(key);
    });
    const code=document.createElement('small');code.textContent='▶ '+(id||'D6');b.prepend(code);
  }
  if(contacts)button(pads,'停止試聽',()=>{silence();tell('已停下');});
  tell('點按試聽　／　正式搭配');
}
function lettering(host,type){
  const demo=document.createElement('div');demo.className='letters';
  demo.innerHTML='<input maxlength="12" aria-label="輸入試排文字" value="擲骰與選擇障礙輔助裝置"><div></div><footer></footer>';
  const field=demo.querySelector('input'),target=demo.querySelector('div');
  let paper=true;
  function draw(){
    const p=raster(228,70),value=field.value||'請輸入文字';
    if(paper)stock(p,74);else{
      p.clear('#102f21');for(let i=0;i<70;i+=2)p.box(0,i,228,1,'#153523');
    }
    type.write(p,value,114,26,paper?'#47261b':'#a4ffad',{width:218,max:1,align:'center',gap:1});
    target.replaceChildren(p.canvas);
    tell(paper?'熱感紙　／　固定磨損':'磷光　／　局部掃描線');
  }
  field.oninput=draw;
  for(const [i,text] of ['熱感紙','磷光'].entries())button(demo.querySelector('footer'),text,()=>{paper=i===0;draw();});
  host.append(demo);draw();
}
function sheets(host,type){
  const sample=button(host,'抽出存根',()=>{
    origin=sample;
    const docs=['拉桿行程','送紙節拍'].map((title,i)=>({
      title,seed:43-i,code:'NO. 000'+(2-i),time:'試作記錄',
      rows:[['部件',i?'滾軸':'拉桿'],['狀態',i?'分段推送':'放手後啟動'],['條件',i?'約 996 ms':'85% 行程','result']]
    }));
    reader??=thermalReader({type,cue:phosphor(type).cue,origin:()=>origin,noise:()=>{},onClose:()=>{},
      paperNoise:action=>{sound('paper',action);return true;}});
    reader.read(docs,{origin:'stack',changed:()=>false,restore:i=>{
      location.hash=i?'voices':'pull';
    }});
  });
  sample.className='stubs';
  const p=raster(156,124);stock(p,43);
  type.write(p,'試作存根',78,20,'#352817',{align:'center',gap:3});
  for(let x=10;x<146;x+=6)p.box(x,48,3,1,'#795234');
  type.write(p,'NO. 0002',14,60,'#932b12');
  type.write(p,'02 / 02',14,86,'#795234');
  sample.prepend(p.canvas);
  tell('兩張記錄　／　點按取出');
}
function gallery(host,entry,assets){
  const viewer=document.createElement('div');viewer.className='viewer';
  const photo=document.createElement('img'),bar=document.createElement('div');
  viewer.append(photo,bar);host.append(viewer);
  const choose=(name,path,b)=>{
    photo.src=assets?.[path]||'/docs/'+path+'.png';photo.alt=entry.title+' · '+name;
    tell('試作截圖　／　點圖放大');
    for(const control of bar.children)control.setAttribute('aria-pressed',String(b===control));
  };
  const zoom=document.querySelector('#zoom');
  photo.tabIndex=0;photo.setAttribute('role','button');
  photo.onclick=()=>{const img=zoom.querySelector('img');img.src=photo.src;img.alt=photo.alt;zoom.showModal();};
  photo.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();photo.click();}};
  for(const [name,path] of Object.entries(entry.shots)){
    const b=button(bar,name,()=>choose(name,path,b));
    if(bar.children.length===1)b.click();
  }
}
let serial=0;
export async function demo(el,entry,assets){
  const view=++serial;
  const host=document.createElement('div');host.className='sample';
  el.replaceChildren(host);stop?.();stop=null;silence();
  if(entry.stage==='gallery')return gallery(host,entry,assets);
  if(['audio','impact'].includes(entry.stage))return recordings(host,entry.stage==='impact');
  const type=await font;if(view!==serial)return;
  if(entry.stage==='type')return lettering(host,type);
  if(entry.stage==='paper')return sheets(host,type);
  tell('待機　／　向下拉動');
  stop=lever(host,type,tell,sound);
}
