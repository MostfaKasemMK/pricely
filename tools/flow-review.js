const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const click = async (m) => { const b=[...document.querySelectorAll('button')].find((x)=>m.test(x.innerText||'')); if(b){b.click(); await sleep(700)} }
const input = document.querySelector('input')
const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
if (input) { setter.call(input, 'لوجو'); input.dispatchEvent(new Event('input', { bubbles: true })) }
await sleep(900)
await click(/تصميم لوجو/)
await click(/متابعة|Continue/)
const h = document.querySelector('input[type=number]')
if (h) { setter.call(h, '18'); h.dispatchEvent(new Event('input', { bubbles: true })) }
await sleep(400)
await click(/متابعة|Continue/)
return location.hash
