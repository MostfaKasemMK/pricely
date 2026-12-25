const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
location.hash = '#/profile'
await sleep(1500)
const wipe = [...document.querySelectorAll('button')].find((b) => /مسح البيانات/.test(b.innerText || ''))
if (wipe) wipe.scrollIntoView({ block: 'center' })
await sleep(500)
return wipe ? wipe.innerText.trim() : 'not-found'
