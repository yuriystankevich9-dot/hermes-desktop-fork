// Offline fixture, real fork stylesheet; no application, profile or gateway.
const {chromium} = require('B:/Hermes-src/hermes-agent/apps/desktop/node_modules/@playwright/test');
const assert = require('node:assert/strict');
const {readFileSync,writeFileSync,mkdtempSync} = require('node:fs');
const {join,resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const assets = resolve(process.argv[2], 'resources/app.asar.unpacked/dist/assets');
const run = mkdtempSync('B:/Hermes/cache/scratch/fork22/agent-rgb-');
const css = pathToFileURL(join(assets,'main-2I9pqjd_.css')).href;
const js = readFileSync(join(assets,'main-D_iDMdca.js'),'utf8');
for(const anchor of ['"aria-label":v_(e.label,e.gateway),"data-slot":`agent-group`','"data-slot":`agent-heading`','className:`portal-agent-outline`','simplifiedAgents.chatCount(o.value)']) assert(js.includes(anchor),anchor);
const card = name => `<div data-slot="agent-group" role="group" aria-label="${name} · This device">
<div data-slot="agent-heading" data-active-agent data-outline-visible draggable="true">
<svg aria-hidden="true" class="portal-agent-outline"><rect pathLength="1" rx="9" ry="9" style="opacity:.6;stroke-dashoffset:0"/></svg>
<button class="portal-agent-chat"><span class="portal-agent-avatar"></span><span class="portal-agent-text"><span class="portal-agent-name">${name}</span><span class="portal-agent-subtitle">130 чатов</span></span></button>
<button class="portal-agent-collapse" aria-expanded="true">⌄</button></div></div>`;
const file = join(run,'card.html');
writeFileSync(file,`<!doctype html><html data-shell="portal" lang="ru"><meta charset="utf-8"><link rel="stylesheet" href="${css}"><style>body{padding:10px}.portal-sidebar{width:294px;height:auto}.portal-agent-avatar{background:#3863d6}</style><body><aside class="portal-sidebar">${card('Hermes')}${card('Hermes QA')}</aside><div class="pulse18"><div data-pulse-node><div class="pulse18-line"></div></div></div></body></html>`);
(async()=>{
 const browser = await chromium.launch({executablePath:'B:/Hermes/tools/chromium-1254/chrome-win64/chrome.exe',headless:true,args:['--disable-gpu','--disable-background-networking','--disable-crash-reporter','--noerrdialogs']});
 try {
  const page = await browser.newPage({viewport:{width:480,height:300},deviceScaleFactor:2,reducedMotion:'reduce'});
  await page.goto(pathToFileURL(file).href);
  assert(await page.evaluate(url=>[...document.styleSheets].some(s=>s.href===url&&!s.disabled),css));
  const headings=page.locator('[data-slot=agent-heading]'), first=headings.first();
  const inspect=el=>{const ring=getComputedStyle(el,'::after'),style=getComputedStyle(el);return {bg:ring.backgroundImage,mask:ring.maskComposite,pad:ring.padding,animation:ring.animationName,events:ring.pointerEvents,outline:style.outlineColor,old:getComputedStyle(el.querySelector('svg')).visibility,radius:ring.borderRadius,card:style.borderRadius,texture:getComputedStyle(el,'::before').backgroundImage.includes('sidebar-agent-crt'),box:[el.offsetWidth,el.offsetHeight]}};
  const palette=await page.locator('.pulse18-line').evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
  assert.match(palette,/linear-gradient/);
  console.log(run);
  for(const mode of ['light','dark']){
   // The app sets these Portal theme seeds at runtime (backend-sync-DPN1rnzU.js).
   await page.evaluate(m=>{
    const el=document.documentElement,dark=m==='dark';
    el.classList.toggle('dark',dark);el.dataset.hermesMode=m;el.style.colorScheme=m;
    el.style.setProperty('--theme-foreground',dark?'#f2f2f2':'#171719');
    el.style.setProperty('--theme-background-seed',dark?'#07071a':'#f2f2f2');
    el.style.setProperty('--theme-sidebar-seed',dark?'#0a0a1a':'#eeeeee');
   },mode);
   for(const open of [true,false]){
    await first.evaluate((el,on)=>{el.parentElement.setAttribute('aria-label',on?'Hermes · This device':'hermes');el.toggleAttribute('data-outline-visible',on);el.toggleAttribute('data-active-agent',on);el.querySelector('rect').style.opacity=on?'.6':'0';el.querySelector('.portal-agent-collapse').setAttribute('aria-expanded',on);el.querySelector('.portal-agent-subtitle').textContent=on?'130 чатов':'131 чат';el.querySelector('.portal-agent-chat').setAttribute('aria-current',on?'page':'false')},open);
    await first.screenshot({path:join(run,`${mode}-${open}.png`),animations:'disabled'});
    const a=await first.evaluate(inspect), b=await headings.last().evaluate(inspect);
    console.log(mode,open,a.box,'ring:',a.bg!=='none','outline:',a.outline,'svg:',a.old);
    assert.equal(a.bg,palette,'Hermes must have the TeamPulse gradient');assert.match(a.mask,/^exclude(, exclude)?$/);assert.equal(a.pad,'1px');assert.equal(a.animation,'none');assert.equal(a.events,'none');assert.equal(a.radius,a.card);assert(a.texture);
    assert.equal(a.outline,'rgba(0, 0, 0, 0)');assert.equal(a.old,'hidden');assert.equal(b.old,'visible');assert.equal(b.bg,'none');assert.deepEqual(a.box,b.box);
   }
  }
  await page.keyboard.press('Tab');assert(await first.evaluate(el=>el.querySelector('.portal-agent-chat').matches(':focus-visible') && getComputedStyle(el).outlineColor!=='rgba(0, 0, 0, 0)'));
  await page.emulateMedia({forcedColors:'active'});assert.equal((await first.evaluate(inspect)).old,'visible');
  console.log('PASS: both themes, open/closed, count change, sibling, focus and high contrast');
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
