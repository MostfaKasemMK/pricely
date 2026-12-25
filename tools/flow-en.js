const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
location.hash = '#/profile'
await sleep(900)
const en = [...document.querySelectorAll('button')].find((b) => /^English$/.test((b.innerText || '').trim()))
if (en) en.click()
await sleep(900)
const routes = ['#/home', '#/dashboard', '#/projects', '#/clients', '#/expenses', '#/market', '#/profile', '#/new', '#/worth']
const out = {}
for (const r of routes) {
  location.hash = r
  await sleep(800)
  const t = document.body.innerText || ''
  const arabic = (t.match(/[\u0600-\u06FF][\u0600-\u06FF\s]{2,}/g) || []).map((s) => s.trim()).filter((s) => s.length > 2)
  out[r] = { arabicCount: arabic.length, sample: arabic.slice(0, 6) }
}
out.sidebar = (document.body.innerText || '').split('\n').slice(0, 4)
window.__out = JSON.stringify(out, null, 1)
return window.__out
