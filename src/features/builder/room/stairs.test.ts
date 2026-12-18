import { describe, expect, it } from "vitest"

import { ITEM_FORM } from "@/lib/constants"
import { stairCount, stairLayout, stairwellOf } from "./stairs"

describe("Staircases", () => {
  it("has as many steps as keep each rise near 18 cm, and at least three", () => {
    expect(stairCount(280)).toBe(16)
    expect(stairCount(20)).toBe(3)
  })

  it("climbs a straight run to the full height, the bottom step at the front", () => {
    const { treads, rise } = stairLayout(ITEM_FORM.Standard, 90, 300, 280)

    expect(treads).toHaveLength(16)
    expect(treads[0].y).toBeGreaterThan(treads[15].y)
    expect(treads[15].top).toBeCloseTo(280)
    expect(rise).toBeCloseTo(17.5)
    expect(treads.reduce((sum, t) => sum + t.depth, 0)).toBeCloseTo(300)
  })

  it("keeps every step of an L and a U inside its footprint and ends at the full height", () => {
    for (const form of [ITEM_FORM.LTurn, ITEM_FORM.UTurn]) {
      const { treads } = stairLayout(form, 200, 240, 280)

      expect(treads).toHaveLength(16)
      expect(treads.at(-1)?.top).toBeCloseTo(280)

      for (const t of treads) {
        expect(t.x - t.width / 2).toBeGreaterThanOrEqual(-100.001)
        expect(t.x + t.width / 2).toBeLessThanOrEqual(100.001)
        expect(t.y - t.depth / 2).toBeGreaterThanOrEqual(-120.001)
        expect(t.y + t.depth / 2).toBeLessThanOrEqual(120.001)
      }
    }
  })

  it("winds a spiral round once, a wedge per step", () => {
    const { wedges, radius, treads } = stairLayout(ITEM_FORM.Spiral, 160, 160, 280)

    expect(treads).toHaveLength(0)
    expect(wedges).toHaveLength(16)
    expect(radius).toBe(80)
    expect(wedges.at(-1)?.top).toBeCloseTo(280)
  })

  it("puts the stairwell where the staircase stands, turned with it", () => {
    expect(stairwellOf({ x: 100, y: 200, width: 90, depth: 300, rotation: 0 })).toEqual({ x: 55, y: 50, width: 90, depth: 300 })
    expect(stairwellOf({ x: 100, y: 200, width: 90, depth: 300, rotation: 90 })).toEqual({ x: -50, y: 155, width: 300, depth: 90 })
  })
})
