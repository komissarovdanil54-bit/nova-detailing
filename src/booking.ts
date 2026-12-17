import {$,all,services,arrow} from './ui'
const dialog=$<HTMLDialogElement>('#booking')
const close='<button type="button" class="close" aria-label="Закрыть форму">×</button>'
function today(){
  const now=new Date()
  return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
const fields=[
 ['who','Имя','text','Например, Анна'],
 ['car','Автомобиль','text','Марка и модель'],
 ['date','Предпочтительная дата','date',''],
 ['contact','Телефон или почта','text','Для примера — mail@example.com']
]
function field([id,label,type,placeholder]:string[]){
 return `<div class="field"><label for="${id}">${label}</label>
  <input id="${id}" type="${type}" ${type==='date'?'min="'+today()+'"':''} maxlength="100" placeholder="${placeholder}" required aria-describedby="${id}-error">
  <small id="${id}-error"></small></div>`
}
export function book(selected:number[]=[],summary=''){
 const names=selected.map(i=>services[i].name).join(', ')
 dialog.innerHTML=close+`<h2 id="book-title">Запись в студию</h2>
  <p class="note">Деморежим. Введите вымышленные данные. Форма ничего не сохраняет и не отправляет.</p>
  <form method="dialog" novalidate autocomplete="off">
    ${field(fields[0])}${field(fields[1])}
    <div class="field wide">${summary?'<span>Услуги и опции</span>':'<label for="service">Услуга</label>'}
    ${summary?`<input id="service" type="hidden" value="${names}">${summary}`:`
    <select id="service" required aria-describedby="service-error">
     <option value="">Выберите услугу</option>${services.map((s,i)=>`<option ${selected.includes(i)?'selected':''}>${s.name}</option>`).join('')}
    </select>`}
    <small id="service-error"></small></div>
    ${field(fields[2])}${field(fields[3])}
    <div class="field wide"><label for="comment">Комментарий (необязательно)</label>
      <textarea id="comment" rows="2" maxlength="500" placeholder="Например, есть скол на капоте"></textarea></div>
    <button class="btn wide">Подтвердить демозапись ${arrow}</button>
  </form>`
 dialog.showModal()
 dialog.scrollTop=0
 $('#booking .close').onclick=()=>dialog.close()
 const form=$<HTMLFormElement>('#booking form')
 form.oninput=e=>{
   const field=e.target
   if(field instanceof HTMLElement&&field.matches('[aria-invalid=true]')){
     field.removeAttribute('aria-invalid')
     $('#'+field.id+'-error').textContent=''
   }
 }
 form.onsubmit=e=>{
   e.preventDefault()
   const value=(id:string)=>$<HTMLInputElement>('#'+id).value.trim()
   const contact=value('contact')
   const messages:Record<string,string>={
    who:/^(?=.*\p{L}.*\p{L})\p{L}[\p{L} ’'-]+$/u.test(value('who'))?'':'Введите имя от двух букв.',
    car:value('car').length>1&&/[\p{L}\d]/u.test(value('car'))?'':'Укажите марку и модель.',
    service:value('service')?'':'Выберите услугу из списка.',
    date:value('date')>=today()&&value('date').length===10?'':'Выберите сегодняшнюю или будущую дату.',
    contact:/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)||(/^\+?[\d\s()–-]+$/.test(contact)&&/^\d{10,15}$/.test(contact.replace(/\D/g,'')))?'':'Укажите почту или телефон из 10–15 цифр.'
   }
   for(const [id,message] of Object.entries(messages)){
     $('#'+id+'-error').textContent=message
     $('#'+id).setAttribute('aria-invalid',String(!!message))
   }
   const first=form.querySelector<HTMLElement>('[aria-invalid=true]')
   if(first){first.focus();return}
   form.reset()
   dialog.innerHTML=`<h2 tabindex="-1" id="book-title">Демозапись готова</h2>
    <p>Проверка пройдена. Данные не отправлены, время не забронировано.</p>
    <button class="btn">Закрыть</button>`
   $('#book-title').focus()
   $('#booking button').onclick=()=>dialog.close()
 }
}
export function booking(){
 const fitKeyboard=()=>{
   if(!dialog.open||!window.visualViewport)return
   dialog.style.setProperty('--available',Math.max(120,window.visualViewport.height-24)+'px')
   const active=document.activeElement
   if(active instanceof HTMLElement&&active.matches('#booking input,#booking textarea'))
     active.scrollIntoView({block:'nearest',behavior:'instant'})
 }
 window.visualViewport?.addEventListener('resize',fitKeyboard)
 dialog.onclose=()=>{dialog.replaceChildren();dialog.style.removeProperty('--available')}
 dialog.onclick=e=>{if(e.target===dialog&&!(e.clientX>=dialog.getBoundingClientRect().left&&e.clientX<=dialog.getBoundingClientRect().right&&e.clientY>=dialog.getBoundingClientRect().top&&e.clientY<=dialog.getBoundingClientRect().bottom))dialog.close()}
 all('[data-book]').forEach(btn=>btn.onclick=()=>book())
 all('[data-service]').forEach(btn=>btn.onclick=()=>book([Number(btn.dataset.service)]))
 addEventListener('pagehide',()=>{if(dialog.open){dialog.close();dialog.replaceChildren()}})
}
