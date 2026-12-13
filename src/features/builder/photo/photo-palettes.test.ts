import { expect, it } from "vitest"
import { ITEM_SHAPE } from "@/lib/constants"
import type { Plan } from "../types"
import { paletteGuide, PHOTO_PALETTES, promoteColor } from "./photo-palettes"

it("keeps the original plan, architecture and uploaded products when preparing each palette", () => {
  const original = "#012345"
  const shapes = [ITEM_SHAPE.Sofa, ITEM_SHAPE.Table, ITEM_SHAPE.Rug, ITEM_SHAPE.Lamp, ITEM_SHAPE.WallZone, ITEM_SHAPE.Chair]
  const plan = { items: shapes.map(shape => ({ shape, color: original, productId: shape === ITEM_SHAPE.Chair ? "upload" : null })) } as Plan

  expect(paletteGuide(plan)).toBe(plan)
  for (const { colors } of PHOTO_PALETTES) {
    expect(colors.every(color => /^#[0-9A-F]{6}$/.test(color))).toBe(true)
    expect(paletteGuide(plan, colors).items.map(item => item.color)).toEqual([...colors, original, original])
    expect(plan.items.every(item => item.color === original)).toBe(true)
  }
})

it("leads with the named hue and swaps each swatch reversibly", () => {
  expect(PHOTO_PALETTES.find(p => p.name === "Terracotta")?.colors[0]).toBe("#BA6949")
  expect(PHOTO_PALETTES.find(p => p.name === "Coastal blue")?.colors[0]).toBe("#537B96")
  for (const { colors } of PHOTO_PALETTES) {
    const original = [...colors]
    colors.forEach((color, index) => {
      const result = promoteColor(colors, index)
      expect(result[0]).toBe(color)
      expect(result[index]).toBe(original[0])
      expect(promoteColor(result, index)).toEqual(original)
      expect(colors).toEqual(original)
    })
  }
})
