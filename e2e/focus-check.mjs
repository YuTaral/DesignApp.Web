// Every dialog in the app, by keyboard: open it, close it (Escape, ✕ or Cancel), and check the focus goes back to what
// opened it (a menu's button for the ones opened from a menu). Ends by reading a sample room through the layout chooser.
// Usage: node e2e/focus-check.mjs [web url]
import { launch, sleep, until, WEB } from './ff.mjs'

const results = []
const step = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
const { browser, page, log } = await launch()
const active = () => page.evaluate(() => {
  const a = document.activeElement

  return a === document.body ? 'BODY' : `${a.tagName}:${a.getAttribute('aria-label') ?? a.textContent.trim().slice(0, 24)}`
})
const dialogOpen = () => until(page, () => !!document.querySelector('[role=dialog]'), { label: 'dialog open' })
const dialogClosed = async () => { await until(page, () => !document.querySelector('[role=dialog]'), { label: 'dialog closed' }); await sleep(400) }
const pressOn = async (selectorOrText, key = 'Enter') => {
  if (selectorOrText.startsWith('text=')) {
    await page.evaluate((t) => [...document.querySelectorAll('button, a')].find((b) => b.textContent.trim() === t).focus(), selectorOrText.slice(5))
  } else {
    await page.focus(selectorOrText)
  }

  const before = await active()

  await page.keyboard.press(key)

  return before
}
const closeWith = async (how) => {
  await dialogOpen(); await sleep(300)
  const inside = await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))

  if (how === 'Escape') {
    await page.keyboard.press('Escape')
  } else if (how === 'X') {
    await page.click('[role=dialog] button:has(> .sr-only)')
  } else {
    await page.evaluate((t) => [...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.trim() === t).click(), how)
  }

  await dialogClosed()

  return inside
}

try {
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const ids = await page.evaluate(async () => {
    await fetch('/api/account/sign-up', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `fa-${Date.now()}@example.com`, password: 'correct horse battery' }) })
    const upload = async (color) => {
      const canvas = new OffscreenCanvas(800, 600)
      const ctx = canvas.getContext('2d')
      const data = new FormData()

      ctx.fillStyle = color
      ctx.fillRect(0, 0, 800, 600)
      data.append('photo', await canvas.convertToBlob({ type: 'image/jpeg' }), 'room.jpg')

      return (await (await fetch('/api/rooms', { method: 'POST', body: data })).json()).id
    }
    const [first, second] = [await upload('#887766'), await upload('#667788')]
    const send = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json())
    const design = await send('/api/designs', { roomId: first, name: 'Focus test' })

    await send(`/api/designs/${design.id}/rooms`, { roomId: second })

    return { design: design.id, name: design.name }
  })

  // My designs: the card menu's Edit details and Delete.
  await page.goto(`${WEB}/designs`, { waitUntil: 'networkidle0' })
  await until(page, () => !!document.querySelector('main [aria-haspopup=menu]'), { label: 'card menu' })

  for (const [item, how] of [['Edit details', 'Escape'], ['Delete', 'Cancel']]) {
    const opener = await pressOn('main [aria-haspopup=menu]')

    await until(page, () => !!document.querySelector('[role=menu]'), { label: 'menu' })
    await page.evaluate((t) => [...document.querySelectorAll('[role=menuitem]')].find((m) => m.textContent.trim() === t).click(), item)
    const inside = await closeWith(how)
    const after = await active()

    step(`My designs › ${item}, closed with ${how}: focus goes back to the menu button`, inside && after === opener, `${opener} → ${after}`)
  }

  // A design's page: Edit details and Delete design buttons, and a room's Remove.
  await page.goto(`${WEB}/designs/${ids.design}`, { waitUntil: 'networkidle0' })
  await until(page, () => [...document.querySelectorAll('main button')].some((b) => b.textContent.trim() === 'Edit details'), { label: 'design page' })

  for (const [text, how] of [['Edit details', 'X'], ['Delete', 'Escape']]) {
    const opener = await pressOn(`text=${text}`)
    const inside = await closeWith(how)
    const after = await active()

    step(`Design page › ${text}, closed with ${how}: focus goes back to the button`, inside && after === opener, `${opener} → ${after}`)
  }

  const removeLabel = await page.evaluate(() => [...document.querySelectorAll('main button[aria-label^="Remove"]')][0]?.getAttribute('aria-label'))
  const removeOpener = await pressOn(`main button[aria-label="${removeLabel}"]`)
  const removeInside = await closeWith('Cancel')
  const removeAfter = await active()

  step('Design page › Remove room, closed with Cancel: focus goes back to its button', removeInside && removeAfter === removeOpener, `${removeOpener} → ${removeAfter}`)

  // The library's layout chooser, by mouse and by keyboard.
  await page.goto(`${WEB}/library?house=minimalist`, { waitUntil: 'networkidle0' })
  await until(page, () => document.querySelectorAll('main button[data-room]').length > 0, { label: 'tiles' })
  const chooserOpener = await pressOn('main button[data-room="bedroom"]')

  await closeWith('X')
  const chooserAfter = await active()

  step('Library › layout chooser, closed with ✕: focus goes back to the room', chooserAfter === chooserOpener, `${chooserOpener} → ${chooserAfter}`)

  // Picking a layout by keyboard still reads it into a plan, which opens in the builder.
  const opener2 = await pressOn('main button[data-room="kitchen"]')

  await dialogOpen()
  await sleep(300)
  await page.focus('[role=dialog] button[data-layout="1"]')
  await page.keyboard.press('Enter')
  await until(page, () => /^\/build\/[0-9a-f-]{36}$/.test(location.pathname), { label: 'builder', timeout: 30000 })

  step('A layout picked by keyboard opens in the builder', !!opener2, page.url())
} catch (error) {
  step('Unexpected stop', false, String(error.message ?? error).split('\n')[0])
} finally {
  console.log(results.join('\n'))
  console.log('Browser console/network problems:', log.filter((l) => !/NS_BINDING_ABORTED|http 40[014]\] .*\/api\/(account|designs|rooms)/.test(l)).join('\n') || 'none')
  await browser.close()
}
