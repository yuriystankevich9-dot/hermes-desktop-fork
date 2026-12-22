import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {createPreviewWindowSizing} = await import(pathToFileURL(resolve(process.argv[2], 'fork-preview.mjs')));
const work = {x:-1920,y:24,width:1920,height:1056};
const original = {x:-1420,y:100,width:1400,height:800};
class Window extends EventEmitter {
  webContents = new EventEmitter();
  bounds = {...original};
  sets = [];
  max = false;
  full = false;
  dead = false;
  isDestroyed() {return this.dead;}
  isMaximized() {return this.max;}
  isFullScreen() {return this.full;}
  isMinimized() {return false;}
  getBounds() {return {...this.bounds};}
  setBounds(bounds) {this.bounds={...bounds};this.sets.push(bounds);}
}
const geometry = createPreviewWindowSizing(() => work);
const a = new Window(), b = new Window();
geometry.set(a,352);
assert.deepEqual(a.bounds,{...original,x:-1752,width:1752});
assert.deepEqual(geometry.original(a),original);
assert.equal(geometry.original(b),undefined);
geometry.set(a,352);
assert.equal(a.sets.length,1,'switching source must not expand again');
a.bounds.x += 5;
geometry.set(a,0);
assert.deepEqual(a.bounds,original,'restore all bounds, not just width');
assert.equal(geometry.original(a),undefined);
geometry.set(a,352);
a.max=true;
geometry.set(a,0);
assert.equal(a.sets.length,3,'do not unmaximize or apply bounds while maximized');
assert.deepEqual(geometry.original(a),original,'safe for persistence while restore is pending');
a.max=false;a.emit('unmaximize');
assert.deepEqual(a.bounds,original);
geometry.set(a,352);
a.webContents.emit('did-start-navigation',{isMainFrame:true,isSameDocument:false});
assert.deepEqual(a.bounds,original,'reload restores bounds');
geometry.set(a,352);
a.webContents.emit('render-process-gone');
assert.deepEqual(a.bounds,original,'renderer crash restores bounds');
b.full=true;
assert.equal(geometry.set(b,352),false);
assert.deepEqual(b.bounds,original);
b.full=false;b.bounds={...work};
assert.equal(geometry.set(b,352),false);
assert.equal(b.sets.length,0,'no work-area space to expand');
console.log('PASS clamped growth, one snapshot per window, exact restore, max/full, reload/crash');
