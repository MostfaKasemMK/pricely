const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const steps = []

location.hash = '#/dashboard'
await sleep(1600)

const captured = []
const realCreate = URL.createObjectURL.bind(URL)
URL.createObjectURL = (blob) => {
  captured.push(blob)
  return realCreate(blob)
}
const realClick = HTMLAnchorElement.prototype.click
HTMLAnchorElement.prototype.click = function () {
  steps.push({ step: 'download', name: this.download })
  return undefined
}

const clickLabel = async (re) => {
  const b = [...document.querySelectorAll('button')].find((x) => re.test((x.innerText || '').trim()))
  if (!b) return false
  b.click()
  await sleep(600)
  return true
}

steps.push({ step: 'quotes-csv', clicked: await clickLabel(/التسعيرات CSV/) })
steps.push({ step: 'expenses-csv', clicked: await clickLabel(/المصاريف CSV/) })

URL.createObjectURL = realCreate
HTMLAnchorElement.prototype.click = realClick

for (let i = 0; i < captured.length; i += 1) {
  const text = await captured[i].text()
  const rows = text.replace(/^\uFEFF/, '').trim().split('\n')
  steps.push({
    step: 'file-' + i,
    hasBom: text.charCodeAt(0) === 0xfeff,
    lines: rows.length,
    header: rows[0],
    first: rows[1] ? rows[1].slice(0, 120) : null,
  })
}

window.__out = JSON.stringify({ steps }, null, 1)
return window.__out
