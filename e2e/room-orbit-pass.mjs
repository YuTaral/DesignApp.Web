// Verifies the two room cameras, fitted kitchen rendering, phone layout and direct capture.
import assert from 'node:assert/strict'
import { launch, sleep, until, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const photo = '[data-view-3d]'
const orbit = '[data-orbit-canvas]'
const photoMode = '[data-camera-mode=photo]'
const orbitMode = '[data-camera-mode=orbit]'

const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 30000 })
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await sleep(220)
  await page.click(selector)
}

const makePlan = async (roomType, furnish, outline) => {
  const plan = await page.evaluate(async (roomType, furnish, outline) => {
    const body = { roomType, name: 'Room orbit check', width: 5.2, length: 4.5, height: 2.8,
      wallColor: '#DED5BF', floorColor: '#BE9672', floorType: 'Wood', furnish }
    const response = await fetch('/api/plans?ai=Fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

    if (!response.ok) {
      throw new Error(await response.text())
    }

    const plan = await response.json()

    if (!outline) {
      return plan
    }

    // Retain attachments to the unchanged back wall and furniture outside the cut-out corner.
    const notch = outline[3]
    const items = plan.items.filter((item) => {
      if (item.wall != null) {
        return item.wall === 0
      }

      const [width, depth] = item.rotation % 180 === 0 ? [item.width, item.depth] : [item.depth, item.width]

      return item.x + width / 2 <= notch.x || item.y + depth / 2 <= notch.y
    })

    const shaped = await fetch('/api/plans/' + plan.id, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...plan, outline, items }),
    })

    if (!shaped.ok) {
      throw new Error(await shaped.text())
    }

    return shaped.json()
  }, roomType, furnish, outline)

  await page.goto(WEB + '/build/' + plan.id, { waitUntil: 'networkidle0' })

  return plan
}

const readPlan = () => page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())

// Compare the drawn pixels after the current interaction and view transition have settled.
const picture = async (selector) => {
  await sleep(400)

  return page.$eval(selector, (canvas) => canvas.toDataURL())
}

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const kitchen = await makePlan('Kitchen', false)

  await click('[data-catalog=fitted-kitchen]')
  await click('[data-add-object-dialog] [data-editor-step="2"]')
  await click('[data-kitchen-module-fields] [data-kitchen-lower=OvenTower]')
  await click('[data-kitchen-module="1"]')
  await click('[data-kitchen-upper2=GlassCabinet]')
  await click('[data-kitchen-upper2-color=own]')
  await click('[data-kitchen-row=upper2] [aria-label="Color #2E4057"]')
  await click('[data-kitchen-upper-front=Shaker]')
  await shot('orbit-kitchen-add')
  await click('[data-add-object]')
  await until(page, () => !document.querySelector('[data-add-object-dialog]') && !!document.querySelector('[data-save-state=saved]'), { label: 'kitchen saved' })
  await click('[role=tab]::-p-text(3D view)')
  await page.waitForSelector(photo)
  await click('[aria-label="Where the camera stands"] [data-corner-choice=Left]')
  await until(page, () => !!document.querySelector('[data-view-3d][data-corner=Left]') && !!document.querySelector('[data-save-state=saved]'), { label: 'photo corner saved' })
  const framed = await readPlan()

  assert.equal(framed.corner, 'Left')
  assert.equal(framed.items[0].kitchen.columns[0].lower, 'OvenTower')
  assert.equal(framed.items[0].kitchen.columns[1].upper2, 'GlassCabinet')
  const normal = await picture(photo)

  assert.ok(normal.length > 10000, 'the Photo view displays a detailed kitchen')
  await shot('orbit-kitchen-photo-desktop')
  console.log('PASS custom fitted kitchen saves and renders in the default Photo view')

  await click(orbitMode)
  await page.waitForSelector(orbit)
  const initial = await picture(orbit)
  const middle = await (await page.$(orbit)).boundingBox()

  assert.ok(initial.length > 10000, 'the Orbit canvas renders the room')
  await page.mouse.move(middle.x + middle.width / 2, middle.y + middle.height / 2)
  await page.mouse.down()
  await page.mouse.move(middle.x + middle.width * 0.68, middle.y + middle.height * 0.44, { steps: 6 })
  await page.mouse.up()
  assert.notEqual(await picture(orbit), initial)
  await page.focus(orbit)
  await page.keyboard.down('Shift')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.up('Shift')
  await page.keyboard.press('+')
  const rotated = await picture(orbit)

  assert.notEqual(rotated, initial)
  assert.deepEqual(await readPlan(), framed, 'Orbit does not save to the plan')
  await shot('orbit-kitchen-desktop')
  await click(photoMode)
  await page.waitForSelector(photo)
  assert.deepEqual(await page.$eval(photo, (canvas) => [canvas.dataset.view, canvas.dataset.corner]), [String(framed.view), framed.corner])
  assert.equal(await picture(photo), normal, 'the original photo framing is restored')
  await click(orbitMode)
  await page.waitForSelector(orbit)
  assert.equal(await picture(orbit), rotated, 'Orbit restores the same pose')
  await click('[data-room-orbit] button::-p-text(Reset view)')
  assert.equal(await picture(orbit), initial, 'Reset view restores the original orbit')
  console.log('PASS orbit drag, keyboard zoom and rotation, mode switching, reset and save isolation')

  for (const width of [390, 320]) {
    await page.setViewport({ width, height: 844 })
    await sleep(500)
    await click(orbitMode)
    await page.waitForSelector(orbit)
    const bounds = await page.$eval(orbit, (canvas) => {
      const area = canvas.getBoundingClientRect()
      const toolbar = canvas.nextElementSibling.getBoundingClientRect()

      return { x: area.left, right: area.right, height: area.height, toolbarRight: toolbar.right, viewport: innerWidth, scroll: document.documentElement.scrollWidth }
    })

    assert.ok(bounds.x >= 0 && bounds.right <= width && bounds.height > 100, JSON.stringify(bounds))
    assert.ok(bounds.toolbarRight <= width && bounds.scroll <= bounds.viewport, JSON.stringify(bounds))
    const start = await picture(orbit)

    await click('[data-room-orbit] [aria-label="Rotate right"]')
    assert.notEqual(await picture(orbit), start)
    await page.evaluate(() => { document.documentElement.classList.remove('dark'); window.scrollTo(0, 0) })
    await sleep(500)
    await shot('orbit-kitchen-phone-' + width + '-light')
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await sleep(500)
    await shot('orbit-kitchen-phone-' + width + '-dark')
    await click(photoMode)
    await page.waitForSelector(photo)
    await until(page, () => (document.querySelector('[data-view-3d]')?.clientWidth ?? 0) >= innerWidth * 0.66, { label: 'Photo uses the available phone width' })
    await shot('orbit-kitchen-photo-phone-' + width)
    console.log('PASS both camera modes fit the ' + width + ' px viewport')
  }

  await page.setViewport({ width: 1440, height: 900 })
  await click('[role=tab]::-p-text(3D view)')
  await click(orbitMode)
  await click('::-p-text(Generate photo)')
  const dialog = '[data-generate-dialog]'

  await page.waitForSelector(dialog)
  assert.match(await page.$eval(dialog, (el) => el.textContent), /1:1 3D render/i)
  await page.waitForSelector('[data-generate-confirm]:not(:disabled)', { timeout: 90000 })

  const selected = await page.$eval('[data-view-pick][aria-checked=true]', (button) => button.dataset.viewPick)
  const extra = await page.$eval('[data-view-pick][aria-checked=false]', (button) => button.dataset.viewPick)

  assert.equal(selected, framed.view + ':' + framed.corner)
  await click('[data-view-pick="' + extra + '"]')
  assert.equal(await page.$('[data-photo-look], [data-photo-style], [data-photo-palette]'), null)
  await click('[data-panorama-choice]')
  await page.waitForSelector('[data-generate-confirm]:not(:disabled)', { timeout: 90000 })
  await page.evaluate(() => {
    const send = window.fetch

    window.orbitPhotoRequests = []
    window.fetch = (input, init) => {
      const url = String(input)
      const form = init?.body

      if (form instanceof FormData && /\/(generate|panorama)$/.test(url)) {
        window.orbitPhotoRequests.push({
          kind: url.split('/').at(-1), view: form.get('view'), corner: form.get('corner'),
          masks: form.get('masks') instanceof Blob, guide: form.get('guide') instanceof Blob,
          boxes: JSON.parse(form.get('boxes') ?? '[]').length, look: form.get('look'),
        })
      }

      return send(input, init)
    }
  })
  await click('[data-generate-confirm]')
  await until(page, () => location.pathname.endsWith('/photos'), { timeout: 180000, label: 'two photos and panorama' })
  await page.waitForSelector('[data-photo-shown]', { timeout: 60000 })
  await page.waitForSelector('[data-room-view="360"]', { timeout: 60000 })
  const requests = await page.evaluate(() => window.orbitPhotoRequests)

  assert.deepEqual(requests.map((request) => request.kind), ['panorama', 'generate', 'generate'])
  assert.deepEqual(requests.slice(1).map((request) => (request.view + ':' + request.corner)).sort(), [selected, extra].sort())
  assert.ok(requests.every((request) => request.guide && !request.masks && request.look === 'Render'), JSON.stringify(requests))
  assert.ok(requests.slice(1).every((request) => request.boxes === 0), JSON.stringify(requests))
  const saved = await page.evaluate(async (id) => (await fetch('/api/plans/' + id)).json(), kitchen.id)

  assert.deepEqual([saved.view, saved.corner], [framed.view, framed.corner])
  await shot('orbit-kitchen-fake-photos')
  console.log('PASS two direct views and a panorama saved without AI masks or object boxes')

  const l = [{ x: 0, y: 0 }, { x: 520, y: 0 }, { x: 520, y: 235 }, { x: 300, y: 235 }, { x: 300, y: 450 }, { x: 0, y: 450 }]
  const furnished = await makePlan('LivingRoom', true, l)

  assert.equal(furnished.outline.length, l.length)
  assert.ok(furnished.items.some((item) => item.wall === 0), 'the L-shaped room keeps its back-wall fittings')
  assert.ok(furnished.items.some((item) => item.wall == null), 'the L-shaped room keeps interior furniture')
  await click('[role=tab]::-p-text(3D view)')
  await click(orbitMode)
  await page.waitForSelector(orbit)
  const furnishedStart = await picture(orbit)

  for (let step = 0; step < 5; step++) {
    await page.focus(orbit)
    await page.keyboard.down('Shift')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.up('Shift')
  }

  assert.notEqual(await picture(orbit), furnishedStart)
  await shot('orbit-furnished-l-room-overhead')
  console.log('PASS furnished L-shaped room renders from overhead without the ceiling slab')

  // A furnished non-kitchen room uses viewer lighting in both the room and Ceiling tabs.
  const usesCaptureLighting = () => page.$eval(photo, async (canvas) => {
    const { PlanScene } = await import('/src/features/builder/scene/scene-3d.ts')
    const { BUILDER } = await import('/src/lib/constants.ts')
    const plan = await (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json()
    const offscreen = document.createElement('canvas')
    const capture = new PlanScene(offscreen)
    const ceiling = canvas.closest('[data-view-stage]')?.dataset.viewStage === 'ceiling'

    try {
      capture.render(plan, canvas.clientWidth, canvas.clientHeight, undefined, ceiling ? BUILDER.scene.ceilingTilt : 0)

      return canvas.toDataURL() === offscreen.toDataURL()
    } finally {
      capture.dispose(true)
    }
  })

  await click(photoMode)
  await page.waitForSelector(photo)
  await sleep(400)
  assert.equal(await usesCaptureLighting(), false, 'all room objects use the interactive detail lighting')
  await shot('orbit-furnished-room-photo')
  await click('[role=tab]::-p-text(Ceiling)')
  await page.waitForSelector('[data-view-stage=ceiling] ' + photo)
  await sleep(400)
  assert.equal(await usesCaptureLighting(), false, 'ceiling fittings also use the interactive detail lighting')
  await page.setViewport({ width: 390, height: 844 })
  await sleep(500)
  assert.ok(await page.$eval(photo, (canvas) => canvas.clientWidth > 200 && canvas.getBoundingClientRect().right <= innerWidth))
  await shot('orbit-furnished-ceiling-phone')
  console.log('PASS room and ceiling lighting applies in a furnished living room while the photo capture keeps its own lighting')

  const problems = log.filter((entry) => !/NS_BINDING_ABORTED|status=2152398850|WebSocket failed|Failed to start the transport/.test(entry))

  assert.deepEqual(problems, [])
  console.log('Browser console/network problems: none')
} catch (error) {
  console.error('FAIL', error)
  console.error(log.filter((entry) => !entry.includes('NS_BINDING_ABORTED')))
  await shot('orbit-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
