import type {controls} from './lab'
import {makeStudio} from './studio'
import {galleryShots,labShots,wideShots} from './shots'
import type {Shot} from './camera'
import {$,reduced} from './ui'

export async function connect(c:typeof controls){
  const hero=$('#showcase'),lab=$('.lab-visual')
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  if(!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}))throw Error('WebGL2 unavailable')
  const studio=await makeStudio(canvas)
  const visible=new Set<Element>()
  let target:HTMLElement|undefined,frame=0,last=0,started=0,instant=false,disposed=false
  let values:number[]=[]
  let slow=false, missed=0
  let transition=0,fromFilm=0,fromRail=0,previousMode=-1
  const ease=(v:number)=>v*v*(3-2*v)
  function queue(snap=false){
    instant ||= snap
    if(!frame&&!disposed&&target&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function draw(now:number){
    frame=0
    if(!target||document.hidden||disposed)return
    // Sample only consecutive frames. User pauses between interactions are not GPU stalls.
    if(last && !instant && now-last>105 && now-last<1500 && ++missed>=3)slow=true
    const motion=!reduced.matches&&!slow, inLab=target===lab
    const {view,mode,option}=c
    const elapsed=motion?(now-started)/1000:10
    const shot=inLab?(mode>=2?wideShots[c.labView]:labShots[mode]):galleryShots[view]
    const light=inLab?[.5,.45,.18,.18][mode]:[0,.5,-.35][view]
    const inspection=Number(inLab&&mode===3)
    const wear=Number(inLab&&mode===0&&!option),wet=Number(inLab&&mode===1&&option),film=Number(inLab&&mode===2&&option)
    const goal=[...shot.slice(0,4),shot[4]??0,shot[5]??0,shot[6]??7,light,wear,wet,film,inspection,inspection*option]
    const fraction=instant||!motion||!values.length?1:1-Math.exp(-Math.min((last?now-last:16)/125,.35))
    let pending=false
    values=goal.map((v,i)=>{
      // Travel at a controlled speed in world space, starting at the last displayed position.
      const sweep = (i===10&&mode===2)||(i===12&&inspection)
      if(sweep && transition && motion && !instant){
        const t=Math.min(1,Math.max(0,(now-transition)/(i===10?1050:1850)))
        if(t<1)pending=true
        const start=i===10?fromFilm:fromRail
        return start+(v!-start)*ease(t)
      }
      const next=fraction===1?v!:values[i]+(v!-values[i])*fraction
      if(Math.abs(next-v!)<.0004)return v!
      pending=true
      return next
    })
    last=now;instant=false
    studio.surface.apply(values[8],values[9],values[10],motion?Math.min(elapsed,4.2):1,values[11],values[12])
    const ratio=Math.min(devicePixelRatio,innerWidth<800?1.6:1.35,(slow?960:1620)/target.clientWidth)
    const w=Math.round(target.clientWidth*ratio),h=Math.round(target.clientHeight*ratio)
    if(!studio.render(values.slice(0,7) as Shot,w,h,values[7])){
      dispose()
      $('#status3d').textContent='Облегчённый режим'
      return
    }
    target.classList.add('live')
    if(pending||motion&&elapsed<4.2&&wet)queue()
    else last=0
  }
  const io=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target)
    const next=visible.has(lab)?lab:visible.has(hero)?hero:undefined
    if(next===target)return
    target?.classList.remove('live')
    transition=0;last=0;previousMode=-1
    target=next
    if(!next)return
    started=performance.now()
    next.append(canvas)
    queue(true)
  })
  const resize=new ResizeObserver(()=>queue())
  for(const el of [hero,lab]){io.observe(el);resize.observe(el)}
  c.update=(snap=false,angleOnly=false)=>{
    if(target===lab&&!angleOnly){
      started=performance.now()
      transition=snap?0:started
      fromFilm=values[10]??0
      fromRail=previousMode===3?(values[12]??0):1-c.option
      previousMode=c.mode
    }
    queue(snap)
  }
  const resume=()=>queue(true)
  document.addEventListener('visibilitychange',resume)
  function dispose(){
    if(disposed)return
    disposed=true;cancelAnimationFrame(frame);io.disconnect();resize.disconnect()
    document.removeEventListener('visibilitychange',resume)
    target?.classList.remove('live')
    canvas.remove()
    studio.dispose()
  }
  canvas.addEventListener('webglcontextlost',()=>{dispose();$('#status3d').textContent='Облегчённый режим'})
  addEventListener('pagehide',e=>{if(!e.persisted)dispose()})
  if(import.meta.hot)import.meta.hot.dispose(dispose)
}
