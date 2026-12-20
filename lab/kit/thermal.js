import {raster} from './raster.js';
import {stock} from './dot-type.js';
import {mark} from './phosphor.js';
import {bindLeaves} from './mechanics.js';

const ink='#352817',red='#9c2919',pale='#745336';
const two=n=>String(n).padStart(2,'0');
const center={align:'center'};
const element=(tag,cls)=>{
  const el=document.createElement(tag);
  el.className=cls;return el;
};

// Data in, events out. The paper knows nothing about the machine or its score.
export function thermalReader({type,cue,origin,onClose,noise,paperNoise,finishPaper}){
  const modal=element('dialog','reader');
  const top=element('nav','folio'),stack=element('div','stack');
  const under=element('div','under'),page=element('article','sheet');
  const bottom=element('div','actions');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {write,draw,layout}=type;
  let mode,entries,options,index,width,closing,turning,focusBack,confirming;
  stack.append(under,page);modal.append(top,stack,bottom);document.body.append(modal);
  function block(parent,text,cls=''){
    const el=element('div',cls);
    cue(el,text,'',1);parent.append(el);return el;
  }
  function button(parent,text,fn,dir='',cls=''){
    const b=element('button',cls);cue(b,text,dir);
    b.onclick=()=>{if(!closing&&!turning)fn();};
    parent.append(b);return b;
  }
  function print(parent,p,text,cls=''){
    const el=element('div',cls);mark(el,p,text);parent.append(el);return el;
  }
  function blank(height){return raster(width,height);}
  function material(el,seed){
    const p=raster(width+24,374);
    stock(p,seed);finishPaper?.(p,seed);
    el.style.backgroundImage='url('+p.canvas.toDataURL()+')';
  }
  function header(title,seed,code,time){
    page.replaceChildren();page.scrollTop=0;
    material(page,seed);
    const p=blank(67);
    for(let x=0;x<width;x+=7)p.box(x,63,4,1,pale);
    write(p,title,width/2,5,ink,{...center,gap:4});
    write(p,code,3,34,red);
    write(p,time,width-3,34,ink,{align:'right'});
    p.wear(seed+43,40,'#ffe7ba7a');
    print(page,p,[title,code,time].join(' '),'letterhead');
  }
  function line([key,value,style]){
    const winner=style==='result'||style==='winner';
    const section=style==='section';
    const x=key.length===2&&/^\d/.test(key)?39:85;
    const lines=layout(value,width-x-5);
    const p=blank(lines.length*20+(section?25:winner?18:10));
    const y=section?18:winner?9:5;
    if(winner){
      p.box(0,0,width,1,red);p.box(0,p.h-2,width,1,red);
    }else if(!section)for(let j=1;j<width;j+=4)p.box(j,p.h-1,2,1,'#6d47254a');
    write(p,key,4,y,section?red:ink);
    draw(p,lines,style==='name'||style==='winner'?x:width-4,y,winner?red:ink,
      {align:style==='name'||style==='winner'?'left':'right'});
    print(page,p,key+' '+value,'line '+(style||''));
  }
  function footer(doc){
    const p=blank(64);
    for(let i=0;i<width;i+=7)p.box(i,8,4,1,pale);
    write(p,'吉凶自負',7,29,pale,{gap:3});
    const x=width-62,y=20+doc.seed%4;
    p.poly([[x,y+4],[x+56,y],[x+58,y+28],[x+2,y+32]],red);
    write(p,'存',x+12,y+10,red);write(p,'根',x+30,y+9,red);
    p.wear(5+doc.seed,115,'#ffe6b299');
    print(page,p,'吉凶自負','colophon');
  }
  function motion(reverse=false){
    if(reduced.matches)return Promise.resolve();
    const r=focusBack.getBoundingClientRect();
    const a=stack.getBoundingClientRect();
    const x=r.left+r.width/2-a.left-a.width/2,y=r.top+r.height/2-a.top-a.height/2;
    const initial='translate('+x+'px,'+y+'px) rotate('+(x>1?6:-6)+'deg) scale('+Math.min(.65,r.width/a.width)+') rotateX(42deg)';
    return stack.animate([{transform:initial,opacity:.35},{transform:'none',opacity:1}],{
      duration:reverse?190:265,easing:'cubic-bezier(.23,.65,.33,1)',direction:reverse?'reverse':'normal',
      fill:reverse?'forwards':'none'
    }).finished.catch(()=>{});
  }
  function rustle(action){
    if(!paperNoise?.(action,mode))noise('paper');
  }
  async function close(after){
    if(closing||!modal.open)return;
    closing=true;modal.classList.add('leaving');
    rustle('close');
    if(document.activeElement?.matches('input'))document.activeElement.blur();
    await motion(true);
    modal.close();stack.getAnimations().forEach(a=>a.cancel());
    page.replaceChildren();bottom.replaceChildren();top.replaceChildren();
    closing=false;onClose();
    focusBack?.focus({preventScroll:true});after?.();
  }
  function fit(){
    if(!modal.open)return;
    const v=window.visualViewport;
    modal.style.height=(v?.height||innerHeight)+'px';
    modal.style.top=(v?.offsetTop||0)+'px';
    requestAnimationFrame(()=>modal.querySelector('input:focus')?.scrollIntoView({block:'nearest'}));
  }
  window.visualViewport?.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('scroll',fit);
  function open(kind,title,render){
    if(modal.open)return;
    mode=kind;confirming=false;turning=false;closing=false;
    if(mode!=='stack'&&mode!=='ticket')entries=[];
    focusBack=origin(kind);touched=false;
    modal.dataset.source=kind;modal.classList.remove('leaving');
    modal.setAttribute('aria-label',title);
    width=Math.min(324,innerWidth-66);
    stack.style.width=width+24+'px';
    page.style.transform='';page.style.translate='';
    top.replaceChildren();bottom.replaceChildren();
    under.replaceChildren();delete under.dataset.code;under.hidden=true;
    render();
    page.tabIndex=0;page.autofocus=true;
    modal.showModal();
    fit();motion();rustle('open');
  }
  function back(){
    button(bottom,'收回',()=>close(),'down','return');
  }
  function confirm(text,label,accept,cancel){
    confirming=true;bottom.replaceChildren();
    block(bottom,text,'message');
    const no=button(bottom,'取消',()=>{confirming=false;cancel();});
    button(bottom,label,()=>close(accept),'right');
    no.focus({preventScroll:true});
  }
  function actions(){
    bottom.replaceChildren();
    if(mode==='stack'&&entries.length){
      button(bottom,'照單設定',()=>{
        const apply=()=>options.restore(index);
        if(options.changed(index))confirm('取代目前設定？','取代設定',apply,actions);
        else close(apply);
      },'','secondary');
    }
    back();
  }
  function render(){
    top.replaceChildren();
    if(!entries.length){
      header('存根夾',0,'NO. ----','00 / 20');
      const p=blank(76);write(p,'還沒有存根',width/2,28,pale,center);
      print(page,p,'還沒有存根');
      return actions();
    }
    const doc=entries[index];
    if(mode==='stack'){
      const newer=button(top,'',()=>go(-1),'left');
      newer.setAttribute('aria-label','較新');newer.disabled=index===0;
      const counter=block(top,two(index+1)+' / '+two(entries.length));
      counter.setAttribute('aria-live','polite');
      const older=button(top,'',()=>go(1),'right');
      older.setAttribute('aria-label','較舊');older.disabled=index===entries.length-1;
    }
    under.hidden=entries.length<2;
    header(mode==='ticket'?doc.title.replace('作業存根','明細'):doc.title,doc.seed,doc.code,doc.time);
    page.style.translate=(doc.seed%5-2)+'px 0';
    doc.rows.forEach(line);footer(doc);actions();
  }
  function preview(x){
    if(mode!=='stack'||turning||confirming||closing||!entries.length)return;
    const other=entries[index+(x<0?1:-1)];
    if(other&&under.dataset.code!==other.code){
      material(under,other.seed);under.replaceChildren();
      under.dataset.code=other.code;
      const p=blank(100);
      write(p,other.title,width/2,5,ink,{...center,gap:4});write(p,other.code,3,34,red);
      write(p,other.time,width-3,34,ink,{align:'right'});
      write(p,other.rows[0][0],4,72,ink);
      print(under,p,'');under.setAttribute('aria-hidden','true');
    }
    const dx=other?x:x*.09;
    page.style.transform='translateX('+dx+'px) rotateY('+(-dx*.09)+'deg) rotate('+(dx*.031)+'deg)';
  }
  function cancel(){
    if(!turning)page.style.transform='';
  }
  async function go(step){
    if(turning||closing||confirming||mode!=='stack'||!entries[index+step])return cancel();
    preview(-step*26);turning=true;rustle(step>0?'older':'newer');
    if(!reduced.matches)await page.animate([{transform:page.style.transform},{transform:'translateX('+(-step*105)+'%) rotateY('+(step*31)+'deg)',opacity:.32}],{duration:158}).finished.catch(()=>{});
    if(!closing){
      index+=step;page.style.transform='';render();
      page.focus({preventScroll:true});
      if(!reduced.matches)page.animate([{transform:'rotate('+(-step*2)+'deg) translateY(5px)'},{transform:'none'}],{duration:142});
    }
    turning=false;
  }
  bindLeaves(stack,{go,preview,cancel});
  modal.oncancel=e=>{e.preventDefault();close();};
  modal.onkeydown=e=>{
    if(e.isComposing||confirming||mode!=='stack')return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowRight'?1:-1);}
  };
  // A touch which raises a sheet may dispatch its delayed click to the new
  // backdrop. Only dismiss a tap that also started on this backdrop.
  const outside=el=>el===modal||el===top||el===bottom;
  let away,touched;
  modal.addEventListener('click',e=>{
    if(e.detail&&!touched){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  modal.onpointerdown=e=>{touched=true;away=outside(e.target)?e:null;};
  modal.onpointerup=e=>{
    if(away?.pointerId===e.pointerId&&outside(e.target)&&Math.hypot(e.clientX-away.clientX,e.clientY-away.clientY)<8)close();
    away=null;
  };
  function edit({title,values,placeholder,change}){
    open('edit',title,()=>{
      header(title,17,'01 - '+two(values.length),'名稱選填');
      const warning=block(top,'','duplicate');warning.setAttribute('role','status');
      function check(){
        const names=values.map((v,i)=>v.trim()||placeholder(i));
        warning.hidden=names.length===new Set(names).size;
        if(!warning.hidden)cue(warning,'名稱重複，仍可抽選');
      }
      values.forEach((v,i)=>{
        const row=element('label','entry');
        const index=blank(44);write(index,two(i+1),4,14,red);
        index.line(34,0,34,43,'#98623788');
        index.line(0,43,width,43,'#98623788');
        mark(row,index,two(i+1));
        const value=element('div','mirror');
        value.setAttribute('aria-hidden','true');
        const input=element('input','');
        input.type='text';input.maxLength=80;input.value=v;
        input.placeholder=placeholder(i);input.setAttribute('aria-label',input.placeholder);
        input.autocomplete='off';input.enterKeyHint=i===values.length-1?'done':'next';
        function imprint(){
          const p=raster(width-47,22);
          write(p,input.value.trim()||input.placeholder,1,3,input.value.trim()?ink:'#876d4e',{width:p.w-3,max:1});
          mark(value,p,input.value);
        }
        input.onfocus=fit;
        input.oninput=()=>{values[i]=input.value;change(i,input.value);check();};
        input.onblur=imprint;
        input.onkeydown=e=>{
          if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
          e.preventDefault();
          const next=row.nextElementSibling?.querySelector('input');
          if(next)next.focus();else input.blur();
        };
        imprint();row.append(value,input);page.append(row);
      });
      check();back();
    });
  }
  function guide({clear,reset,showTools,toolLabel,home,credits,status,extras=[],additionalHints=[]}){
    open('menu','操作說明與設定',()=>{
      header('操作說明',36,'JC-88','JC-89');
      const hints=['轉旋鈕選骰型或選項數','上方撥桿切換模式','填寫選項可自訂名稱','按紅鍵擲骰，拉桿抽選','點紙條看本次明細','從桌邊存根夾翻舊單'];
      hints.push(...additionalHints);
      if(!clear)hints.unshift(extras.length?'點機器靠近，選單查存根':'點機器靠近，點存根翻閱');
      for(const text of hints){
        const p=blank(28);write(p,text,4,6,ink);print(page,p,text);
      }
      if(credits?.length){
        const list=element('details','credits'),label=element('summary','');
        const title=blank(44);
        title.box(4,0,width-8,1,pale);
        write(title,'＋ 音效來源與授權',4,14,red);
        mark(label,title,'音效來源與授權');
        list.append(label);page.append(list);
        list.ontoggle=()=>{
          if(!list.open||list.childElementCount>1)return;
          for(const text of credits){
            const lines=layout(text,width-8),p=blank(lines.length*20+7);
            draw(p,lines,4,3,text.startsWith('https://')?pale:ink);
            print(list,p,text);
          }
        };
      }
      if(status){
        const badge=element('div','status');
        badge.setAttribute('role','status');
        const current='VER '+status.dataset.version;
        const update=()=>{
          const atEnd=badge.isConnected&&page.scrollHeight-page.scrollTop-page.clientHeight<=1;
          const text=status.textContent;
          const lines=text.split('\n').flatMap(row=>layout(row,width-8));
          const offset=layout(current)[0].w+lines[0].w+20>width?20:0;
          const p=blank(16+offset+lines.length*20);
          for(let x=4;x<width-4;x+=7)p.box(x,0,4,1,pale);
          write(p,current,4,12,pale);
          draw(p,lines,width-4,12+offset,status.dataset.state==='ready'?ink:red,{align:'right'});
          mark(badge,p,current+' '+text);
          if(atEnd)page.scrollTop=page.scrollHeight;
        };
        const observer=new MutationObserver(update);
        observer.observe(status,{childList:true});
        modal.addEventListener('close',()=>observer.disconnect(),{once:true});
        update();page.append(badge);
      }
      const menu=()=>{
        bottom.replaceChildren();
        for(const [name,action] of extras)button(bottom,name,()=>close(action));
        if(home)button(bottom,'回首頁',()=>close(home),'left');
        if(clear)button(bottom,'清除此機',()=>confirm('清除此機設定，保留存根？','清除',clear,menu));
        button(bottom,'重設全部',()=>confirm('清除雙機設定及全部存根？','全部清除',reset,menu));
        if(showTools)button(bottom,toolLabel,()=>close(showTools),'','secondary');
        back();
      };
      menu();
    });
  }
  return {get open(){return modal.open;},edit,guide,read(docs,config){
    entries=docs;options=config;index=0;
    open(config.origin,config.origin==='stack'?'歷史存根':'本次明細',render);
  }};
}
