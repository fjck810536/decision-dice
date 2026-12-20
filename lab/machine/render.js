import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {buildMachine} from './hardware.js';

const fragmentShader=`
uniform sampler2D source;
uniform float steps;
uniform float paper;
uniform float scan;
uniform float ordered;
varying vec2 coord;
float bayer(vec2 p){
  vec2 a=mod(p,2.);
  return a.x*2. + a.y*3. - a.x*a.y*4.;
}
void main(){
  vec2 here=floor(gl_FragCoord.xy);
  vec3 rgb=texture2D(source,coord).rgb;
  vec2 edge=(coord-.5)*vec2(1.34,1.22);
  rgb*=max(.21,1.08-dot(edge,edge)*.98);
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
  float d=(bayer(here)*4.+bayer(floor(here/2.)) -7.5)/16.;
  float grain=fract(52.982*fract(dot(here,vec2(.06711,.005837))))-.5;
  vec3 colour=gl_FragColor.rgb*(1.-scan*mod(here.y,2.)*.115)+grain*paper*.085;
  gl_FragColor.rgb=floor(colour*steps+.5+d*ordered)/steps;
}`;

// One WebGL scene for all profiles, one offscreen target. The original physics
// context only supplies die geometry and transform snapshots to this scene.
export function studio(onLost,finish,registry){
  const gl=new T.WebGLRenderer({antialias:false,alpha:false});
  gl.domElement.addEventListener('webglcontextlost',onLost);
  gl.setPixelRatio(1);
  finish?.useStudio?.(gl);
  gl.shadowMap.enabled=true;
  gl.shadowMap.type=T.BasicShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.2,100);
  const snap={value:new T.Vector3(1,1,0)};
  const hardware=finish?.room?finish.room(scene,snap):buildMachine(scene,snap,finish,registry);
  const hemi=new T.HemisphereLight(0xb9d7ea,0x7a4933,1.14);
  scene.add(hemi);
  const sun=new T.DirectionalLight(0xffd79a,2.5);
  sun.position.set(-5,12,-4);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{near:.4,far:38,left:-9.7,right:9.7,top:12,bottom:-12});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.0028;
  sun.shadow.normalBias=.029;
  sun.shadow.intensity=.89;
  scene.add(sun);
  const lamp=new T.PointLight(0xffd286,62,18,1.8);
  lamp.position.set(-5.6,9,1);
  scene.add(lamp);
  const bounce=new T.PointLight(0x8ad3ff,22,9,2);
  bounce.position.set(-1,5.1,-5.7);
  scene.add(bounce);
  const setLighting=finish?.lights({scene,hemi,sun,lamp,bounce});

  const output=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
  flat.position.z=1;
  const uniforms={source:{value:null},steps:{value:32},ordered:{value:1},paper:{value:0},scan:{value:0}};
  const material=new T.ShaderMaterial({uniforms,fragmentShader,
    vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'});
  output.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  const picker=new T.Raycaster();
  const v=new T.Vector3();
  function view(zoom,key='k0'){
    camera.aspect=2/3;
    if(key==='k0'){
      camera.fov=32.86-11.4*zoom;
      camera.position.set(1.57*(1-zoom),34.3,17.45-14*zoom);
      camera.lookAt(-.22*(1-zoom),1.45,.8-.4*zoom);
    }else finish.position(camera,key,zoom);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  const sizes=new Map(),shadows=new Map();
  function draw(canvas,p,state){
    const width=p.width,height=width*1.5;
    if(canvas.width!==width){canvas.width=width;canvas.height=height;}
    if(gl.domElement.width!==width)gl.setSize(width,height,false);
    if(!sizes.has(width))sizes.set(width,new T.WebGLRenderTarget(width,height,{
      minFilter:T.NearestFilter,magFilter:T.NearestFilter,colorSpace:T.SRGBColorSpace
    }));
    const buffer=sizes.get(width);
    uniforms.source.value=buffer.texture;
    if(sun.shadow.mapSize.x!==p.shadow){
      if(sun.shadow.map)shadows.set(sun.shadow.mapSize.x,sun.shadow.map);
      sun.shadow.map=shadows.get(p.shadow)??null;
      sun.shadow.mapSize.set(p.shadow,p.shadow);
    }
    sun.intensity=p.light*.023;
    lamp.intensity=p.light*.63;
    setLighting?.(p);
    snap.value.set(width,height,p.snap/100);
    uniforms.steps.value=p.levels-1;
    uniforms.ordered.value=Number(p.dither);
    uniforms.paper.value=Number(p.grain);
    uniforms.scan.value=finish?0:Number(p.scan);
    hardware.update(state,p,camera);
    gl.setRenderTarget(buffer);gl.render(scene,camera);
    gl.setRenderTarget(null);gl.render(output,flat);
    canvas.getContext('2d',{alpha:false}).drawImage(gl.domElement,0,0);
    canvas.dataset.frame=String(state.frame);
    canvas.dataset.phase=state.phase;
    if(finish)canvas.dataset.camera=p.camera;
    if(finish?.panel){
      canvas.dataset.heat=String(state.heat);
      canvas.dataset.stroke=String(state.depth.fire||0);
    }
  }
  function projected(width,height){
    return hardware.controls.map(({id,anchor,target})=>{
      anchor.getWorldPosition(v).project(camera);
      const x=(1+v.x)*width/2,y=(1-v.y)*height/2;
      const {width:w,height:h}=target.geometry.parameters;
      v.set(w/2,0,h/2).applyMatrix4(anchor.matrixWorld).project(camera);
      return {id,x,y,w:Math.max(44,Math.abs((1+v.x)*width-2*x)),
        h:Math.max(44,Math.abs((1-v.y)*height-2*y))};
    });
  }
  function pick(u,v,w,h,enabled){
    // Reserve the central 44 CSS pixels for each actuator before expanding
    // the circular caps to their full projected size at oblique angles.
    picker.setFromCamera({x:u*2-1,y:1-v*2},camera);
    const hits=picker.intersectObjects(hardware.controls.filter(c=>enabled(c.id)).map(c=>c.target),false);
    if(finish){
      const core=projected(w,h).find(c=>enabled(c.id)&&Math.abs(c.x-w*u)<=22&&Math.abs(c.y-h*v)<=22);
      if(core)return core.id;
    }
    if(hits.length)return hits[0].object.name;
    // Enlarge undersized hit planes in CSS pixels without changing the model.
    const close=projected(w,h).filter(c=>enabled(c.id)&&Math.abs(c.x-w*u)<=c.w/2&&Math.abs(c.y-h*v)<=c.h/2);
    const dist=c=>Math.hypot(c.x-w*u,c.y-h*v);
    return close.sort((a,b)=>dist(a)-dist(b))[0]?.id;
  }
  function panelUV(u,v){
    picker.setFromCamera({x:u*2-1,y:1-v*2},camera);
    return picker.intersectObject(hardware.face,false)[0]?.uv;
  }
  // Project the pivot without moving the scene. Geometry and hit tests
  // share one shaft length and one rotation function.
  function linkage(width,height){
    const {pivot,head,angle}=hardware.link;
    const point=(dx,t)=>{
      const a=angle(t),r=head.position.y;
      v.set(dx,r*Math.cos(a),r*Math.sin(a)).add(pivot.position)
        .applyMatrix4(pivot.parent.matrixWorld).project(camera);
      return [(1+v.x)*width/2,(1-v.y)*height/2];
    };
    const [x,y]=point(0,0);
    const track=Array.from({length:25},(_,i)=>point(0,i/24)[1]);
    return {x,y,track,unit:point(1,0)[0]-x};
  }
  return {draw,view,pick,projected,panelUV,linkage,pose:hardware.pose,detach:hardware.detach};
}
