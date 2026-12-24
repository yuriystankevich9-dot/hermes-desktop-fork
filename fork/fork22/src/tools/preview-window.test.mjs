// node preview-window.test.mjs <root>: window frame around a preview, run against the built main chunk
import fs from 'node:fs';import assert from 'node:assert/strict';import {EventEmitter} from 'node:events';
const src=fs.readFileSync(process.argv[2]+'/resources/app.asar.unpacked/dist/electron-chunk-main-CPQSVAVI.mjs','utf8');
const a=src.indexOf('function tF(e)'),b=src.indexOf('o(tF,"createPreviewWindowSizing")',a);
const make=new Function('const o=f=>f;'+src.slice(a,b)+';return tF')();
const area=r=>r.x+r.width/2<1920?{x:0,y:0,width:1920,height:1040}:{x:1920,y:0,width:1920,height:1040};
class Win extends EventEmitter{constructor(r){super();this.r={...r};this.max=false;this.webContents=new EventEmitter()}
 getBounds(){return this.max?{x:0,y:0,width:1920,height:1040}:{...this.r}} getNormalBounds(){return{...this.r}}
 setBounds(r){this.r={...this.r,...r}} isDestroyed(){return false} isFullScreen(){return false} isMinimized(){return false} isMaximized(){return this.max}}
const home={x:100,y:50,width:1200,height:800};let bad=0;
function t(name,start,run,want){const w=new Win(start),z=make(area);let got;try{got=run(w,z)??w.r;assert.deepEqual(got,want);console.log('ok  ',name)}catch(e){bad++;console.log('FAIL',name,'got',JSON.stringify(got),'want',JSON.stringify(want))}}
t('open and close',home,(w,z)=>{z.set(w,352);z.set(w,0)},home);
t('right edge comes back',{x:700,y:0,width:1200,height:800},(w,z)=>{z.set(w,352);assert.equal(w.r.x,368);z.set(w,0)},{x:700,y:0,width:1200,height:800});
t('moved while open',home,(w,z)=>{z.set(w,352);w.setBounds({x:2100,y:200,height:700});z.set(w,0)},{x:2100,y:200,width:1200,height:700});
t('widened while open',home,(w,z)=>{z.set(w,352);w.setBounds({width:1652});z.set(w,0)},{...home,width:1300});
t('moved, then preview resized',home,(w,z)=>{z.set(w,352);w.setBounds({x:2100,y:200});z.set(w,500);assert.equal(w.r.y,200);assert.equal(w.r.width,1700);z.set(w,0)},{x:2100,y:200,width:1200,height:800});
t('1px rounding is not a move',home,(w,z)=>{z.set(w,352);w.setBounds({x:101,width:1551});z.set(w,0)},home);
t('closed while maximized',home,(w,z)=>{z.set(w,352);w.max=true;z.set(w,0);w.max=false;w.emit('unmaximize')},home);
t('saved position after a move',home,(w,z)=>{z.set(w,352);w.setBounds({x:2100,y:200});return z.original(w)},{x:2100,y:200,width:1200,height:800});
console.log(bad?bad+' failed':'all ok');
