import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { CABINET_FRONTS, HANDLE_STYLE, ITEM_SHAPE, KITCHEN_SINK, KITCHEN_TAP } from "@/lib/constants"
import type { PlanItem, RoomFittings } from "../types"
import { cabinetFront } from "./cabinet-3d"
import type { Block, CabinetModelFittings } from "./cabinet-3d"
import { catalogDesign } from "../catalog/catalog-designs"
import { shade } from "../scene/floor-texture"
import { tableTopForm } from "../room/table-top"
import { tabletopGeometry } from "./table-top-3d"
import type { Size } from "./model-parts"

type Product = Pick<PlanItem, "label" | "style" | "shape" | "form" | "color" | "width" | "depth">

/** Applies a selected cabinet or sink construction to this object while keeping the room finish elsewhere. */
export function kitchenFittings(item: Pick<PlanItem, "label" | "style" | "shape">, room: RoomFittings): CabinetModelFittings | null {
  const design = catalogDesign(item.label, item.style)
  const glass = item.shape === ITEM_SHAPE.WallBox && /^glass-front upper cabinets$/i.test(item.label)
  const butler = /(butler|belfast) sink/i.test(item.label)
  const sink = butler ? KITCHEN_SINK.Farmhouse : room.sink

  if (design?.family === "kitchenCabinet") {
    const { Slab, Shaker, Fluted } = CABINET_FRONTS
    const { Bar, Knob, EdgePull, Handleless, CupPull } = HANDLE_STYLE

    return { ...room, glassUppers: glass || room.glassUppers, longBar: design.index === 0,
      fronts: [Slab, Shaker, Fluted, Slab, Shaker][design.index],
      handles: [Bar, Knob, EdgePull, Handleless, CupPull][design.index] }
  }

  if (design?.family === "kitchenSink") {
    const { Gooseneck, Bridge, PullDown } = KITCHEN_TAP

    return { ...room, sink, tap: [Gooseneck, Bridge, PullDown, Gooseneck, PullDown][design.index] }
  }

  return glass || butler ? { ...room, sink, glassUppers: glass || room.glassUppers } : null
}

function tube(block: Block, thickness: number, from: THREE.Vector3, to: THREE.Vector3, paint: THREE.Material) {
  const direction = to.clone().sub(from)
  const middle = from.clone().lerp(to, 0.5)
  const mesh = block(1, 1, 1, middle.x, middle.y, middle.z, paint,
    new THREE.CylinderGeometry(thickness / 2, thickness / 2, direction.length(), 12))

  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
}

function disc(block: Block, w: number, d: number, h: number, x: number, y: number, z: number, paint: THREE.Material) {
  const mesh = block(1, 1, 1, x, y, z, paint, new THREE.CylinderGeometry(0.5, 0.5, h, 36))

  mesh.scale.set(w, 1, d)
  return mesh
}

function rounded(block: Block, w: number, d: number, h: number, x: number, y: number, z: number, paint: THREE.Material) {
  return block(w, h, d, x, y, z, paint, new RoundedBoxGeometry(w, h, d, 3, Math.min(w, d, h) * 0.36))
}

function table(block: Block, { w, d, h }: Size, index: number, form: PlanItem["form"], paint: THREE.Material, metal: THREE.Material) {
  const thick = Math.min(0.045, h * 0.10)
  const legs = h - thick
  const post = Math.min(w, d) * 0.083
  const x = w * 0.29
  const z = d * 0.28

  const outline = tabletopGeometry(form, w, d, thick)

  if (outline) {
    block(w, thick, d, 0, h - thick / 2, 0, paint, outline)
  } else {
    rounded(block, w, d, thick, 0, h - thick / 2, 0, paint)
  }

  if (index === 2 || index === 4) {
    for (const center of index === 2 ? [0] : [-w * 0.24, w * 0.24]) {
      const width = index === 2 ? w * 0.52 : w * 0.31

      disc(block, width, d * 0.58, thick, center, thick / 2, 0, index === 2 ? metal : paint)
      disc(block, Math.min(width, d) * 0.34, d * 0.20, legs, center, legs / 2, 0, paint)
    }
    return
  }

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const finish = index === 3 ? metal : paint
      const start = new THREE.Vector3(side * x, post / 2, end * z)
      const stop = new THREE.Vector3(side * x, legs, (index === 1 ? -end : end) * z)

      if (index === 1) {
        tube(block, post, start, stop, finish)
      } else {
        block(post, legs, post, stop.x, legs / 2, stop.z, finish)
      }
    }
    block(post, post, 2 * z + post, side * x, index === 3 ? post / 2 : legs - post / 2, 0, index === 3 ? metal : paint)
  }

  if (index === 0 || index === 1) {
    block(2 * x, post, post, 0, index === 0 ? legs - post / 2 : legs * 0.55, index === 0 ? z : 0, paint)
  }
}

function chair(block: Block, { w, d, h }: Size, item: Product, index: number, paint: THREE.Material, accent: THREE.Material) {
  const seat = h * 0.52
  const rail = Math.min(w, d) * 0.072
  const back = -d * 0.34
  const rise = h - seat
  const arm = /armchair/i.test(item.label)
  const folding = /folding/i.test(item.label)

  rounded(block, w * 0.91, d * 0.83, seat * (index === 3 ? 0.17 : 0.095), 0, seat, 0, paint)
  for (const side of [-1, 1]) {
    const x = side * w * 0.36

    for (const z of [-1, 1]) {
      tube(block, rail, new THREE.Vector3(x, 0, z * d * 0.38),
        new THREE.Vector3(x * 0.91, seat, z * d * (folding ? -0.29 : 0.29)), accent)
    }
    if (index !== 2 && index !== 3) {
      block(rail, rise, rail, x, seat + rise / 2, back, paint)
    }
    if (arm) {
      block(rail, rise * 0.49, rail, x, seat + rise * 0.24, d * 0.18, accent)
      block(rail * 1.35, rail, d * 0.70, x, seat + rise * 0.49, -d * 0.09, paint)
    }
  }

  if (index === 2 || index === 3) {
    const thickness = index === 2 ? rail * 0.62 : rail * 2.2
    const panel = rounded(block, w * (index === 2 ? 0.86 : 0.78), thickness,
      rise * (index === 2 ? 0.88 : 0.72), 0, seat + rise * 0.54, back, paint)

    panel.rotation.x = -0.13
    return
  }

  block(w * 0.81, rail, rail * 1.45, 0, h - rail / 2, back, paint)
  if (index === 0) {
    for (let i = -2; i <= 2; i++) {
      tube(block, rail * 0.48, new THREE.Vector3(i * w * 0.11, seat, back),
        new THREE.Vector3(i * w * 0.13, h - rail, back), accent)
    }
  } else if (index === 1) {
    for (const y of [0.35, 0.58, 0.81]) {
      block(w * 0.70, rise * 0.14, rail, 0, seat + rise * y, back, paint)
    }
  } else {
    const cane = new THREE.MeshStandardMaterial({ color: "#b18b5c", roughness: 0.87 })
    const panelW = w * 0.71
    const panelH = rise * 0.66

    for (let i = -7; i <= 7; i++) {
      block(rail * 0.15, panelH, rail * 0.19, i * panelW / 15, seat + rise * 0.58, back, cane)
      block(panelW, rail * 0.15, rail * 0.19, 0, seat + rise * 0.58 + i * panelH / 15, back + rail * 0.15, cane)
    }
    block(w * 0.80, rail, rail, 0, seat + rise * 0.24, back, paint)
  }
}

function stool(block: Block, { w, d, h }: Size, item: Product, index: number, paint: THREE.Material, metal: THREE.Material) {
  const backed = item.shape === ITEM_SHAPE.Chair
  const seat = h * (backed ? 0.69 : 0.95)
  const top = Math.min(0.063, h * 0.13)
  const rail = Math.min(w, d) * 0.079
  const height = seat - top / 2
  const foot = height * 0.30
  const x = w * 0.31
  const z = d * 0.32

  if (backed) {
    const bend = /barrel|horseshoe|curved-back/i.test(item.label)

    rounded(block, w, d * 0.96, top, 0, seat, 0, paint)
    if (bend) {
      const shell = paint.clone()
      const rise = h - seat
      const barrel = /barrel/i.test(item.label)
      const sweep = Math.PI * (barrel ? 1.18 : 1.04)
      const start = Math.PI - sweep / 2
      const back = block(1, 1, 1, 0, seat + rise * (barrel ? 0.59 : 0.72), -d * 0.07, shell,
        new THREE.CylinderGeometry(0.5, 0.47, 1, 32, 1, true, start, sweep))

      // The sitting side faces the preview camera, so the curved inner surface must be rendered too.
      shell.side = THREE.DoubleSide
      back.scale.set(w, rise * (barrel ? 0.78 : 0.42), d * 0.81)
      for (const edge of [-1, 1]) {
        const points = Array.from({ length: 25 }, (_, i) => {
          const turn = start + i * sweep / 24

          return new THREE.Vector3(Math.sin(turn) * w * 0.49, back.position.y + edge * back.scale.y / 2,
            Math.cos(turn) * d * 0.40 + back.position.z)
        })
        block(1, 1, 1, 0, 0, 0, shell, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, rail * 0.24, 6, false))
      }
    } else {
      rounded(block, w * 0.89, rail * 1.5, (h - seat) * 0.40, 0, h - (h - seat) * 0.21, -d * 0.38, paint)
    }
    for (const side of [-1, 1]) {
      block(rail, h - seat, rail, side * x, (h + seat) / 2, -d * 0.36, paint)
    }
    if (/windsor/i.test(item.label)) {
      for (let i = -2; i <= 2; i++) {
        block(rail * 0.48, (h - seat) * 0.67, rail * 0.48, i * w * 0.13, seat + (h - seat) * 0.32, -d * 0.38, paint)
      }
    }
  } else {
    disc(block, w, d, top, 0, seat, 0, paint)
  }

  if (index === 2) {
    disc(block, w * 0.85, d * 0.85, rail, 0, rail / 2, 0, metal)
    disc(block, rail * 2.2, rail * 2.2, height, 0, height / 2, 0, metal)
    block(1, 1, 1, 0, foot, 0, metal, new THREE.TorusGeometry(w * 0.31, rail * 0.37, 10, 32)).rotation.x = Math.PI / 2
    for (const side of [-1, 1]) {
      block(w * 0.33, rail * 0.56, rail * 0.56, side * w * 0.16, foot, 0, metal)
    }
    return
  }

  if (index === 3) {
    const feet = Array.from({ length: 3 }, (_, i) => {
      const angle = Math.PI * (i * 2 / 3 - 0.5)

      return new THREE.Vector3(Math.cos(angle) * w * 0.46, 0, Math.sin(angle) * d * 0.46)
    })

    for (const [i, base] of feet.entries()) {
      const topPoint = new THREE.Vector3(base.x * 0.55, height, base.z * 0.55)
      const brace = base.clone().lerp(topPoint, foot / height)
      const next = feet[(i + 1) % feet.length]

      tube(block, rail, base, topPoint, paint)
      tube(block, rail * 0.62, brace, new THREE.Vector3(next.x * 0.86, foot, next.z * 0.86), paint)
    }
    return
  }

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const spread = index === 0 ? 1.20 : 1

      tube(block, rail, new THREE.Vector3(side * x * spread, 0, end * z * spread),
        new THREE.Vector3(side * x, height, end * z), index === 0 ? paint : metal)
    }
    block(rail, rail, d * 0.67, side * x, index === 1 ? rail / 2 : foot, 0, index === 0 ? paint : metal)
    if (index === 4 || side === 1) {
      block(w * 0.66, rail, rail, 0, foot, side * z, index === 0 ? paint : metal)
    }
  }
}

function bin(block: Block, { w, d, h }: Size, item: Product, index: number, paint: THREE.Material, dark: THREE.Material) {
  const round = item.shape === ITEM_SHAPE.Cylinder
  const body = h * (index === 1 || index === 4 ? 0.82 : 0.94)
  const plate = (width: number, depth: number, height: number, y: number, look: THREE.Material) => round
    ? disc(block, width, depth, height, 0, y, 0, look)
    : rounded(block, width, depth, height, 0, y, 0, look)

  if (index === 2) {
    const lip = Math.min(w, d) * 0.075

    if (round) {
      const shell = block(1, 1, 1, 0, h / 2, 0, paint.clone(), new THREE.CylinderGeometry(0.5, 0.45, 1, 36, 1, true))

      ;(shell.material as THREE.Material).side = THREE.DoubleSide
      shell.scale.set(w, h, d)
      block(1, 1, 1, 0, h - lip / 2, 0, dark, new THREE.TorusGeometry(0.47, 0.035, 10, 36))
        .rotateX(Math.PI / 2).scale.set(w, d, 1)
    } else {
      for (const side of [-1, 1]) {
        block(lip, h, d, side * (w - lip) / 2, h / 2, 0, paint)
        block(w - 2 * lip, h, lip, 0, h / 2, side * (d - lip) / 2, paint)
      }
      if (/recycling/i.test(item.label)) {
        block(lip, h * 0.92, d - 2 * lip, 0, h * 0.46, 0, dark)
      }
    }
    plate(w * 0.88, d * 0.88, lip, lip / 2, dark)
    return
  }

  plate(w * 0.96, d * 0.96, body, body / 2, paint)
  plate(w, d, h - body, (body + h) / 2, index === 4 ? dark : paint)
  if (/recycling/i.test(item.label)) {
    block(0.009, 0.009, d * 0.81, 0, h + 0.002, 0, dark)
  }
  if (index === 0) {
    block(w * 0.34, 0.025, d * 0.18, 0, h * 0.065, d * 0.49, dark)
  } else if (index === 1) {
    block(w * 0.64, h * 0.095, 0.022, 0, h * 0.88, d * 0.48, dark).rotation.x = -0.24
  } else {
    block(w * (index === 4 ? 0.23 : 0.34), h * 0.023, 0.018, 0, body - 0.002, d * 0.49, dark)
    if (index === 4) {
      block(w * 0.058, h * 0.013, 0.021, 0, body - 0.002, d * 0.492, paint)
    }
  }
}

function bench(block: Block, { w, d, h }: Size, item: Product, index: number, paint: THREE.Material, timber: THREE.Material) {
  const cushion = h * 0.21
  const base = h - cushion
  const board = Math.min(0.055, w * 0.12, d * 0.12)
  const storage = /with storage/i.test(item.label)

  if (index === 3) {
    for (let i = -2; i <= 2; i++) {
      rounded(block, w * 0.97, d * 0.181, cushion, 0, h - cushion / 2, i * d * 0.18, paint)
    }
  } else {
    rounded(block, w, d, cushion, 0, h - cushion / 2, 0, paint)
  }

  if (index === 0) {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        block(board, base, board, side * w * 0.39, base / 2, end * d * 0.34, timber)
      }
    }
    if (storage) {
      block(w * 0.78, base * 0.37, d * 0.73, 0, base * 0.80, 0, timber)
      block(w * 0.21, 0.015, 0.026, 0, base * 0.81, d * 0.37, paint)
    }
  } else if (index === 2) {
    block(w, board, d, 0, board / 2, 0, timber)
    block(w, base, board, 0, base / 2, -d / 2 + board / 2, timber)
    for (const side of [-1, 0, 1]) {
      block(board, base, d, side * (w - board) / 2, base / 2, 0, timber)
    }
  } else if (index === 3 && !storage) {
    for (const side of [-1, 1]) {
      block(board * 1.3, base, d * 0.92, side * w * 0.42, base / 2, 0, timber)
    }
  } else {
    block(w * 0.96, base * 0.96, d * 0.93, 0, base / 2, 0, timber)
    if (index === 1) {
      for (const side of [-1, 1]) {
        block(w * 0.44, base * 0.68, board * 0.45, side * w * 0.235, base * 0.53, d * 0.47, paint)
        block(w * 0.16, 0.014, 0.027, side * w * 0.235, base * 0.64, d * 0.50, timber)
      }
    } else {
      block(w * 0.24, base * 0.065, 0.015, 0, base * 0.87, d * 0.468, paint)
    }
  }
}

function trolley(block: Block, { w, d, h }: Size, item: Product, index: number, paint: THREE.Material, metal: THREE.Material) {
  const wheel = Math.min(d, w) * 0.095
  const frame = Math.min(d, w) * 0.066
  const top = h * (/butcher block/i.test(item.label) ? 0.10 : 0.058)
  const shelf = h * 0.20

  rounded(block, w, d, top, 0, h - top / 2, 0, paint)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const x = side * w * 0.41
      const z = end * d * 0.37

      block(1, 1, 1, x, wheel * 0.53, z, metal,
        new THREE.CylinderGeometry(wheel / 2, wheel / 2, frame, 20)).rotation.z = Math.PI / 2
      block(frame, h - top - wheel, frame, x, (h - top + wheel) / 2, z, metal)
    }
  }
  if (index === 4) {
    block(w * 0.82, h * 0.66, d * 0.77, 0, h * 0.54, 0, paint)
    block(w * 0.66, h * 0.52, frame, 0, h * 0.54, d * 0.40, metal)
    block(w * 0.57, h * 0.46, frame, 0, h * 0.54, d * 0.42, paint)
    block(w * 0.23, frame * 0.6, frame, 0, h * 0.69, d * 0.46, metal)
    return
  }

  if (index === 1) {
    block(w * 0.85, h * 0.14, d * 0.74, 0, h - top - h * 0.07, 0, paint)
    block(w * 0.28, 0.017, 0.025, 0, h - top - h * 0.07, d * 0.40, metal)
  }

  for (const y of index === 1 ? [shelf] : [shelf, h * 0.53]) {
    block(w * 0.84, frame, d * 0.77, 0, y, 0, index === 2 ? metal : paint)
    if (index === 2 || index === 3) {
      for (const side of [-1, 1]) {
        block(frame * 0.54, h * 0.081, d * 0.80, side * w * 0.41, y + h * 0.042, 0, metal)
        for (const edge of index === 2 ? [0.07, 0.15, 0.23, 0.31, 0.39] : [0.39]) {
          block(w * 0.81, frame * 0.46, frame * 0.45, 0, y + h * edge * 0.22, side * d * 0.395, metal)
        }
      }
    }
  }

  if (index === 3) {
    for (const z of [-d * 0.28, d * 0.28]) {
      block(w * 0.13, frame, frame, w * 0.43, h - top, z, metal)
    }
    block(frame, frame, d * 0.61, w * 0.49, h - top, 0, metal)
  }
}

/** Draws the selected kitchen table, seating, bin or storage-cart construction. */
export function kitchenFurniture(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (!design || !["kitchenTable", "kitchenChair", "kitchenStool", "kitchenBin", "kitchenBench", "kitchenTrolley"].includes(design.family)) {
    return false
  }

  const metal = new THREE.MeshStandardMaterial({ color: "#383c3d", metalness: 0.6, roughness: 0.4 })
  const accent = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.68), roughness: 0.75 })
  const { family, index } = design

  switch (family) {
    case "kitchenTable": table(block, size, index, tableTopForm(item), paint, metal); break
    case "kitchenChair": chair(block, size, item, index, paint, accent); break
    case "kitchenStool": stool(block, size, item, index, paint, metal); break
    case "kitchenBin": bin(block, size, item, index, paint, metal); break
    case "kitchenBench": bench(block, size, item, index, paint, accent); break
    case "kitchenTrolley": trolley(block, size, item, index, paint, metal); break
  }

  return true
}

/** Draws the selected island base under the existing worktop. */
export function kitchenIsland(block: Block, item: Product, { w, d, h }: Size, paint: THREE.Material, fittings: RoomFittings) {
  const design = catalogDesign(item.label, item.style)

  if (design?.family !== "kitchenIsland") {
    return false
  }

  const { index } = design
  const board = Math.min(0.08, d * 0.13, w * 0.12)
  const kick = h * 0.11
  const dark = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.60), roughness: 0.82 })

  if (index === 0) {
    block(w * 0.86, h * 0.14, d * 0.81, 0, h * 0.93, 0, paint)
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        block(board, h, board, side * w * 0.39, h / 2, end * d * 0.35, paint)
      }
    }
    return true
  }

  if (index === 2) {
    const width = w * 0.87

    for (const side of [-1, 1]) {
      block(board, h, d * 0.83, side * (width - board) / 2, h / 2, 0, paint)
    }
    block(width, h * 0.91, board * 0.65, 0, h * 0.51, -d * 0.38, dark)
    for (const y of [0.13, 0.54]) {
      block(width - 2 * board, board * 0.58, d * 0.80, 0, h * y, 0, paint)
    }
    return true
  }

  const width = w * 0.91 - (index === 1 ? board : 0)
  const depth = d * (index === 4 ? 0.57 : 0.86)
  const z = index === 4 ? -d * 0.15 : 0

  block(width, h - kick, depth, 0, (h + kick) / 2, z, paint)
  block(width * 0.91, kick, depth * 0.88, 0, kick / 2, z, dark)
  if (index === 3) {
    for (let i = 0; i < 3; i++) {
      const y = kick + (h - kick) * (i + 0.5) / 3

      block(width * 0.965, (h - kick) * 0.31, board * 0.32, 0, y, depth / 2, paint)
      block(width * 0.41, 0.02, 0.031, 0, y + h * 0.055, depth / 2 + board * 0.24, dark)
    }
  } else {
    cabinetFront(block, { width, bottom: kick, top: h, front: z + depth / 2 }, item.color, fittings, "base")
  }

  return true
}
