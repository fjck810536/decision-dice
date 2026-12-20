import {roundThree,contactStrike,families} from './contacts.js';
import {roundFour,diceFamilies} from './impacts.js';
export {roundThree,roundFour};
// All cuts in source milliseconds. Timings in the score are relative to the
// mechanism, never to a video frame. The offline desk and live machine share it.
export const layers=['接觸','傳動','機身','收尾'];
export const parts={
  print:{title:'出紙機',ref:'lx',versions:{P1:'點陣列印',P2:'熱感切紙',P3:'混合機構'}},
  arm:{title:'拉桿',ref:'arm',versions:{R1:'桌前',R2:'近距離'}},
  reel:{title:'雙鼓輪',ref:'olympia',versions:{R1:'桌前',R2:'近距離'}},
  big:{title:'擲骰大鍵',ref:'press',versions:{B1:'桌前',B2:'近距離'}},
  small:{title:'數量小鍵',ref:'mini',versions:{S1:'桌前',S2:'近距離'}},
  dial:{title:'旋鈕',ref:'dial',versions:{D1:'桌前',D2:'近距離'}},
  slide:{title:'撥桿',ref:'switch',versions:{T1:'桌前',T2:'近距離'}}
};
export const defaults={print:'P3',arm:'R2',reel:'R2',big:'B2',small:'S2',dial:'D2',slide:'T2'};
// Each printer accepts the same cartridges, but lives on a different machine.
const feed={ref:'lxFeed',versions:{P4:'連續推送',P5:'分段推送'}};
export const roundTwo={
  print:{title:'擲骰送紙',...feed},
  choicePrint:{title:'選擇送紙',...feed},
  arm:{title:'拉桿',ref:'armClean',versions:{R3:'滑順入扣',R4:'清脆回位'}},
  reel:parts.reel
};
export const secondDefaults={...defaults,print:'P4',choicePrint:'P5',arm:'R3',reel:'R1'};
export const thirdDefaults={...secondDefaults,...families[0]};
export const approved={...secondDefaults,big:'B4',small:'S5',dial:'D5',slide:'T4',paper:'F3'};
// Final per-contact votes supersede the earlier all-3 listening preset.
export const playerMix=Object.freeze({...approved,floor:'L3',pair:'K2',rim:'W2',roll:'G3'});
export const fourthDefaults={...approved,...diceFamilies[0]};
export const printFor=(selection,station)=>station==='choice'?(selection.choicePrint??selection.print):selection.print;
const trims={P1:.74,P2:.79,P3:.65,P4:.75,P5:.68,R1:1.04,R2:.8,R3:.94,R4:1,
  B1:1.15,B2:.92,S1:1.38,S2:.9,D1:1.1,D2:.81,T1:1.35,T2:1.15,
  B3:1,B4:1.11,B5:1.17,S3:.96,S4:1.04,S5:1.99,D3:.9,D4:.9,D5:1.25,T3:1,T4:.97,T5:.96,F3:.87,F4:.84,F5:1.17};
export function voiced(rig,id){
  return {hit:(layer,at,key,a,b,vol,...rest)=>rig.hit(layer,at,key,a,b,vol*trims[id],...rest)};
}
export const names=Object.keys(parts);
export function checked(raw={},catalog=parts){
  const selected={...(catalog===roundFour?fourthDefaults:catalog===roundThree?thirdDefaults:catalog===roundTwo?secondDefaults:defaults)};
  // Only the current audition channels may override the signed-off mix.
  for(const id of Object.keys(catalog===roundTwo?selected:catalog)){
    const versions=(catalog[id]||parts[id]).versions;
    if(Object.hasOwn(versions,raw?.[id]))selected[id]=raw[id];
  }
  return selected;
}
export const references={
  board:[510,1020],six:[865,1770],eight:[232,942],facet:[260,1045],duet:[31005,33210],
  push:[146,673],toggle:[66,1175],radial:[2540,4210],
  leaf:[0,570],pad:[850,2165],book:[4270,6270],
  lxFeed:[54010,55510],armClean:[71590,72420],
  lx:[174,2960], bill:[0,1554], label:[329,4160], zebra:[187,4250], olympia:[780,3510],
  arm:[0,1150], reel:[2300,4780], press:[270,920], mini:[0,395], dial:[1860,2180],
  switch:[2360,4760],rustle:[0,982]
};
// Cut alternatives use separate strikes. Small rate changes preserve the
// distinction between molded plastic, flat contacts and the sprung carriage.
const edits={
  punch:['press',[[300,478],[525,733],[2630,2800,'arm']]],
  cap:['mini',[[0,118],[168,305],[2460,2579,'switch']]],
  tooth:['dial',[[1950,2038],[4781,4870],[6988,7100]]],
  pawl:['arm',[[312,465],[2655,2830],[4450,4630]]],
  latch:['arm',[[576,970],[2747,2980],[5226,5520]]],
  recoil:['arm',[[420,566],[3020,3310],[4609,4830]]],
  rail:['arm',[[71,296],[2400,2640],[4101,4440]]],
  travel:['arm',[[112,182],[2420,2490],[4224,4294]]],
  rasp:['rustle',[[38,171],[195,297],[664,833]]],
  fork:['olympia',[[1160,1280],[1423,1537],[5500,5650]]],
  brake:['olympia',[[4741,4991],[5241,5390],[5417,5663]]],
  desk:['reel',[[2303,2467],[2473,2635],[6350,6440]]],
  start:['lx',[[170,356],[691,814],[812,980]]],
  cut:['bill',[[992,1100],[1090,1477],[1245,1496]]],
  pop:['label',[[365,459],[420,505],[3747,4006]]]
};
export function strike(rig,part,id,act,time,variation=0,speed=1){
  const v=variation%3,oiled=part==='arm'&&(id==='R3'||id==='R4');
  if(roundThree[part]&&Object.hasOwn(roundThree[part].versions,id))
    return contactStrike(rig,part,id,act,time,v);
  const near=id.endsWith('2')||oiled,pitch=[1,.974,1.037][v];
  const pan={print:0,arm:.28,reel:0,big:.23,small:-.045,dial:-.27,slide:.24}[part];
  const levels=part==='print'?[1,1,1,1]:near?[1.22,1.12,.55,1.15]:[.56,.84,1.76,.76];
  const voices=[];
  function raw(layer,at,key,a,b,g,rate=1,lp=12000,options={}){
    const node=rig.hit(layer,time+at/1000,key,a,b,g*levels[layer],rate,
      part==='print'||near?lp:Math.min(5200,lp*.66),pan,options);
    voices.push(node);return node;
  }
  function hit(layer,at,key,g,rate=1,lp=11000,take=v,options={}){
    const [src,cuts]=edits[key];
    const [start,end,tape=src]=cuts[take];
    return raw(layer,at,tape,start,end,g,rate*pitch,lp,options);
  }
  // Delayed low-passed impacts excite the case below the surface click.
  function body(at,g,rate=1){
    hit(2,at,'desk',g,rate,980,v,{decay:93});
    if(!near&&part!=='print'){
      hit(2,at+26,'desk',g*.33,rate*.62,770,(v+1)%3,{decay:176,pan:-pan*.8});
      hit(2,at+50,'punch',g*.15,rate*.57,420,0,{decay:160});
    }
    hit(2,at+9,'punch',g*.62,rate*.78,540,(v+1)%3,{decay:116});
  }
  if(part==='print'&&(id==='P4'||id==='P5')){
    // Only the first paper advance and the final ejection on the LX-400.
    // No head travel, dot strikes, cutter or confirmation tone in either take.
    const quick=act==='short',step=id==='P5';
    raw(0,0,'lx',177,269,.15,1.08*pitch,3800);
    if(quick){
      if(step){
        // Same 3/5/4 feed pattern within the reduced-motion ticket's 216 ms.
        for(const [at,start,len] of [[5,325,46],[55,279,78],[145,357,58]])
          raw(1,at,'lx',start,start+len,.4,1.08,4400,{attack:4});
      }else raw(1,8,'lx',300,470,.46,1.13,5100,{attack:7});
      raw(2,9,'lxFeed',54230,54390,.17,.97,680);
      raw(3,150,'lxFeed',55362,55442,.22,1.25,4000);
      return voices;
    }
    if(step){
      // Two changes of load on a 3 + 5 + 4 stroke paper advance.
      for(const [i,[at,start,len,rate]] of [[6,325,194,.97],[249,279,376,1.06],[664,357,312,1.09]].entries()){
        raw(1,at,'lx',start,start+len,.39,rate,4400,{attack:18,endRate:rate*.96});
        raw(0,at+62,'rustle',[53,285,672][i],[218,546,873][i],.17,.91,7200,{attack:10});
      }
      raw(2,12,'lxFeed',54050,54950,.16,.96,710,{attack:22});
      raw(0,550,'rustle',53,390,.095,.87,4600,{attack:26});
    }else{
      raw(1,10,'lxFeed',54430,55360,.33,.944,4900,{endRate:1.026,ramp:198,attack:23});
      raw(2,14,'lxFeed',54042,54855,.16,.89,630,{attack:22});
      raw(1,8,'lx',287,674,.138,.97,4700,{attack:24});
      raw(0,65,'rustle',39,644,.218,.78,7800,{attack:28,pan:-.04});
      raw(0,685,'rustle',672,904,.179,.96,6900,{attack:19,pan:.06});
    }
    raw(3,step?938:892,'lxFeed',55362,55502,.23,1.16*pitch,3600);
    raw(3,step?905:869,'rustle',856,994,.087,.94,6400,{attack:12});
  }else if(oiled){
    // Keep the metal contact at the gate, never in the moving rail grain.
    // Releasing short of the gate returns the spring without the sharp catch.
    const bright=id==='R4';
    if(act==='drag'){
      const a=[71629,71726,71812][v];
      raw(1,0,'armClean',a,a+78,(bright?.105:.18)*(.44+.56*speed),.91+speed*.31,bright?4200:2700,{attack:9});
      hit(0,1,'travel',.044+.037*speed,1.3,1900,v,{attack:8});
    }else if(act==='lock'){
      const tooth=[1304,1452,1171][v];
      raw(0,0,'olympia',tooth,tooth+72,bright?.49:.32,(bright?1.17:.98)*pitch,11100);
      if(bright){
        raw(1,21,'olympia',1173,1255,.43,1.16*pitch,12000);
        raw(2,5,'armClean',72085,72221,.42,1.1,1300);
      }else{
        raw(1,8,'armClean',72003,72141,.32,1.24*pitch,5600);
        raw(2,12,'armClean',72081,72326,.63,.86*pitch,940);
      }
    }else{
      const cancel=act==='cancel';
      raw(1,0,'armClean',71708,71867,cancel?.095:.17,1.28*pitch,3100,{attack:12});
      raw(2,47,'armClean',72124,72359,cancel?.17:bright?.21:.39,1.12,820);
      raw(3,52,'armClean',72205,72384,cancel?.14:bright?.12:.23,1.22*pitch,6200);
      if(!cancel){
        raw(3,bright?36:56,'olympia',1210,1284,bright?.38:.19,1.27*pitch,11900);
        if(bright)raw(3,93,'olympia',1454,1559,.29,1.16*pitch,9300);
      }
    }
  }else if(part==='print'){
    if(act==='short'){
      hit(0,0,'start',.29,1.42,6600,1);
      raw(3,94,'bill',1106,1303,.55,1.65,8200);
      return voices;
    }
    const dot=id==='P1',thermal=id==='P2';
    if(!thermal){
      hit(0,0,'start',.45,1.16,6000);
      body(9,.27,1.1);
      raw(1,105,'lx',1125,1375,.49,1.04,6900,{pan:-.16});
      raw(1,362,'lx',1398,1657,.45,1.1,6800,{pan:.13});
      if(dot){
        raw(1,604,'lx',2050,2312,.49,1.14,7100,{pan:-.09});
        hit(3,829,'start',.38,1.17,5300,1);
        raw(3,875,'lx',3210,3360,.28,1.35,3400,{endRate:1.05});
      }
    }else{
      hit(0,0,'pop',.35,1.07);
      body(8,.22,1.24);
    }
    if(!dot){
      raw(1,thermal?15:519,'bill',thermal?24:528,970,thermal?.58:.48,thermal?1.25:1.49,8900,{endRate:1.04});
      raw(2,thermal?93:560,'label',770,thermal?1460:1010,.15,1.03,1400);
      hit(3,thermal?749:816,'cut',.44,1.09,7800,0);
      raw(3,thermal?809:871,'bill',1105,thermal?1383:1305,.65,1.54,8900);
    }
    for(let i=0;i<3;i++)hit(0,565+i*103,'rasp',.12,1.12,9700,i);
  }else if(part==='arm'){
    if(act==='drag'){
      // A short, nearly steady grain from before the pawl hits. Trimming
      // after the impact and then fading would suppress the actual scrape.
      hit(1,0,'travel',(near?1.08:.68)*(.13+.19*speed),.84+.36*speed,5300,v,{attack:6});
      hit(0,4,'rasp',.058+.079*speed,.89+speed*.36,8100,v,{decay:126});
    }else if(act==='lock'){
      hit(0,0,'pawl',.47,1.11,7300);
      hit(1,22,'latch',.63,near?1.06:.82,7800,v,{decay:155});
      body(29,.55,.77);
    }else{
      if(near)hit(3,49,'fork',.24,1.5,10000);
      hit(3,0,'recoil',act==='cancel'?.29:.53,1.23,8300,v,{decay:132});
      hit(3,93,'fork',.29,1.03);
      body(101,.21,1.22);
    }
  }else if(part==='reel'){
    if(act==='spin'){
      hit(0,0,'fork',.35,1.25);
      // A continuous bearing and a second band of uneven teeth. The long
      // take never wraps during a normal spin. Fade the seam for overruns.
      raw(1,0,'olympia',1580,3370,.63,1.43,7200,{endRate:.72,ramp:920,loop:true});
      raw(1,18,'reel',2915,5190,near?.42:.19,1.47,4900,{endRate:.56,ramp:900,loop:true,pan:-.09});
      raw(2,21,'olympia',1660,3380,.28,1.08,520,{endRate:.58,ramp:915,loop:true,pan:.10});
    }else{
      hit(3,0,'brake',.72,1.11,6300,v,{decay:146,pan:-.11});
      hit(3,37,'fork',.33,1.21,8200,(v+1)%3,{pan:.12});
      body(16,.51,.91);
      hit(3,105,'tooth',.085,.91,6000);
    }
  }else if(part==='big'){
    if(act==='down'){
      hit(0,0,'cap',.2,.78,8500);
      hit(1,10,'punch',.68,.86,7300);
      body(16,.52,.83);
    }else{
      hit(3,0,'punch',.35,1.35,7300,(v+1)%3);
      hit(3,21,'tooth',.14,1.07,8500);
    }
  }else if(part==='small'){
    if(act==='down'){
      hit(0,0,'cap',.42,1.03,11100);
      hit(1,5,'tooth',.23,1.28);
      body(12,.11,1.55);
    }else hit(3,0,'cap',.25,1.41,8400,(v+1)%3);
  }else if(part==='dial'){
    hit(0,0,'rasp',.084,1.45,5600,v,{decay:33});
    hit(1,7,'tooth',.44,.96,9700);
    hit(2,11,'desk',.16,1.54,1450,v,{decay:63});
    hit(3,24,'cap',.1,1.36);
  }else if(part==='slide'){
    const on=act==='on';
    hit(0,0,'tooth',.23,1.09);
    hit(1,9,'rail',.32,1.62,6200,v,{decay:97});
    body(81,.32,on?1.15:.87);
    raw(3,79,'switch',on?4573:2462,on?4694:2584,.5,on?1.07:.92,8500);
    hit(3,81,'punch',.22,on?1.27:.94,4100);
  }
  return voices;
}
