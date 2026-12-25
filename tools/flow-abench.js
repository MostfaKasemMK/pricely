const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const setVal = (el, v) => {
  const proto = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click(); await sleep(800); return true
}
location.hash = '#/admin'
await sleep(1000)
;[...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null).forEach((i) => setVal(i, '4821'))
await clickRe(/حدد رمز|دخول|Unlock/)
await sleep(1000)
await clickRe(/^مراجع السوق$/)
await sleep(900)
const btns = [...document.querySelectorAll('button')].map(b => (b.innerText||'').trim()).filter(Boolean).slice(0, 30)
window.__out = JSON.stringify({ hash: location.hash, head: (document.body.innerText||'').slice(0,120).replace(/\n+/g,' | '), btns, tail: (document.body.innerText || '').slice(-160).replace(/\n+/g, ' | ') }, null, 1)
return window.__out
