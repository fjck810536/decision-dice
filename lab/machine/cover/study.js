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
