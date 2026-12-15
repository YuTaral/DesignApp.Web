// Blog read marks: a guest has no button; a signed-in user marks a post from its page, the card shows "Read" on the list,
// the mark survives a reload (it is stored for the account), and can be taken back.
// Usage: node e2e/blog-reads-pass.mjs [web url]
import { launch, until, WEB } from './ff.mjs'

const email = `ff-blog-${Date.now()}@example.com`
const password = 'correct horse battery'
const SLUG = 'plan-a-room-in-3d'
const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
const { browser, page, log, shot } = await launch()
const badges = () => page.$$eval('[data-read-badge]', (els) => els.length)
const readStored = () => page.evaluate(async () => (await (await fetch('/api/blog/reads')).json()))
const pressed = () => page.$$eval('[data-read-button]', (els) => els.map((el) => el.getAttribute('aria-pressed')))

try {
  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  step('A guest sees no read button', (await page.$('[data-read-button]')) === null)

  await page.evaluate(async (email, password) => {
    await fetch('/api/account/sign-up', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
  }, email, password)
  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  const buttons = await page.$$('[data-read-button]')

  step('A signed-in user sees the button (top and bottom)', buttons.length === 2, `${buttons.length}`)
  step('It starts as "Mark as read"', /Mark as read/.test(await page.$eval('[data-read-button]', (el) => el.textContent)))

  await buttons[0].click()
  await until(page, () => document.querySelector('[data-read-button]')?.getAttribute('aria-pressed') === 'true', { label: 'pressed' })
  step('Clicking marks it read at once, on both buttons', (await pressed()).every((value) => value === 'true'))
  await shot('blog-read-post')
  step('The API stored it', JSON.stringify(await readStored()) === JSON.stringify([SLUG]))

  await page.reload({ waitUntil: 'networkidle0' })
  step('The mark survives a reload', (await pressed()).every((value) => value === 'true'))

  await page.goto(`${WEB}/blog`, { waitUntil: 'networkidle0' })
  step('The list card shows "Read"', (await badges()) === 1 && (await page.$(`[data-blog-card="${SLUG}"] [data-read-badge]`)) !== null)
  await shot('blog-read-list')

  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  await (await page.$('[data-read-button]')).click()
  await until(page, () => document.querySelector('[data-read-button]')?.getAttribute('aria-pressed') === 'false', { label: 'unpressed' })
  step('Clicking again takes the mark back', JSON.stringify(await readStored()) === '[]')

  await page.goto(`${WEB}/blog`, { waitUntil: 'networkidle0' })
  step('The list card no longer shows "Read"', (await badges()) === 0)

  await page.evaluate(async () => { await fetch('/api/account/sign-out', { method: 'POST' }) })
  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  step('After signing out the button is gone', (await page.$('[data-read-button]')) === null)
} catch (error) {
  step('The pass ran to the end', false, error.message)
} finally {
  const problems = log.filter((line) => !/http 400|http 401|NS_BINDING_ABORTED/.test(line))

  console.log(results.join('\n'))
  console.log(`Browser console/network problems: ${problems.length ? problems.slice(0, 3).join(' | ') : 'none'}`)
  await browser.close()
}

process.exit(results.some((line) => line.startsWith('FAIL')) ? 1 : 0)
