const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []

const storedNow = () =>
  new Promise((resolve) => {
    const req = indexedDB.open('pricely', 1)
    req.onsuccess = () => {
      const db = req.result
      const get = db.transaction('state', 'readonly').objectStore('state').get('app')
      get.onsuccess = () => {
        const s = get.result || {}
        resolve({
          quotes: (s.quotes || []).length,
          clients: (s.clients || []).map((c) => c.name),
          expenses: (s.expenses || []).length,
          firstQuotePrice: s.quotes && s.quotes[0] && s.quotes[0].result && s.quotes[0].result.tiers && s.quotes[0].result.tiers.recommended.price,
        })
        db.close()
      }
      get.onerror = () => resolve({ error: 'read-failed' })
    }
    req.onerror = () => resolve({ error: 'open-failed' })
  })

location.hash = '#/profile'
await sleep(1400)
steps.push({ step: 'before', stored: await storedNow() })

// 1) export: capture the blob instead of downloading it
const captured = []
const realCreate = URL.createObjectURL.bind(URL)
URL.createObjectURL = (blob) => {
  captured.push(blob)
  return realCreate(blob)
}
const realClick = HTMLAnchorElement.prototype.click
HTMLAnchorElement.prototype.click = function () {
  return undefined
}
const exp = [...document.querySelectorAll('button')].find((b) => /تصدير/.test(b.innerText || ''))
if (exp) exp.click()
await sleep(500)
HTMLAnchorElement.prototype.click = realClick
URL.createObjectURL = realCreate

let text = captured.length ? await captured[0].text() : ''
steps.push({ step: 'exported', bytes: text.length, hasMarker: text.includes('pricely-backup') })

// 2) tamper one client name so the restore has something provable to write
text = text.replace('نور الدين', 'عميل مرجّع')
steps.push({ step: 'tampered', contains: text.includes('عميل مرجّع') })

// 3) restore that file
const input = [...document.querySelectorAll('input[type=file]')].find((i) => /استرجاع/.test((i.parentElement && i.parentElement.innerText) || ''))
const dt = new DataTransfer()
dt.items.add(new File([text], 'pricely-backup-2026-12-25.json', { type: 'application/json' }))
input.files = dt.files
input.dispatchEvent(new Event('change', { bubbles: true }))
await sleep(900)

steps.push({ step: 'after', stored: await storedNow() })
steps.push({ step: 'note', text: (document.body.innerText.match(/تم استرجاع البيانات|مش نسخة احتياطية/g) || []).slice(0, 2) })

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
