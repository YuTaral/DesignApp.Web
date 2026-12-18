// The floor's Orbit view: the view moves left and right (buttons and Shift+arrows) and comes back on Reset; choosing a
// room in the list marks its area on the floor for a moment, then the mark goes.
import { launch, WEB, signUp } from './ff.mjs'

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
const photograph = (planId) => page.evaluate(async (planId) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 768 })

  canvas.getContext('2d').fillRect(0, 0, 1024, 768)
  const form = new FormData()

  form.append('guide', await new Promise((resolve) => canvas.toBlob(resolve, 'image/png')), 'guide.png')
  form.append('style', 'AsBuilt')
  form.append('look', 'Render')

  return (await fetch(`/api/plans/${planId}/generate`, { method: 'POST', body: form })).status
}, planId)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
// Whether a room is in focus: the view is blurred, with the room drawn sharp over it.
const marked = () => page.$eval('[data-orbit-canvas]', (canvas) => (canvas.style.filter.includes('blur') ? 1000 : 0))
const picture = async () => (await (await page.$('[data-orbit-canvas]')).screenshot()).toString('base64')
try {
  // Tall enough that the view is never scrolled under the sticky header, which would change its pictures.
  await page.setViewport({ width: 1440, height: 1300 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await signUp(page, `orbit-${Date.now()}@example.com`, 'Orbit-pass-1!')

  const design = (await api('POST', '/api/designs', { name: 'Orbit check' })).body
  const floor = (await api('POST', '/api/floors', { designId: design.id, name: 'Ground floor' })).body
  const plans = []

  for (const [name, width] of [['West room', 4], ['Middle room', 4], ['East room', 4]]) {
    const plan = (await api('POST', '/api/plans', { designId: design.id, name, roomType: 'LivingRoom', width, length: 4, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true })).body

    await photograph(plan.id)
    await api('POST', `/api/floors/${floor.id}/rooms`, { planId: plan.id })
    plans.push(plan)
  }

  const current = (await api('GET', '/api/floors')).body.find((f) => f.id === floor.id)

  await api('PUT', `/api/floors/${floor.id}`, { name: current.name, rooms: current.rooms.map((r, i) => ({ ...r, x: i * 500, y: 0 })) })
  await page.goto(`${WEB}/build?kind=floor&design=${design.id}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-floor-canvas]')

  // 1. Orbit, with the move buttons.
  await page.click('[data-floor-view=orbit]')
  await page.waitForSelector('[data-orbit-canvas]')
  await sleep(1500)
  step('Orbit has Move left and Move right', !!await page.$('[aria-label="Move left"]') && !!await page.$('[aria-label="Move right"]'))

  // 2. Moving changes the picture; Reset brings it back.
  const start = await picture()

  for (let i = 0; i < 3; i++) {
    await page.click('[aria-label="Move right"]')
  }

  await sleep(400)
  const right = await picture()

  step('Move right shifts the view', right !== start)

  for (let i = 0; i < 40; i++) {
    await page.click('[aria-label="Move left"]')
  }

  await sleep(400)
  const farLeft = await picture()

  for (let i = 0; i < 40; i++) {
    await page.click('[aria-label="Move left"]')
  }

  await sleep(400)
  step('Moving stops at the floor\'s edge (the room stays in view)', (await picture()) === farLeft)
  await shot('floor-orbit-far-left')
  await page.click('[aria-label="Reset view"]')
  await sleep(500)
  step('Reset view comes back to the start', (await picture()) === start)

  // 3. Shift + arrow moves too; a plain arrow still rotates.
  await page.focus('[data-orbit-canvas]')
  await page.keyboard.down('Shift')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.up('Shift')
  await sleep(400)
  const keyed = await picture()

  step('Shift + arrow moves the view', keyed !== start)
  await page.click('[aria-label="Reset view"]')
  await sleep(400)
  await page.focus('[data-orbit-canvas]')
  await page.keyboard.press('ArrowRight')
  await sleep(400)
  step('A plain arrow still rotates', (await picture()) !== start)
  await page.click('[aria-label="Reset view"]')
  await sleep(3000)

  // 4. Choosing a room marks it on the floor, then the mark goes.
  step('Nothing is blurred before a room is chosen', (await marked()) === 0)
  await page.click(`[data-floor-list-room="${plans[2].id}"]`)
  await sleep(600)
  const during = await marked()

  await shot('floor-orbit-marked')
  step('Choosing a room puts it in focus', during > 500)
  await sleep(4200)
  step('The focus stays while the room is chosen', (await marked()) > 500)
  await page.click(`[data-floor-list-room="${plans[2].id}"]`)
  await page.click(`[data-floor-list-room="${plans[0].id}"]`)
  await sleep(500)
  step('Choosing another room focuses it', (await marked()) > 500)
  await page.click(`[data-floor-list-room="${plans[0].id}"]`)
  await sleep(300)
  step('Choosing the room again clears the focus at once', (await marked()) === 0)
  step('The overlay never blocks dragging the view', await page.$eval('[data-orbit-mark]', (el) => getComputedStyle(el).pointerEvents === 'none'))

  // 5. Walking inside a room.
  const walk = '[data-orbit-walk]'
  const pressed = () => page.$eval(walk, (button) => button.getAttribute('aria-pressed'))

  await page.click(`[data-floor-list-room="${plans[1].id}"]`)
  await sleep(500)
  const outside = await picture()

  await page.click(walk)
  await sleep(800)
  const standing = await picture()

  step('Walk inside puts the view in the chosen room', (await pressed()) === 'true' && standing !== outside)
  step('Standing inside leaves the whole view sharp', (await marked()) === 0)
  await page.focus('[data-orbit-canvas]')
  await page.keyboard.press('ArrowLeft')
  await sleep(400)

  const turned = await picture()

  step('Inside, an arrow turns the head', turned !== standing)
  await page.keyboard.press('ArrowUp')
  await sleep(400)
  step('Inside, Up walks forward', (await picture()) !== turned)
  await page.click(walk)
  await sleep(800)
  step('Pressing it again moves to the next corner', (await picture()) !== standing)
  await page.click(`[data-floor-list-room="${plans[2].id}"]`)
  await sleep(800)

  const other = await picture()

  await page.click(`[data-floor-list-room="${plans[0].id}"]`)
  await sleep(800)
  step('Choosing another room while inside moves there', (await picture()) !== other)
  await page.focus('[data-orbit-canvas]')
  await page.keyboard.press('Home')
  await sleep(800)
  step('Home steps back out', (await pressed()) === 'false')

  // 6. This floor / all floors: the loader holds the page, and the rooms are listed by floor.
  const upper = (await api('POST', '/api/floors', { designId: design.id, name: 'Upper floor' })).body
  const attic = (await api('POST', '/api/plans', { designId: design.id, name: 'Attic', roomType: 'Bedroom', width: 4, length: 4, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true })).body

  await api('POST', `/api/floors/${upper.id}/rooms`, { planId: attic.id })
  await page.goto(`${WEB}/build?kind=floor&design=${design.id}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-floor-canvas]')
  await page.click('[data-floor-view=orbit]')
  await page.waitForSelector('[data-orbit-canvas]')
  await sleep(2500)
  await page.evaluate(() => {
    window.__busy = 0
    new MutationObserver(() => {
      if (document.querySelector('[data-busy]')) {
        window.__busy++
      }
    }).observe(document.body, { childList: true, subtree: true })
  })
  step('This floor lists only its own rooms', (await page.$$('[data-floor-group]')).length === 1)
  await page.click('[data-floor-scope=all]')
  await sleep(2500)
  step('Switching to all floors shows the loader', (await page.evaluate(() => window.__busy)) > 0)
  step('All floors list every room, grouped by floor', (await page.$$('[data-floor-group]')).length === 2 && (await page.$$('[data-floor-list-room]')).length === 4)
  await page.click(`[data-floor-list-room="${attic.id}"]`)
  await sleep(700)
  step('A room of another floor can be chosen', (await marked()) > 0)
  await page.click('[data-floor-scope=one]')
  await sleep(2500)
  step('Back to this floor, nothing stays blurred', (await marked()) === 0)
  await page.click('[data-full-screen]')
  await sleep(800)
  const full = await page.evaluate(() => document.fullscreenElement?.contains(document.querySelector('[data-orbit-canvas]')) === true)
  await page.click('[data-full-screen]')
  await sleep(500)
  step('Full screen shows the orbit and leaves again', full && (await page.evaluate(() => document.fullscreenElement === null)))

  // 7. It fits a phone.
  await page.setViewport({ width: 390, height: 800 })
  await sleep(800)
  step('The controls fit a phone screen', (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0)
  await shot('floor-orbit-phone')
  await api('DELETE', `/api/designs/${design.id}`)
} catch (error) {
  console.log(`FAIL Unexpected stop — ${error.message}`)
  results.push(false)
} finally {
  const problems = log.filter((line) => !/favicon/i.test(line))

  console.log(problems.length ? `Browser console/network problems:\n${problems.join('\n')}` : 'Browser console/network problems: none')
  await browser.close()
  process.exitCode = results.every(Boolean) ? 0 : 1
}
