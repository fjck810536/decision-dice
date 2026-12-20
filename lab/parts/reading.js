// Read this project's own notes in a narrow column, with an accessible
// term/value list for each table row. Keep examples and author text inert.
export function reading(parent,content,assetBase){
  const region=document.createElement('div');region.className='reading';parent.append(region);
  function make(tag,to=region){
    const el=document.createElement(tag);to.append(el);return el;
  }
  function inline(el,s){
    const runs=/\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*|`([^`]+)`/g;
    let at=0;
    for(const m of s.matchAll(runs)){
      el.append(s.slice(at,m.index));
      if(m[1]){
        const path=m[2],url=/^https:\/\//.test(path)?path:new URL(path,assetBase).href;
        if(['parts.md','start-a-toy.md','../lab/parts/catalog.js','../lab/parts/samples.js','../lab/parts/lever.js','../lab/kit/travel.js'].includes(path)){
          el.append(m[1]);
        }else if(url.startsWith('https://')){
          const a=make('a',el);a.textContent=m[1];a.target='_blank';a.rel='noopener';a.href=url;
        }else el.append(m[1]);
      }else make(m[3]?'strong':'code',el).textContent=m[3]||m[4];
      at=m.index+m[0].length;
    }
    el.append(s.slice(at));
  }
  let cols,code;
  for(const row of content.split('\n')){
    if(row.startsWith('```')){code=code?null:make('pre');continue;}
    if(code){code.textContent+=row+'\n';continue;}
    if(row.startsWith('|')){
      const cells=row.slice(1,-1).split('|').map(s=>s.trim());
      if(!cols){cols=cells;continue;}
      if(cells[0].startsWith('---'))continue;
      const block=make('section');
      inline(make('h4',block),cells[0]);
      const list=make('dl',block);
      for(let i=1;i<cells.length;i++){
        make('dt',list).textContent=cols[i];inline(make('dd',list),cells[i]);
      }
      continue;
    }
    cols=null;
    if(row.trim())inline(make(row.startsWith('#')?'h3':'p'),row.replace(/^#+ /,'').replace(/^- /,'・'));
  }
}
