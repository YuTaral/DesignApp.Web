// PAID: builds a living room and a bedroom with the real AI, then makes one Realistic Generate run of each: the room's
// own view, the next wall's middle view and the 360° view. Saves every photo and the 360° to <out>/<room>-*.jpg.
import fs from 'node:fs'
import { launch, sleep, until, WEB } from '../../e2e/ff.mjs'

const out = process.argv[2]
const ROOMS = [{ id: 'living', type: 0 }, { id: 'bedroom', type: 1 }]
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
  await page.evaluate(() => sessionStorage.setItem('designapp.ai', 'Real')) // the app's AI choice (the Generate photo dialog's switch)
  await sleep(300)

  for (const room of ROOMS) {
    await page.goto(`${WEB}/build?kind=room`, { waitUntil: 'networkidle0' })
    await page.click('[data-build-choice=design]')
    await page.waitForSelector('form[data-build-step=design]')
    await page.click('form[aria-label="New room"] button[type=submit]')
    await page.waitForSelector('form[data-build-step=walls]')
    await page.select('select[aria-label="Room type"]', await page.$eval(`select[aria-label="Room type"] option:nth-child(${room.type + 1})`, (o) => o.value))
    await page.click('form[aria-label="New room"] button[type=submit]')
    await page.waitForSelector('form[data-build-step=floor]')
    await page.click('form[aria-label="New room"] button[type=submit]')
    await until(page, () => /^\/build\/[0-9a-f-]{36}$/.test(location.pathname), { timeout: 20000, label: 'builder' })
    const plan = await page.evaluate(async () => (await fetch(`/api/plans/${location.pathname.split('/').pop()}`)).json())

    console.log(room.id, plan.aiMode, plan.items.length, 'objects')
    await page.waitForSelector('[data-plan-canvas]')
    await page.click('::-p-text(Generate photo)')
    await until(page, () => document.querySelectorAll('[data-generate-dialog] [data-view-pick]').length === 12, { timeout: 30000, label: 'views drawn' })
    await page.click('[data-photo-look=Realistic]')
    await page.click('[data-panorama-choice]')
    const next = `${(plan.view + 1) % 4}:None`

    await page.$eval(`[data-view-pick="${next}"]`, (b) => b.scrollIntoView({ block: 'center' }))
    await page.click(`[data-view-pick="${next}"]`)
    await sleep(300)
    await page.$eval('[data-generate-confirm]', (b) => b.click())
    await until(page, () => location.pathname.endsWith('/photos'), { timeout: 400000, label: 'photos' })
    const roomId = new URL(page.url()).pathname.split('/').at(-2)
    const made = await page.evaluate(async (id) => ({
      room: await (await fetch(`/api/rooms/${id}`)).json(),
      takes: await (await fetch(`/api/rooms/${id}/takes`)).json(),
    }), roomId)

    for (const [i, take] of made.takes.entries()) {
      await save(take.photoUrl, `${room.id}-${i + 1}`)
      console.log(room.id, i + 1, take.note)
    }

    if (made.room.panorama) {
      await save(made.room.panorama.url, `${room.id}-pano`)
    }

    console.log(room.id, 'panorama', !!made.room.panorama)
  }
} finally {
  await browser.close()
}
