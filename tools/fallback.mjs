import {start,url} from './browser.mjs'
import assert from 'node:assert/strict'
const browser=await start()
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 await p.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,source=gl.shaderSource
    gl.shaderSource=function(shader,code){
      source.call(this,shader,code.includes('vec2 hash22(')?code+'\ninvalidShader;':code)
    }
 })
 await p.goto(url)
 await p.waitForFunction(()=>document.querySelector('#status3d')?.textContent==='Облегчённый режим',null,{timeout:60000})
 for(const selector of ['#showcase img','.lab-visual img']){
   const img=p.locator(selector)
   await img.evaluate(e=>{e.loading='eager';return e.decode()})
   assert.ok(await img.isVisible())
 }
 console.log('shader failure fallback passed')
 const notes=[]
 for(let i=0;i<18;i++){
   await p.keyboard.press('Tab')
   await p.waitForTimeout(100)
   const {y,bottom,h,text,visible}=await p.evaluate(()=>{
      const e=document.activeElement,box=e.getBoundingClientRect()
      return {y:box.y,bottom:box.bottom,h:document.querySelector('header').offsetHeight,
       text:(e.getAttribute('aria-label')||e.innerText).slice(0,35),visible:!!e.closest('header,.skip')}
   })
   if(!visible&&(bottom<h||y>900))notes.push([text,y,bottom])
 }
 console.log('offscreen focus',notes)
 assert.equal(notes.length,0)
}finally{await browser.close()}
