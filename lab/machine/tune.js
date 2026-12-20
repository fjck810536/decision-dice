import base from './profiles.json';

export const names={c1:'粗粒點陣',c2:'早期 3D',c3:'小畫家'};
export const profiles=Object.keys(names);
const fields={
  width:['內部寬度',[240,320,360,480]],
  fps:['每秒畫格',[12,18,24]],
  shadow:['陰影尺寸',[64,128,256]],
  levels:['色階',5,64],light:['桌燈',40,160],snap:['頂點吸附',0,100],
  smooth:['機身雙線性取樣'],dither:['有序抖色'],grain:['底片顆粒'],scan:['掃描線'],logo:['顯示銘牌']
};
export function parseSettings(text){
  const raw=JSON.parse(text);
  if(raw.version!==2)throw new Error('版本錯誤');
  const next=structuredClone(base);
  for(const key of profiles){
    for(const [prop,[,list,max]] of Object.entries(fields)){
      const value=raw.profiles[key][prop];
      const valid=Array.isArray(list)?list.includes(value):
        max?Number.isInteger(value)&&value>=list&&value<=max:typeof value==='boolean';
      if(!valid)throw new Error('參數錯誤');
      next[key][prop]=value;
    }
  }
  return next;
}
export function tuning(panel,changed,notice){
  const find=q=>panel.querySelector(q);
  const storage='decision-dice:lab:machine:v2';
  let settings=structuredClone(base),key='c2';
  try{const saved=localStorage.getItem(storage);if(saved)settings=parseSettings(saved);}
  catch{notice('改用內建顯像設定');}
  const encode=()=>JSON.stringify({version:2,profiles:settings},null,2);
  find('#targets').innerHTML=profiles.map(k=>`<button data-target="${k}">${k.toUpperCase()}</button>`).join('');
  find('#fields').innerHTML=Object.entries(fields).map(([id,[label,values,max]])=>{
    const input=Array.isArray(values)?`<select id="${id}">${values.map(x=>`<option>${x}</option>`).join('')}</select>`:
      max?`<output></output><input id="${id}" type="range" min="${values}" max="${max}">`:
      `<input id="${id}" type="checkbox">`;
    return `<label>${label}${input}</label>`;
  }).join('');
  function sync(){
    for(const b of panel.querySelectorAll('[data-target]'))b.setAttribute('aria-pressed',b.dataset.target===key);
    for(const id of Object.keys(fields)){
      const el=find('#'+id),value=settings[key][id];
      if(el.type==='checkbox')el.checked=value;
      else el.value=value;
      if(el.type==='range')el.previousElementSibling.textContent=value;
    }
  }
  const target=k=>{key=k;sync();};
  find('#targets').onclick=e=>{if(e.target.dataset.target)target(e.target.dataset.target);};
  find('#fields').oninput=e=>{
    const el=e.target;
    settings[key][el.id]=el.type==='checkbox'?el.checked:Number(el.value);
    sync();changed();
  };
  find('#reset').onclick=()=>{settings[key]={...base[key]};sync();changed();};
  find('#save').onclick=()=>{
    try{localStorage.setItem(storage,encode());notice('三款顯像設定已儲存');}
    catch{notice('無法寫入，請用匯出設定');}
  };
  find('#export').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([encode()],{type:'application/json'}));
    a.download='JC-88-profiles.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  const file=find('input[type=file]');
  find('#import').onclick=()=>file.click();
  file.onchange=async()=>{
    try{
      if(file.files[0].size>16000)throw new Error();
      settings=parseSettings(await file.files[0].text());
      sync();changed();notice('已匯入三款設定');
    }catch{notice('無法匯入，請使用機器的 v2 設定檔');}
    file.value='';
  };
  sync();
  return {target,get:k=>settings[k]};
}
