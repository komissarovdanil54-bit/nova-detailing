import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
export const url=process.env.NOVA_URL||'http://127.0.0.1:5173'
export async function start(){
  const temp=resolve('.qa/temp')
  mkdirSync(temp,{recursive:true})
  process.env.TEMP=process.env.TMP=temp
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking']})
  return browser
}
