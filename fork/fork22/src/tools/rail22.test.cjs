// Offline Chromium. Real packaged React, React Query, account plugin, group handler, limits, metric component and CSS. Never starts Electron.
// node rail22.test.cjs <build> accounts|metrics|limits|height|all, or: replay <samples.json>
const {chromium}=require('B:/Hermes-src/hermes-agent/apps/desktop/node_modules/@playwright/test');
const assert=require('node:assert/strict');
const {readFileSync,mkdtempSync}=require('node:fs');
const {resolve,join}=require('node:path');
const assets=resolve(process.argv[2],'resources/app.asar.unpacked/dist/assets');
const mode=process.argv[3] || 'accounts';
const run=mkdtempSync('B:/Hermes/cache/scratch/fork22/rail-test-');
const read=p=>readFileSync(p,'utf8');
const js=read(join(assets,'main-D_iDMdca.js'));
const plugin=read('B:/Hermes/desktop-plugins/account-switch/plugin.js');
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0 && j>i,a);return s.slice(i,j)}
const END='return makeVpsMetrics(Q,Z,Js,q,K,pE)})();';
const metrics=cut(js,'const VpsMetrics21=(()=>{',END)+END;
const limits=cut(js,'const Limits22=(()=>{','const VpsMetrics21=(()=>{');
// The app's own QueryClient lives in the profile chunk, next to code that needs the whole app.
const chunk=read(join(assets,'profile-Df2zKhpe.js'));
const query=chunk.match(/import\{[^}]*\}from"\.\/vendor-react-CZySvrur\.js";/)[0]+cut(chunk,'var Ge=class extends ve{','function Je(')+'export {qe as QueryClient};';
const replay=mode==='replay';
const component=replay?metrics.replace(cut(metrics,'function pollVps','function makeVpsMetrics'),`function pollVps(request,emit){
 window.pushSample=r=>{window.arrival=r.at;window.calls.push(r.at);emit(r)};
 window.pushSample(${JSON.stringify(JSON.parse(read(process.argv[4]))[0])});return ()=>{delete window.pushSample}
}\n`).replace('const t = performance.now()','const t = window.arrival'):metrics;
const groups=cut(js,'()=>{let e=t.current;function n(){for(let t of e.querySelectorAll(`[data-account-rail]',',[]),(0,Z.jsxs)(`div`,{ref:t,className:`fork-account-rails`');
assert(js.includes('children:[(0,Z.jsx)(Limits22,{}),(0,Z.jsx)(VpsMetrics21,{}),r,ce,ue]'));
for(const key of ['pulse18-free','pulse18-line','pulse18-card','pulse18-dot','pulse18-copy'])assert(js.includes(key));
const fixture=`<!doctype html><html data-shell="portal" lang="ru"><meta charset="utf-8"><link rel="stylesheet" href="/main.css"><style>
body{padding:10px}#shot{display:flex;align-items:flex-start;width:max-content;background:var(--theme-sidebar-seed);color:var(--ui-text-primary);padding:8px;gap:14px}
#shot nav{width:205px;--nav-p:1;height:auto;display:flex;flex-direction:column;align-items:stretch}#shot .portal-sidebar{width:268px;height:auto;min-width:0}
</style><body><main id="shot"><nav class="portal-rail portal-global-nav shrink-0" data-slot="global-nav" data-collapsed="false">
<div data-slot="rail-core" class="portal-rail-group shrink-0"><div class="pulse18"><div class="pulse18-free" data-pulse-node="one"><div class="pulse18-line"><button class="pulse18-card"><span style="background:#339167" class="pulse18-dot">O</span><span class="pulse18-copy"><strong>Пример чата</strong><small>Opus 5.5</small><small>Готово</small></span></button></div></div></div></div>
<div class="portal-rail-group portal-rail-foot"><div id="limits" style="display:contents"></div><div id="tele" style="display:contents"></div></div></nav>
<aside class="portal-sidebar"><div class="fork-account-rails"><div class="fork-account-scroll" id="rail"></div></div></aside></main><script type="module" src="/test.js"></script>`;
const test=`import {H,W,t as dom,y as gg,R as QueryClientProvider} from './vendor-react-CZySvrur.js';
import {QueryClient} from './query.js';
const Q=W(), Z=H(), ReactDOM=dom(), {useEffect,useRef,useState}=Q, {jsx,jsxs}=Z;
const cell=v=>{const subs=new Set();return {get:()=>v,set:n=>{v=n;for(const f of [...subs])f()},watch:f=>(subs.add(f),()=>subs.delete(f))}};
const q=s=>s?.watch?Q.useSyncExternalStore(s.watch,s.get):s, paper=cell('light'), pE=()=>({renderedMode:q(paper)}), Od=cell(null), ag=(s,pick)=>pick(q(s));
window.setPaper=paper.set;
const K=()=>({locale:window.lang||'ru'}), useValue=q,usePluginI18n=()=>k=>k==='states.ready'?'':k;
const ContextMenu=({children})=>children[0],ContextMenuTrigger=({children})=>children,ContextMenuContent=()=>null, ContextMenuItem=()=>null;
const providers=[['Codex',3],['Grok',6],['Test',2],['Single',1]].map(([label,count],i)=>({id:i?label:'openai-codex',label,strategy:'fill_first',preferred:i===2?null:label+'1',accounts:Array.from({length:count},(_,n)=>({id:label+(n+1),label:label+' '+(n+1),state:n===2?'unavailable':'ready'}))}));
window.hermesDesktop={};window.calls=[];window.choices=[];window.bad=[];window.active=true;document.hasFocus=()=>active;
window.next={cpu:2.1,mem:43.3};
const hours=h=>Date.now()+h*3600e3, win=(kind,remaining,h,seconds)=>({kind,remaining,resetAt:seconds?Math.floor(hours(h)/1000):new Date(hours(h)).toISOString()});
window.asked=[];window.down=false;window.providers=providers;window.claudeChats=['c1'];
window.numbers={claude:[62,41],Codex1:[88,35],Codex2:[7,96],chat:[77,33]};
window.openChat=(id,provider)=>{Od.set(id?{provider,model:'m'}:null);host.state.focusedSessionId.set(id)};
const pair=(key,seconds)=>[win('session',numbers[key][0],2.4,seconds),win('weekly',numbers[key][1],70,seconds)];
function limitsRpc(name,params,timeout){
 asked.push([name.slice(7),params.session_id??params.account??null]);
 if(down)throw Error('down');
 const keys=Object.keys(params).sort().join();
 if(name==='plugin.account-switch.limit_summary'){
  if(keys!=='account,provider'||params.provider!=='openai-codex'||timeout!==10000)throw Error('bad call');
  return {windows:providers[0].accounts.find(a=>a.id===params.account).state==='ready'?pair(params.account,true):[]};
 }
 if(keys!=='profile,session_id'||params.profile!=='default'||!params.session_id)bad.push(name+keys);
 if(name==='plugin.claude-vps-status.read')return claudeChats.includes(params.session_id)?{provider:'claude-code-vps',model:'m',windows:pair('claude')}:null;
 return params.session_id==='x1'?{provider:'openai-codex',windows:pair('chat')}:params.session_id==='g1'?{provider:'xai-oauth',windows:[win('weekly',54,50)]}:null;
}
const host={state:{connectionId:'local',gatewayProfile:'default',profile:'default',gateway:'open',focusedSessionId:cell(null),focusedSessionOwner:cell({connectionId:'local',profile:'default'})},getGateway:()=>host,request:async(name,params,timeout)=>{
 if(name==='plugin.claude-vps-status.telemetry' && !Object.keys(params).length && timeout===15000){calls.push(performance.now());return window.next?{at:Date.now(),...window.next}:null}
 if(name==='plugin.account-switch.read'){if(timeout){asked.push(['account-switch.read',null]);if(down)throw Error('down')}return structuredClone({providers})}
 if(['plugin.claude-vps-status.read','plugin.cloud-quota.read','plugin.account-switch.limit_summary'].includes(name))return limitsRpc(name,params,timeout);
 if(name==='plugin.account-switch.choose'){choices.push(params);providers.find(p=>p.id===params.provider).preferred=params.account;return structuredClone({providers})}
 bad.push(name);throw Error(name);
}},Js=host;
${cut(plugin,"const id = 'account-switch'",'export default')}
${limits}
${component}
const t={current:document.querySelector('.fork-account-rails')};(${groups})();
ReactDOM.createRoot(document.querySelector('#rail')).render(jsx(Accounts,{}));
const client=new QueryClient({defaultOptions:{queries:{refetchOnWindowFocus:false,staleTime:6e4}}});
ReactDOM.createRoot(document.querySelector('#limits')).render(jsx(QueryClientProvider,{client,children:jsx(Limits22,{})}));
ReactDOM.createRoot(document.querySelector('#tele')).render(jsx(VpsMetrics21,{}));`;
// Full-height columns for the height checks: real TeamPulse, rails, limits and graphs around menu rows.
assert(js.includes('let le=x.length>0?`shrink-0`:`min-h-0 flex-1 overflow-y-auto`'));
const tallFixture=`<!doctype html><html data-shell="portal" lang="ru"><meta charset="utf-8"><link rel="stylesheet" href="/main.css"><style>
html,body{height:100%;margin:0;overflow:hidden}#app{display:flex;height:100vh;background:var(--theme-sidebar-seed);color:var(--ui-text-primary)}
#app nav{width:205px;--nav-p:1;--nav-label-opacity:1;height:100%}#app .portal-sidebar{width:268px;flex:none}#app main{flex:1;display:flex;flex-direction:column;justify-content:flex-end;padding:0 10px 24px}
</style><body><div id="app"></div><script type="module" src="/test.js"></script>`;
const tallTest=test.slice(0,test.indexOf("const t={current:document.querySelector('.fork-account-rails')}"))+`
const $={c:n=>{const r=useRef(null);return r.current??=Array(n).fill(Symbol.for('react.memo_cache_sentinel'))}};
const qce=cell([]),qd=cell({}),cd=cell([]),fT=cell({}),Mr=cell([]),Eh=cell({}),Jw=cell([]),wr=cell(null),Li=cell(null),Si=cell({mode:'remote',connectionId:'local'}),B_=cell('default'),Yi=cell('open');qd.listen=qd.watch;
const dg=()=>()=>{},VC=()=>{},bTe=l=>l.map(x=>({...x,children:[]})),tw=()=>{};
${cut(js,'var Z0t=`pulse.height.22`','var o2t=new URL(`catalog-wing-retro')}
${cut(js,'function I2t({children:e})','function _5(e,t)')}
const plugins=cell(0),limitsOn=cell(true);window.setPlugins=plugins.set;window.setLimits=limitsOn.set;
window.setChats=n=>{const ids=Array.from({length:n},(_,i)=>'s'+i);Mr.set(ids.map((id,i)=>({id,title:'Чат '+(i+1),model:'claude-opus-5-5'})));qce.set(ids)};
const Row=({label})=>jsxs('button',{type:'button',className:'portal-nav-row',children:[jsx('span',{className:'portal-nav-row-icon'}),jsx('span',{className:'portal-nav-row-label',children:label})]});
const App=()=>{const extra=q(plugins),limits=q(limitsOn);return jsxs(Q.Fragment,{children:[
 jsxs('nav',{className:'portal-rail portal-global-nav shrink-0','data-slot':'global-nav','data-collapsed':'false',children:[
  jsx('div',{className:'portal-nav-header',children:'Hermes Agent'}),
  jsxs('div',{className:'portal-rail-group '+(extra?'shrink-0':'min-h-0 flex-1 overflow-y-auto'),'data-slot':'rail-core',children:[...['Чаты','Библиотека','Расписание','Входящие'].map(l=>jsx(Row,{label:l},l)),jsx(f5,{},'pulse')]}),
  extra>0&&jsx('div',{className:'portal-rail-divider'}),extra>0&&jsx('div',{className:'portal-rail-group portal-rail-plugins scroll-fade-y',children:Array.from({length:extra},(_,i)=>jsx(Row,{label:'Плагин '+(i+1)},i))}),
  jsxs('div',{className:'portal-rail-group portal-rail-foot',children:[limits&&jsx(Limits22,{}),jsx(VpsMetrics21,{}),jsx(Row,{label:'Профиль'}),jsx(Row,{label:'Настройки'})]})]}),
 jsxs('div',{className:'flex h-full flex-col portal-sidebar','data-slot':'sidebar',children:[
  jsxs('div',{className:'flex min-h-0 flex-1 flex-col gap-2 portal-sidebar-content',children:[jsx('div',{style:{height:120,flex:'none'}}),jsx('div',{className:'portal-sidebar-sections',children:jsx('div',{'data-slot':'agent-section',style:{overflow:'auto'},children:Array.from({length:60},(_,i)=>jsx('div',{style:{height:30},children:'Чат '+(i+1)},i))})})]}),
  jsx(I2t,{children:jsx(Accounts,{})})]}),
 jsx('main',{children:jsx('div',{'data-slot':'composer-surface',style:{height:90,border:'1px solid #888'}})})]})};
const client=new QueryClient({defaultOptions:{queries:{refetchOnWindowFocus:false,staleTime:6e4}}});
ReactDOM.createRoot(document.querySelector('#app')).render(jsx(QueryClientProvider,{client,children:jsx(App,{})}));`;
async function theme(page,m){await page.evaluate(m=>{const el=document.documentElement,d=m==='dark';el.classList.toggle('dark',d);el.dataset.hermesMode=m;el.style.colorScheme=m;setPaper(m);
 for(const [k,v] of Object.entries({'--theme-foreground':d?'#f2f2f2':'#171719','--theme-background-seed':d?'#07071a':'#f2f2f2','--theme-sidebar-seed':d?'#0a0a1a':'#eee'}))el.style.setProperty(k,v)},m)}
async function accounts(page){
 const group=page.locator('[data-account-rail]>[role=group]'),header=group.first().locator('[data-group-key]'),btn=group.first().locator('button');
 const style=el=>{const s=getComputedStyle(el),r=getComputedStyle(el,'::after'),b=el.getBoundingClientRect();return {ring:r.backgroundImage,anim:s.animationName,fill:s.backgroundImage,idle:s.boxShadow,events:r.pointerEvents,rad:s.borderRadius,x:b.x,right:b.right,h:b.height}};
 const palette=await page.locator('.pulse18-line').evaluate(e=>getComputedStyle(e,'::before').backgroundImage);
 assert.match(palette,/linear-gradient/);assert.equal(await group.count(),3);
 for(const m of ['light','dark']){
  await theme(page,m);await page.locator('#shot').screenshot({path:join(run,m+'-open.png')});
  const h=await header.evaluate(style),a=await btn.first().evaluate(style),b=await btn.nth(1).evaluate(style);console.log(m,'open header/account',h.h,a.h,'indent',a.x-h.x,'wrong active animation?',a.anim);
  assert.equal(h.ring,'none');assert.notEqual(h.idle,'none','expanded group needs a neutral frame');assert.equal(a.ring,palette);assert.equal(a.anim,'none');assert.equal(a.fill,'none');assert.equal(a.events,'none');assert.equal(b.ring,'none');assert.notEqual(b.idle,'none');assert.equal(h.rad,'8px');assert.equal(a.rad,h.rad);
  assert(a.x-h.x>=12 && Math.abs(a.right-h.right)<1);assert.equal(a.h,b.h);
  await header.click();assert.equal(await header.getAttribute('aria-expanded'),'false');assert(!await btn.first().isVisible());assert.equal((await header.evaluate(style)).ring,palette);
  await page.locator('#shot').screenshot({path:join(run,m+'-closed.png')});
  assert.equal(await page.evaluate(()=>localStorage.getItem('fork20.accountGroup.Codex')),'closed');
  await header.focus();await page.keyboard.press('Enter');assert(await btn.first().isVisible());
  const many=group.nth(1);const six=await many.locator('button').evaluateAll(nodes=>nodes.map(b=>b.getBoundingClientRect().x));assert.equal(six.length,6);assert(six[1]>six[0]);
  await many.locator('[data-group-key]').press('Space');assert(!await many.locator('button').first().isVisible());await many.locator('[data-group-key]').press('Space');
  assert((await group.nth(2).locator('button').evaluateAll(nodes=>nodes.every(e=>getComputedStyle(e,'::after').backgroundImage==='none'))));
 }
 await btn.nth(1).click();await page.waitForFunction(()=>document.querySelector('[aria-label=Codex] button:nth-child(2)').getAttribute('aria-pressed')==='true');assert.equal((await btn.nth(1).evaluate(style)).ring,palette);assert.equal((await btn.first().evaluate(style)).ring,'none');
 assert(await btn.nth(2).isDisabled());await btn.nth(2).click({force:true});await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>choices.length),1);
 await btn.first().dblclick();assert.equal(await group.first().locator('input').count(),1);await page.keyboard.press('Escape');
 await header.click();await page.reload();await page.waitForSelector('[data-group-key][aria-expanded=false]');assert(!await btn.first().isVisible());
 console.log('PASS: plugin hierarchy / keep selection, rename, disabled state, keyboard and persisted collapse');
}
(async()=>{
 console.log(run);
 const browser=await chromium.launch({executablePath:'B:/Hermes/tools/chromium-1254/chrome-win64/chrome.exe',headless:true,args:['--disable-gpu','--disable-background-networking','--disable-crash-reporter','--noerrdialogs']});
 try{
 const errors=[];
 const open=async(clock,tall)=>{
 const page=await (await browser.newContext({viewport:{width:670,height:1100},deviceScaleFactor:Number(process.env.RAIL_DPR||1)})).newPage();
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,190))});
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!=='http://rail.localhost')return route.abort();const p=u.pathname;
  if(p==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:tall?tallFixture:fixture});if(p==='/test.js')return route.fulfill({contentType:'text/javascript; charset=utf-8',body:tall?tallTest:test});if(p==='/query.js')return route.fulfill({contentType:'text/javascript; charset=utf-8',body:query});
  if(p==='/main.css')return route.fulfill({contentType:'text/css',path:join(assets,'main-2I9pqjd_.css')});
  if(/^\/(vendor-react-CZySvrur\.js|rolldown-runtime-C_s2cVnS\.js|[\w-]+\.woff2)$/.test(p))return route.fulfill({contentType:p.endsWith('js')?'text/javascript':'font/woff2',path:join(assets,p.slice(1))});
  return route.abort()});
 page.setDefaultTimeout(4500);
 if(clock){await page.clock.install({time:new Date('2026-01-01T10:00:00Z')});await page.clock.pauseAt(new Date('2026-01-01T10:01:00Z'))}
 await page.goto('http://rail.localhost/');if(clock){await page.waitForTimeout(80);await page.clock.runFor(80)}
 await page.waitForSelector('[data-group-key]');await page.waitForFunction(()=>calls.length>0&&[...document.querySelectorAll('.vps21-value')].some(e=>e.textContent!=='—'));
 return page};
 const all=mode==='all',clean=async page=>{assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>bad),[])};
 if(all||mode==='limits'){const page=await open(true);await require('./limits22.test.cjs')(page,run,theme);await clean(page)}
 if(all||mode==='height'){const page=await open(false,true);await require('./height22.test.cjs')(page,run,theme);await clean(page)}
 const wantGraph=all||mode==='metrics';
 if(!all&&!wantGraph&&!replay&&mode!=='accounts')return;
 const page=await open(wantGraph);
 if(wantGraph)await require('./vps22.test.cjs')(page,run,theme,metrics);
 if(replay)await require('./rail22-replay.cjs')(page,run,theme,metrics,process.argv[4]);
 console.log('reference',await page.evaluate(()=>[...document.querySelectorAll('.pulse18-line,.vps21-row')].map(e=>[e.offsetWidth,e.offsetHeight,e.textContent])));
 if(mode==='accounts'||mode==='all')await accounts(page);
 await clean(page);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
