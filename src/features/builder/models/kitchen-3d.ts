import * as THREE from "three"

import { BUILDER, KITCHEN, KITCHEN_LOWER, KITCHEN_MIDDLE, KITCHEN_PANEL, KITCHEN_UPPER, type KitchenLower, type KitchenPanel, type KitchenUpper } from "@/lib/constants"
import type { KitchenColumn, KitchenWallStyle, PlanItem } from "../types"
import { applianceFront, cabinetFront, drawerFront, hobModel, sinkModel, type Block, type CabinetModelFittings } from "./cabinet-3d"
import { shade } from "../scene/floor-texture"
import { isTallLower, kitchenWidth, wallRows, wallSpace } from "../room/kitchen"

/** The metres a module is drawn in: its width, the kitchen's depth and height (to the top of the wall cabinets or the tall units). */
type Module = { w: number; d: number; h: number }

/**
 * The model of a fitted kitchen, around its middle: the modules side by side from left to right, each with its base unit
 * or tall unit, what sits on its worktop and what hangs above it; a worktop over each run of base units between tall ones.
 * Their widths are shares of the object's width.
 * @param group - The kitchen's model, which the modules are added to.
 * @param newBlock - Makes the function that adds boxes to a module's own part of the model, in the kitchen's color.
 * @param item - The kitchen: its color and modules.
 * @param size - The kitchen's width, depth and height, in metres.
 * @param fittings - How the room is fitted (the fronts, handles and metal of every module).
 * @param worktopOver - A worktop slab, its backsplash behind it, of a width and with the base units' height.
 */
export function kitchenRun(
  group: THREE.Group,
  newBlock: (part: THREE.Group) => Block,
  item: Pick<PlanItem, "color" | "kitchen">,
  size: Module,
  fittings: CabinetModelFittings,
  worktopOver: (width: number, height: number, reach?: number) => THREE.Object3D,
) {
  const columns = item.kitchen?.columns ?? []
  const total = Math.max(1, kitchenWidth({ columns }))
  const widths = columns.map((column) => (column.width / total) * size.w)
  const reach = panelReach(item.kitchen?.panel, size.h)
  let left = -size.w / 2
  let from: number | null = null

  for (const [index, column] of columns.entries()) {
    const w = widths[index]
    const part = new THREE.Group()

    part.userData.kitchenModule = index
    part.position.x = left + w / 2
    group.add(part)
    kitchenModule(newBlock(part), column, { w, d: size.d, h: size.h }, item.color, fittings)

    if (isTallLower(column.lower)) {
      if (from !== null) {
        topOver(group, from, left, worktopOver, reach)
      }

      from = null
    } else if (from === null) {
      from = left
    }

    left += w
  }

  if (from !== null) {
    topOver(group, from, left, worktopOver, reach)
  }
}

/**
 * How high a kitchen's backsplash climbs above the worktop, in metres.
 * @param panel - The layout's choice.
 * @param height - The kitchen's height.
 */
function panelReach(panel: KitchenPanel | undefined, height: number) {
  if (panel === KITCHEN_PANEL.ToWallCabinets) {
    return KITCHEN.scene.upperBottom - KITCHEN.scene.base
  }

  return panel === KITCHEN_PANEL.ToTop ? height - KITCHEN.scene.base : undefined
}

/**
 * Lays the worktop over a run of base units.
 * @param group - The kitchen's model.
 * @param from - Where the run starts along the kitchen, in metres from its middle.
 * @param to - Where it ends.
 * @param worktopOver - Makes a worktop of a width and a base units' height, with a backsplash of a given height.
 * @param reach - How high the backsplash climbs, in metres; the usual height when missing.
 */
function topOver(group: THREE.Group, from: number, to: number, worktopOver: (width: number, height: number, reach?: number) => THREE.Object3D, reach?: number) {
  const top = worktopOver(to - from, KITCHEN.scene.base, reach)

  top.position.x = (from + to) / 2
  group.add(top)
}

/**
 * One module: its unit, then what sits on its worktop, then what hangs above it.
 * @param block - Adds a box to the module's part of the model.
 * @param column - The module.
 * @param size - Its width and the kitchen's depth and height, in metres.
 * @param color - The kitchen's color.
 * @param fittings - How the room is fitted.
 */
function kitchenModule(block: Block, column: KitchenColumn, size: Module, color: string, fittings: CabinetModelFittings) {
  // A floor override must never leak into either wall row.
  const floor = column.lowerHandles ? { ...fittings, handles: column.lowerHandles } : fittings

  if (isTallLower(column.lower)) {
    tallUnit(block, column.lower, size, color, floor)

    return
  }

  baseUnit(block, column.lower, size, color, floor)
  middleItem(block, column, size)
  wallUnit(block, column, size, color, fittings)
}

/** The unit's steel and dark glass, as the room's built-in appliances have them. */
function appliances() {
  const sizes = BUILDER.scene.fittings.appliance

  return {
    steel: new THREE.MeshStandardMaterial({ color: sizes.steel, roughness: 0.35, metalness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: sizes.glass, roughness: 0.08, metalness: 0.2 }),
  }
}

/**
 * A base unit under the worktop: its body on a plinth, and its front, sink or hob.
 * @param block - Adds a box.
 * @param lower - Which unit.
 * @param size - The module's width and depth.
 * @param color - The kitchen's color.
 * @param fittings - How the room is fitted.
 */
function baseUnit(block: Block, lower: KitchenLower, size: Module, color: string, fittings: CabinetModelFittings) {
  const { w, d } = size
  const body = KITCHEN.scene.base - BUILDER.scene.worktop.thickness
  const { height: plinth, inset, shade: dim } = BUILDER.scene.fittings.plinth
  const face = { width: w, bottom: plinth, top: body - 0.01, front: d / 2 }
  const { steel, glass } = appliances()

  block(w, body - plinth, d, 0, plinth + (body - plinth) / 2, 0)
  block(w, plinth, d - inset, 0, plinth / 2, -inset / 2, new THREE.MeshStandardMaterial({ color: shade(color, dim), roughness: 0.8 }))

  switch (lower) {
    case KITCHEN_LOWER.Drawers:
      drawerFront(block, face, color, fittings)
      break
    case KITCHEN_LOWER.Oven:
      applianceFront(block, face, color, fittings, ["oven"], false)
      break
    case KITCHEN_LOWER.Dishwasher: {
      const height = face.top - face.bottom

      block(w - 0.02, height, 0.016, 0, face.bottom + height / 2, d / 2 + 0.008, new THREE.MeshStandardMaterial({ color, roughness: 0.55 }))
      block(w - 0.06, 0.035, 0.006, 0, face.top - 0.05, d / 2 + 0.019, glass)
      block(w * 0.7, 0.014, 0.026, 0, face.top - 0.1, d / 2 + 0.03, steel)
      break
    }
    case KITCHEN_LOWER.UnderFridge:
      block(w - 0.02, face.top - face.bottom, 0.02, 0, (face.top + face.bottom) / 2, d / 2 + 0.01, new THREE.MeshStandardMaterial({ color: BUILDER.scene.fittings.appliance.steel, roughness: 0.35, metalness: 0.6 }))
      block(0.016, (face.top - face.bottom) * 0.4, 0.026, w / 2 - 0.07, (face.top + face.bottom) / 2 + 0.08, d / 2 + 0.03, steel)
      break
    case KITCHEN_LOWER.OpenShelves: {
      const inner = face.top - face.bottom

      block(w - 0.04, inner, 0.012, 0, face.bottom + inner / 2, d / 2 - 0.02, new THREE.MeshStandardMaterial({ color: shade(color, 0.45), roughness: 0.9 }))

      for (let shelf = 1; shelf < KITCHEN.scene.shelves; shelf++) {
        block(w - 0.04, 0.022, d - 0.06, 0, face.bottom + (inner * shelf) / KITCHEN.scene.shelves, 0)
      }

      break
    }
    default:
      cabinetFront(block, face, color, fittings, "base")
  }

  if (lower === KITCHEN_LOWER.Sink) {
    sinkModel(block, { width: w, depth: d, top: KITCHEN.scene.base }, fittings)
  }

  if (lower === KITCHEN_LOWER.Hob) {
    hobModel(block, { width: w, depth: d, top: KITCHEN.scene.base })
  }
}

/**
 * A tall unit, floor to top: a cabinet or pantry, a fridge freezer, or a tower with built-in ovens.
 * @param block - Adds a box.
 * @param lower - Which unit.
 * @param size - The module's width, depth and height.
 * @param color - The kitchen's color.
 * @param fittings - How the room is fitted.
 */
function tallUnit(block: Block, lower: KitchenLower, size: Module, color: string, fittings: CabinetModelFittings) {
  const { w, d, h } = size
  const { height: plinth, inset, shade: dim } = BUILDER.scene.fittings.plinth
  const face = { width: w, bottom: plinth, top: h - 0.01, front: d / 2 }
  const { steel } = appliances()

  block(w, h - plinth, d, 0, plinth + (h - plinth) / 2, 0)
  block(w, plinth, d - inset, 0, plinth / 2, -inset / 2, new THREE.MeshStandardMaterial({ color: shade(color, dim), roughness: 0.8 }))

  if (lower === KITCHEN_LOWER.TallFridge) {
    const body = new THREE.MeshStandardMaterial({ color: BUILDER.scene.fittings.appliance.steel, roughness: 0.35, metalness: 0.6 })
    const freezer = (face.top - face.bottom) * 0.36
    const fridge = face.top - face.bottom - freezer - 0.01

    block(w - 0.02, freezer, 0.03, 0, face.bottom + freezer / 2, d / 2 + 0.015, body)
    block(w - 0.02, fridge, 0.03, 0, face.bottom + freezer + 0.01 + fridge / 2, d / 2 + 0.015, body)
    block(0.016, fridge * 0.3, 0.03, w / 2 - 0.07, face.bottom + freezer + 0.01 + fridge * 0.3, d / 2 + 0.04, steel)
    block(0.016, freezer * 0.4, 0.03, w / 2 - 0.07, face.bottom + freezer * 0.6, d / 2 + 0.04, steel)

    return
  }

  if (lower === KITCHEN_LOWER.OvenTower || lower === KITCHEN_LOWER.DoubleOvenTower) {
    applianceFront(block, face, color, fittings, lower === KITCHEN_LOWER.OvenTower ? ["oven", "microwave"] : ["oven", "oven"], true)

    return
  }

  if (lower === KITCHEN_LOWER.Pantry) {
    const split = face.bottom + (face.top - face.bottom) * 0.45

    cabinetFront(block, { ...face, top: split - 0.005 }, color, fittings, "tall")
    cabinetFront(block, { ...face, bottom: split + 0.005 }, color, fittings, "upper")

    return
  }

  cabinetFront(block, face, color, fittings, "tall")
}

/**
 * What sits on a module's worktop, against the wall: a microwave, a coffee machine, or a rail with hooks.
 * @param block - Adds a box.
 * @param column - The module.
 * @param size - Its width and the kitchen's depth.
 */
function middleItem(block: Block, column: KitchenColumn, size: Module) {
  const { w, d } = size
  const { steel, glass } = appliances()
  const top = KITCHEN.scene.base
  const back = -d / 2

  if (column.middle === KITCHEN_MIDDLE.Microwave) {
    const width = Math.min(w - 0.08, 0.5)
    const depth = 0.36

    block(width, 0.28, depth, 0, top + 0.14, back + depth / 2 + 0.02, steel)
    block(width * 0.62, 0.2, 0.006, -width * 0.12, top + 0.14, back + depth + 0.02 + 0.003, glass)
    block(0.014, 0.18, 0.02, width * 0.38, top + 0.14, back + depth + 0.03, glass)
  } else if (column.middle === KITCHEN_MIDDLE.CoffeeMachine) {
    const width = Math.min(w - 0.1, 0.3)
    const depth = 0.32

    block(width, 0.4, depth, 0, top + 0.2, back + depth / 2 + 0.03, new THREE.MeshStandardMaterial({ color: "#2B2B2D", roughness: 0.45 }))
    block(width * 0.5, 0.06, 0.1, 0, top + 0.18, back + depth + 0.03 - 0.02, steel)
    block(width * 0.6, 0.012, 0.12, 0, top + 0.1, back + depth + 0.03 - 0.02, glass)
  } else if (column.middle === KITCHEN_MIDDLE.Rail) {
    const length = Math.max(0.2, w - 0.1)
    const height = top + 0.5

    block(length, 0.014, 0.014, 0, height, back + 0.05, steel)

    for (const at of [-0.3, 0, 0.3]) {
      block(0.01, 0.1, 0.01, at * length, height - 0.06, back + 0.05, steel)
    }
  }
}

/**
 * What hangs on the wall above a module, from where the wall cabinets start to the top of the kitchen: one row, or two
 * (the first as high as it is set to, the second filling what is left above it).
 * @param block - Adds a box.
 * @param column - The module.
 * @param size - Its width and the kitchen's depth and height.
 * @param color - The kitchen's color.
 * @param fittings - How the room is fitted.
 */
function wallUnit(block: Block, column: KitchenColumn, size: Module, color: string, fittings: CabinetModelFittings) {
  const { h } = size
  const { upperBottom, minUpper, rowGap } = KITCHEN.scene
  const space = wallSpace(h * 100) / 100
  const second = column.upper2 ?? KITCHEN_UPPER.None

  if (column.upper === KITCHEN_UPPER.None || space < minUpper) {
    return
  }

  const rows = wallRows(space, second !== KITCHEN_UPPER.None, column.upperStyle?.height, column.upper2Style?.height)
  const [first, above] = [rows.first, rows.second]

  wallRow(block, column.upper, column.upperStyle, size, { bottom: upperBottom, height: first }, color, fittings)

  if (above > 0) {
    wallRow(block, second, column.upper2Style, size, { bottom: upperBottom + first + rowGap, height: above }, color, fittings)
  }
}

/**
 * One row of wall cabinets, shelves or a hood.
 * @param block - Adds a box.
 * @param kind - What hangs there.
 * @param style - Its own door style and handles, if it has them.
 * @param size - The module's width and the kitchen's depth.
 * @param place - Where the row starts and how high it is, in metres.
 * @param color - The kitchen's color.
 * @param fittings - How the room is fitted.
 */
function wallRow(
  block: Block, kind: KitchenUpper, style: KitchenWallStyle | undefined, size: Module, place: { bottom: number; height: number },
  color: string, fittings: CabinetModelFittings,
) {
  const { w, d } = size
  const { bottom, height } = place
  const { upperDepth, hoodDepth } = KITCHEN.scene
  const back = -d / 2
  const { steel } = appliances()
  const top = bottom + height

  if (kind === KITCHEN_UPPER.Hood) {
    const width = Math.min(w, 0.9)
    const chimney = Math.min(0.32, width)
    const canopy = Math.min(0.14, height)

    block(width, canopy, hoodDepth, 0, bottom + canopy / 2, back + hoodDepth / 2, steel)
    block(chimney, height - canopy, 0.26, 0, bottom + canopy + (height - canopy) / 2, back + 0.13, steel)

    return
  }

  if (kind === KITCHEN_UPPER.OpenShelves) {
    const side = new THREE.MeshStandardMaterial({ color: style?.color ?? color, roughness: 0.6 })
    const boards = height > 0.5 ? KITCHEN.scene.shelves : 2
    const board = 0.024

    for (let at = 0; at < boards; at++) {
      // The lowest board rests on the bottom and the highest hangs from the top.
      const y = bottom + board / 2 + ((height - board) * at) / (boards - 1)

      block(w - 0.01, board, upperDepth, 0, y, back + upperDepth / 2, side)
    }

    for (const sign of [-1, 1]) {
      block(0.02, height, upperDepth, sign * (w / 2 - 0.01), bottom + height / 2, back + upperDepth / 2, side)
    }

    return
  }

  const tint = style?.color ?? color
  const own: CabinetModelFittings = {
    ...fittings,
    glassUppers: kind === KITCHEN_UPPER.GlassCabinet,
    ...(style?.front ? { fronts: style.front } : {}),
    ...(style?.handles ? { handles: style.handles } : {}),
  }

  block(w, height, upperDepth, 0, bottom + height / 2, back + upperDepth / 2, style?.color ? new THREE.MeshStandardMaterial({ color: tint, roughness: 0.55 }) : undefined)
  cabinetFront(block, { width: w, bottom: bottom + 0.01, top: top - 0.01, front: back + upperDepth }, tint, own, "upper")
}
