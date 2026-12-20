import * as T from 'https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js';
import {p} from './tune.js';

// Two different circuits. The unpowered shell receives reflected light
// and keeps its real albedo, but never samples the LCD or an emission map.
function shell(shot){
  const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
  white.needsUpdate=true;
  const u={
    pigment:{value:new T.Color()},albedo:{value:white},kind:{value:0},
    level:{value:1},wash:{value:0},power:{value:0},point:{value:new T.Vector2()},
    zones:{value:new T.Vector2()},centres:{value:new T.Vector3()},
    reach:{value:0},eye:{value:0}
  };
  const mat=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      varying vec3 n,world;
      varying vec2 sampleAt;
      void main(){
        n=normalMatrix*normal;
        world=(modelMatrix*vec4(position,1.)).xyz;
        sampleAt=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n,world;
      varying vec2 sampleAt;
      uniform sampler2D albedo;
      uniform vec3 pigment;
      uniform float level,wash,power,kind,reach,eye;
      uniform vec2 point,zones;
      uniform vec3 centres;
      void main(){
        if(kind<0.)discard;
        vec4 texel=texture2D(albedo,sampleAt);
        if(texel.a<.4)discard;
        vec3 color=kind>0.5 ? vec3(.025,.038,.032) : pigment*texel.rgb;
        vec3 N=normalize(n);
        // Bench coordinates stay fixed when the operator leans in.
        vec3 pos=world+vec3(eye,0.,0.);
        float across=mod(pos.x+9.,18.)-9.;
        float cone=length(vec2((across+2.3-.26*pos.z)*1.18,(pos.z-.8)*.58));
        float spill=1.-smoothstep(2.2,10.,cone);
        float stripe=1.-smoothstep(3.,6.,abs(across+.32*pos.z+1.6));
        vec3 ray=normalize(vec3(-.68,.8,.41));
        float diffuse=max(0.,dot(N,ray));
        float shine=pow(max(dot(N,normalize(ray+vec3(0.,0.,1.))),0.),15.);
        float rim=max(dot(N,normalize(vec3(.64,.74,-.31))),0.);
        float local=1.-smoothstep(.0,reach,distance(gl_FragCoord.xy,point));
        float fill=power*local*local;
        if(zones.x+zones.y>0.){
          vec2 d=vec2(distance(gl_FragCoord.xy,centres.xz),distance(gl_FragCoord.xy,centres.yz));
          vec2 pools=1.-smoothstep(vec2(0.),vec2(reach),d);
          fill=dot(zones,pools*pools);
        }
        vec3 tungsten=vec3(1.,.87,.67);
        vec3 mint=vec3(.58,.94,.79);
        vec3 light=vec3(.036,.043,.044)+mint*(.055+.23*wash)*rim;
        light+=tungsten*(.055+.67*wash*spill*(.4+.60*stripe))*diffuse;
        light+=vec3(.98,1.,.8)*fill*(.26+.71*diffuse);
        vec3 rgb=color*light+vec3(.15,.19,.16)*shine*(.18+wash*spill+fill);
        if(pos.y<.08)rgb*=.39*(1.-smoothstep(9.5,14.,abs(pos.z)));
        if(pos.y<0.)rgb*=max(0.,1.+pos.y*.16);
        gl_FragColor=vec4(rgb*level,1.);
        #include <colorspace_fragment>
      }`
  });
  mat.onBeforeRender=(renderer,scene,camera,geometry,object)=>{
    const m=object.material;
    u.eye.value=shot.offset;
    u.albedo.value=m.map||white;
    if(m.color)u.pigment.value.copy(m.color);else u.pigment.value.setHex(0xffffff);
    u.kind.value=m.transparent&&m.opacity<.22?-1:Number(!!m.isMeshBasicMaterial);
    mat.uniformsNeedUpdate=true;
  };
  return mat;
}

export function circuits(rig,shot){
  const casing=shell(shot);
  const pools=[-9,9].map(x=>{
    const light=new T.PointLight(0xffdf96,0,16,1.8);
    light.position.set(x-2.6,10,1);
    return light;
  });
  const point=new T.Vector2();
  return (profile,studio)=>{
    const {far,labels,focus,pointer}=shot;
    const mode=far&&!p.silhouette?p.lamp:'off';
    const beam=p.spot?p.beam/100:0;
    const fixed=p.aim==='zones';
    const y=720-(shot.top+shot.y-32)/2;
    const radius=Math.max(34,1.32*p.width);
    point.copy(pointer);
    // The label and the housing address the same lamp, including keyboard
    // focus. Moving inside the machine still steers the centre of the light.
    if(focus>=0){
      const x=labels[focus];
      if(point.x<0||Math.abs(point.y-y)>radius*.72)point.set(x,y);
    }
    for(const [i,lamp] of pools.entries()){
      if(mode!=='live'){
        if(lamp.parent)rig.scene.remove(lamp);
        continue;
      }
      if(!lamp.parent)rig.scene.add(lamp);
      const falloff=fixed?shot.levels[i]:Math.max(0,1-Math.hypot(point.x-labels[i],point.y-y)/radius);
      lamp.intensity=(p.shade*.01)*(55+beam*falloff*130);
    }
    if(mode==='off')return false;
    if(mode==='live'){
      rig.scene.overrideMaterial=null;
      studio(profile);
      rig.hemi.intensity*=p.shade/100;
      rig.sun.intensity*=p.shade/100;
      rig.lamp.intensity*=.14;
      rig.bounce.intensity=0;
    }else{
      rig.scene.overrideMaterial=casing;
      const u=casing.uniforms;
      u.level.value=p.shade/100;
      u.wash.value=mode==='desk'?1:0;
      u.power.value=fixed?0:beam;
      u.zones.value.fromArray(shot.levels).multiplyScalar(fixed?beam:0);
      u.centres.value.set(...labels,y+radius*.13);
      u.point.value.copy(point);
      u.reach.value=radius;
      profile.dither=false;
    }
    return true;
  };
}
