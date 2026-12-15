// Fills the gallery from the sample houses' generated photos on a local dev app: a new demo account makes, for every
// sample house and each of its three layouts, a design of its seven rooms (each photo a room of the account), and
// makes the designs public. Not a test: run it by hand against the running app.
// Usage: node e2e/seed-samples.mjs [web url]
import { launch, WEB, signUp } from './ff.mjs'

const PASSWORD = 'Gallery-demo-1!'
const { browser, page } = await launch()
const api = (method, path, body) => page.evaluate(async (method, path, body) => {
  const response = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const text = await response.text()

  return { status: response.status, body: text ? JSON.parse(text) : null }
}, method, path, body)

try {
  const email = `sample-demo-${Date.now()}@example.com`

  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  await signUp(page, email, PASSWORD)
  const houses = (await api('GET', '/api/library')).body
  const made = []

  for (const house of houses) {
    for (let k = 0; k < 3; k++) {
      const design = (await api('POST', '/api/designs', { name: `${house.name}, layout ${k + 1}`, description: `${house.style}: ${house.description}`.slice(0, 300) })).body

      for (const room of house.rooms) {
        const layout = room.layouts[k] ?? room.layouts[0]
        // The sample's photo becomes a room of the account, which the design then holds.
        const added = await page.evaluate(async (photoUrl, designId) => {
          const form = new FormData()

          form.append('photo', await (await fetch(photoUrl)).blob(), 'room.jpg')
          const made = await fetch('/api/rooms', { method: 'POST', body: form })
          const created = await made.json()
          const put = await fetch(`/api/designs/${designId}/rooms`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomId: created.id }) })

          return made.status === 201 && put.ok
        }, layout.photoUrl, design.id)

        if (!added) {
          throw new Error(`${house.id}/${room.id}/${layout.id} could not be added`)
        }
      }

      made.push(design.id)
      console.log(`${made.length}/${houses.length * 3} ${house.name}, layout ${k + 1}`)
    }
  }

  let rooms = 0

  for (const design of (await api('GET', '/api/designs')).body) {
    await api('PUT', `/api/designs/${design.id}/public`, { isPublic: true })

    rooms += design.rooms.length
  }

  console.log(`Public: ${made.length} designs of ${rooms} rooms. Demo account: ${email}`)
} finally {
  await browser.close()
}
