// Staircases: the four styles are in the catalog and show on the room's plan; on a design's next floor the same spot is
// outlined "Stairs down" on the plan; the floor Orbit can show this floor or all of them stacked.
import { launch, WEB, signUp } from './ff.mjs'

const { browser, page } = await launch()
const results = []
const step = (name, ok, detail = '') => {
  results.push(ok)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`)
}
const api = (method, path, body) => page.evaluate(async (method, path, body) => {
  const response = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const text = await response.text()

  return { status: response.status, body: text ? JSON.parse(text) : null }
}, method, path, body)
const photograph = (planId) => page.evaluate(async (planId) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 768 })

  canvas.getContext('2d').fillRect(0, 0, 1024, 768)
  const form = new FormData()

  form.append('guide', await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')), 'guide.png')
  form.append('style', 'AsBuilt')
  form.append('look', 'Render')

  return (await fetch(`/api/plans/${planId}/generate`, { method: 'POST', body: form })).status
}, planId)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await signUp(page, `stairs-${Date.now()}@example.com`, 'Stairs-pass-1!')

  // 1. The catalog offers the four styles.
  const room = (await api('POST', '/api/plans', { name: 'Catalog check', roomType: 'LivingRoom', width: 5, length: 5, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: false })).body

  await page.goto(`${WEB}/build/${room.id}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-catalog="staircase"]')
  await page.click('[data-catalog="staircase"]')
  await page.waitForSelector('[data-add-object-dialog] [data-object-type]')

  const styles = await page.evaluate(() => [...document.querySelectorAll('[data-add-object-dialog] [data-object-type]')].map((t) => t.dataset.objectType))

  step('The staircase comes in four styles', styles.join() === 'straight,l-turn,u-turn,spiral', styles.join())

  // Step and riser colors are chosen in the add dialog, kept with the plan, and shown in its summary.
  // The last swatch of each of the Step and Riser color lists (the darkest).
  for (const label of ['Step color', 'Riser color']) {
    await page.evaluate((label) => {
      const section = [...document.querySelectorAll('[data-add-object-dialog] span')].find((s) => s.textContent === label)?.closest('div.space-y-2')

      ;[...(section?.querySelectorAll('button') ?? [])].filter((b) => b.getAttribute('role') !== 'tab').at(-1)?.click()
    }, label)
    await sleep(300)
  }

  await page.$eval('[data-add-object]', (b) => b.scrollIntoView({ block: 'center' }))
  await page.click('[data-add-object]')
  await page.waitForSelector('[data-add-object-dialog]', { hidden: true })
  await sleep(1500)

  const kept = (await api('GET', `/api/plans/${room.id}`)).body.items.find((i) => i.shape === 'Staircase')

  step('Step and riser colors are kept with the staircase', !!kept?.stairs?.step && kept.stairs.step === kept.stairs.riser && kept.stairs.step.toUpperCase() !== kept.color.toUpperCase(), JSON.stringify(kept?.stairs))

  // 2. A design with two floors: stairs on the ground floor, a stairwell above.
  const design = (await api('POST', '/api/designs', { name: 'Stairs check' })).body
  const ground = (await api('POST', '/api/floors', { designId: design.id, name: 'Ground floor' })).body
  const upper = (await api('POST', '/api/floors', { designId: design.id, name: 'Floor 2' })).body
  const made = []

  for (const [name, floor] of [['Hall', ground], ['Landing', upper]]) {
    const plan = (await api('POST', '/api/plans', { designId: design.id, name, roomType: 'LivingRoom', width: 4, length: 5, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true })).body

    await photograph(plan.id)
    await api('POST', `/api/floors/${floor.id}/rooms`, { planId: plan.id })
    made.push(plan)
  }

  const hall = (await api('GET', `/api/plans/${made[0].id}`)).body
  const stairs = { label: 'spiral staircase', shape: 'Staircase', x: 200, y: 250, width: 160, depth: 160, height: 280, rotation: 0, color: '#C9A27E', form: 'Spiral', elevation: 0, decorations: [] }
  const saved = await api('PUT', `/api/plans/${hall.id}`, { ...hall, items: [...hall.items.filter((i) => i.wall != null), stairs] })

  await page.goto(`${WEB}/build?kind=floor&design=${design.id}&floor=${ground.id}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-floor-canvas]')
  await sleep(500)
  step('A staircase shows on its room’s plan, with an arrow up', saved.status === 200 && !!await page.$('[data-stairs=Spiral]') && !!await page.$('[data-stairs-up]'))
  step('The ground floor has no stairwell', !await page.$('[data-stairwell]'))

  await page.goto(`${WEB}/build?kind=floor&design=${design.id}&floor=${upper.id}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-floor-canvas]')
  await sleep(500)

  const well = await page.$eval('[data-stairwell]', (g) => g.textContent).catch(() => null)

  step('The floor above outlines the stairwell, “Stairs down”', well === 'Stairs down', String(well))

  // 3. The Orbit shows this floor or all floors.
  await page.click('[data-floor-view=orbit]')
  await page.waitForSelector('[data-orbit-canvas]')
  await sleep(1500)
  step('The Orbit offers This floor and All floors, starting on this floor', !!await page.$('[data-floor-scope=one][aria-pressed=true]') && !!await page.$('[data-floor-scope=all]'))

  const one = await (await page.$('[data-orbit-canvas]')).screenshot()

  await page.click('[data-floor-scope=all]')
  await sleep(2000)

  const all = await (await page.$('[data-orbit-canvas]')).screenshot()

  step('All floors draws the floors stacked (the picture changes)', !one.equals(all))
  await page.click('[data-floor-view=plan]')
  await page.waitForSelector('[data-floor-canvas]')
  await page.click('[data-floor-view=orbit]')
  await sleep(1000)
  step('The choice stays while the floor is open', !!await page.$('[data-floor-scope=all][aria-pressed=true]'))
} catch (error) {
  step('Stairs pass ran to the end', false, error.message)
} finally {
  await browser.close()
  console.log(`${results.filter(Boolean).length}/${results.length} passed`)
}
