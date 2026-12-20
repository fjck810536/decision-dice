import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import moulds from './moulds.json';
import {art,desk,plaque,display,receipt,repair,sticker,patina,felt,paperTexture} from './print.js';
import {FaceMarkingFactory} from '../../src/render/face-markings.js';

const PI=Math.PI;
const ink=0x261c17,metal=0x847560,bone=0xe3c994,ebony=0x202321;
function texture(p){
  const map=new T.CanvasTexture(p.canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  return map;
}
function mould(name){
  const {points,indices,size}=moulds[name];
  const obj=new T.BufferGeometry();
  obj.setAttribute('position',new T.Float32BufferAttribute(points,3));
  obj.setIndex(indices);
  const g=obj.toNonIndexed(),p=g.attributes.position;
  g.computeVertexNormals();
  const uv=[],colors=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/size[0],z=p.getZ(i)/size[2],y=p.getY(i)/size[1];
    const n=g.attributes.normal;
    const u=Math.abs(n.getX(i))>.9?z:x,v=Math.abs(n.getY(i))>.35?-z:y;
    uv.push(.5+u,.5+v);
    const light=.64+.3*(y+.5)-.10*x;
    colors.push(light,light,light);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

export function buildMachine(scene,snap,finish,registry){
  const enamel=texture(patina());
  const cache=new Map(), controls=[], logo=[], lamps=[];
  function mat(color,options={}){
    if(color.isMaterial)return color;
    if(!Object.keys(options).length&&cache.has(color))return cache.get(color);
    const material=new T.MeshPhongMaterial({color,flatShading:true,shininess:12,specular:0x27221b,...options});
    if(!Object.keys(options).length)cache.set(color,material);
    return material;
  }
  function group(parent,x=0,y=0,z=0){
    const obj=new T.Group();parent.add(obj);obj.position.set(x,y,z);
    return obj;
  }
  function mesh(parent,geo,color,x,y,z,cast=true){
    const m=new T.Mesh(geo,mat(color));
    parent.add(m);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;
    return m;
  }
  const box=(parent,x,y,z,w,h,d,col,cast=true)=>mesh(parent,new T.BoxGeometry(w,h,d),col,x,y,z,cast);
  const cyl=(parent,x,y,z,rt,rb,h,col,n=16,cast=true)=>mesh(parent,new T.CylinderGeometry(rt,rb,h,n),col,x,y,z,cast);
  const parts=new Map();
  const cast=(parent,name,x,y,z,color)=>{
    if(!parts.has(name))parts.set(name,mould(name));
    return mesh(parent,parts.get(name),mat(color,{vertexColors:true,map:enamel}),x,y,z);
  };
  const printOn=finish?.printing??((role,part)=>part);
  function label(parent,x,y,z,w,d,p,luminous=false){
    const map=texture(p);
    const material=luminous?new T.MeshBasicMaterial({map}):mat(0xffffff,{map,alphaTest:.45,specular:0x080808});
    const o=mesh(parent,new T.PlaneGeometry(w,d),material,x,y,z,false);
    o.rotation.x=-PI/2;
    return o;
  }
  function screw(parent,x,y,z){
    cyl(parent,x,y,z,.155,.17,.043,ink,8,false);
    cyl(parent,x,y+.03,z,.126,.14,.04,metal,8,false);
    const notch=box(parent,x,y+.056,z,.197,.016,.046,0x281e18,false);
    notch.rotation.y=(x+3*z)*.84;
  }
  function wire(pts,r,c){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    mesh(scene,new T.TubeGeometry(curve,24,r,6),c,0,0,0);
  }
  // Worn workbench. Torn work order, pencil, lost screws, bundled power lead.
  const timber=texture(desk());
  timber.wrapS=timber.wrapT=T.RepeatWrapping;
  timber.repeat.set(2.4,2.4);
  if(!finish?.choice){
    const deskTop=box(scene,finish?.desk?9:0,-.2,0,54,.4,54,mat(0xe3bda2,{map:timber,specular:0x29140c}),false);
    deskTop.name='deskTop';
  }
  const order=label(scene,-6.8,.028,-2.4,4.7,8.4,paperTexture());
  order.rotation.z=.29;
  const pencil=group(scene,6.95,.16,1.35);
  pencil.rotation.y=-.24;
  cyl(pencil,0,0,0,.115,.115,7,0xe28e1b,6).rotation.x=PI/2;
  cyl(pencil,0,0,-3.83,.027,.115,.66,bone,6).rotation.x=-PI/2;
  cyl(pencil,0,0,3.35,.13,.13,.31,metal).rotation.x=PI/2;
  cyl(pencil,0,0,3.68,.11,.11,.35,0xbd4431).rotation.x=PI/2;
  wire([[-2,.65,-9.6],[-3,.54,-11],[-5,.2,-11.7],[-8,.23,-10],[-9,.1,-6]],.137,0x171112);
  wire([[2,.65,-9.6],[4,.5,-11.1],[5,.165,-10.7],[7,.21,-7.4],[9,.1,-8.3],[13,.2,-13]],.105,0x8b2616);
  for(const [x,z] of [[-6.55,4.12],[-6.97,4.46],[6.39,-4.4]])screw(scene,x,.03,z);
  const body=group(scene);
  cast(body,'foot',0,.23,0,0x382720);
  cast(body,'body',0,.86,0,bone);
  // The lower bezel surrounds a real recess. Physical cage units map uniformly.
  const field=label(body,0,1.315,.36,8.32,8.32,finish?finish.velvet():felt());
  field.material.specular.setHex(0x040807);
  for(const sign of [-1,1]){
    cast(body,'rail',sign*4.98,1.55,.36,bone);
    box(body,sign*4.18,1.54,.36,.145,.53,8.28,0x4a3723);
    box(body,sign*4.21,1.85,.36,.135,.11,8.28,0x91714c);
    for(const z of [-3.15,3.84])screw(body,sign*5.07,1.93,z);
  }
  for(const z of [-3.81,4.47])box(body,0,1.56,z,8.4,.54,.14,ink);
  // Vertical strips are industrial screen prints, in the same perspective as the wall.
  if(!finish?.passive){
    const maker=art(24,133);
    maker.clear('#1a3b38');
    for(let j=0;j<4;j++)maker.print('吉成電機'[j],4,27+j*22,'#f5d491','press');
    for(let j=0;j<3;j++){
      maker.poly([[4,4+5*j],[12,8+5*j],[20,4+5*j]],'#ff782c',2);
      maker.box(3,119+j*4,18,2,'#c99952');
    }
    logo.push(label(body,-5,1.929,finish?.choice?-.91:.32,1.04,finish?.choice?3.97:5.91,maker));
  }
  for(let i=finish?.panel&&!finish.passive?13:0;i<15;i++)box(body,4.99,1.93,-2.25+i*.235,.78,.028,.108,0x332b22,false);
  const volts=label(body,5,1.945,2.29,1.88,.86,sticker('110V','#36241e','#d8b576','micro'));
  volts.rotation.z=-PI/2;
  const hood=group(body,0,2.06,-6.75);
  hood.rotation.x=finish ? .32 : .225;
  cast(hood,'head',0,0,0,bone);
  logo.push(label(hood,0,.773,-2.18,finish?10.48:10.02,finish?1.3:1.18,finish?.plaque?.()??plaque(!!finish)));
  printOn('plaque',logo.at(-1));
  const bezel=cast(hood,'hood',-1.39,.98,.83,0x302e28);
  const glass=cast(hood,'glass',-1.39,1.255,.83,0x0b1417);
  const crt=art(160,84,finish?{willReadFrequently:true}:undefined);
  const face=label(hood,-1.39,1.341,.83,6.94,3.51,crt,true);
  face.material.toneMapped=false;
  const pane=art(128,64);
  pane.poly([[0,0],[71,0],[3,25],[0,25]],'#ffffff',1,true);
  const reflection=label(hood,-1.39,1.356,.83,6.93,3.51,pane,true);
  if(finish){
    for(const piece of [bezel,glass,face,reflection]){
      piece.position.x=-1.26;
      piece.scale.set(1.048,piece===face||piece===reflection?1.064:1,piece===glass?1.06:1);
    }
  }
  reflection.material.transparent=true;reflection.material.opacity=.064;reflection.material.depthWrite=false;
  if(!finish?.panel)for(let i=0;i<6;i++){
    box(hood,4,.78,-1.09+i*.194,2.08,.042,.095,0x302520,false);
  }
  cyl(hood,3.24,.83,.44,.165,.21,.15,0x35271a);
  lamps.push(cyl(hood,3.24,.943,.44,.124,.139,.1,new T.MeshBasicMaterial({color:0xff5d22}),10,false));
  label(hood,4.29,.788,.44,1.33,.54,sticker('電源','#3f2923','#dfc38a','micro'));
  const tag=label(hood,4.02,.82,1.91,1.85,1.91,repair(finish?.passive));
  tag.rotation.z=-.087;
  for(const x of [-5.12,5.12])screw(hood,x,.79,2.62);

  // Slotted printer and a curved strip with its UVs fixed to the moving paper.
  cast(body,'deck',0,1.58,7.13,bone);
  box(body,0,2.04,4.67,7.01,.25,.57,0x614427);
  box(body,0,2.18,4.65,6.6,.07,.27,0x140e0b);
  box(body,0,2.24,4.84,6.87,.18,.13,metal);
  const strip=new T.PlaneGeometry(6.05,1,1,20);
  const ticket=mesh(body,strip,mat(0xffffff,{side:T.DoubleSide,map:texture(art(128,148)),specular:0x040404}),0,0,0);
  ticket.frustumCulled=false;
  ticket.visible=false;
  let printed;
  function feed(progress,roll){
    ticket.visible=progress>0&&!!roll;
    if(!ticket.visible)return;
    if(printed!==roll){
      printed=roll;
      ticket.material.map.image=(finish?.receipt||receipt)(roll).canvas;
      ticket.material.map.needsUpdate=true;
    }
    const pos=strip.attributes.position,uv=strip.attributes.uv;
    for(let i=0;i<pos.count;i++){
      const t=1-Math.floor(i/2)/20;
      const u=t*progress;
      pos.setXYZ(i,i%2?3.025:-3.025,2.235+.5*Math.sin(u*2.7)+.44*u**4,4.62-u*6.9);
      uv.setY(i,1-progress+u);
    }
    pos.needsUpdate=uv.needsUpdate=true;
    strip.computeVertexNormals();
  }

  // Moving parts and their stable picking planes.
  function control(id,x,y,z,w,d,piece){
    const anchor=group(body,x,y,z);
    const target=mesh(anchor,new T.PlaneGeometry(w,d),ink,0,0,0,false);
    target.rotation.x=-PI/2;target.visible=false;target.name=id;
    controls.push({id,anchor,target,piece,rest:piece?.position.y});
  }
  // Only the new workshop changes the character of the mechanisms.
  const assembly=finish?.panel?.({body,hood,group,mesh,box,cyl,cast,label,mat,control,texture,controls,field,scene,screw,passive:finish.passive,printOn});
  function classicControls(){
    const knob=group(body,-3.68,2.04,7.14);
    cyl(knob,0,.06,0,1.64,1.72,.12,0x322820,28);
    const scale=art(86,86);
    for(let i=0;i<7;i++){
      const a=(i-3)*.78;
      const at=r=>[43+Math.sin(a)*r,43-Math.cos(a)*r];
      scale.line(...at(34),...at(39),'#ffd995',2);
    }
    label(knob,0,.14,0,3.28,3.28,scale);
    const dial=group(knob);
    cyl(dial,0,.42,0,1.20,1.31,.64,0x191a19,18);
    cyl(dial,0,.805,0,1.04,1.23,.18,0x3b3930,18);
    for(let i=0;i<18;i++){
      const a=i*PI/9;
      box(dial,1.215*Math.sin(a),.5,1.215*Math.cos(a),.15,.5,.14,0x373730,false).rotation.y=a;
    }
    box(dial,0,.99,0,.59,.26,1.84,0x191c1d);
    box(dial,0,1.15,-.619,.18,.052,.6,new T.MeshBasicMaterial({color:0xffc367}),false);
    control('dial',-3.68,2.89,7.14,3.36,3.3);
    cyl(body,3.68,2.064,7.03,1.729,1.826,.207,0x332317,24);
    cyl(body,3.68,2.187,7.03,1.53,1.626,.126,0xbe9355,24);
    cyl(body,3.68,2.273,7.03,1.442,1.49,.139,0x3a1810,24);
    const plunger=group(body,3.68,2.41,7.03);
    const red=mat(0xcb2210,{specular:0x9a5230,shininess:21,map:enamel});
    cyl(plunger,0,.067,0,1.31,1.361,.57,0x921709,18);
    cyl(plunger,0,.424,0,1.14,1.316,.16,red,18);
    cyl(plunger,0,.519,0,1.121,1.146,.06,red,18,false);
    const keyPrint=art(40,20);
    const legend=label(plunger,0,.571,0,1.98,.97,keyPrint);
    control('fire',3.68,2.96,7.03,3.27,3.27,plunger);
    return {legend,red,keyPrint,dial};
  }
  const {legend,red,keyPrint,dial}=assembly||classicControls();
  printOn('dial',label(body,-3.65,2.004,finish?9.25:9.04,2.04,.73,sticker(finish?.choice?'項數':'選骰','#44241a','#e0c391','press',3)));

  function step(id,x,z,plus,color){
    box(body,x,2.028,z,finish?1.46:1.8,.145,finish?1.96:1.73,0x271f18);
    const cap=group(body,x,2.34,z);
    if(finish)cap.scale.set(.82,1,1.15);
    cast(cap,'key',0,0,0,color);
    if(assembly){
      box(cap,0,.274,0,1.31,.055,1.2,id==='sub'||id==='add'?0xf2d098:0xb09872,false);
      box(cap,0,.303,-.56,1.12,.014,.064,0x83633b,false);
    }
    const p=art(26,26);
    p.box(5,11,16,4,'#251e18');
    if(plus)p.box(11,5,4,16,'#251e18');
    printOn('cap',label(cap,0,assembly ? .316 : .297,0,1.28,1.2,p));
    control(id,x,2.62,z,finish?1.47:1.79,finish?1.95:1.76,cap);
  }
  if(!finish?.choice)for(const [i,x] of (finish?[-1.17,1.17]:[-.942,.942]).entries()){
    step(i?'add':'sub',x,finish?6.16:6.42,i,0xffe3a4);
    step(i?'up':'down',x,finish?8.51:8.56,i,0xbeaa80);
  }
  if(finish&&!finish.choice){
    // A vertical legend between the two columns clears both moving key skirts.
    box(body,0,2.112,7.335,.855,.25,4.25,metal,false);
    for(const [z,word] of [[6.16,'數量'],[8.51,'調整']]){
      const plate=label(body,0,2.245,z,.832,1.79,finish.legend(word));
      plate.receiveShadow=false;printOn('legend',plate);
    }
  }else if(!finish)for(const [z,word] of [[5.18,'數量'],[7.373,'調整']]){
    label(body,0,2.065,z,1.36,.54,sticker(word,'#33221c','#e1c897','press',2));
  }
  if(!finish?.choice)label(body,3.71,2.017,9.06,2.18,.53,sticker('PUSH','#382421','#ddba7a','terminal',2));
  for(const x of [-5.08,5.08])screw(body,x,2.01,9.04);
  for(const x of [-4.68,4.68])for(let i=0;i<4;i++)box(body,x,2.01,4.94+i*.152,1.31,.023,.073,ink,false);
  control('paper',0,2.91,.95,5.98,6.18);
  if(finish&&!finish.passive){
    const {x,y,z}=face.getWorldPosition(new T.Vector3());
    control('screen',x,y,z,7.27,3.73);
    controls.at(-1).anchor.rotation.x=hood.rotation.x;
  }else if(!finish)control('screen',-1.39,3.34,-6.13,6.78,3.5);
  // No additional physics or outcome selection for the idle specimen.
  const rack=group(body,0,1.335,finish ? .89 : .34),factory=new FaceMarkingFactory();
  const samples=new Map();
  function specimen(kind,source){
    if(!samples.has(kind)){
      const set=group(rack);
      for(const role of kind==='D100'?['tens','ones']:[null]){
        const entry=source.getPhysicalEntry(kind.toLowerCase());
        const die=group(set,role==='tens'?-1.55:role?1.55:0,0,0);
        const shell=mesh(die,entry.visualGeometry,0xd1c5a2,0,0,0);
        const edges=new T.LineSegments(new T.EdgesGeometry(entry.visualGeometry),new T.LineBasicMaterial({color:0x453927}));
        shell.add(edges);
        die.add(factory.getMesh({entry,componentRole:role}));
        die.rotation.order='YXZ';
        die.rotation.y=role==='ones'?.36:-.53;
        if(kind==='D6')die.rotation.x=PI/2;
        else{
          const face=entry.faces[role==='ones'?1:0];
          const normal=new T.Vector3(...face.normal);
          die.quaternion.multiply(new T.Quaternion().setFromUnitVectors(normal,new T.Vector3(0,-1,0)));
        }
        const factor=role?1.86:2.94;
        die.scale.setScalar(factor);
        die.updateWorldMatrix(true,true);
        const bounds=new T.Box3().setFromObject(die,true);
        die.position.y=rack.position.y-bounds.min.y;
      }
      samples.set(kind,set);
    }
    for(const [k,m] of samples)m.visible=k===kind;
  }
  // Pose groups use uniformly scaled coordinates. Geometry and glyphs are shared
  // with the live renderer. Each clone borrows its materials until the take ends.
  const size=8.18/11.6;
  const chamber=group(body,0,1.33+1.45*size,.36);
  chamber.scale.setScalar(size);
  const dice=new Map();
  function detach(){
    chamber.clear();dice.clear();
  }
  function pose(frame,take){
    for(const m of dice.values())m.visible=false;
    if(!frame)return;
    for(const {id,body} of frame.poses){
      if(!dice.has(id)){
        const clone=take.engine.renderer.meshById.get(id).clone();
        chamber.add(clone);dice.set(id,clone);
      }
      const m=dice.get(id);
      m.visible=true;
      m.position.copy(body.position);m.quaternion.copy(body.quaternion);
    }
  }
  const maps=[enamel,timber,field.material.map];
  const updateSurfaces=finish?.surfaces({field,ticket,face,reflection,texture,red,legend,logo});
  scene.traverse(m=>{
    if(!m.isMesh)return;
    const material=m.material;
    if(material.userData.snap)return;
    material.userData.snap=true;
    material.onBeforeCompile=shader=>{
      shader.uniforms.pixelSnap=snap;
      shader.vertexShader='uniform vec3 pixelSnap;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec2 cell = pixelSnap.xy * .5;
        vec2 projected = gl_Position.xy / gl_Position.w * cell;
        gl_Position.xy = mix(projected, floor(projected + .5), pixelSnap.z) * gl_Position.w / cell;`);
    };
  });

  let shown='',screenKey='';
  function update(s,profile){
    const {phase}=s;
    for(const m of logo)m.visible=profile.logo;
    for(const map of maps){
      const f=profile.smooth?T.LinearFilter:T.NearestFilter;
      if(map.magFilter!==f){map.magFilter=map.minFilter=f;map.needsUpdate=true;}
    }
    const mode=['ready','result','details'].includes(phase);
    if(!assembly)red.emissive.setHex(mode?0x700c02:0x210000);
    updateSurfaces?.(profile);
    lamps[0].material.color.setHex(assembly?(phase==='boot'?0x953317:0xffbd44):s.blink||mode?0xffbd44:0xdb3108);
    if(assembly)assembly.paint(s,profile);
    else{
      const caption=phase==='ready'?'擲骰':phase==='result'?'再擲':['details','pool'].includes(phase)?'返回':phase==='setup'?'確認':'';
      if(shown!==caption){
        keyPrint.clear();
        keyPrint.print(caption,20,2,'#fff1ac','press',1,2,true);
        legend.material.map.needsUpdate=true;shown=caption;
      }
      dial.rotation.y=-(s.turn-3)*.78;
      dial.position.y=s.pressed==='dial'?-.07:0;
    }
    const screen=[s.direct,s.preview,s.mixed,s.kind,s.count,s.mod,s.total,s.page,s.batch,phase,s.boot,s.blink,s.warning,profile.id,profile.screen,profile.scan,profile.lcd,profile.tint,s.roll?.total,s.reading,s.index,s.raw,s.counts?.join(','),s.label].join('/');
    if(screenKey!==screen){
      if(finish)finish.display(crt,s,profile);
      else display(crt,s,profile.id);
      face.material.map.needsUpdate=true;screenKey=screen;
    }
    for(const c of controls)if(c.piece){
      const depth=assembly?(s.depth[c.id]||0)*profile.stroke/100:Number(s.pressed===c.id);
      const travel=c.id==='fire'?.29:c.id==='query'?.14:.19;
      c.piece.position.y=c.rest-depth*travel;
    }
    const source=registry||finish?.registry||finish?.idle?.[s.kind];
    rack.visible=!!source&&['setup','ready'].includes(phase)&&!s.hideSample;
    if(rack.visible)specimen(s.kind,source);
    assembly?.layout?.(rack,chamber,s,profile);
    feed(s.lifted?0:s.feed,finish?.desk?s.ticket:s.roll);
    if(finish?.desk&&ticket.visible){
      const t=s.filing||0,side=finish.choice?-1:1;
      ticket.position.set(side*9.25*t*t,1.4*Math.sin(Math.PI*t)-.8*t*t,finish.passive?-7*t*t:0);
      ticket.rotation.y=-side*t*.28;
      ticket.scale.setScalar(1-.26*t);
    }
  }
  return {update,controls,pose,detach,face,link:assembly?.link};
}
