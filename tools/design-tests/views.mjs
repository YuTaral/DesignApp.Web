// PAID with --yes: builds two furnished rooms with the real AI and makes three views of each, twice: as three separate
// Generate runs (each view alone, its own seed: the old way) and as one run (the later views copy from the first).
// Saves every photo to <out>/<room>-<way>-<view>.jpg. Without --yes it only builds the rooms and prints what it would make.
import fs from 'node:fs'
import { launch, sleep, until, WEB } from '../../e2e/ff.mjs'

const out = process.argv[2]
const paid = process.argv.includes('--yes')
const VIEWS = ['0:None', '0:Left', '2:None']
const ROOMS = [{ id: 'living', type: 0 }, { id: 'bedroom', type: 1 }]
const { browser, page, log } = await launch()
const notes = []

/** Opens Generate photo, picks only these views, makes them, and gives the room's photos (newest last). */
const run = async (builder, views) => {
  await page.goto(builder, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-plan-canvas]')
  await page.click('::-p-text(Generate photo)')
  await until(page, () => document.querySelectorAll('[data-generate-dialog] [data-view-pick]').length === 12, { timeout: 30000, label: 'views drawn' })
  const on = await page.$$eval('[data-generate-dialog] [data-view-pick][aria-checked=true]', (b) => b.map((x) => x.dataset.viewPick))

  for (const key of new Set([...on, ...views])) {
    if (on.includes(key) !== views.includes(key)) {
      await page.click(`[data-view-pick="${key}"]`)
    }
  }

  await sleep(500)
  await page.click('[data-generate-confirm]')
  await until(page, () => location.pathname.endsWith('/photos'), { timeout: 300000, label: 'photos' })
  const roomId = new URL(page.url()).pathname.split('/').at(-2)

  return page.evaluate(async (id) => (await (await fetch(`/api/rooms/${id}/takes`)).json()), roomId)
}

/** Saves a photo from the API to a file. */
const save = async (url, file) => {
  const bytes = await page.evaluate(async (u) => Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer())), url)

  fs.writeFileSync(`${out}/${file}.jpg`, Buffer.from(bytes))
}

try {
  fs.mkdirSync(out, { recursive: true })
  await page.setViewport({ width: 1280, height: 820 })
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
    const builder = page.url()
    const plan = await page.evaluate(async () => (await fetch(`/api/plans/${location.pathname.split('/').pop()}`)).json())

    notes.push(`${room.id}: ${plan.aiMode}, ${plan.items.length} objects, ${plan.items.filter((i) => i.decorations?.length).length} decorated (${plan.items.flatMap((i) => i.decorations ?? []).join(', ')})`)

    if (!paid) {
      continue
    }

    for (const view of VIEWS) {
      const [take] = await run(builder, [view])

      await save(take.photoUrl, `${room.id}-alone-${view.replace(':', '-')}`)
    }

    const together = await run(builder, VIEWS)

    for (const take of together) {
      await save(take.photoUrl, `${room.id}-together-${take.note.replace(/[^a-z0-9]+/gi, '-')}`)
    }

    notes.push(`${room.id}: together notes ${together.map((t) => t.note).join(' | ')}`)
  }
} catch (error) {
  notes.push(`stopped: ${String(error.message ?? error).split('\n')[0]}`)
  await page.screenshot({ path: `${out}/stopped.png` }).catch(() => {})
} finally {
  console.log(notes.join('\n'))
  console.log(log.filter((l) => !/WebSocket|transport|NS_BINDING|negotiation/.test(l)).join('\n') || 'console: none')
  await browser.close()
}
