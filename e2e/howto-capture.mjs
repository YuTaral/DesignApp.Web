// Records the "How it works" walkthroughs: for each story, a screenshot of every step of the real app and where the
// cursor goes next, in both languages and both themes (fake AI, nothing paid). Writes public/howto/<lang>-<theme>/<story>-<n>.jpg
// and src/features/info/howto-frames.ts (the cursor's path; the frames are kept in e2e/howto-frames.json between runs). Run against the running app: node e2e/howto-capture.mjs [--only=story]
import fs from 'node:fs'
import path from 'node:path'
import { launch, WEB, ROOMS, signUp } from './ff.mjs'

const OUT = path.resolve(import.meta.dirname, '../public/howto')
const MANIFEST = path.resolve(import.meta.dirname, 'howto-frames.json')
const FRAMES_TS = path.resolve(import.meta.dirname, '../src/features/info/howto-frames.ts')
const VIEW = { width: 1100, height: 680 }
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const { browser, page } = await launch()
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {}
const submit = 'form[data-build-step] button[type=submit]'

/**
 * Takes one frame: waits for the screen, shoots it, and notes where the next click goes (as fractions of the view).
 * Then does the step.
 */
async function frame(story, index, { wait, target, act, settle = 700 }, lang, theme, frames) {
  if (wait) {
    await page.waitForSelector(wait, { timeout: 60000 })
  }

  await sleep(settle)

  if (target) {
    // A control further down its panel is scrolled into view first, so the cursor has somewhere to go.
    await page.evaluate((selector) => {
      const rect = document.querySelector(selector)?.getBoundingClientRect()

      if (rect && (rect.top < 90 || rect.bottom > innerHeight - 10)) {
        document.querySelector(selector).scrollIntoView({ block: 'center' })
      }
    }, target)
    await sleep(300)
  }

  const box = target ? await page.evaluate((selector) => {
    const element = document.querySelector(selector)
    const rect = element?.getBoundingClientRect()

    return rect ? { x: rect.x, y: rect.y, w: rect.width, h: rect.height } : null
  }, target) : null
  const file = `${story}-${index}.jpg`

  fs.mkdirSync(path.join(OUT, `${lang}-${theme}`), { recursive: true })
  await page.screenshot({ path: path.join(OUT, `${lang}-${theme}`, file), type: 'jpeg', quality: 72 })
  frames.push({
    file,
    target: box && { x: +((box.x + box.w / 2) / VIEW.width).toFixed(4), y: +((box.y + box.h / 2) / VIEW.height).toFixed(4), w: +(box.w / VIEW.width).toFixed(4), h: +(box.h / VIEW.height).toFixed(4) },
  })

  if (act) {
    await act()
  } else if (target) {
    await page.click(target)
  }
}

const stories = {
  // A guest builds a room: layout, walls, floor, then the plan.
  async 'build-room'(run) {
    await page.goto(`${WEB}/build?kind=room&roomType=LivingRoom`, { waitUntil: 'networkidle0' })
    await run([
      { wait: 'form[data-build-step=design]', target: 'label:has([data-layout=suggested])', act: async () => { await page.click('label:has([data-layout=suggested])'); await sleep(500) } },
      { target: submit },
      { wait: 'form[data-build-step=walls]', target: submit },
      { wait: 'form[data-build-step=floor]', target: submit },
      { wait: '[data-plan-canvas]' },
    ])
  },
  // On that plan: pick an object, choose its style and color, add it.
  async 'add-furniture'(run) {
    const id = await page.evaluate(async () => (await (await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Living room', roomType: 'LivingRoom', width: 4.4, length: 5.4, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: false }) })).json()).id)

    await page.goto(`${WEB}/build/${id}`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('[data-catalog]')
    await run([
      { wait: '[data-catalog]', target: '[data-catalog="coffee-table"], [data-catalog]' },
      { wait: '[data-add-object-dialog]', target: '[data-add-object-dialog] label:last-of-type select, [data-add-object-dialog] select', settle: 1200, act: async () => {
        // The Style choice is the last of the three selects; its second option is the first style besides the catalog's own.
        const style = await page.evaluate(() => {
          const selects = [...document.querySelectorAll('[data-add-object-dialog] select')]
          const last = selects[selects.length - 1]

          last.dataset.howtoStyle = ''

          return last.options[1]?.value ?? ''
        })

        await page.select('[data-howto-style]', style)
        await sleep(1200)
      } },
      { target: '[data-add-object-dialog] [role=radiogroup] button[aria-label*="#"]:nth-child(5)', settle: 900 },
      { target: '[data-add-object]', act: async () => { await page.$eval('[data-add-object]', (b) => b.click()) } },
      { wait: '[data-plan-canvas]', settle: 1100 },
    ])
  },
  // Dress the room: the floor's type and color, then the walls' color.
  async 'style-room'(run) {
    const id = await page.evaluate(async () => (await (await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Living room', roomType: 'LivingRoom', width: 4.4, length: 5.4, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true }) })).json()).id)

    await page.goto(`${WEB}/build/${id}`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('[data-floor-type]')
    await run([
      { wait: '[data-floor-type]', target: '[data-inspector-room] [data-floor-type]:nth-child(3)' },
      { target: '[data-inspector-room] [role=radiogroup] button[aria-label*="#"]:nth-child(12)', settle: 1000 },
      { target: '[data-view-tab="wall"]', settle: 1000 },
      { target: '[data-inspector-room] [role=radiogroup] button[aria-label*="#"]:nth-child(5)', settle: 1500 },
      { settle: 1500 },
    ])
  },
  // A floor with all its rooms from a starter home, in one color style.
  async 'new-floor'(run) {
    const design = await page.evaluate(async () => (await (await fetch('/api/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'My apartment' }) })).json()).id)

    await page.goto(`${WEB}/build?kind=floor&design=${design}`, { waitUntil: 'networkidle0' })
    await run([
      { wait: '[data-new-floor]', target: '[data-new-floor]' },
      { wait: '[data-new-floor-dialog]', target: '[data-floor-home]:nth-of-type(3)', settle: 900 },
      { target: '[data-floor-colors-toggle]', settle: 900 },
      { target: '[data-new-floor-create]', settle: 1000, act: async () => { await page.click('[data-new-floor-create]') } },
      { wait: '[data-floor-list-room]', target: '[data-floor-view=orbit]', settle: 4000 },
      { wait: '[data-orbit-canvas]', settle: 4000 },
    ])
  },
  // Signed in, a furnished room: Generate photo, confirm, look at the photos.
  async 'make-photo'(run) {
    const id = await page.evaluate(async () => (await (await fetch('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Living room', roomType: 'LivingRoom', width: 4.4, length: 5.4, height: 2.6, wallColor: '#E8E2D6', floorColor: '#B89B7A', furnish: true }) })).json()).id)

    await page.goto(`${WEB}/build/${id}`, { waitUntil: 'networkidle0' })
    await run([
      { wait: '[data-plan-canvas]', target: 'button:has(svg.lucide-image)', settle: 1200 },
      { wait: '[data-generate-dialog]', target: '[data-generate-confirm]', settle: 1500 },
      { wait: '[data-photo-thumb], [data-photo-strip]', settle: 2500, act: async () => {} },
    ])
  },
  // A photo of a real room, restyled.
  async redesign(run) {
    await page.goto(`${WEB}/redesign`, { waitUntil: 'networkidle0' })
    // The test AI's note under the button would only confuse a walkthrough.
    await page.addStyleTag({ content: '[data-redesign-submit] + p { visibility: hidden }' })
    await run([
      { wait: 'input[type=file]', target: 'button:has(svg.lucide-image-up), [data-redesign-upload], main button', act: async () => { await (await page.$('input[type=file]')).uploadFile(path.join(ROOMS, 'bedroom.png')) } },
      { wait: '[data-redesign-studio]', target: 'select[data-redesign-room]', settle: 1500, act: async () => { await page.select('select[data-redesign-room]', 'Bedroom'); await sleep(300); await page.select('select[data-redesign-style]', 'Japandi'); await sleep(500) } },
      { target: '[data-redesign-submit]', settle: 600, act: async () => {} },
    ])
  },
}

try {
  await page.setViewport(VIEW)
  await page.goto(WEB, { waitUntil: 'networkidle0' })

  for (const lang of ['en', 'bg']) {
    for (const theme of ['dark', 'light']) {
      await page.evaluate((lang, theme) => { localStorage.setItem('designapp-language', lang); localStorage.setItem('designapp-theme', theme); sessionStorage.setItem('designapp.ai', 'Fake') }, lang, theme)
      let account = false

      for (const [name, story] of Object.entries(stories)) {
        if (only && only !== name) {
          continue
        }

        if (!account && ['make-photo', 'redesign', 'new-floor'].includes(name)) {
          await page.goto(WEB, { waitUntil: 'networkidle0' })

          if (await page.evaluate(async () => (await (await fetch('/api/account')).json()).signedIn)) {
            account = true
          }
        }

        if (!account && ['make-photo', 'redesign', 'new-floor'].includes(name)) {
          await signUp(page, `howto-${lang}${theme}-${Date.now()}@example.com`, 'Howto-pass-1!')
          account = true
        }

        const frames = []

        await story(async (steps) => {
          for (const [index, step] of steps.entries()) {
            await frame(name, index + 1, step, lang, theme, frames)
          }
        })
        manifest[lang] = { ...manifest[lang], [name]: frames }
        console.log(lang, theme, name, frames.length, 'frames')
      }
    }
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n')
  fs.writeFileSync(FRAMES_TS, `import type { HowToFrames } from "./howto-types"

/** The walkthroughs' frames per language: a picture of each step and where the cursor goes next. Written by \`e2e/howto-capture.mjs\`. */
export const HOWTO_FRAMES: HowToFrames = ${JSON.stringify(manifest, null, 2)}
`)
} catch (error) {
  console.log('ERR', error.message)
} finally {
  await browser.close()
}
