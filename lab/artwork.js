import paths from './art/letters.json';

export const name = '擲骰與選擇障礙輔助裝置';
const lines = [name.slice(0,7), name.slice(7)];
// Explicit glyph origins keep letter spacing and the painted extents measurable.
export function title(skin, tracking) {
  const shop = skin === 'a';
  const family = shop ? 'serif' : 'sans';
  const lettering = lines.map((line, i) => {
    const gap = Number(tracking) + (i ? (shop ? 160 : 45) : 0);
    const advance = (shop ? 970 : 980) + gap;
    const width = 1000 + advance * (line.length-1);
    const scale = (i ? (shop ? 4550 : 5190) : 7040) / width;
    const chars = [...line].map((v,j) => {
      const offset = shop ? 0 : (Math.abs(j-(line.length-1)/2)**2)*10;
      return `<path transform="translate(${j*advance} ${offset})" d="${paths[family][v]}"/>`;
    }).join('');
    const x = (8000 - width * scale)/2;
    const y = i ? (shop ? 1480 : 1560) : 220;
    return `<g class="word-line" transform="translate(${x},${y}) scale(${scale} ${i ? 1.15 : 1.18})">
      <defs><g id="${skin}${i}">${chars}</g></defs>${shop
      ? `<use href="#${skin}${i}" fill="${i?'#ae3617':'#183e36'}" stroke="currentColor" stroke-width="6"/>`
      : `<g stroke-linejoin="round" transform="translate(45 0) skewX(-6)">
      <use href="#${skin}${i}" y="145" x="-66" fill="#12113e" stroke="#0b103e" stroke-width="150"/>
      <use href="#${skin}${i}" y="74" x="-34" fill="#4359ca" stroke="#4c60cf" stroke-width="100"/>
      <use href="#${skin}${i}" fill="url(#chrome${i})" stroke="#101454" stroke-width="50" paint-order="stroke"/>
      </g>`}</g>`;
  }).join('');
  const wings = `<g fill="#ad3b1d">${[0,1].map(j=>`<g transform="${j?'translate(8000 0) scale(-1 1)':''}"><path d="M490 1780h1010v96H610zM675 1980h825v96H790zM860 2180h640v96H985z"/></g>`).join('')}</g>`;
  return `<svg aria-hidden="true" class="lettering" viewBox="0 0 8000 3040">
    ${shop?wings:`<defs>${[0,1].map(i=>`<linearGradient id="chrome${i}" x2="0" y2="1">
    <stop stop-color="white"/><stop offset=".45" stop-color="${i?'#fff594':'#aafaff'}"/>
    <stop offset=".48" stop-color="${i?'#ff943a':'#50c4ff'}"/><stop offset=".97" stop-color="${i?'#fffbc1':'white'}"/></linearGradient>`).join('')}</defs>`}
    ${lettering}</svg>`;
}

function random(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
}
export function furnish() {
  const rand = random(88);
  function paint(w,h,fn) {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    fn(c.getContext('2d'));
    return 'url('+c.toDataURL()+')';
  }
  const grain = paint(240,300,c=>{
    for (let i=0;i<32000;i++) {
      c.fillStyle=rand()>.5?'#30190065':'#ffffcf90';
      c.fillRect(rand()*240,rand()*300,rand()*1.5,1);
    }
    for(let j=0;j<26;j++) {
      c.fillStyle=rand()>.5?'#3f210766':'#fff0beaf';
      c.fillRect(rand()*240,rand()*300,rand()*10,.75);
    }
  });
  document.documentElement.style.setProperty('--grain-map',grain);
  const sky = paint(320,520,c=>{
    const g=c.createLinearGradient(0,0,0,520);
    ['#140a44','#201469','#372799','#7135ac','#f08fc7','#ffa67a','#30206c','#110739'].forEach((s,i)=>
      g.addColorStop([0,.23,.45,.59,.68,.717,.73,1][i],s));
    c.fillStyle=g;c.fillRect(0,0,320,520);
    for(let i=0;i<317;i++){
      c.fillStyle=['#bfccff','#bceffa','#ee9cdc','#9585df'][i%4];
      const x=Math.floor(rand()*320), y=Math.floor(rand()*355);
      c.fillRect(x,y,1,1);
      if(i%16===0){c.fillRect(x-2,y,5,1);c.fillRect(x,y-3,1,7);}
    }
    // Mountain ridges reflected in the desktop's perspective grid.
    for(let k=0;k<3;k++) {
      for(let x=0;x<320;x++){
        const h=(Math.sin(x*.028+k*2)+.35*Math.cos(x*.086)+.18*Math.sin(x*.21+k)+rand()*.08)*21;
        const top=Math.floor(353+12*k-h*.49-Math.abs(x-160)*.20);
        c.fillStyle=['#92499d','#4c2682','#221966'][k];
        c.fillRect(x,top,1,380-top);
        c.fillStyle=['#ffb1b4','#ec80c7','#815bdc'][k];
        c.fillRect(x,top,1,rand()*2);
      }
    }
    c.strokeStyle='#8051d3'; c.lineWidth=.7;
    for(let x=-30;x<=30;x++){
      c.beginPath();c.moveTo(160+x*7,380);c.lineTo(160+x*74,520);c.stroke();
    }
    for(let j=0;j<12;j++)c.fillRect(0,380+Math.floor(2*(1.47**j)),320,1);
    for(let i=0;i<13200;i++){
      c.fillStyle='#0f086223'; c.fillRect(Math.floor(rand()*320),Math.floor(rand()*520),1,1);
    }
  });
  document.documentElement.style.setProperty('--night',sky);
}

export function paintObject(canvas, skin, params) {
  const img = objects[skin];
  if (!img.complete || !img.naturalWidth) return;
  const w=params.resolution;
  canvas.width=w; canvas.height=Math.round(w*2/3);
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0,w,canvas.height);
  quantize(ctx,params.tones);
}

export function quantize(ctx, tones){
  const {width,height}=ctx.canvas;
  const pixels=ctx.getImageData(0,0,width,height);
  const step=255/(tones-1);
  for(let i=0;i<pixels.data.length;i+=4){
    for(let k=i;k<i+3;k++) pixels.data[k]=Math.round(pixels.data[k]/step)*step;
  }
  ctx.putImageData(pixels,0,0);
}
const objects={a:new Image(),b:new Image()};
objects.a.src=new URL('./art/counter.png',import.meta.url);
objects.b.src=new URL('./art/disc.png',import.meta.url);
export const ready=Promise.all(Object.values(objects).map(img=>img.decode()));

export const emblem=`<svg width="34" viewBox="0 0 46 36" fill="currentColor" aria-hidden="true">
  <path d="m23 1 8 10-8 11-8-11zM0 8h10l12 16v9L9 15H5zm46 0H36L24 24v9l13-18h4zM5 20h6l9 13h-5zm36 0h-6l-9 13h5z"/>
  <circle cx="23" cy="11" fill="#f1d399" r="3.5"/></svg>`;

export const stamp=`<svg viewBox="0 0 80 80" class="stamp" aria-hidden="true">
  <g stroke="currentColor" fill="none"><circle cx="40" cy="40" r="38" stroke-width="2"/><circle cx="40" cy="40" r="34"/>
  <path d="M8 29h64M8 51h64"/></g>
  <g font-family="serif" font-weight="bold" fill="currentColor" text-anchor="middle">
  <text x="40" y="24" font-size="12">保 固</text><text x="40" y="46" font-size="16">已 失 效</text>
  <text x="40" y="64" font-size="11">87.06</text></g></svg>`;

export const pointer=`<svg class="pointer" width="38" viewBox="0 0 24 25" aria-hidden="true"><path fill="white" stroke="black" stroke-width="1.6" d="M4 1v19l5-5 4 8 4-2-4-8h7z"/></svg>`;
export const fileIcon=`<svg viewBox="0 0 20 20" width="21" aria-hidden="true" shape-rendering="crispEdges"><path fill="#f8ffff" stroke="#151544" d="M1 5 11 1l8 4v10l-9 4-9-4z"/><path fill="#31c9ed" d="M2 6 10 10v8l-8-4z"/><path fill="#5055ce" d="m10 10 8-4v8l-8 4z"/><path stroke="#151544" fill="none" d="m1 5 9 5 9-5m-9 5v9"/><path fill="#20135d" d="M8 4h4v2H8zM3 8h2v2H3zm4 5h2v2H7z"/><path fill="white" d="M13 11h3v3h-3z"/></svg>`;
