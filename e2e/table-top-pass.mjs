// Exercises tabletop presets, floor-plan outlines, and persisted sizes through Add and Edit.
import assert from 'node:assert/strict'
import { launch, sleep, until, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const dialog = '[data-add-object-dialog]'
const preview = dialog + ' [data-object-preview]'
const top = dialog + ' select[aria-label="Tabletop shape"]'

const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 15000 })
  await sleep(350)
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center' }))
  await page.click(selector)
}

const size = async (label, value) => {
  await click(dialog + ' input[aria-label="' + label + '"]')
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.type(String(value))
  await page.keyboard.press('Tab')
}

const chooseTop = async (form) => {
  await page.waitForSelector(top)
  await until(page, () => Number(document.querySelector('[data-object-preview]')?.dataset.previewVersion) > 0, { label: 'table preview drawn' })
  const revision = await page.$eval(preview, (figure) => Number(figure.dataset.previewVersion))

  await page.select(top, form)
  await page.waitForFunction((selector, version) => Number(document.querySelector(selector)?.dataset.previewVersion) > version,
    {}, preview, revision)
}

const room = async (roomType) => {
  const id = await page.evaluate(async (roomType) => {
    const body = { roomType, name: 'Tabletop check', width: 5.2, length: 4.5, height: 2.8,
      wallColor: '#DED5BF', floorColor: '#BE9672', floorType: 'Wood', furnish: false }
    const response = await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

    return (await response.json()).id
  }, roomType)

  assert.ok(id)
  await page.goto(WEB + '/build/' + id, { waitUntil: 'networkidle0' })
}

const stored = () => page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())
const closed = () => until(page, () => !document.querySelector('[data-add-object-dialog]'), { label: 'dialog closed' })
const save = async (selector) => {
  await click(selector)
  await until(page, () => !document.querySelector('[data-add-object-dialog]') && !!document.querySelector('[data-save-state=saved]'), { label: 'plan saved' })
}

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await room('LivingRoom')
  await click('[data-catalog=coffee-table]')
  await page.waitForSelector(top)
  const forms = await page.$$eval(top + ' option', (options) => options.map((option) => option.value))

  assert.deepEqual(forms, ['Rectangular', 'Square', 'Circular', 'Oval', 'Hexagonal', 'Octagonal'])
  await chooseTop('Hexagonal')
  await page.select(dialog + ' select[aria-label=Type]', 'oval')
  assert.equal(await page.$eval(top, (input) => input.value), 'Hexagonal')
  assert.equal(await page.$eval(dialog + ' [data-slot=dialog-title]', (el) => el.textContent), 'Add a coffee table')
  await page.select(dialog + ' select[aria-label=Style]', 'MetalGlass')
  await size('Width', 125)
  await size('Depth', 85)
  await size('Height', 48)
  await page.$eval(preview, (figure) => figure.scrollIntoView({ block: 'center' }))
  await shot('hexagonal-coffee-table')
  await save('[data-add-object]')
  const hexagon = (await stored()).items[0]

  assert.deepEqual([hexagon.width, hexagon.depth, hexagon.height, hexagon.form, hexagon.style], [125, 85, 48, 'Hexagonal', 'MetalGlass'])
  assert.equal(await page.$eval('[data-item="0"] polygon[data-form=Hexagonal]', (el) => el.points.numberOfItems), 6)
  assert.equal(await page.$eval('[data-product-value="Tabletop shape"]', (el) => el.textContent), 'Hexagon')
  console.log('PASS hexagonal coffee table keeps its size and style and draws six sides')
  await page.reload({ waitUntil: 'networkidle0' })
  await click('[data-plan-canvas] [data-item="0"] polygon[data-form=Hexagonal]')
  await click('[data-edit-object]')
  assert.equal(await page.$eval(top, (input) => input.value), 'Hexagonal')
  await chooseTop('Circular')
  await size('Diameter', 96)
  await save('[data-save-object]')
  const circle = (await stored()).items[0]

  assert.deepEqual([circle.width, circle.depth, circle.rotation, circle.form, circle.style], [96, 96, 0, 'Circular', 'MetalGlass'])
  assert.equal((await stored()).items.length, 1)
  await page.waitForSelector('[data-item="0"] ellipse[data-form=Circular]')
  console.log('PASS editing a reloaded table updates that item and links circle dimensions')
  const corner = await page.$eval('[data-item="0"] [data-resize=se]', (el) => {
    const box = el.getBoundingClientRect()

    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  })

  await page.mouse.move(corner.x, corner.y)
  await page.mouse.down()
  await page.mouse.move(corner.x + 23, corner.y + 13, { steps: 6 })
  await page.mouse.up()
  const grown = await until(page, async () => {
    const plan = await (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json()

    return plan.items[0].width > 96 ? plan.items[0] : null
  }, { label: 'table resized on the plan' })

  assert.equal(grown.width, grown.depth)
  console.log('PASS dragging a corner keeps the circular tabletop round')

  await click('[data-catalog=side-table]')
  await chooseTop('Octagonal')
  await save('[data-add-object]')
  const legacy = (await stored()).items.at(-1)

  assert.deepEqual([legacy.shape, legacy.form], ['Table', 'Octagonal'])
  assert.equal(await page.$eval('[data-item="1"] polygon[data-form=Octagonal]', (el) => el.points.numberOfItems), 8)
  await click('[data-edit-object]')
  await page.waitForSelector(dialog + ' select[aria-label=Type] option[value=tall]')
  await click(dialog + ' button::-p-text(Cancel)')
  await closed()
  console.log('PASS older round side tables can change shape and still load their original catalog choices')

  await room('Kitchen')
  for (const [width, height] of [[390, 844], [320, 568]]) {
    await page.setViewport({ width, height })
    await click('[data-catalog=dining-table]')
    await chooseTop('Square')
    await size('Side length', 82)
    const fits = await page.$eval(dialog, (el) => {
      const box = el.getBoundingClientRect()

      return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight && el.scrollWidth <= el.clientWidth
    })

    assert.ok(fits, 'table dialog fits at ' + width + ' px')
    await click(dialog + ' button::-p-text(Cancel)')
    await closed()
    console.log('PASS square kitchen table controls at ' + width + ' px')
  }

  // Firefox also reports some cancelled resource loads by their numeric NS_BINDING_ABORTED status.
  assert.deepEqual(log.filter((entry) => !/NS_BINDING_ABORTED|status=2152398850|WebSocket failed|Failed to start the transport/.test(entry)), [])
  console.log('Browser console/network problems: none')
} catch (error) {
  console.error(error)
  console.error(log.filter((entry) => !entry.includes('NS_BINDING_ABORTED')))
  await shot('tabletop-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
