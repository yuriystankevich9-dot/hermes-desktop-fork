import fs from 'node:fs'
import path from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const run=fs.readFileSync('active20.txt','utf8').trim()
assert.equal(path.dirname(run),'B:\\HermesQA-runs')
const meta=JSON.parse(fs.readFileSync(path.join(run,'driver.json')))
assert.equal(meta.exe,'B:\\Hermes\\1.08.20\\Hermes.exe')
const pages=await (await fetch('http://127.0.0.1:'+meta.port+'/json/list')).json()
const page=pages.find(p=>p.type==='page' && decodeURIComponent(p.url).replaceAll('\\','/').includes('/Hermes/1.08.20/resources/app.asar.unpacked/dist/index.html'))
if(!page){console.log(pages.map(p=>p.url.split('?')[0].slice(0,160)));process.exit(2)}
const ws=new WebSocket(page.webSocketDebuggerUrl)
await new Promise(r=>ws.onopen=r)
let id=0
const waiting=new Map()
ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id)waiting.get(m.id)?.(m)}
const cmd=(method,params={})=>new Promise((resolve,reject)=>{waiting.set(++id,m=>m.error?reject(Error(m.error.message)):resolve(m.result));ws.send(JSON.stringify({id,method,params}))})
async function ev(expression){const x=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text);return x.result.value}
const shot=async n=>fs.writeFileSync(n+'.png',Buffer.from((await cmd('Page.captureScreenshot',{format:'png'})).data,'base64'))
const report=()=>ev(`({text:document.body.innerText.slice(0,680),buttons:[...document.querySelectorAll('button')].map(b=>b.title||b.ariaLabel||b.textContent.trim()).filter(Boolean).slice(0,35),controls:document.querySelectorAll('[data-column-controls]').length,rails:document.querySelectorAll('.fork-account-rails').length,pulse:document.querySelectorAll('.pulse18').length,preload:typeof window.hermesDesktop?.fork20Ponytail})`)
try{if(process.argv[2])await (await import('./'+process.argv[2])).default({ev,cmd,shot,delay,run,report,assert});else console.log(await report())}finally{ws.close()}
