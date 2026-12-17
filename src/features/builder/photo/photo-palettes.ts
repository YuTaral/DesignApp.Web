import { ITEM_SHAPE, type ItemShape } from "@/lib/constants"
import type { Plan } from "../types"

/** Ordered as in the API's PhotoPalette: upholstery, cabinetry, accents and details. */
export type PhotoColors = readonly [string, string, string, string]
/** Named starting colors that the user can customize for an automatic design. */
export type PhotoPreset = { name: string; colors: PhotoColors }
/** Furniture palettes ordered by primary, secondary, accent and detail colors. */
export const PHOTO_PALETTES: PhotoPreset[] = [
  { name: "Warm linen", colors: ["#E1D2BF", "#AD805A", "#BC876E", "#49392F"] },
  { name: "Sage & oak", colors: ["#B3BDA7", "#C39F76", "#597665", "#51463C"] },
  { name: "Coastal blue", colors: ["#537B96", "#C6AE8D", "#DFE6E6", "#233F56"] },
  { name: "Terracotta", colors: ["#BA6949", "#EBC6A4", "#954F38", "#553934"] },
  { name: "Monochrome", colors: ["#DCDAD6", "#8B8D8E", "#51565D", "#252629"] },
  { name: "Forest & brass", colors: ["#486154", "#624632", "#DBC7A3", "#B49356"] },
  { name: "Midnight", colors: ["#485069", "#302F38", "#9E8596", "#C09773"] },
  { name: "Soft blush", colors: ["#E8D0CB", "#D0B498", "#B78585", "#72595A"] },
]

/** The colors in a fixed order, so palettes compare whichever color leads. */
const colorKey = (colors: readonly string[]) => colors.map((color) => color.toUpperCase()).sort().join()

/**
 * The named palette some colors came from: the one with the same four (in any order, since the user may swap which
 * one leads), else the one sharing the most, as the user may have changed some of them. Colors sharing none with any
 * palette came from none, and get an empty name.
 * @param colors - The four colors.
 * @returns That palette carrying these colors, and whether they are exactly a named palette's.
 */
export function presetOf(colors: PhotoColors): { preset: PhotoPreset; named: boolean } {
  const upper = colors.map((color) => color.toUpperCase()) as unknown as PhotoColors
  const exact = PHOTO_PALETTES.find((preset) => colorKey(preset.colors) === colorKey(upper))
  const shared = (preset: PhotoPreset) => preset.colors.filter((color) => upper.includes(color)).length
  const closest = exact ?? PHOTO_PALETTES.reduce((best, preset) => (shared(preset) > shared(best) ? preset : best))

  return { preset: { name: shared(closest) > 0 ? closest.name : "", colors: upper }, named: exact !== undefined }
}

/** Swap any selected finish with the primary without mutating the preset. */
export function promoteColor(colors: PhotoColors, index: number): PhotoColors {
  const next: [...PhotoColors] = [...colors]
  next[index] = colors[0]
  next[0] = colors[index]

  return next
}

// Keep the guide and the API's object descriptions in the same color roles.
const roles: Partial<Record<ItemShape, 0 | 1 | 2 | 3>> = {
  [ITEM_SHAPE.Sofa]: 0, [ITEM_SHAPE.Bed]: 0, [ITEM_SHAPE.Rounded]: 0,
  [ITEM_SHAPE.Box]: 1, [ITEM_SHAPE.WallBox]: 1, [ITEM_SHAPE.Table]: 1,
  [ITEM_SHAPE.Chair]: 2, [ITEM_SHAPE.Rug]: 2,
  [ITEM_SHAPE.Lamp]: 3, [ITEM_SHAPE.Picture]: 3, [ITEM_SHAPE.PendantLight]: 3, [ITEM_SHAPE.Chandelier]: 3,
}

/** Recolor only the generation guide. Never change the saved plan or uploaded product references. */
export function paletteGuide(plan: Plan, colors?: PhotoColors): Plan {
  if (!colors) {
    return plan
  }

  const items = plan.items.map((item) => {
    const role = roles[item.shape]

    return item.productId || role === undefined ? item : { ...item, color: colors[role] }
  })

  return { ...plan, items }
}
