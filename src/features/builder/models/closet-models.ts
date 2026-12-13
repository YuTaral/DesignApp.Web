import * as THREE from "three"

import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { surface } from "../scene/look-3d"
import { rounded, across, atCorners, disk, drawPreset, knob, rod, trimLooks, type Size } from "./model-parts"

type Product = Pick<PlanItem, "label" | "style" | "color" | "decorations">
type Looks = ReturnType<typeof trimLooks> & { paint: THREE.Material }

/** A wire shelf: a rim of two rods along its length and thin wires across its depth. */
function wireShelf(block: Block, from: number, to: number, y: number, d: number, look: THREE.Material) {
  for (const edge of [-1, 1]) {
    rod(block, [from, y, edge * (d / 2 - 0.02)], [to, y, edge * (d / 2 - 0.02)], 0.006, look)
  }

  across(to - from - 0.02, Math.max(3, Math.round((to - from) / 0.05)), (x) => {
    rod(block, [(from + to) / 2 + x, y, -d / 2 + 0.02], [(from + to) / 2 + x, y, d / 2 - 0.02], 0.003, look)
  })
}

/** Open shelving with a hanging rail: one bay of shelves beside a bay for hanging clothes. */
function railUnit(block: Block, { w, d, h }: Size, index: number, rails: number, looks: Looks, decorations: string[]) {
  const shelfW = Math.min(0.6, w * 0.32)
  const split = w / 2 - shelfW
  const tiers = Math.max(3, Math.round(h / 0.38))
  const postX = [-w / 2 + 0.02, split, w / 2 - 0.02]
  const frame = index === 1 ? looks.black : looks.metal
  const board = index === 0 ? looks.paint : looks.wood
  /** A flat shelf board across a stretch of the width. */
  const plank = (from: number, to: number, y: number) => block(to - from, 0.024, d, (from + to) / 2, y, 0, board)

  if (index === 0) {
    for (const x of [-w / 2 + 0.011, split, w / 2 - 0.011]) {
      block(0.022, h, d, x, h / 2, 0, looks.paint)
    }

    plank(-w / 2, w / 2, h - 0.012)
  } else if (index === 3) {
    for (const x of [-w / 2 + 0.03, split, w / 2 - 0.03]) {
      block(0.025, h, 0.008, x, h / 2, -d / 2 + 0.004, looks.black)
    }

    plank(-w / 2, split, h - 0.012)
  } else {
    const radius = index === 1 ? 0.016 : 0.013
    const foot = index === 4 ? 0.07 : 0

    for (const x of postX) {
      for (const z of [-1, 1]) {
        rod(block, [x, foot, z * (d / 2 - 0.03)], [x, h, z * (d / 2 - 0.03)], radius, frame)
      }
    }

    for (const z of [-1, 1]) {
      rod(block, [-w / 2 + 0.02, h - 0.01, z * (d / 2 - 0.03)], [w / 2 - 0.02, h - 0.01, z * (d / 2 - 0.03)], radius * 0.8, frame)
    }

    if (index === 4) {
      for (const x of [-w / 2 + 0.02, split, w / 2 - 0.02]) {
        rod(block, [x, foot, -d / 2 + 0.03], [x, foot, d / 2 - 0.03], radius, frame)
        atCorners((_, end) => disk(block, 0.045, 0.045, 0.045, x, 0.023, end * (d / 2 - 0.03), looks.black))
      }
    }
  }

  for (let n = 0; n < tiers; n++) {
    const y = 0.1 + ((h - 0.34) * n) / (tiers - 1)

    // Folded knitwear sits directly on alternating shelves and leaves the top rail clear.
    if (n % 2 === 0 && n < tiers - 1 && shelfW > 0.21 && h > 1 && decorations.includes("folded sweaters")) {
      for (let layer = 0; layer < 2; layer++) {
        const wool = surface(layer ? "#CEC1AC" : "#6F8177", "wool", null)

        rounded(block, shelfW * 0.74, 0.058, d * 0.74, split + shelfW / 2, y + 0.041 + layer * 0.058, 0, 0.022, wool)
      }
    }

    if (index === 2) {
      wireShelf(block, split, w / 2 - 0.02, y, d, looks.white)
    } else {
      plank(split + 0.01, w / 2 - 0.01, y)
    }

    if (index === 3) {
      for (const x of [split + 0.04, w / 2 - 0.04]) {
        rod(block, [x, y - 0.015, -d / 2 + 0.01], [x, y - 0.015, d / 2 - 0.04], 0.006, looks.black)
        rod(block, [x, y - 0.13, -d / 2 + 0.01], [x, y - 0.015, d / 2 * 0.5], 0.006, looks.black)
      }
    }
  }

  if (index === 2) {
    wireShelf(block, -w / 2 + 0.02, split, h - 0.02, d, looks.white)
  } else if (index !== 0 && index !== 3) {
    plank(-w / 2 + 0.01, split - 0.01, h - 0.02)
  }

  for (let rail = 0; rail < rails; rail++) {
    const y = rail === 0 ? h - 0.22 : h * 0.5

    rod(block, [-w / 2 + 0.02, y, 0], [split - 0.01, y, 0], 0.016, frame)

    if (decorations.includes("hanging clothes") && w - shelfW > 0.3 && h > 1.2) {
      const colors = ["#444B50", "#C5A885", "#EAE4D9", "#8B989A", "#767269"]
      const length = Math.min(0.82, (rails === 1 ? h : h / 2) - 0.36)

      for (const [i, color] of colors.entries()) {
        const x = -w / 2 + (w - shelfW) * (0.18 + i * 0.14)
        const fabric = surface(color, "linen", null)
        const coat = block(1, 1, 1, x, y - 0.09 - length / 2, 0, fabric, new THREE.CylinderGeometry(0.4, 0.5, 1, 12))

        coat.scale.set(Math.min(0.068, (w - shelfW) * 0.12), length, d * 0.86)
        rod(block, [x, y, 0], [x, y - 0.1, 0], 0.006, frame)
      }
    }

    if (index === 3) {
      for (const x of [-w / 2 + 0.04, split - 0.04]) {
        rod(block, [x, y, -d / 2 + 0.01], [x, y, 0], 0.01, looks.black)
      }
    }
  }
}

/** A dressing island with its top: wood, or thin glass over the drawers. */
function islandTop(block: Block, { w, d, h }: Size, glass: boolean, looks: Looks) {
  if (glass) {
    block(w, 0.02, d, 0, h - 0.01, 0, looks.mirror)
  } else {
    block(w + 0.02, 0.04, d + 0.02, 0, h - 0.02, 0, looks.paint)
  }
}

/** A dressing island: drawers in the chosen construction under its top. */
function island(block: Block, size: Size, index: number, glass: boolean, looks: Looks) {
  const { w, d, h } = size
  const top = h - (glass ? 0.02 : 0.04)
  const front = d / 2

  if (index === 4) {
    const drawer = 0.17

    block(w - 0.04, drawer, d - 0.04, 0, top - drawer / 2, 0, looks.paint)
    atCorners((x, z) => rod(block, [x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05)], [x * (w / 2 - 0.045), top - drawer, z * (d / 2 - 0.045)], 0.016, looks.paint))
    block(w - 0.12, 0.02, d - 0.12, 0, 0.14, 0, looks.paint)

    for (const x of [-1, 1]) {
      block(w / 2 - 0.035, drawer - 0.02, 0.012, x * (w / 4), top - drawer / 2, front - 0.014, looks.dark)
      block(w / 2 - 0.045, drawer - 0.03, 0.012, x * (w / 4), top - drawer / 2, front - 0.008, looks.paint)
      knob(block, 0.028, x * (w / 4), top - drawer / 2, front - 0.002, looks.black)
    }
  } else if (index === 3) {
    const plinth = 0.08
    const drawers = 0.3
    const bay = top - plinth - drawers

    for (const x of [-1, 1]) {
      block(0.022, top - plinth, d, x * (w / 2 - 0.011), plinth + (top - plinth) / 2, 0, looks.paint)
    }

    block(w, plinth, d - 0.05, 0, plinth / 2, 0, looks.dark)
    block(w, 0.012, d, 0, plinth + 0.006, 0, looks.paint)
    block(w, 0.02, d * 0.7, 0, plinth + bay / 2, -d * 0.15, looks.paint)
    block(w - 0.04, bay, 0.012, 0, plinth + bay / 2, -d / 2 + 0.006, looks.dark)
    block(w - 0.04, drawers, d - 0.02, 0, top - drawers / 2, 0, looks.paint)

    for (const x of [-1, 1]) {
      block(w / 2 - 0.03, drawers - 0.03, 0.014, x * (w / 4), top - drawers / 2, front + 0.002, looks.paint)
      knob(block, 0.028, x * (w / 4), top - drawers / 2, front + 0.01, looks.black)
    }
  } else {
    const plinth = 0.08
    const rows = top - plinth > 0.6 ? 3 : 2
    const row = (top - plinth - 0.03) / rows

    block(w, top - plinth, d, 0, plinth + (top - plinth) / 2, 0, looks.paint)
    block(w - 0.05, plinth, d - 0.05, 0, plinth / 2, 0, looks.dark)
    block(w - 0.03, top - plinth - 0.02, 0.008, 0, plinth + (top - plinth) / 2, front + 0.002, looks.dark)

    for (let n = 0; n < rows; n++) {
      const y = plinth + 0.015 + row * (n + 0.5)

      block(w - 0.04, row - 0.008, 0.016, 0, y, front + 0.008, looks.paint)

      if (index === 0) {
        block(w - 0.12, 0.012, 0.004, 0, y + row / 2 - 0.03, front + 0.017, looks.dark)
      } else if (index === 1) {
        block(w - 0.14, row - 0.07, 0.006, 0, y, front + 0.019, looks.dark)
        block(w - 0.17, row - 0.1, 0.008, 0, y, front + 0.021, looks.paint)
        knob(block, 0.03, 0, y, front + 0.016, looks.black)
      } else {
        rod(block, [-w * 0.2, y + row * 0.2, front + 0.035], [w * 0.2, y + row * 0.2, front + 0.035], 0.007, looks.metal)

        for (const x of [-1, 1]) {
          rod(block, [x * w * 0.2, y + row * 0.2, front + 0.016], [x * w * 0.2, y + row * 0.2, front + 0.035], 0.005, looks.metal)
        }
      }
    }
  }

  islandTop(block, size, glass, looks)
}

/** Shoe shelving: shelves in the chosen construction. */
function shoeShelves(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const tiers = Math.max(2, Math.round(h / 0.3))
  const side = w / 2 - 0.011
  const tilt = 0.32

  if (index < 3) {
    for (const x of [-side, side]) {
      block(0.022, h, d, x, h / 2, 0, looks.paint)
    }
  } else {
    const radius = index === 3 ? 0.012 : 0.016

    atCorners((x, z) => {
      rod(block, [x * (w / 2 - 0.02), 0, z * (d / 2 - 0.02)], [x * (w / 2 - 0.02), h, z * (d / 2 - 0.02)], radius, index === 3 ? looks.metal : looks.black)
    })
  }

  if (index === 1) {
    const columns = Math.max(2, Math.round(w / 0.3))

    for (let n = 1; n < columns; n++) {
      block(0.018, h - 0.03, d, -w / 2 + (w * n) / columns, h / 2, 0, looks.paint)
    }
  }

  for (let n = 0; n < tiers; n++) {
    const y = 0.05 + ((h - 0.07) * n) / (tiers - 1)

    if (index === 0 && n < tiers - 1) {
      const lower = y + 0.02 - (Math.sin(tilt) * d) / 2

      block(w - 0.03, 0.02, d, 0, y + 0.02, 0, looks.paint).rotation.x = tilt
      block(w - 0.03, 0.035, 0.012, 0, lower + 0.012, (Math.cos(tilt) * d) / 2, looks.paint)
    } else if (index === 2) {
      across(d, 3, (z) => block(w - 0.03, 0.02, d / 3 - 0.02, 0, y, z, looks.wood))
    } else if (index === 3) {
      wireShelf(block, -w / 2 + 0.02, w / 2 - 0.02, y, d, looks.metal)
    } else if (index === 4) {
      for (const [z, lift] of [[-d * 0.18, 0.035], [d * 0.28, 0]]) {
        rod(block, [-w / 2 + 0.02, y + lift, z], [w / 2 - 0.02, y + lift, z], 0.01, looks.black)
      }

      for (const x of [-1, 1]) {
        rod(block, [x * (w / 2 - 0.02), y, -d / 2 + 0.02], [x * (w / 2 - 0.02), y, d / 2 - 0.02], 0.01, looks.black)
      }
    } else {
      block(w - 0.03, 0.024, d, 0, y + (index === 0 ? 0.02 : 0), 0, looks.paint)
    }
  }
}

/** Models the walk-in closet's hanging rail units, dressing islands and shoe shelving in their chosen construction. */
export function closetFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const looks = { paint, ...trimLooks(item.color) }
  const rails = /rails/i.test(item.label) ? 2 : 1
  const glass = /glass top/i.test(item.label)

  return drawPreset(item, {
    closetRail: (index) => railUnit(block, size, index, rails, looks, item.decorations ?? []),
    closetIsland: (index) => island(block, size, index, glass, looks),
    closetShoes: (index) => shoeShelves(block, size, index, looks),
  })
}
