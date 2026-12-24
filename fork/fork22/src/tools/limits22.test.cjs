// The real Limits22 component, React Query and stylesheet of the build. Numbers and account names are fixtures.
const assert=require('node:assert/strict');
const {join}=require('node:path');
module.exports=async function limits(page,run,theme){
 // Replies arrive between fake timers, so real time has to pass too.
 const settle=async(ms=0)=>{if(ms)await page.clock.runFor(ms);for(let i=0;i<4;i++){await page.waitForTimeout(8);await page.clock.runFor(20)}};
 const plates=()=>page.locator('.lim22').evaluateAll(all=>all.map(e=>({id:e.dataset.limits,old:!!e.dataset.old,values:[...e.querySelectorAll('.lim22-head b')].map(b=>b.textContent.replace('Осталось ','')),
  tip:e.querySelector('.lim22-row')?.title??'',text:e.innerText})));
 const brief=async()=>(await plates()).map(p=>[p.id,...p.values]);
 const chat=async(id,provider)=>{await page.evaluate(([id,provider])=>openChat(id,provider),[id,provider]);await settle()};
 const CODEX='openai-codex',CLAUDE='claude-code-vps';
 await settle();
 assert.deepEqual(await brief(),[[CODEX,'88%','35%']],'no chat was ever open: Codex comes from the account pool');
 await chat('c1',CLAUDE);
 assert.deepEqual(await brief(),[[CODEX,'88%','35%'],[CLAUDE,'62%','41%']],'Codex above Claude');
 const tops=await page.evaluate(()=>['.lim22[data-limits=openai-codex]','.lim22[data-limits=claude-code-vps]','.vps21-row'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom]}));
 assert(tops[0][1]<=tops[1][0]&&tops[1][1]<=tops[2][0],JSON.stringify(tops));

 // The ring is the TeamPulse one: same picture, same mask, not animated, never in the way of the mouse.
 const ring=(el,pseudo)=>{const s=getComputedStyle(el,pseudo);return [s.backgroundImage,s.maskImage,s.maskComposite,s.padding,s.inset,s.borderRadius,s.position,s.pointerEvents,s.animationName]};
 for(const m of ['light','dark']){
  await theme(page,m);await settle();
  const sample=await page.locator('.pulse18-line').evaluate(ring,'::before');assert.match(sample[0],/linear-gradient/);assert.equal(sample[8],'none');
  for(const plate of await page.locator('.lim22').all())assert.deepEqual(await plate.evaluate(ring,'::before'),sample);
  await page.locator('#shot').screenshot({path:join(run,m+'-limits.png')});
 }
 assert.equal(await page.locator('.lim22-list').evaluate(e=>e.getAnimations({subtree:true}).length),0);

 // A Codex chat: Claude is asked through the last Claude chat, Codex shows the account this chat really uses.
 await page.evaluate(()=>{asked.length=0});await chat('x1',CODEX);
 assert.deepEqual(await brief(),[[CODEX,'77%','33%'],[CLAUDE,'62%','41%']]);
 await page.evaluate(()=>{numbers.claude=[58,40]});await settle(61_000);
 assert.deepEqual((await brief())[1],[CLAUDE,'58%','40%'],'Claude keeps updating behind a Codex chat');
 assert((await page.evaluate(()=>asked)).some(([name,id])=>name==='claude-vps-status.read'&&id==='c1'));
 await chat('g1','xai-oauth');assert.deepEqual((await brief()).map(p=>p[0]),['xai-oauth',CODEX,CLAUDE]);
 await chat('c1',CLAUDE);assert.deepEqual((await brief()).map(p=>p[0]),[CODEX,CLAUDE]);

 // The account chosen in the rail: its limits within one 15 s check, and no other account's numbers under its name.
 assert.match((await plates())[0].tip,/Codex 1/);
 await page.evaluate(()=>{providers[0].preferred='Codex2'});await settle(15_100);
 const second=(await plates())[0];assert.deepEqual(second.values,['7%','96%']);assert.match(second.tip,/^Лимиты Codex · Codex 2 · 5 ч: Осталось 7%\n.*\nСброс: /);
 await page.evaluate(()=>{const a=providers[0].accounts[1];a.state='cooldown';a.resetAt=Math.floor(Date.now()/1000)+7200;asked.length=0});await settle(15_100);
 const spent=(await plates())[0];assert.deepEqual(spent.values,['0%']);assert.match(spent.text,/Сброс: /);
 assert(!(await page.evaluate(()=>asked)).some(([name])=>name==='account-switch.limit_summary'),'an exhausted account is not queried');
 await page.evaluate(()=>{providers[0].accounts[1].state='ready';providers[0].preferred='Codex1'});await settle(15_100);
 assert.deepEqual((await brief())[0],[CODEX,'88%','35%']);

 // Ten minutes at rest: how often the network is asked.
 await page.evaluate(()=>{asked.length=0});for(let i=0;i<40;i++)await settle(15_000);
 const count=await page.evaluate(()=>asked.reduce((n,[name])=>({...n,[name]:(n[name]??0)+1}),{}));console.log('requests in 10 min',JSON.stringify(count));
 assert(count['claude-vps-status.read']<=11&&count['account-switch.limit_summary']<=11&&count['cloud-quota.read']<=11&&count['account-switch.read']<=42);

 // Everything is down: the last numbers stay, dimmed and dated.
 const before=await brief();await page.evaluate(()=>{down=true});await settle(76_000);
 const old=await plates();assert.deepEqual(await brief(),before);assert(old.every(p=>p.old&&/Данные на \d\d:\d\d/.test(p.text)),JSON.stringify(old));
 await page.locator('#shot').screenshot({path:join(run,'stale-limits.png')});
 await page.evaluate(()=>{down=false});await settle(76_000);assert((await plates()).every(p=>!p.old));

 // Widths of the rail, down to the collapsed one: nothing is cut off, and the VPS plates keep the same width.
 for(const [width,closed] of [[240,false],[205,false],[140,false],[103,false],[80,true]]){
  await page.evaluate(([w,closed])=>{const el=document.querySelector('nav');el.style.width=w+'px';el.dataset.collapsed=String(closed);el.style.setProperty('--nav-p',closed?'0':'1')},[width,closed]);await settle();
  const sizes=await page.locator('.lim22').evaluateAll(all=>all.map(e=>({w:e.offsetWidth,h:e.offsetHeight,   out:[...e.querySelectorAll('span,b,.lim22-sub div,.lim22-title')].filter(n=>n.offsetWidth).filter(n=>{const a=n.getBoundingClientRect(),b=e.getBoundingClientRect();return a.left<b.left-.5||a.right>b.right+.5}).map(n=>n.className+':'+n.textContent),vps:document.querySelector('.vps21-row').offsetWidth})));
  console.log('limits at',width,sizes.map(s=>[s.w,s.h].join('x')).join(' '),sizes.some(s=>s.out.length)?JSON.stringify(sizes.map(s=>s.out)):'');
  assert(sizes.every(s=>!s.out.length&&s.w===s.vps),JSON.stringify(sizes));
  await page.locator('.lim22-list').screenshot({path:join(run,'limits-'+width+'.png')});
 }
 await page.evaluate(()=>{const el=document.querySelector('nav');el.style.width='205px';el.dataset.collapsed='false';el.style.setProperty('--nav-p','1')});
 await page.setViewportSize({width:670,height:900});await settle();
 assert.equal(await page.locator('.lim22-sub').evaluateAll(all=>all.filter(e=>e.offsetHeight).length),0,'a low window keeps the bars only');
 assert.match((await plates())[1].tip,/Скорость траты/);

 // Restart with no chat open: Claude is on screen at once, from the saved reading, and refreshes through the known chat.
 await page.reload();await settle(200);
 assert.deepEqual((await brief()).map(p=>p[0]),[CODEX,CLAUDE]);
 console.log('PASS: Codex above Claude, TeamPulse ring, both themes, chat and account changes, outage, widths, low window, restart');
};
