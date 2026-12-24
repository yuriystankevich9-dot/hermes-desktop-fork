// node pulse.test.mjs <root>: TeamPulse pure parts, run against the built renderer bundle
import fs from 'node:fs';import assert from 'node:assert/strict';
const s=fs.readFileSync(process.argv[2]+'/resources/app.asar.unpacked/dist/assets/main-D_iDMdca.js','utf8');
const cut=(a,b)=>{const i=s.indexOf(a);assert.ok(i>=0,a);const j=s.indexOf(b,i);assert.ok(j>i,b);return s.slice(i,j)};
let states={};
const m=new Function('VC','bTe','qd',cut('var Z0t=`pulse.height.22`','var u5=new Set')+';'+cut('function d5(e){','function f5(){')+';return{d5,n2t,tree:$0t,view:typeof P22v==`undefined`?null:P22v}')(()=>void 0,l=>l.map(x=>({...x,children:[]})),{get:()=>states});
let bad=0;const t=(n,f)=>{try{f();console.log('ok  ',n)}catch(e){bad++;console.log('FAIL',n,'::',String(e.message).split('\n').slice(0,9).join(' ').slice(0,200))}};
for(const [a,b] of [['ollama/llama3.1:8b','llama3.1'],['qwen2.5-coder:32b-instruct','qwen2.5-coder'],['openrouter/qwen/qwen3-coder:free','qwen3-coder'],['mistral:latest','mistral'],['claude-opus-4-5','Opus 4.5'],['anthropic:claude-opus-5-6','Opus 5.6'],['openai:gpt-5','gpt-5']])t('name '+a,()=>assert.equal(m.d5(a),b));
const tool={type:'tool-call',toolName:'read_file',toolCallId:'c1',timestamp:2000};
const own=(st,dot)=>m.n2t('S','R',st,void 0,void 0,dot,false,null,'default',[]);
t('tool time is its own',()=>assert.equal(own({busy:true,turnStartedAt:1e6,messages:[{parts:[tool]}]}).start,2e6));
t('turn time without a tool',()=>assert.equal(own({busy:true,turnStartedAt:1e6,messages:[{parts:[]}]}).start,1e6));
t('waiting for permission beats tool',()=>assert.equal(own({busy:true,messages:[{parts:[tool]}]},'needs-input').status,'needs-input'));
t('plain statuses',()=>{assert.equal(own({busy:true,messages:[{parts:[tool]}]}).status,'tool');assert.equal(own({busy:true,messages:[]}).status,'working');assert.equal(own({}).status,'idle');assert.equal(own({},'delegating').status,'waiting')});
t('one flow dot per child',()=>assert.equal(s.split('className:`pulse18-flow`').length-1,1));
t('300 streamed chunks do not wake the panel',()=>{assert.ok(m.view,'whole-state subscription');
 states={a:{storedSessionId:'A',busy:true,messages:[{parts:[{type:'text',text:''}]}]},b:{storedSessionId:'B'}};const v=m.view();
 for(let i=0;i<300;i++){states={...states,a:{...states.a,messages:[{parts:[{type:'text',text:'x'.repeat(i)}]}]}};assert.equal(m.view(),v)}
 states={...states,a:{...states.a,messages:[{parts:[tool]}]}};const w=m.view();assert.notEqual(w,v);assert.equal(w.b,v.b);assert.equal(m.n2t('A','a',w.a,void 0,void 0,void 0,false,null,'default',[]).tool,'read_file');
 states={...states,a:{...states.a,messages:[{parts:[{...tool,result:'ok'}]}]}};assert.notEqual(m.view(),w);
 states={a:states.a};assert.deepEqual(Object.keys(m.view()),['a'])});
console.log(bad?bad+' failed':'all ok');
