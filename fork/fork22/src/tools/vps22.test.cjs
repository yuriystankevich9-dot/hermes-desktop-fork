// Real component and TT Monitor's actual drawing function. All measurements in this test are fixtures.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const monitor=readFileSync('B:/GR/monitor-rs/page.html','utf8');
const reference=monitor.slice(monitor.indexOf('function risuy('),monitor.indexOf('function grafik('));
assert(reference.startsWith('function risuy(')&&reference.length<5200);
const panel=monitor.split(':is(:root[data-oformlenie^="panel"]){').find(p=>p.trimStart().startsWith('--fon:')).split('}')[0];
const color=s=>panel.split('--'+s+':')[1].split(';')[0];
const colors={setka:color('setka-graf'),akcent:color('akcent')};
const light=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4).reduce((n,c,i)=>n+c*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const rgb=hex=>`rgb(${[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ')})`;
module.exports=async function verify(page,run,theme,metrics){
 const p=metrics.slice(metrics.indexOf('const delay'),metrics.indexOf('function makeVpsMetrics'));
 const {delay,draw,INK}=Function(p+';return {delay,draw:paintVps,INK}')();
 // Dark must stay TT Monitor; light must be light, and its line must read at least as well as the dark grid does.
 assert.deepEqual([INK.dark.grid,INK.dark.line],[colors.setka,colors.akcent]);
 assert(light(INK.light.paper)>.9&&contrast(INK.light.line,INK.light.paper)>=3&&contrast(INK.light.grid,INK.light.paper)>=1.8,'light palette contrast');
 const cell=page.locator('.vps21-row'),val=page.locator('.vps21-value');
 assert.deepEqual(await val.allTextContents(),['2,1%','43,3%']);
 const pulse=await page.locator('.pulse18-line').evaluate(e=>({h:e.offsetHeight,w:e.offsetWidth,ring:getComputedStyle(e,'::before').backgroundImage,r:getComputedStyle(e).borderRadius}));
 for(const row of await cell.all()){
  const box=await row.evaluate(e=>({h:e.offsetHeight,w:e.offsetWidth,ring:getComputedStyle(e,'::before').backgroundImage,r:getComputedStyle(e).borderRadius}));
  assert.deepEqual(box,{...pulse,h:67});assert.match(box.ring,/linear-gradient/);
  assert.match(await row.getAttribute('aria-label'),/VPS.*минут/);assert.equal(await row.locator('canvas').count(),1);
 }
 assert.equal(await page.locator('.vps21-row svg').count(),0);
 assert.equal(await page.locator('.vps21-row').evaluateAll(nodes=>nodes.reduce((n,e)=>n+e.getAnimations({subtree:true}).length,0)),0);
 const start=await page.evaluate(()=>calls.length);
 await page.evaluate(()=>{window.next={cpu:null,mem:100}});await page.clock.runFor(2000);
 assert.deepEqual(await val.allTextContents(),['—','100,0%']);
 assert.equal(await page.evaluate(()=>calls.length),start+1);
 await page.evaluate(()=>{active=false;window.dispatchEvent(new Event('blur'));window.next=null});await page.clock.runFor(9900);
 assert.equal(await page.evaluate(()=>calls.length),start+1);await page.clock.runFor(100);
 assert.equal(await page.evaluate(()=>calls.length),start+2);assert.deepEqual(await val.allTextContents(),['—','—']);
 await page.evaluate(()=>{active=true;window.dispatchEvent(new Event('focus'));window.lang='en';window.next={cpu:0,mem:89.5}});await page.clock.runFor(2000);
 assert.deepEqual(await val.allTextContents(),['0.0%','89.5%']);
 await page.evaluate(()=>{window.lang='ru';window.series=[]});
 for(let i=0;i<31;i++){
  await page.evaluate(i=>{next=i===7?null:{cpu:[4,5,21,5,6,9,47,10,6,5,2.1][i%11],mem:39.1+Math.round(i/7)*1.1};series.push(next)},i);
  await page.clock.runFor(2000);
 }
 const timed=await page.evaluate(()=>calls.slice(1).map((t,i)=>t-calls[i]));
 assert(timed.filter(d=>d===10000).length===1 && timed.filter(d=>d!==2000&&d!==10000).length===0,JSON.stringify(timed));
 const checkSize=async(width,collapsed=false)=>{
  await page.evaluate(([w,closed])=>{const el=document.querySelector('nav');el.style.width=w+'px';el.dataset.collapsed=String(closed);el.style.setProperty('--nav-p',closed?'0':'1')},[width,collapsed]);
  await page.clock.runFor(50);await page.waitForTimeout(95);
  const sizes=await cell.evaluateAll(nodes=>nodes.map(e=>{const cv=e.querySelector('canvas'),v=e.querySelector('.vps21-value'),b=e.getBoundingClientRect(),a=v.getBoundingClientRect();return [e.offsetWidth,e.offsetHeight,e.scrollWidth,cv.clientWidth,cv.clientHeight,cv.width,cv.height,v.scrollWidth-v.clientWidth,Math.min(a.x-b.x,b.right-a.right),devicePixelRatio]}));
  for(const [w,h,sw,cw,ch,bw,bh,extra,edge,r] of sizes){assert(sw<=w&&cw>8&&ch>=18&&extra<=1&&edge>=-0.1&&bw===Math.round(cw*r)&&bh===Math.round(ch*r),JSON.stringify(sizes));if(!collapsed)assert.equal(h,67);if(w>=120)assert.equal(ch,38)}
  return sizes[0];
 };
 for(const m of ['light','dark']){
  // No new sample between these two lines: the theme alone repaints.
  const polled=await page.evaluate(()=>calls.length);await theme(page,m);await page.waitForTimeout(30);
  const look=await page.locator('.vps21-row canvas').evaluateAll(all=>all.map(cv=>[getComputedStyle(cv).backgroundColor,'rgb('+[...cv.getContext('2d').getImageData(1,0,1,1).data].slice(0,3).join(', ')+')']));
  assert.deepEqual(look,[0,1].map(()=>[rgb(INK[m].paper),rgb(INK[m].grid)]));assert.equal(await page.evaluate(()=>calls.length),polled);
  const wide=await checkSize(205);console.log('size',m,wide.slice(0,5));
  const same=await page.evaluate(({reference,colors})=>{
   const draw=Function('N','konechnoe','cvet',reference+';return risuy')(31,Number.isFinite,(_,a)=>a);
   return Array.from(document.querySelectorAll('.vps21-row canvas'),(cv,i)=>{
    const twin=document.createElement('canvas');twin.style.cssText='position:fixed;left:-600px;width:'+cv.clientWidth+'px;height:'+cv.clientHeight+'px';document.body.append(twin);
    draw(twin,series.map(r=>r?.[i?'mem':'cpu']??null),100,colors);const same=twin.toDataURL()===cv.toDataURL();twin.remove();return same;
   });
  },{reference,colors:{setka:INK[m].grid,akcent:INK[m].line}});assert.deepEqual(same,[true,true],'expected exact TT grid, 60s series, real gap and fill');
  await page.locator('#shot').screenshot({path:join(run,m+'-minute.png')});
  await checkSize(240);await checkSize(140);await checkSize(103);await checkSize(80,true);
  await page.locator('.vps21-metrics').screenshot({path:join(run,m+'-compact.png')});
 }
 await checkSize(205);await page.evaluate(()=>{window.next={cpu:100,mem:100}});await page.clock.runFor(2000);await checkSize(80,true);
 await checkSize(205);await page.clock.resume();
 assert.equal(delay({hidden:true,hasFocus:()=>true}),10000);
 const cv={width:0,height:0,clientWidth:120,clientHeight:32},moves=[],lines=[];let fills=0;
 const ctx=new Proxy({moveTo:(...a)=>moves.push(a),lineTo:(...a)=>lines.push(a),fill:()=>fills++},{get:(t,k)=>t[k]??(()=>{})});cv.getContext=()=>ctx;
 draw(cv,[{t:0,mem:100},{t:1000,mem:0},{t:3000,mem:100},{t:18500,mem:50},{t:21000,mem:null},{t:23000,mem:0},{t:62000,mem:50}],61000,'mem',INK.dark,2);
 assert.deepEqual(moves.slice(10),[[0,31.5],[35,16],[44,31.5]]);assert.equal(fills,1);assert.equal(ctx.lineWidth,1);assert.equal(ctx.lineJoin,'miter');assert.equal(ctx.lineCap,'butt');assert.equal(ctx.miterLimit,2);
 console.log('PASS: exact TT geometry in both themes, TT colours in dark, light palette, repaint on theme change, CPU last sample, foreground/background 2/10 s, gap, 60 s, DPR, resizing, 0/100/unknown, ru/en');
};
