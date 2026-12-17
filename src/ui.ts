export const $=<E extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<E>(selector)!
export const all=<E extends HTMLElement=HTMLElement>(selector:string)=>Array.from(document.querySelectorAll<E>(selector))
export const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>'
export const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export const money=(n:number)=>n.toLocaleString('ru-RU')+' ₽'
export const services=[
 {name:'Полировка кузова',price:18000,img:'polish',alt:'Машинная полировка чёрного лака',desc:'Убираем мелкие следы моек и возвращаем лаку глубину. Интенсивность полировки подбираем по состоянию кузова.'},
 {name:'Керамическое покрытие',price:24000,img:'water',alt:'Капли воды на капоте',desc:'Наносим состав на подготовленный лак. Вода собирается в капли, а дорожную грязь легче смыть.'},
 {name:'Химчистка салона',price:14000,img:'interior',alt:'Чистка передней панели мягкой кистью',desc:'Очищаем обивку, ковры и швы сидений. Подбираем отдельные средства для кожи, текстиля и пластика.'},
 {name:'Защитная плёнка PPF',price:65000,img:'film',alt:'Оклейка антикрыла прозрачной плёнкой',desc:'Прозрачная полиуретановая плёнка защищает лак от мелких камней. Цена указана за передний бампер, капот и зеркала.'}
]
export function offers(){
  $('.offer-image').innerHTML=services.map(s=>`<img loading="lazy" src="/img/${s.img}.webp" alt="${s.alt}">`).join('')
  $('#service-list').innerHTML=services.map((s,i)=>`<article>
    <h3><button class="toggle" aria-controls="offer-${i}"><small class="micro">0${i+1}</small>${s.name}<span aria-hidden="true"></span></button></h3>
    <div id="offer-${i}" class="details"><p>${s.desc}</p><div><strong>${money(s.price)}</strong>
    <button data-service="${i}" class="under">Записаться ${arrow}</button></div></div></article>`).join('')
  const open=(index:number)=>all('.toggle').forEach((el,i)=>{
    const active=index===i
    el.setAttribute('aria-expanded',String(active))

    $('#offer-'+i).hidden=!active
    const photo=all('.offer-image img')[i]
    if(index>=0){
      photo.classList.toggle('on',active)
      photo.setAttribute('aria-hidden',String(!active))
    }
  })
  all('.toggle').forEach((el,i)=>el.onclick=()=>open(el.getAttribute('aria-expanded')==='true'?-1:i))
  open(0)
}
