// Designs with several rooms, in the browser: an account reads a photo into a 3D plan, photographs it (the plan's own
// design is made), adds a second room from a photo on the design's page and a third from a sample house, edits the
// details, removes a room, builds a room in 3D for the design, finds the design in My designs, deletes it, signs out;
// no My rooms anywhere; phone layouts. Usage: node e2e/designs-ui-pass.mjs [web url]
import path from 'node:path'
import { launch, sleep, until, WEB, ROOMS, signUp } from './ff.mjs'

const email = `dz-${Date.now()}@example.com`
const password = 'correct horse battery'
const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)

const { browser, page, log, shot } = await launch()
const hasText = (needle) => page.evaluate((n) => document.body.innerText.includes(n), needle)
const noDialog = () => until(page, () => !document.querySelector('[role=dialog]'), { label: 'dialog closed' })
// Waits for the element first: a dialog's buttons can appear a moment after the dialog does.
const clickText = async (selector, text) => {
  const find = `[...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.textContent.trim() === ${JSON.stringify(text)})`

  await until(page, new Function(`return !!${find}`), { timeout: 5000, label: `"${text}"` })
  await page.evaluate(new Function(`${find}.click()`))
}
const typeInto = async (selector, value) => {
  await page.click(selector)
  await page.keyboard.down('Control')
  await page.keyboard.press('a')
  await page.keyboard.up('Control')
  await page.keyboard.press('Backspace')
  await page.type(selector, value)
}
const builderOpen = () => until(page, () => /^\/build\/[0-9a-f-]{36}$/.test(location.pathname), { timeout: 30000, label: 'builder' })
const planNow = () => page.evaluate(async () => (await fetch(`/api/plans/${location.pathname.split('/').at(-1)}`)).json())
// Reads a sample photo into a plan from the home page's drop zone, and waits for the builder.
const photoToPlan = async (file) => {
  const [chooser] = await Promise.all([page.waitForFileChooser({ timeout: 5000 }), page.click('::-p-text(Choose photo)')])

  await chooser.accept([path.join(ROOMS, file)])
  await builderOpen()
  await page.waitForSelector('[data-plan-canvas]', { timeout: 15000 })
  await page.click('[role=tab]::-p-text(3D view)')
  await page.waitForSelector('[data-photo-reference] img', { timeout: 15000 })
}
// Makes a photo of the plan open in the builder (the fake AI), and returns its room's id from the photos page.
const generate = async () => {
  // The builder's code loads when it opens: its toolbar comes a moment after the address.
  await page.waitForSelector('::-p-text(Generate photo)', { timeout: 15000 })
  await page.click('::-p-text(Generate photo)')
  // The button is ready once every view's picture is drawn (the first time, after the furniture models load).
  await page.waitForSelector('[data-generate-confirm]:not([disabled])', { timeout: 30000 })
  await page.click('[data-generate-confirm]')
  await until(page, () => location.pathname.endsWith('/photos'), { timeout: 60000, label: 'photo page' })

  return new URL(page.url()).pathname.split('/').at(-2)
}
const designOf = (id) => page.evaluate(async (d) => (await (await fetch(`/api/designs/${d}`)).json()), id)


try {
  // 1. Sign up; the header has no My rooms.
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  step('Header has no My rooms', !(await hasText('My rooms')))
  await signUp(page, email, password)

  // 2. A photo from the home page is read into a plan, which opens in the builder beside the photo; its first photo
  //    makes the plan's own design.
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await photoToPlan('kitchen_with_table.png')
  const firstPlan = await planNow()
  const firstRoom = await generate()
  const design = (await page.evaluate(async (id) => (await fetch(`/api/plans/${id}`)).json(), firstPlan.id)).designId
  const made = design ? await designOf(design) : null

  step('A photo read into 3D and photographed goes into the plan\'s own design',
    firstPlan.fromRoomId != null && !!made && made.rooms.some((r) => r.roomId === firstRoom), `design ${design}, ${made?.rooms.length} rooms`)

  // 3. The design's page: one room, which can't be removed.
  await page.goto(`${WEB}/designs/${design}`, { waitUntil: 'networkidle0' })
  await until(page, () => document.body.innerText.includes('1 room'), { label: 'design page' })
  const onlyRemove = await page.evaluate(() => document.querySelector('[aria-label="Remove Room 1"]')?.disabled)

  step('Design page shows 1 room; its only room can\'t be removed', onlyRemove === true)
  await shot('designs-page-1')

  // 4. "Start from a photo" under Add room: the photo's plan puts its photos into the design.
  await page.click('[data-upload-room]')
  await until(page, () => location.pathname === '/' && document.body.innerText.includes('will be added to'), { label: 'add-room banner' })
  step('Home shows which design the photo goes into', await hasText(`The photo will be added to ${made.name}.`))
  await photoToPlan('bedroom.png')
  const secondPlan = await planNow()
  const secondRoom = await generate()
  const withTwo = await designOf(design)

  step('A photo started from the design\'s page is photographed into it', secondPlan.designId === design && withTwo.rooms.some((r) => r.roomId === secondRoom),
    `${withTwo.rooms.length} rooms`)

  // 5. A sample room, tried from the library for the design, goes into it too.
  await page.goto(`${WEB}/library?design=${design}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('main a[data-house]')
  await page.click('main a[data-house]')
  await page.waitForSelector('main button[data-room]')
  await page.click('main button[data-room]')

  if (await page.waitForSelector('[role=dialog] button[data-layout]', { timeout: 2000 }).catch(() => null)) {
    await sleep(400)
    await page.click('[role=dialog] button[data-layout]')
  }

  await builderOpen()
  const thirdPlan = await planNow()
  const thirdRoom = await generate()
  const withThree = await designOf(design)

  step('A sample room tried for the design is photographed into it', thirdPlan.designId === design && withThree.rooms.length === 3, `${withThree.rooms.length} rooms`)

  // 6. Edit the details.
  await page.goto(`${WEB}/designs/${design}`, { waitUntil: 'networkidle0' })
  await until(page, () => document.body.innerText.includes('3 rooms'), { label: '3 rooms' })
  await page.click('::-p-text(Edit details)')
  await page.waitForSelector('[role=dialog] input')
  await typeInto('[role=dialog] input', 'Flat, final')
  await typeInto('[role=dialog] textarea', 'Greens and oak')
  await page.click('[role=dialog] button[type=submit]')
  await noDialog()
  await until(page, () => document.body.innerText.includes('Flat, final') && document.body.innerText.includes('Greens and oak'), { label: 'details saved' })
  const saved = await designOf(design)

  step('Edit details saves the name and description exactly', saved.name === 'Flat, final' && saved.description === 'Greens and oak', `${saved.name} / ${saved.description}`)

  // 7. Remove the third room: it's gone, the rest stays.
  await page.click('[aria-label="Remove Room 3"]')
  await page.waitForSelector('[role=dialog]')
  await clickText('[role=dialog] button', 'Remove room')
  await noDialog()
  await until(page, () => document.body.innerText.includes('2 rooms'), { label: '2 rooms' })
  const gone = await page.evaluate(async (id) => (await fetch(`/api/rooms/${id}`)).status, thirdRoom)

  step('Removing a room deletes it; the design keeps the others', gone === 404, `room answers ${gone}`)
  await shot('designs-page-2')

  // 9b. Add room at the top of the design's page builds a room in 3D for it: Build a room has the design chosen (its
  //     steps no longer repeat it in a banner), and the room made from its first photo is in the design.
  await page.goto(`${WEB}/designs/${design}`, { waitUntil: 'networkidle0' })
  await page.click('[data-add-room]')
  await until(page, `location.pathname === '/build' && document.querySelector('[data-design-select]')?.value === '${design}'`, { label: 'design chosen' })
  const buildBanner = await page.$eval('[data-design-select]', (e) => e.selectedOptions[0].textContent.startsWith('Flat, final'))

  await page.click('[data-build-choice=design]')
  await page.waitForSelector('form[data-build-step=design]')
  await page.click('form[aria-label="New room"] button[type=submit]')
  await page.waitForSelector('form[data-build-step=walls]')
  const stepsBanner = !(await hasText('will be added to'))

  await page.click('form[aria-label="New room"] button[type=submit]')
  await page.waitForSelector('form[data-build-step=floor]')
  await page.click('form[aria-label="New room"] button[type=submit]')
  await until(page, () => /^\/build\/[0-9a-f-]{36}$/.test(location.pathname), { timeout: 20000, label: 'builder' })
  const builtPlan = await page.evaluate(async () => (await fetch(`/api/plans/${location.pathname.split('/').at(-1)}`)).json())

  await page.waitForSelector('::-p-text(Generate photo)', { timeout: 15000 })
  await page.click('::-p-text(Generate photo)')
  // The button is ready once every view's picture is drawn (the first time, after the furniture models load).
  await page.waitForSelector('[data-generate-confirm]:not([disabled])', { timeout: 30000 })
  await page.click('[data-generate-confirm]')
  await until(page, () => location.pathname.endsWith('/photos'), { timeout: 60000, label: 'photo page' })
  const builtRoom = new URL(page.url()).pathname.split('/').at(-2)
  const withBuilt = await page.evaluate(async (id) => (await (await fetch(`/api/designs/${id}`)).json()), design)

  step('Add room at the top builds a room for the design: Build a room has it chosen, and its photo’s room is in the design',
    buildBanner && stepsBanner && builtPlan.designId === design && withBuilt.rooms.some((r) => r.roomId === builtRoom) && withBuilt.rooms.length === 3,
    `banner ${buildBanner}/${stepsBanner}, plan design ${builtPlan.designId === design}, ${withBuilt.rooms.length} rooms`)
  await page.goto(`${WEB}/designs/${design}`, { waitUntil: 'networkidle0' })
  await until(page, () => document.body.innerText.includes('3 rooms'), { label: '3 rooms again' })
  await shot('designs-add-room')

  // 9c. Edit in 3D on that room asks what new photos do; Replace opens the builder saying so, and the photo made there
  //     is a new room in the old one's place (the old one is gone from the design).
  // The built room is the design's last.
  await page.click('main ul > li:last-child [data-room-photos] [data-room-view="3d"]')
  await page.waitForSelector('main ul > li:last-child [data-edit-in-3d]')
  await page.click('main ul > li:last-child [data-edit-in-3d]')
  await page.waitForSelector('[data-edit-plan-dialog]')
  const openWaits = await page.$eval('[data-open-builder]', (b) => b.disabled)

  // Closed after picking Replace, the dialog opens again with nothing picked.
  await page.click('[data-new-photos=replace]')
  await page.keyboard.press('Escape')
  await until(page, () => !document.querySelector('[data-edit-plan-dialog]'), { label: 'dialog closed' })
  await page.click('main ul > li:last-child [data-edit-in-3d]')
  await page.waitForSelector('[data-edit-plan-dialog]')
  const freshChoice = await page.$$eval('[data-new-photos][aria-checked=true]', (picked) => picked.length === 0)

  await page.click('[data-new-photos=replace]')
  await page.click('[data-open-builder]')
  await page.waitForSelector('[data-replace-banner]')
  await page.waitForSelector('[data-plan-canvas]')
  await page.waitForSelector('::-p-text(Generate photo)', { timeout: 15000 })
  await page.click('::-p-text(Generate photo)')
  // The button is ready once every view's picture is drawn (the first time, after the furniture models load).
  await page.waitForSelector('[data-generate-confirm]:not([disabled])', { timeout: 30000 })
  await page.click('[data-generate-confirm]')
  await until(page, () => location.pathname.endsWith('/photos'), { timeout: 60000, label: 'photo page after replacing' })
  const replacedBy = new URL(page.url()).pathname.split('/').at(-2)
  const afterReplace = await page.evaluate(async (id) => (await (await fetch(`/api/designs/${id}`)).json()).rooms.map((r) => r.roomId), design)

  step('Edit in 3D with Replace makes the next photo a new room in the old one’s place',
    openWaits && freshChoice && replacedBy !== builtRoom && afterReplace.length === 3 && afterReplace[withBuilt.rooms.findIndex((r) => r.roomId === builtRoom)] === replacedBy
      && !afterReplace.includes(builtRoom), `${afterReplace.length} rooms, fresh choice ${freshChoice}`)

  // 10. My designs: the card; phone layouts.
  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  await until(page, () => document.body.innerText.includes('Flat, final'), { label: 'card' })
  step('My designs shows the card with description and room count', (await hasText('Greens and oak')) && (await hasText('3 rooms')))
  await shot('designs-list')
  await page.setViewport({ width: 390, height: 844 })

  for (const p of ['/designs', `/designs/${design}`]) {
    await page.goto(`${WEB}${p}`, { waitUntil: 'networkidle0' })
    await sleep(300)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

    step(`Phone width: ${p.replace(design, '$id')} has no sideways scroll`, overflow <= 0, `overflow ${overflow}px`)
  }

  await shot('designs-phone')
  await page.setViewport({ width: 1280, height: 860 })

  // 11. Delete the design: its rooms go too.
  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  await page.click('[aria-label="More for Flat, final"]')
  await page.click('::-p-text(Delete)')
  await page.waitForSelector('[role=dialog]')
  await clickText('[role=dialog] button', 'Delete design')
  await noDialog()
  await until(page, () => document.body.innerText.includes('No designs yet'), { label: 'deleted' })
  const roomsGone = await page.evaluate(async (ids) => Promise.all(ids.map(async (id) => (await fetch(`/api/rooms/${id}`)).status)), [firstRoom, secondRoom])

  step('Deleting the design deletes its rooms', roomsGone.every((s) => s === 404), roomsGone.join(', '))

  // 11b. The designs come 9 to a page, the page is in the address, and rooms being built aren't listed.
  await page.evaluate(async () => {
    for (let i = 1; i <= 12; i++) {
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 480
      const form = new FormData()
      form.append('photo', await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')), 'room.png')
      const room = await (await fetch('/api/rooms', { method: 'POST', body: form })).json()
      await fetch('/api/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomId: room.id, name: `Paged ${i}` }) })
    }
  })
  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-designs-pager]')
  const cards = () => page.$$eval('[aria-label^="More for "]', (b) => b.length)
  const first = await cards()
  // Newest created first, so changing an older design doesn't move it up.
  const newest = await page.$$eval('[aria-label^="More for "]', (b) => b.slice(0, 2).map((x) => x.getAttribute('aria-label').slice(9)))
  await page.evaluate(async () => {
    const older = (await (await fetch('/api/designs')).json()).find((d) => d.name === 'Paged 1')

    await fetch(`/api/designs/${older.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: older.name, description: 'edited' }) })
  })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-designs-pager]')
  const afterEdit = await page.$$eval('[aria-label^="More for "]', (b) => b.slice(0, 2).map((x) => x.getAttribute('aria-label').slice(9)))

  await page.click('::-p-text(Next)')
  await until(page, () => location.search === '?page=2', { label: 'page 2' })
  await sleep(500)
  const second = await cards()
  const buildingGone = !(await hasText('Rooms you’re building')) && !(await hasText("Rooms you're building"))

  step('My designs shows 9 to a page, with the page in the address and no rooms being built', first === 9 && second === 3 && buildingGone && newest.join() === 'Paged 12,Paged 11' && afterEdit.join() === newest.join(),
    `first ${first}, second ${second}, building hidden ${buildingGone}, newest ${newest}, after edit ${afterEdit}`)

  // 12. Sign out.
  await page.click('[aria-label=Account]')
  await page.click('::-p-text(Sign out)')
  await until(page, () => location.pathname === '/', { label: 'home' })
  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  step('Signed out, My designs asks to sign in', await hasText('Sign in to see your designs'))
} catch (error) {
  step('Unexpected stop', false, String(error.message ?? error).split('\n')[0])
  await shot('designs-stopped').catch(() => {})
} finally {
  console.log(results.join('\n'))
  console.log('Browser console/network problems:', log.filter((l) => !/NS_BINDING_ABORTED|http 40[014]\] .*\/api\/(account|designs|rooms|plans)|WebSocket failed|Failed to start the transport/.test(l)).join('\n') || 'none')
  await browser.close()
}
