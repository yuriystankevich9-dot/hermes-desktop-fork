export default async ({ev,cmd,shot,delay,run,report,assert})=>{
const snap=()=>ev(`[...document.querySelectorAll('[data-chat-column]')].map(c=>[c.dataset.columnFocused,[...c.querySelectorAll('[data-slot=pane-tab]')].map(e=>[e.innerText.slice(0,20),e.ariaSelected,e.getAttribute('data-tree-tab')]),c.querySelectorAll('[data-close-column]').length])`)
const select=async(i,j)=>{const point=await ev(`(()=>{const e=document.querySelector('[data-chat-column="${i}"]').querySelectorAll('[data-slot=pane-tab]')[${j}];const r=e.getBoundingClientRect();return {x:r.x+r.width*.4,y:r.y+15}})()`);for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1,...point});await delay(600)}
const cycle=async()=>{await ev("document.querySelector('[data-chat-action=columns]').click()");await delay(800)}
const layout=()=>ev("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('hermes20.columns'))])")
await ev(`window.views20=()=>[...document.querySelectorAll('[data-chat-column]')].map(e=>[...e.querySelectorAll('[data-slot=aui_thread-viewport]')].find(n=>n.clientHeight>200&&getComputedStyle(n).visibility==='visible'));void 0`)
const pos=()=>ev("views20().map(n=>n&&Math.round(n.scrollTop))")
for(const i of [0,1,2]){const pt=await ev("(()=>{const r=views20()["+i+"].getBoundingClientRect();return {x:r.x+200,y:r.y+200}})()");await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...pt});await cmd('Input.dispatchMouseEvent',{type:'mouseWheel',deltaY:[-9000,-4800,-1200][i],deltaX:0,...pt});await delay(400)};await delay(850);console.log('before',await pos())
const wheel=await ev("(()=>{const r=views20()[1].getBoundingClientRect();return {x:r.x+200,y:r.y+200}})()")
await cmd('Input.dispatchMouseEvent',{type:'mouseWheel',deltaY:450,deltaX:0,...wheel});await delay(700)
console.log('wheel',await pos(),(await layout()).focus)
await select(1,0);console.log('changed',await pos(),(await layout()).tabs.map(x=>x.slice(0,20)))
await select(1,2);await delay(650);console.log('back',await pos(),(await layout()).focus)
const fs=await import('node:fs');const {data}=await cmd('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:await ev('innerWidth'),height:await ev('innerHeight'),scale:.54}});fs.writeFileSync('three-views20.png',Buffer.from(data,'base64'))
}