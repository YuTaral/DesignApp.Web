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
  assert.ok(await page.$('[data-layout=' + mode + ']:checked'))
}

try {
  for (const [mode, width, height] of [['empty', 390, 844], ['suggested', 1440, 900], ['automatic', 320, 568], ['automatic', 1440, 900]]) {
    requests.length = 0
    await page.setViewport({ width, height })
    await page.goto(WEB + '/build?step=walls&roomType=Kitchen', { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-build-step=walls]')
    await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), width === 320 || mode === 'suggested')
    await click(submit)
    await click('[data-floor-type=Tiles]')
    await page.waitForSelector('[data-build-floor-tiles] select')
    await page.select('[data-build-floor-tiles] select', 'Hexagon')
    await click(submit)
    await page.waitForSelector('[data-build-step=design]')
    assert.ok(await page.$('[data-layout=suggested]:checked'))
    await choose(mode)
    await page.goBack()
    await page.waitForSelector('[data-build-step=floor]')
    assert.equal(await page.$eval('[data-build-floor-tiles] select', el => el.value), 'Hexagon')
    await click(submit)
    await page.waitForSelector('[data-build-step=design]')
    await sleep(600)
    assert.ok(await page.$('[data-layout=' + mode + ']:checked'))
    assert.equal(requests.length, 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await shot('layout-' + mode + '-' + width)
    await click(submit)
    await page.waitForSelector('[data-plan-canvas]')
    const plan = await page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())
    assert.equal(plan.items.length === 0, mode !== 'suggested')
    assert.equal(plan.finish.fittings.floorTiles, 'Hexagon')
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
