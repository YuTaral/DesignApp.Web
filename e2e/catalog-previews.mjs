// Run from the Web repo against the local Visual Studio F5 session.
// node e2e/catalog-previews.mjs LivingRoom --out=<folder> [--baseline=<approved folder>]
// Pass --cases=<JSON list of product/variant/style IDs> and --placement for focused photo guides.
import fs from 'node:fs/promises'
import path from 'node:path'
import { launch, WEB, ARGS, SHOTS } from './ff.mjs'

const room = ARGS[0] ?? 'LivingRoom'
const flag = (name) => process.argv.find((arg) => arg.startsWith('--' + name + '='))?.split('=').slice(1).join('=')
const out = path.resolve(flag('out') ?? path.join(SHOTS, 'catalog', room))
const baselineDir = flag('baseline')
const casesFile = flag('cases')
const withPlacement = process.argv.includes('--placement')
const selected = casesFile ? JSON.parse(await fs.readFile(casesFile, 'utf8')) : null

if (selected && (!Array.isArray(selected) || selected.length === 0 || selected.some((item) => typeof item !== 'string')
  || new Set(selected).size !== selected.length)) {
  throw new Error('Provide a non-empty JSON list of unique catalog case IDs.')
}

if (baselineDir && (selected || withPlacement)) {
  throw new Error('A baseline compares the complete isolated catalog.')
}

if (baselineDir && path.resolve(baselineDir) === out) {
  throw new Error('Use different folders for the approved baseline and the new capture.')
}

const baseline = baselineDir ? JSON.parse(await fs.readFile(path.join(baselineDir, 'report.json'), 'utf8')) : null

if (baseline && baseline.room !== room) {
  throw new Error('The approved baseline is for a different room.')
}

await fs.mkdir(out, { recursive: true })
const { browser, page } = await launch()

try {
  await page.goto(WEB, { waitUntil: 'domcontentloaded' })
  const products = await page.evaluate(async ({ room, selected, withPlacement }) => {
    const { ObjectPreview } = await import('/src/features/builder/scene/object-preview.ts')
    const { createPlan } = await import('/src/features/builder/api.ts')
    const { inVariation, isWallShape, itemOf, withParts } = await import('/src/features/builder/room/builder-store.ts')
    const { catalogDesigns } = await import('/src/features/builder/catalog/catalog-designs.ts')
    const { OBJECT_STYLES } = await import('/src/lib/constants.ts')
    const reply = await fetch('/api/builder/catalog/' + encodeURIComponent(room))

    if (!reply.ok) {
      throw new Error('Catalog request failed with status ' + reply.status)
    }

    const catalog = await reply.json()
    const plan = await createPlan({
      roomType: room, width: 5.6, length: 5.2, height: 2.8,
      wallColor: '#E2DFD6', floorColor: '#BB9673', floorType: 'Wood', furnish: false,
    }, 'Fake')

    if (plan.aiMode !== 'Fake' || !Array.isArray(catalog) || catalog.length === 0) {
      throw new Error('Expected a non-empty local catalog and a fake-AI plan.')
    }

    const source = document.createElement('canvas')
    const preview = new ObjectPreview(source, () => {}, withPlacement)
    const selection = selected ? new Set(selected) : null
    const tileWidth = 238
    const tileHeight = 178
    const header = 38
    const footer = 24
    const tile = document.createElement('canvas')

    tile.width = tileWidth
    tile.height = tileHeight
    const tileContext = tile.getContext('2d', { willReadFrequently: true })

    preview.resize(tileWidth, tileHeight)

    // Each product is rendered in one call so the temporary WebGL drawing is copied before the browser clears it.
    globalThis.captureCatalogProduct = async (position) => {
      const object = catalog[position]

      if (selection && !selected.some((name) => name.startsWith(object.key + '/'))) {
        return null
      }

      const columns = Math.max(...object.variants.map((variant) => 1 + (catalogDesigns(variant.label)?.length ?? 0)))
      const rowHeight = tileHeight + footer
      const sheet = document.createElement('canvas')

      sheet.width = columns * tileWidth
      sheet.height = header + object.variants.length * rowHeight
      const context = sheet.getContext('2d')
      const entries = []

      context.fillStyle = '#f9f8f6'
      context.fillRect(0, 0, sheet.width, sheet.height)
      context.fillStyle = '#292824'
      context.font = 'bold 19px sans-serif'
      context.fillText(object.label, 14, 25)

      for (const [row, variant] of object.variants.entries()) {
        const choices = catalogDesigns(variant.label) ?? []

        if (['LivingRoom', 'Kitchen', 'Bedroom'].includes(room) && choices.length !== 5) {
          throw new Error(object.key + '/' + variant.key + ' must offer five construction presets.')
        }

        for (const [column, style] of [null, ...choices].entries()) {
          const id = object.key + '/' + variant.key + '/' + (style ?? 'Original')

          if (selection && !selection.has(id)) {
            continue
          }

          const chosen = inVariation(object, variant)
          const item = withParts({
            ...itemOf(chosen, plan), x: 0, y: 0, wall: isWallShape(chosen.shape) ? 0 : null,
            elevation: variant.elevation ?? 0, style,
          })
          const x = column * tileWidth
          const y = header + row * rowHeight

          preview.show(plan, item)
          tileContext.clearRect(0, 0, tileWidth, tileHeight)
          tileContext.drawImage(source, 0, 0, tileWidth, tileHeight)
          const { data } = tileContext.getImageData(0, 0, tileWidth, tileHeight)
          let opaque = 0
          let touchesEdge = false

          for (let pixel = 0; pixel < tileWidth * tileHeight; pixel++) {
            if (data[pixel * 4 + 3] < 180) {
              continue
            }

            opaque++
            const across = pixel % tileWidth
            const down = Math.floor(pixel / tileWidth)

            touchesEdge ||= across === 0 || across === tileWidth - 1 || down === 0 || down === tileHeight - 1
          }

          context.fillStyle = '#edeae4'
          context.fillRect(x + 1, y + 1, tileWidth - 2, tileHeight - 2)
          context.drawImage(tile, x, y)
          context.fillStyle = '#24231f'
          context.font = '12px sans-serif'
          context.fillText(column === 0 ? variant.name + ' · Original' : OBJECT_STYLES[style], x + 7, y + tileHeight + 16, tileWidth - 14)
          const digest = await crypto.subtle.digest('SHA-256', data)
          const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')

          entries.push({ variant: variant.key, style, hash, opaque, touchesEdge, row, column })
        }
      }

      return { key: object.key, entries, png: sheet.toDataURL('image/png').split(',')[1] }
    }

    return catalog.length
  }, { room, selected, withPlacement })
  const sheets = []
  const errors = []
  const identical = []
  const previous = new Map((baseline?.sheets ?? []).flatMap(({ key, entries }) =>
    entries.map((entry) => [key + '/' + entry.variant + '/' + entry.style, entry.hash])))
  const changed = []
  const pending = new Set(selected)

  for (let index = 0; index < products; index++) {
    const product = await page.evaluate((position) => globalThis.captureCatalogProduct(position), index)

    if (!product) {
      continue
    }

    const { key, entries, png } = product
    const seen = new Map()

    for (const { variant, style, hash, opaque, touchesEdge } of entries) {
      const name = key + '/' + variant + '/' + (style ?? 'original')
      pending.delete(key + '/' + variant + '/' + (style ?? 'Original'))
      const compareKey = key + '/' + variant + '/' + style
      const match = seen.get(variant + '/' + hash)

      if (opaque < 3 || (!withPlacement && touchesEdge)) {
        errors.push({ name, reason: opaque < 3 ? 'empty preview' : 'opaque pixels at the frame edge' })
      }

      if (match) {
        identical.push({ name, matches: match })
      }

      seen.set(variant + '/' + hash, name)

      if (baseline && previous.get(compareKey) !== hash) {
        changed.push(name)
      }

      previous.delete(compareKey)
    }

    const file = String(index + 1).padStart(2, '0') + '-' + key + '.png'

    await fs.writeFile(path.join(out, file), Buffer.from(png, 'base64'))
    sheets.push({ key, file, entries })
    console.log(key + ' · ' + entries.length + ' previews')
  }

  if (pending.size > 0) {
    throw new Error('Unmatched catalog case IDs: ' + Array.from(pending).join(', '))
  }

  const removed = Array.from(previous.keys())
  const report = { room, products: sheets.length, previews: sheets.reduce((sum, sheet) => sum + sheet.entries.length, 0), errors, identical, changed, removed, sheets }

  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
  console.log(report.previews + ' previews, ' + errors.length + ' render failures, ' + identical.length + ' identical pairs.')

  if (baseline) {
    console.log(changed.length + ' changed or new previews, ' + removed.length + ' removed.')
  }

  if (errors.length || identical.length || changed.length || removed.length) {
    process.exitCode = 1
  }
} finally {
  await browser.close()
}
