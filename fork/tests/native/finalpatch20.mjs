export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const ctx={ev,cmd,shot,delay,run,report,assert}
const test=async n=>await (await import('./'+n+'.mjs')).default(ctx)
for(let i=0;i<80;i++){if(await ev("document.body.innerText.includes('Подключён')&&!!document.querySelector('[data-account-rail]')"))break;await delay(1000)}
await delay(1800)
await ev(`document.querySelector('button[aria-label="Закрыть уведомление"]')?.click()`)
await test('colprobe20');await test('toggleqa20');await test('realclick20');await test('filesqa20');await test('squeeze20')
console.log('PASS integration')
}