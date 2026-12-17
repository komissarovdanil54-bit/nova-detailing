import {$,all,reduced} from './ui'
const modes=[
  ['Полировка','Под направленным светом видны риски от моек. Сравните матовый участок с отполированным лаком.','До','После','dull','gloss'],
  ['Керамика','На обработанном капоте вода собирается в капли. Добавьте воду и проследите за её движением.','Сухо','Добавить воду','dry','wet'],
  ['Плёнка PPF','Синий оттенок показывает границы прозрачной плёнки. Осмотрите покрытие кузова с трёх ракурсов.','Без плёнки','С плёнкой','bare','ppf'],
  ['Студийный свет','Переключите свет и проследите за отражением полос на лаке. Стрелками выберите ракурс для осмотра.','Боковой','Верхний','light','strip']
]
export const controls={mode:0,option:0,view:0,labView:0,update:(_instant=false,_angleOnly=false)=>{}}
function plate(img:HTMLImageElement,src:string){
  img.dataset.plate=src
  if(!img.parentElement?.classList.contains('live')&&img.getAttribute('src')!==src)img.src=src
}
export function laboratory(){
 const c=controls
 const updatePlate=()=>{
    const img=$<HTMLImageElement>('.lab-visual img')
    const wide=c.mode>=2
    const suffix=wide?['','-side','-rear'][c.labView]:''
    plate(img,'/img/'+modes[c.mode][4+c.option]+suffix+'.webp')
    img.alt=modes[c.mode][0]+' — '+modes[c.mode][2+c.option]+(wide?', '+['спереди','сбоку','сзади'][c.labView]:'')
    $('.lab-angles').hidden=!wide
    $('#lab-count').textContent='0'+(c.labView+1)+' / 03'
 }
 all('[data-angle]').forEach(btn=>btn.onclick=e=>{
    c.labView=(c.labView+Number(btn.dataset.angle)+3)%3
    updatePlate()
    c.update(!e.detail,true)
 })
 const set=(choice:number,instant=false)=>{
    c.option=choice
    all('#adjust button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===choice)))
    updatePlate()
    c.update(instant)
 }
 const choose=(i:number,instant=false)=>{
    c.mode=i
    all('#modes button').forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)))
    $('#mode-id').textContent='Режим 0'+(i+1)+' / 04'
    $('#mode-title').textContent=modes[i][0]
    $('#mode-text').textContent=modes[i][1]
    $('#adjust').innerHTML=modes[i].slice(2,4).map(t=>'<button>'+t+'</button>').join('')
    all('#adjust button').forEach((el,n)=>el.onclick=e=>set(n,!e.detail))
    set(i===1||i===2?1:0,instant)
 }
 $('#modes').innerHTML=modes.map(([name],i)=>`<button><small class="micro">0${i+1}</small>${name}</button>`).join('')
 all('#modes button').forEach((el,i)=>el.onclick=e=>choose(i,!e.detail))
 choose(0)
 all('[data-view]').forEach(el=>el.onclick=e=>{
   c.view=(c.view+Number(el.dataset.view)+3)%3
   $('#showcase').dataset.angleIndex=String(c.view)
   $('#view-count').textContent='0'+(c.view+1)+' / 03'
   const img=$<HTMLImageElement>('#showcase img')
   plate(img,'/img/'+['hero','side','back'][c.view]+'.webp')
   img.alt='Porsche 911 GT3 RS, '+['вид спереди в три четверти','вид сбоку','вид сзади в три четверти'][c.view]
   c.update(!e.detail)
 })
 const slider=$<HTMLInputElement>('#compare')
 const [afterLabel,beforeLabel]=all('.slider span')
 const compare=()=>{
   $('.slider').style.setProperty('--pos',slider.value+'%')
   slider.setAttribute('aria-valuetext',slider.value+'% после полировки')
   const cut=slider.clientWidth*slider.valueAsNumber/100
   const inset=afterLabel.offsetLeft+3
   $('.slider').dataset.edge=cut<afterLabel.offsetWidth+inset?'before':
      slider.clientWidth-cut<beforeLabel.offsetWidth+inset?'after':'split'
 }
 new ResizeObserver(compare).observe(slider)
 // A native range can jump on touch-down before pan-y takes over.
 let initial=slider.value
 slider.onpointerdown=e=>{if(e.isPrimary)initial=slider.value}
 slider.onpointercancel=e=>{
   if(e.isPrimary&&e.pointerType==='touch'){
     slider.value=initial
     compare()
   }
 }
 slider.oninput=compare
 compare()
 if(!window.WebGL2RenderingContext){
   $('#status3d').textContent='Облегчённый режим'
   return
 }
 $('#loading').textContent='Загрузка 3D'
 import('./scene').then(m=>m.connect(c)).catch(()=>{
    $('#status3d').textContent='Облегчённый режим'
 }).finally(()=>$('#loading').textContent='')
 reduced.addEventListener('change',()=>c.update(true))
}
