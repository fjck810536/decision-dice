import {mixes,mixNames,inks,entries,fields,comparisons,finishes,letters,screens,letterNames,treatments,treatment,series} from './study.js';
const $=id=>document.getElementById(id);
const versions={a:'舊街機',b:'打烊以後',c:'決策作業'};
const faces=Object.fromEntries(Object.entries(mixNames).slice(1));
const groupNames={top:'頂端細帶',back:'暗骰背景',front:'斜向亮骰'};
const groups={
  'A × C　打樣':[
    ['axis','並排內容','set',{...comparisons,depth:'陰極字厚',assortment:'只換骰型',tube:'只換映像管'}],
    ['title','字標','c',{...versions,...faces}],
    ['ink','字標配色','bone',inks],
    ['entry','入口綠字','ivory',{...entries,...letterNames}],
    ['field','背景','c',{...versions,...fields}],
    ['density','骰影濃度',100,0,220,5,'%'],
    ['lamp','機台光線','off',{off:'L0 石墨斷電',rake:'L1 隨指照明',desk:'L2 暖光照殼',live:'L3 雙機通電'}],
    ['spot','隱形探照燈',false],['beam','探照亮度',100,0,200,5,'%'],
    ['shade','輪廓亮度',100,30,170,5,'%']
  ],
  '入口與感應':[
    ['aim','投光定位','follow',{follow:'跟隨游標',zones:'固定雙區'}],
    ['depth','陰極字厚',0,0,5,1,'px'],
    ['size','入口字級',36,26,44,1,'px'],['hue','入口色相',151,60,190,1,'°'],
    ['rest','待機亮度',64,20,100,1,'%'],['hot','感應亮度',96,40,100,1,'%'],
    ['halo','光暈範圍',5,0,14,1,'px']
  ],
  '骰型與玻璃':[
    ['assortment','背景骰型','six',treatments.assortment],
    ['tube','映像管','t0',treatments.tube],
    ['scan','掃描線',0,0,12,1,'%'],['edge','暗角',0,0,24,1,'%'],
    ['bloom','磷光擴散',0,0,35,1,'%'],['glass','玻璃底光',0,0,20,1,'%'],
    ['spill','外溢光',0,0,25,1,'%']
  ],
  '封面與構圖':[
    ['cut','字內圖形',1,{0:'C0　純文字',1:'C1　骰子切面',2:'C2　分岔',3:'C3　撕口'}],
    ['width','雙機占寬',30,18,70,1,'%'],['center','機身中心',79,58,87,1,'%']
  ],
  '攝影機':[
    ['pitch','俯角',30,12,65,1,'°'],['fov','視野',38,22,58,1,'°'],
    ['yaw','水平角度',0,-18,18,1,'°'],['push','走近時間',1500,500,3000,50,'ms']
  ],
  '動態與檢視':[
    ['tempo','節拍速度',100,25,200,5,'%'],['black','純黑背景',false],
    ['noDesk','隱藏機器',false],['noTitle','隱藏文字',false],['silhouette','純剪影',false]
  ],
  '字形放大鏡':[
    ['glyph','逐字檢視','-',{'-':'整張封面',...Object.fromEntries(Array.from('擲骰與選擇障礙輔助裝置',c=>[c,c]))}],
    ['zoom','原始像素',4,{1:'1 ×',4:'4 ×'}]
  ]
};
for(const [id,name] of Object.entries(groupNames)){
  groups['A ・ '+name]=[
    [id+'On','顯示',true],[id+'Speed','速度',100,10,300,5,'%'],
    [id+'Alpha','不透明度',{top:79,back:16,front:73}[id],0,100,1,'%'],
    [id+'Reverse','反向',false],[id+'Size','尺寸',100,40,170,5,'%']
  ];
}
const defaults={preset:'c',...Object.fromEntries(Object.values(groups).flat().map(([key,,value])=>[key,value]))};
function initial(id){
  return {...defaults,preset:id,...(finishes[id]??mixes[id]??{title:id,field:id})};
}
const query=new URLSearchParams(location.search);
const version=query.get('preset');
export const p=initial(Object.hasOwn(versions,version)||series(version)!=='legacy'?version:'c');
export const enhanced=()=>series(p.preset)==='finish';
const extras=new Set(['入口與感應','骰型與玻璃']);
const custom=new Set(['size','hue','rest','hot','halo']);
export const wide=matchMedia('(min-width:640px) and (min-height:640px)');

export function tune(changed){
  const topic=$('topic'),controls=$('inspector'),fields=[];
  const sources=new Map();
  const phone=matchMedia('(max-width:390px)');
  const compact=matchMedia('(max-width:919px), (max-height:639px)');
  function paint(){
    for(const [key,{input,out,units}] of sources){
      if(input.type==='checkbox')input.checked=p[key];
      else input.value=p[key];
      if(out)out.value=input.value+units;
    }
    const generation=series(p.preset),latest=enhanced();
    document.body.classList.toggle('finish',latest);
    $('series').value=generation;
    for(const opt of $('axis').options){
      opt.hidden=opt.disabled=latest?!Object.hasOwn(treatments,opt.value):!Object.hasOwn(comparisons,opt.value);
    }
    for(const opt of $('entry').options)opt.disabled=opt.hidden=!latest&&!!letters[opt.value];
    $('lamp').querySelector('[value=rake]').textContent=p.aim==='zones'?'L1 局部照明':'L1 隨指照明';
    for(const field of custom)$(field).disabled=!letters[p.entry];
    $('depth').disabled=p.entry!=='g5';
    for(const group of topic.children)if(extras.has(group.label))group.hidden=group.disabled=!latest;
    if(topic.selectedOptions[0]?.closest('optgroup')?.disabled)topic.value='entry';
    for(const [i,label] of ['2.7　A／B／C','2.8　A × C','2.9　映像管'].entries()){
      $('series').options[i].textContent=phone.matches?label.slice(0,3):label;
    }
    document.title='擲骰與選擇障礙輔助裝置　／　互動媒體玩具實驗室 '+(latest?'2.9':generation==='mix'?'2.8':'2.7');
    document.querySelectorAll('[data-preset]').forEach(b=>{
      b.hidden=series(b.dataset.preset)!==generation;
      b.setAttribute('aria-pressed',b.dataset.preset===p.preset);
    });
    const narrow=!wide.matches||generation==='legacy';
    const axis=topic.querySelector('[value=axis]');
    axis.disabled=axis.hidden=narrow;
    if(narrow&&topic.value==='axis')topic.value=generation!=='legacy'?'lamp':'title';
    for(const f of fields){
      f.hidden=(!latest&&extras.has(f.dataset.name))||compact.matches&&!f.querySelector('#'+topic.value);
      for(const label of f.querySelectorAll('label')){
        label.hidden=(narrow&&label.contains($('axis')))||(compact.matches&&!label.querySelector('#'+topic.value));
      }
    }
  }
  function commit(reason){
    paint();
    const url=new URL(location.href);
    const current=initial(p.preset);
    // URL parameters override first the preset, then its selected ink/glass.
    if(enhanced())Object.assign(current,letters[p.entry],screens[p.tube]);
    for(const [key,value] of Object.entries(p)){
      const base=key==='preset'?defaults.preset:current[key];
      if(base===value)url.searchParams.delete(key);
      else url.searchParams.set(key,typeof value==='boolean'?+value:value);
    }
    history.replaceState(history.state,'',url);
    changed(reason);
  }
  function choose(id){
    if(finishes[id]){
      if(id!=='e0'&&p.preset!=='e0'){
        Object.assign(p,{preset:id,...treatment('entry',finishes[id].entry)});
      }else Object.assign(p,initial(id));
    }else if(!mixes[id]&&!mixes[p.preset]){
      Object.assign(p,{preset:id,title:id,field:id,glyph:'-',black:false,noTitle:false,noDesk:false,silhouette:false});
    }else if(id!=='d0'&&mixes[id]&&mixes[p.preset]&&p.preset!=='d0'){
      const {title,ink,field,entry}=mixes[id];
      Object.assign(p,{preset:id,title,ink,field,entry,glyph:'-',black:false,noTitle:false,noDesk:false,silhouette:false});
    }else Object.assign(p,initial(id));
    commit('preset');
  }
  // Switching generations should not discard a tuned 2.7 composition.
  const saved={};
  $('series').onchange=()=>{
    saved[series(p.preset)]={...p};
    const next=$('series').value;
    Object.assign(p,saved[next]??initial({mix:'d2',legacy:'c',finish:'e2'}[next]));
    commit('preset');
  };
  if(enhanced()){
    const entry=query.get('entry'),tube=query.get('tube');
    if(Object.hasOwn(letters,entry))Object.assign(p,treatment('entry',entry));
    if(Object.hasOwn(treatments.tube,tube))Object.assign(p,treatment('tube',tube));
  }
  for(const [name,options] of Object.entries(groups)){
    const group=document.createElement('optgroup');
    group.label=name;topic.append(group);
    const f=document.createElement('fieldset'),title=document.createElement('legend');
    title.textContent=name;f.dataset.name=name;f.append(title);fields.push(f);controls.append(f);
    for(const [key,caption,base,min,max,step,units=''] of options){
      const label=document.createElement('label'),tag=document.createElement('span');
      group.append(new Option((name.startsWith('A ・')?name.slice(4)+' ':'')+caption,key));
      tag.textContent=caption;label.append(tag);
      const input=document.createElement(typeof min==='object'?'select':'input');
      const v=!enhanced()&&extras.has(name)?null:query.get(key);
      let out;
      input.id=key;input.setAttribute('aria-label',name+' '+caption);
      label.append(input);
      if(input.tagName==='SELECT'){
        for(const [k,t] of Object.entries(min))input.append(new Option(t,k));
        if(v!==null&&Object.hasOwn(min,v))p[key]=typeof base==='number'?+v:v;
      }else if(typeof base==='boolean'){
        input.type='checkbox';
        if(v==='0'||v==='1')p[key]=v==='1';
      }else{
        Object.assign(input,{type:'range',min,max,step});
        if(v?.trim()&&Number.isFinite(+v)){input.value=v;p[key]=+input.value;}
        out=document.createElement('output');out.setAttribute('for',key);label.append(out);
      }
      sources.set(key,{input,out,units});
      input.oninput=()=>{
        p[key]=typeof base==='boolean'?input.checked:typeof base==='number'?+input.value:input.value;
        if(key==='entry'||key==='tube')Object.assign(p,treatment(key,p[key]));
        if(Object.hasOwn(screens.t0,key)&&p.tube==='t0')p.tube='t1';
        if(key==='assortment'&&!['roll','slide','still'].includes(p.field))p.field='roll';
        if(key==='cut'&&!faces[p.title])p.title='c';
        if(key==='ink'&&!faces[p.title])p.title='d2';
        if(key==='density'&&!['roll','slide','still'].includes(p.field))p.field='roll';
        if(name.startsWith('A ・')){p.field='a';p.black=false;}
        if(key==='glyph')p.noTitle=false;
        commit(key);
      };
      f.append(label);
      if(key==='width'){
        const menu=document.createElement('optgroup');
        menu.label='雙機占寬快選';
        topic.append(menu);
        const quick=document.createElement('div');quick.className='quick';
        for(const w of [20,30,45,60]){
          menu.append(new Option(w+'%','quick-'+w));
          const b=document.createElement('button');b.textContent=w+'%';
          b.onclick=()=>{p.width=w;commit('width');};quick.append(b);
        }
        f.append(quick);
      }
    }
  }
  if(enhanced()&&!Object.hasOwn(treatments,p.axis))p.axis='entry';
  if(!enhanced()&&!Object.hasOwn(comparisons,p.axis))p.axis='set';
  if(!enhanced()&&letters[p.entry])p.entry=initial(p.preset).entry;
  if(query.get('tools')!=='1')p.glyph='-';
  for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>choose(b.dataset.preset);
  $('restore').onclick=()=>{Object.assign(p,initial(series(p.preset)==='legacy'?'c':p.preset));commit('preset');};
  compact.addEventListener('change',paint);
  wide.addEventListener('change',paint);
  phone.addEventListener('change',paint);
  topic.onchange=()=>{
    if(topic.value.startsWith('quick-')){
      p.width=Number(topic.value.slice(6));topic.value='width';commit('width');
    }else paint();
  };
  paint();
  $('hide').addEventListener('click',()=>{p.glyph='-';commit('hide');});
  return function pick(option){
    if(series(p.preset)==='legacy')return choose(option.preset);
    const {label,...values}=option;
    Object.assign(p,values);
    commit('pick');
  };
}
