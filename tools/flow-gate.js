const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const txt = () => document.body.innerText || ''
const setVal = (el, v) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click()
  await sleep(800)
  return true
}
location.hash = '#/new'
await sleep(1000)
const search = [...document.querySelectorAll('input')][0]
if (search) {
  setVal(search, 'لوجو')
  await sleep(900)
}
await clickRe(/تصميم لوجو/)
await clickRe(/^متابعة$/)
const hours = document.querySelector('input[type=number]')
if (hours) {
  setVal(hours, '18')
  await sleep(400)
}
await clickRe(/^متابعة$/)
await clickRe(/^(احسب|احسب السعر|احسب سعر)/)
await sleep(1600)

const label = [...document.querySelectorAll('div,span')].find((el) => (el.textContent || '').trim() === 'مقارنة بالسوق')
if (label) label.scrollIntoView({ block: 'center' })
await sleep(500)

const body = txt()
const marketIndex = body.indexOf('السوق')
const card = marketIndex >= 0 ? body.slice(Math.max(0, marketIndex - 400), marketIndex + 700) : body.slice(-900)
window.__gate = JSON.stringify({
  hash: location.hash,
  hasRange: /\d[\d,]*\s*[–-]\s*\d/.test(body),
  card: card.replace(/\n/g, ' | '),
})
return window.__gate
