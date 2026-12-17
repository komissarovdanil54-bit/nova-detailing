import {titanium} from './inspection'
import {finish} from './finish'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {compose,type Shot} from './camera'

// Build a linear HDR panorama from soft boxes, horizon fill and ceiling strips.
function lights(){
  const w=1024,h=w/2, data=new Uint16Array(w*h*4)
  // yaw / elevation / half-width / half-height / radiance
  const boxes=[
    [0,.91,1.21,.045,3.8,4,4.7], [0,1.09,1.06,.018,3,3.4,4],
    [-1.22,.47,.16,.51,.25,1.1,7],[-1.53,.39,.025,.42,3,7,18],
    [1.32,.19,.052,.47,3,3.5,4],[1.55,.18,.018,.5,2,4,8],
    [2.4,.74,.62,.054,5,5.4,6],[-2.65,.58,.67,.085,.1,1.1,9],
    [3.1,.14,.95,.023,.2,2,15],[-.32,.25,.5,.027,1.8,2,2.4],
    [-.4,-.23,.5,.014,.45,.6,1],[1.88,-.41,.7,.04,.32,.4,.55]
  ]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=(x/w-.5)*Math.PI*2,e=(y/h-.5)*Math.PI
    const base=.016+.045*Math.max(0,Math.sin(e))+.34*Math.exp(-((e-.17)**2)*14)
    let r=base,g=base*1.08,b=base*1.26
    for(const [u,v,s,t,R,G,B] of boxes){
      const delta=Math.abs(a-u)
      const l=Math.max(0,Math.min(1,(1.05-Math.max(Math.min(delta,Math.PI*2-delta)/s,Math.abs(e-v)/t))*6))
      r+=R*l;g+=G*l;b+=B*l
    }
    const i=4*(y*w+x)
    data[i]=T.DataUtils.toHalfFloat(r);data[i+1]=T.DataUtils.toHalfFloat(g);data[i+2]=T.DataUtils.toHalfFloat(b);data[i+3]=15360
  }
  const texture=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  texture.mapping=T.EquirectangularReflectionMapping
  texture.needsUpdate=true
  return texture
}

function shadow(){
  const geo=new T.PlaneGeometry(8,5)
  geo.rotateX(-Math.PI/2)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    void main(){
      vec2 q=abs(p-vec2(-.06,0.));
      float dist=length(max(q-vec2(1.56,.45),0.));
      float alpha=1.-smoothstep(.26,1.04,dist);
      float tire=length((q-vec2(1.24,.86))*vec2(.64,1.));
      float contact=1.-smoothstep(.055,.34,tire);
      gl_FragColor=vec4(.001,.002,.005,max(contact,.93*alpha));
    }`})
  return new T.Mesh(geo,mat)
}

export async function makeStudio(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  let shaderFailed=false
  renderer.debug.onShaderError=()=>{shaderFailed=true}
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.89
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,2,.05,60)
  const {scene:car}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/gt3.glb')
    .catch(error=>{renderer.dispose();throw error})
  const box=new T.Box3().setFromObject(car,true)
  const scale=4.57/(box.max.x-box.min.x)
  car.scale.setScalar(scale)
  car.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale)
  car.position.y=-box.min.y*scale
  const env=lights()
  scene.environment=env
  const key=new T.DirectionalLight(0xe5edff,.72)
  key.position.set(4,6,-3)
  const blue=new T.DirectionalLight(0x1e64ff,1.95)
  blue.position.set(-2,2,4)
  const fill=new T.HemisphereLight(0xf3f7ff,0xa4a8af,0)
  scene.add(car,shadow(),key,blue,fill)
  const paints=new Set<T.MeshPhysicalMaterial>(), glass=new Set<T.MeshPhysicalMaterial>()
  car.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const m=o.material as T.MeshPhysicalMaterial,n=m.name
    if(n.includes('Paint_'))paints.add(m)
    if(n.includes('Window_')){
      m.vertexColors=false;m.transparent=true;m.opacity=.58;m.depthWrite=false;m.roughness=.12;m.clearcoatRoughness=.1
      m.metalness=.88;m.envMapIntensity=.36;m.side=T.FrontSide
      if(o.name.includes('Inside')){o.material=m.clone();o.material.side=T.FrontSide;o.material.opacity=.27}
      glass.add(o.material)
    }
    if(n.includes('Wheel1G')){m.roughness=.51;m.metalness=.55;titanium(m)}
    if(n.includes('Carbon1_')){m.metalness=.82;m.roughness=.53}
    if(n.includes('Coloured')){m.roughness=.32;m.clearcoatRoughness=.19;m.metalness=.42}
    if(n.includes('Interior')){m.envMapIntensity=.33;titanium(m)}
    if(n.includes('LightA')){m.roughness=.18;m.clearcoatRoughness=.12}
    if(n==='RED_GLASS'){m.emissive.set(0xb20004);m.roughness=.24}
    if(n.includes('ManufacturerPlate'))o.visible=false
  })
  const finishLayer=finish([...paints],[...glass])
  const surface={
    apply(wear:number,wet:number,film:number,time:number,inspection=0,rail=0){
      finishLayer.apply(wear,wet,film,time,inspection,rail)
      scene.environmentIntensity=1-.61*inspection
      blue.intensity=1.95-1.7*inspection
      fill.intensity=inspection*.68
      key.intensity=.72+.68*inspection
      key.position.set(4-3*inspection*rail,6,-3+inspection*rail*4)
      renderer.toneMappingExposure=.89-.07*inspection
    },
    dispose:finishLayer.dispose
  }
  function render(shot:Shot,width:number,height:number,rotation=0){
    if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
    compose(camera,width/height,shot)
    scene.environmentRotation.y=rotation
    renderer.render(scene,camera)
    return !shaderFailed&&!renderer.getContext().isContextLost()
  }
  function dispose(){
    const textures=new Set<T.Texture>()
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.geometry.dispose()
      for(const t of Object.values(o.material))if(t instanceof T.Texture)textures.add(t)
      o.material.dispose()
    })
    for(const texture of textures){
      texture.dispose()
      if(typeof ImageBitmap!=='undefined'&&texture.image instanceof ImageBitmap)texture.image.close()
    }
    surface.dispose();env.dispose();renderer.dispose()
  }
  return {render,dispose,surface,paints,scene,key,blue,renderer}
}
