import {raster,randomStream} from './raster.js';

// Each record holds a Unicode scalar, an advance and sixteen rows of ink.
// Read only the glyphs in use. A grapheme (including joined emoji) is one stamp.
export async function dotType(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('無法讀取點陣字庫');
  const data=new DataView(await response.arrayBuffer());
  if(!data.byteLength||data.byteLength%37)throw Error('點陣字庫不完整');
  const index=new Map(),cache=new Map();
  for(let i=0;i<data.byteLength;i+=37)index.set(String.fromCodePoint(data.getUint32(i)),i);
  const split=new Intl.Segmenter('zh-Hant');
  const fallback=raster(16,16,{}, {willReadFrequently:true});
  function glyph(char){
    if(cache.has(char))return cache.get(char);
    const start=index.get(char);
    const rows=[];
    let step=16;
    if(start!==undefined){
      step=data.getUint8(start+4);
      for(let n=0;n<16;n++)rows.push(data.getUint16(start+5+n*2));
    }else{
      const {ctx}=fallback;
      fallback.clear();
      ctx.font='15px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.fillText(char,8,8,16);
      const alpha=ctx.getImageData(0,0,16,16).data;
      // Colour emoji are often opaque. Keep the outline, then dither their
      // interior by luminance so a bowl and a face don't both become blobs.
      const cut=[38,153,210,93];
      for(let j=0;j<256;j++){
        const a=j*4;
        if(alpha[a+3]<=82)continue;
        const edge=[-16,-1,1,16].some(d=>!(alpha[a+4*d+3]>82));
        const light=alpha[a]*.299+alpha[a+1]*.587+alpha[a+2]*.114;
        if(edge||light<cut[(j&1)+((j>>3)&2)])rows[j>>4]|=32768>>(j%16);
      }
    }
    const stamp={rows,step};
    cache.set(char,stamp);return stamp;
  }
  function layout(text,width=Infinity,max=Infinity,gap=0){
    const lines=[{w:0,letters:[]}];
    for(const {segment} of split.segment(String(text))){
      let line=lines.at(-1);
      const char=glyph(segment);
      if(line.w+char.step+gap>width&&line.letters.length){
        if(lines.length===max){
          const more=glyph('…');
          while(line.w+more.step>width&&line.letters.length)line.w-=line.letters.pop().step+gap;
          line.letters.push(more);line.w+=more.step;break;
        }
        line={w:0,letters:[]};lines.push(line);
      }
      line.letters.push(char);line.w+=char.step+gap;
    }
    return lines;
  }
  function draw(p,lines,x,y,ink,{align='left',gap=0,lead=20,scale=1}={}){
    for(const line of lines){
      let cursor=Math.round(x-(line.w-gap)*scale*({left:0,center:.5,right:1}[align]));
      for(const {rows,step} of line.letters){
        rows.forEach((bits,j)=>{
          for(let i=0;i<16;i++)if(bits&(32768>>i))p.box(cursor+i*scale,y+j*scale,scale,scale,ink);
        });
        cursor+=(step+gap)*scale;
      }
      y+=lead*scale;
    }
  }
  function write(p,text,x,y,ink,options={}){
    const {width,max,gap}=options;
    draw(p,layout(text,width,max,gap),x,y,ink,options);
  }
  return {write,layout,draw};
}

// Same cut edge, crease and ink skips at every reading distance.
export function stock(p,seed){
  const r=randomStream(117+seed);
  p.clear('#f2dfb4');
  const fold=Math.round((.24+r()*.34)*p.h);
  p.box(0,fold,p.w,1,'#88552845');p.box(0,fold+1,p.w,2,'#fffbe179');
  for(let y=0;y<p.h;y++){
    if(r()<.14)p.box(0,y,p.w,1,'#975d220a');
    const left=1+Math.floor(r()*3);
    p.box(0,y,left,1,'#96532838');p.box(p.w-left,y,left,1,'#73381b36');
  }
  for(let x=2;x<p.w;x+=6)p.box(x,p.h-2,3,2,'#5f351a65');
  p.wear(seed+227,Math.ceil(p.w*p.h/59),'#6130151c');
}
