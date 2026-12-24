// Offline visual check. Only relative arrival times and the original percentages enter the page.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
module.exports=async function replay(page,run,theme,metrics,file){
 const samples=JSON.parse(readFileSync(file,'utf8'));
 assert(Array.isArray(samples)&&samples.length>1&&samples.length<=65);
 let last=-1;
 for(const row of samples){
  assert.deepEqual(Object.keys(row).sort(),['at','cpu','mem']);
  assert(Number.isSafeInteger(row.at)&&row.at>last&&row.at<=180000);
  assert([row.cpu,row.mem].every(n=>n===null||Number.isFinite(n)&&n>=0&&n<=100));last=row.at;
 }
 assert.equal(samples[0].at,0);
 const tag=page.locator('.vps21-value');
 const labels=row=>[row.cpu,row.mem].map(n=>n===null?'—':n.toFixed(1).replace('.',',')+'%');
 assert.deepEqual(await tag.allTextContents(),labels(samples[0]));
 // The wrapper in the replay fixture substitutes recorded poll arrivals, not the clocked poller of the main tests.
 for(const row of samples.slice(1)){
  await page.evaluate(row=>window.pushSample(row),row);
  await page.waitForFunction(labels=>[...document.querySelectorAll('.vps21-value')].every((e,i)=>e.textContent===labels[i]),labels(row),{polling:10});
 }
 await page.evaluate(()=>document.querySelector('[data-group-key]').click());
 await page.waitForSelector('[data-group-key][aria-expanded=false]');
 for (const m of ['light','dark']){
  await theme(page,m);await page.waitForTimeout(100);
  assert.deepEqual(await tag.allTextContents(),labels(samples.at(-1)));
  const img=page.locator('#shot');await img.screenshot({path:join(run,m+'-vps.png')});
 }
 const cost=await page.evaluate(({source,rows})=>{
  const {paint,INK}=Function(source+';return {paint:paintVps,INK}')();
  const canvases=[...document.querySelectorAll('.vps21-row canvas')];
  const log=rows.map(({at,...r})=>({...r,t:at}));const now=log.at(-1).t;
  const draw=()=>{paint(canvases[0],log,now,'cpu',INK.dark,devicePixelRatio);paint(canvases[1],log,now,'mem',INK.dark,devicePixelRatio)};
  const prev=canvases.map(c=>c.toDataURL());draw();const same=canvases.map((c,i)=>c.toDataURL()===prev[i]);
  const a=performance.now();for(let i=0;i<200;i++)draw();return {same,msPerPair:(performance.now()-a)/200};
 },{source:metrics.slice(metrics.indexOf('const delay'),metrics.indexOf('function pollVps')),rows:samples});
 assert.deepEqual(cost.same,[true,true]);
 console.log('PASS: replay',samples.length,'samples',last,'ms; drawing (JS canvas calls only, no compositing/network)',cost.msPerPair.toFixed(3),'ms/pair');
};
