import * as THREE from "three"

import { BUILDER } from "@/lib/constants"
import type { PlanItem } from "./api"
import type { Block } from "./cabinet-3d"
import { catalogDesign } from "./catalog-designs"
import { shade } from "./floor-texture"
import { disk, rod, rounded } from "./model-parts"
import { plantModel } from "./plant-3d"

type Size = { w: number; d: number; h: number }
type Product = Pick<PlanItem, "label" | "style" | "color" | "width" | "depth" | "height">
type Looks = { paint: THREE.Material; dark: THREE.Material; metal: THREE.Material; black: THREE.Material; glass: THREE.Material; white: THREE.Material }
/** A glazed or open bay of a cabinet: its middle across and up, and its size. */
type Bay = { x: number; y: number; w: number; h: number }

/** The materials the dining constructions share, for a product of a color. */
function looksFor(color: string, paint: THREE.Material): Looks {
  return {
    paint,
    dark: new THREE.MeshStandardMaterial({ color: shade(color, 0.6), roughness: 0.78 }),
    metal: new THREE.MeshStandardMaterial({ color: "#B89A5E", metalness: 0.7, roughness: 0.3 }),
    black: new THREE.MeshStandardMaterial({ color: "#262829", metalness: 0.45, roughness: 0.4 }),
    glass: new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false }),
    white: new THREE.MeshStandardMaterial({ color: BUILDER.scene.fittings.bowl, roughness: 0.25 }),
  }
}

/** A standing bottle: its body and neck. */
function bottle(block: Block, x: number, bottom: number, z: number, height: number, look: THREE.Material) {
  disk(block, height * 0.28, height * 0.66, height * 0.28, x, bottom + height * 0.33, z, look)
  disk(block, height * 0.1, height * 0.34, height * 0.1, x, bottom + height * 0.83, z, look)
}

/** An open carcass: top, base, sides and back, from `bottom` up to a height. */
function carcass(block: Block, w: number, d: number, bottom: number, height: number, looks: Looks, board = 0.025) {
  block(w, board, d, 0, bottom + height - board / 2, 0, looks.paint)
  block(w, board, d, 0, bottom + board / 2, 0, looks.paint)
  block(w - 2 * board, height - 2 * board, 0.012, 0, bottom + height / 2, -d / 2 + 0.006, looks.dark)

  for (const side of [-1, 1]) {
    block(board, height - 2 * board, d, side * (w - board) / 2, bottom + height / 2, 0, looks.paint)
  }
}

/** Shelves across a bay, each with a row of glasses, or plates stood on edge. */
function shelves(block: Block, bay: Bay, d: number, count: number, looks: Looks, plates = false) {
  for (let row = 0; row < count; row++) {
    const y = bay.y - bay.h / 2 + (bay.h * row) / count

    if (row > 0) {
      block(bay.w, 0.018, d * 0.82, bay.x, y, -d * 0.05, looks.paint)
    }

    const items = Math.max(2, Math.round(bay.w / 0.17))
    const tall = Math.min(0.14, (bay.h / count) * 0.55)

    for (let n = 0; n < items; n++) {
      const x = bay.x - bay.w / 2 + (bay.w * (n + 0.5)) / items

      if (plates) {
        disk(block, tall * 1.5, 0.012, tall * 1.5, x, y + tall * 0.76, -d * 0.2, looks.white).rotation.x = Math.PI / 2 - 0.18
      } else {
        disk(block, 0.055, tall, 0.055, x, y + tall / 2 + 0.01, -d * 0.05, looks.white, 0.65)
      }
    }
  }
}

/** A framed door over a bay: glass with optional bars, in the cabinet's front. */
function door(block: Block, bay: Bay, front: number, frame: number, look: THREE.Material, pane: THREE.Material | null, pull: THREE.Material, left: boolean) {
  for (const side of [-1, 1]) {
    block(frame, bay.h, 0.022, bay.x + side * (bay.w - frame) / 2, bay.y, front - 0.011, look)
    block(bay.w - 2 * frame, frame, 0.022, bay.x, bay.y + side * (bay.h - frame) / 2, front - 0.011, look)
  }
  if (pane) {
    block(bay.w - 2 * frame, bay.h - 2 * frame, 0.006, bay.x, bay.y, front - 0.013, pane).castShadow = false
  }
  block(0.014, Math.min(0.13, bay.h * 0.18), 0.024, bay.x + (left ? 1 : -1) * (bay.w / 2 - frame / 2), bay.y, front + 0.01, pull)
}

/** The pale arched surround set over a bay, so its doors read as arched. */
function archHead(block: Block, bay: Bay, front: number, look: THREE.Material) {
  const half = bay.w / 2
  const rise = Math.min(half, bay.h * 0.35)
  const shape = new THREE.Shape()

  shape.moveTo(-half, -rise)
  shape.lineTo(-half, 0.012)
  shape.lineTo(half, 0.012)
  shape.lineTo(half, -rise)
  shape.absellipse(0, -rise, half * 0.9, rise * 0.92, 0, Math.PI, false, 0)
  shape.lineTo(-half, -rise)
  block(1, 1, 1, bay.x, bay.y + bay.h / 2, front - 0.004, look, new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false }))
}

/** Splits a width into side-by-side bays about `each` wide. */
function bays(w: number, each: number, y: number, height: number): Bay[] {
  const count = Math.max(1, Math.round(w / each))

  return Array.from({ length: count }, (_, n) => ({ x: -w / 2 + (w * (n + 0.5)) / count, y, w: w / count - 0.006, h: height }))
}

/** A drawer-and-door base unit under a hutch or bar, up to a height. */
function baseUnit(block: Block, w: number, d: number, height: number, looks: Looks) {
  const plinth = Math.min(0.07, height * 0.12)

  rounded(block, w, height - plinth, d - 0.02, 0, plinth + (height - plinth) / 2, -0.01, 0.008, looks.paint)
  block(w * 0.94, plinth, d - 0.08, 0, plinth / 2, -0.04, looks.dark)

  for (const bay of bays(w, 0.55, plinth + (height - plinth) / 2, height - plinth - 0.03)) {
    const drawer = bay.h * 0.24

    block(bay.w - 0.012, drawer, 0.018, bay.x, bay.y + bay.h / 2 - drawer / 2, d / 2 - 0.012, looks.paint)
    block(bay.w - 0.012, bay.h - drawer - 0.014, 0.018, bay.x, bay.y - drawer / 2 - 0.006, d / 2 - 0.012, looks.paint)
    block(bay.w * 0.3, 0.014, 0.024, bay.x, bay.y + bay.h / 2 - drawer / 2, d / 2, looks.metal)
    block(0.014, 0.1, 0.024, bay.x + bay.w * 0.38, bay.y, d / 2, looks.metal)
  }
}

/** A display cabinet: a carcass of shelves on legs or a plinth behind its doors. */
function display(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const low = h < 1.2
  const legs = index === 1 ? h * 0.12 : Math.min(0.1, h * 0.08)
  const base = index === 0 && !low ? h * 0.32 : legs
  const body = h - base
  const front = d / 2
  const rows = low ? 2 : 4

  if (index === 1) {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        block(0.025, h, 0.025, side * (w / 2 - 0.0125), h / 2, end * (d / 2 - 0.0125), looks.black)
      }
      block(0.008, body, d - 0.05, side * (w / 2 - 0.01), base + body / 2, 0, looks.glass).castShadow = false
    }
    for (let row = 0; row <= rows; row++) {
      block(w - 0.02, 0.018, d - 0.02, 0, base + (body * row) / rows - 0.009, 0, row === 0 || row === rows ? looks.black : looks.glass)
    }
    shelves(block, { x: 0, y: base + body / 2, w: w - 0.08, h: body }, d, rows, { ...looks, paint: looks.glass })

    for (const [n, bay] of bays(w - 0.05, 0.5, base + body / 2, body - 0.03).entries()) {
      door(block, bay, front, 0.018, looks.black, looks.glass, looks.metal, n % 2 === 0)
    }

    return
  }

  carcass(block, w, d, base, body, looks)
  shelves(block, { x: 0, y: base + body / 2, w: w - 0.05, h: body - 0.05 }, d, rows, looks)

  if (base > legs) {
    baseUnit(block, w, d, base, looks)
  } else {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        block(0.045, legs, 0.045, side * (w / 2 - 0.04), legs / 2, end * (d / 2 - 0.04), looks.paint)
      }
    }
  }

  if (index === 2) {
    block(0.022, body - 0.05, d * 0.85, 0, base + body / 2, -d * 0.03, looks.paint)

    return
  }

  for (const [n, bay] of bays(w - 0.01, 0.5, base + body / 2, body - 0.012).entries()) {
    door(block, bay, front + 0.012, 0.045, looks.paint, looks.glass, looks.metal, n % 2 === 0)

    if (index === 3) {
      archHead(block, { ...bay, w: bay.w - 0.07, h: bay.h - 0.07 }, front + 0.018, looks.paint)
    } else if (index === 4) {
      const reeds = Math.max(5, Math.round(bay.w / 0.045))

      for (let reed = 1; reed < reeds; reed++) {
        block(0.012, bay.h - 0.09, 0.012, bay.x - bay.w / 2 + (bay.w * reed) / reeds, bay.y, front + 0.002, looks.glass).castShadow = false
      }
    }
  }
}

/** A buffet with a hutch: a base unit, a gap above its top, and the upper rack. */
function hutch(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const counter = h * 0.43
  const gap = h * 0.1
  const depth = d * 0.65
  const bottom = counter + gap
  const upper = h - bottom
  const back = -(d - depth) / 2

  baseUnit(block, w, d, counter, looks)
  block(w + 0.02, 0.035, d + 0.01, 0, counter + 0.0175, 0, looks.paint)
  block(w - 0.05, gap, 0.012, 0, counter + gap / 2, -d / 2 + 0.006, looks.paint)

  const shifted: Block = (bw, bh, bd, x, y, z, look, geometry) => block(bw, bh, bd, x, y, z + back, look, geometry)

  if (index === 4) {
    for (const side of [-1, 1]) {
      shifted(0.03, upper, 0.03, side * (w / 2 - 0.03), bottom + upper / 2, 0, looks.black)
    }
    for (let row = 1; row <= 3; row++) {
      shifted(w - 0.02, 0.025, depth, 0, bottom + (upper * row) / 3 - 0.0125, 0, looks.paint)
    }
    shelves(shifted, { x: 0, y: bottom + upper * 0.36, w: w - 0.12, h: upper * 0.66 }, depth, 2, looks)

    return
  }

  carcass(shifted, w, depth, bottom, upper, looks)
  shelves(shifted, { x: 0, y: bottom + upper / 2, w: w - 0.05, h: upper - 0.05 }, depth, 3, looks, index === 1)
  shifted(w + 0.05, 0.045, depth + 0.03, 0, h - 0.0225, 0.015, looks.paint)

  if (index === 1) {
    for (let row = 0; row < 3; row++) {
      shifted(w - 0.05, 0.018, 0.018, 0, bottom + (upper * row) / 3 + 0.09, depth * 0.4, looks.paint)
    }

    return
  }

  for (const [n, bay] of bays(w - 0.02, 0.48, bottom + upper / 2, upper - 0.07).entries()) {
    door(shifted, bay, depth / 2 + 0.012, 0.045, looks.paint, looks.glass, looks.metal, n % 2 === 0)

    if (index === 2) {
      archHead(shifted, { ...bay, w: bay.w - 0.07, h: bay.h - 0.07 }, depth / 2 + 0.018, looks.paint)
    } else if (index === 3) {
      for (const turn of [-1, 1]) {
        shifted(0.018, Math.hypot(bay.w - 0.08, bay.h - 0.08), 0.012, bay.x, bay.y, depth / 2 + 0.004, looks.paint)
          .rotation.z = turn * Math.atan2(bay.w - 0.08, bay.h - 0.08)
      }
    }
  }
}

/** A bar cabinet on legs: bottles and glasses behind, or in front of, its doors. */
function bar(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const legs = h * 0.17
  const body = h - legs
  const middle = legs + body / 2
  const front = d / 2

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      rod(block, [side * (w / 2 - 0.07), legs, end * (d / 2 - 0.07)], [side * (w / 2 - 0.035), 0, end * (d / 2 - 0.035)], 0.018,
        index === 3 ? looks.black : looks.metal)
    }
  }
  carcass(block, w, d, legs, body, looks)

  const split = legs + body * 0.48
  const upper = h - split

  block(w - 0.05, 0.022, d - 0.03, 0, split, 0, looks.paint)

  const count = Math.max(3, Math.round(w / 0.16))

  for (let n = 0; n < count; n++) {
    bottle(block, -w / 2 + 0.06 + ((w - 0.12) * (n + 0.5)) / count, split + 0.011, -d * 0.12, Math.min(0.3, upper * 0.62) * (n % 2 ? 0.86 : 1), looks.dark)
  }

  if (index === 0) {
    block(w - 0.04, 0.025, upper * 0.85, 0, split, front + upper * 0.42, looks.paint)

    for (const side of [-1, 1]) {
      rod(block, [side * (w / 2 - 0.03), h - 0.04, front], [side * (w / 2 - 0.03), split + 0.02, front + upper * 0.6], 0.006, looks.metal)
    }
    for (const [n, bay] of bays(w - 0.01, 0.45, legs + (split - legs) / 2, split - legs - 0.025).entries()) {
      block(bay.w, bay.h, 0.02, bay.x, bay.y, front, looks.paint)
      block(1, 1, 1, bay.x + (n % 2 === 0 ? 1 : -1) * (bay.w / 2 - 0.035), bay.y, front + 0.022, looks.metal, new THREE.SphereGeometry(0.018, 12, 8))
    }

    return
  }

  if (index === 3) {
    block(w - 0.05, 0.022, d - 0.03, 0, legs + body * 0.22, 0, looks.paint)

    for (let n = 0; n < 4; n++) {
      const x = -w * 0.3 + n * w * 0.2

      rod(block, [x, h - 0.03, 0], [x, h - 0.1, 0], 0.004, looks.white)
      disk(block, 0.065, 0.07, 0.065, x, h - 0.135, 0, looks.glass, 0.4)
      bottle(block, x, legs + body * 0.22 + 0.011, 0, body * 0.2, looks.dark)
    }

    return
  }

  for (const [n, bay] of bays(w - 0.01, 0.45, middle, body - 0.012).entries()) {
    if (index === 2) {
      const reeds = Math.max(6, Math.round(bay.w / 0.038))

      for (let reed = 0; reed < reeds; reed++) {
        const x = bay.x - bay.w / 2 + (bay.w * (reed + 0.5)) / reeds

        rod(block, [x, legs + 0.006, front], [x, h - 0.006, front], (bay.w / reeds) * 0.46, looks.paint)
      }
      block(0.014, body * 0.26, 0.03, bay.x + (n % 2 === 0 ? 1 : -1) * (bay.w / 2 - 0.03), middle, front + 0.024, looks.metal)
    } else {
      door(block, bay, front + 0.012, 0.042, looks.paint, looks.glass, looks.metal, n % 2 === 0)

      if (index === 4) {
        archHead(block, { ...bay, w: bay.w - 0.065, h: bay.h - 0.065 }, front + 0.018, looks.paint)
      }
    }
  }
}

/** A wine rack cabinet: its bottles lying in cubbies, a lattice, on shelves or behind glass. */
function wine(block: Block, { w, d, h }: Size, index: number, looks: Looks) {
  const foot = 0.06
  const drawer = index === 4 ? h * 0.24 : 0
  const bottom = foot + drawer
  const rack = h - bottom
  const front = d / 2

  block(w * 0.94, foot, d - 0.06, 0, foot / 2, -0.03, looks.dark)
  carcass(block, w, d, foot, h - foot, looks, 0.03)

  /** A bottle lying with its base towards the front. */
  const lying = (x: number, y: number) => {
    disk(block, 0.078, d * 0.6, 0.078, x, y, -0.01, looks.black).rotation.x = Math.PI / 2
    disk(block, 0.05, 0.004, 0.05, x, y, d * 0.3 - 0.008, looks.metal).rotation.x = Math.PI / 2
  }
  const columns = Math.max(3, Math.floor((w - 0.06) / 0.13))
  const rows = Math.max(3, Math.floor(rack / 0.15))
  const [cell, tier] = [(w - 0.06) / columns, (rack - 0.06) / rows]

  if (index === 1) {
    const span = w - 0.06
    const squares = Math.max(1, Math.round((rack - 0.06) / span))
    const each = (rack - 0.06) / squares

    for (let n = 0; n < squares; n++) {
      const y = bottom + 0.03 + each * (n + 0.5)

      for (const lean of [-1, 1]) {
        block(0.022, Math.hypot(span, each), d * 0.9, 0, y, -d * 0.03, looks.paint).rotation.z = lean * Math.atan2(span, each)
      }
      lying(0, y + each * 0.28)
      lying(0, y - each * 0.28)
      lying(-span * 0.3, y)
      lying(span * 0.3, y)
    }
  } else {
    for (let row = 0; row < rows; row++) {
      const y = bottom + 0.03 + tier * row

      if (index !== 2 && row > 0) {
        block(w - 0.06, 0.016, d * 0.9, 0, y, -d * 0.03, looks.paint)
      } else if (index === 2) {
        for (const z of [-d * 0.25, d * 0.22]) {
          block(w - 0.06, 0.018, 0.035, 0, y + 0.012, z, looks.paint)
        }
      }
      for (let column = 0; column < columns; column++) {
        lying(-w / 2 + 0.03 + cell * (column + 0.5), y + 0.05 + (index === 2 ? 0.015 : 0))
      }
    }
    if (index === 0 || index === 4) {
      for (let column = 1; column < columns; column++) {
        block(0.016, rack - 0.06, d * 0.9, -w / 2 + 0.03 + cell * column, bottom + rack / 2, -d * 0.03, looks.paint)
      }
    }
  }

  if (index === 3) {
    door(block, { x: 0, y: bottom + rack / 2, w: w - 0.01, h: rack - 0.012 }, front + 0.012, 0.05, looks.black, looks.glass, looks.metal, true)
  } else if (index === 4) {
    block(w - 0.012, drawer - 0.014, 0.02, 0, foot + drawer / 2, front, looks.paint)
    block(w * 0.32, 0.016, 0.026, 0, foot + drawer * 0.68, front + 0.016, looks.metal)
    block(w - 0.06, 0.025, d - 0.02, 0, bottom, 0, looks.paint)
  }
}

/** The dining chair a booster seat is strapped on. */
function chairUnder(block: Block, w: number, d: number, seat: number, h: number, looks: Looks) {
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      block(0.035, seat, 0.035, side * w * 0.42, seat / 2, end * d * 0.4, looks.dark)
    }
    block(0.035, h - seat, 0.035, side * w * 0.42, (h + seat) / 2, -d * 0.4, looks.dark)
  }
  rounded(block, w, 0.045, d * 0.92, 0, seat, 0, 0.012, looks.dark)
  rounded(block, w * 0.94, h * 0.12, 0.03, 0, h * 0.92, -d * 0.4, 0.01, looks.dark)
}

/** What sets apart the two boosters whose high chairs differ only in their legs: a moulded shell, or padded rolls. */
function boosterShell(block: Block, index: number, wide: number, deep: number, seat: number, arm: number, back: number, looks: Looks) {
  if (index === 3) {
    for (const side of [-1, 1]) {
      rounded(block, 0.06, arm - seat + 0.03, deep, side * wide * 0.47, (arm + seat) / 2, 0, 0.028, looks.paint)
    }
    disk(block, wide, 0.05, back * 0.42, 0, seat + back * 0.8, -deep / 2 + 0.02, looks.paint).rotation.x = Math.PI / 2
  } else if (index === 4) {
    for (const side of [-1, 1]) {
      rod(block, [side * wide * 0.5, arm + 0.02, -deep / 2], [side * wide * 0.5, arm + 0.02, deep * 0.42], 0.045, looks.white)
    }
    rod(block, [-wide * 0.46, seat + back * 0.86, -deep / 2 + 0.06], [wide * 0.46, seat + back * 0.86, -deep / 2 + 0.06], 0.055, looks.white)
  }
}

/** A child's high chair, or a booster on a chair: legs, seat, back, arms and tray. */
function highChair(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const booster = /booster/i.test(item.label)
  const base = booster ? h * 0.48 : 0
  const seat = booster ? base + 0.11 : h * 0.57
  const back = h - seat
  const wide = w * (booster ? 0.72 : 0.68)
  const deep = d * 0.5
  const z = booster ? 0 : -d * 0.08

  if (booster) {
    chairUnder(block, w * 0.9, d * 0.9, base, h * 0.96, looks)
    rounded(block, wide, 0.08, deep, 0, base + 0.065, z, index === 1 ? 0.008 : 0.035, looks.paint)
  } else if (index === 3) {
    disk(block, w * 0.9, 0.04, d * 0.9, 0, 0.02, 0, looks.white)
    rod(block, [0, 0.04, z], [0, seat - 0.05, z], 0.035, looks.metal)
  } else if (index === 1) {
    for (const side of [-1, 1]) {
      const x = side * w * 0.4

      rod(block, [x, 0.02, -d * 0.4], [x, h * 0.96, -d * 0.22], 0.022, looks.paint)
      block(0.04, 0.04, d * 0.86, x, 0.02, 0, looks.paint)
    }
    block(w * 0.8, 0.025, d * 0.5, 0, h * 0.28, -d * 0.1, looks.paint)
  } else if (index === 4) {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        rod(block, [side * w * 0.42, 0, end * d * 0.45], [side * w * 0.34, seat - 0.05, -end * d * 0.2], 0.014, looks.metal)
      }
    }
  } else {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        rod(block, [side * w * 0.46, 0, end * d * 0.46], [side * w * 0.3, seat - 0.03, z + end * deep * 0.4], 0.018, looks.paint)
      }
      rod(block, [side * w * 0.4, h * 0.22, -d * 0.35], [side * w * 0.4, h * 0.22, d * 0.35], 0.012, looks.paint)
    }
    rod(block, [-w * 0.4, h * 0.22, d * 0.35], [w * 0.4, h * 0.22, d * 0.35], 0.012, looks.paint)
  }

  if (!booster) {
    rounded(block, wide, 0.05, deep, 0, seat - 0.025, z, 0.012, looks.paint)
  }

  if (index === 2) {
    for (let slat = -2; slat <= 2; slat++) {
      rod(block, [slat * wide * 0.2, seat, z - deep / 2 + 0.02], [slat * wide * 0.2, h - 0.04, z - deep / 2 + 0.02], 0.01, looks.paint)
    }
    rounded(block, wide, 0.06, 0.035, 0, h - 0.03, z - deep / 2 + 0.02, 0.012, looks.paint)
  } else if (index === 1) {
    rounded(block, wide, back * 0.22, 0.03, 0, h - back * 0.14, z - deep / 2 + 0.03, 0.01, looks.paint)
  } else {
    rounded(block, wide, back * 0.78, 0.05, 0, seat + back * 0.5, z - deep / 2 + 0.02, index === 3 ? 0.08 : 0.025, looks.paint)
  }

  const arm = seat + back * 0.36

  for (const side of [-1, 1]) {
    block(0.028, arm - seat, 0.028, side * wide * 0.47, (arm + seat) / 2, z + deep * 0.3, looks.paint)
    rounded(block, 0.045, 0.035, deep, side * wide * 0.47, arm, z, 0.012, looks.paint)
  }

  if (booster) {
    boosterShell(block, index, wide, deep, seat, arm, back, looks)
  }

  if (booster && index === 3) {
    disk(block, wide * 1.2, 0.028, deep * 0.75, 0, arm + 0.04, deep * 0.52, looks.white)
  } else if (index === 1) {
    rod(block, [-wide * 0.47, arm, z + deep / 2], [wide * 0.47, arm, z + deep / 2], 0.016, looks.paint)
    rod(block, [0, seat, z + deep * 0.46], [0, arm, z + deep / 2], 0.012, looks.black)
  } else {
    rounded(block, wide * 1.22, 0.028, deep * 0.55, 0, arm + 0.026, z + deep * 0.52, 0.012, index === 2 ? looks.paint : looks.white)
  }
}

/** One support of a plant stand, `across` wide and `tall` high, at `x`. */
function support(block: Block, x: number, across: number, tall: number, index: number, looks: Looks) {
  const top = Math.min(0.03, tall * 0.08)

  if (index === 0) {
    for (let leg = 0; leg < 3; leg++) {
      const turn = (leg * Math.PI * 2) / 3 + Math.PI / 6

      rod(block, [x + Math.cos(turn) * across * 0.32, tall - top, Math.sin(turn) * across * 0.32],
        [x + Math.cos(turn) * across * 0.48, 0, Math.sin(turn) * across * 0.48], 0.014, looks.paint)
    }
    disk(block, across * 0.82, top, across * 0.82, x, tall - top / 2, 0, looks.paint)
  } else if (index === 1) {
    const half = across * 0.4

    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        block(0.016, tall, 0.016, x + side * half, tall / 2, end * half, looks.black)
      }
      for (const y of [0.1, tall - top]) {
        block(0.016, 0.016, half * 2, x + side * half, y, 0, looks.black)
        block(half * 2, 0.016, 0.016, x, y, side * half, looks.black)
      }
    }
    block(half * 2.1, top, half * 2.1, x, tall - top / 2, 0, looks.paint)
  } else if (index === 2) {
    disk(block, across * 0.8, top * 1.5, across * 0.8, x, top * 0.75, 0, looks.white)
    disk(block, across * 0.42, tall - top * 3, across * 0.42, x, tall / 2, 0, looks.white, 1.35)
    disk(block, across * 0.8, top * 1.5, across * 0.8, x, tall - top * 0.75, 0, looks.white)
  } else if (index === 3) {
    rounded(block, across * 0.68, tall, across * 0.68, x, tall / 2, 0, 0.008, looks.dark)
  } else {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        rod(block, [x + side * across * 0.36, 0, end * across * 0.36], [x + side * across * 0.36, tall + 0.07, end * across * 0.36], 0.007, looks.metal)
      }
    }
    for (const y of [tall - 0.012, tall + 0.07]) {
      const hoop = block(1, 1, 1, x, y, 0, looks.metal, new THREE.TorusGeometry(across * 0.5, 0.009, 8, 36))

      hoop.rotation.x = Math.PI / 2
    }
    disk(block, across * 0.94, top * 0.6, across * 0.94, x, tall - top, 0, looks.metal)
  }
}

/** A plant on its stand; a tiered stand holds three at different heights. */
function plantStand(block: Block, item: Product, { w, d, h }: Size, index: number, looks: Looks) {
  const tiered = /tiered/i.test(item.label)
  const places = tiered
    ? [[-w * 0.32, w * 0.34, h * 0.36], [0, w * 0.34, h * 0.62], [w * 0.32, w * 0.34, h * 0.48]]
    : [[0, Math.min(w, d) * 0.82, h * (/pedestal/i.test(item.label) ? 0.64 : 0.5)]]

  for (const [n, [x, across, tall]] of places.entries()) {
    const spread = Math.min(across * (tiered ? 1.1 : 1.2), d)
    const raised: Block = (bw, bh, bd, px, py, pz, look, geometry) => block(bw, bh, bd, px + x, py + tall, pz, look, geometry)

    support(block, x, Math.min(across, d), tall, index, looks)
    plantModel(raised, { width: spread, height: h - tall, depth: spread }, item.color, Math.round(item.width * 13 + item.height * 7 + item.depth) + n)
  }
}

/** Models the dining room's cabinets, high chairs and plant stands in their chosen construction. */
export function diningFloorPreset(block: Block, item: Product, size: Size, paint: THREE.Material) {
  const design = catalogDesign(item.label, item.style)

  if (!design) {
    return false
  }

  const { index } = design
  const looks = looksFor(item.color, paint)

  switch (design.family) {
    case "diningDisplay":
      display(block, size, index, looks)
      break
    case "diningHutch":
      hutch(block, size, index, looks)
      break
    case "diningBar":
      bar(block, size, index, looks)
      break
    case "diningWine":
      wine(block, size, index, looks)
      break
    case "diningHighChair":
      highChair(block, item, size, index, looks)
      break
    case "diningStand":
      plantStand(block, item, size, index, looks)
      break
    default:
      return false
  }

  return true
}
