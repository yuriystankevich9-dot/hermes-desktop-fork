export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const snap=()=>ev(`[...document.querySelectorAll('[data-chat-column]')].map(c=>[c.dataset.columnFocused,[...c.querySelectorAll('[data-slot=pane-tab]')].map(e=>[e.innerText.slice(0,20),e.ariaSelected,e.getAttribute('data-tree-tab')]),c.querySelectorAll('[data-close-column]').length])`)
const select=async(i,j)=>{const point=await ev(`(()=>{const e=document.querySelector('[data-chat-column="${i}"]').querySelectorAll('[data-slot=pane-tab]')[${j}];const r=e.getBoundingClientRect();return {x:r.x+r.width*.4,y:r.y+15}})()`);for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,...point});await delay(600)}
const cycle=async()=>{await ev("document.querySelector('[data-chat-action=columns]').click()");await delay(800)}
const layout=()=>ev("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('hermes20.columns'))])")
console.log(await ev(`(()=>{const r=document.querySelector('.fork-account-rails');return [r.parentNode.parentNode.outerHTML.slice(0,200),Array.from(r.parentNode.parentNode.children).map(e=>[e.className,e.getBoundingClientRect().bottom]),Object.entries(s20.u.get()).map(([k,v])=>[k,v.messages.length]),s20.f.get().map(t=>[t.runtimeId,t.storedSessionId]),[...document.querySelectorAll('button')].filter(e=>e.innerText==='Нет, спасибо').length]})()`))
await ev(`[...document.querySelectorAll('button')].find(e=>e.innerText==='Нет, спасибо')?.click()`);await delay(900)
if((await layout()).tabs.length===2)await cycle()
for(let i=0;i<3;i++){await select(i,2);console.log((await layout()).tabs.map(t=>t.slice(0,25)))}
console.log(await ev(`[...document.querySelectorAll('[data-chat-column]')].map(e=>[e.dataset.columnFocused,e.querySelector('[aria-selected=true]')?.getAttribute('data-tree-tab'),e.querySelectorAll('[contenteditable=true]').length])`))
}