export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const expected=JSON.parse((await import('node:fs')).readFileSync('restore-expected.json'));const check=async()=>{let state;for(let i=0;i<30;i++){await delay(900);state=await ev(`(async()=>({layout:JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('hermes20'))]||'null'),on:await window.hermesDesktop.fork20Ponytail(),w:outerWidth,ready:document.body.innerText.includes('Подключён'),editor:document.activeElement?.closest('[data-chat-column]')?.dataset.chatColumn,cols:document.querySelectorAll('[data-chat-column]').length}))()`);if(state.ready&&state.cols===2)break}console.log(state);assert.equal(state.ready,true);assert.equal(state.on,true);assert.equal(state.w,expected.screen[0]);assert.deepEqual(state.layout,expected.layout);assert.equal(state.cols,2);assert.equal(state.editor,'0')};await check();await cmd('Page.reload');await delay(3500);await check();await cmd('Input.insertText',{text:'qafocus2033'})
await delay(400)
const typed=await ev(`[...document.querySelectorAll('[data-chat-column]')].filter(e=>e.innerText.includes('qafocus2033')).map(e=>e.dataset.chatColumn)`)
console.log('typed in',typed)
assert.deepEqual(typed,['0'])
await ev("document.execCommand('undo')")
console.log("PASS restart and reload and typing")
}