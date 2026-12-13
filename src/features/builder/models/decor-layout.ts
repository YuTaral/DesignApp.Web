import { ITEM_SHAPE } from "@/lib/constants"
import type { PieceItem } from "./piece-kit"

const accessories = {
  books: /^(stack of |coffee table )?books?$/i,
  vase: /^(flower )?vase( with flowers)?$|^flowers$/i,
  plant: /^(small |potted |indoor )?(plant|herbs)( on top)?$/i,
  lamp: /^(table|desk|bedside) lamp$/i,
  bowl: /^(fruit bowl|bowl of fruit|key bowl|tray)$/i,
  candles: /^candles?(sticks?)?$|^candlesticks?$/i,
  speaker: /^soundbar$/i,
  soap: /^(dish soap|soap dispenser|soap pump)$/i,
  monitor: /^(desktop computer with a monitor|monitor|computer monitor)$/i,
  keyboard: /^keyboard( and mouse)?$/i,
  towels: /^folded towels$/i,
  utensils: /^utensil holder$/i,
} as const

/** Modelled names only. Custom text is kept as entered for photo generation. */
export type Accessory = keyof typeof accessories

const kinds = Object.keys(accessories) as Accessory[]
type Placement = { kind: Accessory; x: number; z: number; scale: number }

/** Group props on the parent's local top in metres. Reserve the basin, monitor and keyboard zones before styling. */
export function surfaceLayout(item: PieceItem): Placement[] {
  const { width, depth, decorations, label, shape } = item

  if (!decorations?.length || item.kitchen || item.productId || width < 24 || depth < 20
    || !/table|desk|nightstand|sideboard|dresser|chest of drawers|cabinet|island|tv stand|vanity|sink|ottoman|console|worktop|washing machine|tumble dryer/i.test(label)
    || /shel[fv]|wardrobe|tall cabinet|display cabinet|bookcase|glass cabinet/i.test(label)) {
    return []
  }

  const w = width / 100
  const d = depth / 100
  const basin = /sink|vanity/i.test(label)
  const round = shape === ITEM_SHAPE.Cylinder || /round|oval/i.test(label)
  const office = /desk/i.test(label)
  const result: Placement[] = []
  const selected = kinds.filter((kind) => decorations.some((name) => accessories[kind].test(name.trim())))
  const props = selected.filter((kind) => !["monitor", "keyboard", "speaker"].includes(kind))

  if (basin) {
    // Keep accessories in the two rear corners, outside the basin and away from the tap.
    for (const [i, kind] of props.filter((k) => k === "soap" || k === "plant").entries()) {
      result.push({ kind, x: (i ? -1 : 1) * w * 0.39, z: -d * 0.27, scale: Math.min(0.65, w * 0.65, d) })
    }

    return result
  }

  if (office && w >= 0.74 && d >= 0.44) {
    const scale = Math.min(1, w / 1.15, d / 0.6)

    if (selected.includes("monitor")) {
      result.push({ kind: "monitor", x: 0, z: -d * 0.21, scale })
    }

    if (selected.includes("keyboard")) {
      result.push({ kind: "keyboard", x: 0, z: d * 0.2, scale })
    }
  }

  if (selected.includes("speaker") && w >= 0.85) {
    result.push({ kind: "speaker", x: 0, z: d * 0.19, scale: Math.min(1, w * 0.78) })
  }

  const reserved = result.length > 0
  const count = Math.min(props.length, reserved ? 2 : 3)
  const spacing = Math.min(0.46, w * (round ? 0.68 : 0.9) / Math.max(1, count))
  const scale = Math.min(1, spacing / 0.35, d / 0.39, reserved ? w / 1.65 : 1)

  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spacing
    const x = reserved ? (i ? -1 : 1) * w * 0.37 : offset

    result.push({ kind: props[i], x, z: reserved ? -d * 0.12 : (i % 2 ? -1 : 1) * d * 0.055, scale })
  }

  return result
}
