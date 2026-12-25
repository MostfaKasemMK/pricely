const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []
const txt = () => document.body.innerText || ''
const setVal = (el, v) => {
  const proto = HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click()
  await sleep(500)
  return true
}
const inputs = () => [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)

location.hash = '#/admin'
await sleep(1400)
steps.push({ step: 'locked', inputs: inputs().length, head: txt().slice(0, 90).replace(/\n/g, ' | ') })

// set a passcode
let fields = inputs()
if (fields.length >= 2) {
  setVal(fields[0], '4821')
  setVal(fields[1], '4821')
  await sleep(200)
  steps.push({ step: 'set-pin', clicked: await clickRe(/^حدد رمز$/) })
}
steps.push({ step: 'after-set', unlockedTabs: /الخدمات/.test(txt()), head: txt().slice(0, 80).replace(/\n/g, ' | ') })

// lock again
steps.push({ step: 'lock', clicked: await clickRe(/^قفل$/) })
steps.push({ step: 'relocked', head: txt().slice(0, 90).replace(/\n/g, ' | ') })

// five wrong tries
for (let i = 1; i <= 5; i += 1) {
  fields = inputs()
  if (fields[0]) setVal(fields[0], '9999')
  await sleep(150)
  await clickRe(/^فتح$/)
  steps.push({ step: 'wrong-' + i, err: /الرمز غلط/.test(txt()), cool: /استنى \d+ ثانية/.test(txt()) })
}

const coolText = (txt().match(/استنى \d+ ثانية[^\n]*/) || [])[0] || null
const btn = [...document.querySelectorAll('button')].find((b) => /^فتح$/.test((b.innerText || '').trim()))
steps.push({ step: 'cooldown', text: coolText, buttonDisabled: btn ? btn.disabled : null })

// a correct passcode must not get through during the cooldown
fields = inputs()
if (fields[0]) setVal(fields[0], '4821')
await sleep(150)
await clickRe(/^فتح$/)
steps.push({ step: 'right-during-cooldown', unlockedTabs: /الخدمات/.test(txt()) })

// wait out the cooldown, then the right passcode opens it
await sleep(31000)
fields = inputs()
if (fields[0]) setVal(fields[0], '4821')
await sleep(150)
await clickRe(/^فتح$/)
steps.push({ step: 'right-after-cooldown', unlockedTabs: /الخدمات/.test(txt()), head: txt().slice(0, 80).replace(/\n/g, ' | ') })

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
