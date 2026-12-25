const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []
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
  b.click()
  await sleep(600)
  return true
}

const messy = [
  '\uFEFFcountry,currency,service,level,segment,min,median,max,source_url,collected_at,verified_at,sample_size,confidence,methodology',
  'EG,EGP,logo,mid,small,"2,000","3,500","6,000",https://example.com/a,2026-12-01,2026-12-02,٢٤,0.8,"survey, 2026"',
  'EG,EGP,brand,senior,any,9000,3500,6000,https://example.com/b,2026-12-01,,24,0.8,bad order',
  'SA,SAR,social,any,any,1200,2400,4800,https://example.com/c,2026-12-01,,10,1.5,bad confidence',
  'EG,EGP,logo,mid,small,1000,2000,4000,not-a-link,2026-12-01,,8,0.5,bad url',
].join('\r\n')

location.hash = '#/admin'
await sleep(1500)

let fields = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null)
if (fields.length >= 2) {
  setVal(fields[0], '4821')
  setVal(fields[1], '4821')
  await sleep(200)
  await clickRe(/^حدد رمز$/)
}
steps.push({ step: 'unlocked', tabs: /الخدمات/.test(txt()) })

await clickRe(/^مراجع السوق$/)
await clickRe(/استيراد CSV/)
const area = [...document.querySelectorAll('textarea')].find((t) => t.offsetParent !== null)
steps.push({ step: 'sheet-open', textarea: Boolean(area) })
if (area) {
  setVal(area, messy)
  await sleep(400)
  await clickRe(/^استيراد$/)
  await sleep(800)
}
const result = (txt().match(/اتضاف[^\n]*|تم استيراد[^\n]*|Imported[^\n]*|دخلت[^\n]*/) || [])[0] || null
steps.push({ step: 'import-result', line: result, tail: txt().slice(-260).replace(/\n/g, ' | ') })

location.hash = '#/market'
await sleep(1400)
steps.push({ step: 'market', head: txt().slice(0, 300).replace(/\n/g, ' | ') })

const stored = await new Promise((resolve) => {
  const req = indexedDB.open('pricely', 1)
  req.onsuccess = () => {
    const db = req.result
    const get = db.transaction('state', 'readonly').objectStore('state').get('app')
    get.onsuccess = () => {
      const s = get.result || {}
      resolve((s.benchmarks || []).map((b) => ({ country: b.country, service: b.service, min: b.minPrice, median: b.medianPrice, max: b.maxPrice, sample: b.sampleSize, conf: b.confidence, url: b.sourceUrl })))
      db.close()
    }
    get.onerror = () => resolve('read-failed')
  }
  req.onerror = () => resolve('open-failed')
})
steps.push({ step: 'stored', rows: stored })

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
