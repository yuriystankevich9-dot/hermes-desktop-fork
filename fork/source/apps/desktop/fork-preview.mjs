export const previewWidth = 352;

export function previewLayout(count, source, width=previewWidth) {
  if (![1,2,3].includes(count) || !Number.isInteger(source) || source<0 || source>=count) return null;
  const order=Array.from({length:count},(_,i)=>i);
  if(count===3) order.splice(source===2?1:source+1,1);
  order.splice(order.indexOf(source)+1,0,'P');
  return {order, extra:count===2?width:0};
}

export function resolvePreviewColumn(tabs, focus, session, workspaceSession, confirmedWorkspace=null) {
  if (!session) return Number.isInteger(focus)&&focus>=0&&focus<tabs.length ? focus : null;
  const named=`session-tile:${session}`;
  if(tabs[focus]===named || tabs[focus]==='workspace'&&session===workspaceSession) return focus;
  const index=tabs.indexOf(named);
  if(index<0 && session===confirmedWorkspace && tabs.includes("workspace"))return tabs.indexOf("workspace");
  return index<0 ? null : index;
}

export function createPreviewWindowSizing(workArea) {
  const snapshots=new WeakMap();
  const unavailable=w=>w.isDestroyed()||w.isFullScreen()||w.isMaximized()||w.isMinimized();
  const events=['unmaximize','leave-full-screen','restore'];
  function release(w,s) {
    snapshots.delete(w);
    for (const event of events) w.removeListener(event,s.flush);
    w.removeListener('closed',s.dispose);
    w.webContents.removeListener('did-start-navigation',s.navigate);
    w.webContents.removeListener('render-process-gone',s.restore);
  }
  function set(w,extra) {
    let s=snapshots.get(w);
    if (!extra) {
      if(!s)return false;
      if(w.isDestroyed()){release(w,s);return false;}
      if(unavailable(w)){s.pending=true;return false;}
      release(w,s); w.setBounds(s.bounds);return true;
    }
    if(w.isDestroyed())return false;
    if(s&&unavailable(w)){s.pending=false;return false;}
    if(unavailable(w))return false;
    const b=s?.bounds??w.getBounds(), work=workArea(b);
    const width=Math.min(work.width,b.width+Math.max(0,Math.round(extra)));
    if(width<=b.width)return false;
    const x=Math.max(work.x,Math.min(b.x,work.x+work.width-width));
    const next={...b,x,width};
    if(!s){
      s={bounds:{...b},last:null,pending:false,
        flush:()=>{if(s.pending)set(w,0)},dispose:()=>release(w,s),restore:()=>set(w,0),
        navigate:(e,url,isInPlace,isMainFrame)=>{if((e.isMainFrame??isMainFrame)&&!(e.isSameDocument??isInPlace))set(w,0)}};
      snapshots.set(w,s);
      for(const event of events)w.on(event,s.flush);
      w.once('closed',s.dispose);
      w.webContents.on('did-start-navigation',s.navigate);
      w.webContents.on('render-process-gone',s.restore);
    }
    s.pending=false;
    if(s.last?.x===x && s.last?.width===width)return false;
    s.last=next;w.setBounds(next);return true;
  }
  return {set, original:w=>snapshots.has(w)?{...snapshots.get(w).bounds}:undefined};
}

let route=null, active=null;
const listeners=new Set();
function publish(next){active=next;for(const listener of listeners)listener();}
export const getForkPreview=()=>active;
export const subscribeForkPreview=fn=>{listeners.add(fn);return ()=>listeners.delete(fn)};
export function bindForkPreviewRoute(fn){
  route=fn;
  return ()=>{if(route===fn){route=null;closeForkPreview()}};
}
export const routeForkPreview=(session,workspaceSession,index)=>route?.(session,workspaceSession,index)??null;
export function closeForkPreview(){
  if(!active)return;
  const previous=active;publish(null);previous.close(previous.id);
  globalThis.window?.hermesDesktop?.windowControls?.previewWidth?.(0);
}
export function mountForkPreview(route,id,close){publish({...route,id,close})}
