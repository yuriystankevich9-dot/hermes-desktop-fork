// Auto height of TeamPulse and of the account rails: real components and CSS in full-height columns.
const assert=require('node:assert/strict');
const {join}=require('node:path');
module.exports=async function height(page,run,theme){
 const cap=()=>page.evaluate(()=>document.querySelector('.pulse18').style.getPropertyValue('--pulse-height'));
 const geo=()=>page.evaluate(async()=>{
  for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
  const box=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,h:r.height,cut:e.scrollHeight-e.clientHeight}};
  return {nav:box('.portal-global-nav'),core:box('[data-slot=rail-core]'),pulse:box('.pulse18'),plugins:box('.portal-rail-plugins'),foot:box('.portal-rail-foot'),
   rails:box('.fork-account-rails'),inner:box('.fork-account-scroll'),list:box('[data-slot=agent-section]'),rows:[...document.querySelectorAll('.portal-nav-row')].map(e=>e.offsetHeight)}});
 const size=h=>page.setViewportSize({width:670,height:h}),set=(k,v)=>page.evaluate(([k,v])=>window[k](v),[k,v]),saved=k=>page.evaluate(k=>localStorage.getItem(k),k);
 const near=(a,b,why)=>assert(Math.abs(a-b)<=1,`${why}: ${a} / ${b}`);
 const drag=async(sel,dy)=>{const b=await page.locator(sel).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+dy,{steps:6});await page.mouse.up()};
 const start=async()=>{await page.waitForSelector('[data-group-key]');await page.evaluate(()=>openChat('c1','claude-code-vps'));await page.waitForFunction(()=>document.querySelectorAll('.lim22').length===2)};
 const GRIP='.pulse18-grip',RAIL='[data-rail-grip]',RKEY='fork22.railHeight';

 // heights dragged in older builds must not switch auto height off
 await page.evaluate(()=>{localStorage.setItem('pulse.height.20','94');localStorage.setItem('pulse.height.22','347');localStorage.setItem('fork20.railHeight','60')});
 await size(1600);await page.reload();await start();await set('setChats',1);
 let g=await geo();const rest=g.nav.bottom-g.foot.bottom,row=g.rows[0];
 const check=(g,why)=>{near(g.nav.bottom-g.foot.bottom,rest,why+': limits and graphs moved');assert(g.core.bottom<=g.foot.top+1,why+': menu over limits');assert(g.rows.every(h=>h===row),why+': menu rows squeezed '+g.rows)};
 const whole=(g,why)=>{check(g,why);assert.equal(g.pulse.cut,0,why+': cards are cut');assert.equal(g.core.cut,0,why+': menu scrolls')};
 const full=(g,why)=>{check(g,why);assert(g.pulse.cut>0,why+': nothing to scroll');assert.equal(g.core.cut,0,why+': menu scrolls');near(g.core.bottom-g.pulse.bottom,3,why+': free space left')};
 whole(g,'one card');const one=g.pulse.h;
 await set('setChats',6);g=await geo();whole(g,'six cards');assert(g.pulse.h>300,'still held at the old 230 px');
 await set('setChats',30);g=await geo();full(g,'thirty cards');const tall=g.pulse.h;
 await size(1100);g=await geo();full(g,'lower window');assert(g.pulse.h<tall);const auto=g.pulse.h;
 await set('setLimits',false);g=await geo();full(g,'no limits');assert(g.pulse.h>auto+100);
 await set('setLimits',true);g=await geo();full(g,'limits appeared');near(g.pulse.h,auto,'limits appeared');

 await size(1600);await drag(GRIP,120);near((await geo()).pulse.h,tall-120,'dragged');
 await set('setChats',31);g=await geo();full(g,'new card after a drag');near(g.pulse.h,tall,'new card after a drag');await drag(GRIP,120);near((await geo()).pulse.h,tall-120,'dragged again');
 await page.reload();await start();await set('setChats',30);near((await geo()).pulse.h,tall,'auto after a restart');await set('setChats',5);await drag(GRIP,60);assert((await geo()).pulse.cut>0,'the drag did not lower the block');await set('setChats',6);whole(await geo(),'sixth card after a drag');
 await set('setChats',1);near((await geo()).pulse.h,one,'back to one card');await set('setChats',30);await geo();await drag(GRIP,120);near((await geo()).pulse.h,tall-120,'dragged before a double click');
 await page.locator(GRIP).dblclick();g=await geo();full(g,'double click');near(g.pulse.h,tall,'double click');assert.equal(await cap(),'');
 await drag(GRIP,2);assert.equal(await cap(),'','a click with a slight shift froze TeamPulse');
 await page.locator(GRIP).focus();await page.keyboard.press('ArrowDown');near((await geo()).pulse.h,tall-6,'keyboard');await page.locator(GRIP).dblclick();

 await set('setPlugins',1);g=await geo();check(g,'plugin row');assert(g.pulse.cut>0&&g.core.cut===0);assert(g.plugins.h>=row&&g.plugins.cut<=0,'plugin row is cut');
 await set('setChats',1);g=await geo();whole(g,'plugin row, one card');near(g.pulse.h,one,'plugin row, one card');
 await set('setChats',30);
 for(const n of [3,6])for(const h of [1600,1100,900]){await set('setPlugins',n);await size(h);g=await geo();console.log('plugin rows',n,'window',h,'TeamPulse',Math.round(g.pulse.h),'menu block',Math.round(g.core.h),'hidden',g.core.cut,'plugins cut',g.plugins.cut);check(g,'plugins '+n+' window '+h);assert(g.plugins.bottom<=g.foot.top+1&&g.core.bottom<=g.plugins.top+1,'plugin rows overlap');assert(g.core.h>=90,'menu squeezed out')}
 await set('setPlugins',1);await page.setViewportSize({width:2520,height:2119});await set('setChats',12);g=await geo();whole(g,'real window, twelve cards');console.log('window 2119: twelve cards',Math.round(g.pulse.h),'rails',Math.round(g.rails.h));assert.equal(g.inner.cut,0);
 await set('setChats',30);g=await geo();check(g,'real window, thirty cards');const big=g.pulse.h;assert(big>900,'tall window '+big);
 await drag(GRIP,40);near((await geo()).pulse.h,big-40,'drag above 800 px');await page.locator(GRIP).dblclick();near((await geo()).pulse.h,big,'tall window: double click');
 await set('setPlugins',0);
 for(const h of [900,760,620]){await size(h);g=await geo();console.log('window',h,'TeamPulse',Math.round(g.pulse.h),'menu block',Math.round(g.core.h),'hidden',g.core.cut,'limits and graphs',Math.round(g.foot.h));check(g,'window '+h);assert(g.pulse.h>=94)}
 await size(470);g=await geo();assert(g.nav.cut>0&&g.core.cut<=0,'a very low window must scroll as a whole');assert(g.rows.every(h=>h===row));

 await size(1100);g=await geo();assert.equal(g.inner.cut,0,'accounts are cut');const open=g,group=page.locator('.fork-account-rails [data-group-key]');
 await group.nth(1).click();g=await geo();assert(g.rails.h<open.rails.h-60);near(g.list.h-open.list.h,open.rails.h-g.rails.h,'the chat list gets the space of a folded group');
 await group.nth(1).click();near((await geo()).rails.h,open.rails.h,'unfolded');
 await size(620);g=await geo();assert(g.rails.h<=342&&g.inner.cut>0,'low window: rails scroll inside');await size(1100);
 await drag(RAIL,90);g=await geo();near(g.rails.h,open.rails.h-90,'rails dragged');near(Number(await saved(RKEY)),open.rails.h-90,'rails saved');
 for(let i=0;i<3;i++)await group.nth(i).click();
 g=await geo();assert.equal(g.inner.cut,0);near(g.rails.h,12+g.inner.h,'a hole in folded rails');assert(g.rails.h<open.rails.h-150);
 for(let i=0;i<3;i++)await group.nth(i).click();
 near((await geo()).rails.h,open.rails.h-90,'dragged rails unfolded');
 await page.locator(RAIL).dblclick();near((await geo()).rails.h,open.rails.h,'rails: double click');assert.equal(await saved(RKEY),'0');
 await drag(RAIL,2);assert.equal(await saved(RKEY),'0','a click with a slight shift froze the rails');
 await set('setChats',7);
 for(const m of ['light','dark'])for(const h of [1100,760]){await size(h);await theme(page,m);await geo();await page.screenshot({path:join(run,`height-${m}-${h}.png`)})}
 console.log('PASS: heights',{one,sixteenHundred:tall,elevenHundred:auto,rails:open.rails.h},'cards, window size, limits, plugin row, folded groups, drag, restart, keyboard, double click');
};
