// Free (no AI): full-page screenshots of every page, desktop and phone, light and dark, and any sideways overflow.
// Usage: node ui-sweep.mjs <out> [light|dark]... (both themes when none is named)
import fs from 'node:fs'
import { launch, sleep, WEB } from '../../e2e/ff.mjs'

const out = process.argv[2]
const themes = process.argv.slice(3).filter((a) => ['light', 'dark'].includes(a))
const { browser, page, log } = await launch()

fs.mkdirSync(out, { recursive: true })

try {
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const plan = await page.evaluate(async () => (await (await fetch('/api/plans', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roomType: 'LivingRoom', width: 4, length: 5, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true }),
  })).json()).id)
  const house = await page.evaluate(async () => (await (await fetch('/api/library')).json())[0]?.id)
  const PAGES = [
    ['home', '/'], ['library', '/library'], ['house', `/library?house=${house}`], ['build', '/build'], ['build-room', '/build?kind=room'], ['build-floor', '/build?kind=floor'],
    ['walls', '/build?step=walls'], ['floor', '/build?step=floor'], ['design', '/build?step=design'], ['photo', '/build?step=photo'],
    ['designs', '/designs'], ['signin', '/sign-in'], ['forgot', '/forgot-password'], ['reset', '/reset-password#email=a%40example.com&token=abc'], ['plan', `/build/${plan}`], ['missing', '/build/00000000-0000-0000-0000-000000000000'],
  ]

  for (const theme of themes.length ? themes : ['dark', 'light']) {
    await page.evaluate((t) => localStorage.setItem('designapp-theme', t), theme)

    for (const [width, height, device] of [[1280, 860, 'desk'], [375, 812, 'phone']]) {
      await page.setViewport({ width, height })

      for (const [name, url] of PAGES) {
        await page.goto(WEB + url, { waitUntil: 'networkidle0' })
        await sleep(900)
        await page.screenshot({ path: `${out}/${theme}-${device}-${name}.png`, fullPage: name !== 'plan' })
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

        if (wide > 0) {
          console.log(`OVERFLOW ${theme} ${device} ${name}: ${wide}px`)
        }
      }
    }
  }
} finally {
  console.log(log.filter((l) => !l.includes('00000000')).join('\n'))
  await browser.close()
}
