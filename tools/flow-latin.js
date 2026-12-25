const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const routes = ['#/home', '#/dashboard', '#/projects', '#/clients', '#/expenses', '#/market', '#/profile', '#/new', '#/worth']
const allow = /^(PRICELY|EGP|SAR|AED|USD|EUR|CSV|PDF|PNG|JPG|Adobe|Figma|English|Cairo|Design|Week|Nahda|Studio|Mona|Adel|UI|UX|Instagram|Behance|LinkedIn|WhatsApp|Junior|Mid|Senior|Expert|Home|USD|JSON|AI|ID|vs|h|hr|hrs|am|pm)$/i
const found = {}
for (const r of routes) {
  location.hash = r
  await sleep(850)
  const words = ((document.body.innerText || '').match(/[A-Za-z][A-Za-z'’.-]{2,}/g) || [])
  for (const w of words) {
    if (allow.test(w)) continue
    found[w] = (found[w] || 0) + 1
  }
}
window.__out = JSON.stringify(found, null, 1)
return window.__out
