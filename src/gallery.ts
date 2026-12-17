import {$,all,arrow} from './ui'
const photos=[
 ['back','Задняя оптика и антикрыло GT3 RS, 3D-визуализация'],
 ['garage','Классический Porsche в гараже'],
 ['close','Передняя оптика и капот GT3 RS, 3D-визуализация'],
 ['street','Porsche 911 на городской улице'],
 ['black','Porsche под лампами паркинга'],
 ['side','Профиль GT3 RS, 3D-визуализация']
]
export function gallery(){
 const viewer=$<HTMLDialogElement>('#viewer')
 $('.gallery').innerHTML=photos.map(([id,text])=>`<button aria-label="Увеличить — ${text}"><img loading="lazy" src="/img/${id}.webp" alt="${text}">${arrow}</button>`).join('')
 viewer.innerHTML=`<button class="close" aria-label="Закрыть просмотр">×</button>
    <img alt=""><div><button aria-label="Предыдущий кадр">←</button><span class="micro" aria-live="polite"></span><button aria-label="Следующий кадр">→</button></div>`
 let index=0
 function show(i:number){
    index=(i+photos.length)%photos.length
    const [id,text]=photos[index],img=$<HTMLImageElement>('#viewer img')
    img.src='/img/'+id+'.webp'
    img.alt=text
    $('#viewer span').textContent='0'+(index+1)+' / 0'+photos.length
 }
 all('.gallery button').forEach((el,i)=>el.onclick=()=>{show(i);viewer.showModal()})
 $('#viewer .close').onclick=()=>viewer.close()
 all('#viewer div button').forEach((el,i)=>el.onclick=()=>show(index+(i?1:-1)))
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
 viewer.onkeydown=e=>{
   if(e.key==='ArrowRight')show(index+1)
   if(e.key==='ArrowLeft')show(index-1)
 }
 let x=0,y=0
 viewer.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
 viewer.ontouchend=e=>{
   const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y
   if(Math.abs(dx)>Math.max(Math.abs(dy)*1.3,48))show(index-Math.sign(dx))
 }
}
