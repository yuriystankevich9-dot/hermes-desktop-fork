// Fork 1.08.21: model picker shows one group per provider (the active account),
// not one group per pooled login. No --account pin => gateway uses the rail's active account.
// Usage: node patch-picker21.mjs <dist/assets dir>
import fs from 'node:fs'
import path from 'node:path'
const dir = process.argv[2]
const from = 'let e=(t.usage?.accounts??[]).filter(e=>e.id);e.length<2?s.push({families:d,provider:t}):e.forEach((e,n)=>{let r=e.label?.trim()||String(n+1);s.push({families:d,provider:{...t,accountId:e.id,name:`${t.name} · ${r}`}})})'
const to = 's.push({families:d,provider:t})'
const hits = fs.readdirSync(dir).filter(f => f.endsWith('.js') && fs.readFileSync(path.join(dir, f), 'utf8').includes(from))
if (hits.length !== 1) throw Error(`expected 1 file, got ${hits.length}`)
const f = path.join(dir, hits[0])
const s = fs.readFileSync(f, 'utf8')
if (s.split(from).length !== 2) throw Error('expected 1 match')
fs.writeFileSync(f, s.replace(from, () => to))
console.log('patched', f)
