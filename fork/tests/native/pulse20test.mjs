export default async ({ev,cmd,shot,delay,run,report,assert})=>{
console.log(await ev(`s20.f.get().map(t=>[Object.keys(t),t.runtimeId?.slice(0,8)])`))
console.log(await ev(`(async()=>{const sub=window.sub20=await import(new URL('./assets/subagents-klW547gH.js',location.href));return Object.entries(sub).map(([k,v])=>[k,typeof v==='function'?String(v).slice(0,65):'store'])})()`))
console.log(await ev(`[...document.querySelectorAll('[data-pulse-node]')].map(e=>e.dataset.pulseNode.slice(0,16))`))
}