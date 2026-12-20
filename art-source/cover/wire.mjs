// Bake the actual locked shells to three orthographic views. A complete
// cycle is one symmetry step, so the third-to-first turn is the same size.
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
const file=name=>new URL('../../lab/machine/cover/'+name,import.meta.url);
const meshes=JSON.parse(await readFile(file('polyhedra.json'),'utf8'));
const {sin,cos,PI,round}=Math;
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=a=>a.map(n=>n/Math.hypot(...a));
function turn(p,axis,t){
  const b=cross(axis,p);
  return p.map((x,i)=>x*cos(t)+b[i]*sin(t)+axis[i]*dot(axis,p)*(1-cos(t)));
}

const Y=[0,1,0],X=[1,0,0],Z=[0,0,1],diagonal=unit([1,1,1]);
function project(key,step,side=0){
  const ten=['d10','tens','ones'].includes(key);
  const three=key==='d3'||key==='d4';
  const axis=ten?Z:three?diagonal:Y;
  const delta=2*PI/(ten?5:three?3:4);
  const mesh=meshes[key].body;
  const edges=new Map();
  const point=i=>{
    const v=turn(mesh.slice(i,i+3),axis,delta*(step/3+.16+side*.17));
    const tilted=turn(v,X,ten?-1.25:key==='d3'?.66:.37);
    return turn(tilted,Z,key==='d4'?-.38:.16+side*.18);
  };
  for(let j=0;j<mesh.length;j+=9){
    const tri=[point(j),point(j+3),point(j+6)];
    const n=unit(cross(minus(tri[1],tri[0]),minus(tri[2],tri[0])));
    for(let i=0;i<3;i++){
      const ends=[tri[i],tri[(i+1)%3]].sort();
      const id=ends.join();
      if(!edges.has(id))edges.set(id,{ends,normals:[]});
      edges.get(id).normals.push(n);
    }
  }
  const size=side?31:key==='d4'?47:43;
  const xy=([x,y])=>[round(60+side*26+x*size),round(42+side*4-y*size)].join(' ');
  let path='';
  for(const {ends:[a,b],normals:[u,v]} of edges.values()){
    if(dot(u,v)>.9999||Math.max(u[2],v[2])<=0)continue;
    path+='M'+xy(a)+' '+xy(b);
  }
  return path;
}

const digits={D:'6 5 5 5 6',0:'7 5 5 5 7',1:'2 6 2 2 7',2:'7 1 7 4 7',3:'7 1 7 1 7',4:'5 5 7 1 1',6:'7 4 7 5 7',8:'7 5 7 5 7'};
function caption(name){
  let lines='';
  [...name].forEach((c,i)=>digits[c].split(' ').forEach((bits,j)=>{
    for(let k=0;k<3;k++)if(bits&(4>>k))lines+='M'+(61-name.length*4+i*8+k*2)+' '+(88+j*2)+'h2';
  }));
  return '<path stroke-width="2" d="'+lines+'"/>';
}
const proof=[];
const groups=['D6','D8','D10','D20','D100','D3','D4'].map((name,i)=>{
  const frames=[0,1,2].map(j=>{
    const shape=name==='D100'?project('tens',j,-1)+project('ones',j,1):project(name.toLowerCase(),j);
    return '<path d="'+shape+'"/>';
  });
  proof.push('<g transform="translate(0 '+(i*98+6)+')"><title>'+name+'</title>'+
    '<g transform="translate(-15 -50)">'+caption(name)+'</g>'+
    frames.map((frame,j)=>'<g transform="translate('+(80+j*119)+' 0)">'+frame+'</g>').join('')+'</g>');
  return '<g data-die="'+name+'"'+(i?'':' class="on"')+'>'+caption(name)+'<g class="turn">'+frames.join('')+'</g></g>';
});
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">'+
  '<path opacity=".58" d="M33 89l-4 3 4 3M87 89l4 3-4 3"/>'+groups.join('\n')+'</svg>';
const original=await readFile(file('index.html'),'utf8');
const pattern=/<!-- wire:start -->[\s\S]*?<!-- wire:end -->/;
if(!pattern.test(original))throw Error('Missing SVG insertion point');
const next=original.replace(pattern,'<!-- wire:start -->'+svg+'<!-- wire:end -->');
if(next!==original)await writeFile(file('index.html'),next);
await writeFile(new URL('../../docs/finish/wire.svg',import.meta.url),
  '<svg xmlns="http://www.w3.org/2000/svg" width="450" height="698" viewBox="0 0 450 698">'+
  '<title>載入動畫 · 每列三格，從左至右</title><rect width="450" height="698" fill="#050706"/>'+
  '<g stroke="#bedf91" stroke-width="1.25" fill="none">'+proof.join('\n')+'</g></svg>\n');
console.log('21 SVG frames · '+svg.length+' bytes, '+gzipSync(svg).length+' gzipped');
