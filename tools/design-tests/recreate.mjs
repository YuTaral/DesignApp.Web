// PAID: recreates reference room photos with the real AI, as a user would: upload the photo, read it into a plan
// ("Build in 3D", Claude, about 2 cents), then one Realistic Generate run of the plan's own view (Klein, about 1 cent).
// Usage: node recreate.mjs <references folder> <out folder> <name>... Saves <out>/<name>-plan.json and <out>/<name>.jpg.
import fs from 'node:fs'
import { launch, sleep, until, WEB } from '../../e2e/ff.mjs'

const [refs, out, ...names] = process.argv.slice(2)
const { browser, page } = await launch()

try {
  fs.mkdirSync(out, { recursive: true })
  await page.setViewport({ width: 1280, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })

  for (const name of names) {
    const photo = fs.readFileSync(`${refs}/${name}.jpg`).toString('base64')
    const read = await page.evaluate(async (data) => {
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
      const form = new FormData()

      form.append('photo', new Blob([bytes], { type: 'image/jpeg' }), 'photo.jpg')
      form.append('ai', 'Real')
      const room = await (await fetch('/api/rooms', { method: 'POST', body: form })).json()
      const planned = await fetch(`/api/rooms/${room.id}/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })

      return { status: planned.status, body: await planned.json() }
    }, photo)

    if (read.status !== 200 && read.status !== 201) {
      console.log(name, 'plan failed', read.status, JSON.stringify(read.body).slice(0, 300))
      continue
    }

    const plan = read.body.plan ?? read.body

    fs.writeFileSync(`${out}/${name}-plan.json`, JSON.stringify(read.body, null, 2))
    console.log(name, plan.roomType, `${plan.width}x${plan.length}`, plan.items.length, 'objects', 'left out:', JSON.stringify(read.body.leftOut ?? []))
    await page.goto(`${WEB}/build/${plan.id}`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('[data-plan-canvas]')
    await page.click('::-p-text(Generate photo)')
    await until(page, () => document.querySelectorAll('[data-generate-dialog] [data-view-pick]').length >= 4, { timeout: 30000, label: 'views drawn' })
    await page.click('[data-photo-look=Realistic]')
    await sleep(300)
    await page.$eval('[data-generate-confirm]', (b) => b.click())
    await until(page, () => location.pathname.endsWith('/photos'), { timeout: 300000, label: 'photo' })
    const roomId = new URL(page.url()).pathname.split('/').at(-2)
    const [take] = await page.evaluate(async (id) => (await fetch(`/api/rooms/${id}/takes`)).json(), roomId)
    const bytes = await page.evaluate(async (u) => Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer())), take.photoUrl)

    fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(bytes))
    console.log(name, 'photo saved')
  }
} finally {
  await browser.close()
}
