const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const txt = () => document.body.innerText || ''
const setVal = (el, v) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v))
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }))
}
const clickRe = async (re, last) => {
  const all = [...document.querySelectorAll('button')].filter((x) => re.test((x.innerText || '').trim()))
  const b = last ? all[all.length - 1] : all[0]
  if (!b) return false
  b.click(); await sleep(800); return true
}
const log = []
location.hash = '#/market'
await sleep(900)
await clickRe(/^الإدارة$/)
await sleep(700)
;[...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null).forEach((i) => setVal(i, '4821'))
await clickRe(/حدد رمز|دخول/)
await sleep(900)
await clickRe(/^مراجع السوق$/)
await sleep(800)
const rowsBefore = (txt().match(/n=/g) || []).length
await clickRe(/مرجع جديد|إضافة مرجع/)
await sleep(800)
const f = [...document.querySelectorAll('input,select,textarea')].filter((e) => e.offsetParent !== null)
log.push({ at: 'form', count: f.length })
setVal(f[3], '8000'); setVal(f[4], '12000'); setVal(f[5], '18000')
setVal(f[6], 'القاهرة')
setVal(f[8], 'survey')
setVal(f[9], 'https://example.com/logo-pricing-survey')
setVal(f[10], '2026-12-01')
setVal(f[11], '2026-12-05')
setVal(f[12], '2')
setVal(f[13], '0.3')
setVal(f[14], 'استبيان استوديوهات — بيانات تجريبية للاختبار')
await sleep(400)
const saved = await clickRe(/^حفظ$/, true)
await sleep(1200)
log.push({ at: 'saved', saved, toastOrErr: (txt().match(/اتحفظ|راجع الحقول[^\n]{0,80}/) || [])[0] || null })
const rowsAfter = (txt().match(/n=/g) || []).length
log.push({ at: 'rows', rowsBefore, rowsAfter, rowLine: (txt().match(/[^\n]*n=2[^\n]*/) || [])[0] || null })

location.hash = '#/new'
await sleep(1200)
const search = [...document.querySelectorAll('input')].find((i) => i.offsetParent !== null)
if (search) { setVal(search, 'لوجو'); await sleep(900) }
await clickRe(/تصميم لوجو/)
await clickRe(/^متابعة$/)
const hours = document.querySelector('input[type=number]')
if (hours) { setVal(hours, '18'); await sleep(400) }
await clickRe(/^متابعة$/)
await clickRe(/^(احسب|احسب السعر|احسب سعر)/)
await sleep(1800)
const t = txt()
const idx = t.indexOf('مقارنة بالسوق')
log.push({
  at: 'result',
  hasCard: idx >= 0,
  card: idx >= 0 ? t.slice(idx, idx + 320).replace(/\n+/g, ' | ') : t.slice(-260).replace(/\n+/g, ' | '),
})
const grid = [...document.querySelectorAll('div')].find((el) => (el.className || '').toString().includes('lg:grid-cols-3'))
if (grid) grid.style.display = 'none'
await sleep(400)
window.__out = JSON.stringify({ hid: Boolean(grid) })
return window.__out
