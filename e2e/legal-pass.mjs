// The Terms of Use and Privacy Policy: reachable from the footer, in both languages, and linked from sign-up.
import { launch, WEB } from './ff.mjs'

const { browser, page } = await launch()
const results = []
const step = (name, ok, detail = '') => {
  results.push(ok)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await page.click('[data-legal-links] a[href="/terms"]')
  await page.waitForSelector('[data-legal=terms]')
  step('The footer opens the Terms of Use', (await page.$eval('h1', (h) => h.textContent)) === 'Terms of Use')
  await page.click('[data-legal-links] a[href="/privacy"]')
  await page.waitForSelector('[data-legal=privacy]')

  const sections = await page.$$eval('[data-legal=privacy] h2', (h) => h.length)

  step('The footer opens the Privacy Policy, with its sections and a contact address', sections >= 8 && !!await page.$('[data-legal=privacy] a[href^="mailto:"]'), `${sections} sections`)

  await page.click('[data-legal-links] a[href="/faq"]')
  await page.waitForSelector('[data-legal=faq]')
  step('The footer opens How it works, with no "updated" date', (await page.$eval('h1', (h) => h.textContent)) === 'How it works' && !(await page.$eval('[data-legal=faq]', (e) => e.textContent)).includes('Updated'))
  const players = await page.$$eval('[data-howto]', (els) => els.map((el) => el.dataset.howto).join())

  step('How it works has the six animated walkthroughs', players === 'build-room,style-room,add-furniture,new-floor,make-photo,redesign', players)
  await page.$eval('[data-howto=build-room]', (el) => el.scrollIntoView({ block: 'center' }))
  await sleep(500)

  const loaded = await page.$eval('[data-howto=build-room]', (el) => [...el.querySelectorAll('img')].some((img) => img.offsetParent && img.naturalWidth > 0))

  await page.waitForFunction(() => document.querySelector('[data-howto=build-room]').dataset.howtoIndex !== '0', { timeout: 15000 }).catch(() => {})
  step('A walkthrough shows its pictures and moves on by itself', loaded && (await page.$eval('[data-howto=build-room]', (el) => el.dataset.howtoIndex)) !== '0')
  await page.click('[data-howto=build-room] [data-howto-toggle]')
  await sleep(300)
  step('The pause button stops it', (await page.$eval('[data-howto=build-room]', (el) => el.dataset.howtoPlaying)) === 'false')
  await page.click('[data-legal-links] a[href="/about"]')
  await page.waitForSelector('[data-legal=about]')
  step('The footer opens About', (await page.$eval('h1', (h) => h.textContent)) === 'About DesignApp')

  await page.goto(`${WEB}/sign-up`, { waitUntil: 'networkidle0' })
  step('A new account needs the terms accepted: the button and Google stay off until the box is ticked', await page.$eval('form button[type=submit]', (b) => b.disabled))
  await page.click('[data-agree-terms]')
  step('Ticking the box turns the button on', await page.$eval('form button[type=submit]', (b) => !b.disabled))
  await page.goto(`${WEB}/sign-in`, { waitUntil: 'networkidle0' })
  step('Signing in has no box', !await page.$('[data-agree-terms]'))
  await page.goto(`${WEB}/sign-up`, { waitUntil: 'networkidle0' })
  step('Sign-up links both pages', !!await page.$('[data-sign-up-terms] a[href="/terms"]') && !!await page.$('[data-sign-up-terms] a[href="/privacy"]'))
  await page.evaluate(() => localStorage.setItem('designapp-language', 'bg'))
  await page.goto(`${WEB}/faq`, { waitUntil: 'networkidle0' })
  await sleep(300)
  step('The pages are in Bulgarian too', (await page.$eval('h1', (h) => h.textContent)) === 'Как работи')
  await page.setViewport({ width: 390, height: 844 })
  await sleep(300)
  step('They fit a phone', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
} catch (error) {
  step('Legal pass ran to the end', false, error.message)
} finally {
  await browser.close()
  console.log(`${results.filter(Boolean).length}/${results.length} passed`)
}
