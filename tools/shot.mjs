// Headless-Chrome screenshot harness over CDP, serving the built single file on a real origin
// so IndexedDB (where the app keeps its state) works.
// Usage: bash tools/shoot.sh [route ...]
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const BASE = process.env.URL || 'http://127.0.0.1:8877/index.html'
const OUT = process.env.OUT || '/downloads/pricely-shots'
const WIDTHS = (process.env.WIDTHS || '1440,1920,390').split(',').map(Number)
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ['home']
const seed = JSON.parse(readFileSync(process.env.SEED || new URL('./seed.json', import.meta.url).pathname, 'utf8'))
const PORT = 9333 + Math.floor(Math.random() * 200)

mkdirSync(OUT, { recursive: true })

const chrome = spawn('google-chrome', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/cdp-${Date.now()}`,
  '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' })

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
  pend.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)))
  ws.send(JSON.stringify({ id: i, method, params }))
})

await send('Page.enable')
await send('Runtime.enable')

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

const go = async (url) => { await send('Page.navigate', { url }); await sleep(1700) }

for (const width of WIDTHS) {
  const height = width < 500 ? 844 : width < 1600 ? 900 : 1080
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 })
  await go(BASE)
  await send('Runtime.evaluate', { expression: seedScript, awaitPromise: true })
  await go(BASE)
  await send('Runtime.evaluate', { expression: seedScript, awaitPromise: true })
  for (const route of routes) {
    await go(`${BASE}#/${route.split('::')[0]}`)
    const flow = route.split('::')[1]
    if (flow) {
      const flowFile = existsSync(new URL(`./flow-${flow}.js`, import.meta.url)) ? `./flow-${flow}.js` : './flow.js'
      await send('Runtime.evaluate', { expression: `(async () => { ${readFileSync(new URL(flowFile, import.meta.url).pathname, 'utf8')} })()`, awaitPromise: true })
      await sleep(900)
    }
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: process.env.FULL === '1', ...(process.env.FULL === '1' ? { clip: { x: 0, y: 0, width, height: 4000, scale: 1 } } : {}) })
    writeFileSync(`${OUT}/${route.replaceAll('/', '-')}-${width}.png`, Buffer.from(shot.data, 'base64'))
    const probe = await send('Runtime.evaluate', {
      expression: `JSON.stringify({overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: document.body.scrollHeight})`,
      returnByValue: true,
    })
    console.log(`${route} @${width}: ${OUT}/${route}-${width}.png ${probe.result.value}`)
  }
}

ws.close()
chrome.kill()
