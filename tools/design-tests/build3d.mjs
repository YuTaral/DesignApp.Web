// Builds rooms by hand in the room builder (the plans in a script, saved with the builder's own save), then saves each
// plan's 3D view (the guide a photo is made from) for checking. Free: no AI. Usage: node build3d.mjs <plans.js> <out>
import fs from 'node:fs'
import { launch, WEB } from '../../e2e/ff.mjs'

const [script, out] = process.argv.slice(2)
const source = fs.readFileSync(script, 'utf-8')
const { browser, page } = await launch()

try {
  fs.mkdirSync(out, { recursive: true })
  await page.goto(WEB, { waitUntil: 'networkidle0' })
  const made = JSON.parse(await page.evaluate(`(async () => { ${source.replace(/\nJSON\.stringify\(made\)\s*$/, '\nreturn JSON.stringify(made)')} })()`))

  for (const [n, plan] of made.entries()) {
    console.log(plan.name, plan.id, plan.status, plan.error)
    const png = await page.evaluate(async (id) => {
      const m = await import('/src/features/builder/scene/scene-3d.ts')
      const saved = await (await fetch(`/api/plans/${id}`)).json()
      const blob = await m.renderGuide(saved)

      return Array.from(new Uint8Array(await blob.arrayBuffer()))
    }, plan.id)

    fs.writeFileSync(`${out}/kitchen${n + 1}-3d.png`, Buffer.from(png))
  }

  fs.writeFileSync(`${out}/plans.json`, JSON.stringify(made, null, 2))
} finally {
  await browser.close()
}
