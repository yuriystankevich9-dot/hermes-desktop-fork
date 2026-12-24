// Subscription limits in the left rail: Codex above Claude, plus Grok while a Grok chat is open.
// Same server plugins and numbers as the status bar dropdowns and the account rail.
// patch22.py inlines this file into the renderer bundle; keep it free of imports.
const CLAUDE = 'claude-code-vps', CODEX = 'openai-codex', GROK = 'xai-oauth'
const NAMES = {[CLAUDE]: 'Claude VPS', [GROK]: 'Grok', [CODEX]: 'Codex'}
const KINDS = ['session', 'daily', 'weekly', 'monthly', 'period']
const HOUR = 3600e3
const SPANS = {session: 5 * HOUR, daily: 24 * HOUR, weekly: 168 * HOUR, monthly: 720 * HOUR}
const TEXT = {
  ru: {title: ['Лимиты ', ''], session: '5 ч', daily: 'День', weekly: 'Неделя', monthly: 'Месяц', period: 'Период',
    left: ['Осталось ', ''], reset: at => `Сброс: ${at}`, resetUnknown: 'Время сброса неизвестно', none: 'Нет данных', asOf: at => `Данные на ${at}`,
    pace: m => `Скорость траты ${m}х`, unspent: n => `пропадёт ${n}% лимита`, endsAt: at => `закончится ${at}`, spent: 'лимит исчерпан'},
  en: {title: ['', ' limits'], session: '5 h', daily: 'Day', weekly: 'Week', monthly: 'Month', period: 'Period',
    left: ['', ' left'], reset: at => `Resets ${at}`, resetUnknown: 'Reset time unavailable', none: 'No data', asOf: at => `As of ${at}`,
    pace: m => `Burn rate ${m}x`, unspent: n => `${n}% of the limit will be wasted`, endsAt: at => `ends ${at}`, spent: 'limit used up'}
}

export function limitRows(windows, now, lang) {
  const t = TEXT[lang]
  const date = new Intl.DateTimeFormat(lang, {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})
  return (Array.isArray(windows) ? windows : []).flatMap(row => {
    const left = row?.remaining
    const reset = row?.resetAt ? Date.parse(row.resetAt) : null
    if (!KINDS.includes(row?.kind) || !Number.isFinite(left) || left < 0 || left > 100 || reset !== null && !(reset > now)) return []
    const span = SPANS[row.kind], toReset = reset - now
    let pace = null, fast = false
    if (span && reset !== null && toReset <= span * 1.1) {
      const elapsed = Math.min(1, Math.max(0, 1 - toReset / span))
      const burn = elapsed > 0.005 ? (100 - left) / elapsed : 0
      const rate = burn >= 1000 ? String(Math.round(burn / 100)) : (burn / 100).toFixed(1).replace('.', lang === 'ru' ? ',' : '.')
      fast = burn > 100
      pace = [t.pace(rate), !fast ? t.unspent(Math.max(0, Math.round(left - Math.round(burn * toReset / span))))
        : left > 0 ? t.endsAt(date.format(now + left * span / burn)) : t.spent]
    }
    return [{kind: row.kind, name: t[row.kind], left, pace, fast,
      value: left > 0 && left < 1 ? '<1%' : left > 99 && left < 100 ? '>99%' : `${Math.round(left)}%`,
      reset: reset === null ? t.resetUnknown : t.reset(date.format(reset))}]
  })
}

// Every reader throws when there is nothing new, so the last reading stays on screen with its time.

// The limits belong to the subscription, but the plugin answers only for a Claude chat: ask with the open one,
// then with the last one that worked. `known` outlives the chat, so the block stays while a Codex chat is open.
export async function readClaude(request, session, profile, known) {
  for (const id of new Set([session, known.id])) {
    const value = id && await request('plugin.claude-vps-status.read', {session_id: id, profile}, 17_000).catch(() => null)
    if (value?.provider !== CLAUDE) continue
    known.id = id
    if (value.windows?.length) return value
    break
  }
  throw Error('no Claude limits')
}

// The account framed in the account rail; without a choice, the first ready one (the pool is spent in order).
export async function codexAccount(request) {
  const pool = (await request('plugin.account-switch.read', {}, 10_000))?.providers?.find(p => p.id === CODEX)
  const list = pool?.accounts ?? []
  return list.find(a => a.id === pool.preferred) ?? list.find(a => a.state === 'ready') ?? list[0] ?? null
}

export async function readCodex(request, account) {
  const iso = seconds => seconds ? new Date(seconds * 1000).toISOString() : null
  // The plugin does not query an exhausted account; the pool still knows when it comes back.
  if (account.state === 'cooldown') return {provider: CODEX, windows: [{kind: 'period', remaining: 0, resetAt: iso(account.resetAt)}]}
  const reply = await request('plugin.account-switch.limit_summary', {provider: CODEX, account: account.id}, 10_000)
  if (!reply?.windows?.length) throw Error('no Codex limits')
  return {provider: CODEX, windows: reply.windows.map(row => ({...row, resetAt: iso(row.resetAt)}))}
}

export function makeLimits({useEffect, useRef}, {jsx, jsxs}, host, useValue, useI18n, useQuery, usePick, focusedState) {
  function Plate({data, at, failed, account}) {
    const {locale} = useI18n()
    const lang = TEXT[locale] ? locale : 'en'
    const t = TEXT[lang]
    const title = t.title.join(NAMES[data.provider]), hint = [title, account].filter(Boolean).join(' · ')
    const rows = limitRows(data.windows, Date.now(), lang)
    const day = new Date(at).toDateString() === new Date().toDateString() ? {} : {day: 'numeric', month: 'short'}
    const old = failed && !!at && t.asOf(new Intl.DateTimeFormat(lang, {...day, hour: '2-digit', minute: '2-digit'}).format(at))
    return jsxs('section', {className: 'lim22', 'aria-label': title, 'data-limits': data.provider, 'data-at': at, 'data-old': !!old || undefined, title: old || undefined, children: [
      jsxs('strong', {className: 'lim22-title', children: [
        jsx('span', {className: 'lim22-word', children: t.title[0]}), NAMES[data.provider], jsx('span', {className: 'lim22-word', children: t.title[1]})]}, 'title'),
      ...(rows.length ? rows.map(row => jsxs('div', {className: 'lim22-row',
        title: [`${hint} · ${row.name}: ${t.left[0]}${row.value}${t.left[1]}`, row.pace?.join(' · '), row.reset].filter(Boolean).join('\n'), children: [
          jsxs('div', {className: 'lim22-head', children: [
            jsx('span', {children: row.name}),
            jsxs('b', {'data-spent': row.left === 0 || undefined, children: [
              jsx('span', {className: 'lim22-word', children: t.left[0]}), row.value, jsx('span', {className: 'lim22-word', children: t.left[1]})]})
          ]}),
          jsx('div', {className: 'lim22-bar', role: 'progressbar', 'aria-label': row.name, 'aria-valuemin': 0, 'aria-valuemax': 100,
            'aria-valuenow': row.left, children: jsx('i', {style: {width: `${Math.round(row.left)}%`, background: `hsl(${Math.round(row.left * 1.2)}, 70%, 45%)`}})}),
          row.pace && jsxs('div', {className: 'lim22-sub', 'data-fast': row.fast || undefined, children: [jsx('div', {children: row.pace[0]}, 'pace'), jsx('div', {children: row.pace[1]}, 'then')]}),
          jsx('div', {className: 'lim22-sub', children: row.reset})
        ]}, row.kind)) : [jsx('div', {className: 'lim22-none', children: t.none}, 'none')]),
      old && jsx('div', {className: 'lim22-sub', children: old}, 'old')
    ]})
  }

  function Reading({connection, profile}) {
    const focused = useValue(host.state.focusedSessionId)
    const owner = useValue(host.state.focusedSessionOwner)
    const route = usePick(focusedState, state => state ? `${state.provider}/${state.model}` : '')
    const session = owner?.connectionId === connection && owner.profile === profile ? focused : null
    const key = ['limits22', connection, profile]
    const every = {retry: false, staleTime: 30_000, refetchInterval: 60_000, gcTime: 300_000}

    // The last Claude reading survives a restart: the first chat opened may be a Codex one.
    const store = `limits22.claude:${connection}/${profile}`
    const known = useRef(null), chat = useRef(null)
    if (!known.current) try { known.current = JSON.parse(localStorage.getItem(store)) } catch {}
    known.current ??= {}
    chat.current = session
    const claude = useQuery({...every, queryKey: [...key, 'claude'], initialData: known.current.value, initialDataUpdatedAt: known.current.at,
      queryFn: async () => {
        const value = await readClaude(host.request, chat.current, profile, known.current)
        Object.assign(known.current, {value, at: Date.now()})
        try { localStorage.setItem(store, JSON.stringify(known.current)) } catch {}
        return value
      }})
    const missing = claude.isError || !claude.data
    useEffect(() => { if (session && missing) void claude.refetch() }, [session, route])

    // Asked often because the account is switched in the rail next door and nothing announces that; it only reads a local file.
    const account = useQuery({...every, queryKey: [...key, 'codex'], queryFn: () => codexAccount(host.request), staleTime: 10_000, refetchInterval: 15_000}).data
    const codex = useQuery({...every, queryKey: [...key, 'codex', account?.id, account?.state], enabled: !!account,
      queryFn: () => readCodex(host.request, account), placeholderData: last => last})

    // The open chat's own reading: the only source for Grok, and for an exhausted Codex account the one with real windows.
    const open = useQuery({...every, queryKey: [...key, session, route], enabled: !!session, placeholderData: last => last,
      queryFn: async () => await host.request('plugin.cloud-quota.read', {session_id: session, profile}, 17_000) ?? null})
    const own = open.data?.windows?.length ? open.data.provider : open.data?.provider === GROK ? GROK : null

    // dataUpdatedAt is read on purpose: the pace depends on the clock, so every poll repaints even with equal numbers.
    // While another account loads, the previous numbers stay, but not under the new account's name.
    const plate = (query, provider, account) => query.data || query.isError
      ? jsx(Plate, {data: query.data ?? {provider, windows: []}, at: query.dataUpdatedAt, failed: query.isError,
        account: query.isPlaceholderData ? undefined : account}, provider) : null
    const plates = [
      own === GROK && plate(open, GROK),
      own === CODEX ? plate(open, CODEX) : account && plate(codex, CODEX, account.label),
      (claude.data || known.current.id) && plate(claude, CLAUDE)
    ].filter(Boolean)
    return plates.length ? jsx('div', {className: 'lim22-list', children: plates}) : null
  }

  return function Limits22() {
    const connection = useValue(host.state.connectionId) || 'local'
    const profile = useValue(host.state.gatewayProfile)
    const gateway = useValue(host.state.gateway)
    return gateway === 'open' ? jsx(Reading, {connection, profile}, `${connection}/${profile}`) : null
  }
}
