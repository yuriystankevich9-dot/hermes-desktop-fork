const {JSDOM}=require('jsdom'),ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict')
const dom=new JSDOM('<div id="root"></div>',{url:'https://test.invalid/'})
global.window=dom.window;global.document=window.document;global.localStorage=window.localStorage;global.IS_REACT_ACT_ENVIRONMENT=true
const React=require('react'),{createRoot}=require('react-dom/client'),{act}=React
const root=createRoot(document.querySelector('#root')),read=f=>fs.readFileSync(f,'utf8')
function component(s,name,env){
 const code=ts.transpileModule(s,{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 return Function(...Object.keys(env),code+';return '+name)(...Object.values(env))
}
const check=async()=>{
 let value=true
 window.hermesDesktop={fork20Ponytail:async enabled=>enabled===undefined?value:(value=enabled)}
 const ui=component('function PonytailSwitch()'+read('src/app/settings/providers-settings.tsx').split('function PonytailSwitch()')[1],'PonytailSwitch',{...React,React,useI18n:()=>({locale:'ru'})})
 async function render(tag){await act(async()=>root.render(React.createElement(tag)))}
 await render(ui)
 const click=async selector=>act(async()=>document.querySelector(selector).click())
 assert.equal(document.querySelector('input').checked,true)
 await click('input');assert.equal(value,false);assert.equal(document.querySelector('input').checked,false)
 await render('div');await render(ui);assert.equal(document.querySelector('input').checked,false);await click('input');assert.equal(value,true)
 console.log('PASS Ponytail UI off, remount, on')
 const mod=await import('./fork-preview.mjs')
 const preview={get:()=>[]}
 const cols=component(read('src/components/pane-shell/tree/renderer/columns20.jsx').replace(/^import .*$/gm,'').replace('export function','function'),'useColumns20',{...React,React,...mod,useI18n:()=>({locale:'ru'}),useStore:o=>o.get(),$selectedStoredSessionId:{get:()=> 'a'},$previewTabs:preview,useTheme:()=>({resolvedMode:'dark'})})
 let state,select
 function Test(){const [active,set]=React.useState('workspace');select=set;const ids=['workspace','session-tile:b','session-tile:c'];state=cols('zone',ids,active,set,false);return React.createElement('div',null,state.menu,state.overlay,...state.tabs.map((id,i)=>state.box(i,React.createElement('div',{key:i},id))))}
 await render(Test)
 await click('[data-chat-action=columns]');assert.deepEqual(state.tabs,['workspace','session-tile:b'])
 await click('[data-chat-action=columns]');assert.equal(state.tabs.length,3)
 await act(async()=>state.pick(2));assert.equal(mod.routeForkPreview('a','c').index,0);assert.equal(mod.routeForkPreview('b','c').index,1);assert.equal(mod.routeForkPreview('x','c'),null)
 await act(async()=>state.close(1));assert.deepEqual(state.tabs,['workspace','session-tile:c'])
 await act(async()=>select('workspace'));assert.deepEqual(state.tabs,['workspace','workspace']);assert.equal(document.querySelectorAll('[data-chat-column]').length,2)
 await act(async()=>select('session-tile:c'))
 await render('div');await render(Test);assert.equal(state.tabs.length,2)
 assert.equal(JSON.parse(localStorage.getItem('hermes20.columns.zone')).focus,1)
 console.log('PASS restored focused tile after workspace mounted first')
 const source=read('src/app/chat/sidebar/pulse20.jsx').replace(/^import .*$/gm,'').replace('export function TeamPulse','function TeamPulse')
 const tsTree=read('src/store/subagents.ts')
 const native=component(tsTree.slice(tsTree.indexOf('export function buildSubagentTree'),tsTree.indexOf('export const activeSubagentCount')).replace('export function','function'),'buildSubagentTree',{})
 const model={model:'Sol',busy:true,storedSessionId:'a',messages:[]}
 const run=id=>({id,model:'Luna',parentId:null,status:'running',goal:'check',taskIndex:0,startedAt:Date.now(),updatedAt:Date.now()})
 const live={rt:[run('first'),run('second'),{...run('inner'),parentId:'first',model:'Muse'}]}
 const data={PulseOpen18:new Set(['a']),Nh:{rt:model},zm:[],PulseSubagents18:live,Pl:[{id:'a',title:'Photo'}],Ca:{},vm:[],fl:'a',nf:'rt',Ud:{mode:'local',connectionId:'local'},mw:'default',pf:'open'}
 const env=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{get:()=>v}]))
 const team=component(source,'TeamPulse',{...env,Q:React,Z:require('react/jsx-runtime'),PulseNativeTree18:native,K:()=>({locale:'ru'}),zh:()=>()=>{},q:x=>x.get(),lA:()=>({profile:'default'}),Iw:()=>{}})
 await render(team)
 const count=()=>document.querySelectorAll('[data-pulse-node]').length
 assert.equal(count(),4)
 model.messages=[{parts:[{type:'tool-call',toolName:'read_file',id:'unrelated'}]}]
 await render(team)
 assert.equal(count(),4)
 assert.ok(document.querySelector('[data-pulse-node="s:a:d:first"] [data-pulse-node="s:a:d:inner"]'))
 assert.ok(document.querySelector('[data-pulse-node="s:a:d:second"]'))
 console.log('PASS React TeamPulse: two Luna calls, nested Muse, parent using read_file')
 await act(async()=>root.unmount())
 console.log('PASS React columns 1-2-3, source ownership, close middle, restore')
}
check().catch(e=>{console.error(e);process.exitCode=1})
