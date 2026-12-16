// Runs the bedroom preset workflow in Firefox on the Visual Studio AppHost.
import assert from 'node:assert/strict'
import { launch, sleep, until, WEB } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const dialog = '[data-add-object-dialog]'
const style = dialog + ' select[aria-label=Style]'
const type = dialog + ' select[aria-label=Type]'
const preview = dialog + ' [data-object-preview]'
const catalog = 'input[data-catalog-search]'

const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 15000 })
  await sleep(350)
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center' }))
  await page.click(selector)
}

const replace = async (selector, value) => {
  await click(selector)
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.type(value)
  await page.keyboard.press('Tab')
}

const addDialog = async (key, search = '') => {
  await page.waitForSelector(catalog, { visible: true })

  if (search) {
    await replace(catalog, search)
  } else if (await page.$eval(catalog, (input) => input.value)) {
    await click('[data-search-clear]')
  }

  await click('[data-catalog="' + key + '"]')
  await page.waitForSelector(style, { visible: true })
}
const waitClosed = () => until(page, () => !document.querySelector('[data-add-object-dialog]'), { label: 'dialog closed' })
const saved = () => until(page, () => !document.querySelector('[data-add-object-dialog]') && !!document.querySelector('[data-save-state=saved]'), { label: 'plan saved' })
const stored = () => page.evaluate(async () => (await fetch('/api/plans/' + location.pathname.split('/').at(-1))).json())
const edit = async () => {
  await click('[data-edit-object]')
  await page.waitForSelector(style, { visible: true })
}
const choose = async (value) => {
  await until(page, () => Number(document.querySelector('[data-object-preview]')?.dataset.previewVersion) > 0, { label: 'preview drawn' })
  const before = await page.$eval(preview, (figure) => Number(figure.dataset.previewVersion))

  assert.deepEqual(await page.select(style, value), [value])
  await page.waitForFunction((selector, version) => Number(document.querySelector(selector)?.dataset.previewVersion) > version, {}, preview, before)
}
const expectItem = async (index, expected) => {
  const item = (await stored()).items[index]
  assert.deepEqual(Object.fromEntries(Object.keys(expected).map((field) => [field, item[field]])), expected)
}

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const fixture = await page.evaluate(async () => {
    const { createPlan } = await import('/src/features/builder/api.ts')
    const { catalogDesigns } = await import('/src/features/builder/catalog/catalog-designs.ts')
    const response = await fetch('/api/builder/catalog/Bedroom')
    const catalog = await response.json()
    const { hasExtraModel } = await import('/src/features/builder/models/bedroom-extra-models.ts')
    const gaps = catalog.flatMap((object) => object.variants.filter((variant) => !hasExtraModel(variant.label) && catalogDesigns(variant.label)?.length !== 5)
      .map((variant) => object.key + '/' + variant.key))
    const plan = await createPlan({ roomType: 'Bedroom', name: 'Bedroom option check', width: 5.2, length: 5.5, height: 2.8,
      wallColor: '#DED5BF', floorColor: '#BE9672', floorType: 'Wood', furnish: false }, 'Fake')

    return { id: plan.id, gaps, count: catalog.reduce((sum, object) => sum + object.variants.length, 0) }
  })

  assert.ok(fixture.id && fixture.count >= 51)
  assert.deepEqual(fixture.gaps, [])
  console.log('PASS all ' + fixture.count + ' Bedroom catalog variants have five construction options or a model of their own')
  const url = WEB + '/build/' + fixture.id
  await page.goto(url, { waitUntil: 'networkidle0' })
  await addDialog('double-bed')
  await page.select(type, 'king')
  await choose('ChannelBed')
  await replace(dialog + ' input[aria-label=Width]', '200')
  await click('[data-add-object]')
  await saved()
  await expectItem(0, { label: 'king-size bed', style: 'ChannelBed', width: 200, depth: 210, decorations: [] })
  await page.reload({ waitUntil: 'networkidle0' })
  await click('[data-plan-canvas] [data-item="0"]')
  await edit()
  assert.equal(await page.$eval(style, (select) => select.value), 'ChannelBed')
  await choose('DrawerBed')
  await click(dialog + ' button::-p-text(Cancel)')
  await waitClosed()
  await expectItem(0, { style: 'ChannelBed', width: 200 })
  console.log('PASS bed size, construction and decorations survive reload, and Cancel restores the saved selection')
  await addDialog('wardrobe')
  await choose('MirrorWardrobe')
  await page.select(type, 'corner')
  assert.equal(await page.$eval(style, (select) => select.value), 'MirrorWardrobe')
  await click('[data-add-object]')
  await saved()
  await expectItem(1, { form: 'LShaped', style: 'MirrorWardrobe' })
  await page.waitForSelector('[data-plan-canvas] [data-item="1"] polygon[data-form=LShaped]')
  console.log('PASS a mirrored wardrobe keeps its construction when choosing the L-shaped variant')
  await addDialog('nightstand')
  await page.select(type, 'round')
  await choose('FlutedNightstand')
  await click('[data-add-object]')
  await saved()
  await edit()
  await replace(dialog + ' input[aria-label=Name]', 'Reading-side cabinet')
  await click('[data-save-object]')
  await saved()
  await expectItem(2, { label: 'Reading-side cabinet', shape: 'Cylinder', style: 'FlutedNightstand' })
  await edit()
  await choose('DoubleNightstand')
  await click('[data-save-object]')
  await saved()
  await expectItem(2, { label: 'Reading-side cabinet', style: 'DoubleNightstand' })
  console.log('PASS a renamed round nightstand can still switch between its own construction options')
  await addDialog('chair')
  await choose('CaneBackChair')
  await page.select(type, 'swivel')
  assert.equal(await page.$eval(style, (select) => select.value), '')
  await choose('HeadrestSwivel')
  await click('[data-add-object]')
  await saved()
  await expectItem(3, { form: 'Swivel', style: 'HeadrestSwivel' })
  console.log('PASS switching to the swivel chair clears the incompatible dining-chair preset')
  await click('[role=tab]::-p-text(Wall)')
  await addDialog('headboard-panel', 'headboard')
  await choose('SlatHeadboard')
  await click('[data-add-object]')
  await saved()
  await expectItem(4, { wall: 0, style: 'SlatHeadboard' })
  console.log('PASS headboard panels save their construction as a wall-mounted object')

  for (const theme of ['light', 'dark']) {
    await page.evaluate((theme) => localStorage.setItem('designapp-theme', theme), theme)

    for (const [width, height] of [[1440, 900], [390, 844], [320, 568]]) {
      await page.setViewport({ width, height })
      await page.goto(url, { waitUntil: 'networkidle0' })
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), theme === 'dark')
      await addDialog('double-bed')
      await choose('WingbackBed')
      await page.$eval(preview, (figure) => figure.scrollIntoView({ block: 'start' }))
      await shot('bedroom-' + theme + '-' + width + '-preview')
      await page.$eval(style, (select) => select.scrollIntoView({ block: 'center' }))
      const fits = await page.$eval(dialog, (el) => {
        const rect = el.getBoundingClientRect()
        const control = el.querySelector('select[aria-label=Style]').getBoundingClientRect()
        const action = el.querySelector('[data-add-object]').getBoundingClientRect()

        return rect.left >= 0 && rect.right <= innerWidth
          && el.closest('[data-product-screen]').scrollWidth <= innerWidth && control.left >= rect.left && control.right <= rect.right && action.bottom <= innerHeight
      })

      assert.ok(fits, theme + ' bedroom dialog fits at ' + width + ' px')
      await shot('bedroom-' + theme + '-' + width + '-controls')
      await click(dialog + ' button::-p-text(Cancel)')
      await waitClosed()
    }
  }

  console.log('PASS bedroom previews and controls fit at 1440, 390, and 320 px in light and dark')
  assert.deepEqual(log.filter((entry) => !/NS_BINDING_ABORTED|status=2152398850|WebSocket failed|Failed to start the transport/.test(entry)), [])
  console.log('Browser console/network problems: none')
} catch (error) {
  console.error('FAIL  ' + error.message)
  console.error(log.filter((entry) => !entry.includes('NS_BINDING_ABORTED')))
  await shot('bedroom-preset-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
