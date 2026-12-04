// Checks that the floor, kitchen defaults, and an individual backsplash keep independent tile shapes.
import assert from 'node:assert/strict'
import { launch, sleep, until, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const dialog = '[data-edit-object-dialog]'
const floorShape = 'select[aria-label="Floor tile shape"]'
const kitchenShape = 'select[aria-label="Kitchen backsplash tile shape"]'
const unitShape = dialog + ' select[aria-label="Backsplash tile shape"]'

const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 15000 })
  await sleep(350)
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center' }))
  await page.click(selector)
}

const saved = () => until(page, () => !document.querySelector('[data-edit-object-dialog]') && !!document.querySelector('[data-save-state=saved]'), { label: 'plan saved' })
const stored = () => page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())
const splashShapes = () => page.$$eval('[data-wall-view] [data-wall-backsplash=Tiles]', (splashes) => splashes.map((el) => el.dataset.tilePattern).sort())
const floorTexture = () => page.$eval('#plan-floor-tiles image', (image) => image.getAttribute('href'))

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const fixture = await page.evaluate(async () => {
    const { savePlan } = await import('/src/features/builder/api.ts')
    const body = { name: 'Tile shape check', roomType: 'Kitchen', width: 5.2, length: 4.5, height: 2.8,
      wallColor: '#DED5BF', floorColor: '#ADA594', floorType: 'Tiles', furnish: false }
    const plan = await (await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json()
    const base = { label: 'base cabinets', shape: 'Box', y: 30, width: 160, depth: 60, height: 90, rotation: 0,
      form: 'Standard', color: '#A8A099', worktop: { material: 'quartz', color: '#F3EFE7', backsplash: 'Tiles', backsplashColor: '#A6C3B9' } }

    return savePlan({ ...plan, items: [{ ...base, x: 120 }, { ...base, x: 350 }] })
  })

  assert.ok(fixture.id)
  await page.goto(WEB + '/build/' + fixture.id, { waitUntil: 'networkidle0' })
  await page.waitForSelector(floorShape, { visible: true })
  assert.equal(await page.$eval('[data-plan-floor]', (el) => el.dataset.tilePattern), 'Grid')
  const squareTexture = await floorTexture()

  await page.select(floorShape, 'Hexagon')
  await page.waitForSelector('[data-plan-floor][data-tile-pattern=Hexagon]')
  assert.notEqual(await floorTexture(), squareTexture)
  await page.select(kitchenShape, 'Diamond')
  await saved()
  const plan = await stored()

  assert.deepEqual([plan.finish.fittings.floorTiles, plan.finish.fittings.backsplashTiles, plan.finish.fittings.tiles], ['Hexagon', 'Diamond', 'Grid'])
  await page.$eval('[data-plan-canvas]', (el) => el.scrollIntoView({ block: 'center' }))
  await shot('hexagon-tile-floor')
  console.log('PASS hexagonal floor tiles and the diamond kitchen default are independent')

  await click('[role=tab]::-p-text(Wall)')
  assert.deepEqual(await splashShapes(), ['Diamond', 'Diamond'])
  await click('[role=tab]::-p-text(Plan)')
  await click('[data-plan-canvas] [data-item="0"]')
  await click('[data-edit-object]')
  await page.waitForSelector(unitShape, { visible: true })
  assert.equal(await page.$eval(unitShape + ' option[value=""]', (option) => option.textContent), 'Room default · Diamond')
  await page.select(unitShape, 'Octagon')
  await page.waitForSelector(dialog + ' [data-tile-shape-swatch=Octagon]', { visible: true })
  await click('[data-save-object]')
  await saved()
  assert.equal(await page.$eval('[data-product-value="Backsplash tile shape"]', (el) => el.textContent), 'Octagon & dot')
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-plan-floor][data-tile-pattern=Hexagon]')
  await click('[role=tab]::-p-text(Wall)')
  assert.deepEqual(await splashShapes(), ['Diamond', 'Octagon'])
  const savedUnit = (await stored()).items[0]

  assert.equal(savedUnit.worktop.backsplashTiles, 'Octagon')
  await shot('diamond-and-octagon-backsplashes')
  console.log('PASS one backsplash can override the kitchen default and survives reload')

  await click('[role=tab]::-p-text(3D view)')
  await page.waitForSelector('[data-view-3d]', { visible: true })
  await sleep(650)
  await shot('tile-shapes-in-3d')
  await click('[role=tab]::-p-text(Plan)')
  for (const [width, height] of [[390, 844], [320, 568]]) {
    await page.setViewport({ width, height })
    await page.reload({ waitUntil: 'networkidle0' })
    await page.waitForSelector(floorShape, { visible: true })
    await page.select(floorShape, 'Diamond')
    await page.waitForSelector('[data-plan-floor][data-tile-pattern=Diamond]')
    const floorFits = await page.$eval(floorShape, (input) => {
      const box = input.getBoundingClientRect()

      return box.left >= 0 && box.right <= innerWidth
    })

    assert.ok(floorFits, 'floor tile selector fits at ' + width + ' px')
    await page.select(floorShape, 'Hexagon')
    await page.waitForSelector('[data-plan-floor][data-tile-pattern=Hexagon]')
    await click('[data-plan-canvas] [data-item="0"]')
    await click('[data-edit-object]')
    await page.waitForSelector(unitShape, { visible: true })
    await page.select(unitShape, 'Hexagon')
    await page.waitForSelector(dialog + ' [data-tile-shape-swatch=Hexagon]', { visible: true })
    const fits = await page.$eval(dialog, (el) => {
      const box = el.getBoundingClientRect()

      return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight && el.scrollWidth <= el.clientWidth
    })

    assert.ok(fits, 'backsplash controls fit at ' + width + ' px')
    await click(dialog + ' button::-p-text(Cancel)')
    await saved()
    assert.equal((await stored()).items[0].worktop.backsplashTiles, 'Octagon')
    console.log('PASS floor and backsplash shape controls fit at ' + width + ' px and Cancel discards the draft')
  }
  assert.deepEqual(log.filter((entry) => !/NS_BINDING_ABORTED|status=2152398850|WebSocket failed|Failed to start the transport/.test(entry)), [])
  console.log('Browser console/network problems: none')
} catch (error) {
  console.error('FAIL  ' + error.message)
  console.error(error)
  console.error(log.filter((entry) => !entry.includes('NS_BINDING_ABORTED')))
  await shot('tile-shape-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
