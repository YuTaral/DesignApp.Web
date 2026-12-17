// Targeted Firefox check of the editor steps. No photo generation or public product uploads.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { launch, signUp, sleep, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const dialog = '[data-add-object-dialog]'
const note = '[data-photo-instructions]'
const step = (n) => '[data-product-screen][data-shown=true] [data-editor-step="' + n + '"]'
const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true })
  await page.$eval(selector, (el) => el.scrollIntoView({ block: 'center' }))
  await sleep(350)
  await page.click(selector)
}
const inspect = async (name, width, dark) => {
  await page.setViewport({ width, height: 900 })
  await page.evaluate((dark) => {
    document.documentElement.classList.toggle('dark', dark)
    const controls = (document.querySelector('[data-product-screen] [data-editor-steps]') ?? document.querySelector('[data-editor-steps]'))

    controls.scrollIntoView({ block: 'nearest' })
  }, dark)
  await sleep(500)
  await shot('steps-' + name)
  assert.ok(await page.evaluate(() => {
    const screen = document.querySelector('[data-product-screen]') ?? document.documentElement

    return screen.scrollWidth <= screen.clientWidth + 1
  }), name + ' overflow')
}
const room = async (roomType) => {
  const id = await page.evaluate(async (roomType) => {
    const { createPlan } = await import('/src/features/builder/api.ts')
    const plan = await createPlan({ roomType, name: 'Steps check', width: 5, length: 5, height: 2.7,
      wallColor: '#DED5BF', floorColor: '#BE9672', floorType: 'Wood', furnish: false }, 'Fake')

    return plan.id
  }, roomType)

  await page.goto(WEB + '/build/' + id, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-catalog]')
}
const closed = () => page.waitForSelector(dialog, { hidden: true })
const stored = async () => {
  await closed()
  await page.waitForSelector('[data-save-state=saved]')

  return page.evaluate(async () => (await (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json()).items[0])
}
const desktop = 1440
const phone = 390

try {
  page.setDefaultTimeout(45000)
  page.setDefaultNavigationTimeout(90000)
  await page.setViewport({ width: desktop, height: 900 })
  await page.goto(WEB, { waitUntil: 'domcontentloaded' })
  await room('LivingRoom')
  for (const view of ['wall', 'ceiling']) {
    await click('[data-view-tab=' + view + ']')
    await page.waitForSelector('[data-inspector-room=' + view + '] [data-editor-step]')
    await inspect(view, desktop, false)
    await click('[data-inspector-room] [data-editor-step="2"]')
    await page.waitForSelector(view === 'wall' ? '[data-moulding]' : '[data-ceiling-lights]', { visible: true })
    await inspect(view + '-phone', phone, true)
    await click('[data-editor-back]')
    await inspect(view + '-first', phone, false)
    await inspect(view + '-desktop', desktop, true)
    console.log('PASS', view)
  }

  await click('[data-view-tab=plan]')
  await click('[data-catalog=sofa]')
  await page.waitForSelector('[data-object-preview] canvas')
  await inspect('sofa', desktop, false)
  const canvas = await page.$('[data-object-preview] canvas')

  await click('[data-editor-next]')
  await click('[data-panel-section=decorations] input')
  await page.type(note, 'Blue piping')
  await inspect('details', phone, true)
  await click(step(1))
  assert.ok(await canvas.evaluate((el) => el.isConnected))
  await inspect('sofa-phone', phone, false)
  await click('[data-add-object]')
  const added = await stored()

  assert.equal(added.photoInstructions, 'Blue piping')
  assert.deepEqual(added.decorations, ['cushions'])
  await page.setViewport({ width: desktop, height: 900 })
  await click('[data-edit-object]')
  await click(step(2))
  assert.equal(await page.$eval(note, (el) => el.value), 'Blue piping')
  await page.focus(note)
  await page.keyboard.press('End')
  await page.keyboard.type(' and seams')
  await inspect('edit', desktop, true)
  await click('[data-save-object]')
  assert.equal((await stored()).photoInstructions, 'Blue piping and seams')
  // A missing name on the first step must be reachable when saving from Details.
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-catalog=sofa]')
  await click('[data-plan-canvas] [data-item="0"]')
  await click('[data-edit-object]')
  const name = dialog + ' input[aria-label=Name]'
  await click(name)
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.press('Backspace')
  await click(step(2))
  assert.equal(await page.$eval(note, el => el.value), 'Blue piping and seams')
  await page.focus(note)
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.type('x'.repeat(210))
  assert.equal(await page.$eval(note, el => el.value.length), 200)
  await click('[data-save-object]')
  await page.waitForSelector(name + '[aria-invalid=true]:focus', { visible: true, timeout: 5000 })
  await click(step(2))
  assert.equal(await page.$eval(note, el => el.value.length), 200)
  await click('[data-add-cancel]')
  assert.equal((await stored()).photoInstructions, 'Blue piping and seams')
  console.log('PASS sofa draft, canvas, reload, validation, limit and cancel')

  await click('[data-view-tab=wall]')
  await click('[data-catalog=window]')
  await click(step(2))
  await page.waitForSelector(dialog + ' [data-covering]', { visible: true })
  await inspect('curtains', desktop, false)
  await inspect('curtains-phone', phone, true)
  await click(step(3))
  await page.waitForSelector(note, { visible: true })
  await click('[data-add-cancel]')
  await closed()
  await page.setViewport({ width: desktop, height: 900 })
  console.log('PASS window')

  for (const surface of ['wall', 'floor']) {
    if (surface === 'floor') {
      await page.keyboard.press('Escape')
      await click('[data-view-tab=plan]')
    }

    await click('[data-add-' + surface + '-zone]')
    await page.waitForSelector('[data-zone-look=' + surface + ']', { visible: true })
    await click('[data-inspector-item] [data-editor-step="2"]')
    await page.waitForSelector('[data-inspector-item] [aria-label=Width]', { visible: true })
    await inspect(surface + '-size', desktop, true)
    await inspect(surface + '-size-phone', phone, false)
    assert.ok(await page.evaluate(() => !document.querySelector('[data-catalog-aside]').getClientRects().length &&
      document.querySelector('[data-catalog-open]').getClientRects().length > 0), 'on phones the catalog is behind Add objects')
    await click('[data-inspector-item] [data-editor-step="1"]')
    await inspect(surface + '-finish', desktop, false)
    console.log('PASS', surface, 'area')
  }

  await room('Kitchen')
  await click('[data-catalog=fitted-kitchen]')
  await page.waitForSelector('[data-kitchen-fields]')
  await inspect('layout', desktop, true)
  await click(step(2))
  await click('[data-kitchen-module="1"]')
  await page.keyboard.down('Control')
  await click('[data-kitchen-module="2"]')
  await page.keyboard.up('Control')
  await inspect('units', desktop, false)
  await click(step(3))
  await inspect('finishes', phone, true)
  await click(step(2))
  assert.equal((await page.$$('[data-kitchen-module][aria-pressed=true]')).length, 2)
  await inspect('units-phone', 320, false)
  await click('[data-add-cancel]')
  await closed()
  console.log('PASS kitchen selection')

  await page.setViewport({ width: desktop, height: 900 })
  // Uploading needs an account; the room comes with it.
  await signUp(page, `editor-steps-${Date.now()}@example.com`, 'correct horse battery')
  await page.reload({ waitUntil: 'networkidle0' })
  const input = await page.waitForSelector('[data-catalog-aside] [data-upload-product-input]')

  await input.uploadFile(fileURLToPath(new URL('../public/showcase/Kitchen-photo.jpg', import.meta.url)))
  await page.waitForSelector('[data-mark-fields]')
  await inspect('upload', desktop, false)
  await click(step(3))
  await page.type(note, 'Private note')
  await click(step(2))
  await inspect('upload-finish', phone, true)
  await click(step(3))
  assert.equal(await page.$eval(note, (el) => el.value), 'Private note')
  assert.equal(await page.$eval('[data-product-name]', el => el.value), '')
  await click('[data-share-products]')
  await page.waitForSelector(step(1) + '[aria-pressed=true]', { visible: true })
  await click(step(3))
  assert.equal(await page.$eval(note, (el) => el.value), 'Private note')
  console.log('PASS upload draft and invalid submit')
} finally {
  console.log(log.filter((message) => !message.includes('NS_BINDING_ABORTED')).slice(-5))
  await browser.close()
}
