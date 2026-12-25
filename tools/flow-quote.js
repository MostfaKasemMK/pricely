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
const steps = []

location.hash = '#/new'
await sleep(1000)
const search = [...document.querySelectorAll('input')][0]
if (search) { setVal(search, 'لوجو'); await sleep(900) }
steps.push({ step: 'search', clicked: await clickRe(/تصميم لوجو/) })
steps.push({ step: 'continue-1', clicked: await clickRe(/^متابعة$/) })
const hours = document.querySelector('input[type=number]')
if (hours) { setVal(hours, '18'); await sleep(400) }
steps.push({ step: 'continue-2', clicked: await clickRe(/^متابعة$/) })
steps.push({ step: 'calculate', clicked: await clickRe(/^(احسب|احسب السعر|احسب سعر)/) })
await sleep(1500)
const resultsText = txt()
const resultsHash = location.hash
steps.push({ step: 'results', hash: resultsHash, len: resultsText.length })

const money = (resultsText.match(/[\d,]+(\.\d+)?\s*ج\.م/g) || []).slice(0, 12)

steps.push({ step: 'save', clicked: await clickRe(/حفظ المشروع|^حفظ$/) })
await sleep(900)
steps.push({ step: 'preview', clicked: await clickRe(/معاينة العرض/) })
await sleep(1200)
const docText = txt()
steps.push({ step: 'doc', hash: location.hash, len: docText.length })
const docMoney = (docText.match(/[\d,]+(\.\d+)?\s*ج\.م/g) || []).slice(0, 12)

window.__out = JSON.stringify({
  steps,
  money,
  docMoney,
  resultsHead: resultsText.slice(0, 420).replace(/\n+/g, ' | '),
  docHead: docText.slice(0, 420).replace(/\n+/g, ' | '),
  errs,
}, null, 1)
return window.__out
