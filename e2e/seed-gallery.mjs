// Fills the gallery with sample content on a local dev app: a new demo account makes 30 furnished rooms of every type,
// each photographed with the free fake AI (so each photo is its 3D view), groups 18 of them into 6 designs, and makes
// the rooms and those designs public. Not a test: run it by hand against the running app.
// Usage: node e2e/seed-gallery.mjs [web url]
import { launch, until, WEB, signUp } from './ff.mjs'

const PASSWORD = 'Gallery-demo-1!'
const TYPES = ['LivingRoom', 'Bedroom', 'Kitchen', 'Bathroom', 'DiningRoom', 'HomeOffice', 'KidsRoom', 'Hallway', 'Laundry', 'WalkInCloset']
const NAMES = {
  LivingRoom: ['Sunlit living room', 'Cosy reading lounge', 'Open-plan living space'],
  Bedroom: ['Calm master bedroom', 'Guest bedroom', 'Loft bedroom'],
  Kitchen: ['Family kitchen', 'Compact galley kitchen', 'Island kitchen'],
  Bathroom: ['Spa-style bathroom', 'Small shower room', 'Family bathroom'],
  DiningRoom: ['Dining room for eight', 'Breakfast nook', 'Formal dining room'],
  HomeOffice: ['Quiet home office', 'Creative studio', 'Corner study'],
  KidsRoom: ['Playful kids\' room', 'Teen hideout', 'Nursery'],
  Hallway: ['Bright entrance hall', 'Narrow hallway', 'Mudroom entry'],
  Laundry: ['Utility room', 'Laundry nook', 'Boot room'],
  WalkInCloset: ['Walk-in wardrobe', 'Dressing room', 'Compact closet'],
}
const SIZES = [[5.2, 4.5], [4.2, 3.6], [6.0, 4.8]]
const WALLS = ['#DED5BF', '#E8E2D6', '#D9E2DC', '#E6D5D0', '#D7DEE6', '#F1ECE0']
const FLOORS = ['#BE9672', '#A9825B', '#C9B79C', '#8F7358', '#B7A28A']
// Six designs of three rooms each, named for a home.
const HOMES = ['Coastal family home', 'City loft', 'Countryside cottage', 'Modern townhouse', 'Scandinavian flat', 'Mid-century house']
const specs = []

for (let i = 0; i < 30; i++) {
  const type = TYPES[i % TYPES.length]
  const [width, length] = SIZES[Math.floor(i / TYPES.length)]

  specs.push({
    roomType: type, name: NAMES[type][Math.floor(i / TYPES.length)], width, length, height: 2.6 + (i % 3) * 0.1,
    wallColor: WALLS[i % WALLS.length], floorColor: FLOORS[i % FLOORS.length], floorType: 'Wood', furnish: true,
    home: i < 18 ? HOMES[i % 6] : null,
  })
}

const { browser, page } = await launch()
const api = (method, path, body) => page.evaluate(async (method, path, body) => {
  const response = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const text = await response.text()

  return { status: response.status, body: text ? JSON.parse(text) : null }
}, method, path, body)
const click = async (selector) => {
  await page.waitForSelector(selector, { visible: true, timeout: 30000 })
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.click(selector)
}

try {
  const email = `gallery-demo-${Date.now()}@example.com`

  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  await signUp(page, email, PASSWORD)

  const designIds = {}

  for (const home of HOMES) {
    designIds[home] = (await api('POST', '/api/designs', { name: home, description: `${home}: three rooms furnished and photographed.` })).body.id
  }

  for (const [i, spec] of specs.entries()) {
    const { home, ...plan } = spec
    const made = await api('POST', '/api/plans?ai=Fake', { ...plan, designId: home ? designIds[home] : undefined })

    await page.goto(`${WEB}/build/${made.body.id}`, { waitUntil: 'networkidle0' })
    await click('[role=tab]::-p-text(3D view)')
    await click('::-p-text(Generate photo)')
    await page.waitForSelector('[data-generate-confirm]:not(:disabled)', { timeout: 90000 })
    await click('[data-generate-confirm]')
    await until(page, () => location.pathname.endsWith('/photos'), { timeout: 180000, label: `photos of ${spec.name}` })
    console.log(`${i + 1}/30 ${spec.name}${home ? ` (${home})` : ''}`)
  }

  const designs = (await api('GET', '/api/designs')).body
  let rooms = 0

  for (const design of designs) {
    for (const room of design.rooms) {
      await api('PUT', `/api/rooms/${room.roomId}/public`, { isPublic: true })
      rooms++
    }

    if (design.rooms.length > 1) {
      await api('PUT', `/api/designs/${design.id}/public`, { isPublic: true })
    }
  }

  const gallery = (await api('GET', '/api/gallery')).body

  console.log(`Public: ${rooms} rooms and ${designs.filter((d) => d.rooms.length > 1).length} designs; the gallery now lists ${gallery.total}. Demo account: ${email}`)
} finally {
  await browser.close()
}
