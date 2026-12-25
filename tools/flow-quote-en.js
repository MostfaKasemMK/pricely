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
location.hash = '#/profile'
await sleep(900)
steps.push({ step: 'to-english', clicked: await clickRe(/^English$/) })
location.hash = '#/new'
await sleep(1000)
const search = [...document.querySelectorAll('input')][0]
if (search) { setVal(search, 'logo'); await sleep(900) }
steps.push({ step: 'pick', clicked: await clickRe(/^Logo design/) })
steps.push({ step: 'continue-1', clicked: await clickRe(/^Continue$/) })
const hours = document.querySelector('input[type=number]')
if (hours) { setVal(hours, '18'); await sleep(400) }
steps.push({ step: 'continue-2', clicked: await clickRe(/^Continue$/) })
steps.push({ step: 'calculate', clicked: await clickRe(/^Calculate/) })
await sleep(1500)
const resultsText = txt()
steps.push({ step: 'results', hash: location.hash, len: resultsText.length })
steps.push({ step: 'save', clicked: await clickRe(/^Save project$/) })
await sleep(900)
steps.push({ step: 'preview', clicked: await clickRe(/Quote preview/) })
await sleep(1200)
const docText = txt()
steps.push({ step: 'doc', hash: location.hash, len: docText.length })
const arabic = (docText.match(/[\u0600-\u06FF][\u0600-\u06FF\s]{2,}/g) || []).map((s) => s.trim()).filter((s) => s.length > 2)
window.__out = JSON.stringify({
  steps,
  money: (resultsText.match(/[\d,]+(\.\d+)?\s*EGP/g) || []).slice(0, 8),
  docMoney: (docText.match(/[\d,]+(\.\d+)?\s*EGP/g) || []).slice(0, 8),
  arabicInDoc: arabic.slice(0, 6),
  resultsHead: resultsText.slice(0, 380).replace(/\n+/g, ' | '),
  docHead: docText.slice(0, 380).replace(/\n+/g, ' | '),
  errs,
}, null, 1)
return window.__out
