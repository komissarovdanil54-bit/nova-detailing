import {CanvasTexture, RepeatWrapping, type MeshPhysicalMaterial} from 'three'

import {panels} from './inspection'

// A tile of fine arcs mimics the marks left by a wash mitt in directional light.
function swirls(){
  const c=document.createElement('canvas')
  c.width=c.height=1024
  const g=c.getContext('2d')!
  let seed=142
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<3000;i++){
    const x=rand()*1024,y=rand()*1024,r=35+rand()*210,a=rand()*6.28
    g.beginPath();g.arc(x,y,r,a,a+.12+rand()*.65)
    g.lineWidth=.4+rand()*.85
    g.strokeStyle='rgba(255,255,255,'+(.15+rand()*.65)+')'
    g.stroke()
  }
  const tex=new CanvasTexture(c)
  tex.wrapS=tex.wrapT=RepeatWrapping
  return tex
}

export function finish(paints:MeshPhysicalMaterial[],glass:MeshPhysicalMaterial[]){
  const marks={value:swirls()},wear={value:0},wet={value:0},film={value:0},time={value:0}
  const inspection={value:0},rail={value:0}
  for(const m of [...paints,...glass]){
  const isGlass=glass.includes(m)
  m.customProgramCacheKey=()=>isGlass?'glass-studio':'paint-studio'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{marks,wear,wet,film,time,inspection,rail})
    shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      panel=(modelMatrix*vec4(transformed,1.)).xyz;`)
    shader.fragmentShader=`
      varying vec3 panel;
      ${panels}
      uniform sampler2D marks;
      uniform float wear,wet,film,time;
      vec2 hash22(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.xx+p3.yz)*p3.zy);
      }
      float beads(vec2 uv,float size,float speed){
        vec2 st=uv*size;
        st.y-=time*speed*(.5+hash22(vec2(floor(st.x),1.)).x);
        vec2 h=hash22(floor(st));
        vec2 d=(fract(st)-.25-h*.50)/(.07+.18*h.y);
        float radius=length(d);
        return (1.-smoothstep(.76,1.,radius))*(.04+1.6*pow(max(0.,dot(normalize(vec3(d,1.)),vec3(-.34,.42,.84))),48.)+
          .44*smoothstep(.55,.78,radius)*max(0.,-d.y));
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(inspection>.001){
        float luma=dot(outgoingLight,vec3(.26,.57,.17));
        outgoingLight=mix(outgoingLight,vec3(luma),inspection*.67);
        vec3 worldN=inverseTransformDirection(normal,viewMatrix);
        outgoingLight+=reflectedPanels(panel,worldN,${isGlass?'1.':'0.'});
        outgoingLight+=inspection*vec3(.009,.010,.012);
      }
      ${isGlass?'':`
      vec2 uvBody=vec2(panel.z+.58*panel.y,panel.x-.63*panel.y);
      if(wear>.001){
        float scratch=texture2D(marks,uvBody*.91).a;
        outgoingLight+=wear*(.018+scratch*.095)*vec3(.79,.88,1.);
      }
      if(wet>.001){
        float drop=beads(uvBody,21.,3.2)+beads(uvBody.yx*vec2(1.,-1.),39.,.45);
        outgoingLight+=wet*drop*vec3(.62,.85,1.);
      }
      if(film>.001){
        float edge=panel.x-2.52+5.04*film;
        float seal=smoothstep(-.09,.09,edge);
        float rim=1.-smoothstep(.006,.036,abs(edge));
        float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
        vec3 coat=vec3(.008,.062,.18)*(.39+1.5*fresnel);
        outgoingLight+=seal*coat+vec3(.20,.62,1.)*rim;
      }
      `}
      #include <opaque_fragment>`)
  }
  }
  return {
    apply(w:number,d:number,f:number,t:number,intensity=0,position=0){
      wear.value=w;wet.value=d;film.value=f;time.value=t
      inspection.value=intensity;rail.value=position
      for(const m of paints){
        m.roughness=.21+w*.32-d*.09+.025*intensity
        m.metalness=.38-.14*intensity
        m.clearcoatRoughness=.095+w*.32-d*.035+.018*intensity
        m.clearcoat=1-w*.47
      }
    },
    dispose(){marks.value.dispose()}
  }
}
