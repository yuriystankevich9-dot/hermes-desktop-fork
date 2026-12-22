export default async ({ev,cmd,shot,delay,run,report,assert})=>{
await ev(`(async()=>{window.s20=await import(new URL('./assets/session-states-CkiUBP51.js',location.href));window.p20=await import(new URL('./assets/preview-BGw1TQt9.js',location.href))})()`)
const state=()=>ev(`({ids:s20.f.get().map(t=>t.storedSessionId),active:Object.keys(localStorage).filter(k=>k.startsWith('hermes20')).map(k=>JSON.parse(localStorage[k]).tabs)[0],tabs:[...document.querySelectorAll('[data-slot=pane-tab]')].map(e=>e.ariaSelected)})`)
const before=await state();console.log('before',before)
await ev(`document.querySelector('[data-slot=pane-tab][aria-selected=true] button[aria-label="Закрыть"]')?.click()`);await delay(650);console.log('after close',await state())
for(let type of ['rawKeyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'T',code:'KeyT',modifiers:10,windowsVirtualKeyCode:84})
await delay(1400);const final=await state();console.log('restored',final);assert.deepEqual(final.active,before.active);assert.deepEqual(final.ids,before.ids)
}