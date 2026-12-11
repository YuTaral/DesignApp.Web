import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { BUILDER, ITEM_SHAPE } from "@/lib/constants"
import type { PlanItem } from "../types"
import type { Block } from "./cabinet-3d"
import { catalogDesign } from "../catalog/catalog-designs"
import { shade } from "../scene/floor-texture"
import { surface } from "../scene/look-3d"
import { tableTopForm } from "../room/table-top"
import { tabletopGeometry } from "./table-top-3d"
import type { Size } from "./model-parts"

type Product = Pick<PlanItem, "label" | "shape" | "style" | "color" | "form" | "width" | "depth">

function softened(block: Block, w: number, h: number, d: number, x: number, y: number, z: number, paint: THREE.Material) {
  return block(w, h, d, x, y, z, paint, new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.30))
}

function disk(block: Block, w: number, h: number, d: number, y: number, paint: THREE.Material, taper = 1) {
  const shape = new THREE.CylinderGeometry(0.5, 0.5 * taper, h, 32)

  return block(w, h, d, 0, y, 0, paint, shape.scale(w, 1, d))
}

function legs(block: Block, w: number, d: number, height: number, size: number, paint: THREE.Material) {
  for (const x of [-w * 0.38, w * 0.38]) {
    for (const z of [-d * 0.38, d * 0.38]) {
      block(size, height, size, x, height / 2, z, paint)
    }
  }
}

function ribs(block: Block, width: number, height: number, depth: number, x: number, y: number, z: number, paint: THREE.Material, count: number) {
  for (let i = 0; i < count; i++) {
    const at = x + width * ((i + 0.5) / count - 0.5)

    block(width / count * 0.59, height, depth, at, y, z, paint)
  }
}

/** Replaces the original frame and headboard while keeping the mattress, bedding and placement common to all beds. */
export function bedroomBedFrame(block: Block, item: Product, { w, d, h }: Size, dimensions: { frame: number; foot: number; head: number },
  paint: THREE.Material, trim: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (design?.family !== "bedroomBed") {
    return false
  }

  const { frame, foot, head } = dimensions
  const { index } = design
  const rear = -d / 2 + head / 2
  const rise = h - foot
  const rail = Math.min(w * 0.06, head * 0.75, h * 0.12)
  const feet = index === 4 ? foot * 0.28 : foot

  if (index === 4) {
    block(w * 0.88, feet, d * 0.9, 0, feet / 2, 0, trim)
  } else {
    legs(block, w, d, feet, rail, trim)
  }

  softened(block, w, frame - feet, d - head, 0, (feet + frame) / 2, head / 2, index === 2 || index === 3 ? paint : trim)

  switch (index) {
    case 0:
      block(w, rise, head * 0.63, 0, foot + rise / 2, rear - head * 0.16, trim)
      block(w * 0.84, rise * 0.66, head * 0.24, 0, foot + rise * 0.55, rear + head * 0.24, paint)
      block(w, frame * 0.47, head * 0.40, 0, frame * 0.88, d / 2 - head * 0.21, trim)
      break
    case 1:
      for (const x of [-w / 2 + rail / 2, w / 2 - rail / 2]) {
        block(rail, rise, head * 0.72, x, foot + rise / 2, rear, trim)
      }

      for (const y of [frame * 0.94, h - rail / 2]) {
        block(w, rail, head * 0.84, 0, y, rear, trim)
      }

      ribs(block, w * 0.84, h - frame - rail, head * 0.42, 0, (h + frame - rail) / 2, rear, paint, 10)
      break
    case 2:
      softened(block, w, rise, head * 0.56, 0, foot + rise / 2, rear - head * 0.22, trim)
      for (let i = 0; i < 7; i++) {
        softened(block, w * 0.132, rise * 0.97, head * 0.56, w * ((i + 0.5) / 7 - 0.5), foot + rise * 0.5, rear + head * 0.22, paint)
      }
      break
    case 3:
      softened(block, w * 0.91, rise, head * 0.76, 0, foot + rise / 2, rear, paint)
      for (const x of [-w * 0.46, w * 0.46]) {
        softened(block, w * 0.078, rise * 0.87, d * 0.135, x, foot + rise * 0.51, -d / 2 + d * 0.069, trim)
      }
      break
    case 4:
      block(w, rise, head, 0, foot + rise / 2, rear, paint)
      for (const side of [-1, 1]) {
        for (const z of [-d * 0.18, d * 0.23]) {
          block(rail * 0.42, frame * 0.69, d * 0.383, side * (w / 2 - rail * 0.14), frame * 0.52, z, paint)
          block(rail * 0.28, frame * 0.08, d * 0.12, side * (w / 2 + rail * 0.19), frame * 0.64, z, trim)
        }
      }
      break
  }

  return true
}

/** A cabinet shell with a real open front for shelves or doors. */
function casework(block: Block, { w, h, d }: Size, base: number, panel: number, paint: THREE.Material, back: THREE.Material) {
  for (const x of [-w / 2 + panel / 2, w / 2 - panel / 2]) {
    block(panel, h - base, d, x, (h + base) / 2, 0, paint)
  }
  for (const y of [base + panel / 2, h - panel / 2]) {
    block(w - 2 * panel, panel, d, 0, y, 0, paint)
  }
  block(w - 2 * panel, h - base - 2 * panel, panel, 0, (h + base) / 2, -d / 2 + panel / 2, back)
}

function wardrobe(block: Block, size: Size, index: number, item: Product, paint: THREE.Material, dark: THREE.Material, metal: THREE.Material) {
  const { w, d, h } = size
  const edge = Math.min(w, d, h) * 0.055
  const base = h * 0.045
  const height = h - base - 2 * edge
  const y = base + edge + height / 2
  const front = d / 2 - edge * 0.25

  block(w * 0.94, base, d * 0.90, 0, base / 2, 0, dark)
  casework(block, size, base, edge, paint, dark)

  if (index === 3) {
    block(edge, height, d * 0.94, w * 0.125, y, 0, paint)
    for (const level of [0.2, 0.42, 0.63, 0.82]) {
      block(w * 0.375 - edge * 1.5, edge, d * 0.94, w * 0.3125 - edge * 0.25, base + level * height, 0, paint)
    }

    const rail = block(1, 1, 1, -w * 0.1875, base + height * 0.81, d * 0.15, metal,
      new THREE.CylinderGeometry(edge * 0.40, edge * 0.40, w * 0.625 - 1.5 * edge, 12))

    rail.rotation.z = Math.PI / 2
    return
  }

  const sliding = index === 1 || index === 4
  const count = /three-door/i.test(item.label) ? 3 : 2
  const span = (w - 2 * edge) / count
  const mirror = index === 1 ? new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, metalness: 0.76, roughness: 0.14 }) : null

  if (sliding) {
    for (const at of [base + edge * 0.76, h - edge * 0.76]) {
      block(w - edge, edge * 0.32, edge * 0.82, 0, at, front, metal)
    }
  }

  for (let i = 0; i < count; i++) {
    const x = span * (i + 0.5 - count / 2)
    const z = front - (sliding && i % 2 ? edge * 0.45 : 0)
    const door = span + edge * (sliding ? 0.12 : -0.18)
    const handleX = x + door * (i === 0 ? 0.36 : -0.36)

    block(door, height, edge * 0.42, x, y, z, paint)
    if (mirror) {
      block(door * 0.91, height * 0.95, edge * 0.08, x, y, z + edge * 0.23, mirror)
    } else if (index === 0) {
      block(door * 0.75, height * 0.83, edge * 0.16, x, y, z + edge * 0.23, dark)
      block(door * 0.70, height * 0.80, edge * 0.05, x, y, z + edge * 0.32, paint)
    } else if (index === 2) {
      ribs(block, door * 0.95, height * 0.96, edge * 0.23, x, y, z + edge * 0.28, dark, 11)
    }

    if (!mirror) {
      block(edge * 0.30, index === 2 ? height * 0.29 : index === 4 ? height * 0.11 : edge * 0.45,
        edge * 0.25, handleX, y * 0.95, z + edge * 0.38, metal)
    }
  }
}

function drawer(block: Block, w: number, h: number, edge: number, x: number, y: number, z: number,
  style: "plain" | "framed" | "fluted" | "recessed", paint: THREE.Material, dark: THREE.Material, metal: THREE.Material) {
  block(w, h, edge, x, y, z, paint)

  if (style === "framed") {
    block(w * 0.83, h * 0.70, edge * 0.28, x, y, z + edge * 0.54, dark)
    block(w * 0.78, h * 0.61, edge * 0.10, x, y, z + edge * 0.72, paint)
  } else if (style === "fluted") {
    ribs(block, w * 0.98, h * 0.95, edge * 0.40, x, y, z + edge * 0.55, dark, 12)
  }

  if (style !== "recessed") {
    block(w * (style === "framed" ? 0.055 : 0.31), h * 0.085, edge * 0.52, x, y + h * 0.10, z + edge * 0.94, metal)
  }
}

function nightstand(block: Block, size: Size, index: number, round: boolean, paint: THREE.Material, dark: THREE.Material, metal: THREE.Material) {
  const { w, h, d } = size
  const edge = Math.min(w, d, h) * 0.075
  const top = h - edge / 2
  const slab = (wide: number, depth: number, height: number, y: number, look: THREE.Material) => {
    if (round) {
      disk(block, wide, height, depth, y, look)
    } else {
      softened(block, wide, height, depth, 0, y, 0, look)
    }
  }

  slab(w, d, edge, top, paint)

  if (index === 4) {
    disk(block, w * 0.69, edge, d * 0.69, edge / 2, dark)
    disk(block, w * 0.31, h - 2 * edge, d * 0.31, h / 2, paint, 1.38)
    if (round) {
      const rim = new THREE.TorusGeometry(0.46, 0.018, 6, 32).rotateX(Math.PI / 2).scale(w, Math.min(w, d), d)

      block(w, edge, d, 0, h - edge * 0.16, 0, dark, rim)
    } else {
      for (const z of [-d * 0.474, d * 0.474]) {
        block(w, edge * 0.38, edge * 0.36, 0, h - edge * 0.19, z, dark)
      }
      for (const x of [-w * 0.474, w * 0.474]) {
        block(edge * 0.36, edge * 0.38, d, x, h - edge * 0.19, 0, dark)
      }
    }
    return
  }

  if (index < 2) {
    legs(block, w * (round ? 0.78 : 1), d * (round ? 0.78 : 1), h - edge, edge * 0.76, dark)
    slab(w * 0.89, d * 0.89, edge, h * 0.24, paint)
  } else {
    slab(w * 0.79, d * 0.79, edge, edge / 2, dark)
  }

  const rows = index === 2 ? 2 : index === 0 ? 0 : 1
  const height = index === 1 ? h * 0.24 : (h - 3 * edge) / Math.max(1, rows)

  for (let i = 0; i < rows; i++) {
    const y = index === 1 ? h - edge - height / 2 : edge + (i + 0.5) * (h - 2 * edge) / rows

    if (round) {
      slab(w * 0.91, d * 0.91, height, y, paint)
      if (index === 3) {
        for (let rib = 0; rib < 24; rib++) {
          const angle = rib * Math.PI / 12
          const strip = block(edge * 0.31, height, edge * 0.28, Math.sin(angle) * w * 0.46, y, Math.cos(angle) * d * 0.46, dark)

          strip.rotation.y = angle
        }
      }
      block(w * 0.24, edge * 0.24, edge * 0.25, 0, y, d * 0.47, metal)
    } else {
      block(w * 0.94, height, d * 0.91, 0, y, -d * 0.027, dark)
      drawer(block, w * 0.91, height, edge * 0.50, 0, y, d * 0.456, index === 3 ? "fluted" : "plain", paint, dark, metal)
    }
  }
}

function dresser(block: Block, size: Size, index: number, paint: THREE.Material, dark: THREE.Material, metal: THREE.Material) {
  const { w, h, d } = size
  const edge = Math.min(w, h, d) * 0.068
  const base = h * 0.09
  const top = h - edge
  const open = index === 4
  const shelfY = top - h * 0.25
  const rows = open ? 2 : h > 1 ? 4 : 3
  const space = (open ? shelfY : top) - base - edge
  const row = space / rows
  const front = d / 2 - edge * 0.55
  const style = index === 0 ? "framed" : index === 1 ? "recessed" : index === 2 ? "fluted" : "plain"

  casework(block, size, base, edge, paint, dark)
  block(w * 0.88, base, d * 0.88, 0, base / 2, 0, dark)
  if (open) {
    block(w - 2 * edge, edge, d * 0.98, 0, shelfY, 0, paint)
  }
  for (let i = 0; i < rows; i++) {
    const span = w - edge * 2.2
    const y = base + edge + (i + 0.5) * row
    const split = index === 3 && i === rows - 1
    const height = row * (index === 1 ? 0.86 : 0.94)

    for (const x of split ? [-span / 4, span / 4] : [0]) {
      drawer(block, split ? span * 0.48 : span, height, edge * 0.49, x, y, front, style, paint, dark, metal)
    }
  }
}

function workDesk(block: Block, size: Size, index: number, item: Product, paint: THREE.Material, dark: THREE.Material, metal: THREE.Material) {
  const { w, h, d } = size
  const edge = Math.min(w, d, h) * 0.065
  const clear = h - edge
  const form = tableTopForm(item)
  const outline = tabletopGeometry(form, w, d, edge)

  block(w, edge, d, 0, clear + edge / 2, 0, paint, outline ?? undefined)
  if (index === 1 || index === 3) {
    const tower = w * 0.31
    const x = w * 0.27
    const shelfDepth = d * 0.66

    for (const side of [-1, 1]) {
      block(edge, clear, shelfDepth, x + side * (tower - edge) / 2, clear / 2, 0, paint)
      block(edge, clear, edge, -w * 0.33, clear / 2, side * d * 0.30, dark)
    }
    for (const level of [0.10, 0.34, 0.61, 0.87]) {
      block(tower, edge, shelfDepth, x, clear * level, 0, paint)
      if (index === 1) {
        drawer(block, tower * 0.94, clear * 0.20, edge * 0.40, x, clear * level + clear * 0.011,
          shelfDepth * 0.49, "plain", paint, dark, metal)
      }
    }
    return
  }

  if (index === 4) {
    for (const x of [-w * 0.31, w * 0.31]) {
      for (const direction of [-1, 1]) {
        const leg = block(edge, Math.hypot(clear, d * 0.16), edge, x, clear / 2, direction * d * 0.25, dark)

        leg.rotation.x = direction * Math.atan2(d * 0.16, clear)
      }
      block(edge, edge, d * 0.55, x, clear * 0.28, 0, dark)
    }
    block(w * 0.63, edge, edge, 0, clear * 0.28, 0, metal)
    return
  }

  legs(block, w * 0.84, d * 0.83, clear, edge * 0.78, dark)
  if (index === 2) {
    block(w * 0.72, h * 0.15, d * 0.66, 0, clear - h * 0.075, 0, dark)
    for (const x of [-w * 0.18, w * 0.18]) {
      drawer(block, w * 0.34, h * 0.125, edge * 0.43, x, clear - h * 0.075, d * 0.328, "plain", paint, dark, metal)
    }
  }
}

function hamper(block: Block, { w, h, d }: Size, index: number, round: boolean, paint: THREE.Material, dark: THREE.Material, metal: THREE.Material, divided = true) {
  const rim = h * 0.064
  const edge = Math.min(w, d, h) * 0.037
  const body = h - 2 * rim
  const wire = index === 2
  const lining = new THREE.MeshStandardMaterial({ color: BUILDER.scene.linen, roughness: 0.96 })

  if (round) {
    disk(block, w * 0.86, rim, d * 0.86, rim / 2, paint)
    if (!wire) {
      lining.side = THREE.DoubleSide
      const shell = new THREE.CylinderGeometry(0.48, 0.43, body, 32, 1, true).scale(w, 1, d)

      block(w, body, d, 0, h / 2, 0, index === 4 ? lining : paint, shell)
    }
    for (let ring = 0; ring < (wire ? 6 : 12); ring++) {
      const y = rim + (ring + 1) * body / (wire ? 6 : 12)
      const loop = new THREE.TorusGeometry(0.48, 0.02, 6, 32)

      block(w, edge, d, 0, y, 0, wire ? metal : dark, loop.rotateX(Math.PI / 2).scale(w, Math.min(w, d), d))
    }
    if (wire) {
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6

        block(edge * 0.38, body, edge * 0.38, Math.cos(angle) * w * 0.46, h / 2, Math.sin(angle) * d * 0.46, metal)
      }
    }
    if (index === 1) {
      disk(block, w, rim, d, h - rim / 2, paint)
    }
  } else {
    block(w * 0.95, rim, d * 0.95, 0, rim / 2, 0, paint)
    for (let i = 0; i < (wire ? 7 : 12); i++) {
      const y = rim + (i + 1) * body / (wire ? 7 : 12)
      for (const side of [-1, 1]) {
        block(w, edge * 0.40, edge * 0.45, 0, y, side * d * 0.47, wire ? metal : dark)
        block(edge * 0.45, edge * 0.40, d, side * w * 0.47, y, 0, wire ? metal : dark)
      }
    }
    const divider = index === 4 ? lining : paint
    if (divided) {
      block(edge, body, d * 0.91, 0, h / 2, 0, divider)
    }

    for (const side of [-1, 1]) {
      if (!wire) {
        block(w * 0.96, body, edge * 0.5, 0, h / 2, side * d * 0.46, divider)
        block(edge * 0.5, body, d * 0.96, side * w * 0.46, h / 2, 0, divider)
      }
      for (const x of [-w * 0.475, 0, w * 0.475]) {
        block(edge * 0.55, body, edge * 0.55, x, h / 2, side * d * 0.475, wire ? metal : paint)
      }
    }
    if (index === 1) {
      for (const x of [-w / 4, w / 4]) {
        block(w * 0.49, rim, d, x, h - rim / 2, 0, paint)
      }
    }
  }

  if (index === 0 || index === 3) {
    for (const x of [-w * 0.48, w * 0.48]) {
      const handle = new THREE.TorusGeometry(0.5, 0.10, 6, 24).rotateY(Math.PI / 2).scale(edge, h * 0.14, d * 0.22)

      block(edge, h * 0.14, d * 0.22, x, h * (index === 3 ? 0.97 : 0.86), 0, dark, handle)
    }
  }
}

function swivel(block: Block, { w, h, d }: Size, index: number, paint: THREE.Material, dark: THREE.Material, metal: THREE.Material, armed = false) {
  const seat = h * 0.49
  const edge = Math.min(w, d, h) * 0.08
  const pad = seat * (index === 1 ? 0.09 : 0.18)
  const back = h - seat
  const z = -d * 0.33

  disk(block, w * (index === 4 ? 0.64 : 0.26), edge, d * (index === 4 ? 0.64 : 0.26), edge / 2, metal)
  disk(block, w * 0.15, seat - pad - edge, d * 0.15, (seat - pad + edge) / 2, metal)
  if (index !== 4) {
    for (let spoke = 0; spoke < 5; spoke++) {
      const angle = spoke * Math.PI * 2 / 5
      const beam = block(edge * 0.72, edge * 0.72, d * 0.38, Math.sin(angle) * w * 0.19, edge, Math.cos(angle) * d * 0.19, metal)

      beam.rotation.y = angle
      block(edge * 0.84, edge, edge * 0.88, Math.sin(angle) * w * 0.36, edge / 2, Math.cos(angle) * d * 0.36, dark)
    }
  }
  softened(block, w * 0.82, pad, d * 0.79, 0, seat - pad / 2, d * 0.055, paint)
  if (index === 0) {
    for (const x of [-w * 0.37, w * 0.37]) {
      block(edge * 0.41, back, edge * 0.55, x, seat + back / 2, z, metal)
    }
    for (let row = 0; row < 15; row++) {
      block(w * 0.76, back * 0.022, edge * 0.22, 0, seat + back * (row + 1) / 16, z, dark)
    }
    for (let col = 0; col < 15; col++) {
      block(w * 0.013, back * 0.91, edge * 0.20, w * 0.76 * ((col + 1) / 16 - 0.5), seat + back / 2, z, dark)
    }
  } else if (index === 3) {
    softened(block, w * 0.78, back * 0.60, edge, 0, seat + back * 0.31, z, paint)
    softened(block, w * 0.62, back * 0.14, edge * 1.2, 0, seat + back * 0.66, z, dark)
    block(edge * 0.63, back * 0.18, edge * 0.62, 0, seat + back * 0.78, z, metal)
    softened(block, w * 0.43, back * 0.17, edge * 1.52, 0, h - back * 0.085, z, paint)
  } else {
    const rest = softened(block, w * 0.80, back * 0.96, edge * (index === 1 ? 0.70 : 1.76), 0, seat + back * 0.50, z, paint)

    rest.rotation.x = index === 1 ? -0.18 : -0.10
  }
  if (index !== 1 || armed) {
    for (const x of [-w * 0.40, w * 0.40]) {
      if (index === 4) {
        softened(block, edge * 2.4, back * 0.69, d * 0.69, x * 0.89, seat + back * 0.32, -d * 0.07, paint)
      } else {
        block(edge * 0.66, back * 0.43, edge * 0.62, x, seat + back * 0.19, -d * 0.1, metal)
        if (index === 2) {
          block(edge * 0.66, back * 0.43, edge * 0.62, x, seat + back * 0.19, d * 0.22, metal)
        }
        softened(block, edge * 1.25, edge * 0.72, d * 0.40, x, seat + back * 0.40, d * 0.064, dark)
      }
    }
  }
}

/** Draws bedroom furniture that has selected construction options. */
export function bedroomFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (!design || !design.family.startsWith("bedroom") || design.family === "bedroomBed" || design.family === "bedroomHeadboard") {
    return false
  }

  const { index } = design
  const dark = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.64), roughness: 0.72 })
  const metal = new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, metalness: 0.60, roughness: 0.33 })

  switch (design.family) {
    case "bedroomWardrobe":
      wardrobe(block, size, index, item, paint, dark, metal)
      break
    case "bedroomNightstand":
      nightstand(block, size, index, item.shape === ITEM_SHAPE.Cylinder, paint, dark, metal)
      break
    case "bedroomDresser":
      dresser(block, size, index, paint, dark, metal)
      break
    case "bedroomDesk":
      workDesk(block, size, index, item, paint, dark, metal)
      break
    case "bedroomHamper":
      hamper(block, size, index, item.shape === ITEM_SHAPE.Cylinder, paint, dark, metal, !/square laundry/i.test(item.label))
      break
    case "bedroomSwivel":
      swivel(block, size, index, paint, dark, metal, /with armrests/i.test(item.label))
      break
    default:
      return false
  }

  return true
}

/** Draws the selected construction on a headboard fixed to the wall. */
export function bedroomWallPanel(block: Block, item: Product, { w, h, d, bottom }: Size & { bottom: number }, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (design?.family !== "bedroomHeadboard") {
    return false
  }

  const { index } = design
  const y = bottom + h / 2
  const dark = new THREE.MeshStandardMaterial({ color: shade(item.color, 0.62), roughness: 0.78 })

  block(w, h, d * 0.36, 0, y, d * 0.18, dark)
  if (index === 0) {
    ribs(block, w, h, d * 0.64, 0, y, d * 0.68, paint, 24)
  } else if (index === 1 || index === 2) {
    const rows = index === 1 ? 1 : 3
    const columns = index === 1 ? 7 : 5
    const fabric = surface(item.color, "linen upholstery", null)

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        softened(block, w / columns * 0.96, h / rows * 0.965, d * 0.64,
          w * ((col + 0.5) / columns - 0.5), bottom + h * ((row + 0.5) / rows), d * 0.68, fabric)
      }
    }
  } else if (index === 3) {
    for (const x of [-w / 3, 0, w / 3]) {
      block(w * 0.328, h * 0.982, d * 0.60, x, y, d * 0.66, paint)
      block(w * 0.28, h * 0.84, d * 0.12, x, y, d * 0.97, dark)
      block(w * 0.262, h * 0.80, d * 0.10, x, y, d * 1.02, paint)
    }
  } else {
    for (let row = 0; row < 6; row++) {
      const seam = row % 2 ? 0.36 : 0.66
      const at = bottom + h * (row + 0.5) / 6

      block(w * seam * 0.985, h * 0.16, d * 0.64, w * (seam / 2 - 0.5), at, d * 0.68, paint)
      block(w * (1 - seam) * 0.985, h * 0.16, d * 0.64, w * seam / 2, at, d * 0.68, paint)
    }
  }

  return true
}
