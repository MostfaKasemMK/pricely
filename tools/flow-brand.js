const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const hits = []
for (const r of ['#/home', '#/dashboard', '#/profile', '#/new', '#/worth', '#/market']) {
  location.hash = r
  await sleep(800)
  const t = document.body.innerText || ''
  let i = t.toLowerCase().indexOf('brand')
  while (i >= 0) {
    hits.push({ route: r, ctx: t.slice(Math.max(0, i - 70), i + 60).replace(/\n/g, ' | ') })
    i = t.toLowerCase().indexOf('brand', i + 1)
  }
}
window.__out = JSON.stringify(hits.slice(0, 12), null, 1)
return window.__out
