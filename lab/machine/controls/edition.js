import * as scene from '../refine/scene.js';
import {panel} from './parts.js';
import base from './profile.json';
export * as operation from './operation.js';

export const finish={...scene,panel};
export const initial='v22',profiles=[initial],names={v22:'夜間液晶　／　2.2'};
const key='decision-dice:lab:machine:v5';
const controls=[
  '內照式擲骰鍵',
  ['watts','燈泡亮度',45,150],['transmission','鍵帽透光',15,100],
  ['reach','紅光範圍',65,135],['warm','亮起',60,500,'ms'],['cool','熄滅',55,420,'ms'],
  '旋鈕與鍵程',
  ['damping','旋鈕阻尼',25,100],['stride','滑動一格',14,44,'px'],
  ['stroke','按鍵行程',50,125],['spring','回彈',60,310,'ms'],
  'D2 顯示與照明',
  ['lcd','液晶亮度',48,100],['tint','液晶色調',0,100],['underlight','盤底光',0,140]
];
function decode(text){
  const {version,profile}=JSON.parse(text);
  if(version!==5||!Object.hasOwn(scene.cameras,profile.camera))throw Error();
  const next={...base,camera:profile.camera};
  for(const [name,,min,max] of controls.filter(Array.isArray)){
    const value=profile[name];
    if(!Number.isInteger(value)||value<min||value>max)throw Error();
    next[name]=value;
  }
  return next;
}

export function tuning(panel,changed,notice){
  const $=q=>document.querySelector(q);
  let settings={...base};
  try{
    const saved=localStorage.getItem(key);
    if(saved)settings=decode(saved);
  }catch{notice('調校檔無法讀取，已恢復 D2');}
  const inputs=[];
  const camera=$('#camera');
  for(const [id,c] of Object.entries(scene.cameras))camera.add(new Option(id.toUpperCase()+'　'+c.title,id));
  camera.onchange=()=>{settings.camera=camera.value;changed();};
  for(const row of controls){
    if(typeof row==='string'){
      const title=document.createElement('h2');title.textContent=row;$('#settings').append(title);
      continue;
    }
    const [name,label,min,max,unit='%']=row;
    const l=document.createElement('label');
    l.htmlFor=name;l.textContent=label;
    const range=document.createElement('input');
    Object.assign(range,{type:'range',min,max,id:name});
    const output=document.createElement('output');
    l.append(output,range);$('#settings').append(l);
    inputs.push(()=>{range.value=settings[name];output.textContent=range.value+unit;});
    range.oninput=()=>{settings[name]=Number(range.value);output.textContent=range.value+unit;changed();};
  }
  function sync(){
    camera.value=settings.camera;for(const paint of inputs)paint();changed();
  }
  const encode=()=>JSON.stringify({version:5,profile:settings},null,2);
  $('#save').onclick=()=>{
    try{localStorage.setItem(key,encode());notice('已儲存操作台設定');}
    catch{notice('無法儲存，請匯出設定');}
  };
  $('#reset').onclick=()=>{settings={...base};sync();notice('已還原 D2 操作台');};
  $('#export').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([encode()],{type:'application/json'}));
    a.download='JC-88-v5.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };
  const file=panel.querySelector('input[type=file]');
  $('#import').onclick=()=>file.click();
  file.onchange=async()=>{
    try{
      if(file.files[0].size>16000)throw Error();
      settings=decode(await file.files[0].text());sync();notice('已匯入設定');
    }catch{notice('請使用有效的 v5 操作台設定');}
    file.value='';
  };
  function closeShots(){
    document.body.classList.remove('angles-open');
    $('#shots').setAttribute('aria-expanded','false');
  }
  $('#shots').onclick=()=>{
    if(document.body.classList.contains('angles-open'))return closeShots();
    $('#close').click();document.body.classList.add('angles-open');
    $('#shots').setAttribute('aria-expanded','true');changed();
  };
  $('#fold').onclick=closeShots;
  $('#clean').onclick=()=>{
    closeShots();$('#close').click();
    const on=document.body.classList.toggle('clean');
    $('#clean').setAttribute('aria-pressed',on);
    $('#clean').textContent=on?'返回工具':'純試玩';
    changed();
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&document.body.classList.contains('clean'))$('#clean').click();
  });
  const buffer=document.createElement('canvas');
  const samples=[...document.querySelectorAll('.samples canvas')];
  let previous='';
  function thumbnails(model,s){
    $('#still-note').textContent=$('[data-still=setup]').disabled?'擲骰後可定格比較':'使用上次實擲記錄';
    if(!$('#rail').getClientRects().length)return;
    const id=JSON.stringify(settings);
    if(previous===id)return;
    previous=id;
    model.view(0,settings.camera);
    const pose=[[0,0],[1,0],[1,1],[.21,.35]];
    for(const [i,canvas] of samples.entries()){
      const [heat,fire]=pose[i];
      model.draw(buffer,settings,{...s,heat,depth:{...s.depth,fire}});
      const key=model.projected(buffer.width,buffer.height).find(k=>k.id==='fire');
      const side=Math.round(Math.max(key.w,key.h)*1.28);
      canvas.width=canvas.height=side;
      canvas.getContext('2d').drawImage(buffer,Math.min(buffer.width-side,Math.round(key.x-side/2)),Math.round(key.y-side/2),side,side,0,0,side,side);
    }
  }
  sync();
  return {target(){},get:()=>settings,closeShots,thumbnails};
}
