export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const wait=async()=>{for(let i=0;i<60;i++){if(await ev("document.body.innerText.includes('Подключён')&&!!document.querySelector('[data-account-rail]')"))return;await delay(1000)}throw Error("not ready")};await wait()
const cols=()=>ev("document.querySelectorAll('[data-chat-column]').length")
const click=async selector=>{const point=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return;const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);assert.ok(point,selector);for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,...point});await delay(650)}
const state=()=>ev(`({order:[...document.querySelectorAll('[data-chat-column],[data-fork-preview]')].filter(e=>e.clientWidth>0&&getComputedStyle(e).visibility==='visible').sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x).map(e=>e.dataset.chatColumn??'P').join(''),width:outerWidth,panels:document.querySelectorAll('[data-fork-preview]').length,head:document.querySelector('[data-fork-preview]')?.innerText.slice(0,55)})`)
const cycle=()=>click('[data-chat-action=columns]')
for(const n of [3,2]){
for(let j=0;j<3&&await cols()!==n;j++)await cycle()
const base=await state();console.log('start',base)
for(let i=0;i<n;i++){
const selector='[data-chat-column="'+i+'"] [data-slot=portal-side-panel-toggle]'
await click(selector);const after=await state();console.log(n,i,after)
assert.equal(after.order,({2:['0P1','01P'],3:['0P2','01P','02P']})[n][i]);assert.equal(after.panels,1)
if(n===3)assert.equal(after.width,base.width)
await click(selector);const closed=await state();assert.equal(closed.order,base.order);assert.equal(closed.width,base.width)
}}
await cycle();console.log('PASS visible button x5')
}