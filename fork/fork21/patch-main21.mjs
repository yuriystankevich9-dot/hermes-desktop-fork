// Fork 1.08.21: run TeamPulse kanban snapshot (sync node:sqlite) in a worker thread.
// Why: DatabaseSync on kanban.db ran on Electron main every poll; desktop.log showed "event loop lagged" 2-5 s.
// Usage: node patch-main21.mjs <electron-chunk-main-*.mjs>   (patches in place; back up first)
import fs from 'node:fs'
const [file] = process.argv.slice(2)
let s = fs.readFileSync(file, 'utf8')
const once = (from, to) => {
  const n = s.split(from).length - 1
  if (n !== 1) throw Error(`expected 1 match, got ${n}: ${from.slice(0, 60)}`)
  s = s.replace(from, () => to)
}
once('import{readdirSync as JQ}from"node:fs";',
  'import{Worker as P21Worker}from"node:worker_threads";import{readdirSync as JQ}from"node:fs";')
once('try{return yF(W)}catch{return null}});',
  // One in-flight snapshot at a time; worker dies -> resolve null and respawn next poll.
  'return pulse21(W)});let P21W,P21P,P21F;function pulse21(h){if(P21P)return P21P;if(!P21W){' +
  'P21W=new P21Worker(`const{parentPort:p}=require("node:worker_threads"),{readdirSync:JQ,existsSync:hF}=require("node:fs"),{DatabaseSync:YQ}=require("node:sqlite"),{join:Dy}=require("node:path");const yF=${yF};p.on("message",h=>{let r=null;try{r=yF(h)}catch{}p.postMessage(r)})`,{eval:!0});' +
  'P21W.unref();P21W.on("error",()=>{});P21W.on("exit",()=>{P21W=void 0;P21F?.(null)})}' +
  'P21P=new Promise(f=>{P21F=r=>{P21F=void 0;P21P=void 0;f(r)};P21W.once("message",r=>P21F?.(r));P21W.postMessage(h)});return P21P}')
fs.writeFileSync(file, s)
console.log('patched', file, s.length)
