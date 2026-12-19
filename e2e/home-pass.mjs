// The home page's showcases: a turning floor with starter-home chips that carry into the floor builder, the plan-to-photo
// row for the chosen room, and the live color and floor picker. Also in Bulgarian and on a phone.
import { launch, WEB, signUp } from './ff.mjs'

const { browser, page } = await launch()
const results = []
const step = (name, ok, detail = '') => {
  results.push(ok)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await page.evaluate(() => { localStorage.setItem('designapp-language', 'en') })
  await page.reload({ waitUntil: 'networkidle0' })

  // 1. The floor turns by itself, by hand, and the chips change the home.
  await page.$eval('[data-floor-showcase]', (el) => el.scrollIntoView({ block: 'center' }))

  const first = await page.$eval('[data-floor-picture]', (el) => el.dataset.floorFrame)

  await sleep(2200)
  step('The floor turns by itself', (await page.$eval('[data-floor-picture]', (el) => el.dataset.floorFrame)) !== first)

  const box = await (await page.$('[data-floor-picture]')).boundingBox()

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()

  const held = await page.$eval('[data-floor-picture]', (el) => el.dataset.floorFrame)

  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  step('Dragging turns it', (await page.$eval('[data-floor-picture]', (el) => el.dataset.floorFrame)) !== held)

  await page.click('[data-home-chip=family]')
  step('A chip shows another home and Build this home links to it',
    (await page.$eval('[data-home-chip=family]', (el) => el.getAttribute('aria-checked'))) === 'true' &&
    (await page.$eval('[data-floor-picture] img', (img) => img.src)).includes('floor-family-') &&
    (await page.$eval('[data-build-home]', (a) => a.getAttribute('href'))).includes('home=family'))

  // 2. The plan, 3D and photo of the room chosen in the hero.
  await page.$eval('[data-plan-to-photo]', (el) => el.scrollIntoView({ block: 'center' }))
  await sleep(800)

  const stages = await page.$$eval('[data-plan-to-photo] [data-stage] img', (imgs) => imgs.map((img) => img.complete && img.naturalWidth > 0))

  step('Plan, 3D and photo all load', stages.length === 3 && stages.every(Boolean), stages.join())

  // 3. The picker draws a 3D room that changes.
  await page.$eval('[data-style-picker]', (el) => el.scrollIntoView({ block: 'center' })).catch(async () => {
    for (let i = 0; i < 12 && !(await page.$('[data-style-picker]')); i++) {
      await page.evaluate(() => scrollBy(0, 500))
      await sleep(400)
    }
  })
  await page.waitForSelector('[data-style-picker] canvas', { timeout: 20000 })
  await sleep(1500)

  const pixels = () => page.$eval('[data-style-picker] canvas', (canvas) => {
    const copy = document.createElement('canvas')
    const context = copy.getContext('2d')

    copy.width = 40
    copy.height = 30
    context.drawImage(canvas, 0, 0, 40, 30)

    return [...context.getImageData(0, 0, 40, 30).data].join()
  })
  const before = await pixels()

  await page.click('[data-style-choice=dark]')
  await sleep(1500)
  step('A color style changes the 3D room', (await pixels()) !== before)

  const colored = await pixels()

  await page.click('[data-floor-choice=Tiles]')
  await sleep(1500)
  step('A floor choice changes it too', (await pixels()) !== colored)

  // 4. Build this home carries the home into the floor builder, which opens its dialog on it.
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await signUp(page, `homepass-${Date.now()}@example.com`, 'Home-pass-1!')
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await page.$eval('[data-floor-showcase]', (el) => el.scrollIntoView({ block: 'center' }))
  await page.click('[data-home-chip=studio]')
  await page.click('[data-build-home]')
  await page.waitForSelector('[data-new-floor-dialog], [data-new-design-dialog]', { timeout: 20000 }).catch(() => {})

  const url = page.url()

  step('Build this home opens the floor builder with the home in the address', url.includes('kind=floor') && url.includes('home=studio'), url)

  const design = (await page.evaluate(async () => (await (await fetch('/api/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Home pass' }) })).json()).id))

  await page.goto(`${WEB}/build?kind=floor&design=${design}&home=studio`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-new-floor-dialog]', { timeout: 20000 })
  step('With no floor yet, the new floor dialog opens on that home', (await page.$eval('[data-floor-home=studio]', (el) => el.getAttribute('aria-checked'))) === 'true')
  await page.evaluate(async (id) => { await fetch(`/api/designs/${id}`, { method: 'DELETE' }) }, design)

  // 5. Bulgarian, and a phone.
  await page.evaluate(() => { localStorage.setItem('designapp-language', 'bg') })
  await page.setViewport({ width: 390, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await page.$eval('[data-floor-showcase]', (el) => el.scrollIntoView({ block: 'center' }))
  step('On a phone, in Bulgarian, the home page fits', (await wide()) <= 0, `${await wide()} px over`)
} catch (error) {
  step('The pass ran to the end', false, error.message)
} finally {
  console.log(`${results.filter(Boolean).length}/${results.length} passed`)
  await browser.close()
  process.exit(results.every(Boolean) ? 0 : 1)
}
