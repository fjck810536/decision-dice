import originals from './profiles.json';
import trials from './lcd.json';
import * as finish from './scene.js';

export {finish};
const mix=new URL(location.href).searchParams.get('set')==='d';
const base=mix?Object.fromEntries(Object.entries(trials).map(([id,p])=>[id,{
  ...originals.b,id,screen:'s2',tray:'f2',scan:false,underlight:100,...p
}])):originals;
export const names=mix?{d1:'橄欖灰',d2:'豆綠',d3:'豆綠微光'}:{a:'電器行',b:'夜間終端機',c:'投影裝置'};
export const initial=mix?'d2':'b';
export const profiles=Object.keys(base);
const version=mix?4:3;
const storage='decision-dice:lab:machine:v'+version;
const cameras=Object.entries(finish.cameras);
const allowed={
  camera:Object.keys(finish.cameras),tray:['f1','f2'],screen:['s1','s2','s3'],rig:['l1','l2','l3'],
  width:[360,480,640],levels:{min:8,max:64},light:{min:40,max:160},snap:{min:0,max:100},
  scan:[true,false],dither:[true,false],logo:[true,false],
  ...(mix?{tint:{min:0,max:100},lcd:{min:48,max:100},underlight:{min:0,max:140}}:{})
};
function parse(text){
  const raw=JSON.parse(text);
  if(raw.version!==version)throw new Error('設定版本錯誤');
  const settings=structuredClone(base);
  for(const id of profiles){
    for(const [field,range] of Object.entries(allowed)){
      const v=raw.profiles[id][field];
      if(Array.isArray(range)?!range.includes(v):!Number.isInteger(v)||v<range.min||v>range.max){
        throw new Error('無效參數 '+field);
      }
      settings[id][field]=v;
    }
  }
  return settings;
}

export function tuning(panel,changed,notice){
  const $=q=>document.querySelector(q);
  const rail=$('#rail'),angles=$('#angles');
  let settings=structuredClone(base),id=initial,last='',mode;
  if(mix){
    document.title='吉成電機 ｜ 夜間液晶試色';
    $('h1').firstChild.textContent='夜間液晶 ';
    $('#series').href='./';
    $('#series').textContent='回 A／B／C';
    $('#lcd-controls').hidden=false;
    document.querySelectorAll('nav [data-mode]:not([data-mode=all])').forEach((b,i)=>{
      const key=profiles[i];
      b.dataset.mode=key;
      b.firstChild.textContent=key.toUpperCase();
      b.querySelector('span').textContent=names[key];
    });
  }
  try{
    const saved=localStorage.getItem(storage);
    if(saved)settings=parse(saved);
  }catch{notice('無法讀取已存設定，已回到預設值');}
  const encode=()=>JSON.stringify({version,profiles:settings},null,2);
  const chips=profiles.map(k=>{
    const b=document.createElement('button');
    b.textContent='C3-'+k.toUpperCase();b.dataset.target=k;
    b.onclick=()=>target(k);
    $('#targets').append(b);return b;
  });
  const buttons=cameras.map(([key,{title,pitch}])=>{
    const b=document.createElement('button');
    b.dataset.angle=key;
    b.innerHTML=`<canvas aria-hidden="true"></canvas><span><small>${key.toUpperCase()}　${pitch}°</small>${title}</span>`;
    b.onclick=()=>{
      settings[id].camera=key;
      sync();closeShots();
      if(mode==='all')$('button[data-mode='+id+']').click();
    };
    angles.append(b);
    $('#camera').add(new Option(key.toUpperCase()+'　'+title,key));
    return b;
  });
  const fields=Object.keys(allowed).map(name=>[name,$('#'+(name==='tray'?'material':name))]);
  function sync(){
    const profile=settings[id];
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.angle===profile.camera);
    for(const b of chips)b.setAttribute('aria-pressed',b.dataset.target===id);
    for(const [name,el] of fields){
      if(el.type==='checkbox')el.checked=profile[name];
      else el.value=profile[name];
      if(el.type==='range')el.previousElementSibling.textContent=profile[name]+(name==='levels'?'':'%');
    }
    $('#scan').disabled=profile.screen!=='s1';
    if(mix)$('#tint').disabled=$('#lcd').disabled=profile.screen!=='s2';
    changed();
  }
  function target(key){id=key;sync();}
  function closeShots(){
    document.body.classList.remove('angles-open');
    $('#shots').setAttribute('aria-expanded','false');
  }
  function layout(next){
    mode=next;
    closeShots();
    if(document.body.classList.contains('tuning'))$('#close').click();
    changed();
  }
  $('#shots').onclick=()=>{
    if(document.body.classList.contains('angles-open'))return closeShots();
    if(document.body.classList.contains('tuning'))$('#close').click();
    document.body.classList.add('angles-open');
    $('#shots').setAttribute('aria-expanded','true');
    changed();
  };
  $('#fold').onclick=closeShots;
  $('#match').onclick=()=>{
    for(const p of Object.values(settings))p.camera=settings[id].camera;
    sync();
    $('#close').click();
  };
  for(const [name,el] of fields)el.oninput=()=>{
    settings[id][name]=el.type==='checkbox'?el.checked:typeof base[id][name]==='number'?Number(el.value):el.value;
    sync();
  };
  $('#reset').onclick=()=>{settings[id]={...base[id]};sync();};
  $('#save').onclick=()=>{
    try{localStorage.setItem(storage,encode());notice('已儲存三款樣機設定');}
    catch{notice('儲存失敗，請用匯出設定');}
  };
  $('#export').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([encode()],{type:'application/json'}));
    a.download='JC-88-C3-v'+version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  const file=panel.querySelector('input[type=file]');
  $('#import').onclick=()=>file.click();
  file.onchange=async()=>{
    try{
      if(file.files[0].size>16000)throw new Error();
      settings=parse(await file.files[0].text());
      sync();notice('已匯入三款樣機設定');
    }catch{notice('無法匯入，請使用精修台的 v'+version+' 設定檔');}
    file.value='';
  };
  // Contact sheets reuse one renderer. Sample on a phase change or frozen frame,
  // never run five additional redraw loops while the dice are in flight.
  function thumbnails(model,s,paused){
    $('#still-note').textContent=$('[data-still=setup]').disabled?'擲骰後可定格比較':'選取畫面，切換鏡位';
    if(!rail.getClientRects().length||s.phase==='boot')return;
    const p=settings[id];
    const key=JSON.stringify([p,s.phase,s.counts,s.kind,s.mod,s.page,s.roll?.startedAt,
      paused?s.frame:null,paused?s.feed:null,s.pressed,Math.round(s.turn),s.warning]);
    if(last===key)return;
    last=key;
    for(const b of buttons){
      const angle=b.dataset.angle;
      model.view(0,angle);
      model.draw(b.querySelector('canvas'),{...p,camera:angle,width:192},s);
    }
  }
  sync();
  return {target,get:k=>settings[k],closeShots,layout,thumbnails};
}
