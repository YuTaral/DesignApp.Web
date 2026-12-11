import * as THREE from "three"

import { BASIN, BUILDER, CABINET_FRONTS, HANDLE_STYLE, HARDWARE, HARDWARE_NAMES, KITCHEN_SINK, KITCHEN_TAP } from "@/lib/constants"
import type { RoomFittings } from "../types"
import { seeded, shade } from "../scene/floor-texture"

/** Adds a box (or another shape in its place) to a model: its width, height and depth, its middle, and its look. */
export type Block = (bw: number, bh: number, bd: number, x: number, y: number, z: number, look?: THREE.Material, geometry?: THREE.BufferGeometry) => THREE.Mesh

/** Room fittings plus the cabinet model's local pull dimensions. */
export type CabinetModelFittings = RoomFittings & { longBar?: boolean }

/** Where a cabinet's doors are: its width, the bottom and top of its doors, and where its front face is (all in metres). */
export type CabinetFace = { width: number; bottom: number; top: number; front: number }

/**
 * The room's metal (handles, taps, fittings) as a material: its color, shiny for chrome and matte for black.
 * @param fittings - How the room is fitted.
 */
export function hardwareMaterial(fittings: RoomFittings) {
  const roughness = fittings.hardware === HARDWARE.Chrome ? 0.15 : fittings.hardware === HARDWARE.MatteBlack ? 0.6 : 0.35

  return new THREE.MeshStandardMaterial({ color: HARDWARE_NAMES[fittings.hardware].color, roughness, metalness: fittings.hardware === HARDWARE.MatteBlack ? 0.3 : 0.85 })
}

/**
 * A cabinet's front, on its face: a door every 60 cm or so with a seam between, each door in the room's front style (a
 * shaker frame, fluted reeds, or plain), glass in a frame for glass upper cabinets, and its handle in the room's metal:
 * a bar (across the top of a base unit's door, down the side of an upper or tall one), a knob in its corner, a cup pull
 * at its top, an edge pull along its top, or a groove for handleless doors.
 * @param block - Adds a box to the cabinet's model.
 * @param face - Where the doors are.
 * @param color - The cabinet's color.
 * @param fittings - How the room is fitted.
 * @param kind - A base unit (handles at the top), an upper cabinet (handles at the bottom) or a tall one (handles at hand height).
 */
export function cabinetFront(block: Block, face: CabinetFace, color: string, fittings: CabinetModelFittings, kind: "base" | "upper" | "tall") {
  const sizes = BUILDER.scene.fittings
  const doors = Math.max(1, Math.round(face.width / sizes.door))
  const each = face.width / doors
  const tall = face.top - face.bottom
  const middle = (face.bottom + face.top) / 2
  const z = face.front
  const seam = new THREE.MeshStandardMaterial({ color: shade(color, 0.6), roughness: 0.8 })
  const frameLook = new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
  const reedLook = new THREE.MeshStandardMaterial({ color: shade(color, 0.9), roughness: 0.7 })
  const metal = hardwareMaterial(fittings)
  const glass = kind === "upper" && fittings.glassUppers
  const frame = Math.min(sizes.frame, each / 5, tall / 5)

  for (let n = 0; n < doors; n++) {
    const x = -face.width / 2 + each * (n + 0.5)
    // A pair of doors opens from the middle; a single door from its right side.
    const side = doors === 1 ? 1 : n % 2 === 0 ? 1 : -1

    if (n > 0) {
      block(0.005, tall, 0.004, x - each / 2, middle, z + 0.002, seam)
    }

    if (glass) {
      const pane = new THREE.MeshStandardMaterial({ color: sizes.glass, emissive: sizes.glass, emissiveIntensity: 0.25, roughness: 0.05, metalness: 0.3 })

      block(each - 2 * frame, tall - 2 * frame, 0.004, x, middle, z + 0.002, pane)
      if (fittings.fronts === CABINET_FRONTS.Fluted) {
        const flute = pane.clone()
        const step = sizes.reed * 1.65

        flute.color.multiplyScalar(0.69)
        for (let r = -each / 2 + frame + step; r < each / 2 - frame; r += step) {
          block(0.006, tall - 2 * frame, 0.006, x + r, middle, z + 0.006, flute)
        }
      }
    }

    if (glass || fittings.fronts === CABINET_FRONTS.Shaker) {
      block(each - 0.01, frame, 0.012, x, face.top - frame / 2, z + 0.006, frameLook)
      block(each - 0.01, frame, 0.012, x, face.bottom + frame / 2, z + 0.006, frameLook)
      block(frame, tall - 2 * frame, 0.012, x - each / 2 + frame / 2 + 0.005, middle, z + 0.006, frameLook)
      block(frame, tall - 2 * frame, 0.012, x + each / 2 - frame / 2 - 0.005, middle, z + 0.006, frameLook)
    } else if (fittings.fronts === CABINET_FRONTS.Fluted) {
      for (let r = -each / 2 + sizes.reed; r < each / 2 - 0.005; r += sizes.reed) {
        block(0.006, tall * 0.96, 0.006, x + r, middle, z + 0.003, reedLook)
      }
    }

    handle(block, metal, fittings, { x, side, each, bottom: face.bottom, top: face.top, z, kind })
  }
}

/**
 * An open bookcase in its own look: two sides, a top, a plinth, a back panel and shelves about every
 * `BUILDER.scene.fittings.shelf.every` metres, with rows of books on each shelf in muted colors, gaps left here and
 * there (the same every time for the same seed), so the guide shows a filled bookcase rather than a box. Shelving that
 * isn't for books (a closet's, shoes', a laundry's) has its shelves bare, for the photo to fill with what it holds.
 * @param block - Adds a box to the bookcase's model.
 * @param size - Its width, height and depth (metres).
 * @param look - Its material.
 * @param seed - Picks its books' pattern.
 * @param books - Whether its shelves hold books.
 */
export function shelfModel(block: Block, size: { width: number; height: number; depth: number }, look: THREE.Material, seed: number, books = true) {
  const S = BUILDER.scene.fittings.shelf
  const { width, height, depth } = size
  const inner = width - 2 * S.board
  const levels = Math.max(1, Math.round((height - S.kick - S.board) / S.every))
  const step = (height - S.kick - S.board) / levels
  const random = seeded(seed)
  const covers = new Map<string, THREE.Material>()
  const cover = (color: string) => {
    const known = covers.get(color) ?? new THREE.MeshStandardMaterial({ color, roughness: 0.8 })

    covers.set(color, known)

    return known
  }

  if (inner <= 0.05 || step <= 0.1) {
    block(width, height, depth, 0, height / 2, 0, look)

    return
  }

  block(S.board, height, depth, -width / 2 + S.board / 2, height / 2, 0, look)
  block(S.board, height, depth, width / 2 - S.board / 2, height / 2, 0, look)
  block(inner, S.board, depth, 0, height - S.board / 2, 0, look)
  block(inner, S.kick, depth - 0.02, 0, S.kick / 2, -0.01, look)
  block(inner, height - S.kick - S.board, S.board / 2, 0, S.kick + (height - S.kick - S.board) / 2, -depth / 2 + S.board / 4, look)

  for (let level = 0; level < levels; level++) {
    const floor = S.kick + step * level
    const room = step - (level > 0 ? S.board : 0) - 0.02
    const tallest = Math.min(S.book.tallest, room)
    let x = -inner / 2 + 0.01

    if (level > 0) {
      block(inner, S.board, depth - S.board / 2, 0, floor - S.board / 2, S.board / 4, look)
    }

    while (books && x < inner / 2 - 0.01) {
      // Now and then a gap, as a real shelf has between its rows of books.
      if (random() > S.filled) {
        x += 0.06 + random() * 0.12
        continue
      }

      const thick = S.book.thin + random() * (S.book.thick - S.book.thin)
      const tall = tallest * (S.book.short + random() * (S.book.tall - S.book.short))

      if (x + thick > inner / 2 - 0.01) {
        break
      }

      block(thick, tall, depth * 0.7, x + thick / 2, floor + tall / 2, depth * 0.1, cover(S.colors[Math.floor(random() * S.colors.length)]))
      x += thick + 0.002
    }
  }
}

/** A built-in appliance in a unit's front. */
type Appliance = "oven" | "microwave" | "coffee"

/**
 * The built-in appliances a unit's name says it holds, from the bottom up: its oven (or two), then a microwave or a
 * coffee machine. Empty for none.
 * @param label - The unit's name.
 */
export function builtInAppliances(label: string) {
  const ovens: Appliance[] = BUILDER.twoOvensWords.test(label) ? ["oven", "oven"] : BUILDER.ovenWords.test(label) ? ["oven"] : []
  const above: Appliance[] = [...(BUILDER.microwaveWords.test(label) ? (["microwave"] as const) : []), ...(BUILDER.coffeeWords.test(label) ? (["coffee"] as const) : [])]

  return [...ovens, ...above]
}

/**
 * A front of drawers in rows (about `BUILDER.scene.fittings.drawers.height` each), each row in the room's front style
 * with its handles near its top (a wide chest's rows split in two or more, as a real one's top drawers are), with a
 * dark gap between the rows.
 * @param block - Adds a box to the unit's model.
 * @param face - Where the front is.
 * @param color - The unit's color.
 * @param fittings - How the room is fitted.
 */
export function drawerFront(block: Block, face: CabinetFace, color: string, fittings: RoomFittings) {
  const sizes = BUILDER.scene.fittings.drawers
  const rows = Math.max(1, Math.min(sizes.most, Math.round((face.top - face.bottom) / sizes.height)))
  const each = (face.top - face.bottom) / rows
  const gap = new THREE.MeshStandardMaterial({ color: shade(color, 0.5), roughness: 0.9 })

  for (let row = 0; row < rows; row++) {
    const bottom = face.bottom + each * row

    cabinetFront(block, { ...face, bottom: bottom + sizes.gap / 2, top: bottom + each - sizes.gap / 2 }, color, fittings, "base")

    if (row > 0) {
      block(face.width, sizes.gap, 0.004, 0, bottom, face.front + 0.002, gap)
    }
  }
}

/**
 * A cabinet's front holding built-in appliances, stacked from the bottom up (a tall unit's start at about eye level
 * less an oven, a base unit's on its plinth), each in a steel frame with its dark glass, and the cabinet's doors in the
 * room's style below and above them.
 * @param block - Adds a box to the cabinet's model.
 * @param face - Where the front is.
 * @param color - The cabinet's color.
 * @param fittings - How the room is fitted.
 * @param appliances - Its appliances, from the bottom up (`builtInAppliances`).
 * @param tall - Whether it is a tall unit rather than a base unit.
 */
export function applianceFront(block: Block, face: CabinetFace, color: string, fittings: CabinetModelFittings, appliances: Appliance[], tall: boolean) {
  const sizes = BUILDER.scene.fittings.appliance
  const start = tall ? Math.max(face.bottom, Math.min(sizes.tallStart, face.top - sizes.oven)) : face.bottom
  const steel = new THREE.MeshStandardMaterial({ color: sizes.steel, roughness: 0.35, metalness: 0.8 })
  const glass = new THREE.MeshStandardMaterial({ color: sizes.glass, roughness: 0.08, metalness: 0.2 })
  let at = start

  for (const appliance of appliances) {
    const height = sizes[appliance]

    if (at + height > face.top) {
      break
    }

    applianceModel(block, { width: face.width - 0.02, bottom: at, height, front: face.front }, appliance, steel, glass)
    at += height
  }

  if (start - face.bottom >= sizes.doorMin) {
    cabinetFront(block, { ...face, top: start - 0.005 }, color, fittings, "base")
  }

  if (face.top - at >= sizes.doorMin) {
    cabinetFront(block, { ...face, bottom: at + 0.005 }, color, fittings, "upper")
  }
}

/**
 * One built-in appliance's front: a steel frame with an oven's control strip, handle and window, a microwave's window
 * beside its controls, or a coffee machine's panel over its spout's dark recess.
 * @param block - Adds a box to the cabinet's model.
 * @param at - Its width, bottom, height and front (metres).
 * @param appliance - Which appliance.
 * @param steel - Its frame's steel.
 * @param glass - Its dark glass.
 */
function applianceModel(block: Block, at: { width: number; bottom: number; height: number; front: number }, appliance: Appliance, steel: THREE.Material, glass: THREE.Material) {
  const { width, bottom, height } = at
  const z = at.front
  const middle = bottom + height / 2

  block(width, height - 0.006, 0.012, 0, middle, z + 0.006, steel)

  if (appliance === "oven") {
    block(width - 0.04, 0.06, 0.004, 0, bottom + height - 0.045, z + 0.013, glass)
    block(width - 0.1, height - 0.2, 0.004, 0, bottom + (height - 0.14) / 2 + 0.02, z + 0.013, glass)
    block(width * 0.75, 0.016, 0.02, 0, bottom + height - 0.105, z + 0.03, steel)

    return
  }

  if (appliance === "microwave") {
    block(width * 0.62, height - 0.08, 0.004, -width * 0.15, middle, z + 0.013, glass)
    block(0.016, height * 0.6, 0.02, width * 0.2, middle, z + 0.03, steel)

    return
  }

  block(width - 0.08, height * 0.35, 0.004, 0, bottom + height * 0.75, z + 0.013, glass)
  block(width * 0.4, height * 0.4, 0.004, 0, bottom + height * 0.3, z + 0.013, new THREE.MeshStandardMaterial({ color: BUILDER.scene.fittings.appliance.recess, roughness: 0.9 }))
}

/**
 * An induction hob set into a unit's worktop: a black glass panel with its four cooking zones.
 * @param block - Adds a box to the unit's model.
 * @param size - The unit's width and depth, and the worktop's top (metres).
 */
export function hobModel(block: Block, size: { width: number; depth: number; top: number }) {
  const sizes = BUILDER.scene.fittings.appliance
  const width = Math.min(sizes.hob.width, size.width - 0.04)
  const depth = Math.min(sizes.hob.depth, size.depth - 0.08)
  const glass = new THREE.MeshStandardMaterial({ color: sizes.glass, roughness: 0.08, metalness: 0.2 })
  const zone = new THREE.MeshStandardMaterial({ color: sizes.zone, roughness: 0.3 })

  if (width <= 0.2 || depth <= 0.2) {
    return
  }

  block(width, 0.006, depth, 0, size.top + 0.003, 0.02, glass)

  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    block(1, 1, 1, (x * width) / 4, size.top + 0.0065, 0.02 + (z * depth) / 4, zone, new THREE.CylinderGeometry(sizes.hob.zone, sizes.hob.zone, 0.001, 32))
  }
}

/**
 * One door's handle in the room's metal (see `cabinetFront`).
 * @param block - Adds a box to the cabinet's model.
 * @param metal - The room's metal.
 * @param fittings - How the room is fitted.
 * @param door - The door: its middle, the side away from its hinge (1 right, -1 left), its width, bottom, top and front, and the cabinet's kind.
 */
function handle(
  block: Block,
  metal: THREE.Material,
  fittings: CabinetModelFittings,
  door: { x: number; side: number; each: number; bottom: number; top: number; z: number; kind: "base" | "upper" | "tall" }
) {
  const sizes = BUILDER.scene.fittings
  const out = door.z + sizes.handleOut
  const edge = door.x + door.side * (door.each / 2 - 0.05)
  // Where a hand reaches it: the top of a base unit, the bottom of an upper one, about 1 m up a tall one.
  const reach = door.kind === "base" ? door.top - 0.06 : door.kind === "upper" ? door.bottom + 0.08 : Math.min(door.top - 0.1, 1.05)

  switch (fittings.handles) {
    case HANDLE_STYLE.Knob:
      block(1, 1, 1, edge, reach, out, metal, new THREE.SphereGeometry(sizes.knob, 16, 12))
      break
    case HANDLE_STYLE.CupPull:
      block(0.09, 0.025, 0.02, door.x, door.kind === "upper" ? door.bottom + 0.05 : door.top - 0.05, door.z + 0.01, metal)
      break
    case HANDLE_STYLE.EdgePull:
      block(door.each * 0.6, 0.012, 0.025, door.x, door.kind === "upper" ? door.bottom + 0.006 : door.top - 0.006, door.z + 0.012, metal)
      break
    case HANDLE_STYLE.Handleless:
      block(door.each, 0.02, 0.004, door.x, door.kind === "upper" ? door.bottom + 0.01 : door.top - 0.01, door.z + 0.001, new THREE.MeshStandardMaterial({ color: "#1E1E1E", roughness: 0.9 }))
      break
    default: {
      const length = fittings.longBar ? Math.min(0.38, door.each * 0.74, (door.top - door.bottom) * 0.64) : sizes.bar

      if (door.kind === "base") {
        block(Math.min(length, door.each * (fittings.longBar ? 0.8 : 0.6)), 0.012, 0.012, door.x, reach, out, metal)
      } else {
        block(0.012, length, 0.012, edge, reach + (door.kind === "upper" ? length / 2 : 0), out, metal)
      }
    }
  }
}

/**
 * A kitchen sink in a worktop of a unit and its tap behind it, in the room's style and metal: an undermount or inset
 * sink in steel (an inset one with its rim on top), or a white farmhouse sink with its apron down the unit's front; a
 * tall gooseneck, a bridge tap with two handles, or a pull-down tap.
 * @param block - Adds a box to the unit's model.
 * @param size - The unit's width and depth, and the worktop's top (metres).
 * @param fittings - How the room is fitted.
 * @param detail - Basin count and the selected sink accessories.
 */
export function sinkModel(block: Block, size: { width: number; depth: number; top: number }, fittings: RoomFittings,
  detail: { double?: boolean; drainboard?: boolean; ledge?: boolean; slimRim?: boolean } = {}) {
  const sizes = BUILDER.scene.fittings
  const metal = hardwareMaterial(fittings)
  const tray = detail.drainboard ? Math.min(size.width * 0.27, 0.26) : 0
  const width = Math.min(sizes.sink.width * (detail.double ? 1.65 : 1), size.width - 0.1 - tray)
  const x = -tray / 2
  const depth = Math.min(sizes.sink.depth, size.depth - 0.16)
  const farmhouse = fittings.sink === KITCHEN_SINK.Farmhouse
  const bowl = farmhouse
    ? new THREE.MeshStandardMaterial({ color: sizes.bowl, roughness: 0.25 })
    : new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, roughness: 0.3, metalness: 0.7 })
  const inside = new THREE.MeshStandardMaterial({ color: farmhouse ? shade(sizes.bowl, 0.85) : shade(BUILDER.scene.metal, 0.6), roughness: 0.4 })
  const z = 0.02

  if (width <= 0.1 || depth <= 0.1) {
    return
  }

  block(width - 0.04, 0.003, depth - 0.04, x, size.top + 0.0015, z, inside)
  if (detail.double) {
    block(Math.min(0.032, width * 0.08), 0.007, depth - 0.025, x, size.top + 0.004, z, bowl)
  }
  if (detail.ledge) {
    block(width * 0.92, 0.012, depth * 0.19, x, size.top + 0.009, z - depth * 0.37, bowl)
    block(width * 0.92, 0.011, depth * 0.13, x, size.top + 0.008, z + depth * 0.39, bowl)
  }
  if (tray > 0) {
    const center = x + (width + tray) / 2

    block(tray, 0.004, depth, center, size.top + 0.002, z, inside)
    for (let groove = 0; groove < 5; groove++) {
      block(tray * 0.83, 0.006, 0.004, center, size.top + 0.006, z + depth * (groove / 6 - 0.33), bowl)
    }
  }

  if (fittings.sink === KITCHEN_SINK.Inset || detail.slimRim) {
    const rim = detail.slimRim ? 0.009 : 0.02
    const thickness = detail.slimRim ? 0.003 : 0.006

    for (const side of [-1, 1]) {
      block(width - 2 * rim, thickness, rim, x, size.top + thickness / 2, z + side * (depth - rim) / 2, bowl)
      block(rim, thickness, depth, x + side * (width - rim) / 2, size.top + thickness / 2, z, bowl)
    }
  }

  if (farmhouse) {
    block(width, sizes.sink.apron, 0.03, x, size.top - sizes.sink.apron / 2, size.depth / 2 + 0.015, bowl)
  }

  tap(block, metal, fittings, { x, z: z - depth / 2 - 0.05, top: size.top, reach: depth / 2 })
}

/**
 * A vanity's basin and its tap, in the room's style and metal: a white bowl sitting on the top (vessel), or a white
 * oval in it (undermount or integrated, the integrated one without a rim line).
 * @param block - Adds a box to the vanity's model.
 * @param size - The vanity's width and depth, and its top (metres).
 * @param fittings - How the room is fitted.
 */
export function basinModel(block: Block, size: { width: number; depth: number; top: number }, fittings: RoomFittings) {
  const sizes = BUILDER.scene.fittings
  const metal = hardwareMaterial(fittings)
  const white = new THREE.MeshStandardMaterial({ color: sizes.bowl, roughness: 0.2 })
  const shadow = new THREE.MeshStandardMaterial({ color: shade(sizes.bowl, 0.8), roughness: 0.3 })
  // A double vanity gets two basins.
  const count = size.width >= 1.1 ? 2 : 1
  const width = Math.min(sizes.basin.width, size.width / count - 0.1)
  const depth = Math.min(sizes.basin.depth, size.depth - 0.12)

  if (width <= 0.15 || depth <= 0.15) {
    return
  }

  for (let n = 0; n < count; n++) {
    const x = -size.width / 2 + (size.width / count) * (n + 0.5)

    if (fittings.basin === BASIN.Vessel) {
      block(1, 1, 1, x, size.top + sizes.basin.vessel / 2, 0.02, white, new THREE.CylinderGeometry(width / 2, width / 2.6, sizes.basin.vessel, 32)).scale.set(1, 1, depth / width)
      block(1, 1, 1, x, size.top + sizes.basin.vessel - 0.002, 0.02, shadow, new THREE.CylinderGeometry(width / 2 - 0.015, width / 2 - 0.015, 0.002, 32)).scale.set(1, 1, depth / width)
    } else {
      block(1, 1, 1, x, size.top + 0.0015, 0.02, shadow, new THREE.CylinderGeometry(width / 2, width / 2, 0.003, 32)).scale.set(1, 1, depth / width)

      if (fittings.basin === BASIN.Undermount) {
        block(1, 1, 1, x, size.top + 0.001, 0.02, white, new THREE.CylinderGeometry(width / 2 + 0.012, width / 2 + 0.012, 0.002, 32)).scale.set(1, 1, depth / width)
      }
    }

    tap(block, metal, { ...fittings, tap: KITCHEN_TAP.Gooseneck }, { x, z: 0.02 - depth / 2 - 0.04, top: size.top, reach: depth / 3 })
  }
}

/**
 * A tap standing on a top, its spout reaching forward over the bowl: a tall arched gooseneck, a bridge tap (two
 * handles joined by a bar, the spout from its middle), or a pull-down tap (a shorter arch with a thicker head).
 * @param block - Adds a box to the model.
 * @param metal - The room's metal.
 * @param fittings - How the room is fitted.
 * @param at - Where it stands (x, z), the top it stands on, and how far forward its spout reaches (metres).
 */
function tap(block: Block, metal: THREE.Material, fittings: RoomFittings, at: { x: number; z: number; top: number; reach: number }) {
  const pipe = 0.012
  const cylinder = (height: number) => new THREE.CylinderGeometry(pipe, pipe, height, 12)

  if (fittings.tap === KITCHEN_TAP.Bridge) {
    const spread = 0.096

    for (const side of [-1, 1]) {
      const x = at.x + side * spread

      block(1, 1, 1, x, at.top + 0.075, at.z, metal, cylinder(0.15))
      block(0.052, 0.014, 0.015, x, at.top + 0.154, at.z, metal)
    }
    block(spread * 2, 0.026, 0.026, at.x, at.top + 0.106, at.z, metal)
    const spout = new THREE.CatmullRomCurve3([
      new THREE.Vector3(at.x, at.top + 0.108, at.z),
      new THREE.Vector3(at.x, at.top + 0.184, at.z),
      new THREE.Vector3(at.x, at.top + 0.209, at.z + at.reach * 0.63),
      new THREE.Vector3(at.x, at.top + 0.180, at.z + at.reach),
    ])

    block(1, 1, 1, 0, 0, 0, metal, new THREE.TubeGeometry(spout, 20, pipe, 10, false))

    return
  }

  const rise = fittings.tap === KITCHEN_TAP.PullDown ? 0.3 : 0.38
  const arch = Math.max(0.05, at.reach / 2)

  block(1, 1, 1, at.x, at.top + rise / 2, at.z, metal, cylinder(rise))
  block(1, 1, 1, at.x, at.top + rise, at.z + arch, metal, new THREE.TorusGeometry(arch, pipe, 8, 24, Math.PI)).rotation.y = -Math.PI / 2
  block(1, 1, 1, at.x, at.top + rise - 0.04, at.z + 2 * arch, metal, fittings.tap === KITCHEN_TAP.PullDown ? new THREE.CylinderGeometry(0.02, 0.02, 0.08, 12) : cylinder(0.08))
}
