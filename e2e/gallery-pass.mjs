// The public gallery, in the browser: an owner makes a design public from its page (asking first), a guest finds it
// without an account (search, kind tabs, room type, sort), opens it and its photos large, pages through twenty to a
// page, and the design disappears when made private again; phone layout.
// Usage: node e2e/gallery-pass.mjs [web url]
import { launch, until, WEB, signUp } from './ff.mjs'

const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)

const { browser, page, log, shot } = await launch()
const token = `t${Math.random().toString(36).slice(2, 10)}`
const password = 'correct horse battery'
const hasText = (needle) => page.evaluate((n) => document.body.innerText.includes(n), needle)
const cards = () => page.evaluate(() => document.querySelectorAll('[data-gallery-entry]').length)
// Makes a design with one room (a plain photo) in the browser's own session; returns its id.
const makeDesign = (name) => page.evaluate(async (name) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 600 })

  canvas.getContext('2d').fillRect(0, 0, 800, 600)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg'))
  const form = new FormData()

  form.append('photo', blob, 'room.jpg')
  const room = await (await fetch('/api/rooms', { method: 'POST', body: form })).json()
  const design = await (await fetch('/api/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomId: room.id, name }) })).json()

  return design.id
}, name)
const publish = (id) => page.evaluate((id) => fetch(`/api/designs/${id}/public`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isPublic: true }) }).then((r) => r.status), id)

try {
  // 1. An account with 22 designs; the first is made public from its page.
  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  await signUp(page, `gallery-${token}@example.com`, password)
  const first = await makeDesign(`${token} sunny flat`)

  for (let i = 0; i < 21; i++) {
    const id = await makeDesign(`${token} home ${String(i).padStart(2, '0')}`)

    await publish(id)
  }

  await page.goto(`${WEB}/designs/${first}`, { waitUntil: 'networkidle0' })
  await page.waitForSelector('[data-share-toggle]')
  const before = await page.$eval('[data-share-toggle]', (b) => b.textContent.trim())

  await page.click('[data-share-toggle]')
  await page.waitForSelector('[data-share-confirm]', { visible: true })
  const asked = await hasText('Make this design public?')

  await page.click('[data-share-confirm]')
  await until(page, () => document.querySelector('[data-share-toggle]')?.textContent.trim() === 'Public', { label: 'public toggle' })
  step('A design is made public from its page, after asking what becomes visible', before === 'Private' && asked)

  // 2. A guest browses without an account.
  await page.evaluate(() => fetch('/api/account/sign-out', { method: 'POST' }))
  await page.goto(`${WEB}/library`, { waitUntil: 'networkidle0' })
  await until(page, () => document.querySelectorAll('[data-gallery-entry]').length > 0, { label: 'gallery cards' })
  const header = await page.evaluate(() => [...document.querySelectorAll('header a')].some((a) => a.textContent.trim() === 'Gallery'))

  step('The gallery is open to a guest and the header names it', header && (await cards()) > 0)

  await page.type('[data-gallery-search]', `${token} sunny`)
  await until(page, () => new URL(location.href).searchParams.get('q')?.includes('sunny'), { label: 'search in the address' })
  await until(page, () => document.querySelectorAll('[data-gallery-entry]').length === 1, { label: 'one match' })
  const title = await page.$eval('[data-gallery-entry] a', (a) => a.textContent.trim())

  step('Search finds the design by name and keeps the text in the address', title === `${token} sunny flat`, title)

  // 3. Open it, and its photo large.
  await page.click('[data-gallery-entry] a')
  await until(page, () => /^\/library\/designs\/[0-9a-f-]{36}$/.test(location.pathname), { label: 'design opened' })
  await page.waitForSelector('[data-gallery-photo]', { visible: true })
  await page.click('[data-gallery-photo]')
  await page.waitForSelector('[data-gallery-large]', { visible: true })
  const large = await page.$eval('[data-gallery-large]', (img) => img.complete && img.naturalWidth > 0)

  await page.keyboard.press('Escape')
  await until(page, () => !document.querySelector('[data-gallery-large]'), { label: 'large photo closed' })
  step('A shared design opens for a guest, with its photos large', large)

  // 3b. Likes: a guest is asked to sign in; an account's pick shows at once, switches, comes back and is kept.
  const designUrl = page.url()
  const mark = (kind) => page.$eval(`[data-vote=${kind}]`, (b) => `${b.textContent.trim()}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`)

  await page.click('[data-vote=like]')
  await page.waitForSelector('::-p-text(Sign in to like or dislike)')
  step('A guest pressing Like is asked to sign in, and nothing counts', (await mark('like')) === '0')
  await page.evaluate((email, password) => fetch('/api/account/sign-in', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }), `gallery-${token}@example.com`, password)
  await page.goto(designUrl, { waitUntil: 'networkidle0' })
  await page.click('[data-vote=like]')
  await until(page, () => document.querySelector('[data-vote=like]').getAttribute('aria-pressed') === 'true', { label: 'liked' })
  step('Like counts at once and shows as chosen', (await mark('like')) === '1*' && (await mark('dislike')) === '0')
  await page.click('[data-vote=dislike]')
  await until(page, () => document.querySelector('[data-vote=dislike]').getAttribute('aria-pressed') === 'true', { label: 'disliked' })
  step('Dislike replaces the like', (await mark('like')) === '0' && (await mark('dislike')) === '1*')
  await page.click('[data-vote=dislike]')
  await until(page, () => document.querySelector('[data-vote=dislike]').getAttribute('aria-pressed') === 'false', { label: 'taken back' })
  step('Pressing it again takes the vote back', (await mark('dislike')) === '0')
  await page.click('[data-vote=like]')
  await until(page, () => document.querySelector('[data-vote=like]').getAttribute('aria-pressed') === 'true', { label: 'liked again' })
  await page.goto(`${WEB}/library?q=${token}&sort=MostLiked`, { waitUntil: 'networkidle0' })
  await until(page, () => document.querySelectorAll('[data-gallery-entry]').length > 1, { label: 'cards' })
  const best = await page.$eval('[data-gallery-entry]', (card) => `${card.querySelector('a').textContent.trim()} ${card.querySelector('[data-vote=like]').textContent.trim()}${card.querySelector('[data-vote=like]').getAttribute('aria-pressed') === 'true' ? '*' : ''}`)

  step('The vote is kept, shown on the card, and Most liked puts it first', best === `${token} sunny flat 1*`, best)
  await page.evaluate(() => fetch('/api/account/sign-out', { method: 'POST' }))

  // 4. Filters and order.
  await page.goto(`${WEB}/library?q=${token}`, { waitUntil: 'networkidle0' })
  await until(page, () => document.querySelectorAll('[data-gallery-entry]').length === 20, { label: 'twenty cards' })
  const pager = await page.$eval('[data-gallery-pager]', (nav) => nav.textContent)
  const count = await page.$eval('[data-gallery-count]', (p) => p.textContent)

  step('A page holds twenty entries, with the total and the pager', pager.includes('Page 1 of 2') && count.includes('22'), `${count} | ${pager.replace(/\s+/g, ' ')}`)

  await page.evaluate(() => [...document.querySelectorAll('[data-gallery-pager] a')].find((a) => a.textContent.includes('Next')).click())
  await until(page, () => new URL(location.href).searchParams.get('page') === '2', { label: 'page 2' })
  await until(page, () => document.querySelectorAll('[data-gallery-entry]').length === 2, { label: 'two cards on page 2', timeout: 20000 })
  step('Next opens the second page, kept in the address', true)

  await page.goto(`${WEB}/library?q=${token}&kind=Room`, { waitUntil: 'networkidle0' })
  await until(page, () => !!document.querySelector('[data-gallery-count]'), { label: 'count' })
  const roomsOnly = await page.evaluate(() => document.querySelectorAll('[data-gallery-entry="Design"]').length)

  step('The Rooms tab leaves the designs out', roomsOnly === 0)

  await page.goto(`${WEB}/library?q=${token}&sort=Title`, { waitUntil: 'networkidle0' })
  await until(page, () => document.querySelectorAll('[data-gallery-entry]').length === 20, { label: 'sorted' })
  const firstTitle = await page.$eval('[data-gallery-entry] a', (a) => a.textContent.trim())

  step('Sorting by title puts A first', firstTitle === `${token} home 00`, firstTitle)

  // 5. Made private again, it is gone for everyone; an unknown id says so.
  await page.goto(`${WEB}/sign-in?redirect=${encodeURIComponent(`/designs/${first}`)}`, { waitUntil: 'networkidle0' })
  await page.type('input[type=email]', `gallery-${token}@example.com`)
  await page.type('input[type=password]', password)
  await page.click('button[type=submit]')
  await until(page, () => location.pathname.startsWith('/designs/'), { label: 'signed in' })
  await page.waitForSelector('[data-share-toggle]')
  await page.click('[data-share-toggle]')
  await until(page, () => document.querySelector('[data-share-toggle]')?.textContent.trim() === 'Private', { label: 'private again' })
  await page.goto(`${WEB}/library/designs/${first}`, { waitUntil: 'networkidle0' })
  await until(page, () => document.body.innerText.includes("This isn't shared"), { label: 'gone' })
  step('Made private again, the design is gone from its link', true)

  // 6. Phone layout.
  await page.setViewport({ width: 390, height: 844 })
  await page.goto(`${WEB}/library?q=${token}`, { waitUntil: 'networkidle0' })
  await until(page, () => document.querySelectorAll('[data-gallery-entry]').length > 0, { label: 'cards on phone' })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

  await shot('gallery-phone')
  step('The gallery fits a phone screen', overflow <= 0, `${overflow} px too wide`)
} catch (error) {
  step('Unexpected stop', false, String(error.message ?? error).split('\n')[0])
  await shot('gallery-stopped').catch(() => {})
} finally {
  // Leave no black test photos in the gallery: the account's designs (and their rooms) go.
  await page.evaluate(async () => {
    const designs = await (await fetch('/api/designs')).json().catch(() => [])

    for (const design of Array.isArray(designs) ? designs : []) {
      await fetch(`/api/designs/${design.id}`, { method: 'DELETE' })
    }
  }).catch(() => {})
  console.log(results.join('\n'))
  console.log('Browser console/network problems:', log.filter((l) => !/NS_BINDING_ABORTED|http 40[014]\] .*\/api\/(account|designs|rooms|plans|gallery)/.test(l)).join('\n') || 'none')
  await browser.close()
}
