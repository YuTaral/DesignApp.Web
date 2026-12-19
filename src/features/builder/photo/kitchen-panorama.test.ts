import { describe, expect, it } from "vitest"
import { ITEM_SHAPE, PHOTO_STYLE, SHEEN, TIME_OF_DAY, WORKTOP } from "@/lib/constants"
import type { Plan, PlanItem } from "../types"
import { styledKitchenPanorama } from "./kitchen-panorama"

const colors = ["#B3BDA7", "#C39F76", "#597665", "#51463C"] as const
const island = { label: "kitchen island", shape: ITEM_SHAPE.Box, x: 200, y: 245, width: 180, depth: 90, height: 90, worktop: WORKTOP.start } as PlanItem
const pendant = { label: "pendant", shape: ITEM_SHAPE.PendantLight, x: 200, y: 245 } as PlanItem
const plan = { items: [island, pendant], finish: { timeOfDay: TIME_OF_DAY.Midday } } as Plan

describe("styled kitchen panorama", () => {
  it("applies Modern Sage & oak without changing island geometry or the plan", () => {
    const scene = styledKitchenPanorama(plan, PHOTO_STYLE.Modern, colors)

    expect(scene.items[0]).toMatchObject({
      x: 200, y: 245, width: 180, depth: 90, height: 90, color: colors[0], sheen: SHEEN.Satin,
      worktop: { material: "oak", color: colors[1] },
    })
    expect(scene.items[1].color).toBe(colors[2])
    expect(plan.items[0].worktop).toBe(WORKTOP.start)
  })

  it("changes the materials with the style and keeps the selected colors", () => {
    const scene = styledKitchenPanorama(plan, PHOTO_STYLE.Industrial, colors)

    expect(scene.items[0].worktop).toMatchObject({ material: "concrete", color: colors[1] })
    expect(scene.items[0].color).toBe(colors[0])
  })
})
