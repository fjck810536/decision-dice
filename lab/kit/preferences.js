import defaults from './presets.json';
import { icon, drawer } from './parts.js';

export const ranges = {
  light: ['光源強度',55,140,1,'%'], grain:['材質顆粒',0,100,1,'%'],
  resolution:['畫面解析度',120,540,30,'px'], tones:['色階',4,128,4,'階'],
  shadow:['投影濃度',0,130,1,'%'], tracking:['字距',-50,110,5,'‰'],
  travel:['按壓行程',1,9,1,'px'], speed:['動作時長',50,180,5,'%']
};
export const fresh = () => structuredClone(defaults);
export function parsePreset(raw) {
  const value=JSON.parse(raw);
  if(value.version!==1) throw new Error('預設版本不符');
  const result=fresh();
  for (const skin of ['a','b']) {
    for (const [field,[label,min,max,step]] of Object.entries(ranges)) {
      const n=value.skins?.[skin]?.[field];
      if (!Number.isInteger(n)||n<min||n>max||(n-min)%step) throw new Error(label+' 的數值不符');
      result[skin][field]=n;
    }
  }
  return { skins:result, note: String(value.note||'').slice(0,600) };
}
export function properties(unit, p){
  const vars={light:p.light/100,grain:p.grain/220,shade:p.shadow/100,lift:p.travel+'px',rate:p.speed/100};
  for(const [k,v] of Object.entries(vars)) unit.style.setProperty('--'+k,v);
}
export function settings(panel, onChange, notify, storageKey='toy-lab:v1') {
  let target='a';
  let skins=fresh(), note='';
  const encode=()=>JSON.stringify({version:1, skins, note},null,2);
  const load=raw=>{ ({skins,note}=parsePreset(raw)); };
  try { const previous = localStorage.getItem(storageKey); if(previous) load(previous); } catch {notify('改用內建參數');}
  panel.innerHTML=`<header><strong>外觀與手感</strong><button id="dismiss" aria-label="關閉調校">${icon('close')}</button></header>
    <nav class="tabs"><button data-skin="a">A　舊店決策器</button><button data-skin="b">B　私人軟體</button></nav>
    <div class="sliders">${Object.entries(ranges).map(([k,[label,min,max,step]])=>
      `<label>${label}<output></output><input type="range" data-param="${k}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
    ${drawer('試玩筆記', '<textarea aria-label="試玩筆記" rows="3" maxlength="600" placeholder="偏好哪一款？另一款想保留什麼？"></textarea>')}
    <div class="manage">
      <button id="save">${icon('save')}儲存此組</button><button id="undo">讀取已存</button>
      <button id="export">匯出 JSON</button><button id="import">匯入 JSON</button>
      <button id="reset">還原本款原始設定</button>
    </div>
    <input hidden type="file" accept="application/json,.json">
    <p>兩款分開調校，一起儲存。筆記與設定只留在此瀏覽器，可匯出交給下一輪設計。</p>`;
  const $=selector=>panel.querySelector(selector);
  const file=$('[type=file]');
  const sync=()=>{
    panel.querySelectorAll('[data-skin]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.skin===target));
    panel.querySelectorAll('[data-param]').forEach(el=>{
      const field=el.dataset.param;
      el.value=skins[target][field];
      el.previousElementSibling.textContent=el.value+' '+ranges[field][4];
    });
    $('textarea').value=note;
  };
  function refresh(){sync(); onChange(skins);}
  panel.addEventListener('input',({target:el})=>{
    if (el.matches('textarea')) note=el.value;
    if(!el.dataset.param)return;
    skins[target][el.dataset.param]=Number(el.value);
    refresh();
  });
  file.onchange=async()=>{
    try{
      if(!file.files.length)return;
      if(file.files[0].size>16384) throw new Error('設定檔過大');
      load(await file.files[0].text());refresh();notify('已套用匯入設定');
    }catch{notify('無法匯入，請使用實驗室 v1 設定檔');}
    finally{file.value='';}
  };
  panel.addEventListener('click',event=>{
    const btn=event.target.closest('button');
    if(!btn)return;
    if(btn.dataset.skin){target=btn.dataset.skin;sync();return;}
    try{
      switch(btn.id){
        case 'reset':skins[target]=fresh()[target];refresh();break;
        case 'save':localStorage.setItem(storageKey,encode());notify('兩款參數與筆記已儲存');break;
        case 'undo':{
          const data=localStorage.getItem(storageKey);
          if(!data)return notify('尚無已存設定');
          load(data);refresh();notify('已回復儲存的版本');break;
        }
        case 'export':{
          const href=URL.createObjectURL(new Blob([encode()],{type:'application/json'}));
          const link=document.createElement('a');
          link.href=href; link.download='toy-lab-v1.json';link.click();
          setTimeout(()=>URL.revokeObjectURL(href),1500);break;
        }
        case 'import':file.click();break;
      }
    }catch{notify('無法使用瀏覽器儲存空間，可改用 JSON 匯出');}
  });
  sync();
  return {initial:skins, select(skin){target=skin;sync();}};
}
