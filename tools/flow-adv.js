const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const setVal = (el, v) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }))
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
await sleep(1800)
const ul = document.querySelector('ul.space-y-2\\.5') || document.querySelector('ul')
const box = (el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, cls: (el.className || '').toString().slice(0, 60), y: Math.round(r.y), h: Math.round(r.height), txt: (el.innerText || '').trim().slice(0, 60) } }
const card = ul ? ul.parentElement : null
const kids = card ? [...card.children].map(box) : []
const lis = ul ? [...ul.children].map(box) : []
window.__out = JSON.stringify({ ul: ul ? box(ul) : null, lis, kids }, null, 1)
return window.__out
