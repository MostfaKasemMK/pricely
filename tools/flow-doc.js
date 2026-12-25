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
await sleep(1500)
await clickRe(/حفظ المشروع|^حفظ$/)
await sleep(900)
const opened = await clickRe(/افتح عرض السعر للطباعة/)
await sleep(1200)
const full = txt()
const leak = ['مقارنة بالسوق','مراجعة بالقواعد','حجم العينة','موثق'].filter((k) => full.includes(k))
window.__out = JSON.stringify({ opened, hash: location.hash, len: full.length, marketLeak: leak, tail: full.slice(-220).replace(/\n+/g, ' | ') }, null, 1)
return window.__out
