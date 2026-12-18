import {bindActions,drawer,icon,key,keys,lamp,readout,selector,stage,stepper,switchKey} from './parts.js';
import {fresh,properties} from './preferences.js';
import {feedback} from './feedback.js';

const defaults=fresh();
let context;
function example(skin,label){
  const unit=document.createElement('section');
  unit.className='unit '+skin;
  const params=defaults[skin];
  properties(unit,params);
  unit.innerHTML=`<h2>${label}${lamp('待機',false)}</h2>
    ${stage('訊號顯示器','<div role="status">'+readout('已接收','00')+'</div><div class="lights" aria-hidden="true">'+'<i></i>'.repeat(8)+'</div>')}
    <div class="row">脈衝次數${stepper('count','次數',3,1,8)}</div>
    <div class="row">間隔${selector('間隔','delay',{180:'短　180 ms',360:'中　360 ms',720:'長　720 ms'},360)}</div>
    ${keys(switchKey('sound','音效',true)+key('send',icon('play')+'送出訊號','primary'))}
    ${drawer('元件參數',readout('按壓行程',params.travel+' px')+readout('動作時長',params.speed+' %')+readout('材質顆粒',params.grain+' %'))}`;
  const $=s=>unit.querySelector(s);
  let count=3, sound=true;
  function tone(end=false){
    if(!sound||!window.AudioContext)return;
    context??=new AudioContext();
    if(context.state==='suspended')void context.resume();
    feedback(context,context.destination,skin,end);
  }
  function sync(busy){
    $('input').value=count;
    for(const el of unit.querySelectorAll('input,select,.primary,.step'))el.disabled=busy;
    $('[data-delta="-1"]').disabled=busy||count<=1;
    $('[data-delta="1"]').disabled=busy||count>=8;
    $('.lamp').dataset.lit=String(busy);
    $('.lamp').textContent=busy?'傳送中':'待機';
    unit.setAttribute('aria-busy',String(busy));
  }
  function indicate(n){
    $('.well strong').textContent=String(n).padStart(2,'0');
    unit.querySelectorAll('.lights i').forEach((el,i)=>el.classList.toggle('on',i<n));
  }
  bindActions(unit,async(action,el)=>{
    if(action==='sound'){
      sound=!sound;
      el.setAttribute('aria-checked',String(sound));
    }
    tone();
    if(action==='send'){
      sync(true);
      indicate(0);
      for(let i=1;i<=count;i++){
        await new Promise(resolve=>setTimeout(resolve,Number($('select').value)));
        indicate(i);
        tone(i===count);
      }
      sync(false);
      $('.primary').focus({preventScroll:true});
    }else if(el.dataset.field==='count'){
      const n=action==='step'?count+Number(el.dataset.delta):Number(el.value);
      count=Math.min(8,Math.max(1,Math.trunc(n)||1));
      sync(false);
    }
  });
  sync(false);
  document.querySelector('main').append(unit);
}
example('a','A　舊店決策器');
example('b','B　私人軟體');
