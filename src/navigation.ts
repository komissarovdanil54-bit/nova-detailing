import {$,all} from './ui'
export function navigation(){
  const menu=$('#menu'),nav=$('#nav'),header=$('header')
  const footer=nav.cloneNode(true) as HTMLElement
  footer.removeAttribute('id')
  footer.setAttribute('aria-label','Разделы в подвале')
  $('.foot-top').append($('.brand').cloneNode(true),footer)
  $('#year').textContent=String(new Date().getFullYear())
  function show(open:boolean){
    header.classList.toggle('open',open)
    menu.setAttribute('aria-expanded',String(open))
    menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')
  }
  menu.onclick=e=>{
    const open=!header.classList.contains('open')
    show(open)
    // Only keyboard activation needs focus moved into the preceding nav.
    if(open&&e.detail===0)$('#nav a').focus({preventScroll:true})
  }
  document.addEventListener('click',e=>{if(!menu.contains(e.target as Node))show(false)})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){show(false);menu.focus()}})
  // WebKit can blur a link with no relatedTarget before dispatching its tap.
  document.addEventListener('focusin',e=>{
    if(header.classList.contains('open')&&!header.contains(e.target as Node))show(false)
  })
  matchMedia('(max-width:900px)').onchange=()=>show(false)
  // Keep the keyboard target visible even if Tab interrupts smooth anchor scrolling.
  document.addEventListener('focusin',event=>{
    const el=event.target
    if(!(el instanceof HTMLElement)||!el.matches(':focus-visible')||el.closest('header,dialog,.skip'))return
    const box=el.getBoundingClientRect()
    if(box.top<header.offsetHeight+6||box.bottom>innerHeight-6)
      el.scrollIntoView({block:'center',behavior:'instant'})
  })
  const links=all<HTMLAnchorElement>('#nav a')
  const sections=all('main section[id]')
  function highlight(){
    const section=sections.filter(el=>el.getBoundingClientRect().top<=innerHeight*.35).pop()
    const end=scrollY+innerHeight>=document.documentElement.scrollHeight-4
    links.forEach(a=>{
      const active=a.hash==='#'+(end?'contacts':section?.id)
      a.classList.toggle('active',active)
      if(active)a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    })
  }
  highlight()
  addEventListener('resize',highlight)
  addEventListener('scroll',highlight,{passive:true})
}
