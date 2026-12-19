// Integer grid, hard edges. All distances are in source texels.
export function randomStream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
export function raster(w,h,faces={},options){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',options);
  const int=Math.round;
  function box(x,y,width,height,ink){
    ctx.fillStyle=ink;
    ctx.fillRect(int(x),int(y),int(width),int(height));
  }
  function dot(x,y,ink,size=1){
    const q=Math.floor(size/2);
    box(x-q,y-q,size,size,ink);
  }
  function line(x0,y0,x1,y1,ink,size=1){
    let x=int(x0),y=int(y0);
    x1=int(x1);y1=int(y1);
    const dx=Math.abs(x1-x),sx=x<x1?1:-1,dy=-Math.abs(y1-y),sy=y<y1?1:-1;
    let err=dx+dy;
    while(true){
      dot(x,y,ink,size);
      if(x===x1&&y===y1)return;
      const e=2*err;
      if(e>=dy){err+=dy;x+=sx;}
      if(e<=dx){err+=dx;y+=sy;}
    }
  }
  function oval(x,y,rx,ry,ink,size=1,fill=false){
    if(fill){
      for(let j=-ry;j<=ry;j++){
        const half=int(rx*Math.sqrt(1-(j/ry)**2));
        box(x-half,y+j,half*2+1,1,ink);
      }
      return;
    }
    const steps=Math.ceil(Math.max(rx,ry)*7);
    for(let i=0;i<steps;i++){
      const a=2*Math.PI*i/steps;
      dot(x+rx*Math.cos(a),y+ry*Math.sin(a),ink,size);
    }
  }
  function poly(points,ink,size=1,fill=false){
    if(fill){
      const ys=points.map(p=>p[1]);
      for(let y=Math.ceil(Math.min(...ys));y<Math.max(...ys);y++){
        const hits=[];
        points.forEach(([x1,y1],i)=>{
          const [x2,y2]=points[(i+1)%points.length];
          if((y1>y)!==(y2>y))hits.push(x1+(x2-x1)*(y-y1)/(y2-y1));
        });
        hits.sort((a,b)=>a-b);
        for(let i=0;i<hits.length;i+=2)box(hits[i],y,hits[i+1]-hits[i],1,ink);
      }
    }
    points.forEach((p,i)=>line(...p,...points[(i+1)%points.length],ink,size));
  }
  function print(text,x,y,ink,font='terminal',scale=1,gap=0,center=false){
    const chars=[...String(text)].map(c=>{
      if(!faces[font][c])throw new Error('缺字 '+font+' '+c);
      return faces[font][c];
    });
    if(center)x-=int((chars.reduce((n,r)=>n+r[0]*scale+gap,0)-gap)/2);
    for(const [advance,...rows] of chars){
      rows.forEach((mask,j)=>{
        for(let i=0;i<16;i++)if(mask&(32768>>i))box(x+i*scale,y+j*scale,scale,scale,ink);
      });
      x+=advance*scale+gap;
    }
    return x;
  }
  function wear(seed,count,ink){
    const rand=randomStream(seed);
    for(let i=0;i<count;i++)box(rand()*w,rand()*h,1+rand()**5*4,1,ink);
  }
  return {canvas,ctx,w,h,box,dot,line,oval,poly,print,wear,clear:ink=>{
    ctx.clearRect(0,0,w,h);
    if(ink)box(0,0,w,h,ink);
  }};
}
