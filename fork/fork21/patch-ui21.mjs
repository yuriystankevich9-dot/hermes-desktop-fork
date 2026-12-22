// Fork 1.08.21 renderer fixes. Usage: node patch-ui21.mjs <dist/assets dir>
// 1) picker: no pooled "Аккаунтов: N" / "Лимит у x/N" chip — only the active account matters.
// 2) deleting the ACTIVE profile re-homes the window to default even when the delete fails
//    (Windows lock on browser-profile left a tombstoned, unserved profile active: "does not serve profile").
import fs from 'node:fs'
import path from 'node:path'
const dir = process.argv[2]
const edits = [
  ['sdk-', 'function Cfe(e,t){let n=gde(e);', 'function Cfe(e,t){let n=null;'],
  ['sdk-', 'await je(r,t?{connectionId:t.connectionId,profile:t.profile}:a?{connectionId:a,profile:n}:void 0),',
    'await je(r,t?{connectionId:t.connectionId,profile:t.profile}:a?{connectionId:a,profile:n}:void 0).catch(e=>{throw o&&(Gte(`default`),_a(`default`)),e}),'],
  ['rename-profile-dialog-', 'await(t?i(o.name,d??f):i(o.name)),',
    'await(t?i(o.name,d??f):i(o.name)).catch(e=>{throw r&&(v(`default`),_(`default`)),e}),'],
]
for (const [prefix, from, to] of edits) {
  const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix) && f.endsWith('.js'))
  const hit = files.filter(f => fs.readFileSync(path.join(dir, f), 'utf8').includes(from))
  if (hit.length !== 1) throw Error(`expected 1 file for ${from.slice(0, 40)}, got ${hit.length}`)
  const f = path.join(dir, hit[0]), s = fs.readFileSync(f, 'utf8')
  if (s.split(from).length !== 2) throw Error('expected 1 match: ' + from.slice(0, 40))
  fs.writeFileSync(f, s.replace(from, () => to))
  console.log('patched', hit[0])
}
