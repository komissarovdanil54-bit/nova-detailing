import {start,url} from './browser.mjs'
import sharp from 'sharp'
const b=await start()
try{
 const p=await b.newPage()
 p.on('console',m=>console.log(m.text()))
 p.on('pageerror',e=>console.log(e))
 await p.goto(url+'/tools/render.html')
 await p.waitForFunction(()=>window.capture!==undefined,null,{timeout:60000})
 const shots={
 before:['compare',1920,970,.35,[1,0,0,0]],after:['compare',1920,970,.35],
 dull:[0,1200,800,.5,[1,0,0,0]],gloss:[0,1200,800,.5],dry:[1,1200,800,.45],wet:[1,1200,800,.45,[0,1,0,1]],
 ...Object.fromEntries(['','-side','-rear'].flatMap((suffix,i)=>
   [['bare',0,0,0],['ppf',1,0,0],['light',0,1,0],['strip',0,1,1]].map(([name,film,studio,rail])=>
     [name+suffix,[4+i,1350,900,.18,[0,0,film,0,studio,rail]]]))),
 hero:[null,2100,980,0],side:[[0,.09,5.5,.67],1800,840,.5],back:[[-.85,.22,5.28,.7,-.31],1800,840,-.35],close:[[.97,.46,2.55,.67,1.33,-.23,4],1600,970,.55]}
 for(const [name,args] of Object.entries(shots)){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
 if(process.env.DRAFT){args[1]=750;args[2]=name==='hero'?350:500}
 const png=Buffer.from((await p.evaluate(a=>window.capture(a),args)).split(',')[1],'base64')
 await sharp(png).webp({quality:94}).toFile('.qa/'+name+'.webp')
 await sharp(png).resize(process.env.DRAFT?750:960).flatten({background:'#303b50'}).png().toFile('.qa/'+name+'.png')
 }
}finally{await b.close()}
