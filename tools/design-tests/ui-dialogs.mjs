// Free (no AI): screenshots of the dialogs (add object, other objects, Generate photo, sample-room layouts), each at
// its top and bottom, dark and light, desktop and phone. Usage: node ui-dialogs.mjs <out>
import fs from 'node:fs'
import { launch, sleep, WEB } from '../../e2e/ff.mjs'

const out = process.argv[2]
const { browser, page, log } = await launch()

fs.mkdirSync(out, { recursive: true })

/** Screenshots the dialog area, scrolled to its top and to its bottom. */
const both = async (name) => {
  await sleep(2500)
  await page.screenshot({ path: `${out}/${name}-top.png` })
  await page.$eval('[role=dialog]', (d) => { d.scrollTop = d.scrollHeight })
  await sleep(400)
  await page.screenshot({ path: `${out}/${name}-end.png` })
  await page.keyboard.press('Escape')
  await sleep(500)
}

try {
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const plan = await page.evaluate(async () => (await (await fetch('/api/plans', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomType: 'LivingRoom', width: 4, length: 5, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true }),
  })).json()).id)
  const house = await page.evaluate(async () => (await (await fetch('/api/library')).json())[0])

  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => localStorage.setItem('designapp-theme', t), theme)

    for (const [width, height, device] of [[1280, 860, 'desk'], [375, 812, 'phone']]) {
      await page.setViewport({ width, height })
      await page.goto(`${WEB}/build/${plan}`, { waitUntil: 'networkidle0' })
      await page.waitForSelector('[data-catalog=sofa]')
      await page.$eval('[data-catalog=sofa]', (b) => b.click())
      await both(`${theme}-${device}-add`)
      await page.$eval('[data-other-objects]', (b) => b.click())
      await both(`${theme}-${device}-other`)
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Generate photo').click())
      await sleep(3000)
      await both(`${theme}-${device}-generate`)
      await page.goto(`${WEB}/library?house=${house.id}`, { waitUntil: 'networkidle0' })
      await page.$eval(`main button[data-room="${house.rooms[0].id}"]`, (b) => b.click())
      await both(`${theme}-${device}-layout`)
    }
  }
} finally {
  console.log(log.filter((l) => !l.includes('NS_BINDING_ABORTED')).join('\n'))
  await browser.close()
}
