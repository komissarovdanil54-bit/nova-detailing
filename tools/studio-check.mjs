import {start,url} from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const b=await start()
try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(url+'/tools/render.html')
 await p.waitForFunction(()=>window.studio!=null,null,{timeout:60000})
 const result=await p.evaluate(()=>{
   const {renderer,scene,paints,key,blue}=window.studio
   const frame=mode=>window.capture([4,360,240,.18,mode])
   const counts=()=>({
     ...renderer.info.memory,programs:renderer.info.programs.length,calls:renderer.info.render.calls,
     triangles:renderer.info.render.triangles,nodes:scene.getObjectsByProperty('isMesh',true).length
   })
   const state=()=>({
     environment:scene.environmentIntensity,exposure:renderer.toneMappingExposure,
     key:[key.intensity,...key.position.toArray()],blue:blue.intensity,
     paint:[...paints].map(m=>[m.name,m.roughness,m.metalness,m.clearcoat,m.clearcoatRoughness])
   })
   frame() // Three.js prepares the environment texture on first use
   const first=counts(),original=frame(),baseline=state(),before=counts()
   const changes=[[1,0,0,1],[0,1,0,1],[0,0,1,1],[0,0,0,1,1,1]]
   for(let i=0;i<8;i++)for(const change of changes)frame(change)
   const illuminated=state(),after=counts()
   return {first,same:original===frame(),before,after,baseline,illuminated,restored:state()}
 })
 console.log(JSON.stringify(result))
 assert.deepEqual(result.before,result.after)
 assert.deepEqual(result.baseline,result.restored)
 assert.ok(result.same)
 for(const [name,mode] of [['rail',[0,0,0,1,1]],['coat',[0,0,0,1,0]]]){
   const frames=[]
   for(const pos of [0,.5,1]){
     const args=mode.slice()
     args[name==='rail'?5:2]=pos
     const frame=await p.evaluate(m=>window.capture([5,600,400,.18,m]),args)
     const input=await sharp(Buffer.from(frame.split(',')[1],'base64')).flatten({background:'#141821'}).resize(390).png().toBuffer()
     frames.push({input,top:0,left:pos*780})
   }
   assert.notDeepEqual(frames[0].input,frames[1].input)
   assert.notDeepEqual(frames[1].input,frames[2].input)
   await sharp({create:{width:1170,height:260,channels:3,background:'#141821'}}).composite(frames).png().toFile('.qa/'+name+'-test.png')
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
