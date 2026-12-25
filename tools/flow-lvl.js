const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const txt = () => document.body.innerText || ''
location.hash = '#/onboarding'
await sleep(900)
const next = [...document.querySelectorAll('button')].find((b) => /متابعة|Continue/.test((b.innerText || '').trim()))
const nameInput = [...document.querySelectorAll('input')].find((i) => i.type === 'text')
if (nameInput) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(nameInput, 'مصطفى قاسم')
  nameInput.dispatchEvent(new Event('input', { bubbles: true }))
}
await sleep(300)
if (next) next.click()
await sleep(900)
window.__out = JSON.stringify({ hash: location.hash, tail: txt().slice(-320).replace(/\n/g, ' | ') }, null, 1)
return window.__out
