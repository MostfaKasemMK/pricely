const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const setVal = (el, v) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click()
  await sleep(450)
  return true
}
const inputs = () => [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)

location.hash = '#/admin'
await sleep(1400)
let fields = inputs()
if (fields.length >= 2) {
  setVal(fields[0], '4821')
  setVal(fields[1], '4821')
  await sleep(200)
  await clickRe(/^حدد رمز$/)
}
await clickRe(/^قفل$/)
for (let i = 1; i <= 5; i += 1) {
  fields = inputs()
  if (fields[0]) setVal(fields[0], '9999')
  await sleep(120)
  await clickRe(/^فتح$/)
}
await sleep(300)
return 'cooling'
