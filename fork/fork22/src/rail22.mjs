export const delay = doc => !doc.hidden && doc.hasFocus() ? 2000 : 10000
const valid = n => Number.isFinite(n) && n >= 0 && n <= 100

// Dark is TT Monitor, panel6. All its screens are dark, so the light theme keeps the same amber on light paper.
export const INK = {
  dark: {paper: '#080706', grid: '#8d5614', line: '#ff9d00'},
  light: {paper: '#fffaf0', grid: '#e0b672', line: '#b24a00'}
}

// Horizontal position is elapsed time, not the sample index.
export function paintVps(cv, rows, now, field, ink, r, w = cv.clientWidth, h = cv.clientHeight) {
  if (w < 2 || h < 2) return
  const bw = Math.round(w * r), bh = Math.round(h * r)
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh }
  const c = cv.getContext('2d')
  if (!c) return
  c.setTransform(r, 0, 0, r, 0, 0)
  c.clearRect(0, 0, w, h)
  c.strokeStyle = ink.grid
  c.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const x = Math.floor(i === 4 ? w - 1 : w * i / 4) + 0.5
    const y = Math.floor(i === 4 ? h - 1 : h * i / 4) + 0.5
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke()
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke()
  }
  c.strokeStyle = ink.line
  c.fillStyle = ink.line + '22'
  c.lineJoin = 'miter'; c.lineCap = 'butt'; c.miterLimit = 2
  c.lineWidth = 2 / r
  let first = null, last, prior
  function finish() {
    if (first === null) return
    c.stroke()
    if (last > first) {
      c.lineTo(last, h); c.lineTo(first, h); c.closePath(); c.fill()
    }
    first = null
  }
  const snap = v => Math.round(v * r) / r
  for (const row of rows) {
    const n = row[field], t = row.t
    if (!valid(n) || !Number.isFinite(t) || t < now - 60_000 || t > now) { finish(); continue }
    if (t - prior > 14_000 || t <= prior) finish()
    const x = snap((t - now + 60_000) * w / 60_000)
    const y = snap(h - 1 / r - n / 100 * (h - 2 / r))
    if (first === null) { c.beginPath(); c.moveTo(x, y); first = x }
    else c.lineTo(x, y)
    last = x
    prior = t
  }
  finish()
}

export function pollVps(request, emit, doc = document, win = window) {
  let timer, pending = false, stopped = false, last = -Infinity
  function schedule() {
    win.clearTimeout(timer)
    if (!pending && !stopped) timer = win.setTimeout(tick, Math.max(0, delay(doc) - (win.performance.now() - last)))
  }
  async function tick() {
    if (stopped) return
    pending = true
    last = win.performance.now()
    let result
    try { result = await request() } catch { result = null }
    pending = false
    if (!stopped) {
      emit(result)
      schedule()
    }
  }
  win.addEventListener('focus', schedule)
  win.addEventListener('blur', schedule)
  doc.addEventListener('visibilitychange', schedule)
  schedule()
  return () => {
    stopped = true
    win.clearTimeout(timer)
    win.removeEventListener('focus', schedule)
    win.removeEventListener('blur', schedule)
    doc.removeEventListener('visibilitychange', schedule)
  }
}

export function makeVpsMetrics(React, {jsx, jsxs}, host, useValue, useI18n, useTheme) {
  const {useEffect, useState} = React
  function Plot({rows, now, field, ink}) {
    const node = React.useRef(null), size = React.useRef(null), data = React.useRef(null)
    React.useLayoutEffect(() => {
      data.current = {rows, now, field, ink}
      if (size.current) paintVps(node.current, rows, now, field, ink, window.devicePixelRatio || 1, ...size.current)
    }, [rows, now, field, ink])
    useEffect(() => {
      const cv = node.current
      // Layout is read only after a size change. No animation clock or polling for width.
      const observer = new ResizeObserver(() => {
        const {rows, now, field, ink} = data.current
        size.current = [cv.clientWidth, cv.clientHeight]
        paintVps(cv, rows, now, field, ink, window.devicePixelRatio || 1, ...size.current)
      })
      observer.observe(cv)
      return () => observer.disconnect()
    }, [])
    return jsx('canvas', {ref: node, 'aria-hidden': true, style: {background: ink.paper}})
  }
  function Reading() {
    const {locale} = useI18n()
    const ru = locale === 'ru'
    const ink = INK[useTheme().renderedMode] ?? INK.dark
    const [{rows, now, reading, id}, set] = useState({rows: [], now: 0, reading: null, id: null})
    useEffect(() => pollVps(() => host.request('plugin.claude-vps-status.telemetry', {}, 15_000), value => {
      const t = performance.now()
      set(state => {
        const history = state.rows.filter(row => row.t >= t - 60_000)
        if (!value || !Number.isSafeInteger(value.at) || !(valid(value.cpu) || valid(value.mem))) {
          return {rows: state.reading ? [...history, {t}] : history, now: t, reading: null, id: state.id}
        }
        if (state.id === value.at) return {...state, rows: history, now: t}
        const reading = {cpu: value.cpu, mem: value.mem, t}
        return {rows: [...history, reading].slice(-60), now: t, reading, id: value.at}
      })
    }), [])
    return jsx('section', {className: 'vps21-metrics', 'aria-label': ru ? 'Нагрузка Claude VPS' : 'Claude VPS load',
      children: [['CPU', 'cpu', ru ? 'Процессор' : 'Processor'], ['RAM', 'mem', ru ? 'Память' : 'Memory']].map(([label, field, name]) => {
        const n = reading?.[field]
        const value = valid(n) ? (ru ? n.toFixed(1).replace('.', ',') : n.toFixed(1)) + '%' : '—'
        const source = field === 'mem' ? 'MemTotal − MemAvailable' : (ru ? 'между замерами' : 'between samples')
        const title = `${name} VPS · ${ru ? 'последняя минута' : 'last minute'} · ${valid(n) ? value : (ru ? 'нет данных' : 'no data')} · Linux: ${source}`
        return jsxs('div', {className: 'vps21-row', title, role: 'img', 'aria-label': title, children: [
          jsx('span', {className: 'vps21-tag', children: label}),
          jsx('span', {className: 'vps21-value', children: value}),
          jsx(Plot, {rows, now, field, ink})
        ]}, field)
      })})
  }
  return function VpsMetrics() {
    const conn = useValue(host.state.connectionId)
    const profile = useValue(host.state.gatewayProfile)
    const state = useValue(host.state.gateway)
    return window.hermesDesktop && conn === 'local' && state === 'open' && profile === 'default' ? jsx(Reading, {}) : null
  }
}
