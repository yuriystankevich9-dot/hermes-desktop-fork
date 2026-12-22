export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const wait=async()=>{for(let i=0;i<60;i++){if(await ev("document.body.innerText.includes('Подключён')&&!!document.querySelector('[data-account-rail]')"))return;await delay(1000)}throw Error("not ready")};await wait()
const cols=()=>ev("document.querySelectorAll('[data-chat-column]').length")
const click=async selector=>{const point=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return;const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);assert.ok(point,selector);for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,...point});await delay(650)}
const state=()=>ev(`({order:[...document.querySelectorAll('[data-chat-column],[data-fork-preview]')].filter(e=>e.clientWidth>0&&getComputedStyle(e).visibility==='visible').sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x).map(e=>e.dataset.chatColumn??'P').join(''),width:outerWidth,panels:document.querySelectorAll('[data-fork-preview]').length,head:document.querySelector('[data-fork-preview]')?.innerText.slice(0,55)})`)
const cycle=()=>click('[data-chat-action=columns]')
for(const i of [0,2,1]){const selector='[data-chat-column="'+i+'"] [data-click-qa]'
await ev(`(()=>{const e=[...document.querySelectorAll('[data-chat-column="${i}"] button')].find(e=>e.innerText==='Открыть предпросмотр'&&e.clientWidth>0);if(!e)return; e.setAttribute('data-click-qa','')})()`)
await click(selector);await delay(600);const s=await state();console.log(i,s);assert.equal(s.order,['0P2','01P','02P'][i]);assert.equal(s.panels,1)
if(i===2)console.log('hit',await ev(""+`(()=>{const e=document.querySelector('[data-fork-preview] button'),r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.ariaLabel})()`));if(i===1)await click('[data-fork-preview] button')
else if(i===2){await click('[data-fork-preview] button');assert.equal((await state()).panels,0)}
}
console.log('PASS attachment buttons')
}