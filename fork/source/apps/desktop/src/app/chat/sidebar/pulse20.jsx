import * as Q from 'react'
import * as Z from 'react/jsx-runtime'
import {useStore as q} from '@nanostores/react'
import {useNavigate as zh} from 'react-router'
import {useI18n as K} from '@/i18n'
import {openSession as Iw} from '@/app/open-session'
import {sessionOwnerRouteFromRow as lA} from '@/store/session-request-router'
import {$sessionStates as Nh,$openStoredSessionIds as PulseOpen18,$sessionTiles as zm} from '@/store/session-states'
import {$subagentsBySession as PulseSubagents18,buildSubagentTree as PulseNativeTree18} from '@/store/subagents'
import {$sessionDotStateById as Ca} from '@/store/session-dot-state'
import {$sessions as Pl,$selectedStoredSessionId as fl,$activeSessionId as nf,$connection as Ud,$gatewayState as pf} from '@/store/session'
import {$activeProfile as mw} from '@/store/profile'
import {$projects as vm} from '@/store/projects'
import './pulse20.css'
const JQt='pulse.height.20',y5=n=>Math.min(800,Math.max(94,n))
/* pulse18-model */
const pulseLive18 = status => ['working','tool','waiting','needs-input','stalled','queued'].includes(status);
function pulseTree18({open, owners, delegates, board, details, online, now, callerModels = new Map()}) {
  const roots = [], background = [], byKey = new Map(), workers = new Map();
  const openIds = new Set(open);
  const ordered = [...new Map(owners.map(owner => [owner.id, owner])).values()];
  const byId = new Map(ordered.map(owner => [owner.id, owner]));
  const ownerList = [...openIds].map(id => byId.get(id) ?? {id}).concat(ordered.filter(owner => !openIds.has(owner.id)));
  const index = node => {byKey.set(node.key,node); node.children.forEach(index)};
  for (const owner of ownerList) {
    const key = 's:'+owner.id;
    const isOpen = openIds.has(owner.id);
    const calls = new Map();
    for (const sub of delegates[owner.runtimeId] ?? []) {
      const previous = calls.get(sub.id);
      if (!previous || sub.updatedAt > previous.updatedAt) calls.set(sub.id,sub);
    }
    const safeCalls = [...calls.values()].map(sub => {
      const visited = new Set([sub.id]);
      for (let parent = sub.parentId; parent; parent = calls.get(parent)?.parentId) {
        if (visited.has(parent)) return {...sub,parentId:null};
        visited.add(parent);
      }
      return sub;
    });
    let completed = 0;
    const branch = sub => {
      const children = sub.children.map(branch).filter(Boolean);
      const subKey = key+':d:'+sub.id;
      if (sub.status==='completed' && now-sub.updatedAt>=5000 && !children.length && subKey!==details) {
        completed++; return null;
      }
      const status = sub.timedOut?'timeout':sub.status==='running' ? (sub.currentTool?'tool':'working') : sub.status==='interrupted' ? 'cancelled' : sub.status;
      if (!isOpen && !pulseLive18(status) && !children.length) return null;
      const caller = sub.parentId ? calls.get(sub.parentId)?.model : owner.model;
      if (caller && !callerModels.has(subKey)) callerModels.set(subKey,caller);
      const node = {key:subKey,name:sub.model,model:sub.model,goal:sub.goal,tool:sub.currentTool,status:online?status:'unknown',start:sub.startedAt,end:pulseLive18(status)?undefined:sub.updatedAt,result:sub.summary,sessionId:sub.sessionId,ownerId:owner.id,ownerRoute:owner.ownerRoute,children,caller:callerModels.get(subKey),role:sub.role,unknownInitiator:!!sub.parentId&&!calls.has(sub.parentId),wireId:sub.id,problem:['failed','cancelled','error','timeout'].includes(status)};
      if (sub.sessionId && owner.localDefault) workers.set(sub.sessionId,node);
      return node;
    };
    const children = PulseNativeTree18(safeCalls).map(branch).filter(Boolean);
    const status = owner.status ?? 'idle';
    if (!isOpen && !(online && (children.length || (status!=='idle' && pulseLive18(status))))) continue;
    const root = {...owner,key,sessionId:owner.id,ownerId:owner.id,status:online?status:'unknown',children,completed};
    (isOpen ? roots : background).push(root);
    index(root);
  }
  if (online) {
    const tasks = new Map();
    for (const row of board) {
      if (row.status!=='running' || !row.id || !row.run_id || !row.board) continue;
      const node = workers.get(row.worker_session_id);
      if (node) continue; // Same worker session is the same execution, not another branch.
      const taskKey = JSON.stringify([row.board,row.id]);
      tasks.set(taskKey,{key:'k:'+taskKey+':'+row.run_id,name:row.detail,model:row.model,goal:row.detail,status:'working',start:row.start,sessionId:row.worker_session_id,task:row,children:[]});
    }
    for (const node of tasks.values()) {
      const parent = tasks.get(JSON.stringify([node.task.board,node.task.creator_task_id]));
      const trail = new Set([node]);
      let current = parent;
      while (current && !trail.has(current)) {
        trail.add(current);
        current = tasks.get(JSON.stringify([current.task.board,current.task.creator_task_id]));
      }
      if (parent && !current) {parent.children.push(node); node.caller=parent.model}
      else {node.unknownInitiator=true; background.push(node)}
    }
    for (const node of tasks.values()) byKey.set(node.key,node);
  }
  return {roots,background,byKey};
}

function pulseEvent18(event,calls,seen){
  if(!event||event.replayed||!event.session_id) return [];
  const p=event.payload,n=event.session_id;
  if(!p||typeof p!==`object`)return [];
  const items=[];
  const add=(call,direction)=>{
    const key=JSON.stringify([n,call.id,direction]);
    if(seen.has(key))return;
    if(seen.size>=4096)seen.delete(seen.values().next().value);
    seen.add(key);items.push([call.id,direction]);
  };
  if(event.type===`subagent.spawn_requested`){
    const call=calls.find(c=>c.id===p.subagent_id&&c.delegationId===p.delegation_id);
    if(call)add(call,`down`);
  }else if(event.type===`tool.complete`&&p.name===`delegate_task`){
    let r=p.result;
    if(typeof r===`string` && r.length<=250000)try{r=JSON.parse(r)}catch{return []}
    if(!r?.delegation_id||!Array.isArray(r.results))return [];
    for(const result of r.results){
      if(!['completed','failed','interrupted','cancelled','timeout'].includes(result?.status)||!Number.isInteger(result.task_index))continue;
      const possible=calls.filter(c=>c.delegationId===r.delegation_id&&c.taskIndex===result.task_index&&['completed','failed','interrupted','timeout','cancelled'].includes(c.status));
      if(possible.length===1)add(possible[0],`up`);
    }
  }
  return items;
}
/* end pulse18-model */

const pulseText18 = {
  ru:{title:'TeamPulse · Поручения',height:'Высота панели',idle:'Свободна',working:'В работе',tool:'Инструмент',waiting:'Ждёт исполнителей','needs-input':'Ждёт пользователя',stalled:'Тишина',failed:'Ошибка',cancelled:'Остановлено',timeout:'Время истекло',completed:'Готово',queued:'В очереди',unknown:'Нет данных',coordinator:'Координатор',executor:'Исполнитель',expert:'Эксперт',specialist:'Специалист',unknownModel:'Модель не указана',background:'В фоне',unknownInitiator:'Инициатор неизвестен',draft:'Чат без названия',open:'Открыть чат',parent:'К инициатору',close:'Закрыть сведения',collapse:'Свернуть поручения',expand:'Раскрыть поручения',done:'Готово',active:'В работе',pins:'Закреплённые модели',sec:' с'},
  en:{title:'TeamPulse · Delegations',height:'Panel height',idle:'Idle',working:'Working',tool:'Tool',waiting:'Waiting for delegates','needs-input':'Waiting for you',stalled:'Silent',failed:'Error',cancelled:'Stopped',timeout:'Timed out',completed:'Done',queued:'Queued',unknown:'No data',coordinator:'Coordinator',executor:'Executor',expert:'Expert',specialist:'Specialist',unknownModel:'Unknown model',background:'In background',unknownInitiator:'Unknown initiator',draft:'Untitled chat',open:'Open chat',parent:'Go to initiator',close:'Close details',collapse:'Collapse delegations',expand:'Expand delegations',done:'Done',active:'Active',pins:'Pinned models',sec:' s'}
};
const pulseColor18 = {working:'#168a65',tool:'#267bc0',waiting:'#8154bc','needs-input':'#987000',stalled:'#a85818',failed:'#c7354f',cancelled:'#c7354f',timeout:'#c7354f',error:'#c7354f',completed:'#168a65'};
function pulseOwner18(id, runtimeId, state, row, tile, dot, en, connection, profile, projects) {
  const running = state?.busy || state?.turnLive || state?.awaitingResponse;
  const action = running ? state.messages?.at(-1)?.parts?.findLast(p=>p.type==='tool-call'&&!p.completedAt&&!p.interrupted&&p.result===undefined) : null;
  const status = state?.needsInput ? 'needs-input' : action ? 'tool' : dot==='delegating' ? 'waiting' : dot==='stalled' ? 'stalled' : (running || dot==='working' || dot==='background') ? 'working' : 'idle';
  const ownerRoute = tile?.ownerRoute ?? (row ? lA(row) : undefined);
  const localDefault = connection?.mode==='local' && profile==='default' && (ownerRoute?.targetProfile ?? ownerRoute?.profile ?? profile)==='default' && (!ownerRoute?.connectionId || ['local',connection.connectionId].includes(ownerRoute.connectionId));
  const project = row?.project_id && projects.find(p=>p.id===row.project_id && (!row.project_profile || p.profile===row.project_profile));
  return {id,runtimeId,name:[project?.name,tile?.workspaceTabTitle||row?.title||state?.title||pulseText18[en?'en':'ru'].draft].filter(Boolean).join(' · '),model:state?.model||row?.model,status,tool:action?.toolName,start:action?.startedAt??state?.turnStartedAt,ownerRoute,localDefault};
}
const pulseListeners18=new Set();
const pulseSeen18=new Set();
function pulseDispatch18(event,session,payload){
 if(!pulseListeners18.size||event.replayed||!session)return;
 const calls=PulseSubagents18.get()[session]??[];
 const changes=pulseEvent18({type:event.type,session_id:session,payload},calls,pulseSeen18);
 if(changes.length)for(const listener of pulseListeners18)listener(session,changes);
}
function PulseElapsed18({start,end,sec}) {
  const [stamp,setStamp]=Q.useState(Date.now);
  Q.useEffect(()=>{
    if(!start||end)return;
    const timer=window.setInterval(()=>setStamp(Date.now()),1000);
    return ()=>window.clearInterval(timer);
  },[start,end]);
  return start ? ` · ${Math.max(0,Math.floor(((end??Math.max(stamp,Date.now()))-start)/1000))}${sec}` : null;
}
function shortModel20(value){
  if(!value)return ''
  const raw=String(value).trim().split('/').pop().split(':').pop().trim()
  const key=raw.toLowerCase().replace(/[_\s]+/g,'-')
  const known=key.match(/(?:^|-)(astra|sol|haiku|opus|sonnet|terra|luna|swift|muse|glimmer)(?:-|$)/)
  if(known){
    const name=known[1]
    const version=key.match(/(?:^|-)(\d{1,2})[.-](\d{1,2})(?=-|$)/)
    const major=key.match(/(?:^|-)(\d{1,2})(?=-|$)/)
    return name[0].toUpperCase()+name.slice(1)+(version?' '+version[1]+'.'+version[2]:major?' '+major[1]:'')
  }
  return raw.replace(/^(?:anthropic|openai|openrouter|claude-code-vps|google)[- ]/i,'').replace(/[-_](?:20\d{6}|latest|preview)$/i,'')
}
export function TeamPulse() {
  const {locale} = K(), en = locale==='en', words = pulseText18[en?'en':'ru'];
  const navigate = zh();
  const openIds = q(PulseOpen18),  states = q(Nh), tiles = q(zm), live = q(PulseSubagents18), rows = q(Pl), dots = q(Ca), projects = q(vm);
  const selected = q(fl), runtimeId = q(nf), connection = q(Ud), profile = q(mw), online = q(pf)==='open';
  const paneId = pane => pane==='workspace' ? selected : pane.startsWith('session-tile:') ? pane.slice(13) : null;
  const open = new Set([...openIds]);
  const [height, setHeight] = Q.useState(()=>y5(Number(localStorage.getItem(JQt))||230));
  const [details, setDetails] = Q.useState(''), [collapsed,setCollapsed] = Q.useState({});
  const [motion,setMotion] = Q.useState({});
  Q.useEffect(()=>{
    if(!online) return;
    const timers=new Map();
    const accept=(session,changes)=>{
      for(const [id,direction] of changes){
        const key=JSON.stringify([session,id]);
        clearTimeout(timers.get(key));
        setMotion(prev=>({...prev,[key]:direction}));
        timers.set(key,setTimeout(()=>{timers.delete(key);setMotion(prev=>{const next={...prev};delete next[key];return next})},1250));
      }
    };
    const receive=({detail})=>pulseDispatch18(...detail);
    window.addEventListener('pulse20:event',receive);
    pulseListeners18.add(accept);
    return ()=>{window.removeEventListener('pulse20:event',receive);pulseListeners18.delete(accept);for(const t of timers.values())clearTimeout(t);setMotion({})};
  },[online,profile,connection?.connectionId]);
  const [,expire] = Q.useState(0);
  const now=Date.now();
  const [board,setBoard] = Q.useState(null);
  const activeProfileBoard = connection?.mode==='local' && profile==='default' && online;
  const scope = JSON.stringify([connection?.connectionId,profile]);
  const remembered = Q.useRef({scope,owners:new Map(),callerModels:new Map()});
  if (remembered.current.scope!==scope) remembered.current={scope,owners:new Map(),callerModels:new Map()};
  const {owners,callerModels} = remembered.current;
  const byRow = new Map(rows.map(row=>[row.id,row]));
  const byTile = new Map(tiles.map(tile=>[tile.storedSessionId,tile]));
  for (const [id,owner] of owners) {
    if (!open.has(id) && !live[owner.runtimeId]?.some(sub=>sub.status==='running'||sub.status==='queued') && !(states[owner.runtimeId]?.busy || states[owner.runtimeId]?.turnLive || states[owner.runtimeId]?.awaitingResponse)) owners.delete(id);
  }
  for (const [runtime,state] of Object.entries(states)) {
    const id=state.storedSessionId, row=byRow.get(id), tile=byTile.get(id);
    if (!id || open.has(id) || !(state.busy || state.turnLive || live[runtime]?.some(sub=>sub.status==='running'||sub.status==='queued'))) continue;
    const owner=pulseOwner18(id,runtime,state,row,tile,dots[id],en,connection,profile,projects);
    if (owner.ownerRoute?.profile && (owner.ownerRoute.targetProfile??owner.ownerRoute.profile)!==profile) continue;
    if (owner.ownerRoute?.connectionId && ![connection?.connectionId,connection?.mode==='local'?'local':null].includes(owner.ownerRoute.connectionId)) continue;
    if (row || owners.has(id)) owners.set(id,owner);
  }
  for (const id of open) {
    const tile=byTile.get(id), row=byRow.get(id);
    const runtime=tile?.runtimeId || (id===selected?runtimeId:undefined) || Object.entries(states).find(([,state])=>state.storedSessionId===id)?.[0];
    owners.set(id,pulseOwner18(id,runtime,states[runtime],row,tile,dots[id],en,connection,profile,projects));
  }
  let expiration=Infinity;
  for(const owner of owners.values())for(const sub of live[owner.runtimeId]??[]){
    const due=sub.updatedAt+5000;
    if(sub.status==='completed' && due>now)expiration=Math.min(expiration,due);
  }
  Q.useEffect(()=>{
    if(!Number.isFinite(expiration))return;
    const timer=window.setTimeout(()=>expire(v=>v+1),Math.max(1,expiration-now));
    return ()=>window.clearTimeout(timer);
  },[expiration]);
  Q.useEffect(()=>{
    if (!activeProfileBoard || !window.hermesDesktop?.teamPulse) return;
    let stopped=false, timer;
    const refresh=async()=>{
      let rows;
      try { rows=await window.hermesDesktop.teamPulse() } catch { rows=null }
      if (stopped) return;
      setBoard({scope,rows:rows?.filter(row=>row.board),available:!!rows&&!rows.some(row=>row.boardUnavailable)});
      timer=window.setTimeout(refresh,5000);
    };
    void refresh();
    return ()=>{stopped=true; clearTimeout(timer)};
  },[activeProfileBoard,scope]);
  const {roots,background,byKey} = pulseTree18({open,owners:[...owners.values()],delegates:live,board:activeProfileBoard&&board?.scope===scope?board.rows??[]:[],details,online,now,callerModels});
  for (const key of callerModels.keys()) if (!byKey.has(key)) callerModels.delete(key);
  const h=Z.jsx, hs=Z.jsxs;
  const saveHeight=n=>{const next=y5(n);setHeight(next);localStorage.setItem(JQt,String(next))};
  const status=node=>words[node.status]??words.unknown;
  const counter=node=>node.children.reduce((sum,c)=>sum+Number(pulseLive18(c.status))+counter(c),0);
  const problem=node=>node.problem||node.children.some(problem);
  const role=node=>node.children.length||node.completed ? words.coordinator : words[node.role]??words.executor;
  const elapsed=node=>node.start&&h(PulseElapsed18,{start:node.start,end:node.end,sec:words.sec});
  const title=node=>node.name&&node.name!==node.model?node.name:shortModel20(node.model)||words.unknownModel;
  const model=node=>shortModel20(node.model)||words.unknownModel;
  const detail=byKey.get(details);
  const draw=(node,depth=0,path=[])=>{
    const sealed=collapsed[node.key], count=counter(node), fullPath=[...path,title(node)];
    const group=depth===0&&(node.children.length>0||node.completed>0), phase=node.wireId&&motion[JSON.stringify([owners.get(node.ownerId)?.runtimeId,node.wireId])];
    const canOpenNode=node.sessionId&&(node.sessionId===node.ownerId||byRow.has(node.sessionId)||Object.values(states).some(s=>s.storedSessionId===node.sessionId));
    const actionId=canOpenNode?node.sessionId:node.ownerId;
    return hs('div',{'data-pulse-node':node.key,className:depth===0?(group?'pulse18-group':'pulse18-free'):'pulse18-child',style:{'--pulse-tone':pulseColor18[node.status]??'#6b7280',...(depth>4?{marginInlineStart:'4px'}:{})},children:[
      group&&hs('button',{type:'button',className:'pulse18-fold','aria-expanded':!sealed,onClick:()=>setCollapsed(prev=>({...prev,[node.key]:!prev[node.key]})),children:[h('span',{'aria-hidden':true,children:sealed?'▸':'▾'}),h('strong',{children:title(node)}),count>0&&h('span',{className:'pulse18-count',children:count}),problem(node)&&h('span',{title:words.failed,className:'pulse18-error',children:'!'}),node.completed>0&&h('span',{title:words.done,children:'✓'})]}),
      hs('div',{className:'pulse18-line',children:[
        depth>0&&node.children.length>0&&h('button',{type:'button',className:'pulse18-toggle','aria-label':sealed?words.expand:words.collapse,'aria-expanded':!sealed,onClick:()=>setCollapsed(prev=>({...prev,[node.key]:!prev[node.key]})),children:sealed?'▸':'▾'}),
        hs('button',{type:'button',className:'pulse18-card',title:fullPath.join(' → '),'data-pulse-card':title(node),'aria-expanded':detail?.key===node.key,onClick:()=>setDetails(detail?.key===node.key?'':node.key),children:[
          h('span',{'aria-hidden':true,className:`pulse18-dot ${['working','tool'].includes(node.status)?'pulse18-busy':''}`,style:{background:pulseColor18[node.status]??'#6b7280'},children:shortModel20(node.model)?.[0]?.toUpperCase()||'?' }),
          hs('span',{className:'pulse18-copy',children:[h('strong',{children:group?model(node):title(node)}),hs('small',{children:[[node.name&&node.model&&node.name!==node.model?model(node):'',role(node),node.unknownInitiator?words.unknownInitiator:status(node),node.tool,count?`${words.active}: ${count}`:'',node.completed?`${words.done}: ${node.completed}`:''].filter(Boolean).join(' · '),elapsed(node)]})]}),
          depth>0&&sealed&&problem(node)&&h('span',{title:words.failed,'aria-label':words.failed,style:{color:pulseColor18.failed},children:'!'}),
        ]})
      ]}),
      phase&&h('i',{'aria-hidden':true,className:`pulse18-trip pulse18-${phase}`},phase),
      detail?.key===node.key&&hs('div',{className:'pulse18-detail',children:[
        h('button',{type:'button','aria-label':words.close,onClick:()=>setDetails(''),style:{float:'right'},children:'×'}),
        h('strong',{children:fullPath.join(' → ')}),
        hs('div',{children:[shortModel20(node.caller)|| (node.unknownInitiator?words.unknownInitiator:''),model(node)].filter(Boolean).join(' → ')}),
        hs('div',{children:[[node.goal,status(node),node.tool,node.result].filter(Boolean).join(' · '),elapsed(node)]}),
        actionId&&h('button',{type:'button',className:'pulse18-open',onClick:()=>Iw(actionId,navigate,'in-place',{workspaceMode:'sessions',ownerRoute:node.ownerRoute}),children:canOpenNode?words.open:words.parent})
      ]}),
      !sealed&&node.children.map(child=>draw(child,depth+1,fullPath))
    ]},node.key);
  };
  let pins=[];
  try { pins=Object.values(JSON.parse(localStorage.getItem('pulse.prefs.2')||'{}')).filter(pin=>pin?.mode==='pin'&&typeof pin.model==='string') } catch {}
  return hs('section',{'aria-label':words.title,'data-team-pulse':'5',className:'pulse18',style:{'--pulse-height':`${height}px`},children:[
    h('div',{role:'separator','aria-label':words.height,'aria-orientation':'horizontal','aria-valuenow':height,'aria-valuemin':94,'aria-valuemax':800,tabIndex:0,className:'pulse18-grip',onDoubleClick:()=>saveHeight(230),onKeyDown:e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();saveHeight(height+(e.key==='ArrowUp'?6:-6))}},onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.origin=String(height+e.clientY)},onPointerMove:e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))saveHeight(Number(e.currentTarget.dataset.origin)-e.clientY)},children:h('span',{})}),
    hs('header',{className:'pulse18-header',children:[h('strong',{children:words.title}),h('button',{type:'button',title:en?'Collapse all':'Свернуть все','aria-label':en?'Collapse all':'Свернуть все',onClick:()=>{const keys=[...roots,...background].filter(node=>node.children.length).map(node=>node.key);setCollapsed(Object.fromEntries(keys.map(k=>[k,true])))},children:en?'Collapse':'Свернуть'})]}),
    roots.map(node=>draw(node)),
    background.length>0&&hs('div',{children:[h('small',{className:'pulse18-caption',children:words.background}),background.map(node=>draw(node))]}),
    activeProfileBoard&&board?.scope===scope&&!board.available&&h('small',{className:'pulse18-caption',children:`Kanban · ${words.unknown}`}),
    pins.length>0&&hs('details',{className:'pulse18-caption',children:[h('summary',{children:words.pins}),h('div',{children:pins.map(pin=>shortModel20(pin.model)).join(' · ')})]})
  ]});
}
