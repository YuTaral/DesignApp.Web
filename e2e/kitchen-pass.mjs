// Exercises the fitted kitchen: its starting modules, changing and adding modules on the Add page, tall units, saving, and editing.
import assert from 'node:assert/strict'
import { launch, sleep, until, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const dialog = '[data-add-object-dialog]'
const fields = '[data-kitchen-module-fields]'

const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 15000 })
  await sleep(250)
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center' }))
  await page.click(selector)
}

const room = async () => {
  const id = await page.evaluate(async () => {
    const body = { roomType: 'Kitchen', name: 'Kitchen check', width: 5.2, length: 4.5, height: 2.8,
      wallColor: '#DED5BF', floorColor: '#BE9672', floorType: 'Wood', furnish: false }
    const response = await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

    return (await response.json()).id
  })

  assert.ok(id)
  await page.goto(WEB + '/build/' + id, { waitUntil: 'networkidle0' })
}

const stored = () => page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())
// What the 3D preview shows now, to check that a change shows in it.
const look = async () => {
  await sleep(700)

  return (await (await page.$('[data-add-object-dialog] canvas, canvas[aria-label]')).screenshot()).toString('base64')
}
const modules = () => page.$$eval('[data-kitchen-strip] [data-kitchen-module]', (buttons) => buttons.map((button) => button.dataset.kitchenLower))
const pick = (index) => click('[data-kitchen-strip] [data-kitchen-module="' + index + '"]')
const floor = (lower) => click(fields + ' [data-kitchen-lower=' + lower + ']')
const save = async (selector) => {
  await click(selector)
  await until(page, () => !document.querySelector('[data-add-object-dialog]') && !!document.querySelector('[data-save-state=saved]'), { label: 'plan saved' })
}

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await room()
  await click('[data-catalog=fitted-kitchen]')
  await page.waitForSelector(dialog + ' [data-kitchen-fields]')
  assert.deepEqual(await modules(), ['TallFridge', 'Drawers', 'Sink', 'Dishwasher', 'Hob'])
  assert.equal(await page.$eval(dialog + ' input[aria-label="Width"]', (input) => input.value), '300')
  await shot('kitchen-add-start')
  console.log('PASS the fitted kitchen opens the add page with its starting modules')

  await pick(1)
  await floor('Oven')
  await pick(0)
  await floor('OvenTower')
  assert.equal(await page.$(fields + ' [data-kitchen-middle]'), null, 'a tall unit has no worktop or wall choice')
  await pick(2)
  await click(fields + ' [data-kitchen-middle=Microwave]')
  await click(fields + ' [data-kitchen-upper=GlassCabinet]')
  await click('[data-kitchen-add]')
  await floor('UnderFridge')
  assert.deepEqual(await modules(), ['OvenTower', 'Oven', 'Sink', 'UnderFridge', 'Dishwasher', 'Hob'])
  assert.equal(await page.$eval(dialog + ' input[aria-label="Width"]', (input) => input.value), '360')
  await shot('kitchen-add-changed')
  console.log('PASS modules change, a tall unit drops its worktop choices, and a module is added after the one picked')

  // Resizing the whole kitchen keeps every module inside its limits and adds up to the width.
  const widths = () => page.$$eval('[data-kitchen-strip] [data-kitchen-module] span:last-child', (spans) => spans.map((span) => Number(span.textContent)))
  const setWidth = async (value) => {
    await click(dialog + ' input[aria-label="Width"]')
    await page.keyboard.down('Control')
    await page.keyboard.press('a')
    await page.keyboard.up('Control')
    await page.keyboard.type(String(value))
    await page.keyboard.press('Tab')
    await sleep(300)
  }

  await setWidth(1000)
  assert.equal((await widths()).reduce((sum, width) => sum + width, 0), 1000)
  assert.ok(Math.max(...await widths()) <= 200, 'no module is wider than 200 cm')
  await setWidth(100)
  assert.equal((await widths()).reduce((sum, width) => sum + width, 0), 100)
  assert.ok(Math.min(...await widths()) >= 15, 'no module is narrower than 15 cm')
  await setWidth(360)
  assert.equal((await widths()).reduce((sum, width) => sum + width, 0), 360)
  await pick(5)
  assert.equal(await page.$(fields + ' [data-kitchen-middle=Microwave]'), null, 'a hob has no worktop items')
  assert.ok(await page.$(fields + ' [data-kitchen-hob-note]'), 'a hob says why')
  await pick(3)
  console.log('PASS the kitchen width is shared out inside every module limit, and nothing stands on a hob')

  await click('[data-kitchen-left]')
  await click('[data-kitchen-copy]')
  await click('[data-kitchen-remove]')
  assert.deepEqual(await modules(), ['OvenTower', 'Oven', 'UnderFridge', 'Sink', 'Dishwasher', 'Hob'])
  console.log('PASS a module moves, copies and is removed')

  // Two rows of wall cabinets in different heights and door styles, and a backsplash up to the wall cabinets.
  const typeInto = async (selector, value) => {
    await click(selector)
    await page.keyboard.down('Control')
    await page.keyboard.press('a')
    await page.keyboard.up('Control')
    await page.keyboard.type(String(value))
    await page.keyboard.press('Tab')
  }

  await pick(5)
  assert.equal(await page.$(fields + ' [data-kitchen-row=upper2]'), null, 'a hood has no second row')
  await pick(3)
  // Each choice that changes the kitchen changes its 3D picture.
  const same = async (change, what) => {
    const before = await look()

    await change()
    assert.notEqual(await look(), before, what + ' shows in the 3D view')
  }

  await same(() => click('[data-kitchen-panel=ToWallCabinets]'), 'a backsplash up to the wall cabinets')
  await same(() => click('[data-kitchen-panel=ToTop]'), 'a backsplash up the whole wall')
  await same(() => click('[data-kitchen-panel=Standard]'), 'the usual backsplash')
  await same(() => click(fields + ' [data-kitchen-upper2=Cabinet]'), 'a second row')
  await click(fields + ' [data-kitchen-upper2-color=own]')
  await same(() => click(fields + ' [data-kitchen-row=upper2] [aria-label="Color #2E4057"]'), 'a second row in a color of its own')
  await typeInto(fields + ' [data-kitchen-row=upper] input[aria-label^=Height]', 60)
  await typeInto(fields + ' [data-kitchen-row=upper2] input[aria-label^=Height]', 35)
  await click(fields + ' [data-kitchen-upper2-front=Shaker]')
  await click(fields + ' [data-kitchen-upper2-handles=Knob]')
  await click(fields + ' [data-kitchen-upper-front=Fluted]')
  await click('[data-kitchen-panel=ToWallCabinets]')
  await shot('kitchen-two-rows')
  await click(fields + ' [data-kitchen-upper=None]')
  assert.equal(await page.$(fields + ' [data-kitchen-row=upper2]'), null, 'no first row, no second row')
  await click(fields + ' [data-kitchen-upper=Cabinet]')
  assert.equal(await page.$(fields + ' [data-kitchen-row=upper2] [data-kitchen-upper2=None][aria-checked=true]') !== null, true, 'the second row starts again empty')
  await click(fields + ' [data-kitchen-upper2=Cabinet]')
  await typeInto(fields + ' [data-kitchen-row=upper] input[aria-label^=Height]', 60)
  await typeInto(fields + ' [data-kitchen-row=upper2] input[aria-label^=Height]', 35)
  await click(fields + ' [data-kitchen-upper2-front=Shaker]')
  await click(fields + ' [data-kitchen-upper2-handles=Knob]')
  await click(fields + ' [data-kitchen-upper2-color=own]')
  await click(fields + ' [data-kitchen-row=upper2] [aria-label="Color #2E4057"]')
  console.log('PASS a module takes two wall rows, each with its own height, doors and handles, and a taller backsplash')

  await save('[data-add-object]')
  const [kitchen] = (await stored()).items
  const two = kitchen.kitchen.columns[3]

  assert.equal(kitchen.kitchen.panel, 'ToWallCabinets')
  assert.equal(two.upper2, 'Cabinet')
  assert.equal(two.upper2Style.color, '#2E4057')
  assert.equal(two.upperStyle.height, 60)
  assert.deepEqual([two.upper2Style.height, two.upper2Style.front, two.upper2Style.handles], [35, 'Shaker', 'Knob'])

  assert.equal(kitchen.label, 'fitted kitchen')
  assert.deepEqual(kitchen.kitchen.columns.map((column) => column.lower), ['OvenTower', 'Oven', 'UnderFridge', 'Sink', 'Dishwasher', 'Hob'])
  assert.deepEqual({ ...kitchen.kitchen.columns[1], width: 60 }, { width: 60, lower: 'Oven', middle: 'None', upper: 'Cabinet', upper2: 'None', upperStyle: { height: 0, front: null, handles: null, color: null }, upper2Style: { height: 0, front: null, handles: null, color: null } })
  assert.equal(kitchen.kitchen.columns.reduce((sum, column) => sum + column.width, 0), kitchen.width)
  assert.equal(kitchen.worktop.material, 'quartz')
  console.log('PASS the added kitchen is stored with its modules and worktop')

  await page.reload({ waitUntil: 'networkidle0' })
  await click('[data-plan-canvas] [data-item="0"]')
  await click('[data-edit-object]')
  await page.waitForSelector(dialog + ' [data-kitchen-fields]')
  assert.deepEqual(await modules(), ['OvenTower', 'Oven', 'UnderFridge', 'Sink', 'Dishwasher', 'Hob'])
  assert.equal(await page.$$eval(dialog + ' [data-worktop-fields]', (found) => found.length), 1, 'one worktop section')
  await pick(5)
  await click(fields + ' [data-kitchen-upper=Hood]')
  await click(fields + ' [data-kitchen-upper=OpenShelves]')
  await save('[data-save-object]')
  assert.equal((await stored()).items[0].kitchen.columns[5].upper, 'OpenShelves')
  console.log('PASS editing a fitted kitchen keeps its modules and saves a change')

  // A new type of run starts again with its own modules.
  await click('[data-plan-canvas] [data-item="0"]')
  await click('[data-edit-object]')
  await page.select(dialog + ' select[aria-label=Type]', 'compact')
  assert.deepEqual(await modules(), ['Cabinet', 'Sink', 'Hob'])
  assert.equal(await page.$eval(dialog + ' input[aria-label="Width"]', (input) => input.value), '180')
  await click(dialog + ' [data-add-cancel]')
  console.log('PASS a different run length starts with its own modules')

  for (const width of [390, 320]) {
    await page.setViewport({ width, height: 800 })
    await page.reload({ waitUntil: 'networkidle0' })
    await click('[data-plan-canvas] [data-item="0"]')
    await click('[data-edit-object]')
    await page.waitForSelector(dialog + ' [data-kitchen-fields]')
    const fits = await page.$eval(dialog, (el) => el.closest('[data-product-screen]').scrollWidth <= innerWidth)

    const wide = fits ? [] : await page.$$eval('[data-product-screen] *', (all) => all.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.tagName + '.' + String(e.className).slice(0, 50)).slice(0, 6))

    assert.ok(fits, 'kitchen page fits at ' + width + ' px: ' + wide.join(' | '))
    await click(dialog + ' [data-add-cancel]')
    console.log('PASS kitchen controls fit at ' + width + ' px')
  }

  assert.deepEqual(log.filter((entry) => !/NS_BINDING_ABORTED|status=2152398850|WebSocket failed|Failed to start the transport/.test(entry)), [])
  console.log('Browser console/network problems: none')
} catch (error) {
  console.error(error)
  console.error(log.filter((entry) => !entry.includes('NS_BINDING_ABORTED')))
  await shot('kitchen-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
