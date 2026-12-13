import * as THREE from "three"

import { BUILDER } from "@/lib/constants"
import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { atCorners, disk, drawPreset, rod, rounded, trimLooks, type Size, type WallSize } from "./model-parts"
import { plantModel } from "./plant-3d"

type Product = Pick<PlanItem, "label" | "style" | "color" | "width" | "depth" | "height" | "decorations">
type Looks = {
  paint: THREE.Material; dark: THREE.Material; wood: THREE.Material; metal: THREE.Material; black: THREE.Material
  white: THREE.Material; cane: THREE.Material; soil: THREE.Material
}

/** The materials the office constructions share, for a product of a color. */
function looksFor(color: string, paint: THREE.Material): Looks {
  return {
    paint,
    ...trimLooks(color),
    wood: new THREE.MeshStandardMaterial({ color: "#B8864B", roughness: 0.65 }),
    metal: new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, metalness: 0.7, roughness: 0.3 }),
    cane: new THREE.MeshStandardMaterial({ color: "#D9BF8C", roughness: 0.85 }),
    soil: new THREE.MeshStandardMaterial({ color: BUILDER.scene.plant.soil, roughness: 1 }),
  }
}

/** The four sides of an upright frame, `border` wide, around a middle point. */
function frame(block: Block, w: number, h: number, border: number, depth: number, x: number, y: number, z: number, look: THREE.Material) {
  for (const side of [-1, 1]) {
    block(border, h, depth, x + side * (w - border) / 2, y, z, look)
    block(w - 2 * border, border, depth, x, y + side * (h - border) / 2, z, look)
  }
}

/** A flat arch-topped panel, standing with its foot at `bottom`. */
function arch(block: Block, w: number, h: number, depth: number, x: number, bottom: number, z: number, look: THREE.Material) {
  const half = w / 2
  const rise = Math.min(half, h * 0.4)
  const shape = new THREE.Shape()

  shape.moveTo(-half, 0)
  shape.lineTo(half, 0)
  shape.lineTo(half, h - rise)
  shape.absellipse(0, h - rise, half, rise, 0, Math.PI, false, 0)
  shape.lineTo(-half, 0)
  block(1, 1, 1, x, bottom, z - depth / 2, look, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }))
}

/** A row of books standing on a shelf, filling part of its width. */
function books(block: Block, x: number, y: number, z: number, width: number, height: number, depth: number, looks: Looks) {
  const colors = [looks.dark, looks.white, looks.black]

  for (let n = 0; n * 0.035 < width; n++) {
    const tall = height * (0.75 + 0.1 * (n % 3))

    block(0.028, tall, depth, x - width / 2 + n * 0.035 + 0.014, y + tall / 2, z, colors[n % 3])
  }
}

/** A standing desk: its top on lifting columns, a C-frame or four legs. */
function standingDesk(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const top = 0.035
  const shelf = index === 4 ? 0.14 : 0
  const desk = h - shelf - top

  rounded(block, w, top, d, 0, desk + top / 2, 0, 0.008, looks.paint)

  if (index === 2) {
    atCorners((side, end) => {
      block(0.05, desk, 0.05, side * (w / 2 - 0.06), desk / 2, end * (d / 2 - 0.06), looks.black)
    })
    block(w - 0.12, 0.05, 0.03, 0, desk * 0.3, -d / 2 + 0.06, looks.black)
  } else {
    for (const side of [-1, 1]) {
      const x = side * w * 0.38
      const z = index === 1 ? -d * 0.34 : 0

      block(0.09, 0.035, d * 0.82, x, 0.018, 0, looks.black)
      block(0.085, desk * 0.58, 0.07, x, desk * 0.29, z, looks.black)
      block(0.062, desk * 0.46, 0.05, x, desk * 0.77, z, looks.metal)
      block(0.06, 0.03, d * 0.7, x, desk - 0.015, 0, looks.black)
    }
    block(w * 0.76, 0.05, 0.03, 0, desk - 0.06, index === 1 ? -d * 0.34 : 0, looks.black)
    block(0.14, 0.025, 0.05, w * 0.28, desk - 0.015, d / 2 - 0.03, looks.black)
  }

  if (index === 3) {
    block(w * 0.5, 0.09, d * 0.7, 0, desk - 0.045, 0, looks.paint)
    block(w * 0.47, 0.07, 0.016, 0, desk - 0.047, d * 0.35 + 0.008, looks.paint)
    block(w * 0.16, 0.012, 0.02, 0, desk - 0.04, d * 0.35 + 0.02, looks.metal)
  } else if (index === 4) {
    for (const side of [-1, 0, 1]) {
      block(0.025, shelf - 0.025, d * 0.24, side * w * 0.36, desk + top + (shelf - 0.025) / 2, -d * 0.34, looks.paint)
    }
    rounded(block, w * 0.8, 0.025, d * 0.28, 0, h - 0.0125, -d * 0.34, 0.006, looks.paint)
  }
}

/** A filing cabinet or drawer unit: its drawers, pulls, top and base. */
function filing(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const drawers = /four-drawer/i.test(item.label) ? 4 : /drawer unit/i.test(item.label) ? 3 : 2
  const base = index === 3 ? h * 0.14 : index === 4 ? 0.08 : 0.04
  const top = index === 3 ? 0.035 : 0.012
  const body = h - base - top
  const front = d / 2

  rounded(block, w, body, d - 0.02, 0, base + body / 2, -0.01, 0.01, looks.paint)

  if (index === 3) {
    rounded(block, w + 0.02, top, d, 0, h - top / 2, 0, 0.006, looks.wood)

    atCorners((side, end) => {
      rod(block, [side * (w / 2 - 0.05), base, end * (d / 2 - 0.06)], [side * (w / 2 - 0.035), 0, end * (d / 2 - 0.045)], 0.018, looks.wood)
    })
  } else {
    block(w, top, d - 0.02, 0, h - top / 2, -0.01, looks.paint)

    if (index === 4) {
      atCorners((side, end) => {
        disk(block, 0.06, 0.03, 0.06, side * (w / 2 - 0.05), 0.03, end * (d / 2 - 0.07), looks.black).rotation.z = Math.PI / 2
        block(0.012, 0.025, 0.012, side * (w / 2 - 0.05), base - 0.0125, end * (d / 2 - 0.07), looks.metal)
      })
    } else {
      block(w * 0.92, base, d - 0.08, 0, base / 2, -0.04, looks.dark)
    }
  }

  const each = body / drawers

  for (let n = 0; n < drawers; n++) {
    const y = base + each * (n + 0.5)

    block(w - 0.014, each - 0.01, 0.016, 0, y, front - 0.012, looks.paint)
    block(w - 0.014, 0.006, 0.004, 0, y + each / 2 - 0.002, front - 0.003, looks.black)

    if (index === 1) {
      frame(block, w * 0.3, 0.05, 0.007, 0.008, 0, y + each * 0.2, front, looks.metal)
      block(w * 0.26, 0.032, 0.004, 0, y + each * 0.2, front - 0.002, looks.white)
      rounded(block, w * 0.28, 0.035, 0.028, 0, y - each * 0.08, front + 0.01, 0.012, looks.metal)
    } else if (index === 2) {
      block(w * 0.62, 0.028, 0.006, 0, y + each / 2 - 0.028, front - 0.002, looks.black)
    } else if (index === 3) {
      disk(block, 0.035, 0.025, 0.035, 0, y, front + 0.008, looks.wood).rotation.x = Math.PI / 2
    } else {
      block(w * (index === 4 ? 0.78 : 0.5), 0.016, 0.028, 0, y + each * 0.26, front + 0.008, index === 4 ? looks.black : looks.metal)
    }
  }
}

/** One folding leaf of a room divider screen, `leaf` wide, in the chosen infill. */
function screenLeaf(block: Block, leaf: number, h: number, index: number, looks: Looks) {
  const foot = 0.07
  const body = h - foot
  const middle = foot + body / 2
  const border = 0.035

  for (const side of [-1, 1]) {
    block(0.03, foot, 0.03, side * (leaf / 2 - 0.03), foot / 2, 0, looks.dark)
  }

  if (index === 4) {
    arch(block, leaf - 0.012, body, 0.028, 0, foot, 0, looks.dark)
    arch(block, leaf - 0.075, body - 0.065, 0.036, 0, foot + 0.032, 0, looks.paint)

    return
  }

  frame(block, leaf - 0.012, body, border, 0.032, 0, middle, 0, index === 0 ? looks.dark : looks.paint)

  if (index === 0) {
    rounded(block, leaf - 0.012 - 2 * border, body - 2 * border, 0.022, 0, middle, 0, 0.006, looks.paint)
  } else if (index === 1) {
    const slats = Math.round(body / 0.09)

    for (let n = 1; n < slats; n++) {
      const slat = block(leaf - 0.08, 0.055, 0.012, 0, foot + (body * n) / slats, 0, looks.paint)

      slat.rotation.x = -0.5
    }
  } else if (index === 2) {
    block(leaf - 0.08, body - 0.07, 0.006, 0, middle, 0, looks.white)

    for (let row = 1; row < 7; row++) {
      block(leaf - 0.08, 0.012, 0.022, 0, foot + (body * row) / 7, 0, looks.paint)
    }
    block(0.012, body - 0.07, 0.022, 0, middle, 0, looks.paint)
  } else {
    block(leaf - 0.08, body * 0.62, 0.008, 0, foot + body * 0.65, 0, looks.cane)
    block(leaf - 0.08, body * 0.3, 0.022, 0, foot + body * 0.18, 0, looks.paint)

    for (let n = -3; n <= 3; n++) {
      block(0.006, body * 0.62, 0.012, (n * (leaf - 0.08)) / 7.5, foot + body * 0.65, 0, looks.dark)
    }
    for (let row = 0; row < 14; row++) {
      block(leaf - 0.08, 0.006, 0.012, 0, foot + body * (0.36 + row * 0.043), 0, looks.dark)
    }
  }
}

/** A folding screen: three leaves standing in a zigzag. */
function screen(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const leaf = w / 3
  const turn = Math.min(0.4, Math.max(0.16, d * 3))

  for (let n = -1; n <= 1; n++) {
    const angle = n === 0 ? -turn : turn
    const pivot = new THREE.Matrix4().makeTranslation(n * leaf * Math.cos(turn), 0, 0).multiply(new THREE.Matrix4().makeRotationY(angle))
    /** A block of this leaf, turned with it. */
    const folded: Block = (bw, bh, bd, x, y, z, look, geometry) => {
      const mesh = block(bw, bh, bd, x, y, z, look, geometry)

      mesh.position.applyMatrix4(pivot)
      mesh.quaternion.premultiply(new THREE.Quaternion().setFromRotationMatrix(pivot))

      return mesh
    }

    screenLeaf(folded, leaf, h, index, looks)
  }
}

/** An open shelving divider: shelves seen through from both sides. */
function shelfDivider(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const board = 0.03
  const rows = 4
  const metal = index === 2
  const base = index === 3 ? h * 0.34 : 0.06
  const each = (h - base - board) / (index === 3 ? 3 : rows)
  const count = index === 3 ? 3 : rows

  for (const side of [-1, 1]) {
    if (metal) {
      for (const end of [-1, 1]) {
        block(0.025, h, 0.025, side * (w / 2 - 0.0125), h / 2, end * (d / 2 - 0.0125), looks.black)
      }
    } else if (index === 4) {
      block(board, h * 0.8, d, side * (w - board) / 2, h * 0.4, 0, looks.paint)
    } else {
      block(board, h, d, side * (w - board) / 2, h / 2, 0, looks.paint)
    }
  }

  for (let row = 0; row <= count; row++) {
    const y = base + each * row + board / 2

    if (index !== 4 || row < count) {
      block(w - (metal ? 0 : 2 * board), board, d, 0, y, 0, looks.paint)
    }

    if (row < count) {
      const offsets = index === 1 ? [row % 2 ? 0.2 : -0.14] : index === 0 || index === 3 ? [-1 / 6, 1 / 6] : []

      for (const offset of offsets) {
        block(board, each - board, d, w * offset, y + each / 2, 0, looks.paint)
      }

      if (item.decorations?.includes("books")) {
        books(block, -w * (row % 2 ? 0.28 : -0.28), y + board / 2, 0, w * 0.18, Math.min(0.24, each * 0.65), d * 0.55, looks)
      }
    }
  }

  if (index === 3) {
    for (const side of [-1, 1]) {
      block(w / 2 - 0.012, base - 0.07, d + 0.006, side * w / 4, 0.06 + (base - 0.06) / 2, 0, looks.paint)
      block(0.014, 0.1, 0.014, side * 0.04, base * 0.6, d / 2 + 0.012, looks.metal)
    }
  } else if (index === 4) {
    const crown = new THREE.Shape()
    const rise = h * 0.2

    crown.absellipse(0, 0, w / 2, rise, 0, Math.PI, false, 0)
    crown.absellipse(0, 0, w / 2 - board, rise - board, Math.PI, 0, true, 0)
    block(1, 1, 1, 0, h - rise, -d / 2, looks.paint, new THREE.ExtrudeGeometry(crown, { depth: d, bevelEnabled: false }))
  }
}

/** A planter divider: a trough with tall plants, plain, on a frame, with a trellis or in two tiers. */
function planterDivider(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const legs = index === 2 ? h * 0.3 : index === 3 ? h * 0.2 : 0
  const box = index === 4 ? h * 0.24 : h * 0.34
  const top = legs + box

  /** Plants growing out of the soil of a trough whose rim is at `y`, their own pots sunk out of sight. */
  const planted = (y: number, z: number, across: number, tall: number, seed: number, soil: number) => {
    // The plant model's pot takes 28% of its height, up to its own limit: that much is added and sunk into the trough.
    const sunk = Math.min(BUILDER.scene.plant.pot, (tall * 0.28) / 0.72)

    block(w - 0.05, 0.008, soil - 0.05, 0, y + 0.002, z, looks.soil)

    for (let n = 0; n < 4; n++) {
      const x = -w / 2 + (w * (n + 0.5)) / 4
      const raised: Block = (bw, bh, bd, px, py, pz, look, geometry) => block(bw, bh, bd, px + x, py + y - sunk, pz + z, look, geometry)

      plantModel(raised, { width: across, height: tall + sunk, depth: across }, item.color === "#C9A27E" ? "#4F6B3A" : item.color, seed + n)
    }
  }

  if (index === 4) {
    for (const [z, rim] of [[-d * 0.25, h * 0.46], [d * 0.25, h * 0.24]]) {
      rounded(block, w, rim, d * 0.48, 0, rim / 2, z, 0.012, looks.paint)
      planted(rim, z, Math.min(0.28, d * 0.7), h - h * 0.46, z < 0 ? 3 : 9, d * 0.48)
    }

    return
  }

  rounded(block, w, box, d, 0, legs + box / 2, 0, index === 1 ? 0.006 : 0.02, looks.paint)

  if (index === 2) {
    atCorners((side, end) => {
      block(0.022, legs + box * 0.8, 0.022, side * (w / 2 + 0.006), (legs + box * 0.8) / 2, end * (d / 2 + 0.006), looks.black)
    })
    block(w, 0.02, 0.02, 0, 0.06, 0, looks.black)
  } else if (index === 3) {
    atCorners((side, end) => {
      rod(block, [side * (w / 2 - 0.08), legs, end * (d / 2 - 0.07)], [side * (w / 2 - 0.04), 0, end * (d / 2 - 0.04)], 0.022, looks.wood)
    })
  }

  if (index === 1) {
    for (let n = 0; n <= 6; n++) {
      block(0.022, h - top, 0.022, -w / 2 + 0.02 + ((w - 0.04) * n) / 6, top + (h - top) / 2, -d * 0.3, looks.paint)
    }
    for (let row = 1; row <= 3; row++) {
      block(w, 0.022, 0.022, 0, top + ((h - top) * row) / 3 - 0.011, -d * 0.3, looks.paint)
    }
    planted(top, 0, Math.min(0.26, d * 0.7), (h - top) * 0.55, 5, d)
  } else {
    planted(top, 0, Math.min(0.32, d * 0.9), h - top, 7, d)
  }
}

/** A pinboard: cork in a frame, bare, in tiles or arched. */
function pinboard(block: Block, item: Product, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const y = bottom + h / 2
  const depth = Math.max(d, 0.02)
  // A cork board's color is its frame's, so its face is cork's own; a pinboard's color is its cork.
  const cork = /cork board/i.test(item.label) ? new THREE.MeshStandardMaterial({ color: "#C9A27E", roughness: 0.95 }) : looks.paint

  if (index === 4) {
    arch(block, w, h, depth, 0, bottom, depth / 2, looks.wood)
    arch(block, w - 0.07, h - 0.07, depth, 0, bottom + 0.035, depth / 2 + 0.004, cork)
  } else if (index === 3) {
    const columns = 3

    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < 2; row++) {
        block(w / columns - 0.025, h / 2 - 0.025, depth, -w / 2 + (w * (column + 0.5)) / columns, bottom + (h * (row + 0.5)) / 2, depth / 2, cork)
      }
    }
  } else {
    block(w, h, depth, 0, y, depth / 2, cork)

    if (index !== 2) {
      frame(block, w, h, index === 0 ? 0.045 : 0.018, depth + 0.012, 0, y, (depth + 0.012) / 2, index === 0 ? looks.wood : looks.metal)
    }
  }
}

/** A whiteboard or glass writing board with its frame, tray or standoffs. */
function whiteboard(block: Block, item: Product, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const y = bottom + h / 2
  const depth = Math.max(d, 0.02)
  const gap = index === 4 ? 0.03 : 0
  const face = new THREE.MeshStandardMaterial({ color: /glass/i.test(item.label) ? "#E4EFEF" : "#FAFAF8", roughness: 0.08, metalness: 0.1 })

  block(w, h, depth, 0, y, gap + depth / 2, face)

  if (index === 4) {
    atCorners((side, end) => {
      disk(block, 0.04, gap + depth + 0.012, 0.04, side * (w / 2 - 0.06), y + end * (h / 2 - 0.06), (gap + depth + 0.012) / 2, looks.metal)
        .rotation.x = Math.PI / 2
    })
  } else if (index !== 1) {
    const border = index === 0 ? 0.022 : index === 2 ? 0.05 : 0.032
    const look = index === 0 ? looks.metal : index === 2 ? looks.wood : looks.black

    frame(block, w, h, border, depth + 0.012, 0, y, (depth + 0.012) / 2, look)
  }

  if (index === 0 || index === 2) {
    block(w * (index === 0 ? 0.9 : 1), 0.02, 0.07, 0, bottom + 0.01, depth + 0.035, index === 0 ? looks.metal : looks.wood)

    for (let pen = 0; pen < 3; pen++) {
      rod(block, [-w * 0.18 + pen * 0.16, bottom + 0.033, depth + 0.045], [-w * 0.18 + pen * 0.16 + 0.11, bottom + 0.033, depth + 0.045], 0.011,
        pen === 1 ? looks.dark : looks.black)
    }
  }
}

/** A set of wall shelves: boards on brackets, cubes, staggered, framed or on pipes. */
function wallShelves(block: Block, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const board = 0.028
  const levels = [bottom + board / 2, bottom + h / 2, bottom + h - board / 2]

  if (index === 1) {
    const [cw, ch] = [w / 2, h / 2]

    for (const [column, row] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = -w / 2 + cw * (column + 0.5)
      const y = bottom + ch * (row + 0.5)

      frame(block, cw - 0.012, ch - 0.012, board, d, x, y, d / 2, looks.paint)
    }

    return
  }

  for (const [n, y] of levels.entries()) {
    const wide = index === 2 ? w * 0.66 : w
    const x = index === 2 ? (n % 2 ? 1 : -1) * w * 0.17 : 0

    block(wide, board, d, x, y, d / 2, looks.paint)

    for (const side of [-1, 1]) {
      const at = x + side * wide * 0.38

      if (index === 0) {
        block(0.016, 0.02, d * 0.8, at, y - board / 2 - 0.01, d * 0.4, looks.black)
        block(0.016, 0.11, 0.018, at, y - board / 2 - 0.055, 0.009, looks.black)
        rod(block, [at, y - board / 2 - 0.1, 0.012], [at, y - board / 2 - 0.02, d * 0.65], 0.007, looks.black)
      } else if (index === 4) {
        rod(block, [at, y - 0.035, 0], [at, y - 0.035, d * 0.9], 0.018, looks.black)
        disk(block, 0.07, 0.012, 0.07, at, y - 0.035, 0.006, looks.black).rotation.x = Math.PI / 2
      }
    }
  }

  for (const side of [-1, 1]) {
    if (index === 3) {
      for (const z of [0.012, d - 0.012]) {
        block(0.018, h + 0.06, 0.018, side * (w / 2 + 0.009), bottom + h / 2, z, looks.black)
      }
      block(0.018, 0.018, d, side * (w / 2 + 0.009), bottom + h + 0.021, d / 2, looks.black)
    } else if (index === 4) {
      rod(block, [side * w * 0.38, bottom - 0.035, d * 0.9], [side * w * 0.38, bottom + h - 0.035, d * 0.9], 0.012, looks.black)
    }
  }
}

/** A ladder shelf leaning at the wall, with open boards, a drawer, a desk or boxes. */
function ladderShelf(block: Block, { w, d, h, bottom }: WallSize, index: number, looks: Looks) {
  const boards = 5
  const rail = index === 1 ? looks.black : looks.paint

  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.018)

    if (index === 4) {
      block(0.028, h, 0.028, x, bottom + h / 2, 0.014, rail)
    }
    rod(block, [x, bottom, d - 0.018], [x, bottom + h, 0.02], 0.018, rail)
  }

  for (let n = 0; n < boards; n++) {
    const y = bottom + h * (0.08 + (0.84 * n) / (boards - 1))
    const depth = Math.max(0.12, d * (1 - (0.7 * n) / (boards - 1)))
    const deep = index === 3 && n === 2 ? d * 1.25 : depth

    block(w - 0.05, 0.024, deep, 0, y, deep / 2, looks.paint)

    if (index === 4) {
      frame(block, w - 0.05, 0.075, 0.018, deep, 0, y + 0.03, deep / 2, looks.paint)
    } else if (index === 2 && n === 0) {
      block(w - 0.06, h * 0.1, deep * 0.94, 0, y + h * 0.058, deep * 0.47, looks.paint)
      block(w * 0.28, 0.014, 0.022, 0, y + h * 0.07, deep * 0.94 + 0.008, looks.metal)
    }
  }
}

/** Models the home office's standing desk, filing and floor dividers in their chosen construction. */
export function officeFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const looks = looksFor(item.color, paint)

  return drawPreset(item, {
    officeStandingDesk: (index) => standingDesk(block, size, index, looks),
    officeFiling: (index) => filing(block, item, size, index, looks),
    officeScreen: (index) => screen(block, size, index, looks),
    officeShelfDivider: (index) => shelfDivider(block, item, size, index, looks),
    officePlanterDivider: (index) => planterDivider(block, item, size, index, looks),
  })
}

/** Models the home office's boards and wall shelving in their chosen construction. */
export function officeWallPreset(block: Block, item: Product, size: WallSize, paint: THREE.Material) {
  const looks = looksFor(item.color, paint)

  return drawPreset(item, {
    officePinboard: (index) => pinboard(block, item, size, index, looks),
    officeWhiteboard: (index) => whiteboard(block, item, size, index, looks),
    officeShelves: (index) => wallShelves(block, size, index, looks),
    officeLadder: (index) => ladderShelf(block, size, index, looks),
  })
}
