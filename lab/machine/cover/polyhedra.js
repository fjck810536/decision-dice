// A separate, unlit scene rendered into the studio's existing WebGL canvas.
// The factory's decal meshes and UVs are baked by art-source/cover/reel.mjs.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import shapes from './polyhedra.json';
import {bitmap} from './lettering.js';

const sequence=['d6','d8','d3','d20','d6','d4','d100','d10'];
const radii={d3:.455,d4:.495,d6:.46,d8:.476,d10:.442,d20:.42,d100:.32};
const patterns=new Map();
const camera=new T.PerspectiveCamera(2*Math.atan(360/1850)*180/Math.PI,2/3,100,3000);
camera.position.z=1850;
const scene=new T.Scene();
const atlas=new T.Texture();
const loaded=bitmap(new URL('./polyhedra.png',import.meta.url)).then(img=>{
  atlas.image=img;atlas.needsUpdate=true;
});
const tone=new T.Vector3();
const vertexShader=`
  varying vec3 N;
  varying vec2 coord;
  void main(){
    N=normalMatrix*normal;
    coord=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const shell=new T.ShaderMaterial({
  uniforms:{tone:{value:tone}},vertexShader,
  fragmentShader:`
    varying vec3 N;
    uniform vec3 tone;
    void main(){
      vec3 n=normalize(N);
      float key=max(0.,dot(n,normalize(vec3(-.44,.81,.4))));
      float shine=pow(max(0.,dot(n,normalize(vec3(-.27,.47,.84)))),16.);
      float l=floor(3.5+13.*key+3.*n.z+4.*shine);
      gl_FragColor=vec4(tone*l*(3.2/255.),1.);
    }`
});
const ink=new T.ShaderMaterial({
  uniforms:{atlas:{value:atlas}},vertexShader,
  transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  fragmentShader:`
    varying vec2 coord;
    uniform sampler2D atlas;
    void main(){
      vec4 m=texture2D(atlas,coord);
      if(m.a<.04)discard;
      float highlight=smoothstep(.45,.95,m.g);
      vec3 tint=vec3(.012,.022,.021)+highlight*vec3(.19,.23,.18);
      tint.r+=max(0.,m.r-m.g)*.26;
      gl_FragColor=vec4(tint,.83*m.a);
    }`
});
const silhouette=new T.MeshBasicMaterial({color:0x16251e});
const edge=new T.LineBasicMaterial({color:0x668e79,transparent:true,opacity:.16});
function model(id){
  if(patterns.has(id))return patterns.get(id).clone();
  const {body,mark,uv}=shapes[id];
  const geometry=a=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(a,3));
  const hull=geometry(body);hull.computeVertexNormals();hull.computeBoundingSphere();
  const layer=geometry(mark).setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(hull,shell);
  mesh.add(new T.LineSegments(new T.EdgesGeometry(hull),edge),new T.Mesh(layer,ink));
  patterns.set(id,mesh);
  return mesh.clone();
}
const slots=new Map();
const v=new T.Vector3(),euler=new T.Euler(),q=new T.Quaternion();
function place(row,column,x,y,space,angle,shadow){
  const index=(column%8+8+row*3)%8;
  const type=sequence[index],seed=index+row*8;
  if(!slots.has(seed)){
    const parts=(type==='d100'?['tens','ones']:[type]).map(model);
    slots.set(seed,parts);scene.add(...parts);
  }
  const dice=slots.get(seed);
  dice.forEach((d,i)=>{
    const n=seed+i*41;
    d.visible=true;d.material=shadow?silhouette:shell;
    for(const child of d.children)child.visible=!shadow;
    const offset=dice.length===1?0:i ? .325 : -.325;
    d.position.set(x-240+offset*space,360-y-offset*space*.23,0);
    d.scale.setScalar(space*radii[type]/d.geometry.boundingSphere.radius);
    d.quaternion.setFromEuler(euler.set(.51+.23*Math.sin(n),.59+n*1.7,.11*Math.cos(n),'ZXY'));
    const axis=v.set(.32*Math.sin(n),1,.31*Math.cos(n)).normalize();
    d.quaternion.premultiply(q.setFromAxisAngle(axis,angle*Math.PI/2));
  });
}

let renderer;
export function useStudio(gl){renderer=gl;}
export {loaded};
export function polyhedra(ctx,space,phases,rotate,color,shadow){
  for(const part of scene.children)part.visible=false;
  tone.fromArray(color);
  phases.forEach((phase,i)=>{
    const dir=i%2?-1:1;
    const advance=phase*72*dir+i%2*72+38;
    const first=Math.floor(-advance/144);
    for(let k=first;k<=first+5;k++){
      const x=advance+144*k;
      if(x>=-80&&x<=560)place(i,k,x,7+(i+.5)*space,space,rotate?dir*phase:0,shadow);
    }
  });
  renderer.render(scene,camera);
  // Key out the black background with screen blending on the overlay.
  ctx.drawImage(renderer.domElement,0,0,480,720);
}
