const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []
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
  b.click()
  await sleep(500)
  return true
}
const stored = () =>
  new Promise((resolve) => {
    const req = indexedDB.open('pricely', 1)
    req.onsuccess = () => {
      const db = req.result
      const get = db.transaction('state', 'readonly').objectStore('state').get('app')
      get.onsuccess = () => {
        const s = get.result || {}
        resolve((s.expenses || []).map((e) => ({ label: e.label, amount: e.amount, currency: e.currency })))
        db.close()
      }
      get.onerror = () => resolve('read-failed')
    }
    req.onerror = () => resolve('open-failed')
  })

const pasteInto = async (input, text) => {
  const dt = new DataTransfer()
  dt.setData('text/plain', text)
  const event = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })
  input.dispatchEvent(event)
  await sleep(400)
}

const addExpense = async (label, pasteText) => {
  await clickRe(/^مصروف جديد$/)
  const inputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
  const textInput = inputs.find((i) => i.type === 'text' || i.type === '')
  const numberInput = inputs.find((i) => i.type === 'number')
  if (!textInput || !numberInput) return { error: 'inputs-not-found', count: inputs.length }
  setVal(textInput, label)
  await sleep(200)
  await pasteInto(numberInput, pasteText)
  const shown = numberInput.value
  await clickRe(/^حفظ$/)
  await sleep(600)
  return { shown, stored: await stored() }
}

location.hash = '#/expenses'
await sleep(1500)
steps.push({ step: 'start', stored: await stored() })

steps.push({ step: 'paste-comma', ...(await addExpense('اختبار فاصلة', '1,200')) })
steps.push({ step: 'paste-arabic', ...(await addExpense('اختبار عربي', '٥٠٠')) })
steps.push({ step: 'paste-currency', ...(await addExpense('اختبار عملة', '900 ر.س')) })
steps.push({ step: 'paste-zero', ...(await addExpense('اختبار صفر', '0')) })
steps.push({ step: 'paste-garbage', ...(await addExpense('اختبار كلام', 'مفيش')) })

steps.push({ step: 'final', stored: await stored(), toast: (txt().match(/[^\n]*مصروف[^\n]*/) || [])[0] || null })

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
