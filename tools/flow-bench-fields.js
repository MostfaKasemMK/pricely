const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const setVal = (el, v) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click(); await sleep(800); return true
}
location.hash = '#/market'
await sleep(900)
await clickRe(/^الإدارة$/)
await sleep(700)
;[...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null).forEach((i) => setVal(i, '4821'))
await clickRe(/حدد رمز|دخول/)
await sleep(900)
await clickRe(/^مراجع السوق$/)
await sleep(800)
await clickRe(/مرجع جديد|إضافة مرجع/)
await sleep(800)
const labelOf = (el) => {
  let p = el
  for (let i = 0; i < 4 && p; i += 1) { p = p.parentElement; if (p && p.querySelector('label,span,div') && (p.innerText || '').trim()) break }
  const wrap = el.closest('div')
  return ((wrap && wrap.innerText) || '').trim().split('\n')[0].slice(0, 30)
}
const fields = [...document.querySelectorAll('input,select,textarea')].filter((e) => e.offsetParent !== null).map((e, i) => ({
  i, tag: e.tagName, type: e.type || '', ph: e.placeholder || '', val: (e.value || '').slice(0, 18), label: labelOf(e),
  opts: e.tagName === 'SELECT' ? [...e.options].slice(0, 6).map((o) => o.value) : undefined,
}))
window.__out = JSON.stringify({ fields }, null, 1)
return window.__out
