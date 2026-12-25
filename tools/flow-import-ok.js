const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
location.hash = '#/profile'
await sleep(1400)
const input = [...document.querySelectorAll('input[type=file]')].find((i) => /استرجاع/.test((i.parentElement && i.parentElement.innerText) || ''))
input.parentElement.scrollIntoView({ block: 'center' })
await sleep(400)
const dt = new DataTransfer()
dt.items.add(new File([JSON.stringify({ settings: { lang: 'ar' }, quotes: [], clients: [] })], 'ok.json', { type: 'application/json' }))
input.files = dt.files
input.dispatchEvent(new Event('change', { bubbles: true }))
await sleep(500)
return 'done'
