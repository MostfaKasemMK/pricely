const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []

location.hash = '#/profile'
await sleep(1400)

// capture what the export hands to the browser instead of downloading it
const captured = []
const realCreate = URL.createObjectURL.bind(URL)
URL.createObjectURL = (blob) => {
  captured.push(blob)
  return realCreate(blob)
}
const realClick = HTMLAnchorElement.prototype.click
HTMLAnchorElement.prototype.click = function () {
  steps.push({ step: 'anchor', download: this.download })
  return undefined
}

const exp = [...document.querySelectorAll('button')].find((b) => /تصدير/.test(b.innerText || ''))
steps.push({ step: 'export-button', found: Boolean(exp) })
if (exp) exp.click()
await sleep(600)

steps.push({ step: 'captured', blobs: captured.length })
if (captured.length) {
  const text = await captured[0].text()
  let parsed = null
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch (e) {
    steps.push({ step: 'parse-error', message: String(e) })
  }
  if (parsed) {
    steps.push({
      step: 'content',
      keys: Object.keys(parsed),
      quotes: (parsed.quotes || []).length,
      clients: (parsed.clients || []).map((c) => c.name),
      expenses: (parsed.expenses || []).length,
      benchmarks: (parsed.benchmarks || []).length,
      projects: (parsed.projects || []).length,
      hasSettings: Boolean(parsed.settings),
      marker: parsed['pricely-backup'] || null,
      bytes: text.length,
      firstQuotePrice: parsed.quotes && parsed.quotes[0] && parsed.quotes[0].result && parsed.quotes[0].result.tiers && parsed.quotes[0].result.tiers.recommended.price,
    })
  }
}

HTMLAnchorElement.prototype.click = realClick
URL.createObjectURL = realCreate

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
