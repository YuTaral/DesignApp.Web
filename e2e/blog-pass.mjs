// Blog: the list shows every post and filters by topic (kept in the address), a post opens with its text, its own title,
// description, canonical address and structured data, links in a post lead into the app, an unknown post says so,
// Bulgarian shows the Bulgarian text, and nothing overflows on a phone.
// Usage: node e2e/blog-pass.mjs [web url]
import { launch, sleep, until, WEB } from './ff.mjs'

const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
const { browser, page, log, shot } = await launch()
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const cards = async () => {
  // Cards leaving the list shrink away first.
  await sleep(900)

  return page.$$eval('[data-blog-card]', (els) => els.map((el) => el.getAttribute('data-blog-card')))
}

try {
  await page.goto(`${WEB}/blog`, { waitUntil: 'networkidle0' })
  const all = await cards()

  step('The first page shows six posts', all.length === 6, `${all.length} posts`)
  step('A pager is shown with more than one page', (await page.$('[data-blog-pager]')) !== null)
  step('Guests see no read button on a card', (await page.$('[data-read-badge]')) === null)
  step('The Blog link is in the header', await page.evaluate(() => [...document.querySelectorAll('header a')].some((a) => a.getAttribute('href') === '/blog')))
  step('The tab title and description are the blog\'s', /Blog/.test(await page.title()) && (await page.evaluate(() => document.querySelectorAll('meta[name=description]').length)) === 1)

  await page.click('[data-blog-pager] a')
  await until(page, () => location.search.includes('page=2'), { label: 'page 2 in the address' })
  const second = await cards()

  step('Next shows the following posts, none of the first page', second.length > 0 && second.every((slug) => !all.includes(slug)), `${second.length} posts`)
  await page.reload({ waitUntil: 'networkidle0' })
  step('The page survives a reload', (await cards()).join() === second.join())
  await page.goto(`${WEB}/blog?page=999`, { waitUntil: 'networkidle0' })
  step('A page past the last shows the last page (3 posts)', (await cards()).length === 3 && /3\s*(of|\/)\s*3|3/.test(await page.$eval('[data-blog-pager]', (el) => el.textContent)))
  await page.goto(`${WEB}/blog?page=2`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].find((tab) => /How to/.test(tab.textContent)).click())
  await until(page, () => location.search.includes('topic=how-to') && !location.search.includes('page'), { label: 'topic resets the page' })
  step('Choosing a topic goes back to its first page', (await cards()).length === 5)
  step('A topic with one page has no pager', (await page.$('[data-blog-pager]')) === null)
  await page.goto(`${WEB}/blog`, { waitUntil: 'networkidle0' })
  await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].find((tab) => /Trends/.test(tab.textContent)).click())
  await until(page, () => location.search.includes('topic=trends'), { label: 'topic in the address' })
  const trends = await cards()

  step('A topic tab filters the list and writes ?topic=', trends.length === 5, `${trends.length} posts`)

  await page.goto(`${WEB}/blog?topic=trends`, { waitUntil: 'networkidle0' })
  step('A link to a topic shows that topic', (await cards()).length === trends.length)
  await page.goto(`${WEB}/blog?topic=nonsense`, { waitUntil: 'networkidle0' })
  step('An unknown topic shows every post', (await cards()).length === 6)

  await page.goto(`${WEB}/blog`, { waitUntil: 'networkidle0' })
  await page.click('[data-blog-card="plan-a-room-in-3d"] a')
  await until(page, () => location.pathname === '/blog/plan-a-room-in-3d', { label: 'post page' })
  await sleep(500)
  const head = await page.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent,
    title: document.title,
    canonical: document.querySelector('link[rel=canonical]')?.href,
    descriptions: document.querySelectorAll('meta[name=description]').length,
    json: JSON.parse(document.querySelector('script[type="application/ld+json"]')?.textContent ?? 'null'),
    h2: document.querySelectorAll('[data-post-body] h2').length,
  }))

  step('A post opens with its heading and text', /plan a room in 3D/i.test(head.h1 ?? '') && head.h2 >= 3)
  step('The tab title is the post\'s', head.title.startsWith(head.h1), head.title)
  step('One description and a canonical address', head.descriptions === 1 && head.canonical?.endsWith('/blog/plan-a-room-in-3d'), head.canonical)
  step('Structured data says BlogPosting', head.json?.['@type'] === 'BlogPosting' && head.json.headline === head.h1)
  await shot('blog-post')

  await page.click('[data-blog-post] a[href="/build"]')
  await until(page, () => location.pathname === '/build', { label: 'builder from a post link' })
  step('A link in a post opens the app page', true)

  await page.goto(`${WEB}/blog/plan-a-room-in-3d`, { waitUntil: 'networkidle0' })
  await page.click('[data-blog-cta] a')
  await until(page, () => location.pathname === '/build', { label: 'builder from the call to action' })
  step('The call to action opens the builder', true)

  await page.goto(`${WEB}/blog/no-such-post`, { waitUntil: 'networkidle0' })
  step('An unknown post says it is not there', /isn't here/.test(await page.evaluate(() => document.querySelector('main').innerText)))

  await page.goto(WEB, { waitUntil: 'networkidle0' })
  await page.evaluate(() => localStorage.setItem('designapp-language', 'bg'))
  await page.goto(`${WEB}/blog/plan-a-room-in-3d`, { waitUntil: 'networkidle0' })
  step('Bulgarian shows the Bulgarian post', /планирате стая/i.test(await page.evaluate(() => document.querySelector('h1').textContent)) && /[А-Яа-я]/.test(await page.title()))

  for (const route of ['/blog', '/blog/plan-a-room-in-3d']) {
    await page.setViewport({ width: 375, height: 812 })
    await page.goto(`${WEB}${route}`, { waitUntil: 'networkidle0' })
    await sleep(400)
    step(`${route} at 375px: no horizontal overflow`, (await overflow()) <= 1, `${await overflow()}px`)
  }

  await page.setViewport({ width: 1280, height: 860 })
  await page.evaluate(() => localStorage.setItem('designapp-language', 'en'))
} catch (error) {
  step('The pass ran to the end', false, error.message)
} finally {
  const problems = log.filter((line) => !/http 400|http 401|NS_BINDING_ABORTED/.test(line))

  console.log(results.join('\n'))
  console.log(`Browser console/network problems: ${problems.length ? problems.slice(0, 3).join(' | ') : 'none'}`)
  await browser.close()
}

process.exit(results.some((line) => line.startsWith('FAIL')) ? 1 : 0)
