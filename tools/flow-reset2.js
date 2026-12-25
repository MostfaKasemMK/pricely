const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []
const head = () => (document.body.innerText || '').slice(0, 150).replace(/\n/g, ' | ')

location.hash = '#/profile'
await sleep(1500)
window.confirm = () => true
const wipe = [...document.querySelectorAll('button')].find((b) => /مسح البيانات/.test(b.innerText || ''))
steps.push({ step: 'wipe-button', found: Boolean(wipe), label: wipe ? wipe.innerText.trim() : null })
if (wipe) wipe.click()
await sleep(1500)
steps.push({ step: 'after-wipe', hash: location.hash, head: head() })

location.hash = '#/dashboard'
await sleep(1200)
steps.push({ step: 'dashboard', hash: location.hash, head: head() })

location.hash = '#/projects'
await sleep(1200)
steps.push({ step: 'projects', hash: location.hash, head: head() })

location.hash = '#/market'
await sleep(1200)
steps.push({ step: 'market', hash: location.hash, head: head() })

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
