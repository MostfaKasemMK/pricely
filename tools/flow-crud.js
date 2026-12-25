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

location.hash = '#/expenses'
await sleep(900)
await clickRe(/مصروف جديد/)
await sleep(700)
const inputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
log.push({ at: 'expense-form', inputs: inputs.length, types: inputs.map((i) => i.type) })
inputs.forEach((i) => {
  if (i.type === 'number') setVal(i, '1750')
  else if (i.type === 'text') setVal(i, 'اختبار إضافة مصروف')
})
const sels = [...document.querySelectorAll('select')]
sels.forEach((s) => { if (!s.value && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })) } })
await sleep(400)
log.push({ at: 'expense-save', clicked: await clickRe(/^حفظ$/) })
await sleep(900)
const after = txt()
log.push({ at: 'expense-after', hasNew: after.includes('اختبار إضافة مصروف') })

location.hash = '#/clients'
await sleep(900)
await clickRe(/عميل جديد/)
await sleep(700)
const cInputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
log.push({ at: 'client-form', inputs: cInputs.length })
cInputs.forEach((i, idx) => setVal(i, idx === 0 ? 'عميل اختبار' : idx === 1 ? 'شركة اختبار' : idx === 2 ? 'test@example.com' : '+201000000009'))
const cSels = [...document.querySelectorAll('select')]
cSels.forEach((s) => { if (!s.value && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })) } })
await sleep(400)
log.push({ at: 'client-save', clicked: await clickRe(/^حفظ$/) })
await sleep(900)
log.push({ at: 'client-after', hasNew: txt().includes('عميل اختبار') })

const opened = await clickRe(/عميل اختبار/)
await sleep(800)
const editInputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
if (editInputs[0]) setVal(editInputs[0], 'عميل اختبار معدّل')
await sleep(300)
log.push({ at: 'client-edit-save', clicked: await clickRe(/^حفظ$/) })
await sleep(800)
log.push({ at: 'client-edited', ok: txt().includes('عميل اختبار معدّل'), opened })

window.__out = JSON.stringify({ log, errs }, null, 1)
return window.__out
