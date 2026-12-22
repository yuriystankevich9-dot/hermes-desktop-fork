export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const snap=()=>ev(`[...document.querySelectorAll('[data-chat-column]')].map(c=>[c.dataset.columnFocused,[...c.querySelectorAll('[data-slot=pane-tab]')].map(e=>[e.innerText.slice(0,20),e.ariaSelected,e.getAttribute('data-tree-tab')]),c.querySelectorAll('[data-close-column]').length])`)
const select=async(i,j)=>{const point=await ev(`(()=>{const e=document.querySelector('[data-chat-column="${i}"]').querySelectorAll('[data-slot=pane-tab]')[${j}];const r=e.getBoundingClientRect();return {x:r.x+r.width*.4,y:r.y+15}})()`);for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,...point});await delay(600)}
const cycle=async()=>{await ev("document.querySelector('[data-chat-action=columns]').click()");await delay(800)}
const layout=()=>ev("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('hermes20.columns'))])")
for(let i=0;i<3;i++)await select(i,2)
const url=(await import('node:url')).pathToFileURL((await import('node:path')).join(run,'QA-document.txt')).href
await ev(`(()=>{const a=s20.u.get(),id=s20.f.get()[1].storedSessionId;window.testSession20=id;s20.u.set({...a,[id]:{...a[id],model:'openai/gpt-6.3-astra',messages:[{id:'m20-test',role:'assistant',parts:[{type:'text',text:'[QA document](${url})'}],timestamp:Date.now()}]}})})()`);await delay(1800)
console.log(await ev(`[...document.querySelectorAll('[data-chat-column]')].map(e=>e.innerText.slice(0,200))`),await ev("document.querySelector('.pulse18')?.innerText.slice(0,200)"))
}