import {bindLeaves} from './mechanics.js';

function element(tag,cls,text){
  const e=document.createElement(tag);
  e.className=cls;
  if(text!=null)e.textContent=text;
  return e;
}
function button(title,click){
  const b=element('button','',title);
  b.type='button';b.onclick=click;return b;
}

// Supply already formatted lines, never game objects or HTML from a player.
export function stationery({brand,letterhead,footer,stamp,noise,onClose}){
  const modal=element('dialog','stationery');
  modal.setAttribute('aria-label',brand+'單據');
  const rack=element('div','file-rack'),tray=element('div','file-tray');
  const nav=element('div','file-nav'),counter=element('span','file-counter');
  counter.setAttribute('aria-live','polite');
  const earlier=button('較新',()=>go(-1)),older=button('較舊',()=>go(1));
  nav.append(earlier,counter,older);
  const under=element('div','leaf-under'),page=element('article','leaf');
  under.setAttribute('aria-hidden','true');
  const scroll=element('div','paper-scroll');
  scroll.tabIndex=0;page.append(scroll);
  const actions=element('div','file-actions'),question=element('div','paper-question');
  const close=button('收回',()=>modal.close());
  const clip=element('div','iron-clip');clip.setAttribute('aria-hidden','true');
  tray.append(under,page,clip);
  rack.append(nav,tray,question,actions);modal.append(rack);document.body.append(modal);
  let list=[],index=0,restore,changed,editor=false,confirming=false,flipping=false,commit;
  function wipe(){
    confirming=false;question.hidden=true;
    question.replaceChildren();actions.replaceChildren(close);
  }
  function ask(prompt,accept){
    confirming=true;question.hidden=false;question.textContent=prompt;
    const back=button('取消',()=>{wipe();buttons();close.focus();});
    actions.replaceChildren(back,button('取代設定',accept));back.focus();
  }
  function buttons(){
    if(!restore||!list.length||editor)return;
    actions.append(button('照單設定',()=>{
      if(flipping)return;
      const n=index;
      const apply=()=>{commit=()=>restore(n);modal.close();};
      if(changed(n))ask('以這張單取代 '+list[n].machine+' 目前的設定？',apply);
      else apply();
    }));
  }
  function title(target,text,seed=0){
    const mast=element('div','paper-mast');
    const logo=letterhead?.(brand,seed)||element('strong','',brand);
    logo.setAttribute('aria-label',brand);
    mast.append(logo,element('span','',text));target.append(mast);
  }
  function render(target,item){
    target.replaceChildren();
    if(!item){
      title(target,'存根夾');target.append(element('p','paper-empty','還沒有存根'));return;
    }
    title(target,item.title,item.seed);
    const id=element('div','paper-id');
    id.append(element('span','',item.code),element('span','',item.time));target.append(id);
    for(const [key,value,cls=''] of item.rows){
      const row=element('div','paper-line '+cls);
      row.append(element('span','',key),element('b','',value));target.append(row);
    }
    if(!item.machine)return;
    const foot=element('div','paper-end');
    foot.append(element('span','',footer),element('small','',item.machine),element('em','',stamp));
    target.append(foot);
  }
  function refresh(){
    const item=list[index];
    page.style.setProperty('--seed',String((item?.seed||0)%29)+'px');
    page.style.setProperty('--angle',(((item?.seed||1)*7%11-5)*.11)+'deg');
    render(scroll,item);scroll.scrollTop=0;
    counter.textContent=list.length?'第 '+(index+1)+' 張／共 '+list.length+' 張':'存根夾';
    earlier.disabled=index<=0;older.disabled=index>=list.length-1;
    under.replaceChildren();wipe();buttons();
  }
  function preview(x){
    if(editor||confirming||flipping||!modal.open)return;
    const next=list[index+(x<0?1:-1)];
    if(next&&under.dataset.code!==next.code){
      render(under,next);under.dataset.code=next.code;
    }
    const dx=next?x:Math.sign(x)*Math.min(15,Math.abs(x)*.24);
    page.style.transform='translateX('+dx+'px) rotate('+dx*.025+'deg) rotateY('+Math.max(-30,Math.min(30,dx*.12))+'deg)';
    page.classList.toggle('curl',Math.abs(dx)>9);
  }
  function reset(){
    page.style.transform='';page.classList.remove('curl');under.removeAttribute('data-code');
  }
  async function go(direction){
    if(editor||confirming||flipping||!modal.open)return;
    if(!list[index+direction])return reset();
    if(!page.style.transform)preview(-direction*16);
    flipping=true;noise('paper');
    const from=getComputedStyle(page).transform;
    const anim=page.animate([{transform:from},{transform:'translateX('+(-direction*110)+'%) rotate('+(-direction*9)+'deg) rotateY('+(-direction*42)+'deg)'}],
      {duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:205,easing:'ease-out'});
    await anim.finished.catch(()=>{});
    if(!flipping||!modal.open)return;
    index+=direction;flipping=false;reset();refresh();
  }
  bindLeaves(scroll,{go,preview,cancel:reset});
  function open(asEditor,origin){
    editor=asEditor;flipping=false;commit=null;wipe();reset();
    nav.hidden=editor||!restore;modal.dataset.from=origin;question.hidden=true;
    modal.classList.toggle('register',editor);
    page.style.transform='';scroll.scrollTop=0;
    modal.showModal();noise('paper');
  }
  modal.onclose=()=>{
    for(const key of ['--keyboard','--visual-top','--available'])modal.style.removeProperty(key);
    flipping=false;reset();onClose();noise('paper');commit?.();commit=null;
  };
  modal.oncancel=e=>{
    if(confirming){e.preventDefault();wipe();buttons();close.focus();}
  };
  modal.onkeydown=e=>{
    if(editor||confirming)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();go(e.key==='ArrowRight'?1:-1);
    }
  };
  function fit(){
    const vv=window.visualViewport;
    if(!vv||!modal.open||!editor)return;
    modal.style.setProperty('--keyboard',Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px');
    modal.style.setProperty('--visual-top',vv.offsetTop+'px');
    modal.style.setProperty('--available',Math.max(170,vv.height-24)+'px');
    requestAnimationFrame(()=>modal.querySelector('input:focus')?.scrollIntoView({block:'nearest'}));
  }
  window.visualViewport?.addEventListener('resize',fit);
  return {
    get open(){return modal.open;},
    read(items,options={}){
      list=items;index=options.index??0;restore=options.restore;changed=options.changed;
      open(false,options.origin||'stack');
      refresh();scroll.focus({preventScroll:true});
    },
    edit({title:text,values,placeholder,change}){
      open(true,'drawer');scroll.replaceChildren();under.replaceChildren();title(scroll,text);
      close.textContent='收回名單';modal.addEventListener('close',()=>{close.textContent='收回';},{once:true});
      const names=values.slice();
      const note=element('div','duplicate');note.setAttribute('role','status');
      function check(){
        const labels=names.map(v=>v.trim()).filter(Boolean);
        note.textContent=new Set(labels).size<labels.length?'同名項目仍各占一次機會':'';
        note.hidden=!note.textContent;
      }
      names.forEach((name,i)=>{
        const row=element('label','paper-entry');
        const input=element('input','');
        input.type='text';input.maxLength=80;input.value=name;
        input.placeholder=placeholder(i);input.setAttribute('aria-label',input.placeholder);
        input.autocomplete='off';input.enterKeyHint=i===values.length-1?'done':'next';
        input.onfocus=fit;
        input.oninput=()=>{names[i]=input.value;change(i,input.value);check();};
        input.onkeydown=e=>{
          if(e.key==='Enter'&&!e.isComposing){
            e.preventDefault();
            const next=row.nextElementSibling?.querySelector('input');
            if(next)next.focus();else input.blur();
          }
        };
        row.append(element('span','',String(i+1).padStart(2,'0')),input);scroll.append(row);
      });
      check();actions.prepend(note);fit();
    }
  };
}
