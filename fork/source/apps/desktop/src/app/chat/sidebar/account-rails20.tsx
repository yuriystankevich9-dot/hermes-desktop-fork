import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'

// The account plugin owns the labels, account actions and menus. Enhance only its headings.
export function AccountRails({children}:{children:ReactNode}){
  const root=useRef<HTMLDivElement>(null)
  const [height,setHeight]=useState(()=>Number(localStorage.getItem('fork20.railHeight'))||0)
  const drag=useRef<{y:number,height:number}|null>(null)
  const resize=(h:number)=>{
    const next=h===0?0:Math.max(46,Math.min(Math.round(h),Math.floor(window.innerHeight*.55)))
    setHeight(next)
    localStorage.setItem('fork20.railHeight',String(next))
  }
  useLayoutEffect(()=>{
    const node=root.current!
    let raf=0
    const observed=new Set<Element>()
    const watch=new ResizeObserver(schedule)
    function align(){
      raf=0
      const editor=[...document.querySelectorAll<HTMLElement>('[data-chat-column][data-column-focused=true] [data-slot="composer-surface"],[data-slot="composer-surface"]')]
        .filter(el=>el.offsetWidth&&getComputedStyle(el).visibility==='visible')
        .sort((a,b)=>Number(!!b.closest('[data-column-focused=true]'))-Number(!!a.closest('[data-column-focused=true]')))[0]
      const rail=node.querySelector<HTMLElement>('[data-account-rail]')
      const parent=node.parentElement
      const targets=new Set<Element>([node,...[editor,rail,parent].filter((x):x is HTMLElement=>!!x)])
      for(const el of observed)if(!targets.has(el)){watch.unobserve(el);observed.delete(el)}
      for(const el of targets)if(!observed.has(el)){observed.add(el);watch.observe(el)}
      if(!rail||!parent)return
      const bottom=editor?.getBoundingClientRect().bottom
      const last=[...rail.querySelectorAll<HTMLElement>('button[aria-pressed],[data-group-key]')].filter(el=>el.offsetHeight).pop()
      const pad=last?Math.max(0,Math.round(rail.getBoundingClientRect().bottom-last.getBoundingClientRect().bottom)):0
      const offset=bottom?Math.max(0,Math.round(parent.getBoundingClientRect().bottom-bottom-pad-parseFloat(getComputedStyle(parent).paddingBottom))):0
      const limit=Math.max(0,parent.clientHeight-160-node.offsetHeight)
      node.style.marginBottom=Math.min(offset,limit)+'px'
      const grip=node.querySelector<HTMLElement>('[data-rail-grip]')
      if(grip)grip.setAttribute('aria-valuenow',String(node.offsetHeight))
    }
    function schedule(){if(!raf)raf=requestAnimationFrame(align)}
    const changes=new MutationObserver(schedule)
    changes.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-expanded','data-column-focused']})
    window.addEventListener('resize',schedule)
    schedule()
    return ()=>{watch.disconnect();changes.disconnect();cancelAnimationFrame(raf);window.removeEventListener('resize',schedule)}
  },[])
  useLayoutEffect(()=>{
    const node=root.current!
    function sync(){
      for(const group of node.querySelectorAll<HTMLElement>('[data-account-rail] > [role="group"]')){
        const label=group.firstElementChild as HTMLElement|null
        if(!label||!label.nextElementSibling)continue
        const key='fork20.accountGroup.'+group.getAttribute('aria-label')
        if(label.dataset.groupKey===key)continue
        label.dataset.groupKey=key
        label.setAttribute('role','button')
        label.tabIndex=0
        let expanded=true
        try{expanded=localStorage.getItem(key)!=='closed'}catch{}
        label.setAttribute('aria-expanded',String(expanded))
      }
    }
    function toggle(event:Event){
      if(!(event.target instanceof Element))return
      const label=event.target.closest<HTMLElement>('[data-group-key]')
      if(!label||!node.contains(label))return
      if(event instanceof KeyboardEvent && (event.repeat||![' ','Enter'].includes(event.key)))return
      event.preventDefault()
      const expanded=label.getAttribute('aria-expanded')!=='true'
      label.setAttribute('aria-expanded',String(expanded))
      try{localStorage.setItem(label.dataset.groupKey!,expanded?'open':'closed')}catch{}
    }
    const observer=new MutationObserver(sync)
    sync()
    observer.observe(node,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']})
    node.addEventListener('click',toggle)
    node.addEventListener('keydown',toggle)
    return ()=>{observer.disconnect();node.removeEventListener('click',toggle);node.removeEventListener('keydown',toggle)}
  },[])
  return <div ref={root} className="fork-account-rails" style={{height:height?'min('+height+'px, 55vh)':undefined}}>
    <div role="separator" aria-label="Высота аккаунтов" aria-orientation="horizontal" tabIndex={0} data-rail-grip="" title="Потяните для изменения высоты · Двойной щелчок — сброс"
      onDoubleClick={()=>resize(0)}
      onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();resize(root.current!.offsetHeight+(e.key==='ArrowUp'?12:-12))}}}
      onPointerDown={e=>{if(e.button)return;e.preventDefault();drag.current={y:e.clientY,height:root.current!.offsetHeight};e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(drag.current&&e.currentTarget.hasPointerCapture(e.pointerId))resize(Math.max(46,drag.current.height+drag.current.y-e.clientY))}}
      onLostPointerCapture={()=>{drag.current=null}}><span/></div>
    <div className="fork-account-scroll">{children}</div>
  </div>
}
