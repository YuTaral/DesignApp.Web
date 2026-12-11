import { describe, expect, it } from "vitest"

import { ITEM_SHAPE, PANORAMA } from "@/lib/constants"
import { panoramaSpot, panoramaStartYaw } from "./panorama-spot"
import { contains, rectangle } from "../room/room-outline"
import type { PlanItem } from "../types"

/** A standing object of a size at a place. */
const standing = (x: number, y: number, width: number, depth: number, shape: PlanItem["shape"] = ITEM_SHAPE.Box) =>
  ({ shape, x, y, width, depth, height: 80, rotation: 0, wall: null, elevation: 0 }) as PlanItem

describe("the 360° camera's spot", () => {
  it("stands in the middle of an empty room", () => {
    expect(panoramaSpot({ outline: rectangle(4, 4), items: [] })).toEqual({ x: 200, y: 200 })
  })

  it("steps away from furniture in the middle, but not from a rug", () => {
    const table = panoramaSpot({ outline: rectangle(4, 4), items: [standing(200, 200, 120, 120)] })
    const rug = panoramaSpot({ outline: rectangle(4, 4), items: [standing(200, 200, 120, 120, ITEM_SHAPE.Rug)] })

    expect(table).not.toEqual({ x: 200, y: 200 })
    expect(rug).toEqual({ x: 200, y: 200 })
  })

  it("keeps away from the walls of an L-shaped room", () => {
    const lShaped = { outline: [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 300 }, { x: 200, y: 300 }, { x: 200, y: 500 }, { x: 0, y: 500 }], items: [] }
    const spot = panoramaSpot(lShaped)

    expect(contains(lShaped, spot.x, spot.y)).toBe(true)
    expect(contains(lShaped, spot.x + PANORAMA.wallGap, spot.y)).toBe(true)
    expect(contains(lShaped, spot.x, spot.y + PANORAMA.wallGap)).toBe(true)
  })
})

describe("where the 360° view starts", () => {
  const spot = { x: 200, y: 200 }

  it("looks at the back wall in an empty room", () => {
    expect(panoramaStartYaw({ items: [] }, spot)).toBe(0)
  })

  it("turns towards the furniture, but no further than the limit", () => {
    const right = panoramaStartYaw({ items: [standing(350, 150, 100, 100)] }, spot)
    const behind = panoramaStartYaw({ items: [standing(200, 380, 200, 100)] }, spot)

    expect(right).toBeGreaterThan(0)
    expect(Math.abs(right)).toBeLessThanOrEqual(PANORAMA.maxStartYaw)
    expect(Math.abs(behind)).toBeLessThanOrEqual(PANORAMA.maxStartYaw)
  })
})
