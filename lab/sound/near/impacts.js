// The four channels can be mixed across materials. One contact excites
// short, independent edits. No full throw ever retriggers under a bounce.
export const roundFour={
  floor:{title:'落盤',ref:'board',versions:{L1:'木底厚響',L2:'硬板彈落',L3:'絨布悶落'}},
  pair:{title:'互撞',ref:'duet',versions:{K1:'厚邊對敲',K2:'清脆樹脂',K3:'圓角輕碰'}},
  rim:{title:'撞框',ref:'eight',versions:{W1:'木框回聲',W2:'硬殼短響',W3:'包邊緩衝'}},
  roll:{title:'滾停',ref:'facet',versions:{G1:'稜角踏板',G2:'細密滾齒',G3:'軟墊收尾'}}
};
export const diceFamilies=[0,1,2].map(i=>Object.fromEntries(
  Object.entries(roundFour).map(([key,p])=>[key,Object.keys(p.versions)[i]])));
export const diceSources={six:'floor',board:'floor',eight:'rim',facet:'roll',duet:'pair'};
const cuts={
  wood:['board',[562,667],[692,784],[3138,3207],[3303,3360]],
  slab:['six',[934,999],[1003,1096],[4349,4437],[4514,4589]],
  side:['eight',[283,352],[363,447],[3728,3837],[3858,3947]],
  chips:['duet',[31089,31135],[31273,31324],[31332,31386],[31692,31749]],
  foot:['six',[1139,1227],[1237,1290],[1304,1350],[1433,1473]],
  teeth:['eight',[453,527],[559,596],[643,685],[4070,4126]],
  facets:['facet',[438,512],[533,595],[609,651],[660,698]],
  decay:['board',[590,673],[716,783],[3168,3208],[3406,3500]],
  brush:['pad',[401,480],[659,735],[840,913],[889,968]],
  air:['six',[962,1000],[1035,1121],[4383,4439],[4540,4598]]
};
// Relative gains for a single physical impulse across the alternatives.
// [contact, rolling edge, tray body, decay, rate, low-pass, stereo width]
const settings=[
  [.34,.10,.32,.115,.99,8600,.42],
  [.33,.128,.17,.074,1.09,11500,.52],
  [.22,.055,.36,.072,.77,3050,.31]
];
// Match live levels within each contact class. Keep a rolling corner
// quieter than a falling die. Blind listening matches the whole clip later.
const gain={floor:[1,1.08,1.6],pair:[1,1.14,1.8],rim:[1,1.16,1.53],roll:[1,1.13,1.54]};
export function impact(rig,selection,note,index,time){
  const {kind,power,pan,density}=note;
  const voice=Number(selection[kind].slice(1))-1;
  const [face,edge,body,tail,scale,hz,width]=settings[voice];
  const light=kind==='roll',pair=kind==='pair',rim=kind==='rim';
  const strength=Math.min(1,Math.sqrt(power/(light?3:pair?6:11)));
  const weight=gain[kind][voice]*(light?.39:pair?.77:rim?.88:1)*Math.pow(strength,1.21)/(1+.28*density);
  const seed=(index*7+Math.round(power*83)+Math.round(31*pan))&255;
  const rate=scale*(.93+(seed%13)*.011)*(pair?1.17:rim?.88:1);
  const bright=hz*(.67+.33*strength);
  function tap(layer,ms,take,amp,speed,filter,attack=0){
    const [key,...takes]=cuts[take];
    const [a,b]=takes[(seed+layer)%takes.length];
    rig.hit(layer,time+ms/1000,key,a,b,amp*weight,rate*speed,filter,
      pan*width*(layer===2?.68:1),{attack});
  }
  const base=pair?'chips':rim?['side','slab','wood'][voice]:light?['foot','teeth','facets'][voice]:['wood','slab','side'][voice];
  tap(0,0,base,face,1,bright);
  const tick=pair?['foot','chips','facets'][voice]:['teeth','foot','brush'][voice];
  tap(1,light?3:6,tick,edge*(light?1.35:1),1.08,voice===2?4900:bright*.79,2);
  tap(2,rim?7:3,['wood','slab','side'][voice],body*(pair?.33:rim?1.18:1),rim?.71:.79,voice===2?760:1540,2);
  tap(3,rim?24:15,voice===1?'air':'decay',tail,voice===0?.65:1.11,bright*.46,5);
  if(voice===0&&!light&&!pair&&density<2)
    tap(3,38,'air',.069,.51,2150,10);
}
