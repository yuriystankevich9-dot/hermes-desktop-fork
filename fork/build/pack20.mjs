import fs from 'node:fs/promises'
import path from 'node:path'
import {createPackageWithOptions,extractFile} from '../src108/apps/desktop/node_modules/@electron/asar/lib/asar.js'
const input=await fs.mkdtemp('pack20-'), dst=input+'/dist', desktop='src108/apps/desktop/', orig=process.argv[2]
const pkg=JSON.parse(extractFile(orig,'package.json').toString())
console.log(pkg.main,pkg.version)
await fs.writeFile(input+'/package.json',JSON.stringify(pkg))
await fs.cp(desktop+'final20',dst,{recursive:true})
for(const file of ['native','node_modules','.hermes-product'])await fs.cp(orig+'.unpacked/dist/'+file,dst+'/'+file,{recursive:true})
for(const file of await fs.readdir(desktop+'dist'))if(file.startsWith('electron-')||file==='preview-guest-preload.js')await fs.copyFile(desktop+'dist/'+file,dst+'/'+file)
const manifest=JSON.parse(await fs.readFile(dst+'/renderer-manifest.json','utf8'))
for(const item of Object.values(manifest)){
 await fs.access(dst+'/'+item.file)
 for(const name of [...item.imports||[],...item.dynamicImports||[]])if(!manifest[name])throw Error(name)
}
const all=await fs.readdir(dst+'/assets')
for(const part of ['fork-account-rails','data-column-controls','fork20Ponytail','pulse18-card','sidebar.teamPulse.accounts','hermes20.columns.']){
 let found=false
 for(const file of all.filter(f=>f.endsWith('.js')))if((await fs.readFile(dst+'/assets/'+file,'utf8')).includes(part)){found=true;break}
 if(!found)throw Error('Missing '+part)
}
const out=await fs.mkdtemp('packed20-')
await createPackageWithOptions(input,out+'/app.asar',{unpackDir:'dist'})
console.log(out,Object.keys(manifest).length)
await fs.writeFile('archive20.txt',out)
