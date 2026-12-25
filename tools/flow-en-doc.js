const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
location.hash = '#/profile'
await sleep(900)
const en = [...document.querySelectorAll('button')].find((b) => /^English$/.test((b.innerText || '').trim()))
if (en) en.click()
await sleep(700)
location.hash = '#/quote-doc/qte_demo1'
await sleep(1200)
window.__out = location.hash
return window.__out
