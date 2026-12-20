import {groups,parts,benches} from './catalog.js';
import {demo,button,mute} from './samples.js';
import {reading} from './reading.js';
import sounds from '../sound/near/CREDITS.md?raw';
import font from '../machine/type/terminal-OFL.txt?raw';
import sources from '../sound/near/sources.json';
import review from '../../docs/retrospective.md?raw';
import research from '../../docs/parts.md?raw';

const $=s=>document.querySelector(s);
const offline=location.protocol==='file:';
const pictures=globalThis.partsPictures;
const repo='https://github.com/fjck810536/decision-dice/blob/8d96c2b8de7a6cb82b8ce8662eff5a9f77d82176/';
const key='toy-workshop:draft:1';
let local=true,state={picked:[],track:0,fields:{}};
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'));}catch{local=false;}
state.picked=state.picked.filter(id=>parts.some(p=>p.id===id));
let group='全部',only=false,current,sound=true;
const find=id=>parts.find(p=>p.id===id);
const number=p=>String(parts.indexOf(p)+1).padStart(2,'0');
const selected=p=>state.picked.includes(p.id);
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));}catch{local=false;}
}
function node(parent,tag,text){
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
function link(parent,name,url){
  const a=node(parent,'a',name);a.href=url;a.target='_blank';a.rel='noopener';return a;
}
const items=$('#items'),input=$('input[type=search]');
function list(){
  const words=input.value.toLowerCase().trim().split(/\s+/);
  const matches=parts.filter(p=>(group==='全部'||group===p.group)&&(!only||selected(p))&&
    words.every(w=>JSON.stringify(p).toLowerCase().includes(w)));
  items.replaceChildren();
  $('#total').textContent=matches.length+' / '+parts.length+' 件';
  $('#picked').setAttribute('aria-pressed',only);
  for(const p of matches){
    const b=button(items,'',()=>show(p));
    b.dataset.id=p.id;
    node(b,'b',number(p));node(b,'span',p.title);node(b,'small',selected(p)?'已選':p.kind);
    b.classList.toggle('selected',selected(p));
    b.setAttribute('aria-current',String(p===current));
  }
  if(!matches.length)node(items,'p',only?'沒有符合的已選零件。':'換個字，或切回全部分類。');
  return matches;
}
function filter(){
  for(const b of $('#filters').children)b.setAttribute('aria-pressed',String(group===b.textContent));
  const matches=list();
  if(matches.length&&!matches.includes(current))show(matches[0]);
}
for(const name of ['全部',...groups])button($('#filters'),name,()=>{group=name;filter();});
input.oninput=filter;
$('#picked').onclick=()=>{only=!only;filter();};
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!document.querySelector('dialog[open]')&&!e.target.matches('input,textarea')){
    e.preventDefault();input.focus();
  }
});
function pickLabel(){
  $('#count').textContent=state.picked.length;
  $('#pick').textContent=selected(current)?'✓ 已選用':'＋ 選入新作';
  $('#pick').setAttribute('aria-pressed',selected(current));
}
function toggle(p){
  if(selected(p))state.picked.splice(state.picked.indexOf(p.id),1);
  else state.picked.push(p.id);
  save();pickLabel();filter();
}
$('#pick').onclick=()=>toggle(current);
function show(p){
  current=p;
  if(location.hash!=='#'+p.id)history.replaceState(null,'','#'+p.id);
  $('#folio').textContent='NO. '+number(p)+'　/　'+p.group;
  $('#mode').textContent={gallery:'對照試片',lever:'行程測試',paper:'抽取試片',type:'文字打樣',audio:'機械錄音',impact:'接觸取樣'}[p.stage];
  $('#name').textContent=p.title;$('#hint').textContent=p.tryIt;
  $('#lesson').textContent=p.lesson;$('#ask').textContent=p.ask;
  $('#record').href=repo+p.doc;
  $('#openLab').href='../'+p.lab;
  $('#openLab').hidden=offline;
  $('#files').replaceChildren();$('.links details').open=false;
  for(const file of p.files)link($('#files'),file,repo+file);
  pickLabel();
  for(const b of items.querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.id===p.id));
  const active=items.querySelector('[aria-current=true]');
  if(active){
    if(matchMedia('(max-width:720px)').matches)items.scrollLeft=active.offsetLeft-items.offsetLeft-12;
    else if(active.offsetTop<items.scrollTop||active.offsetTop+active.offsetHeight>items.offsetHeight+items.scrollTop)items.scrollTop=active.offsetTop-90;
  }
  demo($('#stage'),p,pictures).catch(()=>$('#readout').textContent='未載入，請重新開啟');
}
$('#audio').onclick=()=>{
  sound=!sound;mute(!sound);$('#audio').textContent=sound?'聲音開':'聲音關';$('#audio').setAttribute('aria-pressed',sound);
};
const sheet=$('#sheet'),body=$('#body');
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('button').onclick=()=>dialog.close();
  if(dialog.id==='zoom')dialog.querySelector('img').onclick=()=>dialog.close();
}
function popup(title){
  body.replaceChildren();$('#sheet h2').textContent=title;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
}
function note(title,text,folder='docs/'){
  const d=node(body,'details','');node(d,'summary',title);
  d.ontoggle=()=>{
    if(!d.open||d.childElementCount>1)return;
    if(!folder)node(d,'pre',text);
    else reading(d,text,repo+folder);
  };
}
$('#credits').onclick=()=>{
  popup('錄音與字型授權');
  node(body,'p','這裡使用近聽室音帶與正格點黑的改名點陣子集。移植時一併保留原作者、原作連結、修改記錄和授權全文。');
  note('錄音作者與裁切範圍',sounds,'lab/sound/near/');note('字型授權',font,null);
  for(const s of sources)link(body,s.title+' · '+s.author+' · '+s.license,s.page);
};
$('#catalog').onclick=()=>{
  popup('考察與原型');
  node(body,'h3','從哪裡繼續');
  note('階段覆盤與下一件的問法',review);note('考察紀錄、實驗索引與移植說明',research);
  node(body,'h3','試作入口');
  if(offline)node(body,'p','完整原型需在專案執行 npm run parts。此檔可獨立操作試片、試音和匯出開工單。');
  for(const [name,path] of benches){
    if(offline)node(body,'div',name+'　/lab/'+path);else link(body,name+' ↗','../'+path);
  }
  node(body,'h3','研究原文');
  for(const [,name,url] of research.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g))link(body,name,url);
};
const tracks=[
  ['想法很多','先分清不能失去的體驗和可以換掉的做法。','想留下的那一刻','腦中的做法，哪些可以刪？','這次刻意不做什麼？'],
  ['從空白開始','先挑一個願意連玩三次的動作。只做它的回應。','在哪裡，誰在玩？','選一個動作，拉、吹、翻、等，或你想到的','希望他下一秒注意到什麼？']
];
const shared=['最不想看到的反例','第一次怎麼做？第十次想跳過什麼？','哪裡可以取消？何時才算完成？','第一輪只改哪一項？怎樣算通過？'];
function questions(){
  return ['作品暫名',...tracks[state.track].slice(2),...shared,...state.picked.map(id=>find(id).ask)];
}
function draft(){
  const lines=['# '+(state.fields['作品暫名']||'未命名玩具'),'','## '+tracks[state.track][0]];
  for(const title of questions().slice(1))lines.push('','### '+title,state.fields[title]?.trim()||'待試作');
  lines.push('','## 想帶走的零件');
  for(const id of state.picked){
    const p=find(id);
    lines.push('','### '+p.title,p.lesson,'','試法　'+p.tryIt,'','原型　/lab/'+p.lab,'',...p.files.map(f=>'- ['+f+']('+repo+f+')'));
  }
  lines.push('','## 試玩後補記','','- [ ] 留下原版與試作版本、實機、同一輸入和觀察到的動作','- [ ] 記錄選了什麼、為何、放棄什麼、何時值得重開','- [ ] 逐項確認哪些只是候選，哪些是作者親自選定');
  return lines.join('\n');
}
function brief(){
  popup('新作開工單');
  const tabs=node(body,'div','');tabs.className='tabs';
  tracks.forEach(([label],i)=>button(tabs,label,()=>{state.track=i;save();brief();}).setAttribute('aria-pressed',String(i===state.track)));
  node(body,'p',tracks[state.track][1]);
  for(const id of state.picked){
    const row=node(body,'div','');row.className='kitRow';
    node(row,'span',number(find(id))+'　'+find(id).title);
    button(row,'移除',()=>{toggle(find(id));brief();});
  }
  if(!state.picked.length)node(body,'p','可直接寫，也可先收回，選入零件後會多出對應的追問。');
  const memory=node(body,'p',local?'草稿保留在這個瀏覽器。可留空，匯出後帶去下一件作品。':'瀏覽器沒有開啟儲存，關閉前請匯出。');
  for(const [i,title] of questions().entries()){
    const label=node(body,'label',title);
    const field=node(label,i?'textarea':'input','');
    field.value=state.fields[title]||'';
    field.oninput=()=>{state.fields[title]=field.value;save();if(!local)memory.textContent='無法儲存，關閉前請匯出。';};
  }
  button(body,'下載開工單 ↓',()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([draft()],{type:'text/markdown;charset=utf-8'}));
    a.download='新作開工單.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  }).className='export';
  button(body,'清空草稿',()=>{
    if(!confirm('清空已選零件與兩條路線的草稿？'))return;
    state={picked:[],track:0,fields:{}};save();filter();pickLabel();brief();
  });
}
$('#brief').onclick=brief;
function route(){
  input.value='';group='全部';only=false;
  current=find(location.hash.slice(1))||parts[0];
  filter();show(current);
}
addEventListener('hashchange',route);route();
