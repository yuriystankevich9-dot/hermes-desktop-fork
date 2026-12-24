// node limits.test.mjs <plugins dir>: the rail plates must show the same numbers as the two dropdown plugins
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {limitRows, readClaude, codexAccount, readCodex} from '../limits22.mjs'

const dir = process.argv[2]
const cut = (text, from, to) => {
  const i = text.indexOf(from), j = text.indexOf(to, i)
  assert.ok(i >= 0 && j > i, from)
  return text.slice(i, j)
}
const claudeSrc = fs.readFileSync(`${dir}/claude-vps-status/plugin.js`, 'utf8')
const cloudSrc = fs.readFileSync(`${dir}/cloud-quota/plugin.js`, 'utf8')
const claude = new Function(cut(claudeSrc, 'const WINDOW_MS', 'function occupancy') + ';return {pace, paceLine}')()
const cloud = new Function(cut(cloudSrc, 'const isWindow', 'function Details') + ';return {isWindow, percent, pace, fmtMult}')()
const ru = {pace: m => `Скорость траты ${m}х`, unspent: n => `пропадёт ${n}% лимита`, endsAt: at => `закончится ${at}`, spent: 'лимит исчерпан'}
const date = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})

let bad = 0
const test = async (name, run) => {
  try { await run(); console.log('ok  ', name) } catch (e) { bad++; console.log('FAIL', name, '::', String(e.message).slice(0, 300)) }
}

const now = Date.UTC(2026, 11, 23, 14, 0), realNow = Date.now
Date.now = () => now
const at = hours => new Date(now + hours * 3600e3).toISOString()

await test('same rows, percents and pace as both dropdowns (2000 random windows)', () => {
  const kinds = ['session', 'daily', 'weekly', 'monthly', 'period']
  const spans = {session: 5, daily: 24, weekly: 168, monthly: 720, period: 100}
  let seed = 7, shown = 0
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 2000; i++) {
    const kind = kinds[i % 5]
    const remaining = rnd() < .1 ? 0 : rnd() < .1 ? 100 : Math.round(rnd() * 1e5) / 1e3
    const row = {kind, remaining, resetAt: rnd() < .1 ? null : at((rnd() * 1.3 - .1) * spans[kind])}
    const [mine] = limitRows([row], now, 'ru')
    assert.equal(!!mine, !!cloud.isWindow(row), JSON.stringify(row))
    if (!mine) continue
    shown++
    assert.equal(mine.value, cloud.percent(remaining))
    const p = cloud.pace(row)
    assert.equal(!!mine.pace, !!p, JSON.stringify(row))
    if (p) assert.equal(mine.pace.join(' · '), claude.paceLine(p, remaining, (key, m) => key === 'pace' ? ru.pace(cloud.fmtMult(p.burn / 100, 'ru')) : typeof ru[key] === 'function' ? ru[key](m) : ru[key], date), JSON.stringify(row))
    assert.equal(mine.reset, row.resetAt ? `Сброс: ${date.format(Date.parse(row.resetAt))}` : 'Время сброса неизвестно')
  }
  assert.ok(shown > 1000)
})
await test('broken windows are dropped, not drawn', () => {
  assert.deepEqual(limitRows(null, now, 'ru'), [])
  assert.deepEqual(limitRows([null, {}, {kind: 'title', remaining: 5}, {kind: 'weekly', remaining: '50'}, {kind: 'weekly', remaining: 101}, {kind: 'weekly', remaining: 50, resetAt: 'soon'}], now, 'en'), [])
})
const CLAUDE = {provider: 'claude-code-vps', windows: [{kind: 'session', remaining: 60, resetAt: at(3)}]}
const claudeIn = (...ids) => {
  const asked = []
  return {asked, request: async (method, params) => { asked.push([method, params.session_id, params.profile]); return ids.includes(params.session_id) ? CLAUDE : null }}
}
await test('open Claude chat: asked through it, and it is remembered', async () => {
  const {asked, request} = claudeIn('c1'), known = {}
  assert.equal(await readClaude(request, 'c1', 'default', known), CLAUDE)
  assert.equal(known.id, 'c1')
  assert.deepEqual(asked, [['plugin.claude-vps-status.read', 'c1', 'default']])
})
await test('a Codex chat or no chat at all: the last Claude chat answers', async () => {
  const {asked, request} = claudeIn('c1'), known = {id: 'c1'}
  assert.equal(await readClaude(request, 'x1', 'default', known), CLAUDE)
  assert.equal(await readClaude(request, null, 'default', known), CLAUDE)
  assert.equal(known.id, 'c1')
  assert.deepEqual(asked.map(a => a[1]), ['x1', 'c1', 'c1'])
})
await test('no Claude chat, no windows, no plugin: an error, so the last reading stays on screen', async () => {
  await assert.rejects(readClaude(async () => null, 's', 'p', {}))
  await assert.rejects(readClaude(async () => ({...CLAUDE, windows: [], error: true}), 's', 'p', {}))
  await assert.rejects(readClaude(async () => { throw Error('unknown method') }, 's', 'p', {id: 'c'}))
  await assert.rejects(readClaude(async () => assert.fail('nobody to ask'), null, 'p', {}), /no Claude limits/)
})
await test('Codex account: the chosen one, else the first ready, else the first', async () => {
  const pool = (accounts, preferred = null) => async () => ({providers: [{id: 'xai-oauth', preferred: 'g', accounts: [{id: 'g', state: 'ready'}]}, {id: 'openai-codex', preferred, accounts}]})
  const a = {id: 'a', state: 'cooldown'}, b = {id: 'b', state: 'ready'}, c = {id: 'c', state: 'ready'}
  assert.equal(await codexAccount(pool([a, b, c], 'c')), c)
  assert.equal(await codexAccount(pool([a, b, c], 'a')), a)
  assert.equal(await codexAccount(pool([a, b, c])), b)
  assert.equal(await codexAccount(pool([a])), a)
  assert.equal(await codexAccount(async () => ({providers: []})), null)
  assert.equal(await codexAccount(async () => null), null)
})
await test('Codex limits: seconds become dates, an exhausted account is not queried', async () => {
  const seconds = now / 1000 + 7200, asked = []
  const windows = [{kind: 'session', remaining: 1, resetAt: null}, {kind: 'weekly', remaining: 35.5, resetAt: seconds}]
  assert.deepEqual(await readCodex(async (...args) => { asked.push(args); return {windows} }, {id: 'a', state: 'ready'}),
    {provider: 'openai-codex', windows: [{kind: 'session', remaining: 1, resetAt: null}, {kind: 'weekly', remaining: 35.5, resetAt: at(2)}]})
  assert.deepEqual(asked, [['plugin.account-switch.limit_summary', {provider: 'openai-codex', account: 'a'}, 10_000]])
  const spent = await readCodex(async () => assert.fail('asked'), {id: 'a', state: 'cooldown', resetAt: seconds})
  assert.deepEqual(limitRows(spent.windows, now, 'ru').map(row => [row.value, row.reset]), [['0%', `Сброс: ${date.format(Date.parse(at(2)))}`]])
  await assert.rejects(readCodex(async () => ({windows: []}), {id: 'a', state: 'ready'}))
  await assert.rejects(readCodex(async () => { throw Error('timeout') }, {id: 'a', state: 'unavailable'}), /timeout/)
})
Date.now = realNow
console.log(bad ? `${bad} failed` : 'all ok')
process.exitCode = bad ? 1 : 0
