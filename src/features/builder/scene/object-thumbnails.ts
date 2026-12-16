import { BUILDER } from "@/lib/constants"
import type { CatalogObject, Plan, PlanItem } from "../types"
import { inVariation, isWallShape, itemOf, withParts } from "../room/builder-store"
import { ObjectPreview } from "./object-preview"

/** The pictures drawn so far, by what they show. */
const drawn = new Map<string, string>()

/** The pictures waiting to be drawn, one per frame. */
const waiting: (() => void)[] = []

/** The viewer that draws them all, kept only while there is something to draw (browsers allow few WebGL contexts). */
let viewer: ObjectPreview | null = null
let release = 0

/**
 * A catalog object's picture in 3D, as the add page first shows it. Drawn once and remembered.
 * @param object - The catalog object.
 * @param plan - The room, for its ceiling and fittings.
 * @returns The picture as a data URL, or null where the browser can't draw in 3D.
 */
export function objectThumbnail(object: CatalogObject, plan: Plan): Promise<string | null> {
  const key = JSON.stringify([object, plan.height, plan.finish])

  return new Promise((resolve) => {
    waiting.push(() => {
      resolve(draw(key, object, plan))
    })
    if (waiting.length === 1) {
      requestAnimationFrame(next)
    }
  })
}

/** Draws the first picture waiting, and leaves the rest to the following frames so the page stays responsive. */
function next() {
  waiting[0]()
  waiting.shift()
  clearTimeout(release)

  if (waiting.length > 0) {
    requestAnimationFrame(next)
  } else {
    release = window.setTimeout(() => {
      viewer?.dispose()
      viewer = null
    }, BUILDER.thumbnail.releaseAfter)
  }
}

/** One picture, from the memory or drawn now. */
function draw(key: string, object: CatalogObject, plan: Plan) {
  const known = drawn.get(key)

  if (known) {
    return known
  }

  try {
    const canvas = viewer?.canvas ?? document.createElement("canvas")
    const first = object.variants[0]
    const base = itemOf(first ? inVariation(object, first) : object, plan)
    const wall = isWallShape(base.shape) ? 0 : null
    const item: PlanItem = withParts({ ...base, x: 0, y: 0, wall, elevation: wall === null ? 0 : (first ?? object).elevation, style: base.style ?? null })

    if (!viewer) {
      viewer = new ObjectPreview(canvas, () => {})
      viewer.resize(BUILDER.thumbnail.size, BUILDER.thumbnail.size)
    }

    const picture = viewer.snapshot(plan, item)

    drawn.set(key, picture)

    return picture
  } catch {
    return null
  }
}
