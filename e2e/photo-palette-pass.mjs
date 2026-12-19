// Compare exact 3D captures with automatic room design in the same browser, using only the local fake.
import assert from 'node:assert/strict'
import { launch, sleep, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const click = async selector => {
  await page.waitForSelector(selector, { visible: true })
  await page.$eval(selector, el => el.scrollIntoView({ block: 'center' }))
  await sleep(350)
  await page.click(selector)
}

try {
  page.setDefaultNavigationTimeout(90000)
  await page.setViewport({ width: 1440, height: 900 })
  // Load a same-origin API page for the fixture setup, then navigate straight to each builder.
  await page.goto(WEB + '/api/plans', { waitUntil: 'domcontentloaded' })
  for (const automatic of [false, true]) {
    const plan = await page.evaluate(async automatic => {
      const { createPlan } = await import('/src/features/builder/api.ts')
      return createPlan({ roomType: 'LivingRoom', width: 4.4, length: 5.4, height: 2.7, name: 'Palette check',
        wallColor: '#DED5BF', floorColor: '#BE9672', floorType: 'Wood', furnish: !automatic }, 'Fake')
    }, automatic)
    assert.equal(plan.aiMode, 'Fake')
    await page.goto(WEB + '/build/' + plan.id + (automatic ? '?automatic=true' : ''), { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-plan-canvas]')
    if (!automatic) await page.click('::-p-text(Generate photo)')
    await page.waitForSelector('[data-generate-confirm]:enabled', { timeout: 120000 })
    assert.equal(await page.$('[data-photo-look]'), null)
    if (automatic) {
      assert.equal(await page.$eval('[data-generate-dialog] h3', el => el.textContent), '1Style')
      assert.equal(await page.$('[data-photo-style=AsBuilt]'), null)
      await click('[data-photo-style=Japandi]')
      await click('[data-photo-palette="Forest & brass"]')
      const primary = '[aria-label="Primary color"]'
      const swap = '[aria-label="Make secondary primary"]'
      await click('[aria-label="Make detail primary"]')
      assert.equal(await page.$eval(primary, el => el.value), '#b49356')
      await click('section[aria-label="Color palette"] button:enabled:not([role]):only-of-type')
      assert.equal(await page.$eval(primary, el => el.value), '#486154')
      for (const width of [320, 1440]) {
        await page.setViewport({ width, height: width === 320 ? 660 : 900 })
        await click(swap)
        for (const dark of [false, true]) {
          await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), dark)
          await page.$eval(primary, el => el.scrollIntoView({ block: 'center' }))
          await sleep(450)
          assert.ok(await page.$eval('section[aria-label="Color palette"]', el => el.scrollWidth <= el.clientWidth))
          await shot('primary-' + width + (dark ? '-dark' : '-light'))
        }
      }
      await click(swap)
      await page.$eval('[aria-label="Accent color"]', el => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '#aabbcc')
        el.dispatchEvent(new Event('input', { bubbles: true }))
      })
    } else {
      assert.equal(await page.$('[data-photo-style], [data-photo-palette], #photo-instructions'), null)
      await shot('direct-views')
      await page.setViewport({ width: 390, height: 844 })
      await sleep(500)
      await shot('direct-views-phone')
      await page.setViewport({ width: 1440, height: 900 })
    }
    await click('[data-view-pick][aria-checked=false]:not(:disabled)')
    await click('[data-panorama-choice]')
    await page.evaluate(() => {
      const send = window.fetch
      window.paletteRequests = []
      window.cameraRequests = []
      window.guideRequests = []
      window.fetch = (input, init) => {
        const body = init?.body
        const url = new URL(String(input), location.href)
        if (url.searchParams.has('guidePalette')) {
          return send(input, init).then(async response => {
            const scene = await response.clone().json()
            window.guideRequests.push({ palette: url.searchParams.get('guidePalette'), items: scene.items })
            return response
          })
        }
        if (body instanceof FormData && /\/(generate|panorama)$/.test(String(input))) {
          if (body.get('look') !== 'Render' && body.get('ai') !== 'Fake') throw Error('Only Fake is allowed')
          window.cameraRequests.push(['view', 'corner', 'referenceView', 'referenceCorner'].map(key => body.get(key)))
          window.paletteRequests.push([String(input).split('/').at(-1), body.get('look'), body.get('style'), body.get('palette'), body.get('ai'), body.has('masks'), JSON.parse(body.get('boxes') || '[]').length])
        }
        return send(input, init)
      }
    })
    await click('[data-generate-confirm]')
    await page.waitForSelector('[data-photo-shown]', { timeout: 180000 })
    const requests = await page.evaluate(() => window.paletteRequests)
    const fields = requests.map(request => request.slice(0, -1))
    assert.deepEqual(fields, automatic
      ? ['generate', 'generate', 'panorama'].map(kind => [kind, 'Automatic', 'Japandi', '#624632,#486154,#AABBCC,#B49356', 'Fake', false])
      : ['panorama', 'generate', 'generate'].map(kind => [kind, 'Render', 'AsBuilt', null, null, false]))
    assert.deepEqual(requests.map(request => request.at(-1) > 0), automatic ? [true, true, false] : [false, false, false])
    const guides = await page.evaluate(() => window.guideRequests)
    if (automatic) {
      assert.ok(guides.length > 0)
      for (const guide of guides) {
        assert.equal(guide.palette, '#624632,#486154,#AABBCC,#B49356')
        assert.ok(guide.items.some(i => i.shape === 'Sofa' && i.color === '#624632'))
        assert.deepEqual(guide.items, guides[0].items)
      }
    } else assert.equal(guides.length, 0)
    const cameras = await page.evaluate(() => window.cameraRequests)
    if (automatic) {
      assert.deepEqual(cameras[0].slice(2), [null, null])
      assert.notDeepEqual(cameras[0].slice(0, 2), cameras[1].slice(0, 2))
      assert.deepEqual(cameras[1].slice(2), cameras[0].slice(0, 2))
      assert.deepEqual(cameras[2].slice(2), [null, null])
    } else {
      assert.ok(cameras.every(camera => camera[2] === null && camera[3] === null))
    }
    if (automatic) {
      await click('[data-room-view="360"]')
      await page.waitForSelector('[data-panorama-save]:enabled', { timeout: 60000 })
      const before = await page.$eval('[data-panorama-angle]', el => Number(el.dataset.panoramaAngle))
      await page.focus('[data-panorama-canvas]')
      await page.keyboard.press('ArrowRight')
      const after = await page.$eval('[data-panorama-angle]', el => Number(el.dataset.panoramaAngle))
      assert.ok(after > before)
      await shot('automatic-panorama-desktop')
      await page.setViewport({ width: 390, height: 844 })
      await page.waitForFunction(() => document.querySelector('[data-panorama-canvas]').getBoundingClientRect().width <= 390)
      await shot('automatic-panorama-phone')
    }
    const saved = await page.evaluate(async id => (await fetch('/api/plans/' + id)).json(), plan.id)
    assert.deepEqual(saved.items, plan.items)
    // The photo actions check whether each private room has a public gallery entry.
    const privateRoom = '[http 404] GET ' + WEB + '/api/gallery/rooms/'
    const apiPageIcon = '[http 404] GET ' + WEB + '/favicon.ico'
    const unexpected = log.filter(line => line !== apiPageIcon && !line.includes('NS_BINDING_ABORTED') &&
      !(line.startsWith(privateRoom) && /^[0-9a-f-]{36}$/.test(line.slice(privateRoom.length))))
    assert.deepEqual(unexpected, [])
    console.log('PASS', automatic ? 'automatic' : 'direct', 'two photos and panorama, unchanged plan')
  }
} catch (error) {
  await shot('palette-error')
  throw error
} finally {
  await browser.close()
}
