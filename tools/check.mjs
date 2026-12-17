import {start,url} from './browser.mjs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('.qa/final',{recursive:true})
async function swipe(p,x1,y1,x2,y2){
 const session=await p.context().newCDPSession(p)
 const send=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 await send('touchStart',x1,y1)
 for(let i=1;i<=5;i++){
   await send('touchMove',x1+(x2-x1)*i/5,y1+(y2-y1)*i/5)
   await p.waitForTimeout(35)
 }
 await send('touchEnd')
 await session.detach()
}
const b=await start()
const errors=[]
async function verify(width,height,webgl=false){
 const p=await b.newPage({viewport:{width,height},reducedMotion:webgl?'no-preference':'reduce',hasTouch:width<900})
 p.setDefaultTimeout(webgl?60000:10000)
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 const requests=[]
 p.on('request',r=>{if(r.method()!=='GET'||r.url().includes('example.com'))errors.push(r.url());requests.push(r.url())})
 if(process.argv.includes('dist')){
   const {resolve,sep}=await import('node:path')
   await p.route(url+'/**',async route=>{
     const path=new URL(route.request().url()).pathname
     const file=resolve('dist',path==='/'?'index.html':path.slice(1))
     assert.ok(file.startsWith(resolve('dist')+sep))
     await route.fulfill({path:file})
   })
 }
 if(webgl)await p.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,loc=gl.getUniformLocation,set=gl.uniformMatrix4fv
    const keys=new WeakMap()
    gl.getUniformLocation=function(program,key){
      const location=loc.call(this,program,key)
      if(location)keys.set(location,key)
      return location
    }
    gl.uniformMatrix4fv=function(location,transpose,data,...args){
      if(keys.get(location)==='viewMatrix')window.lastView=Array.from(data)
      return set.call(this,location,transpose,data,...args)
    }
 })
 if(!webgl)await p.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args)}
 })
 const at=s=>p.locator(s)
 const click=async s=>at(s).click()
 const jump=async s=>{await at(s).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'center'}));await p.waitForTimeout(100)}
 const snap=async name=>sharp(await p.screenshot()).resize(Math.min(width,1000)).png().toFile('.qa/'+name+'.png')
 await p.goto(url,{timeout:60000})
 await p.evaluate(()=>document.fonts.ready)
 await at('#modes button').first().waitFor()
 if(webgl){
  await p.waitForSelector('#showcase.live',{timeout:45000})
  await p.waitForTimeout(4800)
  const camera=()=>p.evaluate(()=>window.lastView)
  async function fixed(selector){
    const view=await camera()
    assert.equal(view.length,16)
    const {x,y,width:w,height:h}=await at(selector).boundingBox()
    const mid=y+h*.5,left=x+w*.33,right=x+w*.62
    const offset=await p.evaluate(()=>scrollY)
    await p.mouse.move(left,mid)
    await p.mouse.down();await p.mouse.move(right,mid,{steps:4});await p.mouse.up()
    if(width<900){
      await swipe(p,left,mid,right,mid)
      await swipe(p,right,mid,right,mid-84)
    }else await p.mouse.wheel(0,94)
    await p.waitForTimeout(500)
    assert.ok(await p.evaluate(()=>scrollY)>offset,'natural scroll '+selector)
    assert.deepEqual(view,await camera(),'fixed camera '+selector)
    await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),offset)
  }
  await snap('live'+width)
  await fixed('#showcase')
  await click('[data-view="1"]')
  await p.waitForTimeout(1100)
  await jump('.lab-visual')
  await p.waitForSelector('.lab-visual.live',{timeout:20000})
  const frames=[]
  for(let i=0;i<4;i++){
    await at('#modes button').nth(i).click()
    for(let n=0;n<2;n++){
      await at('#adjust button').nth(n).click()
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
      await p.waitForTimeout(i===3?2400:1500)
      const png=await at('.lab-visual').screenshot({timeout:60000})
      frames.push(png.length)
      await sharp(png).resize(420).png().toFile('.qa/live-lab-'+width+'-'+i+n+'.png')
    }
    assert.notEqual(frames.at(-1),frames.at(-2))
  }
  await fixed('.lab-visual')
  for(let i=0;i<2;i++){
    const prev=await camera()
    await click('[data-angle="1"]')
    await p.waitForTimeout(1800)
    assert.notDeepEqual(prev,await camera())
    await at('.lab-visual').screenshot({path:'.qa/final/04-webgl-'+(i?'rear':'side')+'-'+width+'.png'})
  }
  await jump('.stage')
  await p.waitForSelector('#showcase.live')
  assert.equal(await at('canvas').count(),1)
  assert.equal(requests.filter(r=>r.endsWith('gt3.glb')).length,1)
  console.log('WEBGL',width,frames)
 }else{
  await snap('hero'+width)
  const over=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('h1,h2,h3,button,.actions,.buttons,p,.intro,.bar,.heading,.wrap:not(.hero .wrap),.control,.calc,.price-row')).filter(e=>e.clientWidth&&e.scrollWidth-e.clientWidth>3).map(e=>[e.className,e.textContent.slice(0,22),e.scrollWidth-e.clientWidth])])
  console.log('width',width,'overflow',JSON.stringify(over))
  assert.deepEqual(over,[0])
  assert.deepEqual(await p.evaluate(()=>Array.from(document.links).filter(a=>a.hash?!document.querySelector(a.hash):!a.href.startsWith('https://')).map(a=>a.href)),[])
  for(const name of ['view','angle']){
    if(name==='angle')await at('#modes button').nth(2).click()
    for(const [dir,count] of [[1,2],[1,3],[1,1],[-1,3],[1,1]]){
      const arrow=at('[data-'+name+'="'+dir+'"]')
      if(width<900)await arrow.tap()
      else await arrow.click()
      assert.equal(await at(name==='view'?'#view-count':'#lab-count').textContent(),'0'+count+' / 03')
    }
  }
  if([390,1440,768].includes(width)){
    await p.evaluate(async()=>{for(const img of document.images){img.loading='eager'};await Promise.all([...document.images].filter(img=>img.src).map(img=>img.decode()))})
    await sharp(await p.screenshot({fullPage:true})).resize(width===390?270:470).png().toFile('.qa/page'+width+'.png')
  }
  if(width<901){
    await click('#menu');await p.keyboard.press('Escape')
    assert.equal(await at('#menu').getAttribute('aria-expanded'),'false')
    await click('#menu')
  }
  await click('#nav a[href="#lab"]')
  await p.waitForURL(/#lab$/)
  assert.equal(await at('#menu').getAttribute('aria-expanded'),'false')
  for(let i=0;i<4;i++){
    await at('#modes button').nth(i).click()
    for(let n=0;n<2;n++){
      await at('#adjust button').nth(n).click()
      await at('.lab-visual img').evaluate(img=>img.decode())
      if(i>=2)for(let a=1;a<=3;a++){
        await click('[data-angle="1"]')
        const src=await at('.lab-visual img').evaluate(async img=>{await img.decode();return img.src})
        assert.ok(src.endsWith(['-side.webp','-rear.webp',['bare','ppf','light','strip'][(i-2)*2+n]+'.webp'][a-1]))
      }
    }
  }
  await jump('#compare')
  await at('#compare').focus()
  await p.keyboard.press('ArrowRight')
  assert.equal(await at('#compare').inputValue(),'51')
  const box=await at('#compare').boundingBox()
  await p.mouse.move(box.x+box.width*.51,box.y+55)
  await p.mouse.down();await p.mouse.move(box.x+box.width*.74,box.y+55);await p.mouse.up()
  assert.ok(+await at('#compare').inputValue()>70)
  if(width<900){
    const y=box.y+box.height*.52
    for(const [from,to] of [[.74,.07],[.07,.93]]){
      await swipe(p,box.x+box.width*from,y,box.x+box.width*to,y)
      assert.ok(Math.abs(+await at('#compare').inputValue()-to*100)<10,'touch comparison')
    }
  }
  for(const pos of [0,25,50,75,100]){
    if(pos===0||pos===100)await p.keyboard.press(pos?'End':'Home')
    else await at('#compare').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},pos)
    const result=await at('.slider').evaluate(async e=>{
       const [dirty,clean]=e.querySelectorAll('img')
       await Promise.all([dirty.decode(),clean.decode()])
       return [dirty.getAttribute('src'),clean.getAttribute('src'),getComputedStyle(clean).clipPath,
         ...Array.from(e.querySelectorAll('span'),s=>getComputedStyle(s).visibility)]
    })
    assert.deepEqual(result,['/img/before.webp','/img/after.webp','inset(0px '+(100-pos)+'% 0px 0px)',pos?'visible':'hidden',pos===100?'hidden':'visible'])
    if(width===390)await at('.slider').screenshot({path:'.qa/final/05-position-'+pos+'-390.png'})
  }
  await jump('#options')
  await at('.price-row input').first().uncheck()
  assert.ok(await at('#book-calc').isDisabled())
  for(const option of await at('.price-row input').all())await option.check()
  await click('.class label:nth-of-type(3) input')
  assert.equal((await at('#sum').innerText()).replace(/\D/g,''),'186900')
  for(const i of [1,2,3,4,5,6])await at('.price-row input').nth(i).uncheck()
  await click('.class label:nth-of-type(2) input')
  await at('.price-row input').nth(1).check()
  await at('.price-row input').nth(4).check()
  const sum=await at('#sum').innerText()
  assert.equal(sum.replace(/\D/g,''),'54000')
  await click('#book-calc')
  assert.ok((await at('.summary').textContent()).includes('Кроссовер'))
  assert.equal(await at('.summary li').count(),3)
  await click('#booking form button')
  assert.equal(await at('[aria-invalid=true]').count(),4)
  await at('#who').fill('Тест')
  await at('#car').fill('Porsche 911')
  await at('#date').fill('2031-12-01')
  await at('#contact').fill('test@example.com')
  if(width<900){
    await p.setViewportSize({width,height:360})
    await p.waitForTimeout(250)
    const field=await at('#contact').boundingBox()
    assert.ok(field.y>0&&field.y+field.height<=360)
    assert.ok(await at('#booking').evaluate(e=>e.scrollWidth<=e.clientWidth))
    assert.equal(await at('[aria-invalid=true]').count(),0)
    if(width===390)await p.screenshot({path:'.qa/final/11-short-viewport-390.png'})
    await p.setViewportSize({width,height})
  }
  await at('#comment').fill('Демо')
  await click('#booking form button')
  assert.ok((await at('#book-title').innerText()).toLowerCase().includes('готова'))
  await click('#booking button')
  {
    for(const a of await at('#nav a,header .brand').all()){
      if(width<901&&await a.evaluate(e=>!!e.closest('nav')))await click('#menu')
      await a.click()
      assert.equal(new URL(p.url()).hash,await a.getAttribute('href'))
    }
    for(let i=0;i<4;i++){
      const t=at('.toggle').nth(i)
      if(await t.getAttribute('aria-expanded')==='false')await t.click()
      await click('[data-service="'+i+'"]')
      assert.equal(await at('#service').evaluate(e=>e.selectedIndex),i+1)
      await p.keyboard.press('Escape')
    }
    for(const button of await at('[data-book]').all()){
       await button.click();await at('#booking').waitFor()
       await p.keyboard.press('Escape')
    }
    for(const a of await at('footer a[href^="#"],.buttons a,.heading a').all()){
      await a.click()
      assert.equal(new URL(p.url()).hash,await a.getAttribute('href'))
    }
    await click('[data-view="1"]');await click('[data-view="-1"]')
    await at('.gallery button').first().click()
    await p.keyboard.press('ArrowLeft')
    assert.ok((await at('#viewer span').textContent()).includes('06 /'))
    await click('#viewer div button:last-child')
    await click('#viewer div button:first-child')
    await p.keyboard.press('Escape')
    assert.ok(!(await at('#viewer').isVisible()))
    for(let i=0;i<6;i++){
      await at('.gallery button').nth(i).click()
      await at('#viewer img').evaluate(img=>img.decode())
      assert.equal(await at('#viewer span').textContent(),'0'+(i+1)+' / 06')
      await click('#viewer .close')
    }
    if(width<900){
       await at('.gallery button').nth(1).tap()
       await swipe(p,width*.8,height/2,width*.2,height/2)
       assert.match(await at('#viewer span').textContent(),/03 \//)
       await click('#viewer .close')
    }
  }
  console.log('PASS',width)
 }
 await p.close()
}
try{
 if(process.argv.includes('live')){
  await verify(1440,900,true)
  await verify(390,844,true)
 }else{
  for(const [w,h] of [[320,640],[360,800],[375,812],[390,844],[414,896],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]){
   try{await verify(w,h)}catch(e){console.error(w,e.stack);process.exitCode=1;break}
  }
 }
}finally{console.log('Errors',errors);await b.close()}
assert.equal(errors.length,0)
