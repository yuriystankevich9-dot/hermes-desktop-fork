// Fork 1.08.21: own Electron userData (%APPDATA%\Hermes-1.08.21), so .21 does not share
// the single-instance lock / window state with the working 1.08.20.
// Usage: node patch-userdata21.mjs <electron-chunk-main-*.mjs>
import fs from 'node:fs'
const [file] = process.argv.slice(2)
const s = fs.readFileSync(file, 'utf8')
const from = 'F.join(M.getPath("appData"),"Hermes-1.08.20")'
if (s.split(from).length !== 2) throw Error('expected 1 match')
fs.writeFileSync(file, s.replace(from, () => 'F.join(M.getPath("appData"),"Hermes-1.08.21")'))
console.log('patched', file)
