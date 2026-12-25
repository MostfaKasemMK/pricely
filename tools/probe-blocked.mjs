// Same as probe.mjs, but installs a script before the app boots that makes
// storage unavailable: private-mode / blocked-cookies behaviour.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'

const BASE = process.env.URL || 'file:///workspace/pricely/dist-single/index.html'
const EXPR = process.env.EXPR_FILE ? readFileSync(process.env.EXPR_FILE, 'utf8').trim() : process.env.EXPR || '1'
const W = Number(process.env.W || 390)
const H = Number(process.env.H || 844)
const PORT = 9800 + Math.floor(Math.random() * 150)
const BLOCK = process.env.BLOCK || 'both' // both | idb | local

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/probe-blocked-${Date.now()}`, '--no-sandbox', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let wsUrl
for (let i = 0; i < 60 && !wsUrl; i += 1) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl
  } catch {}
  if (!wsUrl) await sleep(250)
}
const ws = new WebSocket(wsUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let id = 1
const pend = new Map()
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
})
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = id++
  pend.set(i, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)))
  ws.send(JSON.stringify({ id: i, method, params }))
})

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 })

const preload = `(() => {
  const mode = ${JSON.stringify(BLOCK)};
  if (mode === 'both' || mode === 'idb') {
    try {
      Object.defineProperty(window, 'indexedDB', { get() { throw new Error('blocked: indexedDB'); }, configurable: true });
    } catch (e) {}
  }
  if (mode === 'both' || mode === 'local') {
    const fail = () => { throw new Error('blocked: localStorage'); };
    try {
      Object.defineProperty(window, 'localStorage', { get() { return { getItem: fail, setItem: fail, removeItem: fail, clear: fail, key: fail, length: 0 }; }, configurable: true });
    } catch (e) {}
  }
  window.__errors = [];
  window.addEventListener('error', (e) => window.__errors.push(String(e.message || e)));
  window.addEventListener('unhandledrejection', (e) => window.__errors.push('reject: ' + String(e.reason)));
})()`

await send('Page.addScriptToEvaluateOnNewDocument', { source: preload })
await send('Page.navigate', { url: BASE })
await sleep(2200)

if (process.env.FLOW) {
  const flow = readFileSync(new URL(`./flow-${process.env.FLOW}.js`, import.meta.url).pathname, 'utf8')
  await send('Runtime.evaluate', { expression: `(async () => { ${flow} })()`, awaitPromise: true })
  await sleep(700)
}

const out = await send('Runtime.evaluate', { expression: `JSON.stringify(${EXPR})`, returnByValue: true })
console.log(out.result.value)

if (process.env.SHOT) {
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  const { writeFileSync, mkdirSync } = await import('node:fs')
  const { dirname } = await import('node:path')
  mkdirSync(dirname(process.env.SHOT), { recursive: true })
  writeFileSync(process.env.SHOT, Buffer.from(shot.data, 'base64'))
  console.log('shot: ' + process.env.SHOT)
}
ws.close()
chrome.kill()
