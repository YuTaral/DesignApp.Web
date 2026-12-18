// The Builder's floors: guests can't have them; a design gets floors, rooms (new and built) are added, arranged, turned,
// taken off and deleted, and the design's page shows them by floor.
import { launch, until, WEB, signUp } from './ff.mjs'

const { browser, page, log, shot } = await launch()
const results = []
const step = (name, ok, detail = '') => {
  results.push(ok)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`)
}
const api = (method, path, body) => page.evaluate(async (method, path, body) => {
  const response = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const text = await response.text()

  return { status: response.status, body: text ? JSON.parse(text) : null }
}, method, path, body)
const floors = async () => (await api('GET', '/api/floors')).body
const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true })
  await page.click(selector)
}
const room = async (name, width, length, designId) => (await api('POST', '/api/plans', {
  designId,
  name, roomType: 'LivingRoom', width, length, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true,
})).body
// A free photo of a room (the 3D render, no AI): only rooms with one show in a design and on its floors.
const photograph = (planId) => page.evaluate(async (planId) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 768 })

  canvas.getContext('2d').fillRect(0, 0, 1024, 768)
  const form = new FormData()

  form.append('guide', await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')), 'guide.png')
  form.append('style', 'AsBuilt')
  form.append('look', 'Render')

  return (await fetch(`/api/plans/${planId}/generate`, { method: 'POST', body: form })).status
}, planId)
const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })

  // 1. The Builder first asks: a room or a floor.
  await page.goto(`${WEB}/build`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-build-kind]')
  const kinds = await page.$$eval('[data-build-kind]', (els) => els.map((el) => el.dataset.buildKind).join())
  const nav = await page.$eval('header', (el) => el.innerText)

  await shot('builder-kind')
  step('The Builder offers a room or a floor, and the menu says Builder', kinds === 'room,floor' && nav.includes('Builder'), kinds)

  // 2. A guest is asked to sign in, and the API refuses them.
  await click('[data-build-kind=floor]')
  await page.waitForSelector('[data-floor-sign-in]')
  step('A guest is asked to sign in for floors', (await api('GET', '/api/floors')).status === 401)
  await signUp(page, `floor-${Date.now()}@example.com`, 'Floor-pass-1!')

  // With no design yet, one is made; then a floor in it.
  await click('[data-floor-new-design]')
  await page.waitForSelector('[data-new-design-dialog] input')
  await page.type('[data-new-design-dialog] input', 'Sea view flat')
  await click('[data-new-design-save]')
  await click('[data-new-floor]')
  await page.waitForSelector('[data-new-floor-dialog]')
  await click('[data-floor-home=empty]')
  await click('[data-new-floor-create]')
  await page.waitForSelector('[data-floor-canvas]')
  const made = await floors()

  step('A floor is created and shown empty', made.length === 1 && made[0].name === 'Ground floor' && !!await page.$('[data-floor-empty]'))

  // 3. Add room goes through the normal flow of a new room, which lands on the floor.
  await click('[data-add-floor-room]')
  await page.waitForSelector('[data-for-floor]')
  await page.waitForSelector('form[data-build-step=design]')
  for (const next of ['form[data-build-step=walls]', 'form[data-build-step=floor]', '[data-plan-canvas]']) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    await click('form[aria-label="New room"] button[type=submit]')
    await page.waitForSelector(next, { timeout: 60000 })
  }
  const first = (await floors())[0].rooms

  step('A room made from the floor is on it', first.length === 1 && page.url().includes(first[0].planId), `${first.length} rooms`)

  // 4. The builder's back link returns to the floor.
  // Leaving without a photo asks first; staying keeps the room.
  await click('[data-builder-back]')
  await page.waitForSelector('::-p-text(Leave without a photo?)')
  await click('[role=alertdialog] button::-p-text(Cancel), [role=dialog] button::-p-text(Cancel)')
  await page.waitForSelector('[role=dialog], [role=alertdialog]', { hidden: true })
  step('Leaving a room without a photo asks first, and staying keeps it', page.url().includes(first[0].planId))
  await photograph(first[0].planId)
  await click('[data-builder-back]')
  await page.waitForSelector(`[data-floor-room="${first[0].planId}"]`)
  step('The room links back to its floor, on the design', page.url().includes(`floor=`) && page.url().includes('/designs/'))

  const dropped = await room('Dropped', 3, 3, (await floors())[0].designId)

  await page.goto(`${WEB}/build/${dropped.id}`, { waitUntil: 'networkidle0' })
  await click('[data-builder-back]')
  await page.waitForSelector('::-p-text(Leave without a photo?)')
  await click('button::-p-text(Discard room)')
  await until(page, () => !location.pathname.startsWith('/build/'), { label: 'left the builder' })
  step('Discarding a room without a photo deletes it', (await api('GET', `/api/plans/${dropped.id}`)).status === 404)
  await page.goto(`${WEB}/build?kind=floor&design=${(await floors())[0].designId}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-floor-canvas]')
  // 5. A room built earlier is added beside the first, one wall apart.
  const built = await room('Study', 3, 4, (await floors())[0].designId)

  await photograph(built.id)
  await page.reload({ waitUntil: 'networkidle0' })

  await click('[data-add-built-room]')
  await click(`[data-built-room="${built.id}"]`)
  await click('[data-picker-add]:enabled')
  await page.waitForSelector('[role=dialog]', { hidden: true })
  await page.waitForSelector(`[data-floor-room="${built.id}"]`)
  const two = (await floors())[0].rooms
  const a = two.find((r) => r.planId === first[0].planId)
  const b = two.find((r) => r.planId === built.id)

  const firstWidth = (await api('GET', `/api/plans/${first[0].planId}`)).body.width * 100

  step('A built room is added beside the first', b.x === Math.round(a.x + firstWidth + 14) && b.y === a.y, `${a.x},${a.y} then ${b.x},${b.y}`)
  await shot('floor-two')

  // 6. Dragging moves a room and it is saved.
  const box = await (await page.$(`[data-floor-room="${built.id}"]`)).boundingBox()

  await page.mouse.move(box.x + box.width / 2, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + 220, { steps: 8 })
  await page.mouse.up()
  await new Promise((resolve) => setTimeout(resolve, 800))
  const dragged = (await floors())[0].rooms.find((r) => r.planId === built.id)

  step('Dragging a room moves and saves it', dragged.y > b.y + 50, `y ${b.y} to ${dragged.y}`)

  // 7. Arrow keys and Turn; overlapping rooms are marked.
  // The dragged room stays chosen.
  await click('[data-turn-room]')
  await page.$eval('[data-floor-canvas]', (el) => el.focus())
  await page.keyboard.press('ArrowRight')
  await new Promise((resolve) => setTimeout(resolve, 800))
  const turned = (await floors())[0].rooms.find((r) => r.planId === built.id)

  step('The chosen room turns and moves with the arrow keys', turned.turn === 90 && turned.x === dragged.x + 10, `turn ${turned.turn}, x ${turned.x}`)
  const current = (await floors())[0]

  await api('PUT', `/api/floors/${current.id}`, { name: current.name, rooms: current.rooms.map((r) => ({ ...r, x: 0, y: 0 })) })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-overlaps]')
  step('Overlapping rooms are outlined', (await page.$$('[data-overlaps]')).length === 2)

  // 8. Names, a second floor, the limits the API keeps.
  await click('[data-rename-floor]')
  await page.waitForSelector('[data-floor-name]')
  await page.keyboard.type('Downstairs')
  await page.keyboard.press('Enter')
  await new Promise((resolve) => setTimeout(resolve, 800))
  step('A floor is renamed', (await floors())[0].name === 'Downstairs')
  await click('[data-new-floor]')
  await page.waitForSelector('[data-new-floor-dialog]')
  await click('[data-floor-home=empty]')
  await click('[data-new-floor-create]')
  await until(page, () => document.querySelector('[data-pill-tab][aria-selected=true]')?.textContent === 'Floor 2', { label: 'second floor' })
  const [down, up] = await floors()
  const twice = await api('POST', `/api/floors/${up.id}/rooms`, { planId: built.id })
  const badTurn = await api('PUT', `/api/floors/${down.id}`, { name: 'x', rooms: [{ planId: built.id, x: 0, y: 0, turn: 45 }] })
  const blank = await api('POST', '/api/floors', { designId: down.designId, name: '   ' })
  const stranger = await api('POST', `/api/floors/${up.id}/rooms`, { planId: '00000000-0000-0000-0000-000000000001' })
  const other = (await api('POST', '/api/designs', { name: 'Other house' })).body
  const theirs = (await api('POST', '/api/plans', {
    name: 'Theirs', roomType: 'LivingRoom', width: 3, length: 3, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: false,
  })).body
  const otherFloor = (await api('POST', '/api/floors', { designId: other.id, name: 'There' })).body

  await api('POST', `/api/floors/${otherFloor.id}/rooms`, { planId: theirs.id })

  const foreign = await api('POST', `/api/floors/${up.id}/rooms`, { planId: theirs.id })

  step("Another design's room can't go on a floor", foreign.status === 400, `${foreign.status}`)

  step('A room stays on one floor, and bad input is refused', [twice, badTurn, blank, stranger].every((r) => r.status === 400),
    [twice, badTurn, blank, stranger].map((r) => r.status).join())
  await click(`[data-pill-tab="${down.id}"]`)
  await page.waitForSelector('[data-floor-room]')

  // 9. Phone, dark: nothing wider than the screen.
  await page.setViewport({ width: 375, height: 812 })
  await page.evaluate(() => document.documentElement.classList.add('dark'))
  await new Promise((resolve) => setTimeout(resolve, 800))
  step('On a phone the floor fits', await wide() <= 0, `${await wide()} px over`)
  await shot('floor-phone-dark')
  await page.setViewport({ width: 1440, height: 900 })

  await photograph(built.id)
  const sets = (await api('GET', `/api/designs/${down.designId}`)).body.rooms.filter((r) => r.planId === built.id).length

  step('Only the latest set of photos is kept', sets === 1, `${sets}`)

  // 10. The design's page shows its floors and their rooms.
  const designId = down.designId

  await page.goto(`${WEB}/designs/${designId}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-floor] [data-floor-room]')
  const tabs = await page.$$eval('[data-pill-tab]', (els) => els.map((el) => el.textContent).join())
  const cardsBefore = await page.$$eval('[data-design-room]', (els) => els.length)
  await click('[data-floor-list-room]')
  const cards = await page.$$eval('[data-design-room]', (els) => els.length)

  await shot('design-floors')
  step("The design's page groups rooms by floor", tabs === 'Downstairs,Floor 2' && cardsBefore === 0 && cards === 1, `${tabs}; ${cardsBefore} rooms before choosing, ${cards} after`)

  await page.setViewport({ width: 375, height: 812 })
  await new Promise((resolve) => setTimeout(resolve, 800))
  step("On a phone the design's floors fit", await wide() <= 0, `${await wide()} px over`)
  await shot('design-floors-phone')
  await page.setViewport({ width: 1440, height: 900 })

  // 11. Take a room off (it stays the design's), delete a room and the floor: the rooms stay.
  await page.goto(`${WEB}/build?kind=floor&design=${designId}&floor=${down.id}`, { waitUntil: 'networkidle0' })
  await click(`[data-floor-list-room="${built.id}"]`)
  await click('[data-take-off-floor]')
  await new Promise((resolve) => setTimeout(resolve, 800))
  const left = (await floors())[0].rooms

  await page.goto(`${WEB}/designs/${designId}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector(`[data-design-room="${built.id}"]`)
  step('A room taken off stays in the design, on no floor', left.length === 1)

  await api('DELETE', `/api/plans/${first[0].planId}`)
  const emptied = (await floors())[0].rooms

  step('A deleted room leaves its floor', emptied.length === 0 && (await api('GET', `/api/plans/${built.id}`)).status === 200, `${emptied.length}`)
  await page.goto(`${WEB}/build?kind=floor&design=${designId}&floor=${down.id}`, { waitUntil: 'networkidle0' })
  await click('[data-delete-floor]')
  await click('[role=dialog] button[data-variant=destructive]')
  await until(page, () => !document.querySelector('[role=dialog]'), { label: 'deleted' })
  step('A floor is deleted', (await floors()).filter((f) => f.designId === designId).length === 1)

  // 12. Deleting a design takes its floors with it.
  await api('DELETE', `/api/designs/${other.id}`)
  step("A deleted design's floors are gone", (await floors()).every((f) => f.designId === designId))

  // 13. A new floor can start as a whole home: its rooms in one color style, placed side by side and shown at once.
  const house = (await api('POST', '/api/designs', { name: 'Starter home' })).body

  await page.goto(`${WEB}/build?kind=floor&design=${house.id}`, { waitUntil: 'networkidle0' })
  await click('[data-new-floor]')
  await page.waitForSelector('[data-new-floor-dialog]')
  step('The new floor asks for a home, with a one-bedroom apartment first', await page.$eval('[data-floor-home=oneBed]', (e) => e.getAttribute('aria-checked') === 'true'))
  await click('[data-floor-style=sage]')
  await click('[data-new-floor-create]')
  await page.waitForSelector('[data-floor-list-room]', { timeout: 90000 })

  const starter = (await floors()).find((f) => f.designId === house.id)
  const rooms = await Promise.all(starter.rooms.map(async (place) => (await api('GET', `/api/plans/${place.planId}`)).body))
  const listed = await page.$$eval('[data-floor-list-room]', (els) => els.length)

  step('A starter floor has the home\'s five rooms, listed and on the plan', starter.rooms.length === 5 && listed === 5 && !(await page.$('[data-floor-empty]')), `${starter.rooms.length} rooms, ${listed} listed`)
  step('Its rooms share one wall color and are furnished, with tiles in the kitchen and bathroom',
    new Set(rooms.map((r) => r.wallColor)).size === 1 && rooms.every((r) => r.items.length > 0) &&
    rooms.filter((r) => r.floorType === 'Tiles').map((r) => r.roomType).sort().join() === 'Bathroom,Kitchen', rooms.map((r) => r.wallColor)[0])
  const doorsOf = (room) => room.items.filter((i) => i.shape === 'Door').length
  const [bedroom, bathroom] = [rooms.findIndex((r) => r.roomType === 'Bedroom'), rooms.findIndex((r) => r.roomType === 'Bathroom')]

  step('Every room has a door, and the bathroom has two (hallway and bedroom)', rooms.every((r) => doorsOf(r) >= 1) && doorsOf(rooms[bathroom]) >= 2 && doorsOf(rooms[bedroom]) >= 2, rooms.map(doorsOf).join())

  // 14. A room opened from its floor saves by itself, and its floor link in the header goes back to the floor.
  await click(`[data-floor-list-room="${starter.rooms[0].planId}"]`)
  await click('[data-open-floor-room]')
  await page.waitForSelector('[data-catalog]')

  const before = (await api('GET', `/api/plans/${starter.rooms[0].planId}`)).body.items.length
  const key = await page.$eval('[data-catalog]', (button) => button.dataset.catalog)

  await click(`[data-catalog="${key}"]`)
  await page.waitForSelector('[data-add-object]')
  await page.$eval('[data-add-object-dialog]', (dialog) => Promise.all(dialog.getAnimations({ subtree: true }).map((a) => a.finished)))
  await page.$eval('[data-add-object]', (button) => button.scrollIntoView({ block: 'center' }))
  await click('[data-add-object]')
  await page.waitForSelector('[data-add-object-dialog]', { hidden: true })
  await page.waitForSelector('[data-save-state=saved]')
  step('The saved label is green', await page.$eval('[data-save-state]', (el) => getComputedStyle(el).color !== getComputedStyle(document.body).color && el.className.includes('text-success')))
  step('Back to floor sits before Generate photo, and the floor link in the trail agrees', await page.evaluate(() => document.querySelector('[data-back-to-floor]')?.nextElementSibling?.textContent?.includes('Generate photo') === true && document.querySelector('[data-back-to-floor]').href === document.querySelector('[data-floor-crumb]').href))
  await click('[data-back-to-floor]')
  await page.waitForSelector('[data-floor-canvas]')
  step('Back to floor returns to the floor, with the change kept', page.url().includes('kind=floor') && (await api('GET', `/api/plans/${starter.rooms[0].planId}`)).body.items.length === before + 1)
  step('A room opened from its floor is kept without a photo', (await api('GET', `/api/plans/${starter.rooms[0].planId}`)).status === 200)
} catch (error) {
  step('The pass ran to the end', false, error.message)
  await shot('floor-failed')
} finally {
  if (log.length) console.log(log.join('\n'))
  console.log(`${results.filter(Boolean).length}/${results.length} passed`)
  await browser.close()
  process.exit(results.every(Boolean) ? 0 : 1)
}
