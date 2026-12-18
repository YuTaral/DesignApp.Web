// Languages: the switcher changes the app to Bulgarian, the choice survives a reload, <html lang> and the tab title follow,
// the main pages show no untranslated words and don't overflow (desktop and phone), and the API's errors come back in Bulgarian.
// Usage: node e2e/language-pass.mjs [web url]
import { launch, sleep, until, WEB } from './ff.mjs'

const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
const { browser, page, log, shot } = await launch()
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
// Words in Latin letters on the page, minus brand and technical names the app keeps as they are.
const KEPT = /^(DesignApp|AI|3D|360|PNG|JPEG|WebP|RAL|MB|Google|Claude|FLUX|ID|URL|HDR|JPG|OK|cm|m|px|PDF|LED|TV|WC|RGB|HEX|Haiku|Fake|Real)$/i
const latinWords = () => page.evaluate((keptSource) => {
  const kept = new RegExp(keptSource, 'i')
  const main = document.querySelector('main').cloneNode(true)

  // What people wrote (the shared designs and rooms) stays in the language they wrote it in.
  main.querySelectorAll('a[href^="/library/"]').forEach((card) => card.remove())
  const text = main.textContent ?? ''

  return [...new Set(text.split(/[^A-Za-z']+/).filter((word) => word.length > 2 && !kept.test(word)))]
}, KEPT.source)

try {
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  step('English by default for an English browser', (await page.evaluate(() => document.documentElement.lang)) === 'en')

  await page.click('[data-account-menu]')
  await page.click('[data-language-switcher]')
  await page.click('[data-language="bg"]')
  await until(page, () => document.documentElement.lang === 'bg', { label: 'html lang bg' })
  step('Switching to Bulgarian sets <html lang>', true)
  step('The tab title is in Bulgarian', /[А-Яа-я]/.test(await page.title()), await page.title())

  await page.reload({ waitUntil: 'networkidle0' })
  step('The choice survives a reload', (await page.evaluate(() => document.documentElement.lang)) === 'bg' && (await page.evaluate(() => localStorage.getItem('designapp-language'))) === 'bg')

  const nav = await page.evaluate(() => [...document.querySelectorAll('header a, header button')].map((el) => el.textContent.trim()).filter(Boolean))

  step('The header is in Bulgarian', nav.some((text) => /[А-Яа-я]/.test(text)), nav.join(' | '))

  const pages = [['home', '/'], ['sign in', '/sign-in'], ['sign up', '/sign-up'], ['forgot password', '/forgot-password'], ['gallery', '/library'], ['my designs', '/designs'], ['redesign', '/redesign'], ['build', '/build'], ['blog', '/blog'], ['blog post', '/blog/plan-a-room-in-3d']]

  for (const [width, height] of [[1280, 860], [375, 812]]) {
    await page.setViewport({ width, height })

    for (const [name, route] of pages) {
      await page.goto(`${WEB}${route}`, { waitUntil: 'networkidle0' })
      await sleep(500)
      const over = await overflow()
      const latin = await latinWords()

      step(`${name} at ${width}px: no horizontal overflow`, over <= 1, `${over}px`)

      if (width === 1280 && name !== 'gallery') { // the gallery holds what people wrote, in any language
        step(`${name}: no untranslated words`, latin.length === 0, latin.slice(0, 12).join(', '))
        await shot(`bg-${name.replace(/ /g, '-')}`)
      }
    }
  }

  await page.setViewport({ width: 1280, height: 860 })

  // The API answers in Bulgarian: a wrong sign-in.
  await page.goto(`${WEB}/sign-in`, { waitUntil: 'networkidle0' })
  await page.type('input[type=email]', 'nobody@example.com')
  await page.type('input[type=password]', 'not the password')
  await page.click('button[type=submit]')
  await until(page, () => /[А-Яа-я]/.test(document.body.innerText) && /парола/i.test(document.body.innerText), { label: 'Bulgarian error' })
  step('A wrong sign-in is answered in Bulgarian', true)

  // Back to English.
  await page.click('[data-account-menu]')
  await page.click('[data-language-switcher]')
  await page.click('[data-language="en"]')
  await until(page, () => document.documentElement.lang === 'en', { label: 'html lang en' })
  step('Switching back to English works', /Sign in/i.test(await page.evaluate(() => document.querySelector('main')?.innerText ?? '')))
} catch (error) {
  step('The pass ran to the end', false, error.message)
} finally {
  const problems = log.filter((line) => !/http 400|http 401/.test(line))

  console.log(results.join('\n'))
  console.log(`problems: ${problems.length}${problems.length ? ` ${problems.slice(0, 3).join(' | ')}` : ''}`)
  await browser.close()
}

process.exit(results.some((line) => line.startsWith('FAIL')) ? 1 : 0)
