// Verify the three starting layouts without submitting photo generation.
import assert from 'node:assert/strict'
import { launch, sleep, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const submit = 'form[data-build-step] button[type=submit]'
const dialog = '[data-generate-dialog]'
const requests = []
page.on('request', request => {
  if (request.method() === 'POST' && /\/api\/plans(\?|$|\/[^/]+\/(generate|panorama))/.test(request.url())) requests.push(request.url())
})
const click = async selector => {
  await page.waitForSelector(selector, { visible: true })
  await sleep(450)
  await page.click(selector)
}
const choose = async mode => {
  await click('label:has([data-layout=' + mode + '])')
  await page.waitForSelector('[data-layout=' + mode + ']:checked')
}

try {
  for (const [mode, width, height] of [['automatic', 320, 568], ['automatic', 1440, 900], ['empty', 390, 844], ['suggested', 1440, 900]]) {
    requests.length = 0
    await page.setViewport({ width, height })
    await page.goto(WEB + '/build?roomType=Kitchen', { waitUntil: 'domcontentloaded', timeout: 90000 })
    await click('[data-build-choice=design]:enabled')
    await page.waitForSelector('[data-build-step=design]')
    await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), width === 320 || mode === 'suggested')
    assert.ok(await page.$('[data-layout=suggested]:checked'))
    await choose(mode)
    await sleep(500)
    const automatic = mode === 'automatic'
    assert.deepEqual(await page.$$eval('[data-build-progress] li', els => els.map(el => el.textContent)), automatic
      ? ['Design', 'Room size'] : ['Design', 'Walls', 'Floor'])
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await shot('layout-' + mode + '-' + width)
    await click(submit)
    await page.waitForSelector('#room-type')
    await page.goBack()
    await page.waitForSelector('[data-build-step=design]')
    assert.ok(await page.$('[data-layout=' + mode + ']:checked'))
    await click(submit)
    await page.waitForSelector('[data-room-size]')
    await sleep(500)
    assert.equal(await page.$eval('#room-type', el => el.value), 'Kitchen')
    assert.equal(!!await page.$('[aria-label="Walls color"]'), !automatic)
    assert.equal(await page.$('input[aria-label="Ceiling height"]') !== null, true)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await shot('size-' + mode + '-' + width)
    if (!automatic) {
      await click(submit)
      await click('[data-floor-type=Tiles]')
      await page.waitForSelector('[data-build-floor-tiles] select')
      await page.select('[data-build-floor-tiles] select', 'Hexagon')
      await shot('floor-' + mode + '-' + width)
    }
    assert.equal(requests.length, 0)
    await click(submit)
    await page.waitForSelector('[data-plan-canvas]', { timeout: 90000 })
    const plan = await page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())
    assert.equal(plan.items.length === 0, mode !== 'suggested')
    if (automatic) assert.notEqual(plan.finish.fittings.floorTiles, 'Hexagon')
    else assert.equal(plan.finish.fittings.floorTiles, 'Hexagon')
    if (mode === 'automatic') {
      await page.waitForSelector('[data-photo-style=Japandi]', { visible: true })
      await page.waitForSelector('[data-generate-confirm]:enabled', { timeout: 90000 })
      await shot('automatic-dialog-' + width)
      assert.ok(await page.$eval(dialog, el => el.scrollWidth <= el.clientWidth + 1))
      assert.equal((await page.$$('[data-photo-style]')).length, 11)
      assert.equal(await page.$('[data-photo-style=AsBuilt]'), null)
      assert.equal(await page.$('[data-photo-look]'), null)
      assert.equal((await page.$$('[data-photo-palette]')).length, 8)
      assert.ok(await page.$('[data-photo-style=Modern][aria-checked=true]'))
      await page.$eval('[data-photo-style=Japandi]', el => el.scrollIntoView({ block: 'center' }))
      await click('[data-photo-style=Japandi]')
      assert.ok(await page.$('[data-photo-style=Japandi][aria-checked=true]'))
      await page.$eval('[data-photo-palette="Sage & oak"]', el => el.scrollIntoView({ block: 'center' }))
      await click('[data-photo-palette="Sage & oak"]')
      assert.ok(await page.$('[data-photo-palette="Sage & oak"][aria-checked=true]'))
      await shot('palettes-' + width)
      if (width === 320 && await page.$('[data-ai-row]')) {
        await page.$eval('[data-ai-row]', el => el.scrollIntoView({ block: 'center' }))
        await sleep(350)
        await shot('automatic-switch')
      }
      await page.keyboard.press('Escape')
      await page.waitForSelector(dialog, { hidden: true })
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForSelector('[data-plan-canvas]')
    }
    assert.equal(await page.$(dialog), null)
    assert.equal(requests.length, 1, JSON.stringify(requests))
    console.log('PASS', mode, width, plan.items.length, 'items')
  }
  assert.deepEqual(log.filter(line => !line.includes('NS_BINDING_ABORTED')), [])
} catch (error) {
  await shot('layout-error')
  throw error
} finally {
  await browser.close()
}
