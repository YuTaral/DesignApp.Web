import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { BUILDER, ITEM_FORM, ITEM_SHAPE } from "@/lib/constants"
import { clashingItems, overlaps, partsOf, toGrid, useBuilderStore, withParts } from "./builder-store"
import { rectangle } from "./room-outline"
import type { CatalogObject, Plan, PlanItem } from "../types"

/** A 4 × 5 m room with nothing in it, looking at its back wall. */
const emptyRoom = (): Plan => ({
  id: "plan-1", name: "", roomType: "LivingRoom", width: 4, length: 5, height: 2.6, wallColor: "#EEEEEE", floorColor: "#999999",
  floorType: "Wood", view: 0, corner: "None", outline: rectangle(4, 5), aiMode: "Fake", items: [], updatedAt: "",
  finish: { ownWalls: [] } as unknown as Plan["finish"],
} as Plan)

/** A catalog object of a shape and size, with no variations. */
const catalogObject = (shape: CatalogObject["shape"], width: number, depth: number, height: number, elevation = 0): CatalogObject => ({
  key: shape.toLowerCase(), label: shape.toLowerCase(), shape, width, depth, height, color: "#888888", elevation,
  form: ITEM_FORM.Standard, variants: [], dressing: [], materials: [], material: "",
})

const sofa = catalogObject(ITEM_SHAPE.Sofa, 200, 90, 80)
const windowObject = catalogObject(ITEM_SHAPE.Window, 100, 10, 120, 90)
const store = () => useBuilderStore.getState()
/** Waits longer than the undo merge, so the next change is a step of its own. */
const later = () => vi.advanceTimersByTime(BUILDER.undoMergeMs + 1)

beforeEach(() => {
  vi.useFakeTimers()
  useBuilderStore.setState({ plan: null })
  store().load(emptyRoom())
})

afterEach(() => {
  vi.useRealTimers()
})

describe("adding objects", () => {
  it("adds only explicitly selected decorations, including when dragging from the catalog", () => {
    const furnished = { ...sofa, dressing: ["cushions", "throw blanket"] }

    store().add(furnished)
    store().add(furnished, undefined, undefined, { decorations: ["cushions"] })

    expect(store().plan?.items.map((item) => item.decorations)).toEqual([[], ["cushions"]])
    expect(furnished.dressing).toEqual(["cushions", "throw blanket"])
  })

  it("puts an object from the list in the middle of the room and selects it", () => {
    store().add(sofa)

    expect(store().plan?.items[0]).toMatchObject({ shape: ITEM_SHAPE.Sofa, x: 200, y: 250, wall: null })
    expect(store().selected).toBe(0)
    expect(store().unsaved).toBe(1)
  })

  it("moves a second object clear of the first", () => {
    store().add(sofa)
    store().add(sofa)

    expect(store().plan?.items).toHaveLength(2)
    expect(clashingItems(store().plan!).size).toBe(0)
  })

  it("hangs a window in the middle of the wall in view, and the next one beside it", () => {
    store().add(windowObject)
    store().add(windowObject)

    const [first, second] = store().plan!.items

    expect(first).toMatchObject({ wall: 0, x: 200, y: 0, elevation: 90 })
    expect(second.wall).toBe(0)
    expect(Math.abs(second.x - first.x)).toBeGreaterThanOrEqual(100)
  })

  it("adds no more than the room's limit", () => {
    for (let n = 0; n <= BUILDER.maxItems; n++) {
      store().add(windowObject, { wall: n % 4, along: 100 })
    }

    expect(store().plan?.items).toHaveLength(BUILDER.maxItems)
  })
})

describe("undo and redo", () => {
  it("undoes and redoes each change", () => {
    store().add(sofa)
    later()
    store().update(0, { x: 100 })
    later()
    store().undo()

    expect(store().plan?.items[0].x).toBe(200)

    store().undo()

    expect(store().plan?.items).toHaveLength(0)

    store().redo()
    store().redo()

    expect(store().plan?.items[0].x).toBe(100)
  })

  it("makes quick changes one step (a drag), and a new change drops what was undone", () => {
    store().add(sofa)
    later()
    store().update(0, { x: 110 })
    store().update(0, { x: 120 })
    store().update(0, { x: 130 })
    later()
    store().undo()

    expect(store().plan?.items[0].x).toBe(200)

    store().update(0, { y: 100 })

    expect(store().future).toHaveLength(0)
  })

  it("lets go of the selection when its object is undone", () => {
    store().add(sofa)
    later()
    store().undo()

    expect(store().selected).toBe(-1)
  })
})

describe("editing", () => {
  it("pastes a copy offset from the original, and removing lets go of the selection", () => {
    store().add(sofa)
    store().copy()
    store().paste()

    const [original, copy] = store().plan!.items

    expect(copy.x - original.x).toBe(BUILDER.pasteOffset)
    expect(copy.y - original.y).toBe(BUILDER.pasteOffset)
    expect(store().selected).toBe(1)

    store().remove(1)

    expect(store().selected).toBe(-1)
  })

  it("keeps a resized or moved object inside the walls", () => {
    store().add(sofa)
    store().update(0, { x: -500, y: 9000 })

    expect(store().plan?.items[0]).toMatchObject({ x: 100, y: 455 })
  })

  it("turns a standing object, not a window", () => {
    store().add(sofa)
    store().add(windowObject)
    store().rotate(0)
    store().rotate(1)

    expect(store().plan?.items.map((item) => item.rotation)).toEqual([BUILDER.rotationStep, 0])
  })

  it("refuses a room shape the API wouldn't accept", () => {
    const plan = store().plan!
    const shift = store().reshape(plan, { outline: plan.outline.slice(0, 3), move: (_, p) => p })

    expect(shift).toBeNull()
    expect(store().plan).toBe(plan)
  })

  it("stretches the room and keeps what is on the moved walls on them", () => {
    store().add(windowObject, { wall: 1, along: 250 })
    store().setRoom({ width: 5 })

    expect(store().plan?.outline).toEqual(rectangle(5, 5))
    expect(store().plan?.items[0]).toMatchObject({ wall: 1, x: 250 })
  })
})

describe("object rules", () => {
  const standing = (x: number, y: number, shape: PlanItem["shape"] = ITEM_SHAPE.Box) =>
    ({ shape, x, y, width: 100, depth: 100, height: 50, rotation: 0, wall: null, elevation: 0 }) as PlanItem

  it("counts overlapping footprints, but never a rug under them", () => {
    expect(overlaps(standing(100, 100), standing(150, 100))).toBe(true)
    expect(overlaps(standing(100, 100), standing(200, 100))).toBe(false)
    expect(overlaps(standing(100, 100), standing(150, 100, ITEM_SHAPE.Rug))).toBe(false)
  })

  it("counts two things on one wall only where they cover the same part of it", () => {
    const hung = (x: number, elevation: number) => ({ ...standing(x, 0), wall: 0, elevation, height: 50 }) as PlanItem

    expect(overlaps(hung(100, 100), hung(150, 120))).toBe(true)
    expect(overlaps(hung(100, 100), hung(150, 200))).toBe(false)
    expect(overlaps(hung(100, 100), standing(100, 20))).toBe(false)
  })

  it("gives an L-shaped object its usual parts, fitted to its size", () => {
    const corner = { ...standing(0, 0), form: ITEM_FORM.LShaped, width: 300, depth: 200, parts: null } as PlanItem
    const parts = partsOf(corner)
    const fitted = withParts({ ...corner, parts: { runDepth: 500, legWidth: 1, chaiseWidth: 0, chaiseDepth: 0 } })

    expect(parts).toMatchObject({ runDepth: Math.round(200 * BUILDER.legShare), chaiseWidth: 0 })
    expect(fitted.parts?.runDepth).toBe(200 - BUILDER.minPart)
    expect(fitted.parts?.legWidth).toBe(BUILDER.minPart)
    expect(partsOf(standing(0, 0))).toBeNull()
  })

  it("snaps positions to the plan's grid", () => {
    expect(toGrid(204)).toBe(200)
    expect(toGrid(206)).toBe(210)
  })
})
