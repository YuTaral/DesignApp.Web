import assert from 'node:assert/strict'
import { launch, WEB, until } from './ff.mjs'

const { browser, page, shot } = await launch()
try {
  page.setDefaultNavigationTimeout(90000)
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB + '/api/plans', { waitUntil: 'domcontentloaded' })
  const plan = await page.evaluate(async () => {
    const { createPlan } = await import('/src/features/builder/api.ts')
    return createPlan({ roomType: 'Kitchen', width: 4, length: 4.5, height: 2.7,
      name: 'Styled kitchen 360 check', wallColor: '#F4F1EA', floorColor: '#E8E2D6', floorType: 'Tiles', furnish: false }, 'Fake')
  })
  await page.goto(WEB + '/build/' + plan.id + '?automatic=true', { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-generate-confirm]:enabled', { timeout: 120000 })
  await page.click('[data-photo-style=Modern]')
  await page.$eval('[data-photo-palette="Sage & oak"]', el => el.click())
  await page.$eval('[data-panorama-choice]', el => el.click())
  await page.$$eval('[data-view-pick][aria-checked=true]', places => places.forEach(place => place.click()))
  assert.match(await page.$eval('[data-photo-cost]', el => el.textContent), /free.*styled 3D panorama/i)
  await page.evaluate(() => {
    const send = window.fetch
    window.kitchenPanoramaRequests = []
    window.fetch = (input, init) => {
      const body = init?.body
      if (body instanceof FormData && /\/(generate|panorama)$/.test(String(input))) {
        const path = String(input).split('/').at(-1)
        if (path !== 'panorama' || body.get('ai') !== 'Fake') {
          throw Error('Only the free panorama is allowed')
        }
        window.kitchenPanoramaRequests.push([body.get('look'), body.get('style'), body.get('palette'), body.getAll('faces').length])
      }
      return send(input, init)
    }
  })
  const request = page.waitForRequest(r => r.method() === 'POST' && /\/panorama$/.test(r.url()), { timeout: 120000 })
  await page.click('[data-generate-confirm]')
  const sent = await request
  const response = await until(page, () => window.kitchenPanoramaRequests?.at(-1), { label: 'styled scene request' })
  assert.deepEqual(response, ['Automatic', 'Modern', '#B3BDA7,#C39F76,#597665,#51463C', 0])
  assert.match(sent.url(), /\/panorama$/)
  await until(page, () => location.pathname.endsWith('/photos'), { timeout: 180000, label: 'saved panorama' })
  const roomId = new URL(page.url()).pathname.split('/').at(-2)
  const saved = await page.evaluate(async ({ planId, roomId }) => ({
    plan: await (await fetch('/api/plans/' + planId)).json(),
    takes: await (await fetch('/api/rooms/' + roomId + '/takes')).json(),
  }), { planId: plan.id, roomId })
  assert.deepEqual(saved.plan.items, [])
  assert.equal(saved.takes.length, 1)
  assert.equal(saved.takes[0].note, 'Styled 3D panorama')
  await page.waitForSelector('[data-room-view="360"]', { timeout: 60000 })
  await page.click('[data-room-view="360"]')
  await page.waitForSelector('[data-panorama-save]:enabled', { timeout: 60000 })
  await shot('styled-kitchen-desktop')
  await page.focus('[data-panorama-canvas]')
  const before = await page.$eval('[data-panorama-angle]', el => Number(el.dataset.panoramaAngle))
  await page.keyboard.press('ArrowRight')
  assert.ok(await page.$eval('[data-panorama-angle]', el => Number(el.dataset.panoramaAngle)) > before)
  await page.setViewport({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector('[data-panorama-canvas]').getBoundingClientRect().width <= 390)
  await shot('styled-kitchen-phone')
  console.log('PASS kitchen style, palette, free 3D capture, saved scene, desktop and phone viewer')
} catch (error) {
  await shot('styled-kitchen-error')
  throw error
} finally {
  await browser.close()
}
