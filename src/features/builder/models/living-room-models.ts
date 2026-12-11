import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { ITEM_FORM, ITEM_SHAPE } from "@/lib/constants"
import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { shade } from "../scene/floor-texture"
import { catalogDesign } from "../catalog/catalog-designs"
import type { Size } from "./model-parts"

type Product = Pick<PlanItem, "label" | "shape" | "form" | "style" | "color">

/** Adds a concentric, elliptical solid with the unit cylinder's flat ends. */
function disk(block: Block, w: number, d: number, h: number, y: number, look: THREE.Material, taper = 1) {
  const mesh = block(1, 1, 1, 0, y, 0, look, new THREE.CylinderGeometry(0.5, 0.5 * taper, 1, 40))

  mesh.scale.set(w, h, d)
  return mesh
}

/** Makes a contrasting finish for trim or the recess behind it. */
function contrast(color: string, factor: number) {
  return new THREE.MeshStandardMaterial({ color: shade(color, factor), roughness: 0.67 })
}

/** Models the patterned surface while preserving a rug's rectangular or elliptical outline. */
function rug(block: Block, { w, d, h }: Size, index: number, round: boolean, paint: THREE.Material, accent: THREE.Material) {
  const step = h * 0.10
  const top = h + step / 2

  if (round) {
    disk(block, w, d, h, h / 2, paint)
  } else {
    block(w, h, d, 0, h / 2, 0, paint)
  }

  if (index === 0 || index === 2) {
    for (const [scale, look, height] of [[0.92, accent, 1], [0.86, paint, 2], [0.80, accent, 3], [0.76, paint, 4]] as const) {
      if (round) {
        disk(block, w * scale, d * scale, step, top + step * height, look)
      } else {
        block(w * scale, step, d * scale, 0, top + step * height, 0, look)
      }
    }
  }

  if (index === 1 || index === 3) {
    const bands = index === 1 ? 5 : 17

    for (let band = 0; band < bands; band++) {
      const z = (band - (bands - 1) / 2) * d * 0.86 / bands
      const chord = round ? Math.sqrt(1 - (2 * z / d) ** 2) : 1

      block(w * chord * 0.9, step, d / bands * 0.41, 0, top, z, accent)
    }
  }

  if (index === 2 || index === 4) {
    const size = Math.min(w, d) * (index === 2 ? 0.11 : 0.31)
    const points = index === 2 ? [-1, 0, 1] : [0]

    for (const x of points) {
      for (const z of points) {
        block(size, step, size, x * w * 0.22, top + step * 5, z * d * 0.22, accent).rotation.y = Math.PI / 4
      }
    }

    if (index === 4) {
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) {
          block(size * 0.40, step, size * 0.40, x * w * 0.27, top, z * d * 0.27, accent).rotation.y = Math.PI / 4
        }
      }
    }
  }
}

/** Constructs a bookcase's shelf, drawer and divider layout. */
function bookcase(block: Block, { w, d, h }: Size, index: number, paint: THREE.Material, accent: THREE.Material) {
  const board = Math.min(w, d, h) * 0.11
  const count = index === 3 ? 3 : 4
  const bottom = index === 3 ? h * 0.30 : board

  if (index === 1 || index === 3 || index === 4) {
    block(w, h, board, 0, h / 2, (board - d) / 2, accent)
  }

  for (const side of [-1, 1]) {
    const support = block(board, h, index === 2 ? board : d, side * (w - board) / 2, h / 2, index === 2 ? d * 0.10 : 0, paint)

    if (index === 2) {
      support.rotation.x = -Math.atan2(d * 0.45, h)
    }
  }

  for (let level = 0; level < count; level++) {
    const fractions = index === 4 ? [0, 0.23, 0.64, 1] : []
    const range = h - bottom - board
    const fraction = fractions[level] ?? level / (count - 1)
    const y = bottom + range * fraction
    const depth = index === 2 ? d * (1 - 0.46 * level / (count - 1)) : d

    block(w, board, depth, 0, y, (depth - d) / 2, paint)

    if ((index === 1 || index === 4) && level < count - 1) {
      const next = fractions[level + 1] ?? (level + 1) / (count - 1)
      const bay = range * (next - fraction)

      block(board, bay, depth, index === 4 ? (level % 2 - 0.5) * w * 0.43 : 0, y + bay / 2, 0, paint)
    }
  }

  if (index === 3) {
    for (const row of [0.25, 0.75]) {
      block(w - 2 * board, bottom * 0.47, d, 0, bottom * row, 0, paint)
      block(w * 0.24, board * 0.40, board * 0.42, 0, bottom * row, d / 2, accent)
    }
  }
}

/** Models the seam, quilting or stacked construction of an ottoman or floor cushion. */
function cushion(block: Block, { w, d, h }: Size, index: number, round: boolean, paint: THREE.Material, accent: THREE.Material) {
  const slab = (width: number, depth: number, height: number, y: number, look: THREE.Material) =>
    round ? disk(block, width, depth, height, y, look, 0.96) : block(width, height, depth, 0, y, 0, look)

  slab(w * 0.96, d * 0.96, h * 0.53, h * 0.265, paint)
  slab(w, d, h * 0.09, h * 0.55, accent)

  if (index === 2) {
    const channelHeight = h * 0.43
    const channelDepth = d * 0.17
    const radius = Math.min(channelHeight, channelDepth) * 0.32

    for (let band = -2; band <= 2; band++) {
      const chord = round ? Math.sqrt(1 - (band * 0.36) ** 2) : 1
      const channelWidth = w * chord * 0.93

      block(channelWidth, channelHeight, channelDepth, 0, h * 0.785, band * d * 0.18, paint,
        new RoundedBoxGeometry(channelWidth, channelHeight, channelDepth, 3, radius))
    }
    return
  }

  slab(w * (index === 3 ? 0.88 : 0.98), d * (index === 3 ? 0.88 : 0.98), h * 0.42, h * 0.79, paint)

  if (index === 1 || index === 4) {
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const button = block(1, 1, 1, x * w * 0.23, h * 0.99, z * d * 0.23, accent, new THREE.SphereGeometry(0.5, 12, 8))

        button.scale.set(w * 0.055, h * 0.10, d * 0.055)
      }
    }
  }
}

/** Models a chair's structural back and seat while retaining rocking runners when selected. */
function chair(block: Block, item: Product, { w, d, h }: Size, index: number, paint: THREE.Material, accent: THREE.Material) {
  const seat = h * 0.50
  const post = Math.min(w, d, h) * 0.075
  const rise = h - seat

  block(w * 0.95, post * (index === 3 ? 2 : 1), d * 0.89, 0, seat, 0, paint)

  for (const side of [-1, 1]) {
    for (const depth of [-1, 1]) {
      block(post, seat, post, side * w * 0.37, seat / 2, depth * d * 0.34, accent).rotation.z = side * 0.08
    }

    if (/rocking/i.test(item.label)) {
      const points = [-0.5, -0.25, 0, 0.25, 0.5].map((z) => new THREE.Vector3(side * w * 0.36, post / 2 + post * z * z * 2, z * d))

      block(1, 1, 1, 0, 0, 0, paint, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, post * 0.37, 8, false))
    }

    if (index === 4) {
      block(post, rise * 0.52, post, side * w * 0.43, seat + rise * 0.26, d * 0.28, accent)
      block(post * 1.3, post, d * 0.77, side * w * 0.43, seat + rise * 0.50, -d * 0.05, paint)
    }
  }

  if (index === 2) {
    const shell = block(1, 1, 1, 0, seat + rise * 0.44, 0, paint.clone(), new THREE.CylinderGeometry(0.5, 0.39, 1, 36, 1, true, Math.PI * 0.42, Math.PI * 1.16))

    ;(shell.material as THREE.Material).side = THREE.DoubleSide
    shell.scale.set(w, rise * 0.93, d)
    return
  }

  if (index === 3) {
    block(w * 0.91, rise, post * 1.7, 0, seat + rise / 2, -d * 0.40, paint).rotation.x = -0.12
    return
  }

  for (let slat = -2; slat <= 2; slat++) {
    const x = slat * w * 0.18

    if (index === 0) {
      block(1, 1, 1, x, seat + rise / 2, -d * 0.39, accent, new THREE.CylinderGeometry(post * 0.27, post * 0.37, rise, 10))
    } else {
      block(post * (index === 1 ? 1.2 : 0.65), rise, post, x, seat + rise / 2, -d * 0.39, accent)
    }
  }

  block(w * 0.89, post, post * 1.45, 0, h - post / 2, -d * 0.39, paint)
}

/** Models the front and support of an inset fireplace, mantel or stove. */
function fireplace(block: Block, { w, d, h }: Size, index: number, paint: THREE.Material, accent: THREE.Material) {
  const base = h * [0.08, 0.12, 0.21, 0.17, 0.10][index]
  const opening = h * [0.62, 0.46, 0.62, 0.62, 0.65][index]
  const clear = w * [0.69, 0.93, 0.77, 0.62, 0.74][index]
  const jamb = (w - clear) / 2
  const firebox = new THREE.MeshStandardMaterial({ color: "#222122", roughness: 0.69 })

  if (index === 2) {
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        block(w * 0.14, base, d * 0.18, x * w * 0.32, base / 2, z * d * 0.33, accent)
      }
    }
  } else {
    block(w, base, d, 0, base / 2, 0, paint)
  }

  block(clear, opening, d * 0.2, 0, base + opening / 2, -d * 0.22, firebox)

  for (const side of [-1, 1]) {
    block(jamb, opening, d * 0.86, side * (clear + jamb) / 2, base + opening / 2, 0, paint)
  }

  block(w, h - base - opening, index === 1 ? d * 0.85 : d, 0, (h + base + opening) / 2, 0, paint)
  if (index === 4) {
    const arch = block(1, 1, 1, 0, base + opening * 0.68, d * 0.45, paint, new THREE.RingGeometry(0.43, 0.51, 40, 1, 0, Math.PI))

    arch.scale.set(clear, opening * 0.54, 1)
  }

  for (let log = -1; log <= 1; log++) {
    block(1, 1, 1, log * clear * 0.15, base + opening * 0.12, d * 0.17, accent,
      new THREE.CylinderGeometry(d * 0.05, d * 0.06, clear * 0.30, 8)).rotation.z = Math.PI * (0.32 + log * 0.11)
  }
}

/** Models weave, wire, lining, lid and handles from the basket preset. */
function basket(block: Block, { w, d, h }: Size, index: number, paint: THREE.Material, accent: THREE.Material) {
  const wire = index === 2
  const rim = h * 0.075
  const body = wire ? h * 0.94 : h * 0.9

  disk(block, w * 0.77, d * 0.77, rim, rim / 2, paint)
  for (let ring = 1; ring <= (wire ? 6 : 14); ring++) {
    const y = ring / (wire ? 6 : 14) * body
    const scale = 0.78 + 0.20 * y / body
    const loop = block(1, 1, 1, 0, y, 0, ring % 2 ? paint : accent, new THREE.TorusGeometry(0.5, (wire ? 0.010 : 0.022) * Math.min(1, h / Math.min(w, d)), 8, 40))

    loop.rotation.x = Math.PI / 2
    loop.scale.set(w * scale, d * scale, Math.min(w, d))
  }

  for (let spoke = 0; spoke < 20; spoke++) {
    const angle = spoke * Math.PI / 10

    block(w * 0.018, body, d * 0.018, Math.cos(angle) * w * 0.44, body / 2, Math.sin(angle) * d * 0.44, accent)
  }

  if (index === 1) {
    disk(block, w, d, rim * 0.62, h - rim * 0.85, paint)
  }

  if (index === 4) {
    const cloth = new THREE.MeshStandardMaterial({ color: "#e5d7c0", roughness: 0.95 })
    // Keep the lining inside the tapered weave below its folded rim.
    const lining = block(1, 1, 1, 0, body * 0.57, 0, cloth,
      new THREE.CylinderGeometry(0.47, 0.39, 1, 40, 1, true))
    const fold = block(1, 1, 1, 0, body, 0, cloth, new THREE.TorusGeometry(0.47, 0.025, 10, 48))

    cloth.side = THREE.DoubleSide
    lining.scale.set(w, body * 0.86, d)
    fold.rotation.x = Math.PI / 2
    fold.scale.set(w, d, h)
  }

  if (index === 0 || index === 1 || index === 3) {
    const positions = index === 1 ? [0] : [-1, 1]

    for (const side of positions) {
      const loop = block(1, 1, 1, side * w * 0.43, index === 1 ? h - rim * 0.38 : h - h * 0.13, 0, accent, new THREE.TorusGeometry(0.5, 0.12, 8, 24))

      loop.scale.set(w * 0.20, h * (index === 3 ? 0.29 : 0.19), d * 0.20)
    }
  }
}

/** Models the floor products whose construction is separate from the catalog-original geometry. */
export function livingFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)
  const originalBasket = item.shape === ITEM_SHAPE.Cylinder && !item.style && catalogDesign(item.label, "OpenBasket")?.family === "basket"

  if (originalBasket) {
    basket(block, size, -1, paint, contrast(item.color, 0.75))
    return true
  }

  if (!design || !["rug", "bookshelf", "padded", "chair", "fire", "basket", "column"].includes(design.family)) {
    return false
  }

  const { index } = design
  const { w, d, h } = size
  const accent = contrast(item.color, index % 2 ? 0.54 : 0.75)

  switch (design.family) {
    case "rug":
      rug(block, size, index, item.form === ITEM_FORM.Round, paint, accent)
      break
    case "bookshelf":
      bookcase(block, size, index, paint, accent)
      break
    case "padded":
      cushion(block, size, index, item.shape === ITEM_SHAPE.Cylinder, paint, accent)
      break
    case "chair":
      chair(block, item, size, index, paint, accent)
      break
    case "fire":
      fireplace(block, size, index, paint, accent)
      break
    case "basket":
      basket(block, size, index, paint, accent)
      break
    case "column": {
      const cap = h * (index === 0 ? 0.018 : 0.047)

      if (item.shape === ITEM_SHAPE.Cylinder) {
        disk(block, w * (index === 0 ? 1 : 0.88), d * (index === 0 ? 1 : 0.88), h - 2 * cap, h / 2, paint, index === 4 ? 1.13 : 1)
        for (const y of index === 3 ? [cap / 2, h * 0.32, h * 0.68, h - cap / 2] : [cap / 2, h - cap / 2]) {
          disk(block, w, d, cap, y, accent)
        }
      } else {
        if (index === 4) {
          const shaft = new THREE.CylinderGeometry(0.52, 0.68, h - 2 * cap, 4)
            .rotateY(Math.PI / 4).scale(w, 1, d)

          block(1, 1, 1, 0, h / 2, 0, paint, shaft)
        } else {
          block(w * 0.89, h, d * 0.89, 0, h / 2, 0, paint)
        }

        block(w, cap, d, 0, cap / 2, 0, accent)
        block(w * (index === 4 ? 0.80 : 1), cap, d * (index === 4 ? 0.80 : 1), 0, h - cap / 2, 0, accent)
      }

      if (index === 1 || index === 2) {
        const panels = index === 1 ? 12 : 4

        for (let panel = 0; panel < panels; panel++) {
          const turn = panel * Math.PI * 2 / panels
          const trim = block(w * (index === 1 ? 0.055 : 0.40), h * 0.82, d * 0.038, Math.sin(turn) * w * 0.447, h / 2, Math.cos(turn) * d * 0.447, accent)

          trim.rotation.y = turn
        }
      }
      break
    }
  }

  return true
}
