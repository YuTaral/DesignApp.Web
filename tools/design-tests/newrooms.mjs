// PAID: one Realistic Generate run of each new room type with the real AI (Klein): the room's own view and the next
// wall's middle view, no 360°. Saves every photo to <out>/<room>-<n>.jpg.
import fs from 'node:fs'
import { launch, sleep, until, WEB } from '../../e2e/ff.mjs'

const out = process.argv[2]
const ROOMS = [
  { type: 'OpenPlan', width: 6, length: 7 },
  { type: 'Hallway', width: 1.8, length: 4.5 },
  { type: 'Laundry', width: 2.6, length: 3 },
  { type: 'WalkInCloset', width: 3, length: 3 },
  { type: 'Studio', width: 5, length: 6 },
]
const only = process.argv[3]
const picked = only ? ROOMS.filter((r) => r.type === only) : ROOMS
const { browser, page } = await launch()

/** Saves a file from the API. */
const save = async (url, file) => {
  const bytes = await page.evaluate(async (u) => Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer())), url)

  fs.writeFileSync(`${out}/${file}.jpg`, Buffer.from(bytes))
}

try {
  fs.mkdirSync(out, { recursive: true })
  await page.setViewport({ width: 1280, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })

  for (const room of picked) {
    const plan = await page.evaluate(async (r) => {
      const made = await fetch('/api/plans?ai=Real', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomType: r.type, width: r.width, length: r.length, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true }),
      })

      return made.json()
    }, room)

    console.log(room.type, plan.aiMode, plan.items.length, 'objects')
    await page.goto(`${WEB}/build/${plan.id}`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('[data-plan-canvas]')
    await page.click('::-p-text(Generate photo)')
    await until(page, () => document.querySelectorAll('[data-generate-dialog] [data-view-pick]').length === 12, { timeout: 30000, label: 'views drawn' })
    await page.click('[data-photo-look=Realistic]')
    const next = `${(plan.view + 1) % 4}:None`

    await page.$eval(`[data-view-pick="${next}"]`, (b) => b.scrollIntoView({ block: 'center' }))
    await page.click(`[data-view-pick="${next}"]`)
    await sleep(300)
    await page.$eval('[data-generate-confirm]', (b) => b.click())
    await until(page, () => location.pathname.endsWith('/photos'), { timeout: 300000, label: 'photos' })
    const roomId = new URL(page.url()).pathname.split('/').at(-2)
    const takes = await page.evaluate(async (id) => (await fetch(`/api/rooms/${id}/takes`)).json(), roomId)

    for (const [i, take] of takes.entries()) {
      await save(take.photoUrl, `${room.type}-${i + 1}`)
      console.log(room.type, i + 1, take.note)
    }
  }
} finally {
  await browser.close()
}
