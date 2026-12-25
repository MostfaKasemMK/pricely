const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const click = async (match) => {
  const btn = [...document.querySelectorAll('button')].find((b) => match.test(b.innerText || ''))
  if (btn) { btn.click(); await sleep(700) }
}
const input = document.querySelector('input')
const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
if (input) { setter.call(input, 'لوجو'); input.dispatchEvent(new Event('input', { bubbles: true })) }
await sleep(900)
await click(/تصميم لوجو/)
await click(/متابعة|Continue/)
await sleep(500)
return location.hash
