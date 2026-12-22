import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { listPackage, statFile, extractFile } from '../src108/apps/desktop/node_modules/@electron/asar/lib/asar.js';

let failed=false;
for(const filename of process.argv.slice(2)){
  const archive=path.resolve(filename);
  const names=new Set(listPackage(archive).map(name=>name.replaceAll('\\','/').replace(/^\//,'')));
  const unpacked=archive+'.unpacked';
  const disk=(await fs.readdir(path.join(unpacked,'dist'),{recursive:true,withFileTypes:true})).filter(entry=>entry.isFile()).map(entry=>path.relative(unpacked,path.join(entry.parentPath,entry.name)).replaceAll('\\','/'));
  try {
    const missing=disk.filter(file=>!names.has(file));
    assert.deepEqual(missing,[],`Electron cannot resolve files outside the ASAR index: ${missing.join(', ')}`);
    for(const entry of disk){
      const data=await fs.readFile(path.join(unpacked,entry));
      const meta=statFile(archive,path.normalize(entry));
      assert.equal(meta.unpacked,true,entry);
      assert.equal(meta.size,data.length,entry);
      assert.equal(meta.integrity.hash,createHash('sha256').update(data).digest('hex'),entry);
    }
    const main=extractFile(archive,path.normalize('dist/electron-main.mjs')).toString()
    assert.ok(main.includes('1.08.20')||disk.some(x=>x.includes('electron-chunk-')))
    console.log('PASS',disk.length,'files with exact SHA256 in ASAR index')
  }catch(error){failed=true;console.error(`FAIL ${archive}: ${error.message}`);}
}
if(failed)process.exitCode=1;
