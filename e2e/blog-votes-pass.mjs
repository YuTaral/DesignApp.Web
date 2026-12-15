// Blog likes and dislikes: a guest sees the counts and is asked to sign in when pressing; a signed-in user likes, switches
// to a dislike and takes it back; the counts show on the post, on its card in the list, and for a guest too.
// Usage: node e2e/blog-votes-pass.mjs [web url]
import { launch, until, WEB } from './ff.mjs'

const password = 'correct horse battery'
const SLUG = 'layered-lighting'
const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
const { browser, page, log, shot } = await launch()
const POST_BUTTONS = '[data-post-feedback] [data-vote-buttons]'
const CARD_BUTTONS = `[data-blog-card="${SLUG}"] [data-vote-buttons]`
// "Like, 3" and "Dislike, 0" from the two buttons of a group.
const counts = (group) => page.$$eval(`${group} button`, (els) => els.map((el) => el.getAttribute('aria-label')))
const pressed = (group) => page.$$eval(`${group} button`, (els) => els.map((el) => el.getAttribute('aria-pressed')))
const signUp = (email) => page.evaluate(async (email, password) => {
  await fetch('/api/account/sign-up', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
}, email, password)
const signOut = () => page.evaluate(async () => { await fetch('/api/account/sign-out', { method: 'POST' }) })
const settle = async (label, group, wanted) => {
  const start = Date.now()

  while ((await counts(group)).join('|') !== wanted) {
    if (Date.now() - start > 15000) {
      throw new Error(`${label}: wanted ${wanted}, got ${(await counts(group)).join('|')}`)
    }

    await new Promise((resolve) => setTimeout(resolve, 100))
  }
}

try {
  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  const start = await counts(POST_BUTTONS)

  step('A guest sees Like and Dislike with counts', start.length === 2 && /^Like, \d+$/.test(start[0]) && /^Dislike, \d+$/.test(start[1]), start.join(' | '))

  await page.click(`${POST_BUTTONS} [data-vote=like]`)
  await until(page, () => /Sign in to like/i.test(document.body.innerText), { label: 'sign-in prompt' })
  step('Pressing Like as a guest asks to sign in', true)

  await signUp(`ff-vote-a-${Date.now()}@example.com`)
  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  const [likes0, dislikes0] = (await counts(POST_BUTTONS)).map((label) => Number(label.split(', ')[1]))

  await page.click(`${POST_BUTTONS} [data-vote=like]`)
  await settle('liked', POST_BUTTONS, `Like, ${likes0 + 1}|Dislike, ${dislikes0}`)
  step('Like adds one at once and shows pressed', (await pressed(POST_BUTTONS)).join() === 'true,false')
  await shot('blog-voted-post')

  await page.reload({ waitUntil: 'networkidle0' })
  step('The vote survives a reload', (await pressed(POST_BUTTONS)).join() === 'true,false' && (await counts(POST_BUTTONS))[0] === `Like, ${likes0 + 1}`)

  await page.goto(`${WEB}/blog?topic=design-patterns`, { waitUntil: 'networkidle0' })
  step('The card in the list shows the same counts', (await counts(CARD_BUTTONS)).join('|') === `Like, ${likes0 + 1}|Dislike, ${dislikes0}` && (await pressed(CARD_BUTTONS)).join() === 'true,false')
  await shot('blog-voted-list')

  await page.click(`${CARD_BUTTONS} [data-vote=dislike]`)
  await settle('switched', CARD_BUTTONS, `Like, ${likes0}|Dislike, ${dislikes0 + 1}`)
  step('Pressing Dislike on the card switches the vote', (await pressed(CARD_BUTTONS)).join() === 'false,true')
  step('Pressing a card button does not open the post', new URL(page.url()).pathname === '/blog')

  await signOut()
  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  step('A guest sees the counts but nothing pressed', (await counts(POST_BUTTONS)).join('|') === `Like, ${likes0}|Dislike, ${dislikes0 + 1}` && (await pressed(POST_BUTTONS)).join() === 'false,false')

  await signUp(`ff-vote-b-${Date.now()}@example.com`)
  await page.goto(`${WEB}/blog/${SLUG}`, { waitUntil: 'networkidle0' })
  step('Another user sees the counts and none pressed', (await pressed(POST_BUTTONS)).join() === 'false,false' && (await counts(POST_BUTTONS))[1] === `Dislike, ${dislikes0 + 1}`)

  await page.click(`${POST_BUTTONS} [data-vote=like]`)
  await settle('second like', POST_BUTTONS, `Like, ${likes0 + 1}|Dislike, ${dislikes0 + 1}`)
  await page.click(`${POST_BUTTONS} [data-vote=like]`)
  await settle('taken back', POST_BUTTONS, `Like, ${likes0}|Dislike, ${dislikes0 + 1}`)
  step('Pressing the same button again takes the vote back', (await pressed(POST_BUTTONS)).join() === 'false,false')
  await signOut()
} catch (error) {
  step('The pass ran to the end', false, error.message)
} finally {
  const problems = log.filter((line) => !/http 400|http 401|NS_BINDING_ABORTED/.test(line))

  console.log(results.join('\n'))
  console.log(`Browser console/network problems: ${problems.length ? problems.slice(0, 3).join(' | ') : 'none'}`)
  await browser.close()
}

process.exit(results.some((line) => line.startsWith('FAIL')) ? 1 : 0)
