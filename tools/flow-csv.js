const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const errs = []
window.addEventListener('error', (e) => errs.push('error: ' + (e.message || String(e))))
window.addEventListener('unhandledrejection', (e) => errs.push('reject: ' + String(e.reason)))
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
const log = []
location.hash = '#/market'
await sleep(900)
await clickRe(/^الإدارة$/)
await sleep(600)
;[...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null).forEach((i) => setVal(i, '4821'))
await clickRe(/حدد رمز|دخول/)
await sleep(800)
await clickRe(/^مراجع السوق$/)
await sleep(700)
log.push({ at: 'buttons', labels: [...document.querySelectorAll('button')].map((b) => (b.innerText || '').trim()).filter((l) => /CSV/.test(l)) })
await clickRe(/^استيراد CSV$/)
await sleep(700)
const area = document.querySelector('textarea')
const csv = [
  'country,currency,service,level,segment,min,median,max,source_url,collected_at,verified_at,sample_size,confidence,methodology',
  'EG,EGP,logo,any,any,8000,12000,18000,https://example.com/a,2026-12-01,2026-12-02,12,0.8,Survey A',
  'SA,SAR,brand,senior,small,15000,22000,30000,https://example.com/b,2026-11-20,,9,0.6,Survey B',
  'EG,EGP,logo,any,any,0,12000,18000,,2026-12-01,,0,2,Broken row',
].join('\n')
if (area) setVal(area, csv)
await sleep(400)
const ran = await clickRe(/^(استيراد|Import)$/)
await sleep(900)
log.push({ at: 'imported', ran, result: (txt().match(/اتضاف[^\n]{0,40}|Imported[^\n]{0,40}/) || [])[0] || null })
await sleep(400)
log.push({ at: 'rows', count: (txt().match(/n=/g) || []).length, tail: txt().slice(-220).replace(/\n+/g, ' | ') })
window.__out = JSON.stringify({ log, errs }, null, 1)
return window.__out
