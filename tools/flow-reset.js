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
          hasProfile: Boolean(s.profile),
          quotes: (s.quotes || []).length,
          clients: (s.clients || []).length,
          expenses: (s.expenses || []).length,
          benchmarks: (s.benchmarks || []).length,
          targetMargin: s.settings && s.settings.targetMargin,
          lang: s.settings && s.settings.lang,
          adminPin: Boolean(s.settings && s.settings.adminPinHash),
        })
        db.close()
      }
      get.onerror = () => resolve({ error: 'read-failed' })
    }
    req.onerror = () => resolve({ error: 'open-failed' })
  })

const localNow = () => {
  try {
    const raw = localStorage.getItem('pricely:state:v1')
    if (!raw) return { present: false }
    const s = JSON.parse(raw)
    return { present: true, quotes: (s.quotes || []).length, clients: (s.clients || []).length, hasProfile: Boolean(s.profile) }
  } catch (e) {
    return { error: String(e) }
  }
}

location.hash = '#/profile'
await sleep(1500)
steps.push({ step: 'before', idb: await storedNow(), local: localNow() })

// the app asks for confirmation; accept it
window.confirm = () => true

const wipe = [...document.querySelectorAll('button')].find((b) => /مسح كل حاجة/.test(b.innerText || ''))
steps.push({ step: 'wipe-button', found: Boolean(wipe), label: wipe ? wipe.innerText.trim() : null })
if (wipe) wipe.click()
await sleep(1500)

steps.push({
  step: 'after',
  hash: location.hash,
  head: (document.body.innerText || '').slice(0, 140).replace(/\n/g, ' | '),
  idb: await storedNow(),
  local: localNow(),
})

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
