const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
if (!window.__err) {
  window.__err = []
  window.addEventListener('error', (e) => window.__err.push('error: ' + (e.message || String(e))))
  window.addEventListener('unhandledrejection', (e) => window.__err.push('reject: ' + String(e.reason)))
}
const routes = ['#/home', '#/dashboard', '#/projects', '#/clients', '#/expenses', '#/market', '#/profile', '#/new']
const report = []
for (const r of routes) {
  location.hash = r
  await sleep(900)
  const text = document.body.innerText || ''
  const bad = []
  for (const token of ['NaN', 'undefined', 'Infinity', '[object Object]', 'null']) {
    const idx = text.indexOf(token)
    if (idx >= 0) bad.push(token + ' :: ' + text.slice(Math.max(0, idx - 60), idx + 40).replace(/\n/g, ' | '))
  }
  report.push({
    route: r,
    len: text.length,
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    bad,
    buttons: [...document.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).filter(Boolean).slice(0, 40),
  })
}
window.__out = JSON.stringify({ report, errs: window.__err }, null, 1); return window.__out
