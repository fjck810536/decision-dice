import { name, title, stamp, emblem, pointer, fileIcon, paintObject } from './artwork.js';
import { key, keys, lamp, icon, stage, stepper } from './kit/parts.js';
import { properties } from './kit/preferences.js';

const labels = {home:'首頁', setup:'選骰', ready:'準備擲骰', rolling:'運作中', individual:'個別點數', sum:'計算中', result:'結算', error:'錯誤'};
const screws='<i class="bolt"></i><i class="bolt"></i><i class="bolt"></i><i class="bolt"></i>';
const arrows='<svg width="28" height="21" viewBox="0 0 28 21" aria-hidden="true"><path fill="currentColor" d="M0 1h7l9 9-9 10H0l9-10zm12 0h7l9 9-9 10h-7l9-10z"/></svg>';
const dial=`<svg viewBox="0 0 280 280" class="dial" aria-hidden="true">
  <g fill="none" stroke="#ffc980">
    <circle cx="140" cy="140" r="131"/><circle cx="140" cy="140" r="117" opacity=".52"/>
    <circle cx="140" cy="140" r="96" stroke-dasharray="1 5"/>
    ${Array.from({length:80},(_,i)=>`<path transform="rotate(${4.5*i} 140 140)" d="M140 12v${i%5?4:10}" opacity="${i%5?.65:1}"/>`).join('')}
  </g>
  <g fill="#ffd88e"><path d="M140 27l4 7-4 7-4-7zM140 240l4 7-4 7-4-7z"/>
  <path d="M35 128l2.4 9L46 140l-9 2-2 10-2-10-9-2 9-3zM245 128l2 9 9 3-9 2-2 10-2-10-9-2 9-3z"/></g></svg>`;
const star=`<svg viewBox="0 0 30 44" aria-hidden="true"><path d="M15 0L18 17 30 22 18 26 15 44 12 26 0 22 12 17Z" fill="#fffeda"/></svg>`;
function top(skin,phase) {
  if(skin==='a')return `<div class="maker">${emblem}<b>吉成電機</b><span>JC–88</span>${lamp('電源',phase!=='error')}</div>`;
  return `<div class="winbar">${fileIcon}<strong>DECIDE.EXE</strong><small>${phase==='home'?'v1.01':'／ '+labels[phase]}</small>${key('home',icon('home'),'window-home','aria-label="回到首頁"')}</div>`;
}

function home(skin,p) {
  const shop = skin==='a';
  return `<div class="home">
    <h1><span class="sr">${name}</span>${title(skin,p.tracking)}</h1>
    <div class="object" aria-hidden="true">
      ${shop?`<div class="port">${dial}</div>${stamp}`:`<div class="orbit"></div><div class="orbit minor"></div><div class="sparkles">${star.repeat(5)}</div>`}
      <canvas class="hero" width="360" height="240"></canvas>
    </div>
    ${shop?`<div class="vents"><i></i><span>中華民國製造</span><i></i></div>`:`<div class="subtitle">D E C I S I O N　 D I C E</div>`}
    <div class="entry">
      ${key('start',shop?'開始選骰'+arrows:icon('play')+'開始選骰','primary')}
      ${shop?'':pointer}
    </div>
    ${shop?'':`<div class="copyright">© 1998　PRIVATE SOFTWARE</div>`}
  </div>`;
}

function face(type) {
  const shape={
    d3:'M3 10 21 2 39 10V32L21 40 3 32ZM3 10 21 19 39 10M21 19V40',
    d4:'M21 2 40 33 13 39 2 29ZM21 2 13 39',
    d6:'M4 4H38V38H4ZM6 8H36',
    d8:'M21 2 39 21 21 40 3 21ZM3 21 21 27 39 21M21 2V27L21 40',
    d10:'M21 2 36 9 40 26 21 40 3 29 6 12ZM21 2 15 19 3 29M15 19 30 22 36 9M30 22 21 40',
    d20:'M21 2 38 11 39 30 21 40 3 30 4 11ZM4 11 21 10 38 11 32 27 39 30 21 34 3 30 10 27 4 11M21 2V10L10 27H32L21 10M10 27 21 34 32 27',
  };
  const one=path=>`<svg viewBox="0 0 42 42" width="29" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>${type==='d6'?'<circle cx="21" cy="23" r="5" fill="currentColor"/>':''}</svg>`;
  return type==='d100'?one(shape.d10).repeat(2):one(shape[type]);
}

export const countBodies = values => Object.entries(values).reduce((n,[t,v])=>n+v*(t==='d100'?2:1),0);
export const poolText = values => Object.entries(values).filter(([,v])=>v).map(([t,v])=>v+t.toUpperCase()).join(' + ');
const signed=n=>n>=0?'+'+n:String(n);
function setup(state) {
  const count=countBodies(state.counts);
  return `<div class="workspace">
    <div class="heading"><h2>選骰</h2><output class="amount">${count} / 50 骰體</output></div>
    <div class="sheet"><div class="list" tabindex="0" aria-label="骰型數量">
      ${Object.entries(state.counts).map(([type,value])=>`<div class="row" data-stat="${type}" data-on="${value>0}">
        <span class="fig">${face(type)}</span>${type.toUpperCase()}
        ${stepper(type,type.toUpperCase(),value,0,type==='d100'?25:50)}</div>`).join('')}
      </div><div class="row" data-stat="mod">調整值${stepper('mod','調整值',state.mod,-99,99)}</div>
    </div>
    ${keys(key('home',icon('back'),'secondary','aria-label="返回首頁"')+
      key('arm','確認骰池'+icon('arrow'),'primary',count?'':'disabled'))}
  </div>`;
}

export function updateValues(unit,state) {
  const total=countBodies(state.counts);
  unit.querySelector('.amount').textContent=total+' / 50 骰體';
  unit.querySelector('[data-action=arm]').disabled=!total;
  for (const row of unit.querySelectorAll('[data-stat]')) {
    const field=row.dataset.stat;
    const mod=field==='mod';
    const value=mod?state.mod:state.counts[field];
    const input=row.querySelector('input');
    if(input.value!==String(value))input.value=value;
    row.dataset.on=String(value!==0);
    row.querySelector('[data-delta="-1"]').disabled=value<=Number(input.min);
    row.querySelector('[data-delta="1"]').disabled=mod?value>=99:(total+(field==='d100'?2:1)>50);
  }
}

function settlement(state,skin){
  const {phase,roll}=state;
  if (!roll || !['individual','sum','result'].includes(phase))return '';
  const values=roll.dice.map(d=>d.value).join(' · ');
  const detail = phase==='individual';
  const final = phase==='result';
  return `<div class="settle ${phase}" role="status">
    ${skin==='a'?'':'<div class="box-title">Result.dat</div>'}
    <b>${detail?'個別點數':final?'合　計':'小　計'}</b>
    ${detail?`<div class="faces">${values}</div>`:`<strong>${final?roll.total:roll.subtotal}</strong>
    <small>${roll.subtotal}　${signed(roll.modifier)}</small>`}
    ${final?key('details','查看明細','details'):''}</div>`;
}

function chamber(state,skin) {
  const idle=state.phase==='ready';
  const done=state.phase==='result';
  const failed=state.phase==='error';
  const label=failed?'返回選骰':done?'再擲一次':idle?'擲骰':'運作中';
  return `<div class="workspace">
    <div class="heading"><h2>${labels[state.phase]}</h2><span>調整 ${signed(state.mod)}</span></div>
    ${stage('擲骰盤',`<canvas class="roll-frame" width="360" height="360"></canvas>
      ${idle?`<div class="ready">${skin==='a'?dial:star}${icon('die')}<b>準備就緒</b></div>`:''}
      ${failed?'<div class="failure" role="alert">⚠<b>無法啟動骰盤</b><span>請檢查網路與 WebGL，再試一次。</span></div>':''}
      ${settlement(state,skin)}`)}
    <div class="pool">${poolText(state.counts)}</div>
    ${keys((failed?key('home',icon('home'),'secondary','aria-label="返回首頁"'):
      key('setup',icon('back'),'secondary', 'aria-label="修改骰池" '+(idle||done?'':'disabled')))+
      key(failed?'setup':'roll',label+(skin==='a'?arrows:icon('play')),'primary',idle||done||failed?'':'disabled'))}
  </div>`;
}
export function styleUnit(unit,skin,p){
  properties(unit,p);
  const art=unit.querySelector('.hero');
  if(art)paintObject(art,skin,p);
  const lettering=unit.querySelector('.lettering');
  if(lettering)lettering.outerHTML=title(skin,p.tracking);
}

export function renderUnit(unit,state,skin,p){
  const shop=skin==='a';
  const phase=state.phase;
  unit.dataset.phase=phase;
  unit.innerHTML=`<div class="machine">
    ${shop?screws:''}${top(skin,phase)}
    <div class="screen">${phase==='home'?home(skin,p):phase==='setup'?setup(state):chamber(state,skin)}</div>
    ${shop?'':`<div class="winstatus"><span>${phase==='home'?'就緒':labels[phase]}</span><i></i></div>`}
    </div>`;
  if(phase==='setup')updateValues(unit,state);
  properties(unit,p);
  if(phase==='home')paintObject(unit.querySelector('.hero'),skin,p);
  if(state.pressed)unit.querySelector('.primary')?.classList.add('pressed');
}
