// Drives the installed Firefox (in a throwaway profile) for the end-to-end passes in this folder.
// They run against the app the AppHost serves (Visual Studio F5), not a separate server.
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

export const FIREFOX = 'C:/Program Files/Mozilla Firefox/firefox.exe'
export const SHOTS = path.resolve(import.meta.dirname, 'shots')

const args = process.argv.slice(2)
/** The web app: an http(s) argument, else DESIGNAPP_WEB, else the AppHost's fixed port. */
export const WEB = (args.find((a) => /^https?:\/\//.test(a)) ?? process.env.DESIGNAPP_WEB ?? 'http://localhost:5173').replace(/\/$/, '')
/** The other arguments (such as photo names), without the URL and the --flags. */
export const ARGS = args.filter((a) => !/^https?:\/\//.test(a) && !a.startsWith('--'))
/** The five sample photos: DESIGNAPP_ROOMS, else the usual folder. */
export const ROOMS = process.env.DESIGNAPP_ROOMS ?? 'C:\\Users\\yutar\\Desktop\\DesignApp\\rooms'

/** The editor's panel sections the passes find open: the app starts them closed. "Light & mood" stays closed. */
export const OPEN_SECTIONS = ['objects', 'ceiling', 'openings', 'mounted', 'settings-room', 'settings-floor', 'settings-walls',
  'settings-ceiling', 'settings-ceiling-lights', 'settings-object', 'settings-look', 'settings-decorations', 'settings-size',
  'settings-place', 'settings-covering', 'settings-light-switch', 'settings-worktop', 'settings-trim', 'settings-fittings']

/**
 * Starts Firefox with one page.
 * @param options.openSections - Whether the editor's sections start open (OPEN_SECTIONS, unless the page has already
 * opened or closed them), as the passes expect; false leaves the app's own default, all closed.
 */
export async function launch({ headless = !process.argv.includes('--show'), openSections = true } = {}) {
  fs.mkdirSync(SHOTS, { recursive: true })
  const browser = await puppeteer.launch({
    browser: 'firefox',
    executablePath: FIREFOX,
    headless,
    slowMo: headless ? 0 : 120, // slow enough to follow on screen
    defaultViewport: { width: 1280, height: 860 },
  })
  const page = await browser.newPage()
  const log = []
  const click = page.click.bind(page)

  // The app holds every click while a page changes or a request a click started is out (its loading indicator): a pass
  // clicks like a person, so it waits for the hold to end first.
  page.click = async (selector, options) => {
    await page.waitForFunction(() => !document.querySelector('[data-busy]'), { timeout: 30000 }).catch(() => undefined)

    return click(selector, options)
  }

  if (openSections) {
    await page.evaluateOnNewDocument((names) => {
      try {
        if (localStorage.getItem('designapp.builder.collapsed') === null) {
          localStorage.setItem('designapp.builder.collapsed', JSON.stringify(Object.fromEntries(names.map((name) => [name, true]))))
        }
      } catch {
        // No storage (about:blank): nothing to seed.
      }
    }, OPEN_SECTIONS)
  }

  // Only warnings and errors: React and Vite log plenty of harmless dev chatter.
  page.on('console', (m) => {
    if (['error', 'warn'].includes(m.type())) {
      log.push(`[console.${m.type()}] ${m.text()}`)
    }
  })
  page.on('pageerror', (e) => log.push(`[pageerror] ${e.message}`))
  page.on('requestfailed', (r) => log.push(`[requestfailed] ${r.method()} ${r.url()} ${r.failure()?.errorText ?? ''}`))
  page.on('response', (r) => {
    if (r.status() >= 400) {
      log.push(`[http ${r.status()}] ${r.request().method()} ${r.url()}`)
    }
  })
  let n = 0
  const shot = async (name) => {
    const file = path.join(SHOTS, `${String(++n).padStart(2, '0')}-${name}.png`)

    await page.screenshot({ path: file })

    return file
  }

  return { browser, page, log, shot }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Waits until fn() returns something truthy (polled in the page). */
export async function until(page, fn, { timeout = 15000, label = 'condition' } = {}) {
  const start = Date.now()

  while (Date.now() - start < timeout) {
    const value = await page.evaluate(fn).catch(() => null)

    if (value) {
      return value
    }

    await sleep(100)
  }

  throw new Error(`Timed out waiting for ${label}`)
}

/** How many colors a sample of a canvas has (a blank one has one). */
export async function canvasVariety(page, canvas) {
  return page.evaluate((selector) => {
    const element = document.querySelector(selector)
    const c = document.createElement('canvas'); c.width = element.width; c.height = element.height
    const ctx = c.getContext('2d'); ctx.drawImage(element, 0, 0)
    const data = ctx.getImageData(0, 0, c.width, c.height).data
    const colors = new Set()

    for (let p = 0; p < data.length; p += 4 * 97) {
      colors.add(`${data[p] >> 4},${data[p + 1] >> 4},${data[p + 2] >> 4}`)
    }

    return colors.size
  }, canvas)
}

/** Drops a builder catalog object on an element at a page point, as dragging it from the catalog does. */
export async function dropCatalogObject(page, target, object, point) {
  await page.evaluate((selector, object, point) => {
    const element = document.querySelector(selector)
    const data = new DataTransfer()

    data.setData('application/x-designapp-object', JSON.stringify(object))

    for (const kind of ['dragover', 'drop']) {
      element.dispatchEvent(new DragEvent(kind, { dataTransfer: data, clientX: point.x, clientY: point.y, bubbles: true, cancelable: true }))
    }
  }, target, object, point)
}

/** Clicks the button with this exact text inside a scope. */
export async function clickButton(page, scope, label) {
  await page.evaluate((s, t) => [...document.querySelectorAll(`${s} button`)].find((b) => b.textContent.trim() === t).click(), scope, label)
}

/**
 * Creates an account on the sign-up page, then comes back to the page it was on.
 * @param page - The page.
 * @param email - The new account's email.
 * @param password - Its password.
 */
export async function signUp(page, email, password) {
  const back = new URL(page.url())
  const redirect = `${back.pathname}${back.search}`

  await page.goto(`${WEB}/sign-up?redirect=${encodeURIComponent(redirect)}`, { waitUntil: 'networkidle0' })
  await page.type('input[type=email]', email)
  await page.type('input[autocomplete=new-password]', password)
  await page.click('[data-agree-terms]')
  await page.click('button[type=submit]')
  await until(page, new Function(`return location.pathname + location.search === ${JSON.stringify(redirect)}`), { label: 'back after signing up' })
}
