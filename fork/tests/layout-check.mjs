import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
let entry;
try { entry=await import(pathToFileURL(path.resolve(process.argv[2],'fork-preview.mjs'))); }
catch(e) { if(e.code!=='ERR_MODULE_NOT_FOUND')throw e; }
assert.ok(entry,'base lacks source-column preview layout');
const {previewLayout,resolvePreviewColumn}=entry;
for(const [n,source,order,extra] of [
 [1,0,[0,'P'],0], [2,0,[0,'P',1],352], [2,1,[0,1,'P'],352],
 [3,0,[0,'P',2],0], [3,1,[0,1,'P'],0], [3,2,[0,2,'P'],0],
]) assert.deepEqual(previewLayout(n,source),{order,extra});
assert.equal(resolvePreviewColumn(['workspace','session-tile:beta'],1,'alpha','alpha'),null);
assert.equal(resolvePreviewColumn(['workspace','session-tile:beta'],1,'beta','alpha'),1);
assert.equal(resolvePreviewColumn(['workspace','session-tile:beta'],1,'','alpha'),1);
assert.equal(resolvePreviewColumn(['workspace','session-tile:beta'],1,'other','alpha'),null);
assert.equal(resolvePreviewColumn(['workspace','session-tile:beta'],0,'alpha','alpha'),0);
console.log('PASS six preview cases and explicit and unknown sources');


assert.equal(resolvePreviewColumn(['workspace','session-tile:beta'],1,'alpha','beta','alpha'),0)
assert.equal(resolvePreviewColumn(['workspace','session-tile:beta'],1,'other','beta','alpha'),null)
console.log('PASS confirmed background workspace vs unknown session')
