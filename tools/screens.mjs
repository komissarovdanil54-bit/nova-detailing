import {start,url} from './browser.mjs'
import sharp from 'sharp'
import {mkdirSync} from 'node:fs'
const root='.qa/final'
mkdirSync(root,{recursive:true})
const b=await start()
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
 await p.addInitScript(()=>Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined}))
 p.on('pageerror',console.error)
 await p.goto(url)
 await p.waitForSelector('#modes button')
 await p.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].filter(el=>el.src).map(el=>{el.loading='eager';return el.decode()}))
 })
 const at=s=>p.locator(s)
 const click=s=>at(s).click()
 const save=async(name,w)=>{
   await p.waitForTimeout(200)
   const pic=await p.screenshot()
   await sharp(pic).resize(Math.min(w,1080)).png().toFile(root+'/'+name+'-'+w+'.png')
 }
 // Stitch only visible slices below the sticky navigation at native CSS width.
 async function section(sel,name,w,h){
   const el=at(sel),height=Math.round((await el.boundingBox()).height)
   const top=Math.round(await el.evaluate(e=>e.getBoundingClientRect().top+scrollY))
   const head=Math.ceil((await at('header').boundingBox()).height)
   const parts=[]
   for(let offset=0;offset<height;offset+=h-head){
     const y=top+offset
     await p.evaluate(t=>scrollTo({top:t,behavior:'instant'}),y-head)
     await p.waitForTimeout(140)
     const sy=await p.evaluate(()=>scrollY)
     const input=await p.screenshot({clip:{x:0,y:Math.max(0,y-sy),width:w,height:Math.min(height-offset,h-head)}})
     parts.push({input,top:offset,left:0})
   }
   await sharp({create:{width:w,height,channels:3,background:'#08090b'}}).composite(parts).png().toFile(root+'/'+name+'-'+w+'.png')
 }
 const dimensions=[[320,640],[360,800],[375,812],[390,844],[414,896],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]
 for(const [w,h] of dimensions){
   const survey=process.argv.includes('--survey')
   if(!survey&&process.argv.length>2&&!process.argv.includes(String(w)))continue
   await p.setViewportSize({width:w,height:h})
   await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await p.waitForTimeout(150)
   const stats=await p.evaluate(()=>{
     const height=s=>Math.round(document.querySelector(s).offsetHeight)
     const small=[...document.querySelectorAll('button,nav a,.btn,.under,.price-row,.class label')].filter(e=>e.offsetWidth && (e.offsetWidth<44||e.offsetHeight<44)).map(e=>[e.textContent.trim(),e.offsetWidth,e.offsetHeight])
     return [height('#services'),height('#lab'),document.documentElement.scrollWidth-innerWidth,small]
   })
   console.log(w,JSON.stringify(stats))
   if(survey){
     if(w<=768)await p.screenshot({fullPage:true,path:'.qa/survey-'+w+'.png'})
     continue
   }
   await save('01-hero',w)
   if([320,390,768,1440].includes(w)){
    for(let i=1;i<=3;i++){
      await click('[data-view="1"]')
      await at('#showcase img').evaluate(e=>e.decode())
      if(i!==3)await save('01-view'+i,w)
    }
    await at('#services').evaluate(e=>e.scrollIntoView())
    await save('03-services',w)
    await at('#lab').evaluate(e=>e.scrollIntoView())
    await save('04-lab',w)
    if(w===390||w===1440){
     for(const [sel,name] of [['#studio','02-studio'],['.compare','05-comparison'],['#process','06-process'],['#cost','07-cost'],['#works','08-gallery'],['#contacts','09-contacts'],['footer','10-footer']]){
       if(w>900&&['#process','#cost'].includes(sel)){
         await at(sel).evaluate(e=>e.scrollIntoView())
         await save(name,w)
       }else await section(sel,name,w,h)
     }
     for(let i=1;i<4;i++){
       await at('#modes button').nth(i).click()
       if(i===3)await at('#adjust button').last().click()
       await at('.lab-visual img').evaluate(el=>el.decode())
       await at('#lab').evaluate(e=>e.scrollIntoView())
       await save('04-mode'+(i+1),w)
     }
     await at('#modes button').first().click()
     await click('header [data-book]')
     await save('11-booking',w)
     await p.keyboard.press('Escape')
     if(w===390){await click('#menu');await save('12-menu',w);await p.keyboard.press('Escape')}
    }
   }
 }
}finally{await b.close()}
