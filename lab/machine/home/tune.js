// Limits are in degrees, desk units, source dots and percentages. The
// compact select and the desktop inspector move the same range elements.
const sections={
  '攝影機':[
    ['pitch','俯角',49,42,58,1,'°'],
    ['distance','距離',90,82,106,1,''],
    ['fov','視野',35,30,40,.5,'°'],
    ['aim','瞄準高度',1.45,-.55,3.45,.1,'']
  ],
  '立體字標':[
    ['size','大小',100,72,120,1,'%'],
    ['offset','上下位置',0,-20,20,1,'px'],
    ['angle','傾角',72,48,90,1,'°'],
    ['depth','厚度',100,0,160,5,'%'],
    ['tracking','字距',1,0,4,.5,''],
    ['leading','行距',2,1,6,.5,'']
  ],
  '照明':[
    ['ambient','環境光',100,40,170,5,'%'],
    ['ink','字標受光',100,45,150,5,'%'],
    ['local','機器局部光',100,30,175,5,'%']
  ],
  '動態':[
    ['speed','跑馬燈速度',100,25,200,5,'%'],
    ['push','推鏡時間',750,300,1500,50,'ms']
  ]
};
const specs=Object.values(sections).flat();
const switches={marquee:true,fixed:false};
const defaults={...Object.fromEntries(specs.map(([id,,value])=>[id,value])),...switches};
export const settings={...defaults};
const $=s=>document.querySelector(s);

// Keep both near corners inside the shot, even when a narrow lens and
// short distance are requested together. Preserve the requested value.
export function distance(){
  const {pitch,distance,fov,aim}=settings;
  const rad=pitch*Math.PI/180;
  return Math.max(distance,15.35/(Math.tan(fov*Math.PI/360)*2/3*.94)
    +16*Math.cos(rad)+(3.6-aim)*Math.sin(rad));
}

export function tune(invalidate){
  const source=new URLSearchParams(location.search);
  const ranges=new Map();
  const compact=$('#compact'),select=compact.querySelector('select');
  const desktop=matchMedia('(min-width:920px) and (min-height:640px)');
  function paint(){
    for(const [key,{input,output,unit}] of ranges){
      input.value=settings[key];
      input.setAttribute('aria-valuetext',input.value+unit);
      const limited=key==='distance'&&distance()>settings.distance;
      output.value=limited?'≥'+Math.ceil(distance()):input.value+unit;
      output.title=limited?'保留兩台機器邊界的最近距離':'';
    }
    for(const key of Object.keys(switches))$('#'+key).setAttribute('aria-pressed',settings[key]);
    invalidate();
  }
  function remember(){
    const url=new URL(location.href);
    for(const [key,value] of Object.entries(settings)){
      if(value===defaults[key])url.searchParams.delete(key);
      else url.searchParams.set(key,+value);
    }
    history.replaceState(history.state,'',url);
  }
  for(const [name,items] of Object.entries(sections)){
    const field=document.createElement('fieldset');
    const legend=document.createElement('legend');legend.textContent=name;
    field.append(legend);$('#controls').append(field);
    const group=document.createElement('optgroup');group.label=name;
    select.append(group);
    for(const [key,caption,value,min,max,step,unit] of items){
      group.append(new Option(caption,key));
      const label=document.createElement('label'),title=document.createElement('span');
      const input=document.createElement('input'),output=document.createElement('output');
      title.textContent=caption;
      Object.assign(input,{type:'range',min,max,step,id:key,value});
      input.setAttribute('aria-label',name+' '+caption);
      output.setAttribute('for',key);
      if(source.get(key)?.trim()&&Number.isFinite(+source.get(key)))input.value=source.get(key);
      settings[key]=+input.value;
      input.oninput=()=>{settings[key]=+input.value;paint();};
      input.onchange=remember;
      label.append(title,input,output);field.append(label);
      ranges.set(key,{label,input,output,field,unit});
    }
  }
  for(const key of Object.keys(switches)){
    if(['0','1'].includes(source.get(key)))settings[key]=source.get(key)==='1';
    $('#'+key).onclick=()=>{settings[key]=!settings[key];paint();remember();};
  }
  function layout(){
    for(const [id,{label,field}] of ranges){
      (desktop.matches||select.value!==id?field:compact).append(label);
    }
    invalidate();
  }
  select.onchange=layout;desktop.addEventListener('change',layout);
  $('#restore').onclick=()=>{Object.assign(settings,defaults);paint();remember();};
  layout();paint();
}
