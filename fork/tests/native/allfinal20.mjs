export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const ctx={ev,cmd,shot,delay,run,report,assert}
const runTest=async name=>await (await import('./'+name+'.mjs')).default(ctx)
for(let i=0;i<50;i++){if(await ev("document.body.innerText.includes('Подключён')&&document.querySelector('[data-account-rail]')!==null"))break;await delay(1000)}
await runTest('colprobe20')
await ev(`[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label')==='Dismiss'&&e.closest('[data-sonner-toast]'))?.click()`)
await runTest('fixturecol20')
await runTest('msg20')
await runTest('wheels20')
const pos=()=>ev("views20().map(n=>n&&Math.round(n.scrollTop))");const before=await pos()
assert.equal(new Set(before).size,3)
await runTest('previewdup20')
assert.deepEqual(await pos(),before)
await runTest('railtest20')
const metrics=await ev(`(()=>{const q=s=>[...document.querySelectorAll(s)],y=e=>Math.round(e.getBoundingClientRect().bottom);return [y(q('[data-account-rail] button[aria-pressed]').at(-1)),y(q('[data-column-focused=true] [data-slot=composer-surface]').find(e=>e.clientHeight&&getComputedStyle(e).visibility==='visible'))]})()`);console.log(metrics);assert.equal(metrics[0],metrics[1]);console.log('PASS final')
}