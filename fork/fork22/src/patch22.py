"""Apply reviewed fixes to the 1.08.22 build: always rebuilt from the untouched originals in orig/.
Exact-count replace, node --check / py_compile, SHA-256, atomic swap. Re-running changes nothing.
Usage: python -I patch22.py [--check] [--root DIR]"""
import hashlib, json, os, subprocess, sys
from pathlib import Path

ROOT = Path(sys.argv[sys.argv.index('--root') + 1] if '--root' in sys.argv else 'B:/Hermes/1.08.22')
KEEP = Path(__file__).resolve().parent
NODE = 'B:/Hermes/tools/node-26.15.1-win32-x64/node.exe'
DIST = 'resources/app.asar.unpacked/dist/'
MAIN = DIST + 'assets/main-D_iDMdca.js'
SHELL = DIST + 'electron-chunk-main-CPQSVAVI.mjs'
STORE = DIST + 'assets/storage-Vc8Pby67.js'
CSS = DIST + 'assets/main-2I9pqjd_.css'
EMBEDS = DIST + 'assets/embeds-gHfQdWAE.js'
PONY = 'resources/agent-payload/hermes-agent/agent/fork_ponytail.py'

LIMITS = (KEEP / 'limits22.mjs').read_text('utf8').replace('\nexport ', '\n')
LIMITS_CSS = (KEEP / 'limits22.css').read_text('utf8')

PULSE_RING = '.pulse18 [data-pulse-node]>.pulse18-line:before{'
# Profile headers expose either the name alone or “name · gateway”; chat counts are separate.
HERMES_CARD = '.portal-sidebar [data-slot=agent-group]:is([aria-label="Hermes" i],[aria-label^="Hermes · " i])>[data-slot=agent-heading]'

RAIL_CSS = (KEEP / 'rail22.css').read_text('utf8')
RAIL_RING = ('.lim22::before,.vps21-row::before,'
             '.fork-account-rails [data-account-rail] [data-group-key][aria-expanded=false]::after,'
             '.fork-account-rails [data-account-rail] [data-group-key][aria-expanded=true]+* button[aria-pressed=true]::after,')
RAIL_JS = (KEEP / 'rail22.mjs').read_text('utf8').replace('export ', '').strip()


def original_span(rel, start, end):
    text = (KEEP / 'orig' / rel).read_text('utf8')
    if text.count(start) != 1 or text.count(end) != 1:
        raise ValueError(f'Unexpected VPS anchors in {rel}')
    return text[text.index(start):text.index(end, text.index(start))].strip()


OLD_VPS = original_span(MAIN, 'const delay = doc => !doc.hidden && doc.hasFocus()',
                        'return makeVpsMetrics(Q,Z,Js,q,K)})();')
OLD_VPS_CSS = original_span(CSS, '/* Claude VPS graphs / 1.08.21 */',
                            '[data-pane-hidden]{content-visibility:hidden}')

# (id, file, old, new, why); every `old` must occur exactly once in the original
FIXES = [
    ('switch-hidden-layout', MAIN,
     't=xdt(R.current,ke.current,e?.clientHeight??0,{settled:B.current,target:U.current})',
     't=R.current==null?null:xdt(R.current,ke.current,e?.clientHeight??0,{settled:B.current,target:U.current})',
     'the anchor is null on most commits, yet clientHeight was read first and laid out the chat being hidden'),
    ('rail-hidden-layout', MAIN,
     '.filter(e=>e.offsetWidth&&getComputedStyle(e).visibility===`visible`)',
     '.filter(e=>!e.closest(`[data-pane-hidden],[data-chat-column][inert]`)&&e.offsetWidth&&getComputedStyle(e).visibility===`visible`)',
     'offsetWidth on a composer in a hidden tab forces layout of that whole tab; it was dropped by visibility anyway'),

    # ---- columns
    ('col-one-tree-shape', MAIN,
     'if(!h.enabled){let n;return t[9]===e?',
     'if(!n.panes.includes(`workspace`)||n.minimized){let n;return t[9]===e?',
     'a non-chat tab / narrow window / edit mode swapped the root element and rebuilt every chat of the zone'),
    ('col-stable-context', MAIN,
     'let g=h.tabs.length,_=h.menu,v;t[11]!==h||t[12]!==g||t[13]!==n||t[14]!==e?(v=h.tabs.map((t,r)=>h.box(r,(0,Z.jsx)(Sa.Provider,{value:{index:r,count:g,focused:r===h.focus,close:()=>h.close(r)},children:(0,Z.jsx)(Qln,{...e,mirror:g>1,focusedView:r===h.focus,node:{...n,active:t},leftEdge:e.leftEdge&&r===0,rightEdge:e.rightEdge&&r===g-1})}))),t[11]=h,t[12]=g,t[13]=n,t[14]=e,t[15]=v):v=t[15];let y;return t[16]!==h.menu||t[17]!==h.overlay||t[18]!==g||t[19]!==v?(y=(0,Z.jsxs)(`div`,{"data-fork-layout":g,className:`relative flex min-w-0 min-h-0 flex-1 overflow-hidden`,children:[_,v,h.overlay]}),t[16]=h.menu,t[17]=h.overlay,t[18]=g,t[19]=v,t[20]=y):y=t[20],y}function Qln({mirror:e=!1,focusedView:t=!0,node:n,',
     'let g=h.tabs.length,v=h.enabled;return(0,Z.jsxs)(`div`,{"data-fork-layout":v?g:void 0,className:`relative flex min-w-0 min-h-0 flex-1 overflow-hidden`,children:[h.menu,h.tabs.map((t,r)=>(v||r===h.focus)&&h.box(r,(0,Z.jsx)(Col22,{on:v,index:r,count:g,focused:r===h.focus,close:h.close,children:(0,Z.jsx)(Qln,v?{...e,mirror:g>1,focusedView:r===h.focus,taken:h.tabs,node:{...n,active:t},leftEdge:e.leftEdge&&r===0,rightEdge:e.rightEdge&&r===g-1}:e)}))),h.overlay]})}function Col22({on:e,index:t,count:n,focused:r,close:i,children:a}){let o=(0,Q.useRef)(i);o.current=i;let s=(0,Q.useMemo)(()=>e?{index:t,count:n,focused:r,close:()=>o.current(t)}:null,[e,t,n,r]);return(0,Z.jsx)(Sa.Provider,{value:s,children:a})}function Qln({mirror:e=!1,focusedView:t=!0,taken:cols22,node:n,',
     'a fresh context object per render re-rendered every mounted chat of every column'),
    ('col-box-attrs', MAIN,
     '(0,Z.jsx)(`div`,{"data-chat-column":e,"data-column-focused":e===g?`true`:`false`,ref:t=>{p.current[e]=t}',
     '(0,Z.jsx)(`div`,{"data-chat-column":d?e:void 0,"data-column-focused":d?e===g?`true`:`false`:void 0,ref:t=>{p.current[e]=t}',
     'part of col-one-tree-shape: a non-chat page is not a chat column'),
    ('col-box-style', MAIN,
     '...C.includes(e)?{}:{left:0,width:v[e]*100+`%`}},inert:',
     '...d?C.includes(e)?{}:{left:0,width:v[e]*100+`%`,contentVisibility:`hidden`}:{left:0,width:`100%`}},inert:',
     'part of col-one-tree-shape; the column covered by a preview was still laid out on every change'),
    ('col-parked-elsewhere', MAIN,
     're[e]?.lifecycle===`parked`).map(e=>e.slice(13))',
     're[e]?.lifecycle===`parked`&&!cols22?.includes(e)).map(e=>e.slice(13))',
     'a chat visible in another column was published as parked, so its transcript could be evicted'),
    ('col-remember-focused', MAIN,
     '(0,Q.useEffect)(()=>{F&&wee(P,F)},[F,P])',
     '(0,Q.useEffect)(()=>{t&&F&&wee(P,F)},[t,F,P])',
     'unfocused columns overwrote the remembered active tab of the workspace'),
    ('col-restore-tabs', MAIN,
     'm=(0,Q.useRef)(l.tabs.length>1?l.tabs[l.focus]:null),h=d&&m.current&&m.current!==n;',
     'm=(0,Q.useRef)(l.tabs.length>1?l.tabs[l.focus]:null),boot22=(0,Q.useRef)(l.tabs.length>1),h=d&&m.current&&m.current!==n;(0,Q.useEffect)(()=>{if(!d||!boot22.current)return;if(l.tabs.every(e=>t.includes(e))){boot22.current=!1;return}let e=setTimeout(()=>{boot22.current=!1,u(e=>({...e}))},5e3);return()=>clearTimeout(e)},[d,JSON.stringify(t)]);',
     'at start a tab that had not come back yet was replaced by the active one and saved that way'),
    ('col-restore-tabs-keep', MAIN,
     '_=l.tabs.map((e,r)=>r===g?n:t.includes(e)&&U9(e)?e:n)',
     '_=l.tabs.map((e,r)=>r===g?n:(boot22.current||t.includes(e))&&U9(e)?e:n)',
     'part of col-restore-tabs'),
    ('col-3to1-keeps-chat', MAIN,
     'E=()=>{if(y===3)return w([n],[1],0);',
     'E=()=>{if(y===3)return N.current=[N.current[g],...N.current.filter((e,t)=>t!==g)],w([n],[1],0);',
     '3->1 kept the first column element and rebuilt the active chat inside it'),
    ('col-drag-styles', MAIN,
     'n[e]+=r,n[e+1]-=r,u({tabs:_,widths:n,focus:g})}',
     'n[e]+=r,n[e+1]-=r;if(!i)return u({tabs:_,widths:n,focus:g});if(!p.current[e+1])return;let a=n.slice(0,e+1).reduce((e,t)=>e+t,0)*100+`%`;p.current[e].style.width=n[e]*100+`%`,Object.assign(p.current[e+1].style,{left:a,width:n[e+1]*100+`%`}),i.style.left=a}',
     'a divider drag re-rendered all columns and wrote localStorage on every pointermove'),
    ('col-drag-styles-arg', MAIN,
     'L=(e,t)=>{let n=[...v],r=Math.max(.12-n[e]',
     'L=(e,t,i)=>{let n=[...v],r=Math.max(.12-n[e]',
     'part of col-drag-styles'),
    ('col-drag-frame', MAIN,
     'let n=e.clientX,r=e.currentTarget.parentElement.clientWidth,i=e=>L(t,(e.clientX-n)/r),a=()=>{window.removeEventListener(`pointermove`,i)',
     'let n=e.clientX,r=e.currentTarget.parentElement.clientWidth,o=e.currentTarget,s=0,c=0,i=e=>{c=(e.clientX-n)/r,s||=requestAnimationFrame(()=>{s=0,L(t,c,o)})},a=()=>{cancelAnimationFrame(s),L(t,c,o),L(t,c),window.removeEventListener(`pointermove`,i)',
     'part of col-drag-styles: one style write per frame, one save at the end'),
    ('col-host-observer', MAIN,
     '(0,Q.useLayoutEffect)(()=>{let e=()=>z(document.querySelector(`[data-chat-header20]`));',
     '(0,Q.useLayoutEffect)(()=>{if(!d)return;let e=()=>z(document.querySelector(`[data-chat-header20]`));',
     'every zone (sessions, files, terminal...) kept its own body-wide observer for a header only chats use'),
    ('col-host-observer-deps', MAIN,
     't.observe(document.body,{subtree:!0,childList:!0}),()=>t.disconnect()},[R])',
     't.observe(document.body,{subtree:!0,childList:!0}),()=>t.disconnect()},[R,d])',
     'part of col-host-observer'),
    ('col-bootfocus-deadline', MAIN,
     'document.addEventListener(`focusin`,n,!0),queueMicrotask(n))',
     'document.addEventListener(`focusin`,n,!0),queueMicrotask(n),setTimeout(t,3e4))',
     'without a click or key the start-up focus observer watched the whole page forever'),

    # ---- window frame while a preview is open
    ('preview-keeps-moves', SHELL,
     'o(i,"release");function s(a,l){let c=t.get(a);',
     'o(i,"release");function q22(a,c){let l=c.last;if(!l)return c.bounds;let u=n(a)?a.getNormalBounds():a.getBounds(),d=(y,w)=>Math.abs(y-w)<3;return{x:d(u.x,l.x)?c.bounds.x:u.x,y:d(u.y,l.y)?c.bounds.y:u.y,width:d(u.width,l.width)?c.bounds.width:Math.max(640,u.width-l.width+c.bounds.width),height:d(u.height,l.height)?c.bounds.height:u.height}}function s(a,l){let c=t.get(a);',
     'closing a preview put the window back where it stood before the preview, even if it had been moved or resized since'),
    ('preview-keeps-moves-close', SHELL,
     '(i(a,c),a.setBounds(c.bounds),!0)',
     '(l=q22(a,c),i(a,c),a.setBounds(l),!0)',
     'part of preview-keeps-moves'),
    ('preview-keeps-moves-grow', SHELL,
     'let u=c?.bounds??a.getBounds(),d=e(u),p=Math.min(d.width,',
     'let u=c?q22(a,c):a.getBounds(),d=e(u),p=Math.min(d.width,',
     'part of preview-keeps-moves'),
    ('preview-keeps-moves-last', SHELL,
     'return c.pending=!1,c.last?.x===f&&c.last?.width===p?!1:(c.last=h,a.setBounds(h),!0)}',
     'let b=c.last;return c.pending=!1,c.bounds={...u},c.last=h,b?.x===f&&b?.width===p?!1:(a.setBounds(h),!0)}',
     'part of preview-keeps-moves'),
    ('preview-keeps-moves-saved', SHELL,
     'original:o(a=>t.has(a)?{...t.get(a).bounds}:void 0,"original")',
     'original:o(a=>t.has(a)?{...q22(a,t.get(a))}:void 0,"original")',
     'part of preview-keeps-moves: the position saved for the next start had the same flaw'),

    # ---- account rail
    ('rail-skip-stream', MAIN,
     'let s=new MutationObserver(o);return s.observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:[`aria-expanded`,`data-column-focused`]}),window.addEventListener(`resize`,o)',
     'let s=new MutationObserver(e=>{e.some(e=>e.type!==`childList`||!e.target.closest?.(`[data-slot=aui_thread-viewport]`))&&o()});return s.observe(document.body,{subtree:!0,childList:!0,attributes:!0,attributeFilter:[`aria-expanded`,`data-column-focused`,`data-pane-hidden`]}),window.addEventListener(`resize`,o)',
     'every streamed token re-measured the rail and the composers: a forced layout on each frame of a reply'),
    ('rail-drag-save', MAIN,
     'r(t),localStorage.setItem(`fork20.railHeight`,String(t))};',
     'r(t),i.current?i.current.last=t:localStorage.setItem(`fork22.railHeight`,String(t))};',
     'localStorage was written on every pointermove of the grip'),
    ('rail-drag-save-end', MAIN,
     'onLostPointerCapture:()=>{i.current=null},children:(0,Z.jsx)(`span`,{})})',
     'onLostPointerCapture:()=>{i.current?.last!=null&&localStorage.setItem(`fork22.railHeight`,String(i.current.last)),i.current=null},children:(0,Z.jsx)(`span`,{})})',
     'part of rail-drag-save'),
    ('rail-auto-key', MAIN,
     'Number(localStorage.getItem(`fork20.railHeight`))',
     'Number(localStorage.getItem(`fork22.railHeight`))',
     'auto height asked by the user: a new key, so a height dragged in an older build does not freeze the rails'),
    ('rail-auto-cap', MAIN,
     'style:{height:n?`min(`+n+`px, 55vh)`:void 0}',
     'style:{maxHeight:n?`min(`+n+`px, 55vh)`:void 0}',
     'a dragged height is a limit: a folded group gives its space to the chat list instead of leaving a hole'),
    ('rail-auto-title', MAIN,
     'title:`Потяните для изменения высоты · Двойной щелчок — сброс`,onDoubleClick:()=>a(0)',
     'title:`Потяните для изменения высоты · Двойной щелчок — автовысота`,onDoubleClick:()=>a(0)',
     'part of rail-auto-key'),
    ('rail-auto-click', MAIN,
     'i.current&&e.currentTarget.hasPointerCapture(e.pointerId)&&a(Math.max(46,',
     'i.current&&e.currentTarget.hasPointerCapture(e.pointerId)&&(i.current.last!=null||Math.abs(e.clientY-i.current.y)>3)&&a(Math.max(46,',
     'a click on the grip with a slight shift of the hand must not switch auto height off'),

    # ---- gateway client (same defect in stock)
    ('model-switch-attach', STORE,
     'ti=new Set([`prompt.submit`,`approval.respond`,',
     'ti=new Set([`config.set`,`prompt.submit`,`approval.respond`,',
     'a model switch in a chat this connection had not resumed yet failed with "Session revision unavailable"; a prompt attaches first, now this does too'),

    # ---- TeamPulse
    ('pulse-narrow-state', MAIN,
     'function f5(){let{locale:e}=K(),t=e===`en`,n=t2t[t?`en`:`ru`],r=dg(),i=q(qce),a=q(qd),',
     'var P22i,P22o={},P22l=e=>qd.listen(e),P22v=()=>{let e=qd.get();if(e===P22i)return P22o;P22i=e;let t={},n=Object.keys(e).length!==Object.keys(P22o).length;for(let r in e){let i=e[r]??{},a=i.busy||i.turnLive||i.awaitingResponse?i.messages?.at(-1)?.parts?.findLast(e=>e.type===`tool-call`&&!e.completedAt&&!e.interrupted&&e.result===void 0):void 0,o={storedSessionId:i.storedSessionId,busy:i.busy,turnLive:i.turnLive,awaitingResponse:i.awaitingResponse,needsInput:i.needsInput,title:i.title,model:i.model,turnStartedAt:i.turnStartedAt,tool:a?.toolName,toolId:a?.toolCallId,toolAt:a?.timestamp},s=P22o[r];s&&Object.keys(o).every(e=>Object.is(o[e],s[e]))?t[r]=s:(o.messages=a?[{parts:[a]}]:void 0,t[r]=o,n=!0)}return n?P22o=t:P22o};function f5(){let{locale:e}=K(),t=e===`en`,n=t2t[t?`en`:`ru`],r=dg(),i=q(qce),a=Q.useSyncExternalStore(P22l,P22v),',
     'the panel subscribed to whole chat states, so it rebuilt and re-rendered on every streamed chunk of every chat; now only when a field it shows changes'),
    ('pulse-needs-input', MAIN,
     'f=n?.needsInput?`needs-input`:d?`tool`:',
     'f=n?.needsInput||a===`needs-input`?`needs-input`:d?`tool`:',
     'a chat waiting for a permission showed "tool" while the sidebar already said it waits for the user'),
    ('pulse-tool-time', MAIN,
     'start:d?.startedAt??n?.turnStartedAt',
     'start:d?.timestamp?d.timestamp*1e3:n?.turnStartedAt',
     'tool parts have no startedAt, so the time next to a tool was the time of the whole turn'),
    ('pulse-status-kept', MAIN,
     '[e.unknownInitiator?n.unknownInitiator:U(e),te(e)]',
     '[U(e),te(e),e.unknownInitiator&&` · ${n.unknownInitiator}`]',
     '"unknown initiator" replaced the status; HANDOFF wants the initiator marked unknown, so both are shown'),
    ('pulse-one-flow-dot', MAIN,
     't>0&&[`working`,`tool`].includes(e.status)&&B(`i`,{"aria-hidden":!0,className:`pulse18-flow`}),t>0&&[`working`,`tool`].includes(e.status)&&B(`i`,{"aria-hidden":!0,className:`pulse18-flow`}),',
     't>0&&[`working`,`tool`].includes(e.status)&&B(`i`,{"aria-hidden":!0,className:`pulse18-flow`}),',
     'two identical endless animations on top of each other'),
    ('pulse-ollama-name', MAIN,
     '.replace(/:(?:free|beta|thinking)$/i,``)',
     '.replace(/:(?:[0-9][^:/]*|free|beta|thinking|latest|cloud|instruct)$/i,``)',
     'llama3.1:8b was shown as "8b"'),
    ('pulse-poll-quiet', MAIN,
     'let e=!1,t,n=async()=>{let r;try{r=await window.hermesDesktop.teamPulse()}catch{r=null}e||(O({scope:A,rows:r?.filter(e=>e.board),available:!!r&&!r.some(e=>e.boardUnavailable)}),t=window.setTimeout(n,5e3))};return n(),()=>{e=!0,clearTimeout(t)}},[k,A]);',
     'let e=!1,t,i=!1,n=async()=>{if(i||document.hidden)return;i=!0,clearTimeout(t);let r;try{r=await window.hermesDesktop.teamPulse()}catch{r=null}if(i=!1,e)return;let a={scope:A,rows:r?.filter(e=>e.board),available:!!r&&!r.some(e=>e.boardUnavailable)};O(e=>JSON.stringify(e)===JSON.stringify(a)?e:a),t=window.setTimeout(n,5e3)};return document.addEventListener(`visibilitychange`,n),n(),()=>{e=!0,clearTimeout(t),document.removeEventListener(`visibilitychange`,n)}},[k,A]);',
     'the panel re-rendered every 5 s with unchanged boards and kept polling while the window was hidden'),
    ('pulse-drag', MAIN,
     'H(_+(e.key===`ArrowUp`?6:-6)))},onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId),e.currentTarget.dataset.origin=String(_+e.clientY)},onPointerMove:e=>{e.currentTarget.hasPointerCapture(e.pointerId)&&H(Number(e.currentTarget.dataset.origin)-e.clientY)},',
     'H(e.currentTarget.parentElement.offsetHeight+(e.key===`ArrowUp`?6:-6)))},onPointerDown:e=>{let t=e.currentTarget;t.setPointerCapture(e.pointerId),t.dataset.origin=String(t.parentElement.offsetHeight+e.clientY),t.dataset.y=String(e.clientY),delete t.dataset.last},onPointerMove:e=>{let t=e.currentTarget,n=t.dataset;if(t.hasPointerCapture(e.pointerId)&&(n.last||Math.abs(e.clientY-n.y)>3)){let t=Q0t(Math.max(94,n.origin-e.clientY));v(t),n.last=String(t)}},',
     'the grip now starts from the height on screen, and a slight shift during a click is not a drag'),
    ('pulse-auto-key', MAIN,
     'var Z0t=`pulse.height.20`,Q0t=e=>Math.min(800,Math.max(94,e)),',
     'var Q0t=e=>e?Math.min(4e3,Math.max(94,e)):0,',
     'auto height asked by the user: 0 is auto and the CSS does the rest'),
    ('pulse-auto-start', MAIN,
     'Q0t(Number(localStorage.getItem(Z0t))||230)',
     '0',
     'a stored height (347 px, 4.5 cards) kept auto off for good; a dragged height is now temporary'),
    ('pulse-auto-grip', MAIN,
     'style:{"--pulse-height":`${_}px`},children:[B(`div`,{role:`separator`,"aria-label":n.height,"aria-orientation":`horizontal`,"aria-valuenow":_,',
     'style:{"--pulse-height":_?`${_}px`:void 0},children:[B(`div`,{role:`separator`,"aria-label":n.height,title:t?`Drag to change the height · Double-click: auto height`:`Потяните для изменения высоты · Двойной щелчок — автовысота`,"aria-orientation":`horizontal`,"aria-valuenow":_||94,"aria-valuetext":_?void 0:t?`auto`:`авто`,',
     'part of pulse-auto-key'),
    ('pulse-auto-max', MAIN,
     '"aria-valuemax":800,',
     '"aria-valuemax":4e3,',
     'in a tall window auto height goes over 800 px, and the first drag made the block jump down to the old cap'),
    ('pulse-auto-reset', MAIN,
     'onDoubleClick:()=>H(230),',
     'onDoubleClick:()=>H(0),',
     'part of pulse-auto-key'),
    ('pulse-auto-cards', MAIN,
     'let B=Z.jsx,V=Z.jsxs,H=e=>{let t=Q0t(e);v(t),localStorage.setItem(Z0t,String(t))},',
     'Q.useLayoutEffect(()=>v(0),[z.size]);let B=Z.jsx,V=Z.jsxs,H=e=>v(Q0t(e)),',
     'a card that appears or goes returns auto height, so a dragged limit never hides a new card'),

    # ---- Ponytail switch and filter
    ('ponytail-bad-file', SHELL,
     'catch(i){if(i.code==="ENOENT")return!0;throw i}});N.handle("hermes:team-pulse"',
     'catch(i){if(i.code==="ENOENT")return!0;if(!i.code)return!1;throw i}});N.handle("hermes:team-pulse"',
     'a damaged settings file locked the switch for good; the agent already reads such a file as off'),
    ('ponytail-block', PONY,
     r"\[hermes-ponytail:begin\]\n.*?\n\[hermes-ponytail:end\]', re.S)",
     r"\[hermes-ponytail:begin\]\n(?:(?!\[hermes-ponytail:begin\]).)*?\n\[hermes-ponytail:end\]', re.S)",
     'on local models user text after a quoted marker was deleted, and unclosed markers made the scan quadratic'),
    ('ponytail-off-text', PONY,
     'for context in sorted(_legacy,key=len,reverse=True):',
     "for context in sorted(_legacy - {'PONYTAIL MODE OFF'},key=len,reverse=True):  # OFF carries no rules and may be the user's own text",
     'user text ending with "PONYTAIL MODE OFF" lost that line'),
    ('ponytail-profile-home', PONY,
     'from hermes_constants import get_process_hermes_home',
     'from hermes_constants import get_default_hermes_root',
     'the window saves the switch in the root home, but a process of a named profile looked in its own home and stayed on'),
    ('ponytail-profile-home-path', PONY,
     "path = get_process_hermes_home() / 'fork-1.08.20-ponytail.json'",
     "path = get_default_hermes_root() / 'fork-1.08.20-ponytail.json'",
     'part of ponytail-profile-home'),

    # ---- hidden tabs were laid out again on every switch (content-visibility:hidden is undone by a geometry read inside)
    ('switch-scroll-baseline', MAIN,
     '(0,Q.useEffect)(()=>{let t=e.current;if(!t)return;let n=0,a=!1,u=e=>{n=e,a=!0},d=window.requestAnimationFrame(()=>{a||u(t.scrollTop)})',
     '(0,Q.useEffect)(()=>{if(!n)return;{let t=e.current;if(!t)return;let n=0,a=!1,u=e=>{n=e,a=!0},d=window.requestAnimationFrame(()=>{a||u(t.scrollTop)})',
     'the chat that had just been hidden re-armed its scroll listeners and read scrollTop: a full layout of a hidden chat'),
    ('switch-scroll-baseline-end', MAIN,
     't.removeEventListener(`touchstart`,S),t.removeEventListener(`touchmove`,C)}},[_,r,o,c,s,i,m,l,e,f,y,b]),{showNewer:y}}',
     't.removeEventListener(`touchstart`,S),t.removeEventListener(`touchmove`,C)}}},[_,r,o,c,s,i,m,l,e,f,y,b,n]),{showNewer:y}}',
     'part of switch-scroll-baseline'),
    ('switch-focus-selection', EMBEDS,
     'e.focus({preventScroll:!0}),n||ce(e)}',
     'n||t?.removeAllRanges(),e.focus({preventScroll:!0}),n||ce(e)}',
     'focus() moved the caret out of the tab that had just been hidden and laid out every hidden tab; the caret is placed anew right after'),

    # ---- limits table in the left rail, above the load graphs (asked by the user)
    ('limits-module', MAIN,
     'const VpsMetrics21=(()=>{',
     'const Limits22=(()=>{\n' + LIMITS + '\nreturn makeLimits(Q,Z,Js,q,K,gg,ag,Od)})();const VpsMetrics21=(()=>{',
     'subscription limits, Codex above Claude: the numbers of the status bar dropdowns and the account rail, which stay where they are'),
    ('limits-place', MAIN,
     'children:[(0,Z.jsx)(VpsMetrics21,{}),r,ce,ue]',
     'children:[(0,Z.jsx)(Limits22,{}),(0,Z.jsx)(VpsMetrics21,{}),r,ce,ue]',
     'part of limits-module'),
    ('limits-style', CSS,
     '/* Claude VPS graphs / 1.08.21 */',
     LIMITS_CSS + '\n/* Claude VPS graphs / 1.08.21 */',
     'part of limits-module'),
    ('hermes-card-rgb', CSS, PULSE_RING,
     '@media(forced-colors:none){' + HERMES_CARD +
     '{--portal-agent-card-rule:transparent!important;&>.portal-agent-outline{visibility:hidden}}}' +
     HERMES_CARD + '::after,' + PULSE_RING,
     'Use the static TeamPulse ring instead of the Hermes heading outline and its blue SVG; keep keyboard focus'),
    ('rail-rings', CSS, PULSE_RING, RAIL_RING + PULSE_RING,
     'Static TeamPulse ring on the limit and VPS plates, folded provider, or its selected child.'),
    ('rail-layout', CSS, OLD_VPS_CSS, RAIL_CSS.strip(),
     'Match three-line TeamPulse plates and indent accounts without losing the compact grid.'),
    ('rail-graphs', MAIN, OLD_VPS, RAIL_JS,
     'Tenths and TT Monitor plots on a real minute timeline, same telemetry RPC and schedule.'),
    ('rail-graphs-theme', MAIN, 'return makeVpsMetrics(Q,Z,Js,q,K)})();', 'return makeVpsMetrics(Q,Z,Js,q,K,pE)})();',
     'part of rail-graphs: the plot palette follows the rendered light or dark theme'),
]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def syntax_error(path, data):
    probe = KEEP / ('probe' + ('.mjs' if path.suffix in ('.js', '.mjs') else path.suffix))
    probe.write_bytes(data)
    try:
        if probe.suffix == '.mjs':
            r = subprocess.run([NODE, '--check', str(probe)], capture_output=True, encoding='utf8')
            return r.stderr[-600:] if r.returncode else ''
        if probe.suffix == '.py':
            compile(data, str(path), 'exec')
        return ''
    except SyntaxError as e:
        return str(e)
    finally:
        probe.unlink()


def main():
    check = '--check' in sys.argv
    manifest_path = KEEP / 'patch-manifest.json'
    manifest = json.loads(manifest_path.read_text('utf8')) if manifest_path.exists() else {}
    for rel in dict.fromkeys(f[1] for f in FIXES):
        path, backup = ROOT / rel, KEEP / 'orig' / rel
        now = path.read_bytes()
        orig = backup.read_bytes() if backup.exists() else now
        known = {sha(orig), manifest.get(rel, {}).get('now')}
        if sha(now) not in known:
            sys.exit(f'ABORT {rel}: changed by someone else ({sha(now)[:12]})')
        text, bad = orig.decode('utf8'), []
        for fid, frel, old, new, _ in FIXES:
            if frel != rel:
                continue
            if text.count(old) != 1:
                bad.append(f'{fid}: x{text.count(old)}')
                continue
            text = text.replace(old, new)
        if bad:
            sys.exit(f'ABORT {rel}: ' + '; '.join(bad))
        data = text.encode('utf8')
        ids = [f[0] for f in FIXES if f[1] == rel]
        if data == now:
            print('up to date', rel, len(ids), 'fixes', sha(now)[:12])
            continue
        err = syntax_error(path, data)
        if err:
            sys.exit(f'ABORT {rel} syntax: {err}')
        print('would write' if check else 'write', rel, len(ids), 'fixes', sha(now)[:12], '->', sha(data)[:12])
        if check:
            continue
        if not backup.exists():
            backup.parent.mkdir(parents=True, exist_ok=True)
            backup.write_bytes(orig)
        tmp = path.with_name(path.name + '.new')
        tmp.write_bytes(data)
        os.replace(tmp, path)
        assert sha(path.read_bytes()) == sha(data)
        manifest[rel] = {'orig': sha(orig), 'now': sha(data), 'fixes': ids}
        manifest_path.write_text(json.dumps(manifest, indent=1), 'utf8')


main()
