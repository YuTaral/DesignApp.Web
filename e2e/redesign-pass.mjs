// The Redesign page with Fake AI: a photo in, the required choices, a redesign with before/after and versions, a
// reload, a photo that is gone, and the page in Bulgarian on a phone.
import fs from 'node:fs'
import path from 'node:path'
import { launch, sleep, until, WEB } from './ff.mjs'

const rooms = process.env.DESIGNAPP_ROOMS ?? 'C:\\Users\\yutar\\Desktop\\DesignApp\\rooms'
const shots = path.join(import.meta.dirname, 'shots')
const { browser, page } = await launch()
let failed = 0
const check = (ok, what, detail = '') => {
  failed += ok ? 0 : 1
  console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${detail ? ` (${detail})` : ''}`)
}
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const tap = async (selector) => {
  await page.$eval(selector, (el) => el.scrollIntoView({ block: 'center' }))
  await sleep(150)
  await page.$eval(selector, (el) => el.click())
  await sleep(250)
}
const choose = async (field, value) => {
  await page.select(`select[data-redesign-${field}]`, value)
  await sleep(250)
}
const submitOff = () => page.$eval('[data-redesign-submit]', (el) => el.disabled)
const redesigned = async () => {
  const answer = page.waitForResponse((response) => response.url().endsWith('/redesign') && response.request().method() === 'POST')

  await tap('[data-redesign-submit]')

  return (await answer).json()
}
const versions = () => page.$$eval('[data-redesign-versions] li', (items) => items.length)

try {
  fs.mkdirSync(shots, { recursive: true })
  page.setDefaultTimeout(60000)
  await page.setViewport({ width: 1280, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await page.evaluate(() => sessionStorage.setItem('designapp.ai', 'Fake'))

  await page.$eval('[data-home-redesign]', (el) => el.click())
  await until(page, () => location.pathname === '/redesign', { label: 'redesign page' })
  check(true, 'the home page card opens /redesign')
  await until(page, () => !document.querySelector('[data-home-redesign]') && !!document.querySelector('input[type=file]'), { label: 'the first step' })
  await sleep(600)

  const input = await page.waitForSelector('input[type=file]')

  await input.uploadFile(path.join(rooms, 'bedroom.png'))
  await page.waitForSelector('[data-redesign-studio]')
  check(await page.evaluate(() => new URLSearchParams(location.search).has('room')), 'the upload opens the studio with ?room=')
  await sleep(1200)
  check(await submitOff(), 'Redesign is off before anything is picked')

  check(await page.$eval('[data-redesign-room]', (el) => el.value === ''), 'no room type is selected at first')
  check(await page.$eval('[data-redesign-style]', (el) => el.value === '' && el.selectedIndex === 0 && el.options[0].text === 'Current'), 'the style starts at Current')
  check(await page.evaluate(() => !document.body.innerText.includes('Change only')), '"Change only" is gone')
  await choose('style', 'Japandi')
  check(await submitOff(), 'Redesign stays off without a room type')
  await choose('style', '')
  await choose('room', 'Bedroom')
  check(await submitOff(), 'Redesign stays off with a room type and no change')
  await choose('style', 'Japandi')
  check(!(await submitOff()), 'a style alone is enough')
  await choose('style', '')
  check(await submitOff(), 'going back to Current turns it off again')

  await choose('style', 'Japandi')
  await tap('[data-redesign-palette="Sage & oak"]')
  const first = await redesigned()

  await page.waitForSelector('[data-before-after]')
  await sleep(2800)
  check(true, 'the result shows as before and after')
  check((await versions()) === 2, 'the versions are the original and the redesign', String(await versions()))
  check(await page.evaluate(() => document.querySelector('[data-redesign-result]')?.textContent.includes('Japandi')), 'the result says what was asked for')
  check((await page.$('[data-redesign-result] a[download]')) !== null, 'the result can be downloaded')

  await page.focus('[data-compare-slider]')
  const before = await page.$eval('[data-compare-slider]', (el) => Number(el.value))

  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  const after = await page.$eval('[data-compare-slider]', (el) => Number(el.value))

  check(after > before, 'the arrow keys move the comparison line', `${before} -> ${after}`)

  const second = await redesigned()

  check(second.changedFrom === first.id, 'a second redesign starts from the shown version')
  await until(page, () => document.querySelectorAll('[data-redesign-versions] li').length === 3, { label: 'third photo' })
  check(true, 'it is added to the versions')
  await sleep(1500)

  await tap('[data-redesign-from=original]')
  const third = await redesigned()

  check(third.changedFrom === first.changedFrom, '"My photo" starts from the photo as uploaded')
  await until(page, () => document.querySelectorAll('[data-redesign-versions] li').length === 4, { label: 'fourth photo' })
  await sleep(1500)

  await tap('[data-redesign-versions] li:first-child button')
  await sleep(700)
  check((await page.$('[data-before-after]')) === null && (await page.$('[data-redesign-photo]')) !== null, 'the original shows alone, without a comparison')

  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-before-after]')
  check((await versions()) === 4, 'a reload keeps the photo and its versions')

  check(await page.evaluate(() => document.querySelector('[data-redesign-result]')?.textContent.includes('Sign in to keep it')), 'a guest is asked to sign in to keep it')
  await choose('room', 'Bedroom')
  await choose('style', 'Japandi')
  await tap('[data-redesign-palette="Coastal blue"]')
  const studio = page.url()
  const email = `redesign-${Date.now()}@example.com`
  const signedUp = await page.evaluate(async (email) => {
    const response = await fetch('/api/account/sign-up', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: `pass-${email}` }) })

    return response.status
  }, email)

  check(signedUp < 300, 'a new account signs up', String(signedUp))
  await page.goto(studio, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-redesign-save-button]:not([disabled])')
  await sleep(2600)
  check(await page.evaluate(() => document.querySelector('select[data-redesign-room]').value === 'Bedroom'
    && document.querySelector('select[data-redesign-style]').value === 'Japandi'
    && document.querySelector('[data-redesign-palette="Coastal blue"]').getAttribute('aria-pressed') === 'true'),
  'signing up keeps the room type, style and palette')
  check(await page.$eval('[data-redesign-design-name]', (el) => el.value === '' && el.placeholder === 'Bedroom'), 'a new design can be named, the room type until then')
  await page.type('[data-redesign-design-name]', '  Guest bedroom  ')
  await tap('[data-redesign-save-button]')
  await page.waitForSelector('[data-redesign-saved]')
  check(true, 'saving puts the photo in a new design')
  check((await page.$('[data-redesign-save-button]')) === null, 'once saved there is no Save button')
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-redesign-saved]')
  check((await page.$('[data-redesign-open-design]')) !== null, 'after a reload it still says saved and knows the design')
  const designs = await page.evaluate(async () => (await fetch('/api/designs')).json())

  check(designs.length === 1, 'saving made one design', String(designs.length))
  check(designs[0]?.name === 'Guest bedroom', 'the design has the typed name', designs[0]?.name)
  await tap('[data-redesign-versions] li:nth-child(2) button')
  await sleep(900)
  check((await page.$eval('[data-redesign-save-button]', (el) => el.textContent.trim())) === 'Save this version', 'another version can be saved')
  await tap('[data-redesign-save-button]')
  await page.waitForSelector('[data-redesign-saved]')
  check((await page.evaluate(async () => (await fetch('/api/designs')).json())).length === 1, 'saving again does not make another')

  await tap('[data-redesign-new]')
  await page.waitForSelector('input[type=file]')
  check(await page.evaluate(() => !location.search.includes('room=')), 'New photo goes back to the first step')

  await page.goto(`${WEB}/redesign?room=00000000-0000-0000-0000-000000000000`, { waitUntil: 'networkidle0' })
  await until(page, () => document.body.innerText.includes('This photo is no longer here'), { timeout: 30000, label: 'missing photo' })
  check(true, 'a photo that is gone says so')

  await page.setViewport({ width: 1024, height: 800 })
  await page.evaluate(() => localStorage.setItem('designapp-language', 'bg'))
  await page.goto(`${WEB}/redesign`, { waitUntil: 'networkidle0' })
  await sleep(900)
  check((await overflow()) <= 0, 'the header fits at 1024px', `${await overflow()}px`)
  await page.screenshot({ path: path.join(shots, 'redesign-1024.png') })

  await page.setViewport({ width: 375, height: 812 })
  await page.goto(`${WEB}/redesign`, { waitUntil: 'networkidle0' })
  const phoneInput = await page.waitForSelector('input[type=file]')

  check((await overflow()) <= 0, 'the first step fits a phone')
  await phoneInput.uploadFile(path.join(rooms, 'bedroom.png'))
  await page.waitForSelector('[data-redesign-studio]')
  await sleep(1500)
  check((await overflow()) <= 0, 'the studio fits a phone', `${await overflow()}px`)
  await page.screenshot({ path: path.join(shots, 'redesign-phone.png') })
} catch (error) {
  failed += 1
  console.log(`FAIL ${error.stack}`)
  await page.screenshot({ path: path.join(shots, 'redesign-failed.png') }).catch(() => {})
} finally {
  await page.evaluate(() => localStorage.removeItem('designapp-language')).catch(() => {})
  await browser.close()
}

console.log(failed ? `${failed} FAILED` : 'all passed')
process.exit(failed ? 1 : 0)
