export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const fs=await import('node:fs');const path=await import('node:path');const {pathToFileURL}=await import('node:url')
const file=path.join(run,'QA-document.txt');fs.writeFileSync(file,'QA-HERMES-20-OK\nПроверка предпросмотра','utf8')
const fixture={kind:'file',label:'QA-document.txt',path:file,source:file,url:pathToFileURL(file).href,previewKind:'text',transient:true}
await ev(`(async()=>{window.s20=await import(new URL('./assets/session-states-CkiUBP51.js',location.href));window.p20=await import(new URL('./assets/preview-BGw1TQt9.js',location.href));window.qaFile=${JSON.stringify(fixture)}})()`)
const snap=()=>ev(`({layout:Object.keys(localStorage).filter(k=>k.startsWith('hermes20')).map(k=>JSON.parse(localStorage[k]))[0],tabs:s20.f.get().map(t=>t.storedSessionId),screen:[outerWidth,outerHeight],online:document.body.innerText.includes('Подключён'),file:document.body.innerText.includes('QA-HERMES-20-OK'),pending:document.body.innerText.includes('Loading the desktop app')})`)
let state=await snap();console.log(state)
if(state.pending)return
const click=async selector=>{await ev('document.querySelector('+JSON.stringify(selector)+')?.click()');await delay(600)}
if(state.layout.tabs.length===1){await ev(`p20.W(qaFile)`);await delay(1700);console.log('one file', (await snap()).file,await ev('document.body.innerText.slice(-210)'));await ev(`[...document.querySelectorAll('[data-slot=pane-tab]')].find(t=>t.innerText.includes('QA-document'))?.querySelector('button')?.click()`);await delay(400);await click('[data-column-controls] button')}
state=await snap();const id=state.layout.tabs.find(t=>t?.startsWith('session-tile:'))?.slice(13)
await ev(`p20.W(qaFile,${JSON.stringify(id)})`);await delay(1200)
console.log('preview',await ev(`document.querySelector('[data-fork-preview]')?.innerText.slice(0,240)`))
await shot('real-file20');await click('[data-fork-preview] button')
const divider=await ev(`(()=>{const e=document.querySelector('[data-chat-divider]');if(!e)return;const r=e.getBoundingClientRect();return {x:r.x+3,y:r.y+150}})()`)
if(divider){for(const [type,dx] of [['mousePressed',0],['mouseMoved',55],['mouseReleased',55]])await cmd('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,x:divider.x+dx,y:divider.y});await delay(300)}
await ev('window.hermesDesktop.fork20Ponytail(false)');state=await snap();console.log('saved',state.layout,state.screen)
fs.writeFileSync('restore-expected.json',JSON.stringify(state))
}