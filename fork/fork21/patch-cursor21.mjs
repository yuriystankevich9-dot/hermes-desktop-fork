// Fork 21: stop the boot focus restore from ping-ponging with the composer's own autofocus (RangeError: Maximum call stack).
// node patch-cursor21.mjs <dist/assets>
import fs from 'node:fs'
const f = process.argv[2] + '/main-D_iDMdca.js'
const s = fs.readFileSync(f, 'utf8')
const a = 'let n=()=>{if(f.current==null)return;let e=document.activeElement;if(!e?.isContentEditable||!p.current.some(t=>t?.contains(e)))return;let n=p.current[f.current]?.querySelector(`[contenteditable=true][aria-placeholder]`);n&&(n!==e&&n.focus({preventScroll:!0}),document.activeElement===n&&t())};'
const b = 'let hfBusy=!1,hfTries=0,n=()=>{if(hfBusy||f.current==null)return;let e=document.activeElement;if(!e?.isContentEditable||!p.current.some(t=>t?.contains(e)))return;let n=p.current[f.current]?.querySelector(`[contenteditable=true][aria-placeholder]`);if(!n)return;if(n!==e){if(++hfTries>5)return t();hfBusy=!0;try{n.focus({preventScroll:!0})}finally{hfBusy=!1}}document.activeElement===n&&t()};'
if (s.split(a).length !== 2) { console.error('STOP: focus-restore code not found once'); process.exit(1) }
fs.writeFileSync(f, s.replace(a, b))
