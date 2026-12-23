import {OverviewPane} from '@/app/redesign/overview-pane'
import {hideOutsidePanel20} from '@/app/redesign/developer-tool-panel'
import {createPortal} from 'react-dom'
import {useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react'
import {useStore} from '@nanostores/react'
import {useI18n} from '@/i18n'
import {useTheme} from '@/themes/context'
import {$selectedStoredSessionId} from '@/store/session'
import {$previewTabs} from '@/store/preview'
import {PreviewPane} from '@/app/chat/right-rail/preview-pane'
import {previewLayout,resolvePreviewColumn,bindForkPreviewRoute,subscribeForkPreview,getForkPreview,closeForkPreview} from '../../../../../fork-preview.mjs'

const controls=()=>window.hermesDesktop?.windowControls
const chat=id=>id==='workspace'||id?.startsWith('session-tile:')
const norm=w=>w.map(v=>v/w.reduce((a,b)=>a+b,0))
export function useColumns20(group,shown,active,activate,disabled){
 const key='hermes20.columns.'+group
 const ru=useI18n().locale==='ru'
 const {setMode,resolvedMode}=useTheme()
 const [saved,save]=useState(()=>{try{const x=JSON.parse(localStorage.getItem(key));if(Array.isArray(x?.tabs)&&x.tabs.length>=1&&x.tabs.length<=3&&Array.isArray(x.widths)&&x.widths.length===x.tabs.length&&x.widths.every(n=>Number.isFinite(n)&&n>0))return x}catch{}return {tabs:[active],widths:[1],focus:0}})
 const enabled=!disabled&&chat(active)
 // The shell initially selects workspace before restoring session tiles.
 const bootFocus=useRef(saved.tabs.length>1?saved.focus:null)
 const boxes=useRef([])
 useLayoutEffect(()=>{
   if(bootFocus.current==null)return
   let observer
   const cancel=()=>{bootFocus.current=null;observer?.disconnect();document.removeEventListener('focusin',restoreEditor,true)}
   window.addEventListener('pointerdown',cancel,true)
   window.addEventListener('keydown',cancel,true)
   // The other editor may be mounted after the initial autofocus event.
   // The composer autofocuses its own editor on focusin too: guard re-entry and cap tries, or the two ping-pong into a stack overflow.
   let busy=false,tries=0
   const restoreEditor=()=>{
     if(busy||bootFocus.current==null)return
     const source=document.activeElement
     if(!source?.isContentEditable||!boxes.current.some(box=>box?.contains(source)))return
     const editor=boxes.current[bootFocus.current]?.querySelector('[contenteditable=true][aria-placeholder]')
     if(!editor)return
     if(editor!==source){
       if(++tries>5)return cancel()
       busy=true
       try{editor.focus({preventScroll:true})}finally{busy=false}
     }
     if(document.activeElement===editor)cancel()
   }
   if(bootFocus.current!=null&&window.MutationObserver){
     observer=new window.MutationObserver(restoreEditor)
     observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['contenteditable']})
     document.addEventListener('focusin',restoreEditor,true)
     queueMicrotask(restoreEditor)
   }
   return ()=>{observer?.disconnect();document.removeEventListener('focusin',restoreEditor,true);window.removeEventListener('pointerdown',cancel,true);window.removeEventListener('keydown',cancel,true)}
 },[])
 const initial=useRef(saved.tabs.length>1?saved.tabs[saved.focus]:null)
 const restoring=enabled&&initial.current&&initial.current!==active
 useEffect(()=>{
   if(!enabled||!initial.current)return
   const target=initial.current
   if(target===active){initial.current=null;return}
   if(shown.includes(target)){
     initial.current=null
     activate(target)
     return
   }
   const timer=setTimeout(()=>{initial.current=null;save({tabs,widths,focus})},5000)
   return ()=>clearTimeout(timer)
 },[enabled,active,JSON.stringify(shown)])
 const focus=Math.max(0,Math.min(saved.tabs.length-1,Number(saved.focus)||0))
 const tabs=saved.tabs.map((id,i)=>i===focus?active:shown.includes(id)&&chat(id)?id:active)
 const widths=saved.widths
 const count=tabs.length
 const preview=useSyncExternalStore(subscribeForkPreview,getForkPreview)
 const live=useRef(null)
 useLayoutEffect(()=>{live.current={tabs,focus,group,count}})
 useLayoutEffect(()=>{
   if(!enabled||count===1)return
   return bindForkPreviewRoute((session,workspace,source)=>{
    const x=live.current
    const index=Number.isInteger(source)&&source>=0&&source<x.count?source:resolvePreviewColumn(x.tabs,x.focus,session,workspace,$selectedStoredSessionId.get())
    return index==null?null:{index,count:x.count,group:x.group,owner:x.tabs[index]}
   })
 },[enabled,count,group])
 useEffect(()=>{if(!enabled||restoring)return
   const next={tabs,widths,focus}
   if(JSON.stringify(next)!==JSON.stringify(saved))save(next)
   try{localStorage.setItem(key,JSON.stringify(next))}catch{}
 },[enabled,restoring,key,active,focus,JSON.stringify(tabs),JSON.stringify(widths)])
 const p=enabled&&preview?.group===group&&preview.count===count?preview:null
 const order=p?previewLayout(count,p.index).order:tabs.map((_,i)=>i)
 const change=(next,weights,f)=>{
   closeForkPreview()
   controls()?.columnLayout?.(count,next.length)
   save({tabs:next,widths:norm(weights),focus:f})
   if(next[f]&&next[f]!==active)activate(next[f])
 }
 const close=i=>{
   if(count===1)return
   keys.current.splice(i,1);keys.current.push(serial.current++)
   const keep=(_,j)=>j!==i,n=tabs.filter(keep),w=widths.filter(keep)
   let f=focus>i?focus-1:Math.min(focus,n.length-1)
   if(!n[f]){const other=n.findIndex(Boolean);if(other>=0)f=other;else n[f]=active}
   change(n,w,f)
 }
 const cycle=()=>{
   if(count===3)return change([active],[1],0)
   const extra=shown.find(id=>chat(id)&&!tabs.includes(id))||active
   change([...tabs,extra],Array(count+1).fill(1),focus)
 }
 const hidden=tabs.findIndex((_,i)=>!order.includes(i))
 const weight=i=>i==='P'?widths[hidden]:widths[i]
 const width=i=>count===2&&p?'calc((100% - 352px) * '+weight(i)+')':weight(i)*100+'%'
 const left=i=>'calc(0px + '+order.slice(0,order.indexOf(i)).map(j=>j==='P'&&count===2?'352px':width(j)).concat('0px').join(' + ')+')'
 const position=i=>({position:'absolute',top:0,bottom:0,left:left(i),width:i==='P'&&count===2?'352px':width(i),minWidth:0,overflow:'hidden',display:order.includes(i)?undefined:'none'})
 const multi=enabled&&count>1
 const keys=useRef([0,1,2])
 const serial=useRef(3)
 const pick=i=>{
   if(i===focus||!tabs[i])return
   initial.current=null
   save({tabs,widths,focus:i})
   if(tabs[i]!==active)activate(tabs[i])
 }
 const box=(i,body)=> <div key={keys.current[i]} data-chat-column={i} data-column-focused={i===focus?'true':'false'}
   ref={el=>{boxes.current[i]=el}}
   style={{...position(i),display:'flex',visibility:order.includes(i)?'visible':'hidden',pointerEvents:order.includes(i)?'auto':'none',
     ...(order.includes(i)?{}:{left:0,width:widths[i]*100+'%'})}}
   inert={!order.includes(i)||undefined}
   onPointerDownCapture={e=>{if(!e.target.closest('[data-close-column]'))pick(i)}}
   onFocusCapture={e=>{if(!e.target.closest('[data-close-column]')&&e.target.matches(':focus-visible')&&!e.target.isContentEditable)pick(i)}}>
   {body}
 </div>
 const adjust=(i,diff)=>{
  const w=[...widths],dx=Math.max(.12-w[i],Math.min(w[i+1]-.12,diff))
  w[i]+=dx;w[i+1]-=dx;save({tabs,widths:w,focus})
 }
 const button={WebkitAppRegion:'no-drag',cursor:'pointer',flexShrink:0,padding:'0 6px',fontSize:13}
 const [host,setHost]=useState(null)
 useLayoutEffect(()=>{
   const sync=()=>setHost(document.querySelector('[data-chat-header20]'))
   sync()
   const observer=new window.MutationObserver(()=>{if(!host?.isConnected&&document.querySelector('[data-chat-header20]')!==host)sync()})
   observer.observe(document.body,{subtree:true,childList:true})
   return ()=>observer.disconnect()
 },[host])
 const themeTitle=resolvedMode==='dark'?(ru?'Светлая тема':'Light theme'):(ru?'Тёмная тема':'Dark theme')
 const colTitle=(ru?'Колонки':'Columns')+' '+count+' → '+(count%3+1)
 const actions=enabled&&<div data-column-controls="" style={{display:'flex',alignItems:'center',gap:2,WebkitAppRegion:'no-drag'}} onPointerDown={e=>e.stopPropagation()}>
 <button type="button" className="portal-sidebar-search-toggle" data-chat-action="contrast" title={themeTitle} aria-label={themeTitle} onClick={()=>setMode(resolvedMode==='dark'?'light':'dark')}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9.5"/><path fill="currentColor" d="M12 2.5a9.5 9.5 0 0 0 0 19Z"/></svg></button>
 <button type="button" className="portal-sidebar-search-toggle" data-chat-action="columns" title={colTitle} aria-label={colTitle} onClick={cycle}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="3" width="20" height="18" rx="3"/><path d="M9 3v18M15 3v18"/></svg></button></div>
 const menu=host?createPortal(actions,host):actions
 const overlay=multi&&<div data-chat-columns={count} style={{position:'absolute',inset:0,pointerEvents:'none',zIndex:6}}>
 {!p&&tabs.slice(1).map((_,i)=><div key={'d'+i} role="separator" aria-orientation="vertical" tabIndex={0} data-chat-divider={i} style={{position:'absolute',top:0,bottom:0,left:left(i+1),width:6,marginLeft:-3,cursor:'col-resize',pointerEvents:'auto',borderLeft:'1px solid var(--ui-stroke-primary)'}} onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();adjust(i,e.key==='ArrowLeft'?-.02:.02)}}} onPointerDown={e=>{if(e.button)return;e.preventDefault();const start=e.clientX,size=e.currentTarget.parentElement.clientWidth;const move=e=>adjust(i,(e.clientX-start)/size);const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end)};window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end)}}/>)}
 {p&&<ColumnPreview entry={p} style={position('P')}/>}</div>
 return {menu,overlay,box,multi,tabs,focus,close,enabled,pick}
}
function ColumnPreview({entry,style}){
 const tab=useStore($previewTabs).find(t=>t.id===entry.id)
 const overview=entry.id==='overview20'
 const label=useI18n().locale==='ru'?'Закрыть предпросмотр':'Close preview'
 useLayoutEffect(()=>{
   if(!tab&&!overview){closeForkPreview();return}
   hideOutsidePanel20()
   if(entry.count===2)controls()?.previewWidth?.(352)
 },[entry.id,entry.index,!!tab])
 if(!tab&&!overview)return null
 return <section data-fork-preview={entry.id} style={{...style,display:'flex',flexDirection:'column',pointerEvents:'auto',background:'var(--ui-editor-surface-background)'}}>
 <div style={{display:'flex',alignItems:'center',gap:8,padding:6,minHeight:44,paddingInlineEnd:'max(8px,var(--window-controls-right, 0px))'}}>
 <button type="button" className="fork-close-column" aria-label={label} title={label} onClick={closeForkPreview}>×</button>
 <span className="truncate">{overview?'Обзор':tab.target.label}</span></div>
 <div className="relative min-h-0 flex-1">{overview?<OverviewPane/>:<PreviewPane tabId={tab.id} target={tab.target} sessionId={tab.sessionId} onClose={closeForkPreview}/>}</div></section>
}
