import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {$,all} from './ui'

export function animations(){
 gsap.registerPlugin(ScrollTrigger)
 // Global refresh saves and rewrites scrollY, interrupting native anchor scrolling.
 // These unpinned triggers can measure themselves without resetting the page.
 ScrollTrigger.config({autoRefreshEvents:'visibilitychange,DOMContentLoaded,resize',ignoreMobileResize:true})
 const measure=()=>ScrollTrigger.getAll().forEach(trigger=>trigger.refresh())
 const steps=all('.steps article')
 const frames=steps.map(step=>$('.frames').appendChild(step.querySelector('img')!.cloneNode() as HTMLImageElement))
 let current=-1
 function chapter(index:number){
   if(current===index)return
   current=index
   steps.forEach((s,i)=>{
     s.classList.toggle('on',index===i)
     frames[i].classList.toggle('on',index===i)
   })
 }
 chapter(0)
 ScrollTrigger.create({trigger:'.steps',start:'top 55%',end:'bottom 55%',onUpdate:()=>{
   const center=innerHeight*.55
   const i=steps.findIndex(s=>s.getBoundingClientRect().bottom>=center)
   chapter(i===-1?3:i)
 }})
 const mm=gsap.matchMedia()
 mm.add('(prefers-reduced-motion: no-preference)',()=>{
    if(scrollY<100)gsap.timeline({defaults:{ease:'power3.out'}})
      .from('.word',{opacity:0,duration:.85,clearProps:'all'})
      .from('#showcase',{opacity:0,x:32,scale:.97,duration:1.04,clearProps:'all'},.08)
      .from('h1,.actions',{opacity:0,y:14,filter:'blur(3px)',stagger:.07,duration:.54},.18)
    gsap.fromTo('.pair img:last-child',{yPercent:8},{yPercent:0,scrollTrigger:{trigger:'.pair',start:'top bottom',end:'center 56%',scrub:.5},ease:'none'})
 })
 addEventListener('load',measure,{once:true})
 addEventListener('pageshow',e=>{if(e.persisted)measure()})
 document.fonts.ready.then(measure)
}
