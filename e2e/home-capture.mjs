// Records the home page's pictures from the real app (fake AI, nothing paid), in the light theme:
//  - public/home/floor-<home>-<n>.jpg: a starter home's floor seen from the Orbit view, turned round in 12 steps of 30 degrees;
//  - public/home/plan-<RoomType>.jpg: the plan of each suggested room;
//  - src/features/home/sample-room.json: the living room's plan, which the style picker draws in 3D with other colors.
// Run against the running app: node e2e/home-capture.mjs [--only=floors|plans]
import fs from 'node:fs'
import path from 'node:path'
import { launch, WEB, signUp } from './ff.mjs'

const OUT = path.resolve(import.meta.dirname, '../public/home')
const SAMPLE = path.resolve(import.meta.dirname, '../src/features/home/sample-room.json')
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7)
const HOMES = ['studio', 'oneBed', 'twoBed', 'family']
const ROOMS = ['LivingRoom', 'Kitchen', 'Bedroom', 'Bathroom']
const STEPS = 12
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const { browser, page } = await launch()

/** Shoots a 4:3 picture from the middle of an element (the whole element when `whole`). */
async function shoot(selector, file, whole = false) {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), selector)
  await sleep(300)

  const box = await page.evaluate((s) => {
    const rect = document.querySelector(s).getBoundingClientRect()

    return { x: rect.x + scrollX, y: rect.y + scrollY, w: rect.width, h: rect.height }
  }, selector)
  const width = whole ? box.w : Math.min(box.w, (box.h * 4) / 3)
  const height = whole ? box.h - 44 : (width * 3) / 4

  await page.screenshot({
    path: path.join(OUT, file),
    type: 'jpeg',
    quality: 72,
    clip: { x: box.x + (box.w - width) / 2, y: box.y + (box.h - height) / 2, width, height },
  })
}

try {
  fs.mkdirSync(OUT, { recursive: true })
  await page.setViewport({ width: 1100, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await page.evaluate(() => { localStorage.setItem('designapp-language', 'en'); localStorage.setItem('designapp-theme', 'light'); sessionStorage.setItem('designapp.ai', 'Fake') })

  if (!only || only === 'plans') {
    for (const room of ROOMS) {
      await page.goto(`${WEB}/build?kind=room&roomType=${room}`, { waitUntil: 'networkidle0' })
      await page.waitForSelector('form[data-build-step=design]')
      await page.click('label:has([data-layout=suggested])')
      await sleep(400)

      for (const step of ['design', 'walls', 'floor']) {
        await page.waitForSelector(`form[data-build-step=${step}]`)
        await page.click('form[data-build-step] button[type=submit]')
        await sleep(300)
      }

      await page.waitForSelector('[data-plan-canvas]')
      await sleep(1500)
      await page.addStyleTag({ content: '[data-plan-canvas] button, [data-zoom-buttons], [data-camera], [data-corner] { display: none !important }' })
      await page.keyboard.press('Escape')
      await sleep(400)
      await shoot('[data-plan-canvas]', `plan-${room}.jpg`, true)

      if (room === 'LivingRoom') {
        const id = new URL(page.url()).pathname.split('/').pop()
        const plan = await page.evaluate(async (planId) => (await (await fetch(`/api/plans/${planId}`)).json()), id)

        fs.writeFileSync(SAMPLE, JSON.stringify({ ...plan, id: 'sample', designId: null, updatedAt: '2026-01-01T00:00:00Z' }, null, 1) + '\n')
      }

      console.log('plan', room)
    }
  }

  if (!only || only === 'floors') {
    await page.goto(WEB, { waitUntil: 'networkidle0' })
    await signUp(page, `home-${Date.now()}@example.com`, 'Home-pass-1!')

    for (const home of HOMES) {
      const design = await page.evaluate(async (name) => (await (await fetch('/api/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })).json()).id, `Home ${home}`)

      await page.goto(`${WEB}/build?kind=floor&design=${design}`, { waitUntil: 'networkidle0' })
      await page.click('[data-new-floor]')
      await page.waitForSelector('[data-new-floor-dialog]')
      await page.click(`[data-floor-home=${home}]`)
      await page.click('[data-new-floor-create]')
      await page.waitForSelector('[data-floor-list-room]', { timeout: 120000 })
      await sleep(3000)
      await page.click('[data-floor-view=orbit]')
      await page.waitForSelector('[data-orbit-canvas]')
      await sleep(4000)
      await page.click('[data-room-orbit] button[aria-label="Zoom in"]')
      await sleep(600)

      for (let n = 0; n < STEPS; n++) {
        await shoot('[data-orbit-canvas]', `floor-${home}-${n}.jpg`)
        await page.click('[data-room-orbit] [role=group] button:nth-child(1)')
        await page.click('[data-room-orbit] [role=group] button:nth-child(1)')
        await sleep(500)
      }

      console.log('floor', home)
    }
  }
} catch (error) {
  console.log('ERR', error.message)
} finally {
  await browser.close()
}
