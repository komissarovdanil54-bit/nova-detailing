import {$,all,money,services} from './ui'
import {book} from './booking'
const classes=['Легковой','Кроссовер','Внедорожник']
const extras=[{name:'Антидождь на стёкла',price:3000},{name:'Очистка дисков',price:4500},{name:'Защита кожи',price:5000}]
export function calculator(){
 const list=[...services,...extras]
 function check(index:number){
   return `<label class="price-row"><input type="checkbox" value="${index}" ${index===0?'checked':''}>${list[index].name}<span></span></label>`
 }
 $('#options').innerHTML=`<fieldset class="class"><legend>Класс автомобиля</legend>
   ${classes.map((s,i)=>`<label><input type="radio" name="class" value="${i}" ${i===0?'checked':''}><span>${s}</span></label>`).join('')}
   </fieldset>
   <fieldset><legend>Услуги</legend>${services.map((_,i)=>check(i)).join('')}</fieldset>
   <fieldset><legend>Дополнительно</legend>${extras.map((_,i)=>check(i+services.length)).join('')}</fieldset>`
 const button=$<HTMLButtonElement>('#book-calc')
 function update(){
   const size=Number($<HTMLInputElement>('.class input:checked').value)
   const rate=[1,1.2,1.4][size]
   let sum=0
   const selected:number[]=[],rows:string[]=[]
   all<HTMLInputElement>('.price-row input').forEach((el,i)=>{
      const cost=Math.round(list[i].price*rate)
      el.nextElementSibling!.textContent=money(cost)
      if(!el.checked)return
      sum+=cost
      if(i<services.length)selected.push(i)
      rows.push(`<li><span>${list[i].name}</span><b>${money(cost)}</b></li>`)
   })
   const label=classes[size]
   $('#breakdown').innerHTML=`<p>${label}</p><ul>${rows.join('')}</ul>`+(selected.length?'':'<p>Выберите хотя бы одну основную услугу.</p>')
   $('#sum').textContent=money(sum)
   button.disabled=!selected.length
   button.onclick=()=>book(selected,`<div class="summary"><b>${label} · ${money(sum)}</b><ul>${rows.join('')}</ul></div>`)
 }
 $('#options').onchange=update
 update()
}
