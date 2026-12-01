// The sample houses, in the browser: the home page's strip leads to the library, one card per house with a cover of
// its rooms; a house's card shows its rooms; a guest tries a room (choosing a layout), whose photo is read into a 3D
// plan that opens in the builder beside the photo, without an upload; the plan and its room are the guest's; no
// whole-house copy; phone layout (a room tried for a design is in designs-ui-pass).
// Usage: node e2e/library-pass.mjs [web url]
import { launch, sleep, until, WEB } from './ff.mjs'

const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)

const { browser, page, log, shot } = await launch()
const posts = []

page.on('request', (r) => {
  if (r.method() === 'POST') {
    posts.push(new URL(r.url()).pathname)
  }
})
const hasText = (needle) => page.evaluate((n) => document.body.innerText.includes(n), needle)
const builderOpen = () => until(page, () => /^\/build\/[0-9a-f-]{36}$/.test(location.pathname), { timeout: 30000, label: 'builder' })
const planNow = () => page.evaluate(async () => (await fetch(`/api/plans/${location.pathname.split('/').at(-1)}`)).json())

try {
  // 1. The home page leads to the library.
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await until(page, () => document.body.innerText.includes('No photo? Try a sample house'), { label: 'sample strip' })
  step('Home shows the sample-house strip and the header link', await hasText('Sample houses'))
  await page.click('::-p-text(No photo? Try a sample house)')
  await until(page, () => location.pathname === '/library', { label: 'library page' })
  const houses = await page.evaluate(() => fetch('/api/library').then((r) => r.json()))
  const house = houses[0]

  // One card per house, each with its cover (a grid of its rooms), all on one screen on a desktop.
  await until(page, () => {
    const covers = [...document.querySelectorAll('main a[data-house] img')]

    return covers.length > 0 && covers.every((i) => i.complete && i.naturalWidth > 0)
  }, { label: 'house covers loaded' })
  const houseCards = await page.evaluate(() => [...document.querySelectorAll('main a[data-house]')].map((a) => ({
    id: a.dataset.house, cover: a.querySelector('img').src.endsWith('/cover'), name: a.querySelector('h2').textContent.trim(),
  })))
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)

  await shot('library')
  step('Every sample house is a card with its cover', houseCards.map((c) => c.name).join('|') === houses.map((h) => h.name).join('|') && houseCards.every((c) => c.cover),
    `${houseCards.map((c) => c.name).join(', ')}; page ${pageHeight} px tall`)
  await page.click(`main a[data-house="${house.id}"]`)
  await until(page, () => new URL(location.href).searchParams.has('house'), { label: 'house in the address' })
  await until(page, () => {
    const visible = [...document.querySelectorAll('main ul li button[data-room] img')].filter((i) => i.getBoundingClientRect().top < innerHeight)

    return visible.length > 0 && visible.every((i) => i.complete && i.naturalWidth > 0)
  }, { label: 'room photos on screen loaded' })
  const thumbnails = await page.evaluate(() => [...document.querySelectorAll('main ul li button[data-room] img')].every((i) => i.src.endsWith('/thumbnail')))
  const tiles = await page.evaluate((id) => [...document.querySelectorAll(`section[aria-labelledby="house-${id}"] button[data-room]`)].map((b) => b.dataset.room), house.id)

  await shot('library-house-rooms')
  step('A house\'s card opens its rooms, with thumbnails for the tiles', tiles.join() === house.rooms.map((r) => r.id).join() && thumbnails, `${tiles.length} rooms`)
  step('No whole-house copy is offered', !(await hasText('Use the whole house')) && !(await hasText('whole house')))

  // 2. Try the first room (choosing its last layout when it has several).
  const room = house.rooms[0]
  const layout = room.layouts.at(-1)

  await page.click(`main button[data-room="${room.id}"]`)

  if (room.layouts.length > 1) {
    await until(page, () => {
      const images = [...document.querySelectorAll('[role=dialog] button[data-layout] img')]

      return images.length > 0 && images.every((i) => i.complete && i.naturalWidth > 0)
    }, { label: 'layout chooser with its photos' })
    await sleep(400) // the dialog's fade-in
    const shown = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] button[data-layout]')].map((b) => b.dataset.layout))

    await shot('library-layouts')
    step('A room with several layouts asks which one', shown.join() === room.layouts.map((l) => l.id).join(), `${shown.length} layouts`)
    // Escape closes it without copying anything, and the focus goes back to the room's tile.
    await page.keyboard.press('Escape')
    await until(page, () => !document.querySelector('[role=dialog]'), { label: 'chooser closed' })
    await sleep(400)
    const focused = await page.evaluate(() => document.activeElement?.dataset?.room)

    step('Escape closes the chooser and gives the focus back to the room', focused === room.id && !posts.some((p) => p.endsWith('/plan')), `focus on ${focused}`)
    await page.click(`main button[data-room="${room.id}"]`)
    await until(page, () => document.querySelectorAll('[role=dialog] button[data-layout]').length > 0, { label: 'layout chooser again' })
    await sleep(300)
    await page.click(`[role=dialog] button[data-layout="${layout.id}"]`)
  }

  // 3. The photo is read into a plan (no upload), which opens in the builder beside the photo; the room and the plan
  //    are the guest's.
  await until(page, () => !!document.querySelector('[data-reading-photo]') || /^\/build\//.test(location.pathname), { label: 'reading the room' })
  await builderOpen()
  await page.waitForSelector('[data-plan-canvas]', { timeout: 15000 })
  await page.click('[role=tab]::-p-text(3D view)')
  await page.waitForSelector('[data-photo-reference] img', { timeout: 15000 })
  const plan = await planNow()
  const opened = await page.evaluate(async (id) => (await fetch(`/api/rooms/${id}`)).json(), plan.fromRoomId)

  await shot('library-room')
  step('The chosen layout is read into a plan that opens beside its photo', plan.items.length > 0 && opened.libraryRoom === `${house.id}/${room.id}/${layout.id}`,
    `${plan.items.length} objects, ${opened.libraryRoom}`)
  step('No photo was uploaded for it', !posts.includes('/api/rooms') && posts.some((p) => p === `/api/library/${house.id}/${room.id}/${layout.id}/plan`), posts.join(', '))
  const stranger = await browser.createBrowserContext()
  const other = await stranger.newPage()
  await other.goto(WEB, { waitUntil: 'networkidle0' })
  const strangerSees = await other.evaluate(async (id) => (await fetch(`/api/plans/${id}`)).status, plan.id)

  await stranger.close()
  step('The plan is the guest\'s own', strangerSees === 404, `a stranger gets ${strangerSees}`)


  // 8. Phone layout: no sideways scrolling.
  await page.setViewport({ width: 390, height: 844 })
  await page.goto(`${WEB}/library`, { waitUntil: 'networkidle0' })
  await until(page, () => document.querySelectorAll('main a[data-house]').length > 0, { label: 'house cards on phone' })
  const phoneCards = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

  await page.click(`main a[data-house="${house.id}"]`)
  await until(page, () => document.querySelectorAll('main ul li button[data-room]').length > 0, { label: 'tiles on phone' })
  await page.click('::-p-text(All houses)')
  await until(page, () => !new URL(location.href).searchParams.has('house') && document.querySelectorAll('main a[data-house]').length > 0, { label: 'back to all houses' })
  step('"All houses" goes back to the list', true)
  await page.click(`main a[data-house="${house.id}"]`)
  await until(page, () => document.querySelectorAll('main ul li button[data-room]').length > 0, { label: 'tiles on phone again' })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

  await shot('library-phone')
  step('The library fits a phone screen (houses and rooms)', overflow <= 0 && phoneCards <= 0, `rooms ${overflow} px, houses ${phoneCards} px too wide`)
} catch (error) {
  step('Unexpected stop', false, String(error.message ?? error).split('\n')[0])
  await shot('library-stopped').catch(() => {})
} finally {
  console.log(results.join('\n'))
  console.log('Browser console/network problems:', log.filter((l) => !/NS_BINDING_ABORTED|http 40[014]\] .*\/api\/(account|designs|rooms|plans)/.test(l)).join('\n') || 'none')
  await browser.close()
}
