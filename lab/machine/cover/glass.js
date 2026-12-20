import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';

// Run once on the complete composite, including the dimly lit tabletop.
// Keep scan lines off the 480 px texture so resizing never beats against it.
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
camera.position.z=1;
const texture=new T.Texture();
texture.generateMipmaps=false;
texture.minFilter=texture.magFilter=T.NearestFilter;
const u={image:{value:texture},gain:{value:new T.Vector3()}};
scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,
  vertexShader:`varying vec2 at;
    void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
    varying vec2 at;
    uniform sampler2D image;
    uniform vec3 gain;
    vec3 light(vec2 d){
      vec3 c=texture2D(image,at+d/vec2(480.,720.)).rgb;
      return c*smoothstep(.24,.8,max(c.g,c.r));
    }
    void main(){
      vec3 c=texture2D(image,at).rgb;
      vec3 glow=vec3(0.);
      for(int i=0;i<4;i++){
        float a=float(i)*1.57079633;
        vec2 r=vec2(cos(a),sin(a));
        glow+=.14*light(r)+.07*light(2.*r)+.04*light(3.*r);
      }
      c+=gain.x*glow*vec3(.7,1.,.9)*(1.-c);
      c+=gain.y*vec3(.45,.76,.61)*(1.-c);
      vec2 e=abs(2.*at-1.);
      float rim=smoothstep(.47,1.2,length(e*e));
      gl_FragColor=vec4(c*(1.-gain.z*rim),1.);
    }`
})));
const overlays=new WeakMap();
function layers(canvas){
  if(!overlays.has(canvas)){
    const spill=document.createElement('canvas'),lines=document.createElement('div');
    spill.width=40;spill.height=60;
    spill.className='spill';lines.className='lines';
    overlays.set(canvas,{spill,lines});
  }
  const pair=overlays.get(canvas);
  if(canvas.parentNode!==pair.spill.parentNode){
    canvas.before(pair.spill);canvas.after(pair.lines);
  }
  return pair;
}
export function resetGlass(canvas){
  const pair=overlays.get(canvas);
  if(pair){pair.lines.remove();pair.spill.remove();}
}
export function optics(gl,ctx,p,amount){
  const {canvas}=ctx;
  if(!amount||p.tube==='t0')return resetGlass(canvas);
  const {lines,spill}=layers(canvas);
  u.gain.value.set(p.bloom,p.glass,p.edge).multiplyScalar(amount/100);
  texture.image=canvas;texture.needsUpdate=true;
  gl.render(scene,camera);
  ctx.drawImage(gl.domElement,0,0);
  const ratio=window.devicePixelRatio||1;
  const pitch=Math.max(2,Math.round(1.5*ratio));
  lines.style.backgroundSize='100% '+pitch/ratio+'px';
  lines.style.opacity=p.scan*amount/100;
  spill.style.opacity=p.spill*amount/100;
  if(p.spill)spill.getContext('2d').drawImage(canvas,0,0,40,60);
}
