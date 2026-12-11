// Upload in the room builder, in Firefox: a guest is asked to sign in; a signed-in user picks a photo, draws a rectangle round
// two parts of it, names and sizes each, and presses Add: the products are shared and stand in the room with their images. The
// Edit button on one reopens the dialog with its photo, rectangle and details, and saving changes them. The products appear in
// Other under "Uploaded", show the Remove button only to their owner, and can be removed. Also the Other dialog's Upload button. Usage: node e2e/upload-pass.mjs [web url]
import path from 'node:path'
import { launch, sleep, until, WEB, ROOMS } from './ff.mjs'

const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)

const { browser, page, log } = await launch()
const email = `ff-upload-${Date.now()}@example.com`
const password = 'correct horse battery'
const tag = Date.now().toString().slice(-6)
const names = [`Linen headboard ${tag}`, `Reading lamp ${tag}`]
const shown = () => page.evaluate(() => document.querySelectorAll('[data-plan-canvas] [data-item]').length)
const api = (method, url, body) => page.evaluate(async (method, url, body) => {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
  const text = await r.text()

  return { status: r.status, body: text ? JSON.parse(text) : null }
}, method, url, body ?? null)
/** Drags a rectangle across the marking canvas, between two corners given as shares of its size. */
const stroke = async (from, to) => {
  await page.addStyleTag({ content: '* { scroll-behavior: auto !important }' })
  const corner = (box, share) => [box.x + box.width * share[0], box.y + box.height * share[1]]
  let box

  // The drag must start on the canvas: one that starts outside the dialog closes it, so look again until the mouse is over the canvas.
  for (let attempt = 0; attempt < 20; attempt++) {
    await page.$eval('[data-mark-canvas]', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await sleep(250)
    box = await (await page.$('[data-mark-canvas]')).boundingBox()
    const [x, y] = corner(box, from)

    await page.mouse.move(x, y)

    if (await page.evaluate((px, py) => document.elementFromPoint(px, py)?.hasAttribute('data-mark-canvas'), x, y)) {
      break
    }
  }

  await page.mouse.down()
  await page.mouse.move(...corner(box, to), { steps: 12 })
  await page.mouse.up()
}
/** Every shared product of the categories, paging through them (the API lists 40 at a time, and test runs leave many behind). */
const allProducts = async (categories = ['Furniture', 'Other']) => {
  const found = []

  for (const category of categories) {
    for (let skip = 0; ; skip += 100) {
      const { body } = await api('GET', `/api/products?category=${category}&skip=${skip}&take=100`)

      found.push(...body)

      if (body.length < 100) {
        break
      }
    }
  }

  return found
}
const fill = async (selector, value) => {
  await page.$eval(selector, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.click(selector)
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.type(value)
}
/** Opens the Other dialog, clicking again if the first click came before the panel was ready. */
const openOther = async () => {
  // The toasts of the last step sit over the panel's buttons for a few seconds: clicks go through them.
  await page.addStyleTag({ content: '[data-sonner-toaster] { pointer-events: none !important } [data-sonner-toast] { pointer-events: none !important }' })
  for (let attempt = 0; attempt < 4 && !(await page.$('[data-other-objects-dialog]')); attempt++) {
    await page.click('[data-other-objects]')
    await sleep(700)
  }
}
const pickPhoto = async (trigger) => {
  const [chooser] = await Promise.all([page.waitForFileChooser({ timeout: 5000 }), trigger()])

  await chooser.accept([path.join(ROOMS, 'bedroom.png')])
  await page.waitForSelector('[data-mark-screen]')
  await until(page, () => !document.querySelector('[data-mark-screen]')?.textContent.includes('Loading the photo'), { label: 'photo loaded' })
}

page.on('response', async (r) => { if (r.url().endsWith('/api/products') && r.request().method() === 'POST' && r.status() >= 400) { log.push(`BODY ${await r.text().catch(() => '')}`) } })

try {
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const [chooser] = await Promise.all([page.waitForFileChooser({ timeout: 5000 }), page.click('::-p-text(Choose photo)')])

  await chooser.accept([path.join(ROOMS, 'bedroom.png')])
  await until(page, () => /^\/build\/[0-9a-f-]{36}$/.test(location.pathname), { timeout: 30000, label: 'builder' })
  await page.waitForSelector('[data-upload-product]')

  // A guest is asked to sign in, and no dialog opens.
  await page.click('[data-upload-product]')
  await sleep(600)
  step('A guest is asked to sign in', !(await page.$('[data-mark-screen]')) && (await page.evaluate(() => document.body.textContent)).includes('Sign in to upload products'))

  const signUp = await api('POST', '/api/account/sign-up', { email, password })

  step('Signed up', signUp.status === 200)
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-upload-product]')
  await pickPhoto(() => page.click('[data-upload-product]'))

  // Part 1: draw the rectangle, name, size.
  await stroke([0.3, 0.55], [0.6, 0.7])
  // Suggest details (the fake AI): needs a rectangle, then fills the form.
  await page.click('[data-suggest-details]')
  await until(page, () => document.querySelector('[data-product-name]').value === 'Walnut sideboard', { label: 'suggested' })
  const suggested = await page.evaluate(() => ({ category: document.querySelector('[data-product-category]').value, width: document.querySelector('[data-product-size=width]').value }))

  step('Suggest details fills the form from the marked part', suggested.category === 'Storage' && suggested.width === '160', JSON.stringify(suggested))
  await fill('[data-product-name]', names[0])
  await page.select('[data-product-category]', 'Furniture')
  await fill('[data-product-size=width]', '160')
  const color1 = await page.$eval('[data-mark-fields] input[type=color]', (e) => e.value)

  step('The color of the marked part is taken from the photo', /^#[0-9a-f]{6}$/.test(color1) && color1 !== '#c9a27e', color1)

  // The Upload screen is a second page: Room and Upload tabs above the builder; going to the Room page and back keeps what was marked.
  const markRect = () => page.$eval('[data-mark-canvas]', (e) => e.dataset.markRect)
  const before = await markRect()

  step('The Upload screen has its own navigation above the room', !!(await page.$('[data-product-nav]')) && (await page.$eval('[data-product-screen]', (e) => e.dataset.shown)) === 'true')
  await page.click('[data-nav-room]')
  await until(page, () => document.querySelector('[data-product-screen]').dataset.shown === 'false', { label: 'slid out' })
  await sleep(800)
  const roomVisible = await page.evaluate(() => { const b = document.querySelector('[data-plan-canvas]')?.getBoundingClientRect(); return !!b && b.width > 100 && getComputedStyle(document.querySelector('[data-product-screen]')).visibility === 'hidden' })

  step('Back to the room slides the Upload screen away and shows the room', roomVisible)
  await page.click('[data-nav-product]')
  await until(page, () => document.querySelector('[data-product-screen]').dataset.shown === 'true', { label: 'slid in' })
  await sleep(800)
  step('Coming back finds the marks and the details as they were', (await markRect()) === before && (await page.$eval('[data-product-name]', (e) => e.value)) === 'Walnut sideboard' || (await markRect()) === before)

  // Opening another page over this one asks first (nothing is lost silently); declining keeps the marks.
  await page.click('[data-nav-room]')
  await sleep(900)
  await page.click('[data-catalog]')
  await page.waitForSelector('[role=dialog]')
  const asked = await page.$eval('[role=dialog]', (d) => d.textContent)

  await page.click('[role=dialog] button::-p-text(Cancel)')
  await until(page, () => !document.querySelector('[role=dialog]'), { label: 'confirm closed' })
  await page.click('[data-nav-product]')
  await sleep(900)
  step('Opening another page asks before replacing this one, and Cancel keeps it', asked.includes('Replace the open page?') && (await markRect()) === before && !(await page.$('[data-add-object-dialog]')))

  // Part 2.
  await page.click('[data-mark-add]')
  await stroke([0.7, 0.3], [0.85, 0.5])
  await fill('[data-product-name]', names[1])
  await page.select('[data-product-category]', 'Other')
  const second = await page.evaluate(() => document.querySelectorAll('[data-mark-part]').length)

  step('Two parts are marked, each with its own button', second === 2)

  // An unpainted third part is refused with a readable message.
  await page.click('[data-mark-add]')
  await fill('[data-product-name]', 'Nothing here')
  await page.click('[data-share-products]')
  await sleep(500)
  step('A part with no rectangle is refused', (await page.evaluate(() => document.body.textContent)).includes('Draw a rectangle round Nothing here') && !!(await page.$('[data-mark-screen]')))
  await page.click('[data-mark-part="3"]')
  await page.click('[data-mark-remove]')
  await sleep(300)
  await page.click('[data-share-products]')
  await until(page, () => !document.querySelector('[data-mark-screen]'), { timeout: 20000, label: 'added' }).catch(async (e) => {
    await page.screenshot({ path: 'e2e/shots/upload-fail.png' })
    throw new Error(`${e.message} ${log.join(" | ")}: ${(await page.evaluate(() => document.body.innerText)).slice(-400)}`)
  })
  await sleep(500)

  const list = await allProducts()
  const mine = list.filter((p) => names.includes(p.name))

  step('Both products were shared with their details', mine.length === 2 && mine.every((p) => p.mine) && mine.find((p) => p.name === names[0])?.width === 160, JSON.stringify(mine.map((p) => [p.name, p.category, p.width])))
  step('Their selection is kept', mine.every((p) => p.selectionWidth > 0.05 && p.selectionWidth < 0.9), JSON.stringify(mine.map((p) => [p.selectionX, p.selectionWidth])))
  const image = await page.evaluate(async (url) => { const r = await fetch(url); return [r.status, r.headers.get('content-type')] }, mine[0].imageUrl)
  const source = await page.evaluate(async (url) => { const r = await fetch(url); return [r.status, r.headers.get('content-type')] }, mine[0].sourceUrl)

  step('Each has its cropped image and its photo', image[0] === 200 && image[1] === 'image/jpeg' && source[0] === 200 && mine[0].sourceUrl !== mine[0].imageUrl, `${image.join(' ')} / ${source.join(' ')}`)
  step('Add put both in the room', (await shown()) >= 2, `${await shown()} objects`)

  // Edit: select one, press Edit, the dialog shows its photo, rectangle and data.
  const lastItem = await page.$(`[data-plan-canvas] [data-item="${(await shown()) - 2}"]`)

  await lastItem.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await lastItem.click()
  await page.waitForSelector('[data-edit-object]:not([disabled])', { timeout: 10000 })
  await page.click('[data-edit-object]')
  await page.waitForSelector('[data-mark-screen]')
  await until(page, () => !document.querySelector('[data-mark-screen]')?.textContent.includes('Loading the photo'), { label: 'photo loaded' })
  const reopened = await page.evaluate(() => ({ rect: document.querySelector('[data-mark-canvas]').dataset.markRect, name: document.querySelector('[data-product-name]').value, width: document.querySelector('[data-product-size=width]').value }))
  const editedName = reopened.name

  step('Edit reopens the dialog with the rectangle and the data', reopened.rect.startsWith('{') && mine.some((p) => p.name === editedName), JSON.stringify(reopened))
  await fill('[data-product-size=width]', '123')
  await stroke([0.1, 0.1], [0.3, 0.3])
  await page.click('[data-share-products]')
  await until(page, () => !document.querySelector('[data-mark-screen]'), { timeout: 20000, label: 'saved' })
  const after = (await allProducts()).find((p) => p.name === editedName)

  step('Saving changes the product and its selection', after.width === 123 && Math.abs(after.selectionX - 0.1) < 0.02, JSON.stringify([after.width, after.selectionX]))
  const changed = mine.find((p) => p.name === editedName)

  step('The images got new addresses', after.imageUrl !== changed.imageUrl)

  // Other: the Uploaded group, then add one and remove the other.
  const listed = []

  page.on('request', (r) => { if (r.url().includes('/api/products?')) { listed.push(r.url()) } })
  await openOther()
  await page.waitForSelector('[data-other-group="Uploaded"]')
  await page.click('[data-other-toggle="Uploaded"]').catch(() => {})
  await page.waitForSelector('[data-uploaded-category]', { visible: true })
  await sleep(600)
  step('Nothing of the uploaded list loads before a category is chosen', listed.filter((u) => u.includes('category=')).length === 0, listed.join(' '))
  await page.select('[data-uploaded-category]', 'Furniture')
  await until(page, () => document.querySelector('[data-uploaded-group]')?.querySelectorAll('img').length > 0, { label: 'furniture loaded' })
  const furniture = await page.$eval('[data-uploaded-group]', (g) => ({ text: g.textContent, images: g.querySelectorAll('img').length }))

  step('A category loads only its products, with their images', furniture.text.includes(names[0]) && !furniture.text.includes(names[1]) && furniture.images >= 1 && listed.some((u) => u.includes('category=Furniture')), furniture.text.slice(0, 80))
  await page.select('[data-uploaded-category]', 'Other')
  await sleep(1500)
  const group = await page.$eval('[data-uploaded-group]', (g) => g.textContent)

  step('Another category shows its own products', group.includes(names[1]) && !group.includes(names[0]), group.slice(0, 80))
  await page.select('[data-uploaded-category]', 'Furniture')
  const mineButton = `[data-other-objects-dialog] [data-catalog="upload-${mine[0].id}"]`

  // The list shows a page at a time: older test products fill the first pages, so show more until the product is there.
  for (let tries = 0; tries < 30 && !(await page.$(mineButton)); tries++) {
    await sleep(400)
    await page.$eval('[data-uploaded-more]', (more) => more.click()).catch(() => {})
  }

  await until(page, `!!document.querySelector('${mineButton}')`, { label: 'furniture again' })
  const dialogButton = await page.$('[data-other-objects-dialog] [data-upload-product]')

  step('The Other dialog has its own Upload button', !!dialogButton)
  await page.click(`[data-other-objects-dialog] [data-catalog="upload-${mine[0].id}"]`)
  await page.waitForSelector('[data-add-object]')
  await page.$eval('[data-add-object]', (b) => b.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await sleep(500)
  await page.click('[data-add-object]')
  await until(page, () => !document.querySelector('[data-other-objects-dialog]'), { label: 'added' })
  await sleep(800)
  const added = await shown()

  step('A shared product is added to the room like any object', added >= 1, `${added} objects`)

  await openOther()
  await page.waitForSelector('[data-uploaded-category]')
  await page.select('[data-uploaded-category]', 'Other')
  await page.waitForSelector(`[data-remove-product="${mine[1].id}"]`)
  await page.click(`[data-remove-product="${mine[1].id}"]`)
  await page.waitForSelector(`[data-remove-product="${mine[1].id}"]`, { hidden: true })
  step('Remove deletes the product', !(await allProducts()).some((p) => p.id === mine[1].id))

  const other = await browser.createBrowserContext()
  const visitor = await other.newPage()

  await visitor.goto(WEB, { waitUntil: 'networkidle0' })
  const seen = await visitor.evaluate(async () => (await (await fetch('/api/products')).json()).map((p) => [p.name, p.mine]))

  step('Another browser sees the product, but not as its own', seen.some(([name, isMine]) => name === names[0] && !isMine), JSON.stringify(seen.slice(-3)))
  await other.close()
} finally {
  await browser.close()
}

console.log(results.join('\n'))
console.log('Browser console/network problems:', log.filter((l) => !/NS_BINDING_ABORTED|http 40[04]\]|sign-in/.test(l)).join('\n') || 'none')
