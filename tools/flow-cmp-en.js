const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const txt = () => document.body.innerText || ''
const setVal = (el, v) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click(); await sleep(800); return true
}
location.hash = '#/profile'
await sleep(900)
await clickRe(/^English$/)
await sleep(600)
location.hash = '#/new'
await sleep(1000)
const search = [...document.querySelectorAll('input')][0]
if (search) { setVal(search, 'logo'); await sleep(900) }
await clickRe(/^Logo design/)
await clickRe(/^Continue$/)
const hours = document.querySelector('input[type=number]')
if (hours) { setVal(hours, '18'); await sleep(400) }
await clickRe(/^Continue$/)
await clickRe(/^(Calculate|Calculate price)/)
await sleep(1800)
const t = txt()
const m = t.match(/market comparison/i); const i = m ? m.index : -1
const arabic = (t.match(/[\u0600-\u06FF][\u0600-\u06FF\s]{2,}/g) || []).map((s) => s.trim()).filter((s) => s.length > 2)
const grid = [...document.querySelectorAll('div')].find((el) => (el.className || '').toString().includes('lg:grid-cols-3'))
if (grid) grid.style.display = 'none'
await sleep(400)
window.__out = JSON.stringify({
  dir: document.documentElement.dir,
  hasCard: i >= 0,
  card: i >= 0 ? t.slice(i, i + 300).replace(/\n+/g, ' | ') : t.slice(-300).replace(/\n+/g, ' | '),
  script: (t.match(/Hi\. For[\s\S]*?built\./) || [''])[0].replace(/\n+/g, ' '),
  arabicLeftovers: arabic.slice(0, 8),
}, null, 1)
return window.__out
