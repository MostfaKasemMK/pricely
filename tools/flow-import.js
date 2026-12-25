const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errs = []
window.addEventListener('error', (e) => errs.push('error: ' + (e.message || String(e))))
window.addEventListener('unhandledrejection', (e) => errs.push('reject: ' + String(e.reason)))
const steps = []

const toastText = () => {
  const el = [...document.querySelectorAll('div')].find((d) => {
    const cls = typeof d.className === 'string' ? d.className : ''
    return cls.includes('pointer-events-none') && cls.includes('fixed')
  })
  return el ? (el.innerText || '').trim() : null
}

location.hash = '#/profile'
await sleep(1200)

const fileInput = () => [...document.querySelectorAll('input[type=file]')].find((i) => /استرجاع/.test((i.parentElement && i.parentElement.innerText) || ''))

const restore = async (text, name) => {
  const input = fileInput()
  if (!input) return { error: 'no-file-input' }
  const dt = new DataTransfer()
  dt.items.add(new File([text], name, { type: 'application/json' }))
  input.files = dt.files
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await sleep(300)
  const t1 = toastText()
  await sleep(700)
  const t2 = toastText()
  return { t1, t2 }
}

steps.push({ step: 'valid-first', ...(await restore(JSON.stringify({ settings: { lang: 'ar' }, quotes: [], clients: [] }), 'ok.json')) })
await sleep(2600)
steps.push({ step: 'settings-only', ...(await restore('{"settings":{}}', 'random.json')) })
await sleep(2600)
steps.push({ step: 'broken', ...(await restore('{not json', 'broken.json')) })
await sleep(2600)
steps.push({ step: 'no-settings-array-only', ...(await restore('{"quotes":[]}', 'arr.json')) })

window.__out = JSON.stringify({ steps, errs }, null, 1)
return window.__out
