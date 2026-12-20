// A family shares a material, not an impact sample. Times below are source ms.
export const roundThree={
  big:{title:'大鍵',ref:'press',versions:{B3:'厚殼長鍵',B4:'鋼簧跳扣',B5:'軟墊短程'}},
  small:{title:'小鍵',ref:'push',versions:{S3:'硬塑膠帽',S4:'微動觸點',S5:'薄膜悶扣'}},
  dial:{title:'旋鈕',ref:'radial',versions:{D3:'重段電木',D4:'細齒棘輪',D5:'阻尼轉盤'}},
  slide:{title:'撥桿',ref:'toggle',versions:{T3:'滑軌撞座',T4:'彈片快撥',T5:'短槽止滑'}},
  paper:{title:'紙張',ref:'leaf',versions:{F3:'厚紙存根',F4:'薄脆收據',F5:'柔紙輕擦'}}
};
export const families=[0,1,2].map(i=>Object.fromEntries(
  Object.entries(roundThree).map(([key,p])=>[key,Object.keys(p.versions)[i]])));
const takes={
  down:['push',[178,292],[2464,2552],[5398,5512]],
  up:['push',[404,544],[2566,2715],[5554,5700]],
  snap:['toggle',[112,251],[344,536],[917,1114]],
  cap:['mini',[0,118],[168,305],[2462,2584,'switch']],
  solid:['press',[300,478],[525,733],[5400,5517,'push']],
  detent:['radial',[722,814],[1679,1771],[2573,2679]],
  teeth:['radial',[3337,3415],[3537,3610],[3730,3804]],
  ratchet:['dial',[1950,2038],[4781,4870],[6988,7100]],
  bed:['reel',[2303,2467],[2473,2635],[6350,6440]],
  glide:['armClean',[71629,71712],[71726,71797],[71812,71891]],
  grain:['pad',[380,481],[622,736],[852,960]],
  tap:['pad',[1966,2116],[5124,5287],[2070,2220,'book']],
  stiff:['pad',[1004,1305],[2790,3080],[4470,4770]],
  thin:['leaf',[20,281],[115,357],[215,470]],
  soft:['book',[4380,4712],[5670,6035],[7134,7460]],
  edge:['leaf',[44,135],[170,276],[252,381]]
};
export function contactStrike(rig,part,id,act,time,v){
  const heavy=id.endsWith('3'),bright=id.endsWith('4');
  const pan={big:.24,small:-.06,dial:-.27,slide:.25,paper:0}[part];
  const voices=[];
  function hit(layer,ms,name,g,rate,hz,pos=pan,attack=0){
    const [source,...cuts]=takes[name];
    const [a,b,key=source]=cuts[v];
    voices.push(rig.hit(layer,time+ms/1000,key,a,b,g,rate*[1,.979,1.026][v],hz,pos,{attack}));
  }
  if(part==='paper'){
    // A finger catches the edge, the sheet bends, then it lands. Only the
    // thickness and the trajectory change between the slip, pad and ledger.
    const turn=act==='older'||act==='newer';
    const closing=['file','close','return'].includes(act);
    const single=['file','sheet','return'].includes(act);
    const x=turn?(act==='older'?.31:-.31):closing?-.13:.13;
    const rate=(closing?1.34:1)*(single?1.14:1);
    const land=turn?202:closing?139:218;
    const weight=single?.34:turn?.59:1;
    if(heavy){
      hit(0,0,'grain',.29,.91,6600,x,4);
      hit(1,19,'stiff',.42,1.08*rate,6800,0,12);
      hit(2,land,'tap',.54*weight,1.11,1500,-x);
      hit(3,land+8,'edge',.18,1.14,7800,-x,4);
    }else if(bright){
      hit(0,0,'edge',.28,1.18,11200,x);
      hit(1,18,'thin',.5,1.05*rate,11600,0,8);
      hit(2,land-15,'stiff',.2*weight,1.76,1300,-x,8);
      hit(3,land,'edge',.32,.91,10300,-x);
    }else{
      hit(0,0,'grain',.32,.85,5200,x,8);
      hit(1,10,'soft',.42,1.26*rate,4850,0,22);
      hit(2,land,'tap',.23*weight,.92,660,-x,7);
      hit(3,land-8,'grain',.21,.81,4100,-x,14);
    }
  }else if(part==='big'||part==='small'){
    const big=part==='big',down=act==='down';
    if(heavy){
      if(down){
        hit(0,0,'down',.26,big?.77:1.03,7200);
        hit(1,big?17:8,big?'solid':'cap',big?.64:.45,big?.77:1.13,5200);
        hit(2,big?23:10,'solid',big?.7:.28,big?.61:1.17,big?760:1140);
      }else{
        hit(3,0,'up',.34,big?.81:1.15,6400);
        hit(3,big?29:12,big?'solid':'detent',big?.23:.13,1.31,3900);
      }
    }else if(bright){
      if(down){
        hit(0,0,'cap',big?.28:.34,big?.96:1.26,10500);
        hit(1,big?14:5,big?'snap':'down',big?.56:.39,big?.97:1.38,11800);
        hit(2,big?19:9,'bed',big?.49:.19,big?.86:1.67,1390);
      }else{
        hit(3,0,big?'up':'teeth',.28,big?1.1:1.32,10500);
        hit(3,big?24:9,'snap',big?.3:.14,big?1.24:1.64,9200);
      }
    }else if(down){
      hit(0,0,'glide',.11,1.4,2800,pan,3);
      hit(1,6,big?'down':'detent',big?.5:.38,big?.8:1.32,3600);
      hit(2,10,'down',big?.69:.29,big?.58:1.07,920);
    }else hit(3,0,big?'up':'teeth',big?.32:.25,big?.9:1.18,3300);
  }else if(part==='dial'){
    hit(0,0,'glide',bright?.07:.14,1.58,3600,pan,2);
    hit(1,6,heavy?'detent':bright?'ratchet':'teeth',.45,heavy?.78:bright?1.17:.97,heavy?5600:bright?11500:3600);
    hit(2,10,heavy?'solid':'detent',heavy?.36:.19,heavy?1.47:1.1,950);
    hit(3,heavy?26:16,bright?'teeth':'detent',heavy?.18:bright?.23:.09,1.52,bright?9300:4200);
  }else if(part==='slide'){
    const on=act==='on',rate=on?1.1:.91,stop=heavy?85:bright?41:70;
    hit(0,0,bright?'ratchet':'detent',.24,rate,bright?10900:5800);
    hit(1,6,'glide',bright?.12:.24,bright?1.83:.96,heavy?4800:3200,pan,4);
    hit(2,stop+6,heavy?'solid':'bed',heavy?.49:.25,rate,1030);
    hit(3,stop,heavy?'cap':bright?'snap':'down',.52,rate*(heavy?.86:1),heavy?6600:bright?11100:3700);
    if(heavy)hit(3,stop+19,'up',.2,rate,4700);
  }
  return voices;
}
