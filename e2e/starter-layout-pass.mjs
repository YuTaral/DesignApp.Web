// Render every suggested layout with the app's local 3D viewer, without invoking photo generation.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { launch, SHOTS, WEB } from './ff.mjs'

const { browser, page, log } = await launch()

try {
  // Exercise the real form at both breakpoints before posting the same presets for the 3D review.
  for (const width of [1366, 390]) {
    await page.setViewport({ width, height: 844 })
    await page.goto(WEB + '/build?step=walls', { waitUntil: 'domcontentloaded', timeout: 90000 })
    await page.waitForSelector('#room-type', { timeout: 90000 })
    const size = () => page.$eval('[data-room-size]', (element) => element.textContent)

    assert.ok((await size()).startsWith('4.4 × 5.4 m'))
    await page.select('#room-type', 'Laundry')
    assert.ok((await size()).startsWith('3.2 × 2.2 m'))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    for (const theme of ['dark', 'light']) {
      await page.evaluate((theme) => document.documentElement.classList.toggle('dark', theme === 'dark'), theme)
      await page.screenshot({ fullPage: true, path: path.join(SHOTS, 'starter-size-' + width + '-' + theme + '.png') })
    }
    await page.focus('input[aria-label="Width"]')
    await page.keyboard.down('Control')
    await page.keyboard.press('a')
    await page.keyboard.up('Control')
    await page.keyboard.type('3.7')
    await page.keyboard.press('Tab')
    await page.select('#room-type', 'Bedroom')
    assert.ok((await size()).startsWith('3.7 × 4.2 m'))
    console.log('PASS', width, 'room switch and custom width')
  }

  const types = await page.evaluate(async () => {
    const { ROOM_TYPE } = await import('/src/lib/constants.ts')
    const { PlanScene } = await import('/src/features/builder/scene/scene-3d.ts')
    const canvas = document.createElement('canvas')
    const sheet = document.createElement('canvas')

    sheet.width = 960
    sheet.height = Math.ceil(Object.keys(ROOM_TYPE).length / 2) * 400
    window.audit = { view: new PlanScene(canvas), canvas, sheet }

    return Object.values(ROOM_TYPE)
  })

  for (const [index, roomType] of types.entries()) {
    const result = await page.evaluate(async (roomType, index) => {
      const { ROOM_TYPE_NAMES, BUILDER } = await import('/src/lib/constants.ts')
      const { catalogDesigns } = await import('/src/features/builder/catalog/catalog-designs.ts')
      const { view, canvas, sheet } = window.audit
      const { starterRoom } = await import('/src/features/builder/room/starter-room.ts')
      const { walls: { width, length, height }, floor } = starterRoom(roomType)
      const response = await fetch('/api/plans', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomType, name: 'Layout check ' + roomType, width, length, height,
          wallColor: BUILDER.start.wall, floorColor: floor.color, floorType: floor.type, furnish: true }),
      })

      if (!response.ok) {
        throw new Error(roomType + ' failed with ' + response.status)
      }

      const plan = await response.json()
      if (plan.width !== width || plan.length !== length || plan.floorType !== floor.type) {
        throw new Error(roomType + ' lost its dimensions or floor')
      }

      const styled = plan.items.filter((item) => item.style)
      const unknown = styled.filter((item) => !catalogDesigns(item.label, item.style)?.includes(item.style))
      const context = sheet.getContext('2d')
      const x = index % 2 * 480
      const y = Math.floor(index / 2) * 400

      // Keep representative plans in memory for the small viewport and local photo-guide pass.
      if (['LivingRoom', 'Kitchen', 'Bedroom'].includes(roomType)) {
        window.audit[roomType] = plan
      }

      const start = performance.now()

      view.render(plan, 960, 720, 1, 0, undefined, false, true)
      context.fillStyle = '#F7F5F1'
      context.fillRect(x, y, 480, 400)
      context.fillStyle = '#292621'
      context.font = 'bold 18px Arial'
      context.fillText(ROOM_TYPE_NAMES[roomType] + '    ' + width + ' × ' + length + ' m', x + 12, y + 26)
      context.drawImage(canvas, x + 6, y + 40, 468, 351)

      return { image: canvas.toDataURL(), ms: Math.round(performance.now() - start), count: styled.length, unknown: unknown.map((item) => item.label) }
    }, roomType, index)

    fs.writeFileSync(path.join(SHOTS, 'starter-' + roomType + '.png'), Buffer.from(result.image.split(',')[1], 'base64'))
    assert.ok(result.count >= 3, roomType + ' needs styled essentials')
    assert.deepEqual(result.unknown, [], roomType + ' uses editable styles')
    console.log('PASS', roomType, result.count, 'styled items', result.ms, 'ms including readback')
  }

  for (const type of ['LivingRoom', 'Kitchen', 'Bedroom']) {
    const mobile = await page.evaluate((type) => {
      const { view, canvas } = window.audit
      const plan = window.audit[type]

      view.render(plan, 390, 293, 1, 0, undefined, false, true)
      const image = canvas.toDataURL()

      view.render(plan, 640, 480, 1, 0, undefined, true, false)

      return { image, sketch: canvas.toDataURL() }
    }, type)

    for (const [mode, png] of Object.entries(mobile)) {
      assert.ok(png.length > 3000)
      fs.writeFileSync(path.join(SHOTS, 'starter-' + type + '-' + mode + '.png'), Buffer.from(png.split(',')[1], 'base64'))
    }
  }

  const sheet = await page.evaluate(() => {
    window.audit.view.dispose(true)

    return window.audit.sheet.toDataURL()
  })

  fs.writeFileSync(path.join(SHOTS, 'suggested-layouts.png'), Buffer.from(sheet.split(',')[1], 'base64'))
  assert.deepEqual(log.filter((message) => !/NS_BINDING_ABORTED|status=2152398850/.test(message)), [])
} finally {
  await browser.close()
}
