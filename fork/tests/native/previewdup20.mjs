export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const snap=()=>ev(`[...document.querySelectorAll('[data-chat-column]')].map(c=>[c.dataset.columnFocused,[...c.querySelectorAll('[data-slot=pane-tab]')].map(e=>[e.innerText.slice(0,20),e.ariaSelected,e.getAttribute('data-tree-tab')]),c.querySelectorAll('[data-close-column]').length])`)
const select=async(i,j)=>{const point=await ev(`(()=>{const e=document.querySelector('[data-chat-column="${i}"]').querySelectorAll('[data-slot=pane-tab]')[${j}];const r=e.getBoundingClientRect();return {x:r.x+r.width*.4,y:r.y+15}})()`);for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,...point});await delay(600)}
const cycle=async()=>{await ev("document.querySelector('[data-chat-action=columns]').click()");await delay(800)}
const layout=()=>ev("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('hermes20.columns'))])")
console.log(await ev("typeof p20.W"));const pos=()=>ev("views20().map(n=>n&&Math.round(n.scrollTop))");console.log('before',await pos())
const file=(await import('node:path')).join(run,'QA-document.txt');const fixture={kind:'file',label:'QA-document.txt',source:file,path:file,url:(await import('node:url')).pathToFileURL(file).href,previewKind:'text',transient:true}
for(const i of [0,1,2]){
await select(i,2);await ev("p20.W("+JSON.stringify(fixture)+",testSession20)");await delay(600)
console.log(i,await ev(`[...document.querySelectorAll('[data-chat-column],[data-fork-preview]')].filter(e=>getComputedStyle(e).visibility==='visible').sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x).map(e=>e.dataset.chatColumn??(e.innerText.includes('QA-HERMES')?'P':'?'))`))
await ev("document.querySelector('[data-fork-preview] button')?.click()");await delay(450);console.log('after',await pos())
}
}