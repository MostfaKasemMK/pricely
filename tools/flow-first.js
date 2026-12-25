const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errs = []
window.addEventListener('error', (e) => errs.push('error: ' + (e.message || String(e))))
window.addEventListener('unhandledrejection', (e) => errs.push('reject: ' + String(e.reason)))
const log = []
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
const snap = (label) => log.push({
  label,
  hash: location.hash,
  head: txt().slice(0, 90).replace(/\n/g, ' | '),
  tail: txt().slice(-160).replace(/\n/g, ' | '),
  buttons: [...document.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).filter(Boolean).slice(0, 14),
})

// PATH A: start with my data -> onboarding -> finish
snap('welcome')
await clickRe(/أبدأ ببياناتي/)
snap('after start-with-data')
for (let step = 0; step < 5; step += 1) {
  const inputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
  inputs.forEach((i, idx) => {
    if (i.type === 'number') setVal(i, [30000, 20000, 60, 40, 200, 120][idx] ?? 100)
    else if (i.type === 'text' || i.type === '') setVal(i, 'مصطفى قاسم')
  })
  const selects = [...document.querySelectorAll('select')]
  selects.forEach((s) => {
    if (!s.value && s.options.length > 1) {
      s.value = s.options[1].value
      s.dispatchEvent(new Event('change', { bubbles: true }))
    }
  })
  await sleep(400)
  const advanced = await clickRe(/^(متابعة|Continue|إنهاء|Finish)$/)
  snap('onb step ' + step + (advanced ? ' advanced' : ' NO-BUTTON'))
  if (!advanced) break
  if (/#\/(home|dashboard)/.test(location.hash)) break
}
snap('after onboarding')

window.__out = JSON.stringify({ log, errs }, null, 1)
return window.__out
