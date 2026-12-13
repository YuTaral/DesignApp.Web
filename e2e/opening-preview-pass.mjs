import assert from 'node:assert/strict'
import { launch, sleep, until, WEB } from './ff.mjs'

// Exercises real plan saves and rendered wall previews on the running app.
const { browser, page, log, shot } = await launch()
const dialog = '[data-add-object-dialog]'
const preview = dialog + ' [data-object-preview]'
const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 15000 })
  await sleep(400)
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center' }))
  await page.click(selector)
}
const stored = () => page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())
const saved = () => until(page, () => !document.querySelector('[data-add-object-dialog]') && !!document.querySelector('[data-save-state=saved]'), { label: 'plan saved' })
const version = () => page.$eval(preview, (figure) => Number(figure.dataset.previewVersion))
const pickHeading = async (heading) => {
  const selector = dialog + ' [data-curtain-style=' + heading + ']'
  const selected = await page.$eval(selector, (button) => button.getAttribute('aria-checked') === 'true')
  const before = await version()

  await click(selector)

  if (!selected) {
    await page.waitForFunction((choice, figure, revision) => (
      document.querySelector(choice)?.getAttribute('aria-checked') === 'true'
      && Number(document.querySelector(figure)?.dataset.previewVersion) > revision
    ), {}, selector, preview, before)
  }
}
const close = () => until(page, () => !document.querySelector('[data-add-object-dialog]'), { label: 'dialog closed' })

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'domcontentloaded' })
  const fixture = await page.evaluate(async () => {
    const { savePlan } = await import('/src/features/builder/api.ts')
    const body = { name: 'Opening preview check', roomType: 'LivingRoom', width: 5.2, length: 4.5, height: 2.8,
      wallColor: '#DED5BF', floorColor: '#BE9672', floorType: 'Wood', furnish: false }
    const plan = await (await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json()
    const base = { y: 0, depth: 8, rotation: 0, form: 'Standard' }

    return savePlan({
      ...plan,
      finish: { ...plan.finish, ownWalls: [{ wall: 0, finish: 'Paint', color: '#598078' }, { wall: 3, finish: 'Brick', color: '#945945' }] },
      items: [
        { ...base, label: 'framed painting', shape: 'Picture', x: 100, wall: 0, width: 70, height: 65, elevation: 135, color: '#CBA363' },
        { ...base, label: 'single door', shape: 'Door', x: 432, wall: 0, width: 90, height: 210, elevation: 0, color: '#AB7A4F' },
        { ...base, label: 'legacy window', shape: 'Window', x: 120, wall: 3, width: 110, height: 120, elevation: 90, color: '#F1ECE0',
          covering: { kind: 'Sheers', color: '#FFFFFF', fabric: 'voile', length: 'Floor' } },
      ],
    })
  })

  assert.ok(fixture.id)
  assert.equal(fixture.items[2].covering.style, 'RodPocket')
  console.log('PASS older covering records default to rod pocket')
  await page.goto(WEB + '/build/' + fixture.id, { waitUntil: 'domcontentloaded' })
  await click('[role=tab]::-p-text(Wall)')
  await click('[data-catalog=window]')
  await page.waitForSelector(preview + '[data-preview-wall="0"] canvas')
  await until(page, () => Number(document.querySelector('[data-object-preview]')?.dataset.previewVersion) > 0, { label: 'wall preview drawn' })
  await click(dialog + ' [data-editor-step="2"]')
  await click(dialog + ' [data-covering=Curtains]')
  const headings = await page.$$eval(dialog + ' [data-curtain-style]', (choices) => choices.map((choice) => choice.dataset.curtainStyle))

  assert.deepEqual(headings, ['RodPocket', 'Eyelet', 'PinchPleat', 'Wave', 'TabTop', 'PencilPleat'])
  const seen = new Set()

  for (const heading of headings) {
    await pickHeading(heading)
    await page.$eval(preview, (figure) => figure.scrollIntoView({ block: 'center' }))
    const canvas = await page.$(preview + ' canvas')

    seen.add(await canvas.screenshot({ encoding: 'base64' }))
  }

  assert.equal(seen.size, headings.length, 'all heading styles produce distinct previews')
  console.log('PASS all six styles are visible and render distinctly while adding a window')
  await pickHeading('Wave')
  await page.$eval(preview, (figure) => figure.scrollIntoView({ block: 'center' }))
  await shot('window-accent-wall-preview')
  await click('[data-add-object]')
  await saved()
  const added = (await stored()).items.at(-1)

  assert.equal(added.covering.style, 'Wave')
  assert.equal(added.wall, 0)
  assert.equal(added.x, 260)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await click('[role=tab]::-p-text(Wall)')
  await page.waitForSelector('[data-wall-view="0"] [data-wall-curtain-style=Wave]')
  await click('[data-wall-view="0"] [data-item="3"]')
  await click('[data-edit-object]')
  await click(dialog + ' [data-editor-step="2"]')
  assert.equal(await page.$eval(dialog + ' [data-curtain-style=Wave]', (button) => button.getAttribute('aria-checked')), 'true')
  await pickHeading('TabTop')
  await click('[data-save-object]')
  await saved()
  assert.equal((await stored()).items.at(-1).covering.style, 'TabTop')
  assert.equal(await page.$eval('[data-product-value="Curtain style"]', (value) => value.textContent), 'Tab top')
  console.log('PASS window styles persist through Add, reload and Edit')
  await click('[data-catalog=door]')
  await page.waitForSelector(preview + '[data-preview-wall="0"] canvas')
  await click(dialog + ' [data-add-object]')
  await saved()
  const door = (await stored()).items.at(-1)

  assert.equal(door.shape, 'Door')
  await click('[data-edit-object]')
  await page.waitForSelector(preview + '[data-preview-wall="0"] canvas')
  const before = await version()

  await click(dialog + ' [data-wall-choice="3"]')
  await page.waitForSelector(preview + '[data-preview-wall="3"] canvas')
  assert.ok(await version() > before)
  await page.$eval(preview, (figure) => figure.scrollIntoView({ block: 'center' }))
  await shot('door-brick-wall-preview')
  await click(dialog + ' button::-p-text(Cancel)')
  await close()
  assert.equal((await stored()).items.at(-1).wall, 0)
  console.log('PASS doors preview the current wall and react to wall changes before Save')
  for (const [width, height] of [[390, 844], [320, 568]]) {
    await page.setViewport({ width, height })
    await click('[data-catalog=window]')
    await click(dialog + ' [data-editor-step="2"]')
    await click(dialog + ' [data-covering=Sheers]')
    await pickHeading('Eyelet')
    const fits = await page.$eval(dialog, (el) => {
      const box = el.getBoundingClientRect()

      return box.left >= 0 && box.right <= innerWidth && el.closest('[data-product-screen]').scrollWidth <= innerWidth
    })

    assert.ok(fits, 'window dialog fits at ' + width + ' px')
    await click(dialog + ' button::-p-text(Cancel)')
    await close()
    console.log('PASS window controls at ' + width + ' px')
  }

  const problems = log.filter((entry) => !/NS_BINDING_ABORTED|WebSocket failed|Failed to start the transport/.test(entry))

  assert.deepEqual(problems, [])
  console.log('Browser console/network problems: none')
} catch (error) {
  console.error(error)
  console.error(log.filter((entry) => !entry.includes('NS_BINDING_ABORTED')))
  await shot('opening-preview-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
