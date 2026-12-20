const $=id=>document.getElementById(id);
const versions={a:'舊街機',b:'打烊以後',c:'決策作業'};
const groupNames={top:'頂端細帶',back:'暗骰背景',front:'斜向亮骰'};
const groups={
  '封面與構圖':[
    ['title','字標','c',versions],['field','背景','c',versions],
    ['cut','字內圖形',1,{0:'C0　純文字',1:'C1　骰子切面',2:'C2　分岔',3:'C3　撕口'}],
    ['width','雙機占寬',30,18,70,1,'%'],['center','機身中心',79,58,87,1,'%'],
    ['spot','隱形探照燈',false],['shade','輪廓亮度',100,30,170,5,'%']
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
export const p={...defaults};
const query=new URLSearchParams(location.search);
const version=Object.hasOwn(versions,query.get('preset'))?query.get('preset'):'c';
Object.assign(p,{preset:version,title:version,field:version});
export const wide=matchMedia('(min-width:1050px) and (min-height:640px)');

export function tune(changed){
  const topic=$('topic'),controls=$('inspector'),fields=[];
  const sources=new Map();
  const compact=matchMedia('(max-width:919px), (max-height:639px)');
  function paint(){
    for(const [key,{input,out,units}] of sources){
      if(input.type==='checkbox')input.checked=p[key];
      else input.value=p[key];
      if(out)out.value=input.value+units;
    }
    document.querySelectorAll('[data-preset]').forEach(b=>{
      b.setAttribute('aria-pressed',b.dataset.preset===p.preset);
    });
    for(const f of fields){
      f.hidden=compact.matches&&!f.querySelector('#'+topic.value);
      for(const label of f.querySelectorAll('label'))label.hidden=compact.matches&&!label.querySelector('#'+topic.value);
    }
  }
  function commit(reason){
    paint();
    const url=new URL(location.href);
    for(const [key,value] of Object.entries(p)){
      const base=['title','field'].includes(key)?p.preset:defaults[key];
      if(base===value)url.searchParams.delete(key);
      else url.searchParams.set(key,typeof value==='boolean'?+value:value);
    }
    history.replaceState(history.state,'',url);
    changed(reason);
  }
  function choose(id){
    Object.assign(p,{preset:id,title:id,field:id,glyph:'-',black:false,noTitle:false,noDesk:false,silhouette:false});
    commit('preset');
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
      const v=query.get(key);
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
        if(key==='cut')p.title='c';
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
  if(query.get('tools')!=='1')p.glyph='-';
  for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>choose(b.dataset.preset);
  $('restore').onclick=()=>{Object.assign(p,defaults);commit('preset');};
  compact.addEventListener('change',paint);
  topic.onchange=()=>{
    if(topic.value.startsWith('quick-')){
      p.width=Number(topic.value.slice(6));topic.value='width';commit('width');
    }else paint();
  };
  paint();
  $('hide').addEventListener('click',()=>{p.glyph='-';commit('hide');});
  return choose;
}
