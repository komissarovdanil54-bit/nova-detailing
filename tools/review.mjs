import {start,url} from './browser.mjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const browser=await start()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 await page.addInitScript(()=>Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined}))
 page.on('pageerror',console.error)
 await page.goto(url)
 await page.waitForSelector('#modes button')
 await page.waitForTimeout(1600)
 const grab=async (id,w=900)=>sharp(await page.screenshot()).resize(w).png().toFile('.qa/'+id+'.png')
 const center=async sel=>{
   await page.locator(sel).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
   await page.waitForTimeout(700)
 }
 const cropStyle=await page.addStyleTag({content:'.stage .micro,.angles{visibility:hidden}'})
 const card=await page.screenshot({clip:{x:120,y:88,width:1200,height:552}})
 await cropStyle.evaluate(el=>el.remove())
 await sharp(card).extend({top:39,bottom:39,left:0,right:0,background:"#08090b"}).jpeg({quality:93}).toFile('.qa/share.jpg')
 for(const w of [1440,390]){
   await page.setViewportSize({width:w,height:w===390?844:900})
   await page.waitForTimeout(350)
   for(let i=1;i<=4;i++){
     await center('.steps article:nth-child('+i+')')
     console.log('chapter',w,i,await page.locator('.steps .on h3').textContent())
   }
   for(const [name,sel] of [['grid','.gallery'],['footer','footer'],['lab','.bench']]){
     await center(sel)
     await grab(name+w,Math.min(w,900))
   }
   await page.locator('header [data-book]').click()
   await page.locator('form button').click()
   await grab('errors'+w,Math.min(w,900))
   await page.keyboard.press('Escape')
   await center('.stage')
   await page.locator('[data-view="1"]').click()
   await page.waitForTimeout(400)
   await grab('side'+w,Math.min(w,900))
   const word=await page.locator('.word').boundingBox()
   assert.ok(Math.abs(word.x+word.width/2-w/2)<3)
   await page.locator('[data-view="-1"]').click()
   await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
   if(w===390)await page.locator('#menu').click()
   await page.locator('#nav a[href="#services"]').click()
   await page.waitForTimeout(1150)
   assert.ok(Math.abs((await page.locator('#services').boundingBox()).y-(await page.locator('header').boundingBox()).height)<3)
 }
}finally{await browser.close()}
