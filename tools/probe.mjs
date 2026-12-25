import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'

const BASE = process.env.URL || 'file:///workspace/pricely/dist-single/index.html'
const EXPR = process.env.EXPR_FILE ? readFileSync(process.env.EXPR_FILE, 'utf8').trim() : process.env.EXPR || '1'
const W = Number(process.env.W || 1440)
const H = Number(process.env.H || 900)
const PORT = 9600 + Math.floor(Math.random() * 200)
const seed = JSON.parse(readFileSync(process.env.SEED || new URL('./seed.json', import.meta.url).pathname, 'utf8'))

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/probe-${Date.now()}`, '--no-sandbox', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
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
await send('Page.navigate', { url: BASE })
await sleep(1600)

const seedScript = `(async () => {
  const SEED = ${JSON.stringify(seed)};
  await new Promise((resolve, reject) => {
    const req = indexedDB.open('pricely', 1);
    req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains('state')) db.createObjectStore('state'); };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put(SEED, 'app');
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
  return 'seeded';
})()`
await send('Runtime.evaluate', { expression: seedScript, awaitPromise: true })
await send('Page.navigate', { url: `${BASE}${process.env.HASH || '#/home'}` })
await sleep(1500)
await send('Runtime.evaluate', { expression: seedScript, awaitPromise: true })
await send('Page.reload', {})
await sleep(1800)
if (process.env.FLOW) {
  const flow = readFileSync(new URL(`./flow-${process.env.FLOW}.js`, import.meta.url).pathname, 'utf8')
  await send('Runtime.evaluate', { expression: `(async () => { ${flow} })()`, awaitPromise: true })
  await sleep(700)
}
const out = await send('Runtime.evaluate', { expression: `JSON.stringify(${EXPR})`, returnByValue: true })
console.log(out.result.value)
ws.close()
chrome.kill()
