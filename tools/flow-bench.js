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
  b.click(); await sleep(800); return true
}
const log = []
location.hash = '#/market'
await sleep(900)
await clickRe(/^الإدارة$/)
await sleep(700)
const pins = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
pins.forEach((i) => setVal(i, '4821'))
await clickRe(/حدد رمز|دخول/)
await sleep(900)
log.push({ at: 'unlocked', ok: txt().includes('مراجع السوق') })
await clickRe(/^مراجع السوق$/)
await sleep(800)
log.push({ at: 'benchmarks-tab', tail: txt().slice(-260).replace(/\n+/g, ' | ') })
const addBtn = await clickRe(/مرجع جديد|إضافة مرجع/)
await sleep(700)
const inputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
log.push({ at: 'form-open', addBtn, inputs: inputs.length, types: inputs.map((i) => i.type) })
const saveEmpty = await clickRe(/^(حفظ|احفظ|أضف)$/)
await sleep(600)
log.push({ at: 'save-empty', clicked: saveEmpty, error: (txt().match(/غير صالح[^\n]{0,80}|مطلوب[^\n]{0,60}/) || [])[0] || null })
const visible = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
const numeric = visible.filter((i) => i.type === 'number')
numeric.forEach((i, idx) => setVal(i, String([1200, 3500, 9000, 12, 0.8][idx] ?? 1)))
const text = visible.filter((i) => i.type === 'text' || i.type === '')
text.forEach((i) => {
  const ph = (i.placeholder || '').trim()
  if (ph === 'https://') setVal(i, 'https://example.com/pricing-survey-2026')
  else if (ph === 'YYYY-MM-DD') setVal(i, '2026-12-01')
  else setVal(i, 'اختبار')
})
const sels = [...document.querySelectorAll('select')]
sels.forEach((s) => { if (s.selectedIndex <= 0 && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })) } })
await sleep(400)
log.push({ at: 'save-valid', clicked: await clickRe(/^(حفظ|احفظ|أضف)$/) })
await sleep(900)
log.push({ at: 'after-save', hasRow: /n=/.test(txt()), tail: txt().slice(-220).replace(/\n+/g, ' | ') })
location.hash = '#/market'
await sleep(1000)
log.push({ at: 'market', count: (txt().match(/مرجع/g) || []).length, tail: txt().slice(-300).replace(/\n+/g, ' | ') })
window.__out = JSON.stringify({ log, errs }, null, 1)
return window.__out
