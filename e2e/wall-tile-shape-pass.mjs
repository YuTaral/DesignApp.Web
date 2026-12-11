// Checks that tiled walls get their own tile shape, kept apart from the room default, and that it survives a reload.
import assert from 'node:assert/strict'
import { launch, sleep, until, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const wallShape = 'select[aria-label="Wall tile shape"]'

const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 15000 })
  await sleep(350)
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center' }))
  await page.click(selector)
}

const stored = () => page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const fixture = await page.evaluate(async () => {
    const body = { name: 'Wall tile shape check', roomType: 'Bathroom', width: 3, length: 3, height: 2.6, wallColor: '#DED5BF', floorColor: '#ADA594', floorType: 'Tiles', furnish: false }

    return (await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json()
  })

  await page.goto(WEB + '/build/' + fixture.id, { waitUntil: 'networkidle0' })
  await page.click('::-p-text(3D view)')
  await page.waitForSelector('[data-finish-section=walls]')
  assert.equal(await page.$(wallShape), null, 'painted walls have no tile shape')
  await click('[data-wall-finish=Tiles]')
  await page.waitForSelector(wallShape, { visible: true })
  assert.equal(await page.$eval(wallShape, (el) => el.closest('label').querySelector('[data-tile-shape-swatch]').dataset.tileShapeSwatch), 'Grid')
  await page.select(wallShape, 'Herringbone')
  await until(page, () => document.querySelector('select[aria-label="Wall tile shape"]')?.closest('label').querySelector('[data-tile-shape-swatch]')?.dataset.tileShapeSwatch === 'Herringbone' && !!document.querySelector('[data-save-state=saved]'), { label: 'wall tile shape saved' })

  const plan = await stored()

  assert.deepEqual([plan.finish.fittings.wallTiles, plan.finish.fittings.tiles], ['Herringbone', 'Grid'])
  await page.reload({ waitUntil: 'networkidle0' })
  await page.click('::-p-text(3D view)')
  await page.waitForSelector(wallShape, { visible: true })
  assert.equal(await page.$eval(wallShape, (el) => el.value), 'Herringbone')
  console.log('PASS tiled walls take a tile shape of their own and keep it after a reload')
  assert.deepEqual(log.filter((entry) => !/NS_BINDING_ABORTED|status=2152398850|WebSocket failed|Failed to start the transport/.test(entry)), [])
  console.log('Browser console/network problems: none')
} catch (error) {
  console.error('FAIL  ' + error.message)
  console.error(error)
  await shot('wall-tile-shape-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
