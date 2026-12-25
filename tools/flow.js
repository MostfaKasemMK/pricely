// Walks the quote flow: search -> pick service -> model -> questions -> calculate,
// then splits the recommended price into line items so the editor is populated.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const click = async (match) => {
  const btn = [...document.querySelectorAll('button')].find((b) => match.test(b.innerText || ''))
  if (btn) { btn.click(); await sleep(700) }
  return Boolean(btn)
}
const input = document.querySelector('input')
const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
if (input) { setter.call(input, 'لوجو'); input.dispatchEvent(new Event('input', { bubbles: true })) }
await sleep(900)
await click(/تصميم لوجو/)
await click(/متابعة|Continue/)
const hours = document.querySelector('input[type=number]')
if (hours) { setter.call(hours, '18'); hours.dispatchEvent(new Event('input', { bubbles: true })) }
await sleep(400)
await click(/متابعة|Continue/)
await click(/احسب|Calculate/)
await sleep(1200)
await click(/ابدأ|قسم السعر|لبنود/)
await sleep(600)
return location.hash
