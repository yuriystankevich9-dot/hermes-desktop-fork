import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger, host, usePluginI18n, useQuery, useValue } from '@hermes/plugin-sdk'
import { useEffect, useRef, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const id = 'account-switch'
if (typeof document !== 'undefined' && !document.getElementById('account-switch-rgb')) {
  const kfx = document.createElement('style')
  kfx.id = 'account-switch-rgb'
  kfx.textContent = '@keyframes hermes-rgb { to { filter: hue-rotate(360deg) } }'
  document.head.appendChild(kfx)
}
const FMT = { ru: new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }),
  en: new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }) }
const SHORT = { ru: new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
  en: new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }
const KINDS = new Set(['session', 'weekly', 'daily', 'monthly', 'period'])
const QUOTA_KEYS = new Set(['available', 'limited', 'unknown', 'blocked'])
const BUNDLES = {
  ru: { states: { ready: '', cooldown: 'Временно недоступен', dead: 'Требуется вход', unavailable: 'Недоступен' },
    quota: { available: 'Лимит доступен', limited: 'Лимит исчерпан', unknown: 'Не удалось подтвердить лимит', blocked: 'Аккаунт недоступен' },
    windows: { session: '5 ч', weekly: 'Неделя', daily: 'День', monthly: 'Месяц', period: 'Период' },
    expectedReset: ms => `Ожидаемый сброс: ${FMT.ru.format(ms)}`, resetSuffix: ms => ` (сброс: ${FMT.ru.format(ms)})`,
    loading: 'Загрузка лимитов…', noData: 'Нет данных по лимитам', checking: 'Проверяем лимит…', remaining: l => `Осталось: ${l}`,
    chooseFailed: 'Не удалось сменить приоритет', checkFailed: 'Не удалось проверить лимит',
    priority: 'Приоритет для новых чатов', strategyUnsupported: 'Стратегия не поддерживает ручной выбор',
    newAccountName: 'Новое имя аккаунта', checkLimit: 'Проверить лимит', rename: 'Переименовать',
    until: ms => `до ${SHORT.ru.format(ms)}`, free: 'бесплатная', railLabel: 'Аккаунты провайдеров', rmbHint: 'ПКМ — меню' },
  en: { states: { ready: '', cooldown: 'Temporarily unavailable', dead: 'Sign-in required', unavailable: 'Unavailable' },
    quota: { available: 'Limit available', limited: 'Limit exhausted', unknown: 'Could not confirm the limit', blocked: 'Account unavailable' },
    windows: { session: '5 h', weekly: 'Week', daily: 'Day', monthly: 'Month', period: 'Period' },
    expectedReset: ms => `Expected reset: ${FMT.en.format(ms)}`, resetSuffix: ms => ` (reset: ${FMT.en.format(ms)})`,
    loading: 'Loading limits…', noData: 'No limit data', checking: 'Checking the limit…', remaining: l => `Remaining: ${l}`,
    chooseFailed: 'Could not change the priority', checkFailed: 'Could not check the limit',
    priority: 'Priority for new chats', strategyUnsupported: 'Strategy does not support manual selection',
    newAccountName: 'New account name', checkLimit: 'Check limit', rename: 'Rename',
    until: ms => `until ${SHORT.en.format(ms)}`, free: 'free', railLabel: 'Provider accounts', rmbHint: 'right-click — menu' }
}
const validReset = value => Number.isFinite(value) && value > 0 && value < 253402300800
const percent = n => n > 0 && n < 1 ? '<1%' : n > 99 && n < 100 ? '>99%' : `${Math.round(n)}%`
const text = value => typeof value === 'string' && value.trim() !== ''
function providersOf(data) {
  const providers = data?.providers
  if (data?.error || !Array.isArray(providers) || !providers.every(p =>
    p && text(p.id) && text(p.label) && text(p.strategy) && Array.isArray(p.accounts) &&
    p.accounts.every(a => a && text(a.id) && text(a.label) && text(a.state)) &&
    new Set(p.accounts.map(a => a.id)).size === p.accounts.length &&
    (p.preferred === null || p.accounts.some(a => a.id === p.preferred))
  ) || new Set(providers.map(p => p.id)).size !== providers.length) throw new Error('Invalid account snapshot')
  return providers.filter(p => p.accounts.length > 1)
}

function LimitSummary({ context, provider, account }) {
  const t = usePluginI18n(id)
  const { data, isPending } = useQuery({
    queryKey: [id, 'limit_summary', context.scope, provider, account],
    queryFn: async () => {
      if (context.gateway !== host.getGateway()) return null
      const result = await host.request(`plugin.${id}.limit_summary`, { provider, account }, 10_000)
      return context.gateway === host.getGateway() ? result : null
    },
    staleTime: 30_000, gcTime: 60_000, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false
  })
  const now = Date.now() / 1000
  const windows = Array.isArray(data?.windows) ? data.windows.filter(w => w && KINDS.has(w.kind) &&
    Number.isFinite(w.remaining) && w.remaining >= 0 && w.remaining <= 100 &&
    (w.resetAt == null || (validReset(w.resetAt) && w.resetAt > now))) : []
  const exhausted = windows.filter(w => w.remaining === 0)
  const summary = exhausted.length
    ? (exhausted.every(w => w.resetAt) ? t('expectedReset', Math.max(...exhausted.map(w => w.resetAt)) * 1000) : t('quota.limited'))
    : (windows.length ? t('remaining', windows.map(w =>
      `${t('windows.' + w.kind)} — ${percent(w.remaining)}${w.resetAt ? t('resetSuffix', w.resetAt * 1000) : ''}`).join(' · '))
      : isPending ? t('loading') : t('noData'))
  return jsx(ContextMenuItem, { disabled: true, style: { opacity: 1 }, children: summary })
}

function Accounts() {
  const t = usePluginI18n(id)
  const connection = useValue(host.state.connectionId)
  const profile = useValue(host.state.profile)
  const status = useValue(host.state.gateway)
  const scope = JSON.stringify([connection, profile, status])
  const [snapshot, setSnapshot] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [openMenu, setOpenMenu] = useState(null)
  const selection = useRef(null)
  const current = useRef(null)
  const [names, setNames] = useState(() => { try { return JSON.parse(localStorage.getItem('account-switch.names') || '{}') } catch { return {} } })
  useEffect(() => { for (const [k, v] of Object.entries(names)) void host.request(`plugin.${id}.set_name`, { account: k, name: v }) }, [])
  const [renaming, setRenaming] = useState(null)
  const [draft, setDraft] = useState('')
  const clickTimer = useRef(null)

  useEffect(() => {
    if (status !== 'open') return
    const context = { scope, gateway: host.getGateway() }
    current.current = context
    setError('')
    setNotice('')
    setPending(false)
    const stillCurrent = () => current.current === context && context.gateway === host.getGateway()
    async function refresh() {
      if (selection.current === context) return
      const revision = context.revision
      try {
        const providers = providersOf(await host.request(`plugin.${id}.read`, {}))
        if (stillCurrent() && context.revision === revision) setSnapshot({ context, providers })
      } catch {
        if (stillCurrent() && context.revision === revision) setSnapshot(null)
      }
    }
    void refresh()
    const timer = setInterval(refresh, 30_000)
    return () => { clearInterval(timer); current.current = null }
  }, [scope, status])

  async function act(action, provider, account) {
    const context = snapshot?.context
    if (!context || context !== current.current || selection.current === context) return
    if (context.gateway !== host.getGateway()) {
      setSnapshot(null)
      return
    }
    selection.current = context
    context.revision = (context.revision ?? 0) + 1
    setPending(true)
    setError('')
    setNotice(action === 'check_limit' ? t('checking') : '')
    try {
      const result = await host.request(`plugin.${id}.${action}`, { provider, account })
      if (context !== current.current || context.gateway !== host.getGateway()) return
      const providers = providersOf(result)
      if (action === 'choose') {
        if (!providers.some(p => p.id === provider && p.preferred === account)) throw new Error('Unconfirmed selection')
      } else {
        if (!QUOTA_KEYS.has(result?.quota)) throw new Error('Unconfirmed quota')
        setNotice(t('quota.' + result.quota))
      }
      setSnapshot({ context, providers })
    } catch {
      if (context === current.current && context.gateway === host.getGateway()) {
        setNotice('')
        setError(action === 'choose' ? t('chooseFailed') : t('checkFailed'))
      }
    } finally {
      if (selection.current === context) selection.current = null
      if (context === current.current) setPending(false)
    }
  }

  const shown = a => (typeof names[a.id] === 'string' && names[a.id].trim()) || a.label.replace(/^Account (?=[0-9a-f]{8}$)/, '')
  function tapChoose(p, a) {
    if (clickTimer.current) return
    clickTimer.current = setTimeout(() => { clickTimer.current = null; void act('choose', p.id, a.id) }, 220)
  }
  function tapRename(a) {
    if (clickTimer.current) { clearTimeout(clickTimer.current); clickTimer.current = null }
    setDraft(shown(a)); setRenaming(a.id)
  }
  function saveRename(aId) {
    const v = draft.trim()
    setNames(prev => { const next = { ...prev }; if (v) next[aId] = v; else delete next[aId]; try { localStorage.setItem('account-switch.names', JSON.stringify(next)) } catch {} return next })
    void host.request(`plugin.${id}.set_name`, { account: aId, name: v })
    setRenaming(null)
  }

  if (!snapshot?.providers.length || snapshot.context !== current.current || snapshot.context.scope !== scope || snapshot.context.gateway !== host.getGateway()) return null
  return jsxs('section', {
    'aria-label': t('railLabel'), 'data-account-rail': '', 'aria-busy': pending,
    style: { display: 'grid', gap: 6, padding: '4px 2px', flexShrink: 0, maxHeight: 'min(24vh, 200px)', overflowY: 'auto', fontSize: '14px', fontWeight: 600, lineHeight: '20px' },
    children: [
      ...snapshot.providers.map(p => jsxs('div', {
        role: 'group', 'aria-label': p.label,
        children: [
          jsx('div', { style: { color: 'var(--ui-text-secondary)', overflowWrap: 'anywhere' }, children: p.label }),
          jsx('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 }, children: p.accounts.map(a => {
            const active = p.preferred === a.id
            const hasQuota = p.id === 'openai-codex' || p.id === 'xai-oauth'
            const reason = t('states.' + a.state) || (p.strategy !== 'fill_first' ? t('strategyUnsupported') : '')
            const choosable = !pending && !active && p.strategy === 'fill_first' && a.state === 'ready'
            const description = [shown(a), active && t('priority'), reason].filter(Boolean).join(' · ')
            if (renaming === a.id) return jsx('input', {
              key: a.id, autoFocus: true, value: draft, 'aria-label': t('newAccountName'),
              onChange: e => setDraft(e.target.value), onBlur: () => saveRename(a.id),
              onKeyDown: e => { if (e.key === 'Enter') saveRename(a.id); else if (e.key === 'Escape') setRenaming(null) },
              style: { width: '100%', padding: '2px 6px', borderRadius: 6, border: '1px solid var(--ui-accent)', background: 'var(--dt-card)', color: 'var(--ui-text-primary)', font: 'inherit' }
            })
            const button = jsx('button', {
              type: 'button', title: `${description} · ${t('rmbHint')}`, 'aria-label': description, 'aria-pressed': active,
              'aria-disabled': !choosable, 'aria-haspopup': 'menu',
              onClick: () => { if (choosable) tapChoose(p, a) }, onDoubleClick: () => tapRename(a),
              className: 'focus-visible:outline focus-visible:outline-2',
              style: { width: '100%', textAlign: 'left', padding: '3px 8px', minWidth: 0, overflowWrap: 'anywhere', borderRadius: 6, cursor: choosable ? 'pointer' : 'default',
                border: active ? '1px solid transparent' : '1px solid var(--ui-stroke-primary)',
                background: active ? 'linear-gradient(var(--dt-card), var(--dt-card)) padding-box, linear-gradient(90deg, red, yellow, lime, cyan, blue, magenta, red) border-box' : undefined,
                animation: active ? 'hermes-rgb 30s linear infinite' : undefined,
                color: reason && !active ? 'var(--ui-text-tertiary)' : 'var(--ui-text-primary)', opacity: reason && !active ? 0.55 : 1 },
              children: a.state === 'cooldown' && validReset(a.resetAt) ? `${shown(a)} · ${t('until', a.resetAt * 1000)}` : a.plan === 'free' ? `${shown(a)} · ${t('free')}` : shown(a)
            })
            return jsxs(ContextMenu, { onOpenChange: open => setOpenMenu(previous =>
              open && hasQuota && a.state === 'ready' ? a.id : previous === a.id ? null : previous), children: [
              jsx(ContextMenuTrigger, { asChild: true, children: button }),
              jsxs(ContextMenuContent, { style: { maxWidth: 'var(--radix-context-menu-content-available-width, 90vw)' }, children: [
                a.state === 'ready' && hasQuota && openMenu === a.id &&
                  jsx(LimitSummary, { context: snapshot.context, provider: p.id, account: a.id }),
                a.state === 'cooldown' && validReset(a.resetAt) &&
                  jsx(ContextMenuItem, { disabled: true, children: t('expectedReset', a.resetAt * 1000) }),
                a.state === 'dead' ? jsx(ContextMenuItem, { disabled: true, children: t('states.dead') }) :
                  (hasQuota && jsx(ContextMenuItem, {
                    disabled: pending || a.state === 'unavailable',
                    onSelect: () => void act('check_limit', p.id, a.id), children: t('checkLimit') })),
                jsx(ContextMenuItem, { onSelect: () => tapRename(a), children: t('rename') })
              ] })
            ] }, a.id)
          }) })
        ]
      }, p.id)),
      error && jsx('span', { role: 'alert', children: error }),
      notice && jsx('span', { role: 'status', children: notice })
    ]
  })
}

export default { id, name: 'Аккаунты провайдеров', register(ctx) {
  ctx.i18n.register(BUNDLES)
  ctx.register({ id: 'selector', area: 'sidebar.teamPulse.accounts', render: () => jsx(Accounts, {}) })
} }
