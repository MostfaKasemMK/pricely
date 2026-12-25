const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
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
location.hash = '#/new'
await sleep(1000)
const search = [...document.querySelectorAll('input')][0]
if (search) { setVal(search, 'لوجو'); await sleep(900) }
await clickRe(/تصميم لوجو/)
await clickRe(/^متابعة$/)
const hours = document.querySelector('input[type=number]')
if (hours) { setVal(hours, '18'); await sleep(400) }
await clickRe(/^متابعة$/)
await clickRe(/^(احسب|احسب السعر|احسب سعر)/)
await sleep(1600)
await sleep(400)
const grid = [...document.querySelectorAll('div')].find((el) => (el.className || '').toString().includes('lg:grid-cols-3'))
if (grid) grid.style.display = 'none'
await sleep(400)
window.__out = JSON.stringify({ hid: Boolean(grid) })
return window.__out
