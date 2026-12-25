const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []
const toastText = () => {
  const el = [...document.querySelectorAll('div')].find((d) => {
    const cls = typeof d.className === 'string' ? d.className : ''
    return cls.includes('pointer-events-none') && cls.includes('fixed')
  })
  return el ? (el.innerText || '').trim() : null
}
location.hash = '#/profile'
await sleep(1400)

// trigger a normal toast: press the profile save button
const exp = [...document.querySelectorAll('button')].find((b) => /تصدير/.test(b.innerText || ''))
steps.push({ step: 'export-button', found: Boolean(exp) })
if (exp) exp.click()
steps.push({ step: 't+0.3', toast: toastText() })
await sleep(1200)
steps.push({ step: 't+1.5', toast: toastText() })
await sleep(1500)
steps.push({ step: 't+3.0', toast: toastText() })
await sleep(2000)
steps.push({ step: 't+5.0', toast: toastText() })

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
