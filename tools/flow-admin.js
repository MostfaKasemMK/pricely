const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errs = []
window.addEventListener('error', (e) => errs.push('error: ' + (e.message || String(e))))
window.addEventListener('unhandledrejection', (e) => errs.push('reject: ' + String(e.reason)))
const txt = () => document.body.innerText || ''
const setVal = (el, v) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click(); await sleep(900); return true
}
const log = []
location.hash = '#/market'
await sleep(900)
log.push({ at: 'market', clicked: await clickRe(/^الإدارة$/) })
await sleep(600)
const pins = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
log.push({ at: 'pin-screen', inputs: pins.length, head: txt().slice(0, 160).replace(/\n+/g, ' | ') })
pins.forEach((i) => setVal(i, '4821'))
await sleep(300)
const setBtn = await clickRe(/حدد رمز|دخول|Unlock/)
log.push({ at: 'after-pin', clicked: setBtn, head: txt().slice(0, 220).replace(/\n+/g, ' | ') })
await sleep(900)
log.push({ at: 'admin-open', head: txt().slice(0, 260).replace(/\n+/g, ' | '), buttons: [...document.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).filter(Boolean).slice(0, 16) })
for (const label of ['المراجع', 'العوامل', 'السجل', 'الملاحظات', 'الخدمات']) {
  const ok = await clickRe(new RegExp('^' + label))
  await sleep(700)
  log.push({ at: 'tab ' + label, ok, head: txt().slice(0, 200).replace(/\n+/g, ' | ') })
}
window.__out = JSON.stringify({ log, errs }, null, 1)
return window.__out
