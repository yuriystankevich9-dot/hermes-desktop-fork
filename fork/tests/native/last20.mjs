export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const q=async s=>ev("document.querySelector("+JSON.stringify(s)+")?.click()")
const key='[data-chat-action=columns]'
const state=()=>ev(`({n:document.querySelectorAll('[data-chat-column]').length||1,w:outerWidth,h:outerHeight,close:document.querySelectorAll('[data-close-column]').length})`)
const start=await state();console.log(start)
for(let i=0;i<3;i++){await q(key);await delay(680);console.log(await state())}
assert.deepEqual(await state(),start)
await ev(`document.querySelector('[data-group-key]').focus()`)
for(const key of ['Enter','Enter']){for(const type of ['rawKeyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:13});await delay(180);console.log(await ev("document.querySelector('[data-group-key]').ariaExpanded"))}
}