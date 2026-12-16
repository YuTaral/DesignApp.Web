import * as THREE from "three"

import { arch, bedding, canePanel, curve, flutes, roundSkirt, soft, squareSkirt, stadium, type Draw, type Kit, type Plinth } from "./extra-kit"
import { across, atCorners, disk, knob, rod } from "./model-parts"

/*
 * Constructions the trending products of several rooms share, each made for a variant by its options: storage, tables,
 * seats, lamps, appliances, baths... Every one says how a design style treats it: feet under it, its own legs in the
 * style's finish, or the style's finish all over.
 */

/** A trending product's construction: how it is drawn and how a design style treats it. */
export type ExtraConstruction = { draw: Draw; stands: "flat" | "legged" | "finished"; plinth?: Plinth }

const flat = (draw: Draw): ExtraConstruction => ({ draw, stands: "flat" })
const legged = (draw: Draw): ExtraConstruction => ({ draw, stands: "legged" })
const finished = (draw: Draw): ExtraConstruction => ({ draw, stands: "finished" })

/** An upright cylinder of the given size, standing on `bottom`. */
function pillar(k: Kit, w: number, h: number, d: number, x: number, bottom: number, z: number, look: THREE.Material = k.paint, taper = 1) {
  return disk(k.block, w, h, d, x, bottom + h / 2, z, look, taper)
}

/** Four round legs from the floor to `top`. */
function legs(k: Kit, top: number, look: THREE.Material = k.looks.wood, radius = 0.018, w = k.w, d = k.d) {
  const inset = Math.min(0.06, w * 0.15, d * 0.15)

  atCorners((side, end) => {
    rod(k.block, [side * (w / 2 - inset), 0, end * (d / 2 - inset)], [side * (w / 2 - inset), top, end * (d / 2 - inset)], radius, look)
  })
}

/** What a storage piece's doors or drawers look like. */
type Front = "fluted" | "cane" | "glass" | "slab" | "slats" | "open" | "arched"

/** One door or drawer front, centred at x and y on the plane z. */
function frontPanel(k: Kit, kind: Front, w: number, h: number, x: number, y: number, z: number) {
  if (w < 0.02 || h < 0.02) {
    return
  }

  switch (kind) {
    case "fluted":
      flutes(k, w, h, x, y, z)
      break
    case "cane":
      canePanel(k, w, h, x, y, z + 0.01)
      break
    case "glass":
      k.block(w, h, 0.02, x, y, z + 0.01)
      k.block(w * 0.82, h * 0.88, 0.012, x, y, z + 0.022, k.looks.mirror)
      break
    case "slats":
      k.block(w, h, 0.012, x, y, z + 0.006, k.looks.dark)
      across(w, Math.max(3, Math.round(w / 0.05)), (at) => {
        k.block(w / Math.max(3, Math.round(w / 0.05)) * 0.6, h, 0.022, x + at, y, z + 0.017)
      })
      break
    case "open":
      k.block(w, h, 0.012, x, y, z + 0.004, k.looks.dark)
      k.block(w, Math.min(0.02, h / 6), 0.025, x, y, z + 0.012)
      break
    case "arched":
      k.block(w, h, 0.012, x, y, z + 0.006, k.looks.dark)
      arch(k, w * 0.86, h * 0.9, 0.02, x, y - h * 0.45, z + 0.02)
      break
    default:
      k.block(w, h, 0.022, x, y, z + 0.011)
  }
}

/** What stands on a storage piece. */
type Topper = "none" | "hutch" | "arch" | "basin" | "stone" | "bench" | "coffee" | "curved"

/**
 * A storage piece: a carcass on a recessed plinth, its front divided into columns and rows of one kind of front, with
 * something on top when asked.
 */
export function cab(front: Front, cols: number, rows: number, top: Topper = "none") {
  return flat((k) => {
    const share = { none: 1, stone: 0.95, curved: 1, basin: 0.86, bench: 0.9, coffee: 0.42, hutch: 0.42, arch: 1 }[top]
    const body = k.h * share
    const foot = Math.min(0.09, body * 0.12)
    const height = body - foot
    const z = k.d / 2 - 0.035

    k.block(k.w * 0.9, foot, k.d * 0.8, 0, foot / 2, -0.02, k.looks.dark)

    if (top === "curved") {
      stadium(k, k.w, height, k.d - 0.03, foot)
    } else if (top === "arch") {
      arch(k, k.w, height, k.d - 0.04, 0, foot, -0.02)
    } else {
      k.block(k.w, height, k.d - 0.04, 0, foot + height / 2, -0.02)
    }

    const usable = top === "arch" ? height - Math.min(k.w / 2, height * 0.55) * 0.8 : height
    const span = top === "curved" ? Math.max(k.w - k.d, k.w * 0.5) : k.w - 0.03
    const cell = usable / rows

    across(span, cols, (x) => {
      for (let row = 0; row < rows; row++) {
        const y = foot + cell * (row + 0.5)

        frontPanel(k, front, span / cols - 0.02, cell - 0.025, x, y, z + (top === "curved" ? 0.015 : 0))

        if (front !== "open") {
          knob(k.block, 0.024, x, y + Math.min(cell * 0.32, 0.3), k.d / 2 + 0.01, k.looks.brass)
        }
      }
    })

    switch (top) {
      case "stone":
        k.block(k.w + 0.02, k.h - body, k.d, 0, (k.h + body) / 2, 0, k.looks.white)
        break
      case "bench":
        soft(k, k.w, k.h - body, k.d * 0.95, 0, (k.h + body) / 2, 0, k.looks.throw, 0.03)
        break
      case "basin":
        k.block(k.w + 0.02, 0.035, k.d, 0, body + 0.018, 0, k.looks.white)
        pillar(k, Math.min(0.46, k.w * 0.55), k.h - body - 0.035, k.d * 0.72, 0, body + 0.035, 0, k.looks.white, 0.75)
        rod(k.block, [0, body, -k.d * 0.42], [0, k.h, -k.d * 0.42], 0.012, k.looks.brass)
        break
      case "coffee":
        k.block(k.w + 0.02, 0.035, k.d, 0, body + 0.018, 0, k.looks.white)
        k.block(k.w, k.h - body - 0.035, 0.03, 0, (k.h + body) / 2, -k.d / 2 + 0.015)
        k.block(k.w, 0.03, k.d * 0.55, 0, k.h - 0.015, -k.d * 0.22)
        soft(k, Math.min(0.34, k.w * 0.4), Math.min(0.38, (k.h - body) * 0.6), k.d * 0.6, -k.w * 0.18, body + 0.035 + Math.min(0.38, (k.h - body) * 0.6) / 2, -k.d * 0.1, k.looks.black, 0.02)

        for (const at of [0.14, 0.28]) {
          pillar(k, 0.085, 0.1, 0.085, k.w * at, body + 0.035, 0, k.looks.linen)
        }

        break
      case "hutch": {
        const upper = k.h - body

        k.block(k.w + 0.02, 0.035, k.d, 0, body + 0.018, 0)
        k.block(k.w, upper - 0.035, 0.025, 0, body + 0.035 + (upper - 0.035) / 2, -k.d / 2 + 0.013)

        for (const x of [-k.w / 2 + 0.015, 0, k.w / 2 - 0.015]) {
          k.block(0.03, upper - 0.035, k.d * 0.6, x, body + 0.035 + (upper - 0.035) / 2, -k.d * 0.2)
        }

        for (const level of [0.36, 0.68, 0.985]) {
          k.block(k.w, 0.03, k.d * 0.6, 0, body + upper * level, -k.d * 0.2)
        }

        break
      }
    }
  })
}

/** Open shelving: plain, with arched sides, a leaning ladder, or wavy-ended. */
export function shelf(rows: number, cols: number, kind: "open" | "arch" | "ladder" | "house") {
  return finished((k) => {
    const roof = kind === "house" ? k.h * 0.22 : 0
    const body = k.h - roof

    if (kind === "ladder") {
      for (const side of [-1, 1]) {
        rod(k.block, [side * (k.w / 2 - 0.015), 0, k.d / 2 - 0.02], [side * (k.w / 2 - 0.015), k.h, -k.d / 2 + 0.02], 0.018, k.paint)
      }

      for (let row = 1; row <= rows; row++) {
        const at = row / (rows + 0.4)

        k.block(k.w, 0.025, k.d * (1 - at * 0.75), 0, k.h * at, -k.d / 2 + k.d * (1 - at * 0.75) / 2)
      }

      return
    }

    if (kind === "arch") {
      arch(k, k.w, k.h, 0.025, 0, 0, -k.d / 2 + 0.013)
    } else {
      k.block(k.w, body, 0.02, 0, body / 2, -k.d / 2 + 0.01)
    }

    const usable = kind === "arch" ? k.h - Math.min(k.w / 2, k.h * 0.55) * 0.55 : body

    for (let col = 0; col <= cols; col++) {
      k.block(0.028, usable, k.d, (col / cols - 0.5) * (k.w - 0.028), usable / 2, 0)
    }

    for (let row = 0; row <= rows; row++) {
      k.block(k.w, 0.028, k.d, 0, 0.014 + (row / rows) * (usable - 0.028), 0)
    }

    across(k.w - 0.1, cols, (x, n) => {
      const cell = usable / rows
      const row = n % rows
      const size = Math.min(cell * 0.55, k.w / cols * 0.45)

      soft(k, size, size, k.d * 0.6, x, row * cell + 0.028 + size / 2, 0, [k.looks.throw, k.looks.cane, k.looks.linen][n % 3], 0.02)
    })

    if (kind === "house") {
      for (const side of [-1, 1]) {
        rod(k.block, [side * (k.w / 2 - 0.015), body, 0], [0, k.h - 0.015, 0], 0.018, k.paint)
      }
    }
  })
}

/** What a table stands on. */
type TableBase = "pedestal" | "slabs" | "trestle" | "legs" | "drum" | "fluted" | "cross" | "arches"

/** Where a style raises each base that has no corners to put feet under. */
const tablePlinths: Partial<Record<TableBase, Plinth>> = {
  pedestal: (k) => ({ w: Math.min(k.w, k.d) * 0.58, d: Math.min(k.w, k.d) * 0.58, round: true }),
  drum: (k) => ({ w: k.w * 0.58, d: k.d * 0.58, round: true }),
  fluted: (k) => ({ w: k.w * 0.58, d: k.d * 0.58, round: true }),
  cross: (k) => ({ w: Math.min(k.w, k.d) * 0.6, d: Math.min(k.w, k.d) * 0.6, round: true }),
  slabs: (k) => ({ w: k.w * 0.6 + Math.min(0.09, k.w * 0.15), d: k.d * 0.72, round: false }),
  arches: (k) => ({ w: k.w * 0.6 + Math.min(0.09, k.w * 0.15), d: k.d * 0.72, round: false }),
}

/** A table: a rectangular, oval or round top on one kind of base. */
export function table(base: TableBase, top: "rect" | "oval" | "round") {
  const draw: Draw = (k) => {
    const t = Math.min(0.045, k.h * 0.12)
    const under = k.h - t
    const thin = Math.min(k.w, k.d)

    if (top === "rect") {
      k.block(k.w, t, k.d, 0, k.h - t / 2, 0)
    } else if (top === "oval" && k.w > k.d) {
      stadium(k, k.w, t, k.d, under)
    } else {
      pillar(k, k.w, t, k.d, 0, under, 0)
    }

    switch (base) {
      case "pedestal":
        pillar(k, thin * 0.26, under, thin * 0.26, 0, 0, 0, k.paint, 1.35)
        pillar(k, thin * 0.58, 0.03, thin * 0.58, 0, 0, 0)
        break
      case "drum":
        pillar(k, k.w * 0.58, under, k.d * 0.58, 0, 0, 0)
        break
      case "fluted":
        pillar(k, k.w * 0.54, under, k.d * 0.54, 0, 0, 0)

        for (let n = 0; n < 28; n++) {
          const angle = (n * Math.PI) / 14

          k.block(1, 1, 1, Math.sin(angle) * k.w * 0.27, under / 2, Math.cos(angle) * k.d * 0.27, k.paint, new THREE.CylinderGeometry(0.017, 0.017, under, 8))
        }

        break
      case "slabs":
        for (const side of [-1, 1]) {
          k.block(Math.min(0.09, k.w * 0.15), under, k.d * 0.72, side * k.w * 0.3, under / 2, 0)
        }

        break
      case "arches":
        for (const side of [-1, 1]) {
          const part = arch(k, k.d * 0.72, under, Math.min(0.09, k.w * 0.15), side * k.w * 0.3, 0, 0)

          part.rotation.y = Math.PI / 2
        }

        break
      case "cross":
        for (const turn of [0.785, -0.785]) {
          const part = k.block(Math.hypot(k.w, k.d) * 0.62, under, 0.06, 0, under / 2, 0)

          part.rotation.y = turn
        }

        break
      case "trestle":
        for (const side of [-1, 1]) {
          for (const end of [-1, 1]) {
            rod(k.block, [side * k.w * 0.36, 0, end * k.d * 0.38], [side * k.w * 0.36, under, end * k.d * 0.08], 0.026, k.looks.wood)
          }
        }

        rod(k.block, [-k.w * 0.36, under * 0.4, 0], [k.w * 0.36, under * 0.4, 0], 0.022, k.looks.wood)
        break
      default:
        legs(k, under, k.looks.wood, 0.024, k.w * (top === "rect" ? 1 : 0.78), k.d * (top === "rect" ? 1 : 0.78))
    }
  }

  return base === "legs" || base === "trestle" ? legged(draw) : { ...flat(draw), plinth: tablePlinths[base] }
}

/** A seat's back. */
type Back = "none" | "curved" | "channel" | "slats" | "cane" | "square" | "arched"

/** What a seat stands on. */
type SeatBase = "legs" | "drum" | "skirt" | "flat" | "star" | "rockers"

/**
 * Upholstered or wooden seating, from a stool to a sectional: a number of seats, a back, arms or none, on one kind of
 * base. `seatAt` is the seat's height as a share of the whole.
 */
export function seat(places: number, back: Back, arms: boolean, base: SeatBase, seatAt = 0.55) {
  const draw: Draw = (k) => {
    const top = k.h * (back === "none" ? 1 : seatAt)
    const cushion = Math.min(0.14, top * 0.35)
    const under = top - cushion
    const arm = arms ? Math.min(0.16, k.w * 0.14) : 0
    const rear = back === "none" ? 0 : Math.min(0.16, k.d * 0.2)

    switch (base) {
      case "legs":
        legs(k, under, k.looks.wood, 0.02)
        k.block(k.w * 0.94, Math.min(0.05, under * 0.3), k.d * 0.94, 0, under - Math.min(0.05, under * 0.3) / 2, 0, k.looks.wood)
        break
      case "drum":
        pillar(k, k.w * 0.82, under, k.d * 0.82, 0, 0, 0)
        break
      case "skirt":
        if (places === 1 && back === "none") {
          roundSkirt(k, k.w, k.d, under)
        } else {
          squareSkirt(k, under)
        }

        break
      case "star":
        rod(k.block, [0, 0.05, 0], [0, under, 0], 0.025, k.looks.black)

        for (let n = 0; n < 5; n++) {
          const angle = (n * Math.PI * 2) / 5

          rod(k.block, [0, 0.07, 0], [Math.sin(angle) * k.w * 0.42, 0.03, Math.cos(angle) * k.d * 0.42], 0.016, k.looks.black)
        }

        break
      case "rockers":
        for (const side of [-1, 1]) {
          const runner = k.block(1, 1, 1, side * k.w * 0.36, k.d * 0.6, 0, k.looks.wood, new THREE.TorusGeometry(k.d * 0.58, 0.02, 8, 28, Math.PI * 0.4).rotateZ(Math.PI * 1.3).rotateY(Math.PI / 2))

          runner.castShadow = true
          rod(k.block, [side * k.w * 0.36, 0.04, 0], [side * k.w * 0.36, under, 0], 0.02, k.looks.wood)
        }

        break
      default:
        soft(k, k.w, under, k.d, 0, under / 2, 0)
    }

    across(k.w - arm * 2, places, (x) => {
      soft(k, (k.w - arm * 2) / places - 0.008, cushion, k.d - rear, x, under + cushion / 2, rear / 2, k.paint, 0.05)
    })

    if (arm) {
      for (const side of [-1, 1]) {
        soft(k, arm, Math.min(k.h - under, cushion + k.h * 0.22), k.d, side * (k.w - arm) / 2, under + Math.min(k.h - under, cushion + k.h * 0.22) / 2, 0, k.paint, 0.065)
      }
    }

    const rise = k.h - top
    const z = -k.d / 2 + rear / 2

    switch (back) {
      case "curved":
        curve(k, k.w * 0.43, k.d * 0.43, Math.PI * 0.55, Math.PI * 1.45, under, k.h - under, Math.min(k.w, k.d) * 0.14)
        break
      case "channel":
        across(k.w - arm * 2, Math.max(4, places * 4), (x) => {
          soft(k, (k.w - arm * 2) / Math.max(4, places * 4), rise + cushion, rear, x, under + (rise + cushion) / 2, z, k.paint, 0.045)
        })
        break
      case "square":
        across(k.w - arm * 2, places, (x) => {
          soft(k, (k.w - arm * 2) / places - 0.008, rise + cushion, rear, x, under + (rise + cushion) / 2, z, k.paint, 0.06)
        })
        break
      case "arched":
        arch(k, k.w - arm * 2, rise + cushion, rear, 0, under, z)
        break
      case "slats":
        across(k.w * 0.9, Math.max(3, places * 5), (x) => {
          rod(k.block, [x, top, z], [x, k.h - 0.03, z], 0.012, k.looks.wood)
        })
        k.block(k.w * 0.96, Math.min(0.07, rise * 0.3), 0.035, 0, k.h - Math.min(0.07, rise * 0.3) / 2, z, k.looks.wood)
        break
      case "cane":
        for (const side of [-1, 1]) {
          rod(k.block, [side * (k.w / 2 - 0.02), top, z], [side * (k.w / 2 - 0.02), k.h, z], 0.018, k.looks.wood)
        }

        k.block(k.w, Math.min(0.05, rise * 0.25), 0.035, 0, k.h - Math.min(0.05, rise * 0.25) / 2, z, k.looks.wood)
        k.block(k.w - 0.08, rise * 0.68, 0.015, 0, top + rise * 0.4, z, k.looks.cane)
        break
    }
  }

  return base === "legs" || base === "star" || base === "rockers" ? legged(draw) : flat(draw)
}

/** A pouf or footstool. */
export function pouf(kind: "plain" | "fluted" | "skirt" | "mushroom" | "stack") {
  return flat((k) => {
    switch (kind) {
      case "skirt":
        roundSkirt(k, k.w, k.d, k.h - 0.06)
        soft(k, k.w, 0.1, k.d, 0, k.h - 0.05, 0, k.paint, 0.045)
        break
      case "mushroom":
        pillar(k, k.w * 0.5, k.h * 0.62, k.d * 0.5, 0, 0, 0, k.looks.linen)
        soft(k, k.w, k.h * 0.42, k.d, 0, k.h * 0.79, 0, k.paint, k.h * 0.2)
        break
      case "stack":
        for (const [n, share] of [1, 0.82].entries()) {
          pillar(k, k.w * share, k.h / 2 - 0.01, k.d * share, 0, (n * k.h) / 2, 0)
        }

        break
      case "fluted":
        pillar(k, k.w * 0.96, k.h, k.d * 0.96, 0, 0, 0)

        for (let n = 0; n < 24; n++) {
          const angle = (n * Math.PI) / 12

          k.block(1, 1, 1, Math.sin(angle) * k.w * 0.46, k.h / 2, Math.cos(angle) * k.d * 0.46, k.paint, new THREE.CylinderGeometry(Math.min(k.w, k.d) * 0.055, Math.min(k.w, k.d) * 0.055, k.h * 0.94, 10))
        }

        break
      default:
        soft(k, k.w, k.h, k.d, 0, k.h / 2, 0, k.paint, Math.min(k.h, k.w, k.d) * 0.35)
    }
  })
}

/** A floor lamp with one kind of shade. */
export function lamp(shade: "dome" | "globe" | "drum" | "pleated" | "mushroom" | "stack") {
  return legged((k) => {
    const thin = Math.min(k.w, k.d)
    const head = Math.min(k.h * 0.3, thin)
    const stem = k.h - head

    pillar(k, thin * 0.6, 0.025, thin * 0.6, 0, 0, 0, k.looks.black)
    rod(k.block, [0, 0.02, 0], [0, stem + head * 0.3, 0], 0.013, k.looks.brass)

    switch (shade) {
      case "globe":
        k.block(1, 1, 1, 0, k.h - head / 2, 0, k.looks.bulb, new THREE.SphereGeometry(head / 2, 28, 20))
        break
      case "stack":
        for (let n = 0; n < 3; n++) {
          const ball = k.block(1, 1, 1, 0, k.h - head + (head / 3) * (n + 0.5), 0, k.looks.bulb, new THREE.SphereGeometry(0.5, 24, 16))

          ball.scale.set(thin * (0.9 - n * 0.18), head / 3, thin * (0.9 - n * 0.18))
        }

        break
      case "mushroom":
      case "dome": {
        const dome = k.block(1, 1, 1, 0, stem, 0, k.paint, new THREE.SphereGeometry(0.5, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2))

        dome.scale.set(k.w, head * 2 * (shade === "dome" ? 0.6 : 1), k.d)
        k.block(1, 1, 1, 0, stem + head * 0.25, 0, k.looks.bulb, new THREE.SphereGeometry(thin * 0.14, 16, 12))
        break
      }
      case "pleated":
        pillar(k, k.w * 0.95, head, k.d * 0.95, 0, stem, 0, k.paint)

        for (let n = 0; n < 30; n++) {
          const angle = (n * Math.PI) / 15

          k.block(1, 1, 1, Math.sin(angle) * k.w * 0.475, stem + head / 2, Math.cos(angle) * k.d * 0.475, k.paint, new THREE.CylinderGeometry(thin * 0.025, thin * 0.025, head, 6))
        }

        break
      default:
        pillar(k, k.w, head, k.d, 0, stem, 0, k.paint)
    }
  })
}

/** A freestanding or integrated appliance in the product's color. */
export function appliance(kind: "fridge" | "french" | "range" | "wine" | "washer" | "stack" | "steamer") {
  return flat((k) => {
    const front = k.d / 2
    const bar = (w: number, h: number, x: number, y: number) => k.block(w, h, 0.03, x, y, front + 0.012, k.looks.brass)
    const porthole = (y: number) => {
      const size = Math.min(k.w * 0.68, k.h * 0.34)
      const rim = disk(k.block, size, 0.03, size, 0, y, front, k.looks.metal)
      const glass = disk(k.block, size * 0.78, 0.045, size * 0.78, 0, y, front, k.looks.black)

      rim.rotation.x = glass.rotation.x = Math.PI / 2
    }

    soft(k, k.w, k.h, k.d - 0.02, 0, k.h / 2, -0.01, k.paint, 0.025)

    switch (kind) {
      case "french":
        k.block(0.008, k.h * 0.6, 0.012, 0, k.h * 0.69, front - 0.014, k.looks.dark)
        k.block(k.w * 0.98, 0.008, 0.012, 0, k.h * 0.38, front - 0.014, k.looks.dark)
        bar(0.02, k.h * 0.3, -0.04, k.h * 0.66)
        bar(0.02, k.h * 0.3, 0.04, k.h * 0.66)
        bar(k.w * 0.6, 0.02, 0, k.h * 0.32)
        break
      case "fridge":
        k.block(k.w * 0.98, 0.008, 0.012, 0, k.h * 0.36, front - 0.014, k.looks.dark)
        bar(0.02, k.h * 0.28, k.w * 0.36, k.h * 0.6)
        bar(0.02, k.h * 0.14, k.w * 0.36, k.h * 0.24)
        break
      case "range":
        k.block(k.w * 0.98, 0.02, k.d * 0.9, 0, k.h + 0.01, -0.02, k.looks.black)
        k.block(k.w * 0.82, k.h * 0.4, 0.015, 0, k.h * 0.4, front - 0.005, k.looks.black)
        bar(k.w * 0.7, 0.022, 0, k.h * 0.66)

        across(k.w * 0.8, 5, (x) => {
          knob(k.block, 0.035, x, k.h * 0.86, front + 0.008, k.looks.brass)
        })
        break
      case "wine":
        k.block(k.w * 0.84, k.h * 0.82, 0.015, 0, k.h * 0.53, front - 0.005, k.looks.black)

        for (const level of [0.28, 0.46, 0.64, 0.8]) {
          k.block(k.w * 0.8, 0.018, 0.02, 0, k.h * level, front + 0.004, k.looks.wood)
        }

        bar(0.018, k.h * 0.4, k.w * 0.45, k.h * 0.55)
        break
      case "washer":
        porthole(k.h * 0.44)
        k.block(k.w * 0.9, k.h * 0.11, 0.015, 0, k.h * 0.9, front - 0.005, k.looks.black)
        break
      case "stack":
        porthole(k.h * 0.26)
        porthole(k.h * 0.74)
        k.block(k.w * 0.98, 0.012, 0.012, 0, k.h * 0.5, front - 0.014, k.looks.dark)
        break
      case "steamer":
        k.block(k.w * 0.82, k.h * 0.86, 0.015, 0, k.h * 0.51, front - 0.005, k.looks.mirror)
        bar(0.018, k.h * 0.3, k.w * 0.44, k.h * 0.55)
        break
    }
  })
}

/** A freestanding bath. */
export function tub(kind: "oval" | "stone" | "claw" | "fluted" | "japanese" | "slipper") {
  const draw: Draw = (k) => {
    const lift = kind === "claw" ? k.h * 0.18 : 0
    const height = k.h - lift
    const body = kind === "japanese" ? k.looks.wood : k.paint

    if (kind === "stone" || kind === "japanese") {
      soft(k, k.w, height, k.d, 0, height / 2, 0, body, kind === "stone" ? 0.09 : 0.03)
      soft(k, k.w * 0.86, 0.03, k.d * 0.78, 0, k.h - 0.008, 0, k.looks.mirror, 0.012)
    } else {
      stadium(k, k.w, height, k.d, lift, body)
      stadium(k, k.w * 0.9, 0.012, k.d * 0.82, k.h - 0.004, k.looks.mirror)
    }

    if (kind === "fluted") {
      across(k.w - k.d, Math.round((k.w - k.d) / 0.05), (x) => {
        k.block(1, 1, 1, x, height / 2, k.d / 2, k.paint, new THREE.CylinderGeometry(0.022, 0.022, height * 0.94, 8))
      })
    }

    if (kind === "slipper") {
      arch(k, k.d * 0.96, k.h * 0.35, 0.05, -k.w / 2 + 0.05, k.h * 0.92, 0).rotation.y = Math.PI / 2
    }

    if (lift) {
      atCorners((side, end) => {
        rod(k.block, [side * k.w * 0.32, 0, end * k.d * 0.36], [side * k.w * 0.3, lift + 0.03, end * k.d * 0.28], 0.035, k.looks.brass)
      })
    }
  }

  return kind === "claw" ? legged(draw) : flat(draw)
}

/** A freestanding basin. */
export function basin(kind: "pedestal" | "fluted" | "block" | "legs") {
  const draw: Draw = (k) => {
    const bowl = Math.min(0.16, k.h * 0.2)
    const under = k.h - bowl

    switch (kind) {
      case "block":
        soft(k, k.w, k.h, k.d, 0, k.h / 2, 0, k.paint, 0.04)
        break
      case "legs":
        legs(k, under, k.looks.brass, 0.014)
        k.block(k.w * 0.9, 0.02, k.d * 0.85, 0, under * 0.35, 0, k.looks.brass)
        soft(k, k.w, bowl, k.d, 0, under + bowl / 2, 0, k.paint, 0.03)
        break
      case "fluted":
        pillar(k, k.w * 0.94, k.h, k.d * 0.94, 0, 0, 0)

        for (let n = 0; n < 32; n++) {
          const angle = (n * Math.PI) / 16

          k.block(1, 1, 1, Math.sin(angle) * k.w * 0.47, k.h / 2, Math.cos(angle) * k.d * 0.47, k.paint, new THREE.CylinderGeometry(0.02, 0.02, k.h * 0.96, 8))
        }

        break
      default:
        pillar(k, k.w * 0.34, under, k.d * 0.34, 0, 0, 0, k.paint, 1.25)
        pillar(k, k.w, bowl, k.d, 0, under, 0, k.paint, 0.6)
    }

    pillar(k, k.w * 0.72, 0.01, k.d * 0.66, 0, k.h - 0.004, 0.02, k.looks.mirror)
  }

  return kind === "legs" ? legged(draw) : flat(draw)
}

/** A toilet: with a tank, tankless, or with a smart seat and side panel. */
export function toilet(kind: "tank" | "tankless" | "smart") {
  return flat((k) => {
    const seatAt = Math.min(0.43, k.h * (kind === "tankless" ? 0.85 : 0.52))
    const tank = kind === "tank" ? k.d * 0.28 : k.d * 0.1
    const bowl = k.d - tank

    soft(k, k.w * 0.92, seatAt, bowl, 0, seatAt / 2, tank / 2, k.paint, k.w * 0.3)
    soft(k, k.w, 0.035, bowl, 0, seatAt + 0.018, tank / 2, kind === "smart" ? k.looks.linen : k.looks.white, 0.015)
    soft(k, k.w * (kind === "tank" ? 1 : 0.9), k.h - (kind === "tank" ? 0 : 0.01), tank, 0, k.h / 2, -k.d / 2 + tank / 2, k.paint, 0.03)

    if (kind === "smart") {
      k.block(0.035, 0.035, bowl * 0.5, k.w / 2 + 0.018, seatAt + 0.018, tank / 2, k.looks.metal)
    }
  })
}

/** A glass-fronted cabin: a sauna, a focus booth or a drying cabinet. */
export function cabin(inside: "bench" | "desk" | "rails") {
  return flat((k) => {
    const wall = 0.04

    k.block(k.w, wall, k.d, 0, wall / 2, 0)
    k.block(k.w, wall, k.d, 0, k.h - wall / 2, 0)
    k.block(k.w, k.h, wall, 0, k.h / 2, -k.d / 2 + wall / 2)

    for (const side of [-1, 1]) {
      k.block(wall, k.h, k.d, side * (k.w / 2 - wall / 2), k.h / 2, 0)
    }

    k.block(k.w - wall * 2, k.h - wall * 2, 0.012, 0, k.h / 2, k.d / 2 - 0.01, k.looks.sheer)
    k.block(0.018, k.h * 0.2, 0.03, k.w * 0.3, k.h * 0.5, k.d / 2 + 0.005, k.looks.brass)
    k.block(k.w * 0.6, 0.012, 0.03, 0, k.h - wall - 0.012, 0, k.looks.bulb)

    switch (inside) {
      case "bench":
        k.block(k.w - wall * 2, 0.05, k.d * 0.42, 0, k.h * 0.24, -k.d * 0.25, k.looks.cane)
        k.block(k.w - wall * 2, 0.05, k.d * 0.3, 0, k.h * 0.44, -k.d * 0.33, k.looks.cane)
        break
      case "desk":
        k.block(k.w - wall * 2, 0.035, k.d * 0.45, 0, Math.min(0.75, k.h * 0.4), -k.d * 0.25, k.looks.wood)
        soft(k, k.w * 0.4, Math.min(0.46, k.h * 0.25), k.d * 0.3, 0, Math.min(0.46, k.h * 0.25) / 2 + wall, k.d * 0.15, k.looks.throw)
        break
      case "rails":
        for (const level of [0.4, 0.62, 0.84]) {
          rod(k.block, [-k.w / 2 + wall, k.h * level, 0], [k.w / 2 - wall, k.h * level, 0], 0.012, k.looks.metal)
        }

        soft(k, k.w * 0.55, k.h * 0.2, 0.06, 0, k.h * 0.73, 0, k.looks.linen, 0.02)
        break
    }
  })
}

/** A frame on uprights for hanging things: towels, coats, laundry or clothes. */
export function rack(kind: "ladder" | "tree" | "airer" | "valet" | "rail") {
  return finished((k) => {
    const x = k.w / 2 - 0.02
    const uprights = (height: number) => {
      for (const side of [-1, 1]) {
        rod(k.block, [side * x, 0, 0], [side * x, height, 0], 0.016, k.paint)
        rod(k.block, [side * x, 0.016, -k.d / 2], [side * x, 0.016, k.d / 2], 0.016, k.paint)
      }
    }

    switch (kind) {
      case "tree":
        rod(k.block, [0, 0, 0], [0, k.h, 0], 0.022, k.paint)
        disk(k.block, k.w * 0.7, 0.025, k.d * 0.7, 0, 0.013, 0, k.paint)

        for (let n = 0; n < 8; n++) {
          const angle = (n * Math.PI) / 4
          const y = k.h * (n % 2 ? 0.82 : 0.92)

          rod(k.block, [0, y, 0], [Math.sin(angle) * k.w * 0.45, y + k.h * 0.05, Math.cos(angle) * k.d * 0.45], 0.012, k.paint)
        }

        break
      case "ladder":
        for (const side of [-1, 1]) {
          rod(k.block, [side * x, 0, k.d / 2], [side * x, k.h, -k.d / 2], 0.018, k.paint)
        }

        for (let n = 1; n <= 5; n++) {
          rod(k.block, [-x, (k.h * n) / 5.6, k.d / 2 - (k.d * n) / 5.6], [x, (k.h * n) / 5.6, k.d / 2 - (k.d * n) / 5.6], 0.013, k.paint)
        }

        soft(k, k.w * 0.5, k.h * 0.3, 0.025, 0, k.h * 0.56, 0, k.looks.linen, 0.01)
        break
      case "airer":
        uprights(k.h)

        for (let n = 0; n < 6; n++) {
          rod(k.block, [-x, k.h - 0.012, -k.d / 2 + (k.d * n) / 5], [x, k.h - 0.012, -k.d / 2 + (k.d * n) / 5], 0.009, k.paint)
        }

        rod(k.block, [-x, k.h * 0.5, 0], [x, k.h * 0.5, 0], 0.012, k.paint)
        break
      case "valet":
        uprights(k.h)
        rod(k.block, [-x, k.h - 0.016, 0], [x, k.h - 0.016, 0], 0.016, k.paint)
        k.block(k.w, 0.025, k.d, 0, k.h * 0.28, 0)
        soft(k, k.w * 0.6, k.h * 0.42, 0.07, 0, k.h * 0.73, 0, k.looks.throw, 0.025)
        break
      case "rail":
        uprights(k.h)
        rod(k.block, [-x, k.h - 0.016, 0], [x, k.h - 0.016, 0], 0.016, k.paint)

        across(k.w * 0.72, 5, (at, n) => {
          soft(k, 0.035, k.h * 0.45, k.d * 0.75, at, k.h * 0.72, 0, [k.looks.linen, k.looks.throw, k.looks.dark, k.looks.cane][n % 4], 0.015)
        })

        break
    }
  })
}

/** A trolley of shelves on wheels. */
export function cart(tiers: number, round: boolean) {
  return finished((k) => {
    const wheel = Math.min(0.035, k.h * 0.06)

    if (round) {
      rod(k.block, [0, wheel, 0], [0, k.h, 0], 0.016, k.paint)
    } else {
      atCorners((side, end) => {
        rod(k.block, [side * (k.w / 2 - 0.015), wheel, end * (k.d / 2 - 0.015)], [side * (k.w / 2 - 0.015), k.h, end * (k.d / 2 - 0.015)], 0.011, k.paint)
      })
    }

    for (let n = 0; n < tiers; n++) {
      const y = wheel * 2 + ((k.h - wheel * 2 - 0.04) * n) / Math.max(1, tiers - 1)

      if (round) {
        disk(k.block, k.w, 0.03, k.d, 0, y, 0, k.paint)
      } else {
        k.block(k.w, 0.03, k.d, 0, y, 0)
      }
    }

    atCorners((side, end) => {
      k.block(1, 1, 1, side * k.w * 0.38, wheel, end * k.d * 0.38, k.looks.black, new THREE.SphereGeometry(wheel, 12, 10))
    })
  })
}

/** Hampers or bins side by side. */
export function bins(count: number, kind: "cane" | "linen" | "tilt") {
  return flat((k) => {
    if (kind === "tilt") {
      k.block(k.w, k.h, k.d - 0.03, 0, k.h / 2, -0.015)

      across(k.w - 0.02, count, (x) => {
        const flap = k.block(k.w / count - 0.025, k.h * 0.82, 0.025, x, k.h * 0.48, k.d / 2 - 0.005)

        flap.rotation.x = 0.12
        k.block(k.w / count * 0.4, 0.018, 0.03, x, k.h * 0.84, k.d / 2 + 0.05, k.looks.brass)
      })

      return
    }

    across(k.w, count, (x) => {
      const span = k.w / count - 0.02

      soft(k, span, k.h * 0.94, k.d, x, k.h * 0.47, 0, kind === "cane" ? k.looks.cane : k.looks.linen, 0.04)
      soft(k, span + 0.012, k.h * 0.08, k.d + 0.012, x, k.h * 0.96, 0, k.paint, 0.02)
    })
  })
}

/** A standing mirror: arched, round on a foot, or a wide leaner. */
export function mirror(kind: "arch" | "round" | "leaner") {
  return finished((k) => {
    const z = k.d / 2 - 0.03

    if (kind === "round") {
      const size = Math.min(k.w, k.h * 0.55)
      const rim = disk(k.block, size, 0.035, size, 0, k.h - size / 2, 0, k.paint)
      const glass = disk(k.block, size - 0.05, 0.05, size - 0.05, 0, k.h - size / 2, 0, k.looks.mirror)

      rim.rotation.x = glass.rotation.x = Math.PI / 2
      rod(k.block, [0, 0, 0], [0, k.h - size, 0], 0.02, k.paint)
      disk(k.block, k.w * 0.6, 0.03, k.d * 0.9, 0, 0.015, 0, k.paint)

      return
    }

    if (kind === "arch") {
      arch(k, k.w, k.h, 0.035, 0, 0, z)
      arch(k, k.w - 0.07, k.h - 0.07, 0.045, 0, 0.035, z, k.looks.mirror)
    } else {
      k.block(k.w, k.h, 0.035, 0, k.h / 2, z)
      k.block(k.w - 0.08, k.h - 0.08, 0.045, 0, k.h / 2, z, k.looks.mirror)
    }

    rod(k.block, [0, 0.012, -k.d / 2], [0, k.h * 0.7, z], 0.013, k.paint)
  })
}

/** A child's bed: under a house frame, with a scalloped or arched headboard, or as a low floor bed with rails. */
export function kidBed(kind: "house" | "scallop" | "arch" | "floor" | "bunk") {
  return flat((k) => {
    const base = kind === "floor" ? 0.08 : Math.min(0.28, k.h * 0.25)
    const thick = 0.16
    const post = 0.05

    k.block(k.w, base, k.d, 0, base / 2, 0)
    bedding(k, k.w - 0.12, k.d - 0.14, 0, 0.02, base, thick)

    switch (kind) {
      case "house": {
        const eaves = k.h * 0.68

        atCorners((side, end) => {
          k.block(post, eaves, post, side * (k.w - post) / 2, eaves / 2, end * (k.d - post) / 2)
        })

        for (const end of [-1, 1]) {
          for (const side of [-1, 1]) {
            rod(k.block, [side * (k.w - post) / 2, eaves, end * (k.d - post) / 2], [0, k.h - 0.03, end * (k.d - post) / 2], 0.026, k.paint)
          }
        }

        rod(k.block, [0, k.h - 0.03, -k.d / 2], [0, k.h - 0.03, k.d / 2], 0.026, k.paint)
        break
      }
      case "scallop":
        k.block(k.w, k.h - k.w / 10, 0.07, 0, (k.h - k.w / 10) / 2, -k.d / 2 + 0.035)

        across(k.w, 5, (x) => {
          const bump = disk(k.block, k.w / 5, 0.07, k.w / 5, x, k.h - k.w / 10, -k.d / 2 + 0.035, k.paint)

          bump.rotation.x = Math.PI / 2
        })

        break
      case "arch":
        arch(k, k.w, k.h, 0.08, 0, 0, -k.d / 2 + 0.04)
        break
      case "floor":
        for (const side of [-1, 1]) {
          k.block(0.035, k.h - base, k.d * 0.7, side * (k.w / 2 - 0.018), base + (k.h - base) / 2, -k.d * 0.15)
        }

        k.block(k.w, k.h - base, 0.035, 0, base + (k.h - base) / 2, -k.d / 2 + 0.018)
        break
      case "bunk": {
        const upper = k.h * 0.6

        atCorners((side, end) => {
          k.block(post, k.h, post, side * (k.w - post) / 2, k.h / 2, end * (k.d - post) / 2)
        })

        k.block(k.w, 0.12, k.d, 0, upper, 0)
        bedding(k, k.w - 0.12, k.d - 0.14, 0, 0.02, upper + 0.06, thick)

        for (const end of [-1, 1]) {
          k.block(k.w, 0.07, 0.035, 0, k.h - 0.035, end * (k.d - 0.035) / 2)
        }

        for (let n = 1; n <= 5; n++) {
          rod(k.block, [k.w / 2 + 0.015, (upper * n) / 5.5, k.d * 0.1], [k.w / 2 + 0.015, (upper * n) / 5.5, k.d * 0.4], 0.016, k.looks.wood)
        }

        break
      }
    }
  })
}

/** Something to play with: a teepee, a climbing arch, a play kitchen or a ball pit. */
export function play(kind: "teepee" | "climber" | "kitchen" | "pit" | "canopy") {
  const draw: Draw = (k) => {
    switch (kind) {
      case "teepee":
      case "canopy": {
        const cone = k.block(1, 1, 1, 0, k.h * 0.46, 0, k.paint, new THREE.ConeGeometry(0.5, 1, kind === "teepee" ? 5 : 32, 1, true, 0.55, Math.PI * 2 - 1.1))

        cone.scale.set(k.w, k.h * 0.92, k.d)
        ;(cone.material as THREE.Material).side = THREE.DoubleSide
        soft(k, k.w * 0.7, 0.07, k.d * 0.7, 0, 0.035, 0, k.looks.linen, 0.03)

        for (const side of [-1, 1]) {
          rod(k.block, [side * k.w * 0.45, 0, k.d * 0.2], [-side * k.w * 0.06, k.h, 0], 0.014, k.looks.wood)
        }

        break
      }
      case "climber": {
        for (const end of [-1, 1]) {
          const hoop = new THREE.TorusGeometry(1, 0.025, 8, 40, Math.PI).scale(k.w / 2 - 0.03, k.h - 0.03, 1)

          k.block(1, 1, 1, 0, 0.01, end * (k.d / 2 - 0.03), k.looks.wood, hoop)
        }

        for (let n = 1; n <= 7; n++) {
          const angle = (n * Math.PI) / 8
          const [x, y] = [Math.cos(angle) * (k.w / 2 - 0.03), Math.sin(angle) * (k.h - 0.03)]

          rod(k.block, [x, y, -k.d / 2 + 0.03], [x, y, k.d / 2 - 0.03], 0.017, k.paint)
        }

        break
      }
      case "kitchen": {
        const counter = k.h * 0.55

        k.block(k.w, counter, k.d, 0, counter / 2, 0)
        k.block(k.w * 0.42, counter * 0.6, 0.015, -k.w * 0.24, counter * 0.42, k.d / 2 + 0.008, k.looks.mirror)
        k.block(k.w * 0.42, counter * 0.75, 0.015, k.w * 0.24, counter * 0.48, k.d / 2 + 0.008, k.looks.cane)
        k.block(k.w, k.h - counter, 0.03, 0, (k.h + counter) / 2, -k.d / 2 + 0.015)
        k.block(k.w, 0.03, k.d * 0.55, 0, k.h - 0.015, -k.d * 0.22)

        for (const x of [-0.32, -0.15]) {
          disk(k.block, k.w * 0.14, 0.012, k.d * 0.3, k.w * x, counter + 0.006, 0.02, k.looks.black)
        }

        rod(k.block, [k.w * 0.25, counter, -k.d * 0.3], [k.w * 0.25, counter + (k.h - counter) * 0.45, -k.d * 0.3], 0.012, k.looks.brass)
        break
      }
      case "pit":
        curve(k, k.w * 0.43, k.d * 0.43, 0, Math.PI * 2, 0, k.h, Math.min(k.w, k.d) * 0.13)

        for (let n = 0; n < 26; n++) {
          const [angle, out] = [n * 2.4, Math.sqrt(n / 26) * 0.34]

          k.block(1, 1, 1, Math.sin(angle) * k.w * out, k.h * (0.35 + (n % 3) * 0.12), Math.cos(angle) * k.d * out, [k.looks.linen, k.looks.throw, k.looks.cane][n % 3], new THREE.SphereGeometry(Math.min(k.w, k.d) * 0.055, 12, 10))
        }

        break
    }
  }

  return kind === "climber" ? legged(draw) : flat(draw)
}
