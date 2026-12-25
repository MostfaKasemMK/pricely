const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const input = document.querySelector('input')
const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
if (input) { setter.call(input, 'لوجو'); input.dispatchEvent(new Event('input', { bubbles: true })) }
await sleep(900)
return location.hash
