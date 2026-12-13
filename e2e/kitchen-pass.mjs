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

const undo = async () => {
  await page.keyboard.down('Control')
  await page.keyboard.press('z')
  await page.keyboard.up('Control')
  await sleep(250)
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
const step = (index) => click(dialog + ' [data-editor-step="' + index + '"]')
const pick = (index) => click('[data-kitchen-strip] [data-kitchen-module="' + index + '"]')
const floor = (lower) => click(fields + ' [data-kitchen-lower=' + lower + ']')
const selectedModules = () => page.$$eval('[data-kitchen-module][aria-pressed=true]', (buttons) => buttons.map((button) => Number(button.dataset.kitchenModule)))
const watchPreview = () => page.evaluate(async () => {
  const { ObjectPreview } = await import('/src/features/builder/scene/object-preview.ts')
  const show = ObjectPreview.prototype.show

  ObjectPreview.prototype.show = function (...args) {
    window.kitchenPreview = this
    show.apply(this, args)
  }
})
// Pick a point over the actual mesh so the interaction uses the live canvas and its current camera.
const modulePoint = async (index) => {
  const point = await page.$eval('[data-object-preview] canvas', (canvas, index) => {
    canvas.scrollIntoView({ block: 'center' })
    const box = canvas.getBoundingClientRect()

    for (let y = box.top + 10; y < box.bottom - 10; y += 6) {
      for (let x = box.left + 10; x < box.right - 10; x += 6) {
        if (window.kitchenPreview?.pickKitchenModule(x, y) === index) return { x, y }
      }
    }
  }, index)

  assert.ok(point, `module ${index} has a visible 3D surface`)
  return point
}
const pickIn3d = async (index) => {
  const { x, y } = await modulePoint(index)
  await page.mouse.click(x, y)
}
const themeShot = async (name, dark) => {
  await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), dark)
  await sleep(250)
  await shot(name)
}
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
  assert.equal(await page.$('[data-kitchen-lower=DoubleOvenTower]'), null)
  assert.equal(await page.$('[data-kitchen-lower-handles]'), null, 'the fridge has fixed hardware')
  await shot('kitchen-add-start')
  console.log('PASS the fitted kitchen opens the add page with its starting modules')

  await step(2)
  await pick(1)
  await click('[data-kitchen-unit=tall]')
  assert.equal((await modules())[1], 'TallCabinet')
  assert.equal(await page.$(fields + ' [data-kitchen-lower=Oven]'), null)
  await undo()
  assert.equal((await modules())[1], 'Drawers')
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
  const typeInto = async (selector, value) => {
    await click(selector)
    await page.keyboard.down('Control')
    await page.keyboard.press('a')
    await page.keyboard.up('Control')
    await page.keyboard.type(String(value))
    await page.keyboard.press('Tab')
  }

  const setWidth = async (value) => {
    await typeInto(dialog + ' input[aria-label="Width"]', value)
    await sleep(300)
  }

  await step(1)
  await setWidth(1000)
  assert.equal((await widths()).reduce((sum, width) => sum + width, 0), 1000)
  assert.ok(Math.max(...await widths()) <= 200, 'no module is wider than 200 cm')
  await setWidth(100)
  assert.equal((await widths()).reduce((sum, width) => sum + width, 0), 100)
  assert.ok(Math.min(...await widths()) >= 15, 'no module is narrower than 15 cm')
  await setWidth(360)
  await step(2)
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
  await pick(5)
  assert.equal(await page.$(fields + ' [data-kitchen-row=upper2]'), null, 'a hood has no second row')
  await pick(3)
  // Each choice that changes the kitchen changes its 3D picture.
  const same = async (change, what) => {
    const before = await look()

    await change()
    assert.notEqual(await look(), before, what + ' shows in the 3D view')
  }

  await same(() => click('[data-kitchen-lower-handles=CupPull]'), 'floor handles')
  for (const row of ['base', 'middle', 'upper', 'upper2']) {
    const toggle = '[data-panel-section=kitchen-' + row + '] [data-section-toggle]'

    await click(toggle)
    await sleep(350)
    assert.equal(await page.$('#panel-kitchen-' + row), null)
    await click(toggle)
    await sleep(350)
  }
  assert.ok(await page.$('[data-kitchen-lower-handles=CupPull][aria-checked=true]'))
  console.log('PASS the four sections fold and keep their values')
  await step(3)
  await same(() => click('[data-kitchen-panel=ToWallCabinets]'), 'a backsplash up to the wall cabinets')
  await same(() => click('[data-kitchen-panel=ToTop]'), 'a backsplash up the whole wall')
  await same(() => click('[data-kitchen-panel=Standard]'), 'the usual backsplash')
  await step(2)
  await same(() => click(fields + ' [data-kitchen-upper2=Cabinet]'), 'a second row')
  await click(fields + ' [data-kitchen-upper2-color=own]')
  await same(() => click(fields + ' [data-kitchen-row=upper2] [aria-label="Color #2E4057"]'), 'a second row in a color of its own')
  await typeInto(fields + ' [data-kitchen-row=upper] input[aria-label^=Height]', 60)
  await typeInto(fields + ' [data-kitchen-row=upper2] input[aria-label^=Height]', 35)
  await click(fields + ' [data-kitchen-upper2-front=Shaker]')
  await click(fields + ' [data-kitchen-upper2-handles=Knob]')
  await click(fields + ' [data-kitchen-upper-front=Fluted]')
  await step(3)
  await click('[data-kitchen-panel=ToWallCabinets]')
  await step(2)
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
  assert.equal(two.lowerHandles, 'CupPull')
  assert.equal(two.upper2, 'Cabinet')
  assert.equal(two.upper2Style.color, '#2E4057')
  assert.equal(two.upperStyle.height, 60)
  assert.deepEqual([two.upper2Style.height, two.upper2Style.front, two.upper2Style.handles], [35, 'Shaker', 'Knob'])

  assert.equal(kitchen.label, 'fitted kitchen')
  assert.deepEqual(kitchen.kitchen.columns.map((column) => column.lower), ['OvenTower', 'Oven', 'UnderFridge', 'Sink', 'Dishwasher', 'Hob'])
  assert.deepEqual({ ...kitchen.kitchen.columns[1], width: 60 }, { width: 60, lower: 'Oven', lowerHandles: null, middle: 'None', upper: 'Cabinet', upper2: 'None', upperStyle: { height: 0, front: null, handles: null, color: null }, upper2Style: { height: 0, front: null, handles: null, color: null } })
  assert.equal(kitchen.kitchen.columns.reduce((sum, column) => sum + column.width, 0), kitchen.width)
  assert.equal(kitchen.worktop.material, 'quartz')
  console.log('PASS the added kitchen is stored with its modules and worktop')

  await page.reload({ waitUntil: 'networkidle0' })
  await watchPreview()
  await click('[data-plan-canvas] [data-item="0"]')
  await click('[data-edit-object]')
  await page.waitForSelector(dialog + ' [data-kitchen-fields]')
  assert.deepEqual(await modules(), ['OvenTower', 'Oven', 'UnderFridge', 'Sink', 'Dishwasher', 'Hob'])
  assert.equal(await page.$$eval(dialog + ' [data-worktop-fields]', (found) => found.length), 1, 'one worktop section')
  await step(2)
  await pick(3)
  assert.ok(await page.$('[data-kitchen-lower-handles=CupPull][aria-checked=true]'))
  await pick(5)
  await click(fields + ' [data-kitchen-upper=Hood]')
  await click(fields + ' [data-kitchen-upper=OpenShelves]')
  await pickIn3d(1)
  assert.deepEqual(await selectedModules(), [1])
  await page.keyboard.down('Control')
  await pickIn3d(3)
  await page.keyboard.up('Control')
  assert.deepEqual(await selectedModules(), [1, 3])
  const drag = await modulePoint(3)
  await page.mouse.move(drag.x, drag.y)
  await page.mouse.down()
  await page.mouse.move(drag.x + 45, drag.y + 20, { steps: 5 })
  await page.mouse.up()
  assert.deepEqual(await selectedModules(), [1, 3], 'orbiting does not alter selection')
  await page.mouse.wheel({ deltaY: -120 })
  await sleep(350)
  const second = fields + ' [data-kitchen-upper2=GlassCabinet]'
  const view = () => page.evaluate(() => ({
    camera: window.kitchenPreview.camera.position.toArray(),
    target: window.kitchenPreview.controls.target.toArray(),
    scroll: document.querySelector('[data-product-screen]').scrollTop,
  }))

  await page.$eval(second, (button) => button.scrollIntoView({ block: 'center' }))
  const before = await view()

  await page.click(second)
  await sleep(400)
  assert.deepEqual(await view(), before, 'second row keeps orbit, zoom and scroll')
  await undo()
  assert.deepEqual(await selectedModules(), [1, 3])
  assert.deepEqual(await view(), before)
  console.log('PASS editing and undoing a second row preserves camera and scroll')
  await click(fields + ' [data-kitchen-upper-handles=Bar]')
  await typeInto(fields + ' input[aria-label="Module width (cm)"]', 65)
  await themeShot('kitchen-3d-multi-select-desktop', false)
  await themeShot('kitchen-3d-multi-select-desktop-dark', true)
  await save('[data-save-object]')
  const edited = (await stored()).items[0].kitchen.columns
  assert.equal(edited[3].lowerHandles, 'CupPull')
  assert.equal(edited[5].upper, 'OpenShelves')
  assert.deepEqual([edited[1].width, edited[3].width], [65, 65])
  assert.deepEqual([edited[1].upperStyle.handles, edited[3].upperStyle.handles, edited[3].upperStyle.height], ['Bar', 'Bar', 60])
  assert.equal(edited[2].width, kitchen.kitchen.columns[2].width)
  console.log('PASS clicking and Ctrl-clicking the 3D kitchen selects modules and saves a shared width and handle change')
  console.log('PASS editing a fitted kitchen keeps its modules and saves a change')

  // A new type of run starts again with its own modules.
  await click('[data-plan-canvas] [data-item="0"]')
  await click('[data-edit-object]')
  await page.select(dialog + ' select[aria-label=Type]', 'compact')
  assert.deepEqual(await modules(), ['Cabinet', 'Sink', 'Hob'])
  assert.equal(await page.$eval(dialog + ' input[aria-label="Width"]', (input) => input.value), '180')
  await undo()
  assert.deepEqual(await modules(), edited.map((column) => column.lower))
  await click(dialog + ' [data-add-cancel]')
  console.log('PASS a different run length starts with its own modules')

  for (const width of [390, 320]) {
    await page.setViewport({ width, height: 800 })
    await page.reload({ waitUntil: 'networkidle0' })
    await watchPreview()
    await click('[data-plan-canvas] [data-item="0"]')
    await click('[data-edit-object]')
    await page.waitForSelector(dialog + ' [data-kitchen-fields]')
    const fits = await page.$eval(dialog, (el) => el.closest('[data-product-screen]').scrollWidth <= innerWidth)

    const wide = fits ? [] : await page.$$eval('[data-product-screen] *', (all) => all.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.tagName + '.' + String(e.className).slice(0, 50)).slice(0, 6))

    assert.ok(fits, 'kitchen page fits at ' + width + ' px: ' + wide.join(' | '))
    await step(2)
    assert.equal(await page.$eval('[data-kitchen-panel]', (el) => !!el.getClientRects().length), false)
    await click('[data-kitchen-unit=base]')
    await click('[data-kitchen-undo]')
    assert.equal((await modules())[0], 'OvenTower')
    await step(1)
    await sleep(350)
    await click('[data-kitchen-multi-select]')
    await pickIn3d(2)
    assert.deepEqual(await selectedModules(), [0, 2])
    await themeShot('kitchen-3d-multi-select-phone-' + width, false)
    await themeShot('kitchen-3d-multi-select-phone-dark-' + width, true)
    await click('[data-kitchen-unselect]')
    assert.deepEqual(await selectedModules(), [])
    assert.equal(await page.$(fields), null)
    assert.ok(await page.$('[data-kitchen-unselect]:disabled'))
    await pickIn3d(2)
    assert.deepEqual(await selectedModules(), [2])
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
