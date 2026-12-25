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
location.hash = '#/market'
await sleep(900)
await clickRe(/^الإدارة$/)
await sleep(600)
;[...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null).forEach((i) => setVal(i, '4821'))
await clickRe(/حدد رمز|دخول/)
await sleep(800)
await clickRe(/^مراجع السوق$/)
await sleep(700)
const before = txt()
await clickRe(/مرجع جديد/)
await sleep(600)
const nums = [...document.querySelectorAll('input[type=number]')].filter((i) => i.offsetParent !== null)
if (nums[0]) setVal(nums[0], '1000')
if (nums[1]) setVal(nums[1], '2000')
if (nums[2]) setVal(nums[2], '3000')
await sleep(300)
await clickRe(/^(حفظ|احفظ|أضف)$/)
await sleep(700)
const after = txt()
window.__out = JSON.stringify({
  invalidShown: after.includes('راجع الحقول المحددة'),
  rowsBefore: (before.match(/n=/g) || []).length,
  rowsAfter: (after.match(/n=/g) || []).length,
  errorLine: (after.match(/راجع الحقول المحددة[^\n]{0,60}/) || [])[0] || null,
}, null, 1)
return window.__out
