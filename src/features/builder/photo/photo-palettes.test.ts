import { expect, it } from "vitest"
import { ITEM_SHAPE } from "@/lib/constants"
import type { Plan } from "../types"
import { paletteGuide, PHOTO_PALETTES, presetOf, promoteColor, type PhotoColors } from "./photo-palettes"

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

it("finds the palette of a photo's colors, whichever leads, and the closest one once a color was changed", () => {
  const forest = PHOTO_PALETTES.find((preset) => preset.name === "Forest & brass")!
  const swapped = promoteColor(forest.colors, 2).map((color) => color.toLowerCase()) as unknown as PhotoColors
  const named = presetOf(swapped)
  const changed = presetOf(["#123456", ...forest.colors.slice(1)] as unknown as PhotoColors)

  expect(named).toEqual({ preset: { name: forest.name, colors: promoteColor(forest.colors, 2) }, named: true })
  expect(changed.named).toBe(false)
  expect(changed.preset.name).toBe(forest.name)
  expect(changed.preset.colors[0]).toBe("#123456")
})

it("names no palette for colors that share none with any", () => {
  const custom: PhotoColors = ["#111111", "#222222", "#333333", "#444444"]

  expect(presetOf(custom)).toEqual({ preset: { name: "", colors: custom }, named: false })
})
