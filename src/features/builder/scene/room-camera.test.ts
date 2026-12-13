import { describe, expect, it } from "vitest"

import { BUILDER } from "@/lib/constants"
import { cornerProjection, middleProjection } from "./room-camera"

const framing = { stand: 5.15, slope: 1.19, aspect: 4 / 3, opening: { distance: 5.2, halfWidth: 3.25, below: 1.45, above: 1.45 } }

describe("straight-on room perspective", () => {
  it("reduces foreground magnification and preserves the far wall's framing", () => {
    const view = middleProjection(framing)
    const foreground = 3.5

    expect(view.stand).toBeGreaterThan(framing.stand)
    expect(view.stand * view.slope).toBeCloseTo(framing.stand * framing.slope)
    expect(view.stand / (view.stand - foreground)).toBeLessThan(framing.stand / (framing.stand - foreground))
  })

  it("fits the full image through narrow or low openings", () => {
    const { lensShift, openingFit } = BUILDER.scene

    for (const opening of [{ ...framing.opening, halfWidth: 0.4 }, { ...framing.opening, above: 0.35 }]) {
      const view = middleProjection({ ...framing, opening })
      const halfWidth = (view.stand - opening.distance) * view.slope

      expect(halfWidth).toBeLessThanOrEqual(opening.halfWidth * openingFit + 1e-10)
      expect(halfWidth * (1 + lensShift) / framing.aspect).toBeLessThanOrEqual(opening.below * openingFit + 1e-10)
      expect(halfWidth * (1 - lensShift) / framing.aspect).toBeLessThanOrEqual(opening.above * openingFit + 1e-10)
    }
  })

  it("retains the original perspective without a usable rear opening", () => {
    expect(middleProjection({ ...framing, opening: { ...framing.opening, halfWidth: 0 } })).toEqual({ stand: framing.stand, slope: framing.slope })
  })
})

describe("rectangular room corner perspective", () => {
  const corner = { ...framing, stand: 3.5, slope: 1, opening: { ...framing.opening, distance: 3.55, halfWidth: 2.05 } }

  it("uses a narrower lens behind the near wall and mirrors both corner options", () => {
    const left = cornerProjection(corner, Math.PI / 4)
    const right = cornerProjection(corner, -Math.PI / 4)

    expect(left.stand).toBeGreaterThan(corner.opening.distance)
    expect(left.slope).toBeLessThan(corner.slope)
    expect(right).toEqual({ ...left, turn: -left.turn })
  })

  it("fits even the most oblique ray through the rear wall opening", () => {
    const narrow = { ...corner, opening: { ...corner.opening, above: 0.4, halfWidth: 0.52 } }
    const view = cornerProjection(narrow, Math.PI / 4)
    const outside = view.stand - narrow.opening.distance
    const through = outside * Math.cos(view.turn) / Math.cos(view.turn * 2)
    const { lensShift, inset } = BUILDER.scene

    expect(outside * Math.tan(view.turn * 2)).toBeLessThan(2 * narrow.opening.halfWidth - inset)
    expect(through * view.slope * (1 + lensShift) / narrow.aspect).toBeLessThan(narrow.opening.below)
    expect(through * view.slope * (1 - lensShift) / narrow.aspect).toBeLessThan(narrow.opening.above)
  })

  it("uses the original lens for irregular rooms and tilted views", () => {
    const closed = { ...corner, opening: { ...corner.opening, halfWidth: 0 } }

    expect(cornerProjection(closed, Math.PI / 4)).toEqual({ stand: closed.stand, slope: closed.slope, turn: Math.PI / 4 })
  })
})
