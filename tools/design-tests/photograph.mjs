// PAID: recreates reference room photos with the real AI, as a user would: upload the photo, read it into a plan
// ("Build in 3D", Claude, about 2 cents), then one Realistic Generate run of the plan's own view (Klein, about 1 cent).
// Generate-only: node photograph.mjs _ <out folder> <name>=<plan id>... (the plans already read).
// Full run (read + generate): use recreate.mjs. Set DESIGNAPP_PG to the Aspire postgres container name (docker ps).
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { launch, sleep, until, WEB } from '../../e2e/ff.mjs'

const [, out, ...names] = process.argv.slice(2)
const { browser, page } = await launch()

try {
  fs.mkdirSync(out, { recursive: true })
  await page.setViewport({ width: 1280, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })

  // The plans were read in an earlier session, whose guest owns them: they are handed to this session's guest in the
  // local database (found through a plan it makes now), so they don't have to be read again.
  const mine = await page.evaluate(async () => (await (await fetch('/api/plans', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomType: 'Kitchen', width: 3, length: 3, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: false }),
  })).json()).id)
  const ids = names.map((pair) => `'${pair.split('=')[1]}'`).join(',')
  const sql = `update room_plans set owner_id = (select owner_id from room_plans where id = '${mine}') where id in (${ids})`

  console.log(execFileSync('docker', ['exec', process.env.DESIGNAPP_PG ?? 'postgres-5a88c21d', 'sh', '-c', `PGPASSWORD="$POSTGRES_PASSWORD" psql -U postgres -d designapp -At -c "${sql}"`]).toString().trim())

  for (const pair of names) {
    const [name, id] = pair.split('=')
    const plan = { id }

    await page.goto(`${WEB}/build/${plan.id}`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('[data-plan-canvas]')
    await page.click('::-p-text(Generate photo)')
    await until(page, () => document.querySelectorAll('[data-generate-dialog] [data-view-pick]').length >= 4, { timeout: 30000, label: 'views drawn' })
    await page.click('[data-photo-look=Realistic]')
    await sleep(300)
    await page.$eval('[data-generate-confirm]', (b) => b.click())
    await until(page, () => location.pathname.endsWith('/photos'), { timeout: 300000, label: 'photo' })
    const roomId = new URL(page.url()).pathname.split('/').at(-2)
    const [take] = await page.evaluate(async (id) => (await fetch(`/api/rooms/${id}/takes`)).json(), roomId)
    const bytes = await page.evaluate(async (u) => Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer())), take.photoUrl)

    fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(bytes))
    console.log(name, 'photo saved')
  }
} finally {
  await browser.close()
}
