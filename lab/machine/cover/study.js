// 2.8 starts at the author's 2.7 composition. D0 must reproduce it even
// when a user has changed every setting, including the disabled A strips.
const framing={width:70,center:81,cut:0,spot:true,shade:55,tempo:50,frontOn:false,topSpeed:10};
export const mixes={
  d0:{...framing,title:'a',field:'c',lamp:'off',entry:'ivory',ink:'bone'},
  d1:{...framing,title:'d1',field:'roll',lamp:'desk',entry:'leaf',ink:'bone'},
  d2:{...framing,title:'d2',field:'roll',lamp:'desk',entry:'jade',ink:'celadon'},
  d3:{...framing,title:'d3',field:'roll',lamp:'desk',entry:'tube',ink:'steel'}
};
export const mixNames={d0:'你的調校',d1:'鉛印',d2:'鑄字',d3:'方切'};
export const inks={bone:'象牙與苔綠',celadon:'青瓷與墨綠',steel:'霜銀與孔雀綠'};
export const entries={ivory:'原版紙白',leaf:'G1 草綠',jade:'G2 青磷',tube:'G3 綠映像管'};
export const fields={c:'原版塊面',slide:'立體平移',roll:'隨拍翻骰',still:'立體定格'};
export const comparisons={set:'三套搭配',title:'只換字形',ink:'只換配色',entry:'只換入口',field:'只換背景'};
export const palettes={
  bone:{paper:'#f5e6ba',light:'#fff9da',edge:'#bab18b',rim:'#808359',wall:'#494931',foot:'#1e2417',dice:[.92,.84,.61]},
  celadon:{paper:'#e5e8c6',light:'#ffffe6',edge:'#b6cca0',rim:'#7caa83',wall:'#335846',foot:'#11251e',dice:[.61,.88,.74]},
  steel:{paper:'#dce6dc',light:'#f6fff9',edge:'#a1cabc',rim:'#67ae96',wall:'#265450',foot:'#0a2424',dice:[.53,.83,.83]}
};

export function options(p){
  if(finishes[p.preset]){
    const axis=Object.hasOwn(treatments,p.axis)?p.axis:'entry';
    return Object.entries(treatments[axis]).map(([id,label])=>({label,...treatment(axis,id,p)}));
  }
  if(!mixes[p.preset])return ['a','b','c'].map((id,i)=>({
    label:['A　舊街機','B　打烊以後','C　決策作業'][i],preset:id,title:id,field:id
  }));
  const axis=p.axis;
  return ['d1','d2','d3'].map((id,i)=>{
    const {title,ink,entry,field}=mixes[id];
    if(axis==='set')return {label:id.toUpperCase()+'　'+mixNames[id],preset:id,title,ink,entry,field};
    const names={title:mixNames,ink:inks,entry:entries,field:fields}[axis];
    const value=axis==='field'?['c','slide','roll'][i]:mixes[id][axis];
    return {label:names[value],[axis]:value};
  });
}

// E0 is the exact saved 2.8 URL. Each later key changes only the lettering
// on top of a common, independently adjustable finish.
export const letters={
  g4:{size:36,hue:151,rest:64,hot:96,halo:5},
  g5:{size:32,hue:92,rest:59,hot:100,halo:10,depth:0},
  g6:{size:40,hue:139,rest:67,hot:99,halo:6}
};
export const letterNames={g4:'G4 青磷',g5:'G5 陰極射線',g6:'G6 厚字'};
export const screens={
  t0:{scan:0,edge:0,bloom:0,glass:0,spill:0},
  t1:{scan:4,edge:8,bloom:13,glass:0,spill:8},
  t2:{scan:5,edge:10,bloom:18,glass:7,spill:12}
};
export const treatments={
  entry:letterNames,
  depth:{0:'陰極 · 原字',2:'陰極 · 薄鑄',4:'陰極 · 厚鑄'},
  assortment:{six:'純 D6',mixed:'七種混合',shadow:'混合剪影'},
  tube:{t0:'T0 無效果',t1:'T1 深黑映像管',t2:'T2 老玻璃'}
};
export function treatment(key,value,p){
  if(key==='depth')return {entry:'g5',...(p.entry==='g5'?{}:letters.g5),depth:Number(value)};
  const changes=key==='entry'?letters[value]:key==='tube'?screens[value]:null;
  return {[key]:value,...changes};
}
const author={...mixes.d2,lamp:'rake',shade:50,beam:120,entry:'tube',density:220,axis:'entry'};
export const finishes={e0:author};
for(const [i,entry] of Object.keys(letters).entries()){
  finishes['e'+(i+1)]={...author,...treatment('entry',entry),...treatment('tube','t1'),
    assortment:'mixed',aim:'zones',axis:'entry'};
}
export const series=id=>Object.hasOwn(finishes,id)?'finish':Object.hasOwn(mixes,id)?'mix':'legacy';
